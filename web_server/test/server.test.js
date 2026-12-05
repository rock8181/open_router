const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ndvia-server-test-'));
process.env.NVIDIA_DOCS_DIR = tmpDir;

const FAKE_INFOS = [
  {
    title: 'Test Doc Alpha',
    url: 'https://example.com/a',
    summary: 'Alpha 요약',
    content: 'Alpha 본문 내용',
    source: 'UnitTest',
    publishedDate: '2026-12-01'
  },
  {
    title: 'Test Doc &amp; Beta',
    url: 'https://example.com/b',
    summary: 'Beta 요약',
    content: 'Beta 본문 내용',
    source: 'UnitTest',
    publishedDate: '2026-12-02'
  }
];

const { createApp, startScheduler, collectNvidiaDocs } = require('../src/server');

let server;
let base;

test.before(async () => {
  const app = createApp({ fetcher: async () => FAKE_INFOS });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET /api/health returns ok', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.status, 'ok');
  assert.ok(typeof body.uptime === 'number');
});

test('GET /api/status returns schedule and idle state', async () => {
  const res = await fetch(`${base}/api/status`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.isRunning, false);
  assert.ok(body.schedule);
});

test('POST /api/collect saves documents with entity decoding', async () => {
  const res = await fetch(`${base}/api/collect`, { method: 'POST' });
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.success, true);
  assert.strictEqual(body.count, 2);
  assert.strictEqual(body.files.length, 2);
});

test('second collect is deduplicated', async () => {
  const res = await fetch(`${base}/api/collect`, { method: 'POST' });
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.count, 0);
  assert.strictEqual(body.skipped, 2);
});

test('GET /api/docs returns saved docs with decoded titles', async () => {
  const res = await fetch(`${base}/api/docs`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.count, 2);
  const titles = body.docs.map((d) => d.title);
  assert.ok(titles.includes('Test Doc Alpha'));
  assert.ok(titles.includes('Test Doc & Beta'));
});

test('GET /api/docs/:filename renders markdown to HTML', async () => {
  const listRes = await fetch(`${base}/api/docs`);
  const { docs } = await listRes.json();
  const target = docs[0];

  const res = await fetch(`${base}/api/docs/${encodeURIComponent(target.filename)}`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.ok(body.html.includes('<h1'), 'html should contain heading');
  assert.ok(body.raw.includes('# '));
  assert.ok(body.title.length > 0);
});

test('GET /api/docs/:filename rejects path traversal', async () => {
  const res = await fetch(`${base}/api/docs/${encodeURIComponent('../../../package.json')}`);
  assert.strictEqual(res.status, 400);
});

test('GET /api/docs/:filename returns 404 for missing file', async () => {
  const res = await fetch(`${base}/api/docs/nonexistent-file.md`);
  assert.strictEqual(res.status, 404);
});

test('DELETE /api/docs/:filename removes a document', async () => {
  const listRes = await fetch(`${base}/api/docs`);
  const { docs } = await listRes.json();
  const target = docs[0];

  const del = await fetch(`${base}/api/docs/${encodeURIComponent(target.filename)}`, { method: 'DELETE' });
  assert.strictEqual(del.status, 200);
  const delBody = await del.json();
  assert.strictEqual(delBody.success, true);

  const after = await fetch(`${base}/api/docs/${encodeURIComponent(target.filename)}`);
  assert.strictEqual(after.status, 404);
});

test('DELETE /api/docs/:filename rejects path traversal', async () => {
  const res = await fetch(`${base}/api/docs/${encodeURIComponent('../../../package.json')}`, { method: 'DELETE' });
  assert.strictEqual(res.status, 400);
});

test('scheduler: invalid cron expression throws', () => {
  assert.throws(() => startScheduler('not-a-cron'), /유효하지 않은 cron/);
});

test('scheduler: "off" disables scheduler', () => {
  assert.strictEqual(startScheduler('off'), null);
});

test('scheduler: valid expression returns a stoppable task', () => {
  const task = startScheduler('0 0 1 1 *');
  assert.ok(task);
  assert.strictEqual(typeof task.stop, 'function');
  task.stop();
});

test('collectNvidiaDocs dedups across runs', async () => {
  // 이전 테스트에서 남은 문서를 모두 삭제하고 깨끗한 상태에서 검증
  const listRes = await fetch(`${base}/api/docs`);
  const { docs } = await listRes.json();
  for (const doc of docs) {
    await fetch(`${base}/api/docs/${encodeURIComponent(doc.filename)}`, { method: 'DELETE' });
  }

  const first = await collectNvidiaDocs({ fetcher: async () => FAKE_INFOS });
  assert.strictEqual(first.count, 2);

  const second = await collectNvidiaDocs({ fetcher: async () => FAKE_INFOS });
  assert.strictEqual(second.count, 0);
  assert.strictEqual(second.skipped, 2);
});
