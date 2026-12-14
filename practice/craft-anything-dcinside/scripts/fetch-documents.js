'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
const ENV_FILE = path.join(ROOT_DIR, '.env');
const OUT_DIR = path.resolve(__dirname, '..', 'data');
const OUT_FILE = path.join(OUT_DIR, 'documents.json');
const EXCERPT_LENGTH = 120;

function parseEnv(text) {
  const env = {};
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      const end = value.indexOf(quote, 1);
      value = end === -1 ? value.slice(1) : value.slice(1, end);
    } else {
      const comment = value.indexOf(' #');
      if (comment !== -1) value = value.slice(0, comment).trim();
    }
    env[match[1]] = value;
  }
  return env;
}

function stripFrontmatter(content) {
  return String(content || '')
    .replace(/^\uFEFF/, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

function toExcerpt(content) {
  let text = stripFrontmatter(content);
  text = text.replace(/```[\s\S]*?```/g, ' ');
  text = text.replace(/~~~[\s\S]*?~~~/g, ' ');
  text = text.replace(/`([^`\n]*)`/g, '$1');
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
  text = text.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, '');
  text = text.replace(/^[ \t]*>[ \t]?/gm, '');
  text = text.replace(/^[ \t]*[-*+][ \t]+/gm, '');
  text = text.replace(/^[ \t]*\d+\.[ \t]+/gm, '');
  text = text.replace(/^\s*([-*_=])\1{2,}\s*$/gm, ' ');
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
  text = text.replace(/\|/g, ' ');
  text = text.replace(/[*_~]{1,3}/g, '');
  text = text.replace(/\s+/g, ' ').trim();
  return text.slice(0, EXCERPT_LENGTH);
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.filter(tag => typeof tag === 'string');
  if (typeof tags === 'string' && tags.trim()) {
    const raw = tags.trim();
    if (raw.startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter(tag => typeof tag === 'string');
      } catch {
        return raw.split(',').map(tag => tag.trim()).filter(Boolean);
      }
    }
    return raw.split(',').map(tag => tag.trim()).filter(Boolean);
  }
  return [];
}

async function main() {
  if (!fs.existsSync(ENV_FILE)) throw new Error(`Missing .env file at ${ENV_FILE}`);
  const env = parseEnv(fs.readFileSync(ENV_FILE, 'utf8'));

  const url = (env.SUPERBASE_URL || env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPERBASE_API_SECRET_KEY || env.SUPABASE_API_SECRET_KEY
    || env.SUPERBASE_API_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '';

  if (!url) throw new Error('Missing SUPABASE_URL (or SUPERBASE_URL) in .env');
  if (!key) throw new Error('Missing API key in .env: set SUPERBASE_API_SECRET_KEY or SUPABASE_API_SECRET_KEY');
  if (typeof fetch !== 'function') throw new Error('Node 18+ is required: global fetch is not available');

  const apiUrl = `${url}/rest/v1/documents?select=root,path,title,tags,content,updated_at&order=updated_at.desc`;
  const response = await fetch(apiUrl, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    let detail = response.statusText || '';
    try {
      const body = await response.json();
      detail = body.message || body.hint || detail;
    } catch {
      detail = response.statusText || detail;
    }
    throw new Error(`Supabase HTTP ${response.status}${detail ? ` - ${detail}` : ''}`);
  }

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected Supabase response: expected an array of documents');

  const documents = rows.map(row => {
    const content = typeof row.content === 'string' ? row.content : '';
    return {
      root: row.root || '',
      path: row.path || '',
      title: row.title || (row.path || '').split('/').pop() || '',
      tags: normalizeTags(row.tags),
      updatedAt: row.updated_at || '',
      size: content.length,
      excerpt: toExcerpt(content)
    };
  });

  const rootCounts = {};
  for (const doc of documents) rootCounts[doc.root] = (rootCounts[doc.root] || 0) + 1;
  const roots = Object.fromEntries(
    Object.entries(rootCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  );

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: 'supabase documents',
    count: documents.length,
    roots,
    documents
  };
  const json = `${JSON.stringify(payload, null, 2)}\n`;
  if (json.includes(key)) throw new Error('Refusing to write output: it would contain the API key');

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, json, 'utf8');

  if (fs.readFileSync(OUT_FILE, 'utf8').includes(key)) {
    fs.unlinkSync(OUT_FILE);
    throw new Error('Output verification failed: API key found in documents.json');
  }

  console.log(`Fetched ${documents.length} documents from Supabase`);
  for (const [root, count] of Object.entries(roots)) console.log(`  ${root}: ${count}`);
  console.log('First 5 titles:');
  documents.slice(0, 5).forEach((doc, index) => console.log(`  ${index + 1}. ${doc.title}`));
}

main().catch(err => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
