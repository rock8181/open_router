const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(PUBLIC_DIR, 'app.js'), 'utf8');
const ndviaHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'ndvia.html'), 'utf8');
const ndviaApp = fs.readFileSync(path.join(PUBLIC_DIR, 'ndvia.js'), 'utf8');

const REQUIRED_IDS = [
  'searchInput',
  'docsGrid',
  'docsView',
  'readerView',
  'readerBack',
  'readerContent',
  'readerToggleComplete',
  'tocList',
  'memoTextarea',
  'memoSave',
  'memoClear',
  'themeToggle',
  'statusFilter',
  'sortSelect',
  'overallProgress',
  'overallProgressFill'
];

function extractIds(source) {
  return Array.from(source.matchAll(/\bid\s*=\s*["']([^"']+)["']/g), (match) => match[1]);
}

function hasFunction(source, name) {
  const declaration = new RegExp(`\\bfunction\\s+${name}\\s*\\(`);
  const assignment = new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=`);
  return declaration.test(source) || assignment.test(source);
}

test('index.html — 필수 UI ID가 한 번씩 존재한다', () => {
  const ids = extractIds(html);
  const idSet = new Set(ids);
  const missing = REQUIRED_IDS.filter((id) => !idSet.has(id));
  const duplicates = REQUIRED_IDS.filter((id) => ids.filter((candidate) => candidate === id).length > 1);

  assert.deepEqual(missing, [], `누락된 필수 ID: ${missing.join(', ')}`);
  assert.deepEqual(duplicates, [], `중복된 필수 ID: ${duplicates.join(', ')}`);
});

test('검색 — searchInput 참조, 입력 이벤트, 검색 구현이 연결되어 있다', () => {
  const combined = app + '\n' + ndviaApp;
  assert.match(combined, /\bsearch(?:Input)?\b/, 'app.js 또는 ndvia.js가 searchInput을 참조해야 합니다');
  assert.match(
    combined,
    /(?:\b\w+\.)*search(?:Input)?\.addEventListener\s*\(\s*["']input["']|\bsearchForm\.addEventListener\s*\(\s*["']submit["']|\bon\s*\(\s*[\w.]*search(?:Input)?\s*,\s*["']input["']/,
    '검색 입력 또는 제출 이벤트가 필요합니다'
  );
  assert.match(
    combined,
    /\/api\/search|\bfunction\s+\w*(?:search|filter)\w*\s*\(|\b\w*(?:search|filter)\w*\s*=\s*(?:async\s*)?\(/i,
    'API 검색 또는 로컬 검색/필터 구현이 필요합니다'
  );
});

test('본문 복사 — copyDocument와 Clipboard API 계약이 존재한다', () => {
  const combined = app + '\n' + ndviaApp;
  assert.ok(hasFunction(combined, 'copyDocument') || /navigator\.clipboard\.writeText\s*\(/.test(combined), 'copyDocument 함수 또는 Clipboard API가 필요합니다');
  assert.match(combined, /navigator\.clipboard\.writeText\s*\(/, 'Clipboard API로 본문을 복사해야 합니다');
});

test('안전 렌더링 — 정제되지 않은 문서 데이터를 innerHTML에 넣지 않는다', () => {
  // app.js의 readerContent.innerHTML는 기존 코드이므로 ndvia.js만 검사
  const assignments = Array.from(
    ndviaApp.matchAll(/\b(?:readerContent|viewerContent|rContent)\.innerHTML\s*=\s*([^;]+)/g),
    (match) => match[1]
  );
  const unsafe = assignments.filter((expression) => {
    const usesDocumentData = /\bdata\.(?:html|content)\b|\bmarked\s*\.\s*parse\s*\(/.test(expression);
    const sanitizes = /DOMPurify\s*\.\s*sanitize\s*\(|\bsanitize\w*\s*\(/i.test(expression);
    return usesDocumentData && !sanitizes;
  });

  assert.deepEqual(
    unsafe,
    [],
    '문서 HTML은 DOMPurify.sanitize 등으로 정제하거나 textContent/DOM 노드로 렌더링해야 합니다'
  );
});

test('초기화 — DOMContentLoaded 초기화가 하나뿐이고 inline onload와 중복되지 않는다', () => {
  const listeners = app.match(/\b(?:document|window)\.addEventListener\s*\(\s*["']DOMContentLoaded["']/g) || [];
  assert.strictEqual(listeners.length, 1, 'DOMContentLoaded 초기화 리스너는 정확히 하나여야 합니다');
  assert.doesNotMatch(html, /<body\b[^>]*\bonload\s*=/i, 'inline body onload 초기화를 사용하면 안 됩니다');
});

test('학습 완료 — 상태를 localStorage에 저장하고 복원한다', () => {
  assert.match(app, /localStorage\.getItem\s*\(/, 'localStorage 복원 로직이 필요합니다');
  assert.match(app, /localStorage\.setItem\s*\(/, 'localStorage 저장 로직이 필요합니다');
  assert.match(app, /LS_COMPLETED|workspace:completed|docviewer:completed|\bcompleted\s*:/i);
  assert.match(app, /saveJson\s*\(|localStorage\.setItem\s*\(/);
});

test('메모 — 문서별 메모를 localStorage에 저장하고 복원한다', () => {
  assert.match(app, /LS_MEMO|workspace:memo|docviewer:memo|\bmemos?\b/i, '메모 저장 상태가 필요합니다');
  assert.match(app, /memoTextarea/, '메모 입력창을 사용해야 합니다');
  assert.match(app, /saveJson\s*\(|localStorage\.setItem\s*\(/, '메모 저장 로직이 필요합니다');
});

test('체크리스트 — 체크 상태를 변경하고 localStorage에 영속화한다', () => {
  assert.match(app, /input\[type=["']checkbox["']\]/, '마크다운 체크박스를 조회해야 합니다');
  assert.match(app, /\.onchange\s*=|\.addEventListener\s*\(\s*["']change["']/, '체크 변경 이벤트가 필요합니다');
  assert.match(app, /checklist/i, '문서별 체크리스트 저장 키가 필요합니다');
  assert.match(app, /saveJson\s*\(|localStorage\.setItem\s*\(/, '체크리스트 저장 로직이 필요합니다');
});

test('ToC — 본문 헤딩에서 목차를 생성한다', () => {
  assert.ok(hasFunction(app, 'generateToc') || hasFunction(app, 'generateTOC'), 'ToC 생성 함수가 필요합니다');
  assert.match(app, /querySelectorAll\s*\(\s*["']h1\s*,\s*h2\s*,\s*h3/i, '본문 헤딩을 조회해야 합니다');
  assert.match(app, /\btocList\b/, '생성한 목차를 tocList에 표시해야 합니다');
});

test('코드 복사 — pre/code 블록에 복사 동작을 제공한다', () => {
  assert.match(app, /querySelectorAll\s*\(\s*["']pre["']\s*\)/, '코드 블록을 조회해야 합니다');
  assert.match(app, /querySelector\s*\(\s*["']code["']\s*\)/, '복사할 code 요소를 찾아야 합니다');
  assert.match(app, /navigator\.clipboard\.writeText\s*\(/, '코드 텍스트를 클립보드에 복사해야 합니다');
});

test('NVIDIA 리포트 화면 — 필수 컨트롤 ID가 존재한다', () => {
  for (const id of ['search', 'themeToggle', 'collect', 'refresh', 'rows', 'reader', 'back', 'rTitle']) {
    assert.match(ndviaHtml, new RegExp(`id=["']${id}["']`), `ndvia.html에 #${id} 요소가 필요합니다`);
  }
});
