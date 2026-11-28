# PERFORMANCE_OPTIMIZATION.md

OpenRouter Study Document Viewer — 프런트엔드 성능 최적화 보고서  
대상: `web_server/public/app.js`, `web_server/public/style.css`  
작성 언어: 한국어

---

## 1. 중요 렌더링 경로 최적화 (Critical Rendering Path)

### 문제
- `app.js`가 HTML과 병렬로 로드되지 않음 (`defer`/`async` 속성 없음)
- CSS가 render-blocking 자원으로 동작하여 첫 페인트(FCP) 지연
- 인라인 `style` 속성과 `style.cssText` 다수가 재배치를 유발

### 조치

#### HTML (`index.html` — 권장 수정)
```html
<link rel="preload" href="/public/style.css" as="style">
<link rel="stylesheet" href="/public/style.css">
<script src="/public/app.js" defer></script>
```
- `defer`를 추가해 HTML 파싱 차단을 해제
- `preload`로 CSS 우선 로드

#### app.js — 차단 제거
```js
// 기존: DOMContentLoaded 대기 후 순차 실행
// 개선: 핵심 경로만 즉시 실행, 나머지는 idle 콜백으로 지연
if ('requestIdleCallback' in window) {
  requestIdleCallback(() => {
    renderSidebar();
    initInjectedUI();
  }, { timeout: 2000 });
} else {
  setTimeout(() => {
    renderSidebar();
    initInjectedUI();
  }, 0);
}
parseLocation();
```

#### style.css — render-blocking 감소
비중요 스타일(토스트, 단축키 힌트, 다이얼로그)을 미디어 쿼리나 별도 청크로 분리해 초기 렌더링 차단을 줄임.

---

## 2. 애니메이션 성능 — requestAnimationFrame 스로틀링, will-change

### 문제
- `setupParallax()`가 모든 카드에 개별 `mousemove` 리스너를 등록
- `getBoundingClientRect()`를 매 이벤트마다 호출 → 강제 동기 레이아웃(layout thrashing)
- `.gf-root`에 `will-change: auto`가 남발됨 (의미 없음, 브라우저 힌트 무효화)

### 조치

#### app.js — 단일 rAF 루프 + 이벤트 위임
```js
/* --------------------------------------------------------------
   Parallax: 카드별 리스너 제거, 전역 단일 rAF 루프로 통합
   -------------------------------------------------------------- */
const parallaxState = new Map(); // card -> { front, back, targetX, targetY }
let ticking = false;

function updateParallax() {
  ticking = false;
  for (const [card, st] of parallaxState) {
    const rect = card.getBoundingClientRect();
    // 마우스 좌표는 전역에서 한 번만 읽음 (아래 requestParallax 참조)
    const x = (st.mouseX - rect.left) / rect.width - 0.5;
    const y = (st.mouseY - rect.top) / rect.height - 0.5;
    st.front.style.transform = `translate(${x * 10}px, ${y * 10}px)`;
    st.back.style.transform  = `translate(${x * -6}px, ${y * -6}px)`;
  }
}

function requestParallax(e) {
  parallaxState.forEach((st) => { st.mouseX = e.clientX; st.mouseY = e.clientY; });
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateParallax);
  }
}

function setupParallax(card) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (prefersReducedMotion.matches) return null;
  const front = card.querySelector('.gf-front');
  const back = card.querySelector('.gf-back');
  if (!front || !back) return null;

  parallaxState.set(card, { front, back, mouseX: 0, mouseY: 0 });
  return () => parallaxState.delete(card);
}

// init 시 한 번만 전역 리스너 등록
window.addEventListener('mousemove', requestParallax, { passive: true });
```

`createCard`에서 `setupParallax` 반환 정리 함수는 유지하되, 더 이상 카드당 `mousemove` 리스너를 생성하지 않음.

#### style.css — 전략적 will-change
```css
/* 기존: .gf-root { will-change: auto; }  → 삭제 (기본값과 동일, 아무 효과 없음) */

/* 컴포지터만 건드리는 속성에만 will-change 적용 */
.gf-front,
.gf-back {
  will-change: transform, opacity;
}

/* 스크롤 중에는 will-change 해제 (메모리 누수 방지) */
@media (prefers-reduced-motion: reduce) {
  .gf-front, .gf-back { will-change: auto; }
}
```

