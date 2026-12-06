/* Build static API JSON files from Supabase for Vercel deployment.
   Run: node scripts/build-static-api.js */
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_API_SECRET_KEY || process.env.SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_API_SECRET_KEY');
  process.exit(1);
}
const supabase = createClient(url, key);

const PUBLIC_API = path.resolve(__dirname, '../public/data');
const DOCS_API = path.join(PUBLIC_API, 'documents');
const roots = ['doc', 'study', 'open_router'];

async function main() {
  fs.mkdirSync(PUBLIC_API, { recursive: true });
  fs.mkdirSync(DOCS_API, { recursive: true });

  for (const root of roots) {
    const { data, error } = await supabase
      .from('documents')
      .select('root, path, title, tags, content, created_at, updated_at')
      .eq('root', root)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error(`Error fetching ${root}:`, error.message);
      continue;
    }

    const items = (data || []).map(d => ({
      name: (d.path || '').split('/').pop(),
      path: d.path || '',
      root: d.root || '',
      size: (d.content || '').length,
      modifiedAt: d.updated_at || '',
      extension: '.md',
      title: d.title || '',
      tags: Array.isArray(d.tags) ? d.tags : []
    }));

    const rootDir = path.join(DOCS_API, root);
    fs.mkdirSync(rootDir, { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'index.json'), JSON.stringify({ root, items, total: items.length }, null, 2));

    const docsDir = path.join(rootDir, 'docs');
    fs.mkdirSync(docsDir, { recursive: true });
    for (const d of data || []) {
      const safeFile = (d.path || '').replace(/\//g, '__');
      fs.writeFileSync(path.join(docsDir, `${safeFile}.json`), JSON.stringify({
        path: d.path,
        name: (d.path || '').split('/').pop(),
        content: d.content || '',
        html: d.html || '',
        size: (d.content || '').length,
        modifiedAt: d.updated_at,
        root: d.root,
        title: d.title || '',
        tags: Array.isArray(d.tags) ? d.tags : []
      }, null, 2));
    }

    console.log(`${root}: ${items.length} documents`);
  }

  // Tags
  for (const root of roots) {
    const { data } = await supabase
      .from('documents')
      .select('path, tags')
      .eq('root', root);
    const counts = new Map();
    (data || []).forEach(row => {
      const seen = new Set();
      (row.tags || []).forEach(tag => {
        if (!tag || seen.has(tag)) return;
        seen.add(tag);
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    const tags = [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'));
    fs.writeFileSync(path.join(PUBLIC_API, `${root}-tags.json`), JSON.stringify({ tags, total: tags.length }, null, 2));
    console.log(`${root} tags: ${tags.length}`);
  }

  console.log('Done. Static API files written to public/api/');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
