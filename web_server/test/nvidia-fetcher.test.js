const test = require('node:test');
const assert = require('node:assert');

const {
  decodeEntities,
  extractTitle,
  extractSummary,
  extractLinks,
  extractDate,
  isLlmRelated
} = require('../src/nvidia-fetcher');

test('decodeEntities decodes named entities', () => {
  assert.strictEqual(decodeEntities('&amp;'), '&');
  assert.strictEqual(decodeEntities('&lt;tag&gt;'), '<tag>');
  assert.strictEqual(decodeEntities('&quot;hello&quot;'), '"hello"');
});

test('decodeEntities decodes hex and decimal numeric entities', () => {
  assert.strictEqual(decodeEntities('&#x2d;'), '-');
  assert.strictEqual(decodeEntities('&#8212;'), '—');
  assert.strictEqual(decodeEntities('&#39;'), '\'');
  assert.strictEqual(decodeEntities('&#x27;'), '\'');
});

test('decodeEntities decodes mixed content', () => {
  assert.strictEqual(
    decodeEntities('Fish &amp; Chips &#8212; &lt;best&gt; &#x2d; ever &quot;yes&quot;'),
    'Fish & Chips — <best> - ever "yes"'
  );
});

test('extractTitle extracts and cleans title tag', () => {
  assert.strictEqual(
    extractTitle('<title>  NVIDIA &amp; Nemotron  </title>'),
    'NVIDIA & Nemotron'
  );
});

test('extractTitle strips tags inside title', () => {
  assert.strictEqual(
    extractTitle('<title><span>NVIDIA</span> <b>AI</b></title>'),
    'NVIDIA AI'
  );
});

test('extractTitle falls back to first h1 when no title', () => {
  assert.strictEqual(
    extractTitle('<html><body><h1>  Hello &lt;World&gt;  </h1></body></html>'),
    'Hello <World>'
  );
});

test('extractSummary reads meta description', () => {
  assert.strictEqual(
    extractSummary('<meta name="description" content="요약 텍스트">'),
    '요약 텍스트'
  );
});

test('extractSummary handles content attribute before name', () => {
  assert.strictEqual(
    extractSummary('<meta content="역순 요약" name="description">'),
    '역순 요약'
  );
});

test('extractSummary decodes entities in meta description', () => {
  assert.strictEqual(
    extractSummary('<meta name="description" content="Fish &amp; Chips &#8212; tasty">'),
    'Fish & Chips — tasty'
  );
});

test('extractSummary falls back to first paragraph', () => {
  assert.strictEqual(
    extractSummary('<html><body><p>첫 번째 <b>문단</b>입니다.</p><p>두 번째</p></body></html>'),
    '첫 번째 문단입니다.'
  );
});

test('extractSummary limits to 300 chars', () => {
  const long = 'a'.repeat(400);
  assert.strictEqual(extractSummary(`<p>${long}</p>`).length, 300);
});

test('extractLinks converts relative URLs to absolute', () => {
  const html = '<a href="/blog/post-1">Post &amp; One</a>';
  const links = extractLinks(html, 'https://developer.nvidia.com');
  assert.strictEqual(links.length, 1);
  assert.strictEqual(links[0].url, 'https://developer.nvidia.com/blog/post-1');
  assert.strictEqual(links[0].title, 'Post & One');
});

test('extractLinks keeps absolute URLs and decodes titles', () => {
  const html = '<a href="https://example.com/a?x=1&amp;y=2" title="t">A &#8212; B</a>';
  const links = extractLinks(html, 'https://developer.nvidia.com');
  assert.strictEqual(links[0].url, 'https://example.com/a?x=1&y=2');
  assert.strictEqual(links[0].title, 'A — B');
});

test('extractDate reads time datetime attribute', () => {
  assert.strictEqual(
    extractDate('<time datetime="2026-11-01">November 1</time>'),
    '2026-11-01'
  );
});

test('extractDate reads datePublished from JSON-LD', () => {
  const html = '<script type="application/ld+json">{"@type":"NewsArticle","datePublished":"2026-10-15"}</script>';
  assert.strictEqual(extractDate(html), '2026-10-15');
});

test('isLlmRelated matches LLM keywords', () => {
  assert.strictEqual(isLlmRelated('https://x.com/a?q=nemotron', ''), true);
  assert.strictEqual(isLlmRelated('https://x.com/a', 'LLM inference'), true);
  assert.strictEqual(isLlmRelated('https://x.com/a', 'large language model news'), true);
  assert.strictEqual(isLlmRelated('hello world', ''), false);
});