`will-change`는 transform/opacity만 사용하는 제한된 요소에만 적용하고, hover 상태에서 추가, 마우스 리브 시 제거하는 패턴을 권장.

---

## 3. backdrop-filter 최적화 — 제한된 요소에만 적용

### 문제
- `.glass`, `.glass-panel`, `.gf-back`, `.gf-front`, `.dialog-overlay`에 `backdrop-filter: blur()` 적용
- 스크롤 시 매 프레임마다 backdrop 재계산 → GPU/CPU 부담, 프레임 드랍

### 조치

#### style.css
```css
/* 기존: 모든 유리 컴포넌트에 blur(12~16px) */
/* 개선: backdrop-filter는 정적 오버레이/패널에만, 카드는 제거 */

.glass {
  background: hsl(var(--color-surface));
  border: 1px solid hsl(var(--color-border) / 0.6);
  box-shadow: var(--shadow-sm);
  /* backdrop-filter 제거 또는 blur(4px)로 대폭 축소 */
}

.glass-panel {
  background: hsl(var(--color-surface));
  border: 1px solid hsl(var(--color-border));
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(6px) saturate(110%);
  -webkit-backdrop-filter: blur(6px) saturate(110%);
}

.gf-back,
.gf-front {
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

.dialog-overlay {
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

/* 스크롤 중에는 backdrop-filter 비활성화 (선택적) */
html.scrolling .glass-panel,
html.scrolling .glass {
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
```

#### app.js — 스크롤 플래그 토글
```js
let scrollTick = null;
window.addEventListener('scroll', () => {
  document.documentElement.classList.add('scrolling');
  clearTimeout(scrollTick);
  scrollTick = setTimeout(() => {
    document.documentElement.classList.remove('scrolling');
  }, 150);
}, { passive: true });
```

---

## 4. 번들 크기 권장 사항 — JS/CSS 분할, tree-shake

### 문제
- `app.js`가 단일 파일(1500줄)로 모든 기능 포함 → 초기 파싱 비용 높음
- 미사용 코드(내보내기, 드래그앤드롭, 검색 드롭다운 등)가 최초 로드에 포함됨
- `style.css`가 2000줄 단일 파일로 유틸리티 클래스 다수 포함

### 조치

#### 번들 분할 (모듈 번들러 도입 예시: Vite / esbuild / Rollup)

```
public/
  js/
    index.js        // 진입점 (init, 라우팅)
    chunks/
      cards.js      // 카드 생성, 패럴럭스, 드래그
      viewer.js     // 뷰어 오버레이, 클립보드
      search.js     // 검색, 드롭다운, 태그 필터
      sidebar.js    // 사이드바, 즐겨찾기, 최근 문서
  css/
    critical.css    // Above-the-fold (레이아웃, 타이포, 색상 토큰)
    components.css  // 카드, 버튼, 모달
    utilities.css   // spacing, grid 유틸리티 (지연 로드)
```

#### HTML — 모듈 스크립트 분리
```html
<link rel="stylesheet" href="/public/css/critical.css">
<link rel="preload" href="/public/css/components.css" as="style" onload="this.rel='stylesheet'">
<script type="module" src="/public/js/index.js"></script>
<script type="module" defer src="/public/js/chunks/search.js"></script>
```

#### app.js — 동적 import로 지연 로드
```js
// 검색 드롭다운은 검색 입력 포커스 시에만 로드
let searchModule;
searchInput.addEventListener('focus', async () => {
  if (!searchModule) {
    searchModule = await import('./chunks/search.js');
  }
});
```

#### Tree-shake
- 불필요한 전역 변수 제거, ES 모듈(`export/import`)로 전환
- 미사용 CSS 제거 (PurgeCSS / uncss 등): `.m-*`, `.p-*` 유틸 중 미사용 클래스 제거

---

## 5. 이미지 최적화 — WebP/AVIF, 지연 로드

### 문제
- 카드 아이콘(📁, 📄) 및 썸네일이 `` 태그 없이 텍스트 이모지로 처리되지만, 실제 이미지 자산이 있을 경우 포맷 최적화 부재
- `loading="lazy"` 속성 없음
- `width`/`height` 누락으로 CLS 유발

