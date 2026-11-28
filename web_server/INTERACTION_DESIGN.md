# OpenRouter 문서 뷰어 — 인터랙션 설계 명세

**작성일:** 2026-11-28  
**대상:** `web_server/public/app.js`, `style.css`, `animations.css`, `animation.js`, `index.html`  
**언어:** 한국어 / ES6+ / CSS  

---

## 0. 개요

본 문서는 OpenRouter 학습 문서 뷰어의 인터랙션 설계 명세이다. 기존 `app.js`에 누락되거나 미흡한 인터랙션을 보완하고, 일관된 모션 시스템과 피드백 패턴을 정의한다.

### 기존 코드 현황 (app.js 기준)

| 항목 | 상태 | 문제 |
|------|------|------|
| 카드 클릭 피드백 | 미흡 | `.gf-root:hover`는 있으나 누름(active) 상태, 리플 효과 없음 |
| 문서 호버 미리보기 | 부분 구현 | `hoverPreview()` 존재하지만 시각적 피드백(로딩, 페이드인) 미흡 |
| 드래그앤드롭 | 부분 구현 | `is-dragging`/`drag-over` 클래스 존재하지만 커서 추종 드래그 이미지, 재정렬 애니메이션 미흡 |
| API 호출 로딩 상태 | 부분 구현 | `isLoading` 플래그는 있으나 스켈레톤, 프로그레스 바 없음 |
| 토스트 알림 | 부분 구현 | `setStatus()` 상태바만 존재, 전용 토스트 컴포넌트 부재 |
| 확인 다이얼로그 | 부재 | `confirm()` 브라우저 기본 다이얼로그 사용 |
| 키보드 내비게이션 | 부분 구현 | 포커스 트랩은 있으나 탭 순서, 스킵 링크, 포커스 표시 강화 필요 |
| 에러 상태 | 부분 구현 | `showGridError()` 존재하지만 인라인 검증, 에러 토스트 미흡 |
| 로딩 패턴 | 부재 | 스켈레톤 스크린, 지연 로딩 없음 |

---

## 1. 디자인 토큰 및 모션 시스템

### 1.1 모션 지속시간 토큰

`animations.css`의 `:root`에 다음 토큰을 추가하거나 통합 사용한다.

```css
:root {
  /* 지속시간 */
  --m-duration-instant: 0ms;
  --m-duration-micro: 100ms;    /* 리플, 프레스 스케일 */
  --m-duration-fast: 150ms;     /* 호버, 토글 */
  --m-duration-base: 200ms;     /* 토스트, 다이얼로그 */
  --m-duration-slow: 250ms;     /* 카드 입장, 슬라이드 */
  --m-duration-slower: 300ms;   /* 플립, 테마 전환 */
  --m-duration-slowest: 400ms;  /* 모달 열기/닫기 */

  /* 이징 함수 */
  --m-ease-linear: linear;
  --m-ease-ease-out: cubic-bezier(0, 0, 0.2, 1);
  --m-ease-ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --m-ease-entrance: cubic-bezier(0.23, 1, 0.32, 1);
  --m-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --m-ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);

  /* 트랜지션 단축형 */
  --m-transition-fast: var(--m-duration-fast) var(--m-ease-ease-out);
  --m-transition-base: var(--m-duration-base) var(--m-ease-ease-in-out);
  --m-transition-slow: var(--m-duration-slow) var(--m-ease-entrance);
}
```

### 1.2 prefers-reduced-motion 준수

모든 애니메이션/트랜지션은 모션 감소 설정을 존중해야 한다.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0.01ms !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

JS 헬퍼:

```js
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function motionEnabled() {
  return !prefersReducedMotion.matches;
}

function animateClass(el, className, durationMs) {
  if (!el) return Promise.resolve();
  if (!motionEnabled()) {
    el.classList.add(className);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const onEnd = () => {
      el.removeEventListener('animationend', onEnd);
      el.removeEventListener('transitionend', onEnd);
      resolve();
    };
    el.addEventListener('animationend', onEnd, { once: true });
    el.addEventListener('transitionend', onEnd, { once: true });
    el.classList.add(className);
    setTimeout(() => resolve(), (durationMs || 300) + 50);
  });
}
```

---

## 2. 마이크로 인터랙션

### 2.1 호버 리프트 (Hover lift)

카드, 버튼, 네비게이션 아이템에 호버 시 부드러운 리프트와 섀도우 증가를 적용한다.

```css
.gf-root,
.nav-item,
.toolbar button,
.view-btn {
  transition: transform var(--m-transition-fast),
              box-shadow var(--m-transition-fast),
              border-color var(--m-transition-fast);
}

.gf-root:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-text-primary) / 0.15);
  border-color: hsl(var(--color-accent));
}

.nav-item:hover,
.toolbar button:hover {
  background: hsl(var(--color-surface-elev) / 0.8);
  border-color: hsl(var(--color-accent));
}
```

