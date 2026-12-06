const https = require('https');
const http = require('http');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 5;

const DEFAULT_QUERY = 'AI OR LLM OR "foundation model" OR NVIDIA OR Nemotron OR transformer OR "large language model" OR AIPerf OR Blackwell OR generative AI OR generative model OR vllm OR tensorrt OR tensor parallel OR inference OR Blackwell';
const DEFAULT_HL = 'ko';
const DEFAULT_GL = 'kr';
const DEFAULT_MAX_RESULTS = 10;

const LLM_KEYWORDS = [
  'llm', 'large[\\s-]?language[\\s-]?model', 'foundation[\\s-]?model',
  'nvidia', 'nemotron', 'transformer', 'blackwell',
  'aiperf', 'vllm', 'tensorrt', 'tensor[\\s-]?parallel',
  'inference', 'blackwell', 'generative[\\s-]?ai',
  'generative[\\s-]?model', 'foundation[\\s-]?model',
  'nvidia[\\s-]?nim', 'nvidia[\\s-]?ai', 'nvidia[\\s-]?gpu',
  'h100', 'h200', 'gb200', 'grace[\\s-]?hopper',
  'cuda', 'triton', 'tensorrt-llm', 'nemo'
].join('|');

function isLlmRelated(text) {
  if (!text) return false;
  const combined = String(text).toLowerCase();
  const re = new RegExp(LLM_KEYWORDS, 'i');
  return re.test(combined);
}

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

function buildSerpApiUrl(params) {
  const base = 'https://serpapi.com/search';
  const query = new URLSearchParams(params).toString();
  return `${base}?${query}`;
}

async function fetchGoogleNews(options = {}) {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) {
    console.warn('[serpapi-news] SERPAPI_KEY 환경변수가 설정되지 않음. 수집을 건너뜁니다.');
    return { count: 0, skipped: 0, files: [], warning: 'SERPAPI_KEY not set' };
  }

  const query = options.query || process.env.GOOGLE_NEWS_QUERY || DEFAULT_QUERY;
  const hl = options.hl || process.env.GOOGLE_NEWS_HL || DEFAULT_HL;
  const gl = options.gl || process.env.GOOGLE_NEWS_GL || DEFAULT_GL;
  const maxResults = options.maxResults || parseInt(process.env.GOOGLE_NEWS_MAX_RESULTS || String(DEFAULT_MAX_RESULTS), 10);
  const noCache = options.noCache !== undefined ? options.noCache : false;

  const params = {
    api_key: apiKey,
    engine: 'google_news',
    q: query,
    hl: hl,
    gl: gl,
    output: 'json',
    no_cache: noCache ? 'true' : 'false'
  };

  const url = buildSerpApiUrl(params);

  console.log('[serpapi-news] Google News 검색 요청:', url.replace(apiKey, '***'));

  let responseText;
  try {
    responseText = await request(url);
  } catch (e) {
    console.error('[serpapi-news] 요청 실패:', e.message);
    throw new Error(`SerpApi 요청 실패: ${e.message}`);
  }

  let data;
  try {
    data = JSON.parse(responseText);
  } catch (e) {
    console.error('[serpapi-news] JSON 파싱 실패:', e.message);
    throw new Error(`SerpApi 응답 파싱 실패: ${e.message}`);
  }

  if (data.error) {
    console.error('[serpapi-news] API 에러:', data.error);
    throw new Error(`SerpApi 에러: ${data.error}`);
  }

  const newsResults = data.news_results || [];
  console.log(`[serpapi-news] 원본 결과 ${newsResults.length}개 수신`);

  const results = [];
  const seenUrls = new Set();
  const limit = Number.isFinite(maxResults) && maxResults > 0 ? Math.floor(maxResults) : DEFAULT_MAX_RESULTS;

  for (const item of newsResults) {
    if (results.length >= limit) break;

    const title = item.title || '';
    const link = item.link || '';
    const sourceName = item.source?.name || 'Unknown';
    const snippet = item.snippet || '';
    const date = item.date || '';
    const isoDate = item.iso_date || null;
    const thumbnail = item.thumbnail || null;
    const thumbnailSmall = item.thumbnail_small || null;

    if (!link || seenUrls.has(link)) continue;
    seenUrls.add(link);

    const combinedText = `${title} ${snippet} ${sourceName}`;
    if (!isLlmRelated(combinedText)) continue;

    const info = {
      title: decodeEntities(title),
      url: link,
      summary: stripTags(snippet),
      publishedDate: isoDate || date,
      source: sourceName,
      thumbnail: thumbnail,
      thumbnailSmall: thumbnailSmall,
      collectedAt: new Date().toISOString()
    };

    results.push(info);
  }

  console.log(`[serpapi-news] 필터링 후 ${results.length}개 선택 (제한: ${limit})`);
  return results;
}

function buildMarkdown(info) {
  const fm = [
    '---',
    `title: "${info.title.replace(/"/g, '\\"')}"`,
    `source: "${info.source.replace(/"/g, '\\"')}"`,
    `url: "${info.url}"`,
    `publishedDate: "${info.publishedDate || ''}"`,
    `thumbnail: "${info.thumbnail || ''}"`,
    `snippet: "${String(info.summary).replace(/"/g, '\\"').slice(0, 200)}"`,
    'tags: ["AI", "LLM", "News", "GoogleNews"]',
    `collectedAt: "${info.collectedAt}"`,
    '---',
    '',
    `# ${info.title}`,
    '',
    `**출처:** ${info.source}  `,
    `**게시일:** ${info.publishedDate || '알 수 없음'}  `,
    `**원문:** [링크](${info.url})`,
    ''
  ];

  if (info.thumbnail) {
    fm.push(`![썸네일](${info.thumbnail})`);
    fm.push('');
  }

  fm.push('## 요약');
  fm.push('');
  fm.push(info.summary || '요약 정보 없음');
  fm.push('');

  return fm.join('\n');
}

module.exports = {
  fetchGoogleNews,
  buildMarkdown,
  isLlmRelated,
  decodeEntities,
  stripTags,
  request,
  DEFAULT_QUERY,
  DEFAULT_HL,
  DEFAULT_GL,
  DEFAULT_MAX_RESULTS
};