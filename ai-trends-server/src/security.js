const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': CSP
  });
  next();
}

function createRateLimiter({ windowMs = 60000, max = 120, now = Date.now } = {}) {
  const hits = new Map();
  return function rateLimiter(req, res, next) {
    const ip = req.socket.remoteAddress || 'unknown';
    const current = now();
    const recent = (hits.get(ip) || []).filter(timestamp => current - timestamp < windowMs);
    if (recent.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - current) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: { code: 'rate_limited', message: '요청이 너무 많습니다. 잠시 후 다시 시도하세요.' } });
    }
    recent.push(current);
    hits.set(ip, recent);
    if (hits.size > 1000) {
      for (const [key, timestamps] of hits) {
        if (!timestamps.some(timestamp => current - timestamp < windowMs)) hits.delete(key);
      }
    }
    next();
  };
}

module.exports = { securityHeaders, createRateLimiter };
