const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unified-hub-test-'));
process.env.NVIDIA_DOCS_DIR = tmpDir;

const { createApp } = require('../src/server');

let server;
let base;

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET / 는 학습 허브로 리다이렉트한다', async () => {
  const res = await fetch(`${base}/`, { redirect: 'manual' });
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get('location'), '/hub.html');
});

test('GET /hub.html 은 통합 학습 허브를 제공한다', async () => {
  const res = await fetch(`${base}/hub.html`);
  assert.strictEqual(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('오늘 바로 쓰는 도구'));
  assert.ok(html.includes('hub.js'));
});

test('GET /trends 는 /trends/ 로 리다이렉트한다', async () => {
  const res = await fetch(`${base}/trends`, { redirect: 'manual' });
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get('location'), '/trends/');
});

test('GET /trends/ 는 AI 트렌드 대시보드를 제공한다', async () => {
  const res = await fetch(`${base}/trends/`);
  assert.strictEqual(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('AI 트렌드 허브'));
  assert.ok(html.includes('app.js'));
});

test('GET /trends/app.js 는 하위 경로에서도 동작하는 상대 API 경로를 쓴다', async () => {
  const res = await fetch(`${base}/trends/app.js`);
  assert.strictEqual(res.status, 200);
  const js = await res.text();
  assert.ok(js.includes("fetch('api/status')"));
  assert.ok(!js.includes("fetch('/api/"));
});

test('GET /trends/api/health 는 통합 서버 안에서 동작한다', async () => {
  const res = await fetch(`${base}/trends/api/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.status, 'ok');
});

test('GET /trends/api/items 는 페이지네이션 응답을 준다', async () => {
  const res = await fetch(`${base}/trends/api/items`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.items));
});

test('GET /trends/api/sources 는 소스 목록을 준다', async () => {
  const res = await fetch(`${base}/trends/api/sources`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.sources));
  assert.ok(body.sources.length > 0);
});

test('GET /bonuschip/ 은 계산기 사이트를 제공한다', async () => {
  const res = await fetch(`${base}/bonuschip/`);
  assert.strictEqual(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('<html'));
});

test('GET /bonuschip/css/base.css 는 정적 자산을 제공한다', async () => {
  const res = await fetch(`${base}/bonuschip/css/base.css`);
  assert.strictEqual(res.status, 200);
  assert.ok((res.headers.get('content-type') || '').includes('text/css'));
});
