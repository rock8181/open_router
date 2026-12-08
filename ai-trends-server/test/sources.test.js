const test = require('node:test');
const assert = require('node:assert');

const { parseHackerNews } = require('../src/sources/hackernews');
const { parseArxiv } = require('../src/sources/arxiv');
const { parseRss } = require('../src/sources/rss');
const { parseSerpApiNews } = require('../src/sources/serpapi-news');
const rssSource = require('../src/sources/rss');

const HN_FIXTURE = {
  hits: [
    { objectID: '1', title: 'Show HN: AI 도구', url: 'https://example.com/ai-tool', created_at: '2026-12-05T10:00:00.000Z', story_text: null },
    { objectID: '2', title: 'Ask HN: 의견?', url: null, created_at: '2026-12-05T09:00:00.000Z' },
    { objectID: '3', title: 'LLM 논문 공개', url: 'https://arxiv.org/abs/2612.00001', created_at: '2026-12-05T08:00:00.000Z', story_text: '<p>It&#x27;s &amp; more</p>' }
  ]
};

const ARXIV_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/2612.00001v1</id>
    <published>2026-12-05T18:00:00Z</published>
    <title>Attention Is   Still All You Need</title>
    <summary>
      We propose a new method
      for faster inference.
    </summary>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2612.00002v1</id>
    <published>2026-12-04T12:30:00Z</published>
    <title>Scaling Laws Revisited</title>
    <summary>Scaling study.</summary>
  </entry>
</feed>`;

const RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>NVIDIA Blog</title>
  <item>
    <title><![CDATA[NVIDIA, 새 AI 칩 공개]]></title>
    <link>https://blogs.nvidia.com/blog/chip/?utm_source=rss</link>
    <description><![CDATA[<p>새 칩은 더 빠르다.</p>]]></description>
    <pubDate>Tue, 02 Dec 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>두 번째 글</title>
    <link>https://blogs.nvidia.com/blog/second</link>
    <description>설명 &amp; 요약</description>
    <pubDate>Mon, 01 Dec 2026 09:00:00 GMT</pubDate>
  </item>
</channel></rss>`;

test('parseHackerNews maps stories and drops items without url', () => {
  const items = parseHackerNews(HN_FIXTURE);
  assert.strictEqual(items.length, 2);
  assert.strictEqual(items[0].title, 'Show HN: AI 도구');
  assert.strictEqual(items[0].source, 'hackernews');
  assert.strictEqual(items[0].url, 'https://example.com/ai-tool');
  assert.strictEqual(items[1].summary, "It's & more");
});

test('parseHackerNews tolerates empty payload', () => {
  assert.deepStrictEqual(parseHackerNews(null), []);
  assert.deepStrictEqual(parseHackerNews({}), []);
});

test('parseArxiv parses atom entries and cleans whitespace', () => {
  const items = parseArxiv(ARXIV_FIXTURE);
  assert.strictEqual(items.length, 2);
  assert.strictEqual(items[0].title, 'Attention Is Still All You Need');
  assert.strictEqual(items[0].url, 'http://arxiv.org/abs/2612.00001v1');
  assert.strictEqual(new Date(items[0].publishedAt).toISOString(), '2026-12-05T18:00:00.000Z');
  assert.match(items[0].summary, /faster inference\.$/);
  assert.strictEqual(items[0].source, 'arxiv');
});

test('parseRss parses RSS items with CDATA and decodes entities', () => {
  const items = parseRss(RSS_FIXTURE, { source: 'nvidia' });
  assert.strictEqual(items.length, 2);
  assert.strictEqual(items[0].title, 'NVIDIA, 새 AI 칩 공개');
  assert.strictEqual(items[0].url, 'https://blogs.nvidia.com/blog/chip/?utm_source=rss');
  assert.strictEqual(items[0].summary, '새 칩은 더 빠르다.');
  assert.strictEqual(items[1].summary, '설명 & 요약');
  assert.strictEqual(items[0].source, 'nvidia');
});

test('rss fetchItems isolates failing feeds', async () => {
  const fetchImpl = async (url) => {
    if (String(url).includes('bad')) throw new Error('network down');
    return { ok: true, text: async () => RSS_FIXTURE };
  };
  const items = await rssSource.fetchItems({
    feeds: [
      { name: 'good', label: 'Good Feed', url: 'https://good.example/feed' },
      { name: 'bad', label: 'Bad Feed', url: 'https://bad.example/feed' }
    ],
    fetchImpl
  });
  assert.strictEqual(items.length, 2);
  assert.ok(items.every(i => i.source === 'good'));
});

test('rss fetchItems caps items per feed', async () => {
  const fetchImpl = async () => ({ ok: true, text: async () => RSS_FIXTURE });
  const items = await rssSource.fetchItems({
    feeds: [{ name: 'good', label: 'Good', url: 'https://good.example/feed' }],
    fetchImpl,
    maxItemsPerFeed: 1
  });
  assert.strictEqual(items.length, 1);
});

test('sources pass an AbortSignal to fetch (timeout)', async () => {
  let captured = null;
  const fetchImpl = async (url, options) => {
    captured = options;
    return { ok: true, json: async () => HN_FIXTURE };
  };
  const hn = require('../src/sources/hackernews');
  await hn.fetchItems({ fetchImpl });
  assert.ok(captured.signal instanceof AbortSignal);
});

test('parseSerpApiNews maps news_results', () => {
  const items = parseSerpApiNews({
    news_results: [
      { title: 'AI 반도체 신기술', link: 'https://news.example.com/1', source: { name: 'The Verge' }, date: '2일 전', snippet: '요약 문장' },
      { title: '링크 없는 항목' }
    ]
  });
  assert.strictEqual(items.length, 1);
  assert.strictEqual(items[0].title, 'AI 반도체 신기술');
  assert.strictEqual(items[0].url, 'https://news.example.com/1');
  assert.strictEqual(items[0].source, 'serpapi-news');
  assert.ok(items[0].tags.includes('GoogleNews'));
});
