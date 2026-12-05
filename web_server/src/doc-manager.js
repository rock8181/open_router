const fs = require('fs');
const path = require('path');

/**
 * 문서 저장/관리 모듈.
 * 저장 경로는 환경변수 또는 함수 인자로 오버라이드 가능.
 * 기본값은 프로젝트 루트의 doc/report/ndvia (NVIDIA용)
 */

const DEFAULT_DOC_DIR = path.join(__dirname, '..', '..', 'doc', 'report', 'ndvia');
const FORBIDDEN_FILENAME_CHARS = /[\\/:*?"<>|]/g;

function pad2(n) { return String(n).padStart(2, '0'); }
function pad3(n) { return String(n).padStart(3, '0'); }

/**
 * 주어진 디렉토리가 존재하는지 확인하고 없으면 생성
 * @param {string} dir
 */
function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * HTML 엔티티 디코딩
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
 * 파일명 안전화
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
 * 주어진 baseDir 기준으로 파일명 검증
 * @param {string} filename
 * @param {string} baseDir
 */
function validateFilename(filename, baseDir) {
  if (typeof filename !== 'string') return false;
  const trimmed = filename.trim();
  if (!trimmed) return false;
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) return false;
  if (path.isAbsolute(trimmed)) return false;
  if (!trimmed.toLowerCase().endsWith('.md')) return false;

  const base = path.resolve(baseDir || getNvidiaDocDir());
  const resolved = path.resolve(base, trimmed);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) return false;
  return true;
}

/**
 * 안전한 기본 디렉토리 얻기 (환경변수 > 기본값)
 * @param {string} [envVar]
 * @param {string} defaultDir
 */
function getDocDir(envVar, defaultDir) {
  return process.env[envVar]
    ? path.resolve(process.env[envVar])
    : path.join(__dirname, '..', '..', defaultDir);
}

/**
 * NVIDIA용 기본 디렉토리
 */
function getNvidiaDocDir() {
  return getDocDir('NVIDIA_DOCS_DIR', 'doc/report/ndvia');
}

/**
 * Google News용 기본 디렉토리
 */
function getGoogleNewsDocDir() {
  return getDocDir('GOOGLE_NEWS_DIR', 'doc/report/google-news');
}

/**
 * 범용 디렉토리 얻기 (커스텀 envVar 또는 defaultDir)
 */
function getCustomDocDir(envVar, defaultDir) {
  return getDocDir(envVar, defaultDir);
}

/**
 * 마크다운 파일로 저장
 * @param {Object} info
 * @param {string} [baseDir] - 저장 디렉토리 (기본: NVIDIA용)
 */
function saveDoc(info, baseDir) {
  const dir = baseDir || getNvidiaDocDir();
  if (!info || typeof info !== 'object') {
    throw new TypeError('info must be an object');
  }
  ensureDir(dir);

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
  const filePath = path.join(dir, filename);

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

function pad2(n) { return String(n).padStart(2, '0'); }
function pad3(n) { return String(n).padStart(3, '0'); }

/**
 * HTML 엔티티 디코딩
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
 * 파일명 안전화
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
 * 문서 제목 추출
 */
function extractTitle(content) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : '';
}

/**
 * 문서 요약 추출
 */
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
 * 저장된 문서 목록을 최신 modifiedAt 순으로 반환
 * @param {string} [baseDir] - 검색 디렉토리 (기본: NVIDIA용)
 * @returns {Array}
 */
function listDocs(baseDir) {
  const dir = baseDir || getNvidiaDocDir();
  ensureDir(dir);

  let files;
  try {
    files = fs.readdirSync(dir);
  } catch (e) {
    return [];
  }

  return files
    .filter(name => name.toLowerCase().endsWith('.md'))
    .map(name => {
      const fullPath = path.join(dir, name);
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
 * 특정 문서의 내용을 반환
 * @param {string} filename
 * @param {string} [baseDir] - 검색 디렉토리 (기본: NVIDIA용)
 * @returns {string|null}
 */
function readDoc(filename, baseDir) {
  const dir = baseDir || getNvidiaDocDir();
  if (!validateFilename(filename, dir)) return null;
  const filePath = path.join(dir, filename.trim());
  try {
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath, 'utf-8');
  } catch (e) {
    return null;
  }
}

/**
 * 문서를 삭제
 * @param {string} filename
 * @param {string} [baseDir] - 삭제 디렉토리 (기본: NVIDIA용)
 * @returns {boolean}
 */
function deleteDoc(filename, baseDir) {
  const dir = baseDir || getNvidiaDocDir();
  if (!validateFilename(filename, dir)) return false;
  const filePath = path.join(dir, filename.trim());
  try {
    if (!fs.existsSync(filePath)) return false;
    fs.unlinkSync(filePath);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 파일명 안전화
 * @param {string} name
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
 * 문서 제목 추출
 */
function extractTitle(content) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : '';
}

/**
 * 문서 요약 추출
 */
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

module.exports = {
  // 기본 디렉토리 접근자
  getNvidiaDocDir,
  getGoogleNewsDocDir,
  getCustomDocDir,
  // 핵심 함수들 (baseDir 선택 가능)
  saveDoc,
  listDocs,
  readDoc,
  deleteDoc,
  validateFilename,
  ensureDir,
  // 유틸리티
  decodeEntities,
  sanitizeFilename,
  extractTitle,
  extractSummary,
  // 상수
  FORBIDDEN_FILENAME_CHARS
};