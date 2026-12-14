/* 로컬 마크다운 문서를 Supabase documents 테이블로 동기화한다.
   사용법: node scripts/sync-documents.js           (미리보기)
          node scripts/sync-documents.js --apply    (실제 업서트, 삭제는 하지 않음) */
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const REPO = path.join(__dirname, '..');
const ROOTS = ['doc', 'study', 'open_router'];
const APPLY = process.argv.includes('--apply');

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  const text = fs.readFileSync(file, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  }
}

loadEnv(path.join(REPO, '.env'));

const url = process.env.SUPABASE_URL || process.env.SUPERBASE_URL;
const key =
  process.env.SUPABASE_API_SECRET_KEY ||
  process.env.SUPERBASE_API_SECRET_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPERBASE_API_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_API_SECRET_KEY');
  process.exit(1);
}

const supabase = createClient(url, key);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.kilo' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (m) meta[m[1].toLowerCase()] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return { meta, body: text.slice(match[0].length) };
}

function deriveTitle(meta, body, filename) {
  if (meta.title) return meta.title;
  const heading = body.match(/^#\s+(.+)$/m);
  if (heading) return heading[1].trim();
  return filename.replace(/\.md$/, '');
}

function deriveTags(meta) {
  if (!meta.tags) return [];
  return meta.tags
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((tag) => tag.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

async function fetchAll() {
  const rows = [];
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('documents')
      .select('root,path,content')
      .order('path')
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
    from += 1000;
  }
  return rows;
}

async function main() {
  const existing = new Map();
  for (const row of await fetchAll()) existing.set(`${row.root}/${row.path}`, row);

  const local = [];
  for (const root of ROOTS) {
    for (const file of walk(path.join(REPO, root))) {
      const rel = path.relative(path.join(REPO, root), file).split(path.sep).join('/');
      const content = fs.readFileSync(file, 'utf8');
      const { meta, body } = parseFrontmatter(content);
      const filename = path.basename(file);
      local.push({ root, path: rel, content, title: deriveTitle(meta, body, filename), tags: deriveTags(meta) });
    }
  }

  const toWrite = [];
  let unchanged = 0;
  for (const doc of local) {
    const prev = existing.get(`${doc.root}/${doc.path}`);
    if (prev && prev.content === doc.content) {
      unchanged += 1;
      continue;
    }
    toWrite.push({ ...doc, action: prev ? 'update' : 'insert' });
  }

  const countBy = (list) => list.reduce((acc, item) => ({ ...acc, [item.root]: (acc[item.root] || 0) + 1 }), {});
  console.log('local docs:', JSON.stringify(countBy(local)));
  console.log('existing rows:', existing.size);
  console.log('to write:', toWrite.length, JSON.stringify(countBy(toWrite)), 'unchanged:', unchanged);

  if (!APPLY) {
    console.log('dry run - use --apply to upsert');
    return;
  }

  let done = 0;
  const inserts = toWrite.filter((doc) => doc.action === 'insert');
  const updates = toWrite.filter((doc) => doc.action === 'update');

  for (let i = 0; i < inserts.length; i += 50) {
    const batch = inserts.slice(i, i + 50).map(({ root, path: p, title, tags, content }) => ({ root, path: p, title, tags, content }));
    const { error } = await supabase.from('documents').insert(batch);
    if (error) throw new Error(error.message);
    done += batch.length;
    console.log(`inserted ${done}/${toWrite.length}`);
  }

  for (const doc of updates) {
    const { root, path: p, title, tags, content } = doc;
    const { error } = await supabase.from('documents').update({ title, tags, content }).eq('root', root).eq('path', p);
    if (error) throw new Error(error.message);
    done += 1;
    if (done % 25 === 0) console.log(`written ${done}/${toWrite.length}`);
  }
  console.log(`done: ${done} documents written`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