### 2.2 프레스 스케일 (Press scale)

터치/마우스 누름 시 카드가 약간 축소되어 물리적 눌림을 표현한다.

```css
.gf-root:active,
button:active,
[role="button"]:active {
  transform: scale(0.97);
  transition-duration: var(--m-duration-micro);
}

/* 터치 디바이스에서 :active가 유지되는 문제 방지 */
@media (pointer: coarse) {
  .gf-root:active {
    transform: scale(0.98);
  }
}
```

JS로 누름 상태를 명시적으로 관리하려면:

```js
function addPressFeedback(el) {
  el.addEventListener('pointerdown', () => {
    el.style.transform = 'scale(0.97)';
    el.style.transition = 'transform 100ms ease';
  });
  el.addEventListener('pointerup', () => {
    el.style.transform = '';
    el.style.transition = '';
  });
  el.addEventListener('pointerleave', () => {
    el.style.transform = '';
    el.style.transition = '';
  });
}

// 카드 생성 시 적용
card.addEventListener('pointerdown', () => card.classList.add('is-pressed'));
card.addEventListener('pointerup', () => card.classList.remove('is-pressed'));
card.addEventListener('pointercancel', () => card.classList.remove('is-pressed'));
```

### 2.3 포커스 링 (Focus ring)

키보드 내비게이션 시 포커스 요소가 명확히 보이도록 고시각성 포커스 링을 적용한다.

```css
button:focus-visible,
[role="button"]:focus-visible,
a:focus-visible,
input:focus-visible,
[tabindex]:focus-visible,
.gf-root:focus-visible {
  outline: 3px solid hsl(var(--color-focus));
  outline-offset: 3px;
  border-radius: 6px;
  box-shadow: 0 0 0 4px hsl(var(--color-focus) / 0.2);
}

.gf-root:focus-visible {
  outline-offset: 4px;
  z-index: 10;
}
```

### 2.4 리플 효과 (Ripple effect)

버튼 및 인터랙티브 요소 클릭 시 Material Design 스타일 리플을 적용한다.

```css
.ripple {
  position: relative;
  overflow: hidden;
}

.ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: width 0.6s ease-out, height 0.6s ease-out, opacity 0.6s ease-out;
  opacity: 0;
  pointer-events: none;
}

.ripple:active::after {
  width: 300px;
  height: 300px;
  opacity: 1;
  transition: 0s;
}
```

JS 기반 리플 (더 정밀한 제어):

```js
function addRipple(el) {
  el.addEventListener('click', (e) => {
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      background: rgba(255,255,255,0.5);
      border-radius: 50%;
      transform: scale(0);
      animation: ripple 0.6s ease-out forwards;
      pointer-events: none;
      z-index: 1;
    `;

    const keyframes = `
      @keyframes ripple {
        to { transform: scale(4); opacity: 0; }
      }
    `;
    const style = document.createElement('style');
    style.textContent = keyframes;
    document.head.appendChild(style);

    el.style.position = 'relative';
    el.appendChild(ripple);
    setTimeout(() => {
      ripple.remove();
      style.remove();
    }, 600);
  });
}

// 적용 대상: 버튼, 카드
document.querySelectorAll('.ripple').forEach(addRipple);
```

---

## 3. 트랜지션 (전환 애니메이션)

### 3.1 슬라이드 인 (Slide-in)

토스트, 사이드 패널, 드롭다운 등에서 사용.

```css
@keyframes slideInFromRight {
  0% { opacity: 0; transform: translateX(100%); }
  100% { opacity: 1; transform: translateX(0); }
}
@keyframes slideOutToRight {
  0% { opacity: 1; transform: translateX(0); }
  100% { opacity: 0; transform: translateX(100%); }
}

.slide-in { animation: slideInFromRight var(--m-transition-base) forwards; }
.slide-out { animation: slideOutToRight var(--m-transition-base) forwards; }

@keyframes slideInFromBottom {
  0% { opacity: 0; transform: translateY(24px); }
  100% { opacity: 1; transform: translateY(0); }
}
.slide-in-bottom { animation: slideInFromBottom var(--m-transition-slow) var(--m-ease-entrance) forwards; }
```

### 3.2 페이드 인 (Fade-in)

모달 오버레이, 토스트, 인라인 알림.

```css
@keyframes fadeIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}
@keyframes fadeOut {
  0% { opacity: 1; }
  100% { opacity: 0; }
}

