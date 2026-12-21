/* 매일 산출물 HTML(실습 데모·HyperFrames 트렌드)을 Supabase에서 열어준다.
   GitHub 푸시 없이 매일 루프가 documents 테이블에 html 필드로 등록한 페이지만 연다.
   안전장치: root=study 고정, tags에 'daily-page'가 있는 문서만 HTML로 반환한다.
   쓰기는 이 엔드포인트로 불가하다(읽기 전용). 등록은 승인된 Supabase 헬퍼로만 한다.
   사용법: GET /api/daily-page?file=_daily/2026-12-23/practice.html */
module.exports = async (req, res) => {
  try {
    const file = (req.query && req.query.file) || '';
    if (!/^_daily\/[A-Za-z0-9._\-/]+$/.test(file) || file.includes('..')) {
      res.statusCode = 400;
      return res.end('invalid file');
    }
    const url = process.env.SUPERBASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPERBASE_API_SECRET_KEY || process.env.SUPABASE_API_SECRET_KEY || process.env.SUPERBASE_API_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) { res.statusCode = 503; return res.end('supabase_not_configured'); }
    const apiUrl = `${url}/rest/v1/documents?select=path,title,tags,html&root=eq.study&path=eq.${encodeURIComponent(file)}&limit=1`;
    const response = await fetch(apiUrl, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }
    });
    if (!response.ok) { res.statusCode = 502; return res.end('db_error'); }
    const data = await response.json();
    const doc = Array.isArray(data) && data[0];
    if (!doc || !Array.isArray(doc.tags) || !doc.tags.includes('daily-page') || !doc.html) {
      res.statusCode = 404;
      return res.end('not_found');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' data: blob:; img-src 'self' data: https:; media-src 'self' data: blob:; frame-ancestors 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(doc.html);
  } catch (e) {
    res.statusCode = 500;
    res.end('internal_error');
  }
};
