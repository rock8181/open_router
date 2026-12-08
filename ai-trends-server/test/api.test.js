const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

function seedStore() {
  const items = [
    { id: 'a1', title: 'OpenAI 새 모델', url: 'https://example.com/1', summary: '모델 공개', source: 'hackernews', tags: ['AI', '모델'], publishedAt: '2026-12-03T00:00:00.000Z', collectedAt: '2026-12-03T01:00:00.000Z', read: false, bookmarked: false },
    { id: 'b2', title: '구글 논문', url: 'https://example.com/2', summary: '논문 요약', source: 'arxiv', tags: ['논문'], publishedAt: '2026-12-02T00:00:00.000Z', collectedAt: '2026-12-02T01:00:00.000Z', read: false, bookmarked: false }
  ];
  return {
    list: ({ q = '', source = '', tag = '', limit = 20, offset = 0 } = {}) => {
      let filtered = items;
      if (source) filtered = filtered.filter(i => i.source === source);
      if (tag) filtered = filtered.filter(i => i.tags.includes(tag));
      if (q) filtered = filtered.filter(i => i.title.includes(q));
      return { count: Math.min(limit, filtered.length - offset), total: filtered.length, items: filtered.slice(offset, offset + limit) };
    },
    get: id => items.find(i => i.id === id) || null,
    upsertMany: async () => ({ saved: 0, skipped: 0 }),
    stats: () => ({ total: items.length, bySource: {}, lastCollectedAt: null })
  };
}

async function withServer(fn, options = {}) {
  const app = createApp({ store: seedStore(), sources: [], ...options });
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const { port } = server.address();
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('GET /api/items returns list with total', async () => {
  await withServer(async base => {
    const res = await fetch(`${base}/api/items`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.total, 2);
    assert.strictEqual(body.items.length, 2);
    assert.strictEqual(body.items[0].id, 'a1');
  });
});

test('GET /api/items supports source, tag, q filters and pagination', async () => {
  await withServer(async base => {
    assert.strictEqual((await (await fetch(`${base}/api/items?source=arxiv`)).json()).total, 1);
    assert.strictEqual((await (await fetch(`${base}/api/items?tag=${encodeURIComponent('모델')}`)).json()).total, 1);
    assert.strictEqual((await (await fetch(`${base}/api/items?q=${encodeURIComponent('논문')}`)).json()).total, 1);
    const page = await (await fetch(`${base}/api/items?limit=1&offset=1`)).json();
    assert.strictEqual(page.items.length, 1);
    assert.strictEqual(page.total, 2);
  });
});

test('GET /api/items rejects invalid limit and offset', async () => {
  await withServer(async base => {
    assert.strictEqual((await fetch(`${base}/api/items?limit=0`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/items?limit=abc`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/items?limit=101`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/items?offset=-1`)).status, 400);
  });
});

test('GET /api/items/:id returns item or 404', async () => {
  await withServer(async base => {
    const ok = await fetch(`${base}/api/items/a1`);
    assert.strictEqual(ok.status, 200);
    assert.strictEqual((await ok.json()).title, 'OpenAI 새 모델');
    const missing = await fetch(`${base}/api/items/does-not-exist`);
    assert.strictEqual(missing.status, 404);
    assert.strictEqual((await missing.json()).error.code, 'not_found');
  });
});

test('POST /api/collect runs collector from loopback without token', async () => {
  await withServer(async base => {
    const res = await fetch(`${base}/api/collect`, { method: 'POST' });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.deepStrictEqual(body.results, []);
  });
});

test('POST /api/items/:id/summarize returns LLM summary, 404, or 503', async () => {
  const fakeLlm = { isConfigured: () => true, summarize: async (item) => `요약: ${item.title}` };
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/items/a1/summarize`, { method: 'POST' });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.summary, '요약: OpenAI 새 모델');
    const missing = await fetch(`${base}/api/items/nope/summarize`, { method: 'POST' });
    assert.strictEqual(missing.status, 404);
  }, { llm: fakeLlm });

  await withServer(async (base) => {
    const res = await fetch(`${base}/api/items/a1/summarize`, { method: 'POST' });
    assert.strictEqual(res.status, 503);
    assert.strictEqual((await res.json()).error.code, 'llm_unavailable');
  }, { llm: { isConfigured: () => false } });
});

test('rate limits /api requests when limit exceeded', async () => {
  await withServer(async (base) => {
    const codes = [];
    for (let i = 0; i < 3; i += 1) codes.push((await fetch(`${base}/api/health`)).status);
    assert.deepStrictEqual(codes, [200, 200, 429]);
  }, { rateLimit: { windowMs: 60000, max: 2 } });
});

test('sets security headers', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`);
    assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(res.headers.get('x-frame-options'), 'DENY');
    assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  });
});
