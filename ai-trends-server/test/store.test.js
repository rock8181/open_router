const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createStore, normalizeUrl, makeId, normalizeItem } = require('../src/store');

function tmpFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-trends-store-'));
  return path.join(dir, 'items.json');
}

function sample(overrides = {}) {
  return {
    title: '샘플 AI 뉴스',
    url: 'https://example.com/news/1',
    summary: '요약',
    source: 'hackernews',
    publishedAt: '2026-12-01T00:00:00.000Z',
    tags: ['AI'],
    ...overrides
  };
}

test('normalizeUrl strips tracking params and normalizes variants', () => {
  assert.strictEqual(
    normalizeUrl('https://Example.com/a/?utm_source=x&utm_medium=y&b=2&a=1'),
    'https://example.com/a?a=1&b=2'
  );
  assert.strictEqual(
    normalizeUrl('http://example.com/a?utm_campaign=z'),
    normalizeUrl('https://example.com/a/')
  );
});

test('makeId is stable across URL variants', () => {
  assert.strictEqual(
    makeId('https://example.com/post?utm_source=hn'),
    makeId('http://example.com/post/')
  );
  assert.match(makeId('https://example.com/post'), /^[0-9a-f]{40}$/);
});

test('normalizeItem fills defaults and rejects empty url', () => {
  const item = normalizeItem({ title: '  제목  ', url: 'https://example.com/x' });
  assert.strictEqual(item.title, '제목');
  assert.strictEqual(item.source, 'unknown');
  assert.deepStrictEqual(item.tags, []);
  assert.strictEqual(item.read, false);
  assert.strictEqual(item.bookmarked, false);
  assert.match(item.id, /^[0-9a-f]{40}$/);
  assert.strictEqual(normalizeItem({ title: 'no url' }), null);
});

test('upsertMany dedupes within batch and against existing, persists to disk', async () => {
  const file = tmpFile();
  const store = createStore(file);
  const first = await store.upsertMany([
    sample({ url: 'https://example.com/post?utm_source=a' }),
    sample({ url: 'https://example.com/post/' })
  ]);
  assert.deepStrictEqual(first, { saved: 1, skipped: 1, pruned: 0 });

  const second = await store.upsertMany([sample({ url: 'http://example.com/post' })]);
  assert.deepStrictEqual(second, { saved: 0, skipped: 1, pruned: 0 });

  const reloaded = createStore(file);
  assert.strictEqual(reloaded.stats().total, 1);
});

test('list filters by q, source, tag and paginates', async () => {
  const store = createStore(tmpFile());
  await store.upsertMany([
    sample({ url: 'https://example.com/1', title: 'OpenAI 새 모델', source: 'hackernews', tags: ['AI', '모델'], publishedAt: '2026-12-03T00:00:00.000Z' }),
    sample({ url: 'https://example.com/2', title: '구글 논문 공개', source: 'arxiv', tags: ['논문'], publishedAt: '2026-12-02T00:00:00.000Z' }),
    sample({ url: 'https://example.com/3', title: 'NVIDIA 칩 발표', source: 'nvidia', tags: ['AI', '하드웨어'], publishedAt: '2026-12-01T00:00:00.000Z' })
  ]);

  assert.strictEqual(store.list({}).total, 3);
  assert.strictEqual(store.list({}).items[0].title, 'OpenAI 새 모델');
  assert.strictEqual(store.list({ q: '논문' }).total, 1);
  assert.strictEqual(store.list({ source: 'arvix' }).total, 0);
  assert.strictEqual(store.list({ source: 'arxiv' }).total, 1);
  assert.strictEqual(store.list({ tag: 'AI' }).total, 2);

  const page = store.list({ limit: 1, offset: 1 });
  assert.strictEqual(page.items.length, 1);
  assert.strictEqual(page.total, 3);
  assert.strictEqual(page.items[0].title, '구글 논문 공개');
});

test('concurrent upserts preserve all items', async () => {
  const file = tmpFile();
  const store = createStore(file);
  await Promise.all([
    store.upsertMany([sample({ url: 'https://example.com/a' })]),
    store.upsertMany([sample({ url: 'https://example.com/b' })]),
    store.upsertMany([sample({ url: 'https://example.com/c' })])
  ]);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(raw.items.length, 3);
  assert.strictEqual(createStore(file).stats().total, 3);
});

test('enforces maxItems retention by pruning oldest', async () => {
  const file = tmpFile();
  const store = createStore(file, { maxItems: 2 });
  await store.upsertMany([sample({ url: 'https://example.com/1', publishedAt: '2026-12-01T00:00:00.000Z' })]);
  await store.upsertMany([sample({ url: 'https://example.com/2', publishedAt: '2026-12-02T00:00:00.000Z' })]);
  const result = await store.upsertMany([sample({ url: 'https://example.com/3', publishedAt: '2026-12-03T00:00:00.000Z' })]);
  assert.strictEqual(result.pruned, 1);
  const { items } = store.list({});
  assert.deepStrictEqual(items.map(i => i.url), ['https://example.com/3', 'https://example.com/2']);
  assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).items.length, 2);
});
