# 애니메이션 성능 최적화 가이드

OpenRouter 스터디 문서 뷰어 (`web_server/public/app.js`, `web_server/public/style.css`)의 애니메이션 성능 검토 및 개선 가이드입니다. 모든 설명과 코드는 한국어로 작성되었습니다.

## 현황 요약

| 항목 | 문제 | 영향 |
|------|------|------|
| will-change | `.gf-root { will-change: auto; }` 및 불필요한 레이어 승격 남발 | 컴포지터 오버헤드, GPU 메모리 낭비 |
| backdrop-filter | `.gf-back`, `.gf-front`, `.glass`, `.glass-panel` 모든 카드/패널에 적용 | 매 프레임 페인트 오버헤드 |
| parallax | 카드당 `mousemove` 리스너 + 독립 `requestAnimationFrame`, `getBoundingClientRect` 읽기와 `transform` 쓰기 교차 | 레이아웃 스래싱, 프레임 드롭 |
| 애니메이션 속성 | `box-shadow`, `background` 전환 포함 | 레이아웃/페인트 트리거, 합성 스레드만으로 처리 불가 |

## 프레임 예산

60fps를 유지하려면 한 프레임 예산은 **16.67ms**입니다. 애니메이션은 이 시간 안에 스타일 계산, 레이아웃, 페인트, 합성을 모두 끝내야 합니다. 측정은 `PerformanceObserver`로 `longtask` 또는 `requestAnimationFrame` 콜백 간격을 기록하세요.

## 1. will-change 전략

### 문제
`will-change`는 브라우저에 레이어 생성을 미리 알리지만, 남발하면 각 요소마다 전용 컴포지터 레이어가 할당되어 메모리와 GPU 메모리 사용이 증가합니다. 현재 `.gf-root`에 `will-change: auto`가 잡혀 있고, 애니메이션과 무관한 정적 요소까지 승격 대상이 됩니다.

### 개선
- 애니메이션이 **실행 중인 요소에만** `will-change: transform, opacity`를 적용
- 애니메이션 종료(`animationend` / `transitionend`) 후 즉시 제거
- 정적 요소에는 적용하지 않음

```css
/* style.css */
.gf-root {
  /* will-change 제거: 기본값 auto와 동일, 불필요 레이어 생성 방지 */
}

.gf-root.animating {
  will-change: transform, opacity;
}
```

```js
// app.js: 카드 입장 애니메이션 후 will-change 제거
card.style.animation = 'gfEnter 0.5s ease forwards';
card.style.animationDelay = `${index * 0.06}s`;

card.addEventListener('animationend', () => {
  card.style.willChange = 'auto';
  card.style.animation = '';
  card.style.animationDelay = '';
}, { once: true });
```

## 2. backdrop-filter 최적화

### 문제
`backdrop-filter: blur(12px) saturate(120%)`가 `.gf-back`, `.gf-front`(모든 카드), `.glass`, `.glass-panel`에 적용되어 있습니다. 카드 수가 많아질수록 매 프레임 backdrop blur 페인트 비용이 선형 증가합니다.

### 개선
- backdrop-filter는 **제한된 요소에만** 적용 (사이드바 패널, 다이얼로그 같은 정적 유리 패널)
- 카드(`.gf-back`, `.gf-front`)에서는 제거하고 반투명 배경으로 폴백
- `@supports`로 지원 여부 확인, 미지원 시 불투명 배경 폴백

```css
/* style.css */

/* 카드에서는 backdrop-filter 제거 (폴백: 반투명 배경) */
.gf-back,
.gf-front {
  background: hsl(var(--color-surface));
  /* backdrop-filter, -webkit-backdrop-filter 제거 */
}

/* 유리 패널은 제한적으로 유지 (사이드바, 다이얼로그 등) */
.glass,
.glass-panel {
  position: relative;
  background: hsl(var(--color-surface) / 0.92);
  border: 1px solid hsl(var(--color-border) / 0.6);
  box-shadow: var(--shadow-sm);
}

@supports ((-webkit-)backdrop-filter: blur(12px)) {
  .glass,
  .glass-panel {
    backdrop-filter: blur(12px) saturate(130%);
    -webkit-backdrop-filter: blur(12px) saturate(130%);
  }
}

@supports not ((-webkit-)backdrop-filter: blur(12px)) {
  .glass,
  .glass-panel {
    background: hsl(var(--color-surface));
  }
}
```

