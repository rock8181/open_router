const { decodeEntities, fetchOptions } = require('./util');

const FEED_URL = 'http://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=20';

function entryTag(block, name) {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return match ? decodeEntities(match[1]).replace(/\s+/g, ' ').trim() : '';
}

function parseArxiv(xml) {
  const text = String(xml || '');
  const entries = [...text.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map(m => m[0]);
  return entries
    .map(block => {
      const url = entryTag(block, 'id');
      const title = entryTag(block, 'title');
      if (!url || !title) return null;
      return {
        title,
        url,
        summary: entryTag(block, 'summary'),
        source: 'arxiv',
        publishedAt: entryTag(block, 'published') || entryTag(block, 'updated'),
        tags: ['AI', 'arXiv', '논문']
      };
    })
    .filter(Boolean);
}

async function fetchItems({ fetchImpl = fetch, url = FEED_URL } = {}) {
  const res = await fetchImpl(url, fetchOptions());
  if (!res.ok) throw new Error(`arXiv 응답 오류: ${res.status}`);
  return parseArxiv(await res.text());
}

module.exports = { name: 'arxiv', label: 'arXiv (cs.AI, cs.LG)', fetchItems, parseArxiv };
