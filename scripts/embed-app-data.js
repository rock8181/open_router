const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_API_SECRET_KEY || process.env.SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_API_SECRET_KEY');
  process.exit(1);
}
const supabase = createClient(url, key);

(async () => {
  const all = [];
  for (const root of ['doc', 'study', 'open_router']) {
    const { data } = await supabase
      .from('documents')
      .select('root, path, title, tags, content, created_at, updated_at')
      .eq('root', root)
      .order('updated_at', { ascending: false });
    for (const d of data || []) {
      all.push({
        root: d.root,
        path: d.path,
        title: d.title || '',
        tags: d.tags || [],
        size: (d.content || '').length,
        modifiedAt: d.updated_at
      });
    }
  }
  const DOCUMENT_DATA = JSON.stringify({ total: all.length, docs: all });

  // Read app.js
  let appJs = fs.readFileSync('web_server/public/app.js', 'utf8');
  const lines = appJs.split('\n');

  // Find the line with ROOT_LABELS and insert DOCUMENT_DATA after it
  let insertIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('const ROOT_LABELS = Object.fromEntries(ROOTS')) {
      insertIdx = i + 1;
      break;
    }
  }
  if (insertIdx === -1) {
    console.log('ERROR: Could not find ROOT_LABELS line');
    process.exit(1);
  }

  const dataDeclaration = 'const DOCUMENT_DATA = ' + DOCUMENT_DATA + ';';
  lines.splice(insertIdx, 0, dataDeclaration, '');

  // Modify loadDocuments to use DOCUMENT_DATA instead of fetchJson
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("fetchJson(`/api/documents/${root}/index.json`)") ||
        lines[i].includes("fetchJson('/api/documents/${root}/index.json')")) {
      lines[i] = '    const data = DOCUMENT_DATA;';
      const filterCode = [
        '    const rootDocs = data.docs.filter(d => d.root === root);',
        '    items = rootDocs.map(d => {',
        '      name: d.path.split(\'/\').pop(),',
        '      path: d.path,',
        '      root: d.root,',
        '      size: d.size,',
        '      modifiedAt: d.modifiedAt,',
        '      extension: \'.md\',',
        '      title: d.title,',
        '      tags: d.tags',
        '    });'
      ];
      lines.splice(i + 1, 0, ...filterCode);
      break;
    }
  }

  fs.writeFileSync('web_server/public/app.js', lines.join('\n'));
  console.log('Updated web_server/public/app.js with embedded DOCUMENT_DATA');
  console.log('New size:', fs.statSync('web_server/public/app.js').size, 'bytes');
})();