## 3. Parallax 최적화

### 문제
`setupParallax(card)`가 카드마다 독립 `mousemove` 리스너와 `requestAnimationFrame`을 생성합니다. `onMove` 안에서 `card.getBoundingClientRect()`(읽기)를 호출한 직후 `front.style.transform`(쓰기)를 설정해, **읽기/쓰기 교차**로 레이아웃 스래싱이 발생합니다. 카드가 12개면 rAF도 12개, 리스너도 12개입니다.

### 개선
- **전역 단일 `requestAnimationFrame` 루프**로 모든 카드를 한 프레임에 처리
- **DOM 읽기 배치 / 쓰기 배치**: 한 프레임 내에서 먼저 모든 `getBoundingClientRect`를 읽고, 그다음 모든 `transform`을 씁니다.
- `transform`, `opacity`만 사용 (`translate`는 컴포지터 전용)
- `pointermove`는 `{ passive: true }`, `prefers-reduced-motion` 존중
- 부드러운 완드는 가속 보간(lerp) 적용

```js
// app.js: 교체할 전역 Parallax 컨트롤러
const parallaxState = new Map(); // card -> { front, back, vx, vy }
let parallaxRAF = null;
let mouseX = 0;
let mouseY = 0;
let parallaxActive = false;

function initParallax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  startParallaxLoop();
}

function onPointerMove(e) {
  mouseX = e.clientX;
  mouseY = e.clientY;
}

function startParallaxLoop() {
  if (parallaxActive) return;
  parallaxActive = true;
  loop();
}

function loop() {
  // 1) 읽기 단계: 모든 카드 rect 수집 (레이아웃 플러시 1회)
  const reads = [];
  for (const [card, st] of parallaxState) {
    const rect = card.getBoundingClientRect();
    const tx = (mouseX - rect.left) / rect.width - 0.5;
    const ty = (mouseY - rect.top) / rect.height - 0.5;
    reads.push({ card, st, tx, ty });
  }

  // 2) 쓰기 단계: transform만 적용 (읽기/쓰기 분리)
  for (const { card, st, tx, ty } of reads) {
    st.vx += (tx - st.vx) * 0.18;
    st.vy += (ty - st.vy) * 0.18;
    if (Math.abs(st.vx) < 0.01 && Math.abs(st.vy) < 0.01) {
      st.front.style.transform = '';
      st.back.style.transform = '';
    } else {
      st.front.style.transform = `translate(${st.vx * 10}px,${st.vy * 10}px)`;
      st.back.style.transform = `translate(${-st.vx * 6}px,${-st.vy * 6}px)`;
    }
  }

  parallaxRAF = requestAnimationFrame(loop);
}

function registerParallax(card) {
  const front = card.querySelector('.gf-front');
  const back = card.querySelector('.gf-back');
  if (!front || !back) return () => {};
  parallaxState.set(card, { front, back, vx: 0, vy: 0 });
  return () => {
    parallaxState.delete(card);
    front.style.transform = '';
    back.style.transform = '';
    if (parallaxState.size === 0 && parallaxRAF) {
      cancelAnimationFrame(parallaxRAF);
      parallaxRAF = null;
      parallaxActive = false;
    }
  };
}

function destroyParallax() {
  if (parallaxRAF) {
    cancelAnimationFrame(parallaxRAF);
    parallaxRAF = null;
  }
  parallaxActive = false;
  for (const [card, st] of parallaxState) {
    st.front.style.transform = '';
    st.back.style.transform = '';
  }
  parallaxState.clear();
  window.removeEventListener('pointermove', onPointerMove);
}
```

