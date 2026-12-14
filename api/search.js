/* OpenRouter Document Viewer — API: document search (Supabase REST API) */
module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    const { root, query } = req.query || {};
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      return res.end(JSON.stringify({ root, items: [], total: 0, error: 'supabase_not_configured' }));
    }
    const apiUrl = `${url}/rest/v1/documents?select=root,path,title,tags,content,created_at,updated_at&root=eq.${encodeURIComponent(root)}`;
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
    const normalized = (query || '').toString().toLocaleLowerCase('ko');
    const results = [];
    (data || []).forEach(d => {
      const title = (d.title || '').toLocaleLowerCase('ko');
      const content = (d.content || '').toLocaleLowerCase('ko');
      let score = title.includes(normalized) ? 10 : 0;
      const index = content.indexOf(normalized);
      if (index !== -1) score += 5;
      if (score === 0) return;
      const start = Math.max(0, index - 60);
      const end = Math.min(content.length, Math.max(index, 0) + normalized.length + 100);
      results.push({
        name: (d.path || '').split('/').pop(),
        path: d.path || '',
        root: d.root || '',
        score,
        snippet: content.slice(start, end).replace(/\s+/g, ' ').trim(),
        modifiedAt: d.updated_at,
        tags: Array.isArray(d.tags) ? d.tags : []
      });
    });
    results.sort((a, b) => b.score - a.score);
    const items = results.slice(0, 100);
    res.end(JSON.stringify({ query: query || '', root, items, results: items, total: results.length }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
