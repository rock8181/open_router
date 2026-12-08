const defaultFeeds = require('./rss-feeds');
const { stripHtml, fetchOptions } = require('./util');

function parseRss(xml, { source = 'rss' } = {}) {
  const text = String(xml || '');
  let blocks = [...text.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map(m => m[0]);
  if (!blocks.length) blocks = [...text.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map(m => m[0]);

  return blocks
    .map(block => {
      const get = (name) => {
        const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
        return match ? match[1] : '';
      };
      const atomLink = block.match(/<link[^>]*href="([^"]+)"[^>]*\/?>/i);
      const rawLink = get('link') || (atomLink ? atomLink[1] : '');
      const title = stripHtml(get('title'));
      const url = stripHtml(rawLink);
      if (!title || !url) return null;
      return {
        title,
        url,
        summary: stripHtml(get('description') || get('summary') || get('content')),
        source,
        publishedAt: get('pubDate') || get('published') || get('updated'),
        tags: ['AI', 'RSS', source]
      };
    })
    .filter(Boolean);
}

async function fetchItems({ feeds = defaultFeeds, fetchImpl = fetch, maxItemsPerFeed = 50 } = {}) {
  const settled = await Promise.allSettled(
    feeds.map(async feed => {
      const res = await fetchImpl(feed.url, fetchOptions());
      if (!res.ok) throw new Error(`${feed.name}: HTTP ${res.status}`);
      return parseRss(await res.text(), { source: feed.name }).slice(0, maxItemsPerFeed);
    })
  );
  const items = [];
  for (const result of settled) {
    if (result.status === 'fulfilled') items.push(...result.value);
    else console.warn('[rss] 피드 실패:', result.reason && result.reason.message);
  }
  return items;
}

module.exports = { name: 'rss', label: 'AI Lab RSS', fetchItems, parseRss };