.fade-in { animation: fadeIn var(--m-transition-base) forwards; }
.fade-out { animation: fadeOut var(--m-transition-base) forwards; }
```

### 3.3 스케일 인 (Scale-in)

다이얼로그, 모달, 팝오버.

```css
@keyframes dialogScaleFadeIn {
  0% { opacity: 0; transform: scale(0.94) translateY(14px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes dialogScaleFadeOut {
  0% { opacity: 1; transform: scale(1) translateY(0); }
  100% { opacity: 0; transform: scale(0.94) translateY(14px); }
}

.dialog-enter { animation: dialogScaleFadeIn var(--m-transition-base) var(--m-ease-ease-in-out) forwards; }
.dialog-exit { animation: dialogScaleFadeOut var(--m-transition-base) var(--m-ease-ease-in-out) forwards; }
```

### 3.4 플립 애니메이션 (Flip)

카드 앞면/뒷면 전환.

```css
.gf-stage { perspective: 1000px; transform-style: preserve-3d; }
.gf-front, .gf-back {
  backface-visibility: hidden;
  transform-style: preserve-3d;
  transition: transform var(--m-duration-slower) var(--m-ease-hinge);
}

.gf-root.is-flipping .gf-front { transform: rotateY(-170deg); z-index: 2; }
.gf-root.is-flipping .gf-back { transform: rotateY(0deg); z-index: 1; }
.gf-root.is-flipping.close .gf-front { transform: rotateY(170deg); }
.gf-root.is-flipping.close .gf-back { transform: rotateY(0deg); }
```

JS 플립 제어:

```js
async function flipCard(card, open = true) {
  if (!card) return;
  card.classList.toggle('close', !open);
  card.classList.add('is-flipping');
  const duration = open ? 300 : 350;
  await animateClass(card.querySelector('.gf-front'), '', duration);
  card.classList.remove('is-flipping', 'close');
}
```

---

## 4. 피드백 패턴

### 4.1 토스트 알림 (Toast Notifications)

오른쪽 하단에 스택 형태로 표시. 역할은 `status` (정보), `alert` (에러/중요).

**HTML:**

```html
<div class="toast-container" id="toastContainer" aria-live="polite" aria-atomic="true"></div>
```

**CSS:**

```css
.toast-container {
  position: fixed;
  inset-inline-end: 24px;
  inset-block-end: 24px;
  z-index: 2000;
  display: flex;
  flex-direction: column-reverse;
  gap: 10px;
  pointer-events: none;
}

.toast {
  pointer-events: auto;
  padding: 12px 16px;
  border-radius: 8px;
  background: hsl(var(--color-surface));
  border: 1px solid hsl(var(--color-border));
  color: hsl(var(--color-text-primary));
  box-shadow: 0 8px 24px hsl(var(--color-text-primary) / 0.15);
  min-width: 200px;
  max-width: 400px;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 8px;
  animation: toastSlideIn var(--m-transition-base) var(--m-ease-entrance) forwards;
  will-change: transform, opacity;
}

.toast--success { border-color: hsl(var(--color-success)); color: hsl(var(--color-success)); }
.toast--error { border-color: hsl(var(--color-error)); color: hsl(var(--color-error)); }
.toast--warning { border-color: hsl(var(--color-warning)); color: hsl(var(--color-warning)); }

@keyframes toastSlideIn {
  0% { opacity: 0; transform: translateX(120%) translateY(20px); }
  100% { opacity: 1; transform: translateX(0) translateY(0); }
}
@keyframes toastSlideOut {
  0% { opacity: 1; transform: translateX(0) translateY(0); }
  100% { opacity: 0; transform: translateX(120%) translateY(20px); }
}
```

**JS:**

```js
let toastContainer = null;

function ensureToastContainer() {
  if (toastContainer) return toastContainer;
  toastContainer = document.getElementById('toastContainer') ||
    (() => {
      const c = document.createElement('div');
      c.id = 'toastContainer';
      c.className = 'toast-container';
      c.setAttribute('aria-live', 'polite');
      c.setAttribute('aria-atomic', 'true');
      document.body.appendChild(c);
      return c;
    })();
  return toastContainer;
}

function showToast(msg, kind = 'info', duration = 3000, { undoAction } = {}) {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast--${kind === 'error' ? 'error' : kind === 'success' ? 'success' : 'info'}`;
  toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  toast.setAttribute('aria-live', kind === 'error' ? 'assertive' : 'polite');
  toast.textContent = msg;

  if (undoAction) {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.textContent = '실행 취소';
    undoBtn.style.cssText = 'margin-left:auto;background:none;border:none;color:hsl(var(--color-accent));cursor:pointer;font-size:0.8rem;font-weight:600;padding:0 8px';
    undoBtn.addEventListener('click', () => {
      toast.classList.add('toast-exit');
      animateClass(toast, 'toast-exit', 200).then(() => toast.remove());
      undoAction();
    });
    toast.appendChild(undoBtn);
  }

  container.appendChild(toast);
  animateClass(toast, 'toast-enter', 200).then(() => {
    toast.classList.remove('toast-enter');
  });

  const timeout = setTimeout(() => {
    toast.classList.add('toast-exit');
    animateClass(toast, 'toast-exit', 200).then(() => {
      toast.remove();
      if (container.children.length === 0) {
        container.remove();
        toastContainer = null;
      }
    });
  }, duration);

  return { element: toast, cancel: () => clearTimeout(timeout) };
}
```

기존 `toast()` 함수 교체 예시:

```js
function toast(msg, kind = 'info', undoAction) {
  showToast(msg, kind, 3000, { undoAction });
}
```

### 4.2 인라인 알림 (Inline Notifications)

페이지 내 특정 위치에 고정 표시. 폼 검증 메시지, 저장 상태 등에 사용.

```css
.inline-notice {
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 0.875rem;
  margin-bottom: 12px;
  border-left: 4px solid;
  animation: slideInFromBottom var(--m-transition-base) var(--m-ease-ease-out) forwards;
}

.inline-notice--info { background: hsl(var(--color-info-subtle)); border-color: hsl(var(--color-info)); color: hsl(var(--color-text-on-surface)); }
.inline-notice--success { background: hsl(var(--color-success-subtle)); border-color: hsl(var(--color-success)); color: hsl(var(--color-text-on-surface)); }
.inline-notice--error { background: hsl(var(--color-error-subtle)); border-color: hsl(var(--color-error)); color: hsl(var(--color-text-on-surface)); }
.inline-notice--warning { background: hsl(var(--color-warning-subtle)); border-color: hsl(var(--color-warning)); color: hsl(var(--color-text-on-surface)); }
```

JS:

```js
function showInlineNotice(container, msg, kind = 'info', id = 'inline-notice') {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = 'inline-notice';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    container.prepend(el);
  }
  el.className = `inline-notice inline-notice--${kind}`;
  el.textContent = msg;
  el.style.display = 'block';
  return el;
}

function hideInlineNotice(id = 'inline-notice') {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}
```

### 4.3 확인 다이얼로그 (Confirmation Dialog)

파일 삭제, 이름 변경 등 파괴적 작업 전 확인.

**HTML (기존 `dialogOverlay` 재사용):**

```html
<div class="dialog-overlay" id="dialogOverlay" role="dialog" aria-modal="true" aria-hidden="true">
  <div class="dialog glass-panel" id="confirmDialog">
    <h3 id="dialogTitle">확인</h3>
    <p id="dialogMessage"></p>
    <div class="dialog-actions">
      <button id="dialogCancel" type="button" class="dialog-btn">취소</button>
      <button id="dialogConfirm" type="button" class="dialog-btn dialog-btn-confirm">확인</button>
    </div>
  </div>
</div>
```

**CSS (추가):**

```css
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: hsl(var(--color-text-primary) / 0.3);
  z-index: 1500;
  display: none;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
  animation: fadeIn var(--m-transition-base) forwards;
}

.dialog-overlay[aria-hidden="false"] { display: flex; }

.dialog {
  width: min(420px, 90vw);
  max-height: 80vh;
  padding: 24px;
  border-radius: 12px;
  background: hsl(var(--color-surface));
  border: 1px solid hsl(var(--color-border));
  color: hsl(var(--color-text-primary));
  box-shadow: 0 20px 40px hsl(var(--color-text-primary) / 0.2);
  overflow-y: auto;
  animation: dialogScaleFadeIn var(--m-transition-base) var(--m-ease-ease-in-out) forwards;
}

.dialog-btn-confirm {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  border-color: hsl(var(--color-accent));
}

.dialog-btn-confirm:hover {
  background: hsl(var(--color-accent-hover));
}

.dialog-overlay[aria-hidden="true"] .dialog {
  animation-name: dialogScaleFadeOut;
}
```

**JS:**

```js
const dialogOverlay = document.getElementById('dialogOverlay');
const dialogTitle = document.getElementById('dialogTitle');
const dialogMessage = document.getElementById('dialogMessage');
const dialogConfirm = document.getElementById('dialogConfirm');
const dialogCancel = document.getElementById('dialogCancel');

let confirmResolve = null;

function openConfirm(title, message, { confirmLabel = '확인', cancelLabel = '취소' } = {}) {
  return new Promise((resolve) => {
    dialogTitle.textContent = title;
    dialogMessage.textContent = message;
    dialogConfirm.textContent = confirmLabel;
    dialogCancel.textContent = cancelLabel;
    confirmResolve = resolve;

    const onConfirm = () => { cleanup(); resolve(true); };
    const onCancel = () => { cleanup(); resolve(false); };

    dialogConfirm.addEventListener('click', onConfirm, { once: true });
    dialogCancel.addEventListener('click', onCancel, { once: true });

    function onOverlayClick(e) {
      if (e.target === dialogOverlay) { cleanup(); resolve(false); }
    }
    dialogOverlay.addEventListener('click', onOverlayClick, { once: true });

    function onEsc(e) { if (e.key === 'Escape') { cleanup(); resolve(false); } }
    document.addEventListener('keydown', onEsc, { once: true });

    function cleanup() {
      dialogConfirm.removeEventListener('click', onConfirm);
      dialogCancel.removeEventListener('click', onCancel);
      dialogOverlay.removeEventListener('click', onOverlayClick);
      document.removeEventListener('keydown', onEsc);
      closeDialog();
    }

    dialogOverlay.setAttribute('aria-hidden', 'false');
    dialogConfirm.focus();
  });
}

async function closeDialog() {
  dialogOverlay.setAttribute('aria-hidden', 'true');
}

// 사용 예시 (doDelete 교체)
async function doDelete(item) {
  const confirmed = await openConfirm('삭제 확인', `정말로 "${escapeHtml(item.name)}"을(를) 삭제하시겠습니까?`);
  if (!confirmed) return;
  // ... 삭제 처리
  showToast(MSG.opDeleted, 'success', 3000, { undoAction: () => { /* 복원 로직 */ } });
}
```

포커스 트랩 (다이얼로그 내 Tab 순환):

```js
function trapFocusDialog(container) {
  const focusables = container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusables.length === 0) return () => {};
  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  function onKeydown(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first || document.activeElement === container) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  container.addEventListener('keydown', onKeydown);
  return () => container.removeEventListener('keydown', onKeydown);
}
```

---

## 5. 드래그앤드롭

### 5.1 시각 피드백

```css
.is-dragging {
  position: fixed;
  z-index: 3000;
  opacity: 0.92;
  cursor: grabbing;
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 16px 32px hsl(var(--color-text-primary) / 0.2);
  pointer-events: none;
  will-change: transform;
  transition: none;
}

.drag-over {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-accent) / 0.2);
  border-color: hsl(var(--color-accent));
  background: hsl(var(--color-accent-subtle));
  transition: transform var(--m-transition-fast), box-shadow var(--m-transition-fast), background var(--m-transition-fast);
}

.drop-zone {
  border: 2px dashed hsl(var(--color-border));
  background: hsl(var(--color-surface));
  border-radius: 12px;
  transition: border-color var(--m-transition-fast), background var(--m-transition-fast);
}

.drop-zone.drag-over {
  border-color: hsl(var(--color-accent));
  background: hsl(var(--color-accent-subtle));
}
```

### 5.2 커서 추종 드래그 이미지

`animation.js`의 `setupDragVisual`을 확장하여 드래그 이미지를 커서에 고정.

```js
function setupDragVisual(card) {
  if (!card) return () => {};
  let dragImage = null;
  let active = false;

  function onDragStart(e) {
    if (!motionEnabled()) return;
    active = true;
    dragImage = card.cloneNode(true);
    dragImage.className = (card.className || '') + ' is-dragging';
    dragImage.style.width = `${card.offsetWidth}px`;
    dragImage.style.height = `${card.offsetHeight}px`;
    dragImage.style.position = 'fixed';
    dragImage.style.top = `${card.offsetTop}px`;
    dragImage.style.left = `${card.offsetLeft}px`;
    dragImage.style.transition = 'none';
    dragImage.style.pointerEvents = 'none';
    dragImage.style.userSelect = 'none';
    document.body.appendChild(dragImage);
    card.classList.add('is-dragging');

    function onMove(ev) {
      if (!dragImage) return;
      dragImage.style.left = `${ev.clientX - dragImage.offsetWidth / 2}px`;
      dragImage.style.top = `${ev.clientY - dragImage.offsetHeight / 2}px`;
    }

    function endDrag() {
      document.removeEventListener('mousemove', onMove);
      if (dragImage) { dragImage.remove(); dragImage = null; }
      card.classList.remove('is-dragging');
      active = false;
      document.removeEventListener('mouseup', endDrag);
      document.removeEventListener('dragend', endDrag);
      document.removeEventListener('keydown', escCancel);
    }

    function escCancel(e) { if (e.key === 'Escape') endDrag(); }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', endDrag, { once: true });
    document.addEventListener('dragend', endDrag, { once: true });
    document.addEventListener('keydown', escCancel);
  }

  card.addEventListener('dragstart', onDragStart);
  return () => {
    card.removeEventListener('dragstart', onDragStart);
    if (dragImage) dragImage.remove();
  };
}

// 카드 생성 시 적용 (createCard 내부)
setupDragVisual(card);
```

### 5.3 드롭 존 및 재정렬 애니메이션

```css
.grid-sort {
  transition: transform var(--m-transition-slow) var(--m-ease-ease-in-out),
              opacity var(--m-transition-base) ease;
  will-change: transform, opacity;
}

.grid-sort.exiting {
  opacity: 0;
  transform: scale(0.96) translateY(-12px);
  pointer-events: none;
}

.drop-zone__between {
  position: relative;
}
.drop-zone__between::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  background: hsl(var(--color-accent));
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity var(--m-transition-fast);
}
.drop-zone__between.drag-over::before { opacity: 1; }
```

JS 재정렬:

```js
let dragSourceIndex = null;
let dragOverIndex = null;

function onDragStart(e, index) {
  dragSourceIndex = index;
  e.currentTarget.classList.add('is-dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', String(index));
  setupDragVisual(e.currentTarget);
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const card = e.currentTarget;
  const index = Array.from(grid.children).indexOf(card);
  if (index === -1 || index === dragSourceIndex) return;
  if (dragOverIndex === index) return;
  if (dragOverIndex !== null) {
    const prev = grid.children[dragOverIndex];
    if (prev) prev.classList.remove('drag-over');
  }
  dragOverIndex = index;
  card.classList.add('drag-over');
}

function onDrop(e, index) {
  e.preventDefault();
  const card = e.currentTarget;
  card.classList.remove('drag-over');
  dragOverIndex = null;
  if (dragSourceIndex === null || dragSourceIndex === index) {
    dragSourceIndex = null;
    return;
  }
  reorderItems(dragSourceIndex, index);
  showToast('순서가 변경되었습니다', 'info');
  dragSourceIndex = null;
}

function onDragEnd() {
  document.querySelectorAll('.gf-root.is-dragging').forEach((c) => c.classList.remove('is-dragging'));
  document.querySelectorAll('.gf-root.drag-over').forEach((c) => c.classList.remove('drag-over'));
  dragSourceIndex = null;
  dragOverIndex = null;
}

function reorderItems(from, to) {
  const [moved] = items.splice(from, 1);
  items.splice(to, 0, moved);
  page = 1;
  renderGrid();
}
```

---

## 6. 키보드 내비게이션

### 6.1 탭 순서 및 스킵 링크

```html
<!-- 스킵 링크 (최상단) -->
<a href="#main" class="skip-link">본문 콘텐츠로 건너뛰기</a>
```

```css
.skip-link {
  position: absolute;
  top: -100%;
  left: 0;
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  padding: 8px 16px;
  z-index: 10000;
  text-decoration: none;
  border-radius: 4px;
  font-weight: 600;
  transition: top var(--m-transition-fast);
}

.skip-link:focus { top: 1rem; }
```

카드에 포커스 가능하게:

```js
card.tabIndex = 0;
card.setAttribute('role', 'button');
card.setAttribute('aria-label', item.name);
card.setAttribute('aria-expanded', 'false');

card.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onAction();
  }
});
```

### 6.2 포커스 트랩 (모달/뷰어)

뷰어 오버레이 및 확인 다이얼로그에서 Tab 순환.

```js
function trapFocus(container) {
  const focusables = Array.from(container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
  if (focusables.length === 0) return () => {};
  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  function onKeydown(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first || document.activeElement === container) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  container.addEventListener('keydown', onKeydown);
  first.focus();
  return () => container.removeEventListener('keydown', onKeydown);
}

// 뷰어 열기 시
viewerTrap = trapFocus(viewerOverlay);
closeViewerBtn.focus();

// 뷰어 닫기 시
if (viewerTrap) { viewerTrap(); viewerTrap = null; }
```

### 6.3 전역 단축키

```js
function handleGlobalKeydown(e) {
  if (e.ctrlKey && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    searchInput.focus();
    return;
  }
  if (e.key === '/' && !isInputFocused()) {
    e.preventDefault();
    searchInput.focus();
    return;
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'n') {
    e.preventDefault();
    // 새 문서/폴더 추가 다이얼로그 호출
    return;
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'o') {
    e.preventDefault();
    const focused = document.querySelector('.gf-root:focus-visible');
    if (focused) focused.click();
    return;
  }
  if (e.key === 'Escape') {
    closeViewer();
    closeDialog();
    return;
  }
  if (e.key === '?') {
    e.preventDefault();
    toggleShortcuts();
    return;
  }
}
```

### 6.4 단축키 힌트 표시

```css
.keyboard-hints {
  display: none;
  gap: 16px;
  padding: 12px 24px;
  background: hsl(var(--color-surface-elev));
  border: 1px solid hsl(var(--color-border));
  border-radius: 8px;
  font-size: 0.8rem;
  color: hsl(var(--color-text-muted));
  z-index: 2000;
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  animation: fadeIn var(--m-transition-base) forwards;
}

.keyboard-hints[aria-hidden="false"] { display: flex; flex-wrap: wrap; }

.keyboard-hints kbd {
  padding: 2px 6px;
  border-radius: 4px;
  background: hsl(var(--color-bg));
  border: 1px solid hsl(var(--color-border));
  color: hsl(var(--color-text-primary));
  font-size: 0.75rem;
}
```

---

## 7. 에러 상태

### 7.1 인라인 검증 (Inline Validation)

폼 입력 필드에 실시간 검증 메시지 표시.

```css
.input-group { position: relative; margin-bottom: 16px; }

.input-group input[aria-invalid="true"] {
  border-color: hsl(var(--color-error));
  outline: 2px solid hsl(var(--color-error) / 0.3);
}

.input-error {
  position: absolute;
  bottom: -20px;
  left: 0;
  font-size: 0.75rem;
  color: hsl(var(--color-error));
  animation: slideInFromBottom var(--m-transition-fast) forwards;
}

.input-success {
  position: absolute;
  bottom: -20px;
  left: 0;
  font-size: 0.75rem;
  color: hsl(var(--color-success));
}
```

JS 검증:

```js
function showFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  const group = input.closest('.input-group');
  let errorEl = group.querySelector('.input-error');
  if (!errorEl) {
    errorEl = document.createElement('div');
    errorEl.className = 'input-error';
    errorEl.setAttribute('role', 'alert');
    group.appendChild(errorEl);
  }
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', inputId + '-error');
  errorEl.id = inputId + '-error';
  errorEl.textContent = message;
}

function clearFieldError(inputId) {
  const input = document.getElementById(inputId);
  const group = input.closest('.input-group');
  const errorEl = group.querySelector('.input-error');
  if (errorEl) errorEl.remove();
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
}
```

### 7.2 에러 토스트

```js
function showErrorToast(msg, { retryAction, undoAction } = {}) {
  const toast = showToast(msg, 'error', 5000, { undoAction });
  if (retryAction) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = '다시 시도';
    retryBtn.style.cssText = 'margin-left:auto;background:hsl(var(--color-accent));color:hsl(var(--color-bg));border:none;border-radius:4px;padding:4px 10px;font-size:0.75rem;cursor:pointer';
    retryBtn.addEventListener('click', () => {
      toast.cancel();
      toast.element.remove();
      retryAction();
    });
    toast.element.appendChild(retryBtn);
  }
  return toast;
}
```

### 7.3 빈 상태(Empty State)에 액션 포함

```css
.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 48px 24px;
  color: hsl(var(--color-text-muted));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  animation: fadeIn var(--m-transition-base) forwards;
}

.empty-state__icon { font-size: 3rem; opacity: 0.5; }
.empty-state__title { font-size: 1.125rem; font-weight: 600; color: hsl(var(--color-text-primary)); }
.empty-state__desc { font-size: 0.875rem; max-width: 320px; line-height: 1.5; }

.empty-state__actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.empty-state button {
  padding: 8px 16px;
  border-radius: 6px;
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface));
  color: hsl(var(--color-text-primary));
  cursor: pointer;
  font-size: 0.875rem;
}

.empty-state button.primary {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  border-color: hsl(var(--color-accent));
}

.empty-state button.primary:hover {
  background: hsl(var(--color-accent-hover));
}
```

JS:

```js
function showEmptyState(container, { title, message, icon = '📭', actions = [] }) {
  container.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'empty-state';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = `
    <div class="empty-state__icon" aria-hidden="true">${icon}</div>
    <h3 class="empty-state__title">${escapeHtml(title)}</h3>
    <p class="empty-state__desc">${escapeHtml(message)}</p>
    <div class="empty-state__actions"></div>
  `;
  const actionBar = box.querySelector('.empty-state__actions');
  actions.forEach(({ label, handler, primary }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.className = primary ? 'primary' : '';
    btn.addEventListener('click', handler);
    actionBar.appendChild(btn);
  });
  container.appendChild(box);
  return box;
}

// 사용 예시
showEmptyState(grid, {
  title: '문서가 없습니다.',
  message: '새 문서를 추가하거나 다른 폴더를 선택해 보세요.',
  icon: '📁',
  actions: [
    { label: '새 문서 추가', primary: true, handler: () => { /* ... */ } },
    { label: '목록으로', handler: () => loadDocuments(currentRoot, '') }
  ]
});
```

---

## 8. 로딩 패턴

### 8.1 스켈레톤 스크린 (Skeleton Screen)

문서 목록 로딩 시 카드 자리 표시자.

```css
.skeleton {
  background: linear-gradient(90deg,
    hsl(var(--color-surface-elev)) 25%,
    hsl(var(--color-surface-hover)) 50%,
    hsl(var(--color-surface-elev)) 75%);
  background-size: 200% 100%;
  animation: skeletonPulse 1.2s ease-in-out infinite;
  border-radius: 8px;
}

@keyframes skeletonPulse {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.skeleton-card {
  width: 100%;
  aspect-ratio: 4 / 5;
  border-radius: 12px;
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface));
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.skeleton-line {
  height: 16px;
  border-radius: 4px;
}

.skeleton-line--title { width: 60%; height: 1rem; }
.skeleton-line--meta { width: 40%; height: 0.875rem; }
.skeleton-line--avatar { width: 48px; height: 48px; border-radius: 50%; }
```

JS 로딩 상태:

```js
function showGridSkeleton(count = PAGE_SIZE) {
  clearGrid();
  for (let i = 0; i < count; i++) {
    const card = document.createElement('div');
    card.className = 'skeleton-card';
    card.innerHTML = `
      <div class="skeleton-line skeleton-line--avatar"></div>
      <div class="skeleton-line skeleton-line--title"></div>
      <div class="skeleton-line skeleton-line--meta"></div>
      <div class="skeleton-line skeleton-line--meta" style="margin-top:auto"></div>
    `;
    grid.appendChild(card);
  }
}

function hideGridSkeleton() {
  const skeletons = grid.querySelectorAll('.skeleton-card');
  skeletons.forEach((s) => s.remove());
}

// loadDocuments 내에서 사용
async function loadDocuments(root, dir) {
  if (isLoading) return;
  isLoading = true;
  showGridSkeleton();
  setBusy(refreshBtn, true);
  toast(MSG.load);

  try {
    const res = await fetch(`${BASE}/api/documents?root=${root}${dir ? '&dir=' + encodeURIComponent(dir) : ''}`);
    // ...
    hideGridSkeleton();
    renderGrid();
  } catch (e) {
    hideGridSkeleton();
    showGridError(MSG.loadError, () => loadDocuments(root, dir));
  } finally {
    isLoading = false;
    setBusy(refreshBtn, false);
  }
}
```

### 8.2 프로그레스 인디케이터

```css
.progress {
  width: 100%;
  height: 4px;
  background: hsl(var(--color-border));
  border-radius: 2px;
  overflow: hidden;
  margin-top: 8px;
}

.progress-bar {
  height: 100%;
  background: hsl(var(--color-accent));
  border-radius: 2px;
  width: 0%;
  transition: width var(--m-transition-base) var(--m-ease-ease-out);
}

.progress--indeterminate .progress-bar {
  width: 100%;
  animation: progressShimmer 1.5s ease-in-out infinite;
  background: linear-gradient(90deg,
    hsl(var(--color-accent)) 0%,
    hsl(var(--color-accent-hover)) 50%,
    hsl(var(--color-accent)) 100%);
  background-size: 200% 100%;
}

@keyframes progressShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

JS:

```js
function setProgress(percent, container = grid) {
  let progress = container.querySelector('.progress');
  if (!progress) {
    progress = document.createElement('div');
    progress.className = 'progress';
    progress.innerHTML = '<div class="progress-bar"></div>';
    container.prepend(progress);
  }
  const bar = progress.querySelector('.progress-bar');
  if (percent === null || percent === undefined) {
    progress.classList.add('progress--indeterminate');
    bar.style.width = '100%';
  } else {
    progress.classList.remove('progress--indeterminate');
    bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  }
}

function hideProgress(container = grid) {
  const progress = container.querySelector('.progress');
  if (progress) progress.remove();
}
```

### 8.3 지연 로딩 (Lazy Loading)

뷰어 콘텐츠나 이미지 리소스는 필요 시 로드.

```js
const imageObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const img = entry.target;
      img.src = img.dataset.src;
      img.classList.remove('lazy');
      imageObserver.unobserve(img);
    }
  });
}, { rootMargin: '200px 0px' });

