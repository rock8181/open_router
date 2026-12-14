/* OpenRouter Document Viewer — API: recent documents (in-memory, per-invocation) */
let recent = [];

module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'GET') {
      const items = recent.slice(0, 10);
      return res.end(JSON.stringify({ items, recent: items, total: recent.length }));
    }
    if (req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const entry = JSON.parse(body || '{}');
      const key = `${entry.root}|${entry.path}`;
      const existing = recent.findIndex(i => i.key === key);
      if (existing !== -1) recent.splice(existing, 1);
      recent.unshift({ ...entry, key, accessedAt: new Date().toISOString() });
      if (recent.length > 50) recent.length = 50;
      return res.end(JSON.stringify({ recorded: true, recent: recent.slice(0, 10) }));
    }
    res.statusCode = 405;
    res.end(JSON.stringify({ error: { code: 'method_not_allowed', message: 'GET 또는 POST만 허용됩니다.' } }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
