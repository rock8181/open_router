const https = require('https');
const http = require('http');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TIMEOUT_MS = 10000;
const MAX_RESULTS = 8;
const MAX_REDIRECTS = 5;

const SOURCES = [
  {
    name: 'NVIDIA Developer',
    baseUrl: 'https://developer.nvidia.com',
    url: 'https://developer.nvidia.com/blog?search=LLM%20API'
  },
  {
    name: 'NVIDIA Nemotron Foundation Models',
    baseUrl: 'https://www.nvidia.com',
    url: 'https://www.nvidia.com/en-us/ai-data-science/foundation-models/nemotron/'
  },
  {
    name: 'NVIDIA Generative AI Blog',
    baseUrl: 'https://blogs.nvidia.com',
    url: 'https://blogs.nvidia.com/blog/category/generative-ai/'
  }
];

function decodeEntities(text) {
  if (text == null) return '';
  const named = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: '\'',
    nbsp: ' ',
    '#39': '\'',
    '#x27': '\''
  };
  return String(text).replace(/&(#(?:x[0-9a-fA-F]+|\d+)|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body.startsWith('#')) {
      const isHex = body[1] === 'x' || body[1] === 'X';
      const codePoint = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (Number.isFinite(codePoint)) {
        try {
          return String.fromCodePoint(codePoint);
        } catch (e) {
          return match;
        }
      }
      return match;
    }
    const lower = body.toLowerCase();
    return Object.prototype.hasOwnProperty.call(named, lower) ? named[lower] : match;
  });
}

function stripTags(html) {
  return decodeEntities(
    String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  ).replace(/\s+/g, ' ').trim();
}

function request(url, redirects = 0) {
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
        headers: { 'User-Agent': USER_AGENT }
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
          resolve(request(next, redirects + 1));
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
    req.setTimeout(TIMEOUT_MS, () => {
      req.destroy(new Error(`Request timeout (${TIMEOUT_MS}ms) for ${url}`));
    });
    req.on('error', reject);
  });
}

function normalizeUrl(baseUrl, href) {
  try {
    return new URL(decodeEntities(href), baseUrl).href;
  } catch (e) {
    return null;
  }
}

function parseAttributes(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(tag)) !== null) {
    const value = m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : m[5]);
    attrs[m[1].toLowerCase()] = decodeEntities(value);
  }
  return attrs;
}

function extractLinks(html, baseUrl) {
  const links = [];
  if (!html) return links;
  const re = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const tag = m[0].match(/^<a\b[^>]*>/i);
    if (!tag) continue;
    const attrs = parseAttributes(tag[0]);
    if (!attrs.href) continue;
    const href = normalizeUrl(baseUrl, attrs.href);
    if (!href) continue;
    const inner = m[0].slice(tag[0].length, m[0].length - '</a>'.length);
    const title = stripTags(inner);
    if (title) links.push({ url: href, title });
  }
  return links;
}

function extractTitle(html) {
  if (!html) return '';
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (m) {
    const t = stripTags(m[1]);
    if (t) return t;
  }
  const m2 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (m2) return stripTags(m2[1]);
  return '';
}

function extractSummary(html) {
  if (!html) return '';
  const metaRe = /<meta\b[^>]*>/gi;
  let m;
  while ((m = metaRe.exec(html)) !== null) {
    const attrs = parseAttributes(m[0]);
    const name = (attrs.name || attrs.property || '').toLowerCase();
    if (name === 'description' && attrs.content) {
      return decodeEntities(attrs.content).replace(/\s+/g, ' ').trim().slice(0, 300);
    }
  }
  const p = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (p) return stripTags(p[1]).slice(0, 300);
  return '';
}

function findJsonLdDate(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJsonLdDate(item);
      if (found) return found;
    }
    return null;
  }
  for (const key of ['datePublished', 'published', 'dateCreated', 'uploadDate']) {
    if (typeof node[key] === 'string' && node[key].trim()) return node[key].trim();
  }
  for (const value of Object.values(node)) {
    const found = findJsonLdDate(value);
    if (found) return found;
  }
  return null;
}

function extractDate(html) {
  if (!html) return null;
  const time = html.match(/<time\b[^>]*\bdatetime=["']([^"']+)["']/i);
  if (time) return decodeEntities(time[1]).trim();

  const ldRe = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = ldRe.exec(html)) !== null) {
    try {
      const data = JSON.parse(decodeEntities(m[1]).trim());
      const found = findJsonLdDate(data);
      if (found) return found;
    } catch (e) {
      const inline = m[1].match(/"(?:datePublished|published|dateCreated|uploadDate)"\s*:\s*"([^"]+)"/i);
      if (inline) return inline[1];
    }
  }

  const fallback = html.match(/"(?:datePublished|published)"\s*:\s*"([^"]+)"/i);
  if (fallback) return fallback[1];
  return null;
}

function isLlmRelated(url, text) {
  const combined = ((url || '') + ' ' + (text || '')).toLowerCase();
  return /llm|large[\s-]?language[\s-]?model|nemotron|foundation[\s-]?model|nvidia[\s-]?nim|aiperf|vllm|tensorrt|blackwell/.test(combined);
}

async function fetchPageInfo(link, sourceName) {
  const html = await request(link.url);
  return {
    title: extractTitle(html) || link.title,
    url: link.url,
    summary: extractSummary(html),
    publishedDate: extractDate(html),
    source: sourceName
  };
}

async function fetchNvidiaLLMInfo({ maxResults = MAX_RESULTS, sources = SOURCES } = {}) {
  const results = [];
  const seen = new Set();
  const limit = Number.isFinite(maxResults) && maxResults > 0 ? Math.floor(maxResults) : MAX_RESULTS;

  for (const source of sources || []) {
    if (results.length >= limit) break;
    let html;
    try {
      html = await request(source.url);
    } catch (e) {
      continue;
    }

    let links = [];
    try {
      links = extractLinks(html, source.baseUrl || source.url);
    } catch (e) {
      continue;
    }

    for (const link of links) {
      if (results.length >= limit) break;
      if (!isLlmRelated(link.url, link.title)) continue;
      if (seen.has(link.url)) continue;
      seen.add(link.url);
      try {
        results.push(await fetchPageInfo(link, source.name));
      } catch (e) {
        results.push({
          title: link.title,
          url: link.url,
          summary: '',
          publishedDate: null,
          source: source.name
        });
      }
    }
  }

  return results;
}

module.exports = {
  fetchNvidiaLLMInfo,
  decodeEntities,
  extractLinks,
  extractTitle,
  extractSummary,
  extractDate,
  isLlmRelated,
  request,
  SOURCES
};
