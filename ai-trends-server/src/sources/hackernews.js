const { fetchOptions, stripHtml } = require('./util');

const FEED_URL = 'https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&hitsPerPage=30';

function parseHackerNews(json) {
  const hits = json && Array.isArray(json.hits) ? json.hits : [];
  return hits
    .filter(hit => hit && hit.title && hit.url)
    .map(hit => ({
      title: hit.title,
      url: hit.url,
      summary: stripHtml(hit.story_text),
      source: 'hackernews',
      publishedAt: hit.created_at,
      tags: ['AI', 'HackerNews']
    }));
}

async function fetchItems({ fetchImpl = fetch, url = FEED_URL } = {}) {
  const res = await fetchImpl(url, fetchOptions());
  if (!res.ok) throw new Error(`Hacker News 응답 오류: ${res.status}`);
  return parseHackerNews(await res.json());
}

module.exports = { name: 'hackernews', label: 'Hacker News', fetchItems, parseHackerNews };
