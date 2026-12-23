/* OpenRouter Document Viewer — API: document list (Supabase REST API) */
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

function buildItems(data = []) {
  // _daily/*(실습·트렌드 HTML, 매니페스트)는 내부 저장물이라 문서 목록에서 제외한다.
  // 본문이 html 필드에 있어 뷰어로 열면 제목만 보이는 빈 카드가 된다.
  return data.filter(d => !String(d.path || '').startsWith('_daily/')).map(d => ({
    name: (d.path || '').split('/').pop(),
    type: 'file',
    path: d.path || '',
    root: d.root || '',
    size: (d.content || '').length,
    modifiedAt: d.updated_at || d.created_at || '',
    extension: '.md',
    title: d.title || '',
    summary: summarize(d.content || ''),
    tags: Array.isArray(d.tags) ? d.tags : []
  }));
}

module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    const { root, dir = '' } = req.query || {};
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      return res.end(JSON.stringify({ root, dir, items: [], total: 0, error: 'supabase_not_configured' }));
    }
    const apiUrl = `${url}/rest/v1/documents?select=root,path,title,tags,content,created_at,updated_at&root=eq.${encodeURIComponent(root)}&order=updated_at.desc`;
    const response = await fetch(apiUrl, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json'
      }
    });
    if (!response.ok) {
      return res.status(response.status).end(JSON.stringify({ error: { code: 'db_error', message: response.statusText } }));
    }
    const data = await response.json();
    const items = buildItems(data || []);
    res.end(JSON.stringify({ root, dir, items, total: items.length }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
