const { createClient } = require('@supabase/supabase-js');
const { marked } = require('marked');

const SUPABASE_URL = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY;
const supabase = SUPABASE_URL && SERVICE_KEY ? createClient(SUPABASE_URL, SERVICE_KEY) : null;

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

async function listDocumentsFromSupabase(root) {
  if (!supabase) return { items: [], total: 0, error: 'supabase_not_configured' };
  const { data, error } = await supabase
    .from('documents')
    .select('root, path, title, tags, created_at, updated_at')
    .eq('root', root)
    .order('updated_at', { ascending: false });
  if (error) return { items: [], total: 0, error: error.message };
  const items = (data || []).map(d => ({
    name: d.path.split('/').pop(),
    type: 'file',
    path: d.path,
    root: d.root,
    size: (d.content || '').length,
    modifiedAt: d.updated_at,
    extension: '.md',
    title: d.title,
    tags: d.tags || []
  }));
  return { items, total: items.length };
}

async function getDocumentFromSupabase(root, file) {
  if (!supabase) return { error: 'supabase_not_configured' };
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('root', root)
    .eq('path', file)
    .single();
  if (error) return { error: error.message || 'not_found' };
  const html = data.html || marked.parse(data.content || '', { gfm: true });
  return {
    path: data.path,
    name: data.path.split('/').pop(),
    content: data.content,
    html,
    size: (data.content || '').length,
    modifiedAt: data.updated_at,
    root: data.root,
    favorite: false,
    tags: data.tags || []
  };
}

module.exports = { supabase, extractTags, listDocumentsFromSupabase, getDocumentFromSupabase };
