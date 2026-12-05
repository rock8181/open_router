require('dotenv').config({ path: require('path').resolve(__dirname, '../..', '.env') });
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const DOC_ROOT = path.resolve(__dirname, '../../doc');
const SUPABASE_URL = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPERBASE_URL or SUPERBASE_API_SECRET_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
const { marked } = require('marked');

function extractTags(content) {
  const tags = new Set();
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (frontmatter) {
    const inline = frontmatter[1].match(/^tags:[ \t]*\[?([^\]\n]+)\]?[ \t]*$/m);
    if (inline) inline[1].split(/[\s,]+/).forEach(t => tags.add(t.replace(/^['"]|['"]$/g, '')));
    const block = frontmatter[1].match(/^tags:\s*\n((?:\s*-\s*.+\r?\n?)+)/m);
    if (block) block[1].split(/\r?\n/).forEach(l => { const t = l.replace(/^\s*-\s*/, '').trim(); if (t) tags.add(t); });
  }
  let inCode = false;
  content.split(/\r?\n/).forEach(l => {
    if (l.trim().startsWith('```')) { inCode = !inCode; return; }
    if (inCode) return;
    (l.match(/#([\w가-힣_]+)/g) || []).forEach(m => { const t = m.slice(1); if (!/^\d/.test(t)) tags.add(t); });
  });
  return [...tags];
}

function walk(dir, relRoot, results) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.join(relRoot, entry.name).replace(/\\/g, '/');
    if (entry.isDirectory()) walk(full, rel, results);
    else if (entry.isFile() && /\.md$/i.test(entry.name)) results.push({ full, rel });
  }
}

async function main() {
  const files = [];
  walk(DOC_ROOT, '', files);
  console.log(`Found ${files.length} markdown files in /doc`);

  let inserted = 0, skipped = 0;
  for (const { full, rel } of files) {
    const content = fs.readFileSync(full, 'utf-8');
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : path.basename(rel, '.md');
    const html = marked.parse(content, { gfm: true });
    const tags = extractTags(content);
    const stat = fs.statSync(full);

    const { error } = await supabase.from('documents').insert({
      root: 'doc',
      path: rel,
      title,
      content,
      html,
      tags,
      updated_at: stat.mtime.toISOString()
    });

    if (error) { console.error(`Failed ${rel}:`, error.message); skipped++; }
    else inserted++;
  }
  console.log(`Done: inserted/upserted=${inserted}, skipped=${skipped}`);
}

main().catch(e => { console.error(e); process.exit(1); });
