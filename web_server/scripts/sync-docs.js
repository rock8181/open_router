require('dotenv').config({ path: require('path').resolve(__dirname, '../..', '.env') });
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { marked } = require('marked');
const { extractTags, stripFrontmatter } = require('../src/supabase-docs');

const ROOTS = [
  { root: 'doc', dir: path.resolve(__dirname, '../../doc') },
  { root: 'study', dir: path.resolve(__dirname, '../../study') },
  { root: 'open_router', dir: path.resolve(__dirname, '../../open_router') }
];
const SUPABASE_URL = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPERBASE_URL or SUPERBASE_API_SECRET_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

function walk(dir, relRoot, results) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.join(relRoot, entry.name).replace(/\\/g, '/');
    if (entry.isDirectory()) walk(full, rel, results);
    else if (entry.isFile() && /\.md$/i.test(entry.name)) results.push({ full, rel });
  }
}

function buildRow(root, full, rel) {
  const content = fs.readFileSync(full, 'utf-8');
  const body = stripFrontmatter(content);
  const titleMatch = body.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : path.basename(rel, '.md');
  const html = marked.parse(body, { gfm: true });
  const tags = extractTags(content);
  const stat = fs.statSync(full);
  return {
    root,
    path: rel,
    title,
    content,
    html,
    tags,
    updated_at: stat.mtime.toISOString()
  };
}

async function upsertRow(row) {
  const { error } = await supabase.from('documents').upsert(row, { onConflict: 'root,path' });
  if (!error) return null;
  if (!/unique|conflict/i.test(error.message || '')) return error.message;

  const { data: existing, error: selErr } = await supabase
    .from('documents')
    .select('id, path')
    .eq('root', row.root);
  if (selErr) return selErr.message;

  const match = (existing || []).find(e => e.path === row.path);
  const { error: writeErr } = match
    ? await supabase.from('documents').update(row).eq('id', match.id)
    : await supabase.from('documents').insert(row);
  return writeErr ? writeErr.message : null;
}

async function main() {
  let totalOk = 0, totalFail = 0;
  for (const { root, dir } of ROOTS) {
    if (!fs.existsSync(dir)) {
      console.log(`[${root}] folder not found: ${dir}`);
      continue;
    }
    const files = [];
    walk(dir, '', files);
    console.log(`[${root}] Found ${files.length} markdown files`);

    let ok = 0, fail = 0;
    for (const { full, rel } of files) {
      try {
        const row = buildRow(root, full, rel);
        const err = await upsertRow(row);
        if (err) { console.error(`Failed ${root}/${rel}:`, err); fail++; }
        else ok++;
      } catch (e) {
        console.error(`Failed ${root}/${rel}:`, e.message);
        fail++;
      }
    }
    console.log(`[${root}] Done: success=${ok}, failed=${fail}`);
    totalOk += ok;
    totalFail += fail;
  }
  console.log(`All roots done: success=${totalOk}, failed=${totalFail}`);
}

main().catch(e => { console.error(e); process.exit(1); });