`createCard` 내 기존 `setupParallax(card)` 호출을 `registerParallax(card)`로 교체하고, `clearGrid`에서 이미 WeakMap 클린업을 호출하므로 등록된 정리 함수가 실행됩니다.

## 4. Transform & opacity only

### 문제
애니메이션에 `box-shadow`, `background`, `width/height`, `top/left` 등이 포함되면 **레이아웃 또는 페인트**를 트리거해 합성 스레드만으로 처리할 수 없습니다. 현재 `.gf-root:hover`는 `box-shadow`와 `transform`을 함께 전환하고, `.gf-sheet:hover`도 `box-shadow`를 사용합니다.

### 개선
- 애니메이션/전환은 `transform`과 `opacity`만 사용
- 그림자 효과가 필요하면 `filter: drop-shadow()` 또는 고정 레이어의 `opacity`를 사용 (또는 호버 시 그림자를 나타내는 별도 요소)
- transition 속성을 `transform, opacity`로 한정

```css
/* style.css */

.gf-root {
  transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
  /* box-shadow 전환 제거 */
}

.gf-root:hover {
  transform: translateY(-4px);
  border-color: hsl(var(--color-accent));
  /* box-shadow 제거: 페인트 트리거 방지 */
}

/* 입장 애니메이션: opacity + transform만 (이미 합성 전용, 유지) */
@keyframes gfEnter {
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
}

/* gf-sheet 호버: transform만 */
.gf-sheet {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.gf-sheet:hover {
  transform: scale(1.02) translateX(14px);
  z-index: 5;
  /* box-shadow, border-color 제거 */
}

/* 토스트 입장 애니메이션 */
@keyframes toastIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
```

## 5. 레이어 승격 (Layer promotion)

### 문제
`transform: translateZ(0)`나 `will-change`를 남발하면 요소마다 별도 컴포지터 레이어가 생성되어 GPU 메모리를 소모합니다. 특히 카드가 다수일 때 메모리 압박이 커집니다.

### 개선
- `translateZ(0)`는 **실제로 애니메이션하는 요소에만** 스파ingly(보수적으로) 적용
- `.gf-root` 호버 시에만 순간적으로 레이어를 승격하고, 종료 후 해제
- 불필요한 `backface-visibility: hidden`은 3D 변환이 있을 때만 사용

```css
/* style.css: 스파ingly 레이어 승격 */
.gf-root:hover,
.gf-root.open {
  transform: translateY(-4px) translateZ(0);
  will-change: transform;
}

/* 승격 해제: 애니메이션 끝난 후 */
.gf-root:not(:hover):not(.open) {
  will-change: auto;
}
```

```js
// app.js: will-change는 애니메이션 프레임 동안만
card.classList.add('animating');
card.addEventListener('animationend', () => {
  card.classList.remove('animating');
  card.style.willChange = 'auto';
}, { once: true });
```

## 6. 프레임 예산 (16.67ms, 60fps)

- 모든 CSS 애니메이션/전환 지속 시간을 **0.3s~0.5s** 이내로 유지 (입장 애니메이션 0.5s, 호버 0.3s)
- JS로 계산하는 애니메이션(파락스)은 `requestAnimationFrame` 내에서만 실행하고, 콜백 실행 시간을 1~2ms 이하로 유지
- 긴 작업(long task) 방지: `renderGrid`에서 대량 카드 생성 시 `requestIdleCallback` 또는 청크 분할 고려
- 측정 예시:

```js
// app.js: 프레임 시간 측정 (개발 시)
let lastFrame = performance.now();
function frameBudget() {
  const now = performance.now();
  const dt = now - lastFrame;
  lastFrame = now;
  if (dt > 16.67) {
    console.warn(`[app] 프레임 초과: ${dt.toFixed(2)}ms (예산 16.67ms)`);
  }
  requestAnimationFrame(frameBudget);
}
// requestAnimationFrame(frameBudget);
```

