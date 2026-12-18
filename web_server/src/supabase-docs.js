const { createClient } = require('@supabase/supabase-js');
const { marked } = require('marked');

const SUPABASE_URL = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY;
const supabase = SUPABASE_URL && SERVICE_KEY ? createClient(SUPABASE_URL, SERVICE_KEY) : null;

function isValidTagCandidate(tag) {
  if (!tag) return false;
  if (tag.length < 2 || tag.length > 30) return false;
  if (!/[a-zA-Z가-힣]/.test(tag)) return false;
  if (/^\d/.test(tag)) return false;
  if (/^[0-9a-fA-F]{3,8}$/.test(tag) && /\d/.test(tag)) return false;
  if (/^x[0-9a-fA-F]{1,4}$/i.test(tag)) return false;
  return true;
}

function stripFrontmatter(content) {
  if (typeof content !== 'string') return '';
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').trim();
}

/* 서버사이드 마크다운 렌더 XSS 방지:
   script 태그와 이벤트 핸들러 속성을 제거해 저장된 문서의 악성 스크립트 실행을 차단. */
function sanitizeHtml(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?script[^>]*>/gi, '')
    .replace(/\bon(?:click|dblclick|mouseenter|mouseleave|mousedown|mouseup|mousemove|mouseover|mouseout|keydown|keyup|keypress|load|error|change|input|submit|focus|blur|scroll|resize|wheel|drag|drop|contextmenu|copy|cut|paste|select|beforeunload|unload|abort|canplay|canplaythrough|durationchange|emptied|encrypted|ended|error|loadeddata|loadedmetadata|loadstart|pause|play|playing|progress|ratechange|seeked|seeking|stalled|suspend|timeupdate|volumechange|waiting|toggle|toggle)\s*=/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '');
}

function extractTags(content) {
  if (typeof content !== 'string') return [];
  const tags = new Set();
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (frontmatter) {
    const inline = frontmatter[1].match(/^tags:[ \t]*\[?([^\]\n]+)\]?[ \t]*$/m);
    if (inline) {
      inline[1].split(/[\s,]+/).forEach(raw => {
        const t = raw.replace(/^['"]|['"]$/g, '').trim();
        if (isValidTagCandidate(t)) tags.add(t);
      });
    }
    const block = frontmatter[1].match(/^tags:\s*\n((?:\s*-\s*.+\r?\n?)+)/m);
    if (block) {
      block[1].split(/\r?\n/).forEach(line => {
        const t = line.replace(/^\s*-\s*/, '').trim();
        if (isValidTagCandidate(t)) tags.add(t);
      });
    }
  }
  let inCode = false;
  content.split(/\r?\n/).forEach(line => {
    if (line.trim().startsWith('```')) { inCode = !inCode; return; }
    if (inCode) return;
    const cleaned = line
      .replace(/`[^`]*`/g, ' ')
      .replace(/\]\(#[^)]*\)/g, ' ')
      .replace(/[\w-]+="#[^"]*"/g, ' ')
      .replace(/&#x[0-9a-fA-F]+;|&#\d+;/g, ' ')
      .replace(/https?:\/\/\S+/g, ' ');
    (cleaned.match(/#([\w가-힣_-]+)/g) || []).forEach(match => {
      const t = match.slice(1);
      if (isValidTagCandidate(t)) tags.add(t);
    });
  });
  return [...tags];
}

function summarize(content = '') {
  const text = String(content)
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 280 ? text.slice(0, 280).trim() + '…' : text;
}

async function listDocumentsFromSupabase(root) {
  if (!supabase) return { items: [], total: 0, error: 'supabase_not_configured' };
  const { data, error } = await supabase
    .from('documents')
    .select('root, path, title, tags, content, created_at, updated_at')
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
    summary: summarize(d.content || ''),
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
  const body = stripFrontmatter(data.content || '');
  const html = sanitizeHtml(body ? marked.parse(body, { gfm: true }) : (data.html || ''));
  return {
    path: data.path,
    name: data.path.split('/').pop(),
    content: body,
    html,
    size: (data.content || '').length,
    modifiedAt: data.updated_at,
    root: data.root,
    favorite: false,
    tags: data.tags || []
  };
}

async function listTagsFromSupabase(root) {
  if (!supabase) return { error: 'supabase_not_configured' };
  const { data, error } = await supabase
    .from('documents')
    .select('path,tags')
    .eq('root', root);
  if (error) return { error: error.message };
  const counts = new Map();
  (data || []).forEach(row => {
    const seen = new Set();
    (row.tags || []).forEach(tag => {
      if (!tag || seen.has(tag)) return;
      seen.add(tag);
      counts.set(tag, (counts.get(tag) || 0) + 1);
    });
  });
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'));
}

module.exports = { supabase, extractTags, stripFrontmatter, listDocumentsFromSupabase, getDocumentFromSupabase, listTagsFromSupabase };