function observeLazy(element) {
  imageObserver.observe(element);
}
```

---

## 9. 구현 우선순위 및 체크리스트

### P0 (즉시 적용)

- [ ] 카드 클릭 시 프레스 스케일 및 리플 효과 (`app.js` `createCard`, `style.css`)
- [ ] 포커스 링 강화 (`style.css` `:focus-visible`)
- [ ] 토스트 알림 전용 컴포넌트 (`animation.js` `showToast`, `app.js` `toast` 교체)
- [ ] 확인 다이얼로그 (`confirm()` → 커스텀 다이얼로그, 포커스 트랩)
- [ ] API 로딩 시 스켈레톤 스크린 (`loadDocuments`, `openViewer`)

### P1 (단기)

- [ ] 호버 미리보기 시각적 피드백 (로딩 상태, 페이드인, 오류 처리)
- [ ] 드래그앤드롭 커서 추종 이미지, 드롭 존 피드백, 재정렬 애니메이션
- [ ] 인라인 알림 컴포넌트 (검증 메시지, 저장 상태)
- [ ] 빈 상태에 액션 버튼 포함
- [ ] 키보드 단축키 힌트 표시/숨기기 토글

### P2 (중장기)

- [ ] 프로그레스 바 (업로드/다운로드/내보내기)
- [ ] 지연 로딩 (Intersection Observer)
- [ ] 실행 취소(Undo) 스토리 시각적 표시
- [ ] 페이지 전환 슬라이드 애니메이션

---

## 10. 기존 코드 연동 지침

1. `animations.css`에 모션 토큰 및 키프레임 추가 (섹션 1)
2. `style.css`에 호버/프레스/포커스/리플/토스트/다이얼로그/드롭 스타일 추가 (섹션 2~5)
3. `animation.js`에 `showToast`, `openConfirm`, `setupDragVisual`, `showGridSkeleton` 추가 (섹션 4~8)
4. `app.js`의 `toast()`, `doDelete()`, `showQuickActions()`, `loadDocuments()`, `openViewer()`를 새 컴포넌트로 교체 (섹션 4, 8)
5. 모든 애니메이션은 `prefers-reduced-motion` 미디어 쿼리 존중 (섹션 1.2)
