# 05. PWA와 모바일 퍼스트 UI (가로 오버플로 디버깅 포함)

- 학습일: 2026-12-09
- 방법: 직접 구현 + ego-browser 모바일 뷰포트 실검증
- 상태: 완료

## 1) PWA: manifest + 서비스워커

`public/manifest.webmanifest`:

```json
{ "name": "AI 트렌드 허브", "short_name": "AI 트렌드", "start_url": "/",
  "display": "standalone", "theme_color": "#4338ca",
  "icons": [{ "src": "/icon.svg", "sizes": "any", "type": "image/svg+xml" }] }
```

`public/sw.js` 캐시 전략:

| 대상 | 전략 | 이유 |
|---|---|---|
| 정적 자산 (HTML/CSS/JS/아이콘) | cache-first + 백그라운드 갱신 | 오프라인 셸 |
| `/api/*` GET | network-first + 성공 응답 캐시, 실패 시 캐시 폴백 | 최신 우선, 오프라인 시 마지막 데이터 |
| 비-GET / 외부 origin | 개입하지 않음 | 수집 POST 등은 네트워크 그대로 |

```js
if (url.pathname.startsWith('/api/')) {
  event.respondWith(fetch(event.request)
    .then(res => { if (res.ok) cachePut(event.request, res.clone()); return res; })
    .catch(() => caches.match(event.request).then(hit => hit || offlineJson())));
}
```

**중요한 제약**: 서비스워커는 보안 컨텍스트(HTTPS 또는 localhost)에서만 등록된다.
같은 LAN의 `http://<PC-IP>:5001`로 휴대폰에서 접속하면 PWA 오프라인은 동작하지 않는다 → 설계 문서에 명시하고, 모바일 UI 검증은 ego-browser 모바일 뷰포트로 수행.

등록은 부가 기능으로 실패를 무시:

```js
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
```

## 2) 모바일 퍼스트 CSS

- 기본이 모바일(1열), `@media (min-width: 720px)`에서 2열.
- CSS 변수로 라이트/다크 테마: `:root { --bg: ... }` + `[data-theme="dark"] { ... }`.
- 테마 토글은 `document.documentElement.dataset.theme` + localStorage 유지.

## 3) 가로 오버플로 버그 (실제 사례)

증상: 390px 모바일 뷰포트에서 `document.documentElement.scrollWidth`가 423px (가로 스크롤 발생).

진단 스크립트 (ego-browser `page.evaluate`):

```js
const viewport = document.documentElement.clientWidth;
[...document.querySelectorAll('body *')]
  .map(n => ({ tag: n.tagName, cls: n.className, right: Math.round(n.getBoundingClientRect().right) }))
  .filter(e => e.right > viewport + 1);
```

원인: 그리드/플렉스 자식의 기본 `min-width: auto` 때문에 긴 영문 제목·URL 토큰의 min-content가 뷰포트보다 커짐.

수정:

```css
.cards { grid-template-columns: minmax(0, 1fr); }  /* 트랙이 콘텐츠 min-content로 못 커지게 */
.card { min-width: 0; }
.card-title, .card-summary { overflow-wrap: anywhere; }  /* 긴 토큰도 줄바꿈 */
.card-head { flex-wrap: wrap; }
```

검증: 수정 후 `viewport 390 / scrollWidth 390 / horizontalOverflow false`, 오버플로 요소 0개.

## 배운 점

- "반응형처럼 보임"과 "실제로 넘치지 않음"은 다르다. scrollWidth vs clientWidth를 수치로 확인해야 한다.
- `minmax(0, 1fr)`와 `min-width: 0`은 그리드/플렉스에서 가장 흔한 오버플로 원인 처방이다.
- innerWidth가 423으로 보고되던 것도 오버플로의 결과였다(수정 후 390으로 정상).

## 관련 문서

- [04. 보안 설계](04_보안_설계_CSP_레이트리밋.md)
- [07. ego-browser 실검증](07_ego_browser_실검증.md)
- [08. 디버깅 사례 4건](08_디버깅_사례_4건.md)
