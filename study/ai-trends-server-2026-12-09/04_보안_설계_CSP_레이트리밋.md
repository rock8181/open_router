# 04. 보안 설계: CSP 헤더 · 레이트 리밋 · 키 격리

- 학습일: 2026-12-09
- 방법: 직접 구현 + 테스트 (`ai-trends-server/src/security.js`, `test/api.test.js`)
- 상태: 완료

## 1) 보안 헤더 + CSP

```js
const CSP = [
  "default-src 'self'",
  "script-src 'self'",        // 인라인 스크립트 금지 → 모든 JS는 외부 파일
  "style-src 'self'",         // 인라인 style 속성도 금지 → status.html의 style="" 제거
  "img-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",        // 서비스워커
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': CSP });
```

- CSP는 `unsafe-inline` 없이 시작하고, 걸리는 곳(인라인 style 속성)을 코드에서 제거하는 방향이 옳다.
- `frame-ancestors 'none'` + `X-Frame-Options: DENY` (클릭재킹).

## 2) 슬라이딩 윈도 레이트 리밋 (의존성 없이)

```js
function createRateLimiter({ windowMs = 60000, max = 120, now = Date.now } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const ip = req.socket.remoteAddress || 'unknown';
    const current = now();
    const recent = (hits.get(ip) || []).filter(t => current - t < windowMs);
    if (recent.length >= max) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((recent[0] + windowMs - current) / 1000))));
      return res.status(429).json({ error: { code: 'rate_limited', message: '요청이 너무 많습니다. 잠시 후 다시 시도하세요.' } });
    }
    recent.push(current);
    hits.set(ip, recent);
    next();
  };
}
```

- 60초 고정 창이 아니라 **슬라이딩 윈도** (오래된 타임스탬프 제거).
- 메모리 누수 방지: 1000개 IP 초과 시 만료된 키 정리.
- `createApp({ rateLimit: { max: 2 } })`로 테스트에서 한도를 낮춰 3번째 요청이 429인 것을 검증.

## 3) 관리자 보호: 루프백 or 토큰 (실패-클로즈)

```js
function requireAdmin(req, res, next) {
  if (LOOPBACK.has(req.socket.remoteAddress)) return next();   // 127.0.0.1, ::1, ::ffff:127.0.0.1
  const token = config.adminToken;
  const provided = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || provided !== token) return res.status(401).json(...);
  next();
}
```

- 로컬 개발은 편하게, `HOST=0.0.0.0`으로 열면 `ADMIN_TOKEN` 없이는 **거부** (기본값 허용 금지).
- 요청 IP 기준이라 외부에서 접속하면 토큰이 필요하다.

## 4) 키 격리

- 키는 `process.env`에서 서버 코드만 읽는다 (`getSerpApiKey()`).
- 응답·로그·클라이언트 JS에 절대 싣지 않는다. 에러 메시지에도 키를 넣지 않는다.
- `.env`는 `.gitignore`에 포함되어 커밋되지 않는다.

## 5) XSS 방지

- 모든 외부 데이터(RSS 제목/요약 등)는 `textContent`로만 렌더링 (`public/app.js`의 `el()` 헬퍼).
- 링크는 `^https?://` 검증 후에만 `href` 부여.
- 서버는 RSS/JSON을 정규화·길이 제한(제목 200자, 요약 500자, 태그 10개)해 저장.

## 검증

- `X-Content-Type-Options: nosniff`, CSP 헤더 존재 (E2E + 단위 테스트)
- 레이트 리밋: `[200, 200, 429]` 테스트 통과
- 요약 API: LLM 미설정 시 503, 원격 호출 시 토큰 요구 (코드 경로)

## 관련 문서

- [05. PWA와 모바일 퍼스트 UI](05_PWA와_모바일_퍼스트_UI.md)
- [06. 테스트 전략](06_테스트_전략_node_test.md)
- 코드: [`ai-trends-server/src/security.js`](../../ai-trends-server/src/security.js)
