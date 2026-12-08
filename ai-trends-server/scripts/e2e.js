const { createApp } = require('../src/app');
const { createStore } = require('../src/store');
const fs = require('fs');
const os = require('os');
const path = require('path');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-trends-e2e-'));
  const store = createStore(path.join(dir, 'items.json'));
  await store.upsertMany([
    { title: '시드 아이템', url: 'https://example.com/seed', source: 'seed', summary: '시드 요약', tags: ['AI', '테스트'], publishedAt: '2026-12-01T00:00:00.000Z' }
  ]);
  const sources = [{
    name: 'stub',
    label: 'Stub',
    fetchItems: async () => ([
      { title: 'E2E 새 아이템', url: 'https://example.com/e2e-new', source: 'stub', summary: '수집 테스트', tags: ['AI'], publishedAt: '2026-12-02T00:00:00.000Z' }
    ])
  }];

  const app = createApp({ store, sources, llm: { isConfigured: () => false } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.on('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const checks = [];
  const check = async (name, fn) => {
    try {
      await fn();
      checks.push({ name, ok: true });
    } catch (err) {
      checks.push({ name, ok: false, error: err.message });
    }
  };
  const expectStatus = async (url, status) => {
    const res = await fetch(`${base}${url}`);
    if (res.status !== status) throw new Error(`${url} → ${res.status} (기대 ${status})`);
    return res;
  };

  await check('GET /api/health 200', () => expectStatus('/api/health', 200));
  await check('GET /api/items 200 + 시드 1건', async () => {
    const body = await (await expectStatus('/api/items', 200)).json();
    if (body.total !== 1) throw new Error(`total=${body.total}`);
  });
  await check('GET /api/items?limit=0 400', () => expectStatus('/api/items?limit=0', 400));
  await check('GET /api/items/:id 404', () => expectStatus('/api/items/unknown', 404));
  await check('POST /api/collect 200 + 저장 + 중복 없음', async () => {
    const res = await fetch(`${base}/api/collect`, { method: 'POST' });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    const body = await res.json();
    const saved = (body.results || []).reduce((sum, r) => sum + (r.saved || 0), 0);
    if (saved !== 1) throw new Error(`saved=${saved}`);
    const again = await (await fetch(`${base}/api/collect`, { method: 'POST' })).json();
    const savedAgain = (again.results || []).reduce((sum, r) => sum + (r.saved || 0), 0);
    if (savedAgain !== 0) throw new Error(`중복 저장 ${savedAgain}건`);
    const list = await (await fetch(`${base}/api/items`)).json();
    if (list.total !== 2) throw new Error(`total=${list.total}`);
  });
  await check('GET /api/status 200', () => expectStatus('/api/status', 200));
  await check('GET /api/sources 200', () => expectStatus('/api/sources', 200));
  await check('POST /api/items/:id/summarize 503 (LLM 미설정)', async () => {
    const list = await (await fetch(`${base}/api/items`)).json();
    const res = await fetch(`${base}/api/items/${list.items[0].id}/summarize`, { method: 'POST' });
    if (res.status !== 503) throw new Error(`status ${res.status}`);
  });
  await check('정적 자산 200 (index/app/style/manifest/sw/status)', async () => {
    for (const asset of ['/', '/app.js', '/style.css', '/manifest.webmanifest', '/sw.js', '/status.html', '/status.js', '/icon.svg']) {
      await expectStatus(asset, 200);
    }
  });
  await check('보안 헤더 (nosniff, CSP)', async () => {
    const res = await fetch(`${base}/api/health`);
    if (res.headers.get('x-content-type-options') !== 'nosniff') throw new Error('nosniff 없음');
    if (!res.headers.get('content-security-policy')) throw new Error('CSP 없음');
  });

  await new Promise(resolve => server.close(resolve));

  const failed = checks.filter(c => !c.ok);
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.ok ? '' : ` → ${c.error}`}`);
  console.log(`\n${checks.length - failed.length}/${checks.length} 통과`);
  process.exit(failed.length ? 1 : 0);
})();