## 7. 메모리 관리

### 문제
카드 생성 시 `mousemove` 리스너, `requestAnimationFrame`, `hoverTimer`, `AbortController`가 할당됩니다. `clearGrid`/`renderGrid`로 카드가 교체될 때 이를 정리하지 않으면 메모리 누수와 멈춘 애니메이션이 누적됩니다.

### 개선
- `cardCleanups` WeakMap에 정리 함수를 저장하고, 카드 제거 시 반드시 실행 (기존 구현 유지, parallax 정리 함수 등록)
- `cancelAnimationFrame`으로 미처리 rAF 취소
- `clearTimeout`으로 타이머 해제
- `AbortController.abort()`로 진행 중인 fetch 취소
- 뷰어/토스트/쇼트컷 힌트 닫기 시 이벤트 리스너 제거 (`viewerTrap()` 등)

```js
// app.js: clearGrid는 이미 개별 cleanup 호출 — parallax cleanup도 여기에 포함됨
function clearGrid() {
  for (const child of grid.children) {
    const cleanup = cardCleanups.get(child);
    if (cleanup) cleanup();
    cardCleanups.delete(child);
  }
  grid.innerHTML = '';
}

// createCard: cleanup 등록
const cleanup = registerParallax(card);
cardCleanups.set(card, cleanup);

// 페이지 언로드/뷰어 닫기 시 전역 정리
window.addEventListener('beforeunload', destroyParallax);
```

## app.js 전체 개선 사항 요약 (diff 위주)

1. `setupParallax(card)` → 전역 `registerParallax(card)` / `initParallax()` / `destroyParallax()`로 교체 (카드당 리스너+rAF 제거, 단일 rAF 루프, 읽기/쓰기 배치)
2. 카드 입장 애니메이션 후 `animationend`에서 `will-change` 제거
3. `clearGrid`에 parallax 정리 함수 등록/호출 보장
4. `beforeunload`에서 `destroyParallax()` 호출
5. `hoverPreview`의 `AbortController`는 이미 존재 — 유지

## style.css 전체 개선 사항 요약

1. `.gf-root`에서 `will-change: auto` 제거 (불필요)
2. `.gf-back`, `.gf-front`에서 `backdrop-filter` 제거, 반투명 배경 폴백
3. `.glass`, `.glass-panel`에만 `@supports`로 backdrop-filter 적용, 미지원 시 불투명 배경 폴백
4. `.gf-root:hover`, `.gf-sheet:hover`에서 `box-shadow` 전환 제거, `transform`만 사용
5. transition을 `transform, opacity`로 한정
6. `translateZ(0)`는 호버 애니메이션 시에만 적용

## 검증 체크리스트

- [ ] DevTools Performance에서 애니메이션 프레임이 16.67ms 이내 유지
- [ ] `will-change`는 애니메이션 중인 요소에만 적용되고, 종료 후 제거됨
- [ ] 카드에서 `backdrop-filter` 제거, `@supports` 폴백 동작 확인
- [ ] 파락스: 카드당 리스너 1개 이하, 전역 rAF 1개, `getBoundingClientRect`와 `transform` 쓰기 분리
- [ ] 애니메이션 속성이 `transform`과 `opacity`만 사용 (`box-shadow`, `background` 제외)
- [ ] `prefers-reduced-motion: reduce` 시 모든 애니메이션/파락스 비활성화
- [ ] 카드 제거/뷰어 닫기 시 이벤트 리스너, rAF, 타이머, AbortController 정리됨
- [ ] Lighthouse / Web Vitals에서 CLS 및 총 차단 시간(TBT) 회귀 없음

---

작성: 성능 엔지니어 Kilo | 적용 대상: `web_server/public/app.js`, `web_server/public/style.css`