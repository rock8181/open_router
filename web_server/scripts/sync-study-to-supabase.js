/**
 * 스터디 문서를 Supabase documents 테이블로 동기화하는 스크립트.
 *
 * 사용법:
 *   node scripts/sync-study-to-supabase.js [study-dir] [root]
 *
 * 예:
 *   node scripts/sync-study-to-supabase.js study app-build-deploy
 *
 * 환경 변수:
 *   SUPABASE_URL (또는 SUPERBASE_URL)
 *   SUPABASE_API_SECRET_KEY (또는 SUPERBASE_API_SECRET_KEY)
 *
 * 동작:
 *   - 지정된 디렉토리(또는 기본: study/) 아래의 .md 파일을 순회
 *   - YAML frontmatter에서 title, tags 파싱
 *   - Supabase public.documents 테이블에 upsert (root, path 기준 upsert)
 *   - 동기화 결과 요약 출력
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.SUPERBASE_URL;
const SERVICE_KEY =
  process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_SECRET_KEY;

const DEFAULT_STUDY_DIR = path.resolve(__dirname, '../../study');
const DEFAULT_ROOT = 'study';

function stripFrontmatter(content) {
  if (typeof content !== 'string') return '';
  return content.replace(/^---\r?\n([\s\S]*?)\r?\n---/, '').trim();
}

function parseFrontmatter(content) {
  if (typeof content !== 'string') return { title: '', tags: [] };
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return { title: '', tags: [] };
  const front = m[1];
  let title = '';
  const titleM = front.match(/^title:\s*(.+)$/m);
  if (titleM) title = titleM[1].trim().replace(/^['"]|['"]$/g, '');
  const tags = [];
  const inline = front.match(/^tags:\s*\[?([^\]]*)\]?\s*$/m);
  if (inline) {
    inline[1].split(/[,\s]+/).forEach((t) => {
      const tag = t.replace(/^['"]|['"]$/g, '').trim();
      if (tag) tags.push(tag);
    });
  }
  const block = front.match(/^tags:\s*\n((?:\s*-\s*.+\r?\n?)+)/m);
  if (block) {
    block[1].split(/\r?\n/).forEach((line) => {
      const tag = line.replace(/^\s*-\s*/, '').trim();
      if (tag) tags.push(tag);
    });
  }
  return { title, tags };
}

async function syncFile(filePath, root, supabase) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const relPath = path.relative(DEFAULT_STUDY_DIR, filePath).replace(/\\/g, '/');
  const docPath = `${root}/${relPath}`;
  const { title, tags } = parseFrontmatter(content);
  const body = stripFrontmatter(content);

  const record = {
    root,
    path: docPath,
    title: title || path.basename(filePath, '.md'),
    content,
    tags,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('documents')
    .upsert(record, { onConflict: 'root, path' });

  if (error) {
    return { file: docPath, ok: false, error: error.message };
  }
  return { file: docPath, ok: true };
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error(
      'ERROR: SUPABASE_URL과 SUPABASE_API_SECRET_KEY 환경 변수가 필요합니다.'
    );
    console.error(
      '  GitHub Actions: Settings > Secrets and variables > Actions 에서 설정하세요.'
    );
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

  const studyDir = process.argv[2] || DEFAULT_STUDY_DIR;
  const root = process.argv[3] || DEFAULT_ROOT;

  if (!fs.existsSync(studyDir)) {
    console.error(`디렉토리를 찾을 수 없습니다: ${studyDir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(studyDir, { recursive: true })
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.join(studyDir, f))
    .sort();

  console.log(`대상 파일 ${files.length}개 (root: ${root}, dir: ${studyDir})`);

  let success = 0;
  let fail = 0;
  const failedFiles = [];

  for (const file of files) {
    const result = await syncFile(file, root, supabase);
    if (result.ok) {
      success++;
      console.log(`  [OK] ${result.file}`);
    } else {
      fail++;
      failedFiles.push(result);
      console.error(`  [FAIL] ${result.file}: ${result.error}`);
    }
  }

  console.log(`\n완료: 성공 ${success}개, 실패 ${fail}개`);
  if (fail > 0) {
    console.error('실패한 파일:');
    failedFiles.forEach((f) => console.error(`  - ${f.file}: ${f.error}`));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('치명적 오류:', err.message);
  process.exit(1);
});
