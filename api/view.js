/* OpenRouter Document Viewer — API: view single document (Supabase REST API) */
function stripFrontmatter(content) {
  if (typeof content !== 'string') return '';
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').trim();
}

function sanitizeHtml(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?script[^>]*>/gi, '')
    .replace(/\bon(?:click|dblclick|mouseenter|mouseleave|mousedown|mouseup|mousemove|mouseover|mouseout|keydown|keyup|keypress|load|error|change|input|submit|focus|blur|scroll|resize|wheel|drag|drop|contextmenu|copy|cut|paste|select|beforeunload|unload|abort|canplay|canplaythrough|durationchange|emptied|encrypted|ended|error|loadeddata|loadedmetadata|loadstart|pause|play|playing|progress|ratechange|seeked|seeking|stalled|suspend|timeupdate|volumechange|waiting|toggle)\s*=/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '');
}

const { marked } = require('marked');

module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    const { root, file } = req.query || {};
    if (!file) {
      return res.status(400).end(JSON.stringify({ error: { code: 'invalid_parameter', message: 'file이 필요합니다.' } }));
    }
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      return res.status(503).end(JSON.stringify({ error: { code: 'supabase_not_configured', message: 'Supabase가 설정되지 않았습니다.' } }));
    }
    const apiUrl = `${url}/rest/v1/documents?select=*&root=eq.${encodeURIComponent(root)}&path=eq.${encodeURIComponent(file)}&limit=1`;
    const response = await fetch(apiUrl, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json'
      }
    });
    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : response.status).end(JSON.stringify({ error: { code: 'not_found', message: '문서를 찾을 수 없습니다.' } }));
    }
    const data = await response.json();
    if (!data || data.length === 0) {
      return res.status(404).end(JSON.stringify({ error: { code: 'not_found', message: '문서를 찾을 수 없습니다.' } }));
    }
    const d = data[0];
    const body = stripFrontmatter(d.content || '');
    const html = sanitizeHtml(body ? marked.parse(body, { gfm: true }) : (d.html || ''));
    res.end(JSON.stringify({
      path: d.path,
      name: (d.path || '').split('/').pop(),
      content: body,
      html,
      size: (d.content || '').length,
      modifiedAt: d.updated_at,
      root: d.root,
      title: d.title || '',
      tags: Array.isArray(d.tags) ? d.tags : [],
      favorite: false
    }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
