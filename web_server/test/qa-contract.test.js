const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const path = require('path');

const PUBLIC = path.resolve(__dirname, '../public');
const SRC = path.resolve(__dirname, '../src');

function read(rel) {
  return fs.readFileSync(path.resolve(PUBLIC, rel), 'utf8');
}
function readSrc(rel) {
  return fs.readFileSync(path.resolve(SRC, rel), 'utf8');
}

function hasId(html, id) {
  return new RegExp(`id\\s*=\\s*['"]${id}['"]`).test(html);
}

test('QA 계약 — index.html에 필수 UI ID 존재 (중복 금지)', () => {
  const html = read('index.html');
  const required = [
    'searchInput','docsGrid','docsView','readerView','readerBack',
    'readerContent','readerToggleComplete','tocList','memoTextarea',
    'memoSave','memoClear','themeToggle','statusFilter','sortSelect',
    'overallProgress','overallProgressFill'
  ];
  const missing = required.filter(id => !hasId(html, id));
  const dup = required.filter(id => (html.match(new RegExp(`id\\s*=\\s*['"]${id}['"]`, 'g')) || []).length > 1);
  assert.deepEqual(missing, [], `누락 ID: ${missing.join(', ')}`);
  assert.deepEqual(dup, [], `중복 ID: ${dup.join(', ')}`);
});

test('QA 계약 — 모바일/접근성 CSS 레이어 존재', () => {
  assert.ok(fs.existsSync(path.resolve(PUBLIC, 'mobile.css')), 'mobile.css 누락');
  assert.ok(fs.existsSync(path.resolve(PUBLIC, 'a11y.css')), 'a11y.css 누락');
  const html = read('index.html');
  assert.ok(html.includes('mobile.css'), 'index.html에 mobile.css 링크 누락');
  assert.ok(html.includes('a11y.css'), 'index.html에 a11y.css 링크 누락');
});

test('QA 계약 — 서버 XSS 방지 헬퍼 존재', () => {
  const src = readSrc('supabase-docs.js');
  assert.ok(/function sanitizeHtml/.test(src), 'supabase-docs.js에 sanitizeHtml 누락');
  assert.ok(/sanitizeHtml\(.*marked\.parse/.test(src) || /marked\.parse.*sanitizeHtml/.test(src), '서버 렌더 HTML에 sanitizeHtml 미적용');
});

test('QA 계약 — 클라이언트 문서 렌더는 DOMPurify 사용', () => {
  const app = read('app.js');
  assert.ok(/DOMPurify\.sanitize\(marked\.parse/.test(app), '리더 본문 DOMPurify 정제 누락');
  // 사용자 생성 콘텐츠(raw HTML) innerHTML 직접 삽입 금지: readerContent에 marked.parse 결과는 DOMPurify로 감싸야 함
  const markedUses = app.match(/readerContent\.innerHTML\s*=\s*`[^`]*\$\{[^`]*marked\.parse[^`]*\`/g) || [];
  assert.deepEqual(markedUses, [], '리더 본문에 미정제 마크다운 템플릿 삽입');
});

test('QA 계약 — 도큐먼트 라우트 경로 탐색 차단', () => {
  const src = readSrc('document-routes.js');
  assert.ok(/hasUnsafePath/.test(src), '경로 탐색 차단 함수 누락');
  assert.ok(/\.\./.test(src), '.. 차단 로직 누락');
});

test('QA 계약 — 앱 초기화 단일화 (DOMContentLoaded 1회, 인라인 onload 없음)', () => {
  const app = read('app.js');
  const html = read('index.html');
  const listeners = (app.match(/DOMContentLoaded/g) || []).length;
  assert.strictEqual(listeners, 1, `DOMContentLoaded 리스너는 1개여야 함 (${listeners})`);
  assert.ok(!/<body\b[^>]*\bonload\s*=/i.test(html), '인라인 body onload 금지');
});

test('QA 계약 — 메모/완료/체크리스트 localStorage 키 존재', () => {
  const app = read('app.js');
  assert.ok(/workspace:completed/.test(app), '완료 스토리지 키 누락');
  assert.ok(/workspace:memo/.test(app), '메모 스토리지 키 누락');
  assert.ok(/workspace:checklist/.test(app), '체크리스트 스토리지 키 누락');
});

test('QA 계약 — 검색/체크리스트/ToC/코드복사 구현 연결', () => {
  const app = read('app.js');
  assert.ok(/searchInput/.test(app), '검색 입력 연결 누락');
  assert.ok(/generateToc/.test(app), 'ToC 생성 함수 누락');
  assert.ok(/navigator\.clipboard\.writeText/.test(app), '클립보드 복사 API 누락');
  assert.ok(/input\[type=["']checkbox["']\]/.test(app), '체크박스 조회 누락');
});

test('QA 계약 — supabase-docs 태그 추출/목록 함수 존재', () => {
  const src = readSrc('supabase-docs.js');
  assert.ok(/function extractTags/.test(src), 'extractTags 누락');
  assert.ok(/function listDocumentsFromSupabase/.test(src), 'listDocumentsFromSupabase 누락');
  assert.ok(/function listTagsFromSupabase/.test(src), 'listTagsFromSupabase 누락');
});
