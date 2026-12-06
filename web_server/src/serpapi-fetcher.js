require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const https = require('https');
const http = require('http');

const SERPAPI_KEY = process.env.serpapi_key || process.env.SERPAPI_KEY;

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 5;
const MAX_NEWS_RESULTS = 10;
const ARXIV_MAX_RESULTS = 5;

function decodeEntities(text) {
  if (text == null) return '';
  const named = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ',
    '#39': '\'', '#x27': '\''
  };
  return String(text).replace(/&(#(?:x[0-9a-fA-F]+|\d+)|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body.startsWith('#')) {
      const isHex = body[1] === 'x' || body[1] === 'X';
      const codePoint = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (Number.isFinite(codePoint)) {
        try { return String.fromCodePoint(codePoint); } catch (e) { return match; }
      }
      return match;
    }
    const lower = body.toLowerCase();
    return Object.prototype.hasOwnProperty.call(named, lower) ? named[lower] : match;
  });
}

function cleanText(text) {
  if (text == null) return '';
  return decodeEntities(
    String(text)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  ).replace(/\s+/g, ' ').trim();
}

function request(url, { timeout = TIMEOUT_MS, redirects = 0 } = {}) {
  return new Promise((resolve, reject) => {
    let lib;
    try {
      lib = /^https:/i.test(url) ? https : http;
    } catch (e) {
      reject(e);
      return;
    }
    let req;
    try {
      req = lib.get(url, {
        headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/json, application/xml, text/xml, */*' }
      }, res => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirects >= MAX_REDIRECTS) {
            reject(new Error(`Too many redirects for ${url}`));
            return;
          }
          let next;
          try {
            next = new URL(res.headers.location, url).href;
          } catch (e) {
            reject(e);
            return;
          }
          resolve(request(next, { timeout, redirects: redirects + 1 }));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => {
          if (status >= 200 && status < 300) resolve(body);
          else reject(new Error(`HTTP ${status} for ${url}`));
        });
        res.on('error', reject);
      });
    } catch (e) {
      reject(e);
      return;
    }
    req.setTimeout(timeout, () => {
      req.destroy(new Error(`Request timeout (${timeout}ms) for ${url}`));
    });
    req.on('error', reject);
  });
}

function buildUrl(base, params) {
  const query = new URLSearchParams(params).toString();
  return `${base}?${query}`;
}

function normalizeUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(String(url).trim());
    parsed.hash = '';
    return parsed.href;
  } catch (e) {
    return String(url).trim();
  }
}

function dedupeByUrl(items) {
  const seen = new Set();
  const result = [];
  for (const item of items || []) {
    if (!item || !item.url) continue;
    const key = normalizeUrl(item.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

async function fetchLLMNews() {
  if (!SERPAPI_KEY) {
    console.warn('[serpapi-fetcher] SERPAPI 키가 설정되지 않아 Google News 수집을 건너뜁니다.');
    return [];
  }

  const url = buildUrl('https://serpapi.com/search.json', {
    q: 'LLM OR "large language model" OR AI',
    engine: 'google_news',
    api_key: SERPAPI_KEY
  });

  try {
    const raw = await request(url, { timeout: TIMEOUT_MS });
    const data = JSON.parse(raw);

    if (data.error) {
      console.error('[serpapi-fetcher] SerpAPI 에러:', data.error);
      return [];
    }

    const newsResults = Array.isArray(data.news_results) ? data.news_results : [];
    const results = [];

    for (const item of newsResults) {
      if (results.length >= MAX_NEWS_RESULTS) break;

      const link = item.link || item.url || '';
      if (!link) continue;

      results.push({
        title: cleanText(item.title),
        url: link,
        summary: cleanText(item.snippet || item.description || ''),
        publishedDate: item.iso_date || item.date || null,
        source: (item.source && (item.source.name || item.source)) || 'Google News'
      });
    }

    return results;
  } catch (e) {
    console.error('[serpapi-fetcher] Google News 수집 실패:', e.message);
    return [];
  }
}

function parseArxivXml(xml) {
  const entries = [];
  if (!xml) return entries;

  const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let entryMatch;
  while ((entryMatch = entryRe.exec(xml)) !== null) {
    const block = entryMatch[1];

    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const summaryMatch = block.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
    const publishedMatch = block.match(/<published\b[^>]*>([\s\S]*?)<\/published>/i);
    const updatedMatch = block.match(/<updated\b[^>]*>([\s\S]*?)<\/updated>/i);

    let link = '';
    const linkMatch = block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i);
    if (linkMatch) {
      link = decodeEntities(linkMatch[1]);
    } else {
      const idMatch = block.match(/<id\b[^>]*>([\s\S]*?)<\/id>/i);
      if (idMatch) link = cleanText(idMatch[1]);
    }

    const title = cleanText(titleMatch ? titleMatch[1] : '');
    if (!title && !link) continue;

    entries.push({
      title,
      url: link,
      summary: cleanText(summaryMatch ? summaryMatch[1] : ''),
      publishedDate: cleanText(publishedMatch ? publishedMatch[1] : (updatedMatch ? updatedMatch[1] : '')) || null,
      source: 'arXiv'
    });

    if (entries.length >= ARXIV_MAX_RESULTS) break;
  }

  return entries;
}

async function fetchArxivNews() {
  const url = buildUrl('http://export.arxiv.org/api/query', {
    search_query: 'all:LLM OR all:large language model',
    max_results: String(ARXIV_MAX_RESULTS)
  });

  try {
    const raw = await request(url, { timeout: TIMEOUT_MS });
    return parseArxivXml(raw);
  } catch (e) {
    console.error('[serpapi-fetcher] arXiv 수집 실패:', e.message);
    return [];
  }
}

async function fetchHackerNews() {
  const url = buildUrl('https://hn.algolia.com/api/v1/search', {
    query: 'LLM',
    tags: 'story'
  });

  try {
    const raw = await request(url, { timeout: TIMEOUT_MS });
    const data = JSON.parse(raw);
    const hits = Array.isArray(data.hits) ? data.hits : [];

    const results = [];
    for (const hit of hits) {
      const link = hit.url || (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '');
      if (!link) continue;

      results.push({
        title: cleanText(hit.title || hit.story_title || ''),
        url: link,
        points: typeof hit.points === 'number' ? hit.points : null,
        author: hit.author || null,
        created_at: hit.created_at || null,
        source: 'HackerNews'
      });
    }

    return results;
  } catch (e) {
    console.error('[serpapi-fetcher] HackerNews 수집 실패:', e.message);
    return [];
  }
}

async function fetchAllNews() {
  const settled = await Promise.allSettled([
    fetchLLMNews(),
    fetchArxivNews(),
    fetchHackerNews()
  ]);

  const merged = [];
  for (const result of settled) {
    if (result.status === 'fulfilled' && Array.isArray(result.value)) {
      merged.push(...result.value);
    }
  }

  return dedupeByUrl(merged);
}

module.exports = {
  fetchLLMNews,
  fetchArxivNews,
  fetchHackerNews,
  fetchAllNews,
  dedupeByUrl,
  parseArxivXml
};