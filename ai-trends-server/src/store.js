const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'gclid', 'fbclid', 'igshid', 'mc_cid', 'mc_eid', 'ref', 'ref_src', 'spm', 'si', 'source'
]);

function normalizeUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  let url;
  try {
    url = new URL(value);
  } catch {
    return value;
  }
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  if (url.protocol === 'http:') url.protocol = 'https:';
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  url.pathname = url.pathname.replace(/\/+$/, '');
  return url.toString().replace(/\/$/, '');
}

function makeId(url) {
  return crypto.createHash('sha1').update(normalizeUrl(url)).digest('hex');
}

function cleanText(value, max = 500) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function toIso(value, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function normalizeItem(raw) {
  if (!raw) return null;
  const url = String(raw.url || '').trim();
  if (!url) return null;
  const collectedAt = toIso(raw.collectedAt, new Date().toISOString());
  const tags = [...new Set((Array.isArray(raw.tags) ? raw.tags : [])
    .map(t => cleanText(t, 40))
    .filter(Boolean))].slice(0, 10);
  return {
    id: raw.id || makeId(url),
    title: cleanText(raw.title, 200) || '(제목 없음)',
    url,
    summary: cleanText(raw.summary, 500),
    source: cleanText(raw.source, 40).toLowerCase() || 'unknown',
    publishedAt: toIso(raw.publishedAt, collectedAt),
    tags,
    collectedAt,
    read: Boolean(raw.read),
    bookmarked: Boolean(raw.bookmarked)
  };
}

function atomicWrite(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

function createStore(filePath, options = {}) {
  const maxItems = Number.isFinite(options.maxItems) ? options.maxItems : Infinity;
  let items = null;
  let writeChain = Promise.resolve();

  function load() {
    if (items !== null) return items;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      items = Array.isArray(parsed.items) ? parsed.items : [];
    } catch {
      items = [];
    }
    return items;
  }

  function snapshot() {
    return JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), items: load() }, null, 2);
  }

  function persist() {
    const content = snapshot();
    writeChain = writeChain.then(() => atomicWrite(filePath, content)).catch((err) => {
      console.error('[store] 저장 실패:', err.message);
    });
    return writeChain;
  }

  function upsertMany(rawItems) {
    const existing = new Map(load().map(item => [item.id, item]));
    let saved = 0;
    let skipped = 0;
    for (const raw of rawItems || []) {
      const item = normalizeItem(raw);
      if (!item || existing.has(item.id)) {
        skipped += 1;
        continue;
      }
      existing.set(item.id, item);
      items.push(item);
      saved += 1;
    }
    let pruned = 0;
    if (saved && items.length > maxItems) {
      const kept = items
        .slice()
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
        .slice(0, maxItems);
      pruned = items.length - kept.length;
      const keptIds = new Set(kept.map(item => item.id));
      items = items.filter(item => keptIds.has(item.id));
    }
    if (!saved) return Promise.resolve({ saved, skipped, pruned: 0 });
    return persist().then(() => ({ saved, skipped, pruned }));
  }

  function list({ q = '', source = '', tag = '', limit = 20, offset = 0 } = {}) {
    const query = String(q).toLowerCase();
    const src = String(source).toLowerCase();
    const filtered = load().filter(item => {
      if (src && item.source !== src) return false;
      if (tag && !item.tags.some(t => t.toLowerCase() === String(tag).toLowerCase())) return false;
      if (query) {
        const haystack = `${item.title} ${item.summary} ${item.tags.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    filtered.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || String(b.collectedAt).localeCompare(String(a.collectedAt)));
    return {
      count: Math.max(0, Math.min(limit, filtered.length - offset)),
      total: filtered.length,
      items: filtered.slice(offset, offset + limit)
    };
  }

  function get(id) {
    return load().find(item => item.id === id) || null;
  }

  function stats() {
    const all = load();
    const bySource = {};
    let lastCollectedAt = null;
    for (const item of all) {
      bySource[item.source] = (bySource[item.source] || 0) + 1;
      if (!lastCollectedAt || item.collectedAt > lastCollectedAt) lastCollectedAt = item.collectedAt;
    }
    return { total: all.length, bySource, lastCollectedAt };
  }

  return { list, get, upsertMany, stats };
}

module.exports = { createStore, normalizeUrl, makeId, normalizeItem };
