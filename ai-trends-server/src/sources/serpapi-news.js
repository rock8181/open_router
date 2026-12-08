const { fetchOptions } = require('./util');

function getSerpApiKey() {
  return process.env.SERPAPI_KEY || process.env.serpapi_key || '';
}

function isConfigured() {
  return Boolean(getSerpApiKey());
}

function parseSerpApiNews(json) {
  const results = json && Array.isArray(json.news_results) ? json.news_results : [];
  return results
    .filter(item => item && item.title && item.link)
    .map(item => ({
      title: item.title,
      url: item.link,
      summary: item.snippet || '',
      source: 'serpapi-news',
      publishedAt: item.date || undefined,
      tags: ['AI', '뉴스', 'GoogleNews', ...(item.source && item.source.name ? [item.source.name] : [])]
    }));
}

async function fetchItems({ fetchImpl = fetch, query = process.env.SERP_QUERY || 'AI technology' } = {}) {
  const key = getSerpApiKey();
  if (!key) {
    console.warn('[serpapi-news] SERPAPI_KEY 미설정 - 건너뜀');
    return [];
  }
  const url = `https://serpapi.com/search.json?engine=google_news&q=${encodeURIComponent(query)}&hl=ko&gl=kr&api_key=${encodeURIComponent(key)}`;
  const res = await fetchImpl(url, fetchOptions());
  if (!res.ok) throw new Error(`SerpAPI 응답 오류: ${res.status}`);
  return parseSerpApiNews(await res.json());
}

module.exports = { name: 'serpapi-news', label: 'Google News (SerpAPI)', fetchItems, parseSerpApiNews, isConfigured, getSerpApiKey };