### 조치

#### HTML / app.js — 이미지 생성 시 속성 추가
```js
// createCard 내부 이미지/썸네일 삽입 시
const img = document.createElement('img');
img.src = item.thumbnail || `/public/icons/${item.type}.avif`;
img.alt = item.name;
img.loading = 'lazy';
img.decoding = 'async';
img.width = 280;
img.height = 350;
// WebP/AVIF 폴백
img.srcset = `
  /public/icons/${item.type}.avif 280w,
  /public/icons/${item.type}.webp 280w
`;
```

#### style.css — 이미지 예약 공간
```css
img {
  max-width: 100%;
  height: auto;
  display: block;
}
/* 자리 잡기: aspect-ratio로 CLS 방지 */
.gf-root img {
  aspect-ratio: 4 / 5;
}
```

---

## 6. 캐싱 전략 — 캐시 헤더, 서비스 워커

### 문제
- 정적 자산(`app.js`, `style.css`)에 캐시 헤더 없음
- 서비스 워커 미부재 → 오프라인/재방문 시 매번 네트워크 요청

### 조치

#### 웹 서버 캐시 헤더 (예: Express / Nginx)
```js
// Express 예시
app.use('/public', express.static('public', {
  maxAge: '1y',
  etag: true,
  setHeaders: (res, path) => {
    if (path.endsWith('.js') || path.endsWith('.css')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));
```

#### 서비스 워커 (`public/sw.js`)
```js
const CACHE = 'docviewer-v1';
const ASSETS = ['/public/app.js', '/public/style.css', '/index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request))
  );
});
```

#### HTML 등록
```html
<script>
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/public/sw.js');
  }
</script>
```

---

## 7. Core Web Vitals 목표

| 지표 | 목표 | 측정 도구 |
|------|------|-----------|
| LCP (Largest Contentful Paint) | < 2.5초 | PageSpeed Insights, Lighthouse |
| FID (First Input Delay) | < 100ms | Web Vitals 라이브러리 |
| CLS (Cumulative Layout Shift) | < 0.1 | Lighthouse |

#### Web Vitals 모니터링 코드 (app.js 추가)
```js
import { onLCP, onFID, onCLS } from 'web-vitals';

onLCP((metric) => console.log('[web-vitals] LCP:', metric.value));
onFID((metric) => console.log('[web-vitals] FID:', metric.value));
onCLS((metric) => console.log('[web-vitals] CLS:', metric.value));
```

---

## 앱별 구체적 코드 변경 요약

### app.js 변경 포인트

| 위치 | 기존 | 변경 |
|------|------|------|
| `setupParallax` | 카드당 `mousemove` + `getBoundingClientRect()` | 전역 단일 `mousemove` + `requestAnimationFrame` 루프 |
| `createCard` | 카드별 패럴럭스 리스너 | 전역 `parallaxState` Map 등록/삭제 |
| 스크롤 | 미처리 | `html.scrolling` 클래스 토글로 backdrop-filter 비활성화 |
| 초기 로드 | 모든 기능 동기 로드 | `requestIdleCallback`로 비중요 렌더링 지연 |
| 이미지 | `loading` 속성 없음 | `loading="lazy"`, `decoding="async"`, `width/height` |

### style.css 변경 포인트

| 선택자 | 기존 | 변경 |
|--------|------|------|
| `.gf-root` | `will-change: auto` | 삭제 (무의미) |
| `.gf-front`, `.gf-back` | 미지정 | `will-change: transform, opacity` |
| `.glass`, `.glass-panel` | `backdrop-filter: blur(12~16px)` | `blur(6px)`로 축소 |
| `.gf-back`, `.gf-front` | `backdrop-filter: blur(12px)` | `backdrop-filter: none` |
| `html.scrolling .glass-panel` | 없음 | `backdrop-filter: none` |

---

## 검증 방법

1. `npm run lint` / ESLint로 JS 정적 분석
2. Lighthouse CI로 LCP/FID/CLS 측정
3. Chrome DevTools Performance 패널에서 스크롤 중 레이어 수 및 Paint 비용 확인
4. `web-vitals` 모듈로 현장 데이터 수집
