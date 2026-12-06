/* OpenRouter Document Viewer — API: favorites toggle (in-memory, per-invocation) */
let favorites = new Set();

module.exports = async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'GET') {
      const items = [...favorites].map(key => {
        const [root, ...parts] = key.split('|');
        return { root, path: parts.join('|') };
      });
      return res.end(JSON.stringify({ items, total: items.length }));
    }
    if (req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const { root, path: filePath } = JSON.parse(body || '{}');
      const key = `${root}|${filePath}`;
      const favorited = !favorites.has(key);
      if (favorited) favorites.add(key);
      else favorites.delete(key);
      return res.end(JSON.stringify({ favorited, root, path: filePath }));
    }
    res.statusCode = 405;
    res.end(JSON.stringify({ error: { code: 'method_not_allowed', message: 'GET 또는 POST만 허용됩니다.' } }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
