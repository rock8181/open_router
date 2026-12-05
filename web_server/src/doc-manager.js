const fs = require('fs');
const path = require('path');

/**
 * 수집된 NVIDIA LLM 정보를 마크다운 파일로 저장/관리하는 모듈.
 * 저장 경로: NVIDIA_DOCS_DIR 환경변수로 오버라이드 가능,
 * 기본값은 프로젝트 루트의 doc/report/ndvia
 */

const DOC_DIR = process.env.NVIDIA_DOCS_DIR
  ? path.resolve(process.env.NVIDIA_DOCS_DIR)
  : path.join(__dirname, '..', '..', 'doc', 'report', 'ndvia');

const FORBIDDEN_FILENAME_CHARS = /[\\/:*?"<>|]/g;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

function ensureDir() {
  if (!fs.existsSync(DOC_DIR)) {
    fs.mkdirSync(DOC_DIR, { recursive: true });
  }
}

/**
 * HTML 엔티티를 디코딩한다.
 * 지원: &amp; &lt; &gt; &quot; &#39; &#x27; 및 &#NNN; / &#xHH; 숫자 엔티티
 */
function decodeEntities(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/&(amp|lt|gt|quot|#39|#x27|#\d{1,7}|#[xX][0-9a-fA-F]{1,6});/g, (match, body) => {
    switch (body) {
      case 'amp': return '&';
      case 'lt': return '<';
      case 'gt': return '>';
      case 'quot': return '"';
      case '#39':
      case '#x27':
        return "'";
      default: {
        try {
          if (body.startsWith('#x') || body.startsWith('#X')) {
            const code = parseInt(body.slice(2), 16);
            return String.fromCodePoint(code);
          }
          const code = parseInt(body.slice(1), 10);
          return String.fromCodePoint(code);
        } catch (e) {
          return match;
        }
      }
    }
  });
}

/**
 * 디코딩된 제목을 파일시스템에서 안전한 파일명으로 변환한다.
 * - 금지 문자(\ / : * ? " < > |) 제거
 * - 공백을 단일 공백으로 축소, 양끝 trim
 * - 최대 100자, 끝의 점/공백 제거
 */
function sanitizeFilename(name) {
  const decoded = decodeEntities(name);
  let cleaned = decoded.replace(FORBIDDEN_FILENAME_CHARS, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  if (cleaned.length > 100) cleaned = cleaned.slice(0, 100);
  cleaned = cleaned.replace(/[. ]+$/, '').trim();
  return cleaned;
}

/**
 * 파일명이 안전한지 검증한다.
 * - 비어있지 않은 문자열
 * - /, \, .. 포함 금지
 * - 절대경로 금지
 * - 최종 경로가 DOC_DIR 내부인지 확인
 * - .md 확장자만 허용
 */
function validateFilename(filename) {
  if (typeof filename !== 'string') return false;
  const trimmed = filename.trim();
  if (!trimmed) return false;
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) return false;
  if (path.isAbsolute(trimmed)) return false;
  if (!trimmed.toLowerCase().endsWith('.md')) return false;

  const base = path.resolve(DOC_DIR);
  const resolved = path.resolve(base, trimmed);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) return false;
  return true;
}

/**
 * 마크다운 파일로 저장한다.
 * @param {Object} info - { title, url?, sourceUrl?, summary, content?, source?, publishedDate?, collectedAt? }
 * @returns {{ filename: string, path: string, title: string, size: number }}
 */
function saveDoc(info) {
  if (!info || typeof info !== 'object') {
    throw new TypeError('info must be an object');
  }
  ensureDir();

  const title = decodeEntities(info.title).trim() || '제목 없음';
  const url = info.url || info.sourceUrl || '';
  const source = info.source || '';
  const summary = info.summary || '';
  const content = info.content || '원문 링크 참조';
  const publishedDate = info.publishedDate || '알 수 없음';

  let collectedAt;
  if (info.collectedAt) {
    const d = new Date(info.collectedAt);
    collectedAt = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } else {
    collectedAt = new Date().toISOString();
  }

  const now = new Date();
  const timestamp =
    `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-` +
    `${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}${pad3(now.getMilliseconds())}`;

  const safeTitle = sanitizeFilename(title) || 'untitled';
  const filename = `${timestamp}-${safeTitle}.md`;
  const filePath = path.join(DOC_DIR, filename);

  const markdown = [
    `# ${title}`,
    '',
    `- 출처: ${url}`,
    `- 소스: ${source}`,
    `- 수집일: ${collectedAt}`,
    `- 발행일: ${publishedDate}`,
    '',
    '## 요약',
    summary,
    '',
    '## 원문',
    content,
    ''
  ].join('\n');

  fs.writeFileSync(filePath, markdown, 'utf-8');
  const stat = fs.statSync(filePath);

  return { filename, path: filePath, title, size: stat.size };
}

function extractTitle(content) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : '';
}

function extractSummary(content) {
  const lines = content.split(/\r?\n/);
  const buf = [];
  let inSection = false;
  for (const line of lines) {
    if (/^##\s*요약(\s|$)/.test(line)) { inSection = true; continue; }
    if (inSection && /^##\s/.test(line)) break;
    if (inSection) buf.push(line);
  }
  return buf.join('\n').trim();
}

/**
 * 저장된 문서 목록을 최신 modifiedAt 순으로 반환한다.
 * @returns {Array<{filename: string, path: string, size: number, modifiedAt: string, title: string, summary: string}>}
 */
function listDocs() {
  ensureDir();

  let files;
  try {
    files = fs.readdirSync(DOC_DIR);
  } catch (e) {
    return [];
  }

  return files
    .filter(name => name.toLowerCase().endsWith('.md'))
    .map(name => {
      const fullPath = path.join(DOC_DIR, name);
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) return null;
        let title = '';
        let summary = '';
        try {
          const content = fs.readFileSync(fullPath, 'utf-8');
          title = extractTitle(content) || name.replace(/\.md$/i, '');
          summary = extractSummary(content);
        } catch (e) {
          title = name.replace(/\.md$/i, '');
        }
        return {
          filename: name,
          path: fullPath,
          size: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          title,
          summary
        };
      } catch (e) {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
}

/**
 * 특정 문서의 내용을 반환한다.
 * @param {string} filename
 * @returns {string|null}
 */
function readDoc(filename) {
  if (!validateFilename(filename)) return null;
  const filePath = path.join(DOC_DIR, filename.trim());
  try {
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath, 'utf-8');
  } catch (e) {
    return null;
  }
}

/**
 * 문서를 삭제한다.
 * @param {string} filename
 * @returns {boolean}
 */
function deleteDoc(filename) {
  if (!validateFilename(filename)) return false;
  const filePath = path.join(DOC_DIR, filename.trim());
  try {
    if (!fs.existsSync(filePath)) return false;
    fs.unlinkSync(filePath);
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = {
  DOC_DIR,
  decodeEntities,
  sanitizeFilename,
  validateFilename,
  ensureDir,
  saveDoc,
  listDocs,
  readDoc,
  deleteDoc
};
