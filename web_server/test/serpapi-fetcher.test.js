const test = require('node:test');
const assert = require('node:assert');

const {
  fetchHackerNews,
  fetchAllNews,
  dedupeByUrl,
  parseArxivXml
} = require('../src/serpapi-fetcher');

test('fetchHackerNews resolves to an array (network, failure tolerated)', async () => {
  const results = await fetchHackerNews();
  assert.ok(Array.isArray(results), 'fetchHackerNews should resolve to an array');
});

test('fetchAllNews resolves to an array', async () => {
  const results = await fetchAllNews();
  assert.ok(Array.isArray(results), 'fetchAllNews should resolve to an array');
});

test('dedupeByUrl removes duplicate URLs (normalized)', () => {
  const input = [
    { title: 'A', url: 'https://example.com/a' },
    { title: 'A-dup', url: 'https://example.com/a' },
    { title: 'B', url: 'https://example.com/b' },
    { title: 'C', url: 'https://example.com/c#frag' },
    { title: 'C-dup', url: 'https://example.com/c' }
  ];

  const result = dedupeByUrl(input);
  assert.strictEqual(result.length, 3);
  assert.deepStrictEqual(result.map(r => r.title), ['A', 'B', 'C']);
});

test('dedupeByUrl keeps first occurrence and skips entries without url', () => {
  const input = [
    { title: 'first', url: 'https://example.com/x' },
    { title: 'no-url' },
    { title: 'second', url: 'https://example.com/x' }
  ];

  const result = dedupeByUrl(input);
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].title, 'first');
});

test('parseArxivXml extracts entries from Atom XML', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/2401.00001v1</id>
    <updated>2024-01-02T00:00:00Z</updated>
    <published>2024-01-01T00:00:00Z</published>
    <title>Large Language Models &amp; Reasoning</title>
    <summary>We study &lt;LLM&gt; reasoning.</summary>
    <link href="http://arxiv.org/abs/2401.00001v1" rel="alternate" type="text/html"/>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2401.00002v1</id>
    <published>2024-01-03T00:00:00Z</published>
    <title>Second Paper</title>
    <summary>Another summary.</summary>
    <link href="http://arxiv.org/abs/2401.00002v1" rel="alternate" type="text/html"/>
  </entry>
</feed>`;

  const entries = parseArxivXml(xml);
  assert.strictEqual(entries.length, 2);
  assert.strictEqual(entries[0].title, 'Large Language Models & Reasoning');
  assert.strictEqual(entries[0].url, 'http://arxiv.org/abs/2401.00001v1');
  assert.strictEqual(entries[0].summary, 'We study <LLM> reasoning.');
  assert.strictEqual(entries[0].publishedDate, '2024-01-01T00:00:00Z');
  assert.strictEqual(entries[0].source, 'arXiv');
  assert.strictEqual(entries[1].title, 'Second Paper');
});