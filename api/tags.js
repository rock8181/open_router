/* OpenRouter Document Viewer — API: tags list (Supabase REST API) */
module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    const { root } = req.query || {};
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      return res.end(JSON.stringify({ tags: [], total: 0, error: 'supabase_not_configured' }));
    }
    const apiUrl = `${url}/rest/v1/documents?select=path,tags&root=eq.${encodeURIComponent(root)}`;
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
    res.end(JSON.stringify({ tags, total: tags.length }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
