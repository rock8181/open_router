/* 매일 AI 주제 문서를 Supabase documents 테이블에 등록한다.
   안전장치: 요청 본문이 아니라 GitHub master에 이미 커밋된 study/ 마크다운만
   가져와 업서트하므로, 임의 내용을 DB에 쓸 수 없다.
   사용법: POST /api/daily-sync  {"path":"42_RAG_하이브리드검색/index.md"} */
const REPO_RAW = 'https://raw.githubusercontent.com/rock8181/open_router/master/study/';

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const meta = {};
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (m) meta[m[1].toLowerCase()] = m[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return { meta, body: match ? text.slice(match[0].length) : text };
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    if (req.method !== 'POST') {
      return res.status(405).end(JSON.stringify({ error: { code: 'method_not_allowed', message: 'POST만 허용합니다.' } }));
    }
    const docPath = (req.body && req.body.path) || '';
    if (!/^[^./][^/]*\/index\.md$/.test(docPath) || docPath.includes('..')) {
      return res.status(400).end(JSON.stringify({ error: { code: 'invalid_path', message: 'study/<폴더>/index.md 형식만 허용합니다.' } }));
    }
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY;
    if (!url || !key) {
      return res.status(503).end(JSON.stringify({ error: { code: 'supabase_not_configured', message: 'SUPABASE_URL / SUPABASE_API_SECRET_KEY 환경변수가 필요합니다.' } }));
    }
    const rawUrl = REPO_RAW + docPath.split('/').map(encodeURIComponent).join('/');
    const rawRes = await fetch(rawUrl);
    if (!rawRes.ok) {
      return res.status(404).end(JSON.stringify({ error: { code: 'not_in_repo', message: 'GitHub master에서 문서를 찾지 못했습니다.' } }));
    }
    const content = await rawRes.text();
    const { meta, body } = parseFrontmatter(content);
    const heading = body.match(/^#\s+(.+)$/m);
    const title = meta.title || (heading ? heading[1].trim() : docPath);
    const tags = meta.tags
      ? meta.tags.replace(/^\[|\]$/g, '').split(',').map((t) => t.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
      : ['daily-topic'];

    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    };
    const existingRes = await fetch(
      `${url}/rest/v1/documents?select=id&root=eq.study&path=eq.${encodeURIComponent(docPath)}&limit=1`,
      { headers }
    );
    const existing = existingRes.ok ? await existingRes.json() : [];
    const isUpdate = Array.isArray(existing) && existing.length > 0;
    const upsert = await fetch(
      isUpdate
        ? `${url}/rest/v1/documents?root=eq.study&path=eq.${encodeURIComponent(docPath)}`
        : `${url}/rest/v1/documents`,
      {
        method: isUpdate ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify({ root: 'study', path: docPath, title, tags, content })
      }
    );
    if (!upsert.ok) {
      const detail = await upsert.text();
      return res.status(502).end(JSON.stringify({ error: { code: 'db_error', message: detail.slice(0, 300) } }));
    }
    const rows = await upsert.json();
    res.end(JSON.stringify({ ok: true, root: 'study', path: docPath, title, id: rows && rows[0] ? rows[0].id : null }));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: { code: 'internal_error', message: e.message } }));
  }
};
