# OpenRouter 문서 뷰어 — 모션/애니메이션 문서화

이 문서는 `web_server/public/animations.css` 와 `web_server/public/animation.js` 에 정의된 모든 모션 규칙, 토큰, 애니메이션 카탈로그, 축소 모션 정책, 구현 가이드, 테스트 체크리스트를 수록합니다.

대상 독자: 프론트엔드 개발자, QA 엔지니어, 디자인 시스템 유지보수자.

---

## 1. 모션 원칙 (Motion Principles)

앱 내 모든 모션은 다음 네 가지 원칙을 준수해야 합니다.

### 1.1 목적 지향 모션 (Purposeful Motion)

모든 애니메이션은 사용자에게 명확한 목적이 있어야 합니다. 장식용 모션은 허용되지 않습니다.

| 목적 | 예시 | 허용 여부 |
|------|------|-----------|
| 상태 변경 알림 | 토스트 슬라이드인, 다이얼로그 스케일 페이드 | ✅ 허용 |
| 공간 관계 표현 | 카드 3D 플립, 파일 시트 부채꼴 펼침 | ✅ 허용 |
| 피드백 제공 | 즐겨찾기 스타 채움, 드래그 리프트 | ✅ 허용 |
| 순차적 인지 부하 분산 | 카드 입장 스태거 지연 | ✅ 허용 |
| 순수 장식 | 무한 루프 스피너, 지속적 뷰포트 움직임 | ❌ 금지 |

### 1.2 공간 연속성 (Spatial Continuity)

요소가 나타날 때나 사라질 때는 화면 밖이 아닌 **실제 위치**에서 시작/끝나야 합니다.

- 카드 입장: `translateY(24px)` → `translateY(0)` (아래에서 위로 상승)
- 토스트: 뷰포트 오른쪽 하단 고정 위치에서 슬라이드인
- 다이얼로그: 중앙에서 스케일 + 페이드 (화면 외부 이동 금지)
- 파일 시트: 폴더 내부에서 부채꼴 형태로 펼쳐짐

### 1.3 시간 연속성 (Temporal Continuity)

연속된 모션은 동일한 이징 패밀리를 사용하고, 동시 재생 시 인지 부하를 줄이기 위해 **한 번에 한 가지 굵은 모션만** 재생됩니다.

- `animation.js` 의 `motionLock` 큐: 여러 애니메이션이 동시에 실행되는 것을 방지
- 동일 유형 모션은 동일한 `ease-*` 토큰 재사용
- 입장 모션은 퇴장 모션보다 느리게 (컨텍스트Aware 타이밍)

### 1.4 비례 응답 (Proportional Response)

사용자 입력에 대한 모션 응답은 입력 크기와 비례해야 합니다.

- 호버: 미묘한 리프트 + 섀도우 (150ms)
- 클릭 토글: 명확한 상태 변화 (스타 채움 200ms, 테마 회전 300ms)
- 드래그: 커서 추종 + 리프트 섀도우 (실시간)
- 페이지 로드: 카드 순차 등장 (스태거 60ms 간격)

---

## 2. 모션 토큰 참조 (Motion Token Reference)

모든 지속시간, 이징, 지연 값은 `animations.css` 의 `:root` 에 정의된 CSS 커스텀 프로퍼티입니다. 하드코딩된 값 사용을 금지하고 토큰을 참조하세요.

### 2.1 지속시간 토큰 (Duration Tokens)

```css
:root {
  --anim-duration-fast: 150ms;     /* 호버 효과 */
  --anim-duration-normal: 200ms;   /* 토스트, 다이얼로그, 즐겨찾기 */
  --anim-duration-slow: 250ms;     /* 카드 입장, 드래그앤드롭 */
  --anim-duration-slower: 300ms;   /* 3D 플립 열기, 테마 토글 */
  --anim-duration-slowest: 350ms;  /* 3D 플립 닫기 */
}
```

| 토큰 | 값 | 용도 |
|------|-----|------|
| `--anim-duration-fast` | 150ms | 카드 호버 리프트, 드래그오버 타겟 피드백 |
| `--anim-duration-normal` | 200ms | 토스트 입/퇴장, 다이얼로그 입/퇴장, 즐겨찾기 스타 채움 |
| `--anim-duration-slow` | 250ms | 카드 입장 스태거, 드래그 리프트, 카드 정렬 전환 |
| `--anim-duration-slower` | 300ms | 3D 플립 열기, 테마 토글 회전 |
| `--anim-duration-slowest` | 350ms | 3D 플립 닫기 (닫기는 열기보다 50ms 더 느림) |

### 2.2 이징 토큰 (Easing Tokens)

```css
:root {
  --ease-entrance: cubic-bezier(0.23, 1, 0.32, 1); /* 카드 입장 */
  --ease-hinge: cubic-bezier(0.45, 0, 0.55, 1);    /* 힌지(플립) */
  --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1); /* 스타 채움, 시트 팬아웃 */
  --ease-smooth: cubic-bezier(0.4, 0, 0.2, 1);     /* 일반 전환 */
}
```

| 토큰 | 값 | 용도 | 특성 |
|------|-----|------|------|
| `--ease-entrance` | `cubic-bezier(0.23, 1, 0.32, 1)` | 카드 입장, 토스트 입장 | 빠른 시작, 천천히 마무리 (부드러운 등장) |
| `--ease-hinge` | `cubic-bezier(0.45, 0, 0.55, 1)` | 3D 플립 열기/닫기 | 힌지처럼 양 끝이 감속하는 회전 |
| `--ease-bounce` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 스타 채움, 시트 팬아웃 | 약간의 오슈트(튐) 표현 |
| `--ease-smooth` | `cubic-bezier(0.4, 0, 0.2, 1)` | 일반 전환, 토스트 퇴장, 다이얼로그 퇴장 | 표준 ease-out 유사 |

`design-tokens.css` 에도 일반적인 전역 이징 토큰이 정의되어 있습니다:

```css
--ease-default: cubic-bezier(0.4, 0, 0.2, 1);
--ease-in-out: cubic-bezier(0.76, 0, 0.24, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

### 2.3 지연 토큰 (Delay Tokens)

```css
:root {
  --sheet-fan-delay: 40ms; /* 폴더 내 파일 시트 순차 지연 (파일당 40ms) */
}
```

| 토큰 | 값 | 용도 |
|------|-----|------|
| `--sheet-fan-delay` | 40ms | 폴더 열릴 때 파일 시트 부채꼴 순차 표시 |
| (JS 기본값) `delay` | 60ms | `staggerEnter` 카드 입장 스태거 간격 |

### 2.4 사용 예시

```css
/* 카드 입장 - 토큰 참조 */
.card-enter {
  animation: cardEnter var(--anim-duration-slow) var(--ease-entrance) forwards;
}

/* 파일 시트 순차 지연 - CSS 변수 + 인라인 스타일 */
.sheet-fan-in {
  animation: sheetFanIn var(--anim-duration-normal) var(--ease-bounce) forwards;
}
```

```javascript
// staggerEnter: 카드 입장 스태거 (기본 60ms 간격, 250ms 지속)
staggerEnter(cards, { delay: 60, duration: 250 });

// fanSheets: 파일 시트 부채꼴 (40ms 지연 토큰과 일치)
fanSheets(container, show = true);

// 인라인 스타일로 지연 적용
sheet.style.animationDelay = `${index * 40}ms`;
```

---

## 3. 애니메이션 카탈로그 (Animation Catalog)

앱에 구현된 모든 애니메이션을 목적, 트리거, 지속시간, 이징과 함께 나열합니다.

### 3.1 카드 입장 (Card Enter)

| 항목 | 값 |
|------|-----|
| 키프레임 | `cardEnter` |
| CSS 클래스 | `.card-enter` |
| 목적 | 페이지 로드 또는 카드 렌더 시 카드를 아래에서 부드럽게 등장 |
| 트리거 | `staggerEnter(cards)` 호출 (DOM에 카드 추가 시) |
| 지속시간 | `var(--anim-duration-slow)` = 250ms |
| 이징 | `var(--ease-entrance)` |
| 지연 | 인덱스 × 60ms (스태거) |
| 키프레임 | `opacity: 0, translateY(24px), scale(0.98)` → `opacity: 1, translateY(0), scale(1)` |

**사용 예시:**

```javascript
// animation.js:81
staggerEnter(cards, { delay: 60, duration: 250 });
```

```css
/* animations.css:54-61 */
@keyframes cardEnter {
  0% { opacity: 0; transform: translateY(24px) scale(0.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
.card-enter {
  animation: cardEnter var(--anim-duration-slow) var(--ease-entrance) forwards;
  opacity: 0;
}
```

---

### 3.2 3D 플립 열기/닫기 (Card Flip 3D)

| 항목 | 열기 | 닫기 |
|------|------|------|
| 키프레임 | `flipOpen` / `flipOpenBack` | `flipClose` / `flipCloseBack` |
| CSS 클래스 | `.is-flipping .gf-front`, `.is-flipping .gf-back` | `.is-flipping.close .gf-front`, `.is-flipping.close .gf-back` |
| 목적 | 문서 카드의 앞면/뒷면을 3D 회전으로 전환 |
| 트리거 | `flipCard(card, open = true/false)` 호출 |
| 지속시간 | 300ms (`--anim-duration-slower`) | 350ms (`--anim-duration-slowest`) |
| 이징 | `var(--ease-hinge)` |
| 키프레임 | 앞면: `rotateY(0deg)` → `rotateY(-170deg)`<br>뒷면: `rotateY(170deg)` → `rotateY(0deg)` | 앞면: `rotateY(0deg)` → `rotateY(170deg)`<br>뒷면: `rotateY(-170deg)` → `rotateY(0deg)` |

**사용 예시:**

```javascript
// animation.js:111
flipCard(card, open = true);   // 열기 (300ms)
flipCard(card, open = false);  // 닫기 (350ms)
```

```css
/* animations.css:64-106 */
.gf-stage { perspective: 1000px; }
.gf-front, .gf-back { backface-visibility: hidden; transform-style: preserve-3d; }
.gf-root.is-flipping .gf-front {
  animation: flipOpen var(--anim-duration-slower) var(--ease-hinge) forwards;
  z-index: 2;
}
.gf-root.is-flipping .gf-back {
  animation: flipOpenBack var(--anim-duration-slower) var(--ease-hinge) forwards;
  z-index: 1;
}
/* 닫기는 animation-name만 반전 */
```

---

### 3.3 파일 시트 팬아웃 (Sheet Fan In/Out)

| 항목 | 펼침 (In) | 접힘 (Out) |
|------|-----------|------------|
| 키프레임 | `sheetFanIn` | `sheetFanOut` |
| CSS 클래스 | `.sheet-fan-in` | `.sheet-fan-out` |
| 목적 | 폴더 열릴 때 파일 시트를 부채꼴 순차 표시/숨김 |
| 트리거 | `fanSheets(container, show = true/false)` |
| 지속시간 | 200ms (`--anim-duration-normal`) | 200ms (`--anim-duration-normal`) |
| 이징 | `var(--ease-bounce)` | `var(--ease-smooth)` |
| 지연 | 파일 인덱스 × 40ms (`--sheet-fan-delay`) | 파일 인덱스 × 40ms |

**사용 예시:**

```javascript
// animation.js:161
fanSheets(container, show = true);   // 폴더 열기 - 시트 부채꼴 표시
fanSheets(container, show = false);  // 폴더 닫기 - 시트 부채꼴 숨김
```

```css
/* animations.css:112-128 */
@keyframes sheetFanIn {
  0% { opacity: 0; transform: scale(0.92) translateY(10px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes sheetFanOut {
  0% { opacity: 1; transform: scale(1) translateX(0); }
  100% { opacity: 0; transform: scale(0.94) translateX(-8px); }
}
.sheet-fan-in {
  animation: sheetFanIn var(--anim-duration-normal) var(--ease-bounce) forwards;
  opacity: 0;
  will-change: transform, opacity;
}
```

---

### 3.4 토스트 슬라이드인/아웃 (Toast Slide In/Out)

| 항목 | 입장 | 퇴장 |
|------|------|------|
| 키프레임 | `toastSlideIn` | `toastSlideOut` |
| CSS 클래스 | `.toast-enter` | `.toast-exit` |
| 목적 | 오른쪽 하단 고정 위치에서 알림 토스트 표시/제거 |
| 트리거 | `showToast(msg, kind, duration)` |
| 지속시간 | 200ms (`--anim-duration-normal`) | 200ms (`--anim-duration-normal`) |
| 이징 | `var(--ease-entrance)` | `var(--ease-smooth)` |
| 표시 후 자동 퇴장 | 기본 3000ms |

**사용 예시:**

```javascript
// animation.js:194
showToast('파일이 저장되었습니다.', 'success', 3000);
```

```css
/* animations.css:131-146 */
@keyframes toastSlideIn {
  0% { opacity: 0; transform: translateX(120%) translateY(20px); }
  100% { opacity: 1; transform: translateX(0) translateY(0); }
}
@keyframes toastSlideOut {
  0% { opacity: 1; transform: translateX(0) translateY(0); }
  100% { opacity: 0; transform: translateX(120%) translateY(20px); }
}
.toast-enter {
  animation: toastSlideIn var(--anim-duration-normal) var(--ease-entrance) forwards;
  will-change: transform, opacity;
}
```

---

### 3.5 다이얼로그 스케일 + 페이드 (Dialog Scale Fade In/Out)

| 항목 | 입장 | 퇴장 |
|------|------|------|
| 키프레임 | `dialogScaleFadeIn` | `dialogScaleFadeOut` |
| CSS 클래스 | `.dialog-enter` | `.dialog-exit` |
| 목적 | 모달 다이얼로그를 중앙에서 스케일 + 페이드로 표시/숨김 |
| 트리거 | `openDialog(el)` / `closeDialog(el)` |
| 지속시간 | 200ms (`--anim-duration-normal`) | 200ms (`--anim-duration-normal`) |
| 이징 | `var(--ease-smooth)` | `var(--ease-smooth)` |

**사용 예시:**

```javascript
// animation.js:224
openDialog(dialogEl);
closeDialog(dialogEl);
```

```css
/* animations.css:175-190 */
@keyframes dialogScaleFadeIn {
  0% { opacity: 0; transform: scale(0.94) translateY(14px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
.dialog-enter {
  animation: dialogScaleFadeIn var(--anim-duration-normal) var(--ease-smooth) forwards;
  will-change: transform, opacity;
}
```

---

### 3.6 드래그앤드롭 시각 (Drag & Drop Visual)

| 항목 | 값 |
|------|-----|
| CSS 클래스 | `.is-dragging` (dragging 카드), `.drag-over` (드롭 타겟) |
| 목적 | 드래그 중 카드 리프트 + 섀도우 + 커서 추종, 드롭 가능 타겟 피드백 |
| 트리거 | `setupDragVisual(card)` / `setDragOver(el, over)` |
| 지속시간 | 리프트는 실시간 (transform 고정), 드롭오버 150ms transition |
| 이징 | `var(--ease-smooth)` (드롭오버 transition) |
| 키프레임 | 없음 (클래스 기반 transform/box-shadow) |

**사용 예시:**

```javascript
// animation.js:245
setupDragVisual(card);           // 드래그 시작 시각 설정
setDragOver(targetEl, true);     // 드롭 오버 피드백 켜기
setDragOver(targetEl, false);    // 드롭 오버 피드백 끄기
```

```css
/* animations.css:193-208 */
.is-dragging {
  position: fixed;
  z-index: 3000;
  opacity: 0.92;
  cursor: grabbing;
  will-change: transform;
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 16px 32px hsl(var(--color-text-primary) / 0.2);
  pointer-events: none;
}
.drag-over {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-accent) / 0.2);
  border-color: hsl(var(--color-accent));
  transition: transform 150ms var(--ease-smooth), box-shadow 150ms var(--ease-smooth);
}
```

---

### 3.7 정렬 애니메이션 (Grid Sort)

| 항목 | 값 |
|------|-----|
| CSS 클래스 | `.grid-sort`, `.grid-sort.exiting` |
| 목적 | 카드 재정렬 시 위치 이동을 부드러운 트랜지션으로 표현 |
| 트리거 | `sortCards(cards, newOrder)` |
| 지속시간 | transform 250ms (`--anim-duration-slow`), opacity 200ms (`--anim-duration-normal`) |
| 이징 | `var(--ease-smooth)` (transform), `ease` (opacity) |
| 키프레임 | 없음 (트랜지션 기반) |

**사용 예시:**

```javascript
// animation.js:301
sortCards(cards, newOrder);
```

```css
/* animations.css:211-220 */
.grid-sort {
  transition: transform var(--anim-duration-slow) var(--ease-smooth),
              opacity var(--anim-duration-normal) ease;
  will-change: transform, opacity;
}
.grid-sort.exiting {
  opacity: 0;
  transform: scale(0.96) translateY(-12px);
  pointer-events: none;
}
```

---

### 3.8 즐겨찾기 토글 (Favorite Star Fill)

| 항목 | 값 |
|------|-----|
| 키프레임 | `starFill` |
| CSS 클래스 | `.btn-favorite.toggling` |
| 목적 | 즐겨찾기 버튼 클릭 시 스타 채움 애니메이션 (튐 효과) |
| 트리거 | `toggleFavorite(btn)` |
| 지속시간 | 200ms (`--anim-duration-normal`) |
| 이징 | `var(--ease-bounce)` |
| 키프레임 | `scale(1) rotate(0deg)` → `scale(1.3) rotate(14deg)` → `scale(1) rotate(0deg)` |

**사용 예시:**

```javascript
// animation.js:353
toggleFavorite(btn);
```

```css
/* animations.css:223-234 */
@keyframes starFill {
  0% { transform: scale(1) rotate(0deg); color: hsl(var(--color-text-muted)); }
  50% { transform: scale(1.3) rotate(14deg); color: hsl(var(--color-warning)); }
  100% { transform: scale(1) rotate(0deg); color: hsl(var(--color-warning)); }
}
.btn-favorite.toggling {
  animation: starFill var(--anim-duration-normal) var(--ease-bounce) forwards;
  will-change: transform, color;
}
```

---

### 3.9 테마 토글 (Theme Toggle Rotate)

| 항목 | 값 |
|------|-----|
| 키프레임 | `themeRotate` |
| CSS 클래스 | `.btn-theme.toggling` |
| 목적 | 테마 버튼 클릭 시 아이콘 회전 (태양 ↔ 달) |
| 트리거 | `toggleTheme(btn)` |
| 지속시간 | 300ms (`--anim-duration-slower`) |
| 이징 | `var(--ease-smooth)` |
| 키프레임 | `rotate(0deg)` → `rotate(360deg)` |

**사용 예시:**

```javascript
// animation.js:376
toggleTheme(btn);
```

```css
/* animations.css:237-244 */
@keyframes themeRotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.btn-theme.toggling {
  animation: themeRotate var(--anim-duration-slower) var(--ease-smooth) forwards;
  will-change: transform;
}
```

---

### 3.10 호버 효과 (Hover Effect)

| 항목 | 값 |
|------|-----|
| 목적 | 카드 호버 시 미묘한 리프트 + 섀도우 |
| 트리거 | 마우스 호버 (CSS `:hover`) |
| 지속시간 | 150-200ms |
| 이징 | `var(--ease-smooth)` |
| 키프레임 | 없음 (트랜지션 기반) |

```css
/* animations.css:108-109 참고, style.css의 .gf-root:hover 트랜지션과 병행 */
transition: transform var(--anim-duration-slow) var(--ease-smooth),
            box-shadow var(--anim-duration-normal) ease;
```

---

### 3.11 애니메이션 카탈로그 요약 표

| # | 애니메이션 | 키프레임/클래스 | 트리거 | 지속시간 | 이징 | 지연 |
|---|-----------|----------------|--------|----------|------|------|
| 1 | 카드 입장 | `cardEnter`, `.card-enter` | `staggerEnter()` | 250ms | `ease-entrance` | 인덱스 × 60ms |
| 2 | 3D 플립 열기 | `flipOpen`/`flipOpenBack`, `.is-flipping` | `flipCard(true)` | 300ms | `ease-hinge` | 없음 |
| 3 | 3D 플립 닫기 | `flipClose`/`flipCloseBack`, `.is-flipping.close` | `flipCard(false)` | 350ms | `ease-hinge` | 없음 |
| 4 | 시트 팬아웃 인 | `sheetFanIn`, `.sheet-fan-in` | `fanSheets(true)` | 200ms | `ease-bounce` | 인덱스 × 40ms |
| 5 | 시트 팬아웃 아웃 | `sheetFanOut`, `.sheet-fan-out` | `fanSheets(false)` | 200ms | `ease-smooth` | 인덱스 × 40ms |
| 6 | 토스트 입장 | `toastSlideIn`, `.toast-enter` | `showToast()` | 200ms | `ease-entrance` | 없음 |
| 7 | 토스트 퇴장 | `toastSlideOut`, `.toast-exit` | `showTimeout()` | 200ms | `ease-smooth` | 없음 |
| 8 | 다이얼로그 입장 | `dialogScaleFadeIn`, `.dialog-enter` | `openDialog()` | 200ms | `ease-smooth` | 없음 |
| 9 | 다이얼로그 퇴장 | `dialogScaleFadeOut`, `.dialog-exit` | `closeDialog()` | 200ms | `ease-smooth` | 없음 |
| 10 | 드래그 리프트 | `.is-dragging` | `setupDragVisual()` | 실시간 | - | 없음 |
| 11 | 드롭오버 | `.drag-over` | `setDragOver()` | 150ms | `ease-smooth` | 없음 |
| 12 | 카드 정렬 | `.grid-sort` | `sortCards()` | 250ms/200ms | `ease-smooth`/`ease` | 없음 |
| 13 | 스타 채움 | `starFill`, `.toggling` | `toggleFavorite()` | 200ms | `ease-bounce` | 없음 |
| 14 | 테마 회전 | `themeRotate`, `.toggling` | `toggleTheme()` | 300ms | `ease-smooth` | 없음 |
| 15 | 호버 리프트 | `.gf-root:hover` | 마우스 호버 | 150-200ms | `ease-smooth` | 없음 |

---

## 4. 축소 모션 정책 (Reduced Motion Policy)

사용자 설정 `prefers-reduced-motion: reduce` 가 켜지면 모든 애니메이션과 트랜지션을 비활성화하거나 즉시 완료 상태로 변경합니다.

### 4.1 비활성화되는 모션 (Disabled)

다음 애니메이션/트랜지션은 축소 모션 시 **완전히 비활성화**됩니다 (`animation: none !important` 또는 `transition: none !important`):

| 애니메이션 | 클래스 | 처리 |
|-----------|--------|------|
| 카드 입장 | `.card-enter` | `animation: none !important` |
| 3D 플립 열기 | `.is-flipping .gf-front` | `animation: none !important` |
| 3D 플립 열기 (뒷면) | `.is-flipping .gf-back` | `animation: none !important` |
| 시트 팬아웃 인 | `.sheet-fan-in` | `animation: none !important` |
| 시트 팬아웃 아웃 | `.sheet-fan-out` | `animation: none !important` |
| 토스트 입장 | `.toast-enter` | `animation: none !important` |
| 토스트 퇴장 | `.toast-exit` | `animation: none !important` |
| 다이얼로그 입장 | `.dialog-enter` | `animation: none !important` |
| 다이얼로그 퇴장 | `.dialog-exit` | `animation: none !important` |
| 스타 채움 | `.btn-favorite.toggling` | `animation: none !important` |
| 테마 회전 | `.btn-theme.toggling` | `animation: none !important` |
| 드래그 리프트 | `.is-dragging` | `transform: none !important`, `box-shadow: none !important` |
| 카드 정렬 | `.grid-sort` | `transition: none !important` |

### 4.2 유지되는 모션 (Kept)

다음은 **시각적 변화 없이 상태만 즉시 변경**되므로 유지됩니다 (기능 손실 없음):

| 항목 | 축소 모션 시 동작 |
|------|------------------|
| 카드 입장 | 즉시 `opacity: 1`, `animation: none` |
| 3D 플립 | 앞/뒷면 불투명도 즉시 전환, 회전 생략 |
| 시트 팬아웃 | 즉시 `opacity: 1` 또는 `0`, 애니메이션 클래스 제거 |
| 토스트 | 즉시 표시/제거, 슬라이드 생략 |
| 다이얼로그 | 즉시 표시/숨김, 스케일 페이드 생략 |
| 드래그 | 리프트 섀도우 제거, 커서 추종은 유지 (기능 필수) |
| 즐겨찾기 | 스타 색상 즉시 변경, 채움 애니메이션 생략 |
| 테마 토글 | 회전 생략, 테마 즉시 적용 |
| 카드 정렬 | 즉시 DOM 재배치, 트랜지션 생략 |

### 4.3 CSS 축소 모션 구현

```css
/* animations.css:26-45 */
@media (prefers-reduced-motion: reduce) {
  :root {
    --anim-duration-fast: 0.01ms;
    --anim-duration-normal: 0.01ms;
    --anim-duration-slow: 0.01ms;
    --anim-duration-slower: 0.01ms;
    --anim-duration-slowest: 0.01ms;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* animations.css:247-268 */
@media (prefers-reduced-motion: reduce) {
  .card-enter,
  .is-flipping .gf-front,
  .is-flipping .gf-back,
  .sheet-fan-in,
  .sheet-fan-out,
  .toast-enter,
  .toast-exit,
  .dialog-enter,
  .dialog-exit,
  .btn-favorite.toggling,
  .btn-theme.toggling {
    animation: none !important;
  }
  .is-dragging {
    transform: none !important;
    box-shadow: none !important;
  }
  .grid-sort {
    transition: none !important;
  }
}
```

### 4.4 JavaScript 축소 모션 구현

```javascript
// animation.js:7-12
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function motionEnabled() {
  return !prefersReducedMotion.matches;
}
```

모든 애니메이션 헬퍼 함수는 `motionEnabled()` 로 분기합니다. 축소 모션 시 즉시 최종 상태를 적용하고 애니메이션을 건너뜁니다:

```javascript
// 예: staggerEnter (animation.js:81-95)
if (!motionEnabled()) {
  cards.forEach((c) => { c.style.opacity = '1'; c.style.animation = 'none'; });
  return Promise.resolve();
}

// 예: flipCard (animation.js:111-155)
if (!motionEnabled()) {
  if (open) {
    front.style.opacity = '0';
    back.style.opacity = '1';
  } else {
    front.style.opacity = '1';
    back.style.opacity = '0';
  }
  card.classList.remove('is-flipping', 'close');
  resolve();
  return;
}
```

### 4.5 런타임 설정 변경 대응

사용자가 OS 설정을 변경하면 실행 중인 애니메이션을 초기화합니다:

```javascript
// animation.js:387-402
prefersReducedMotion.addEventListener('change', () => {
  document.querySelectorAll('.card-enter, .sheet-fan-in, .sheet-fan-out, .toast-enter, .toast-exit, .dialog-enter, .dialog-exit, .toggling, .is-dragging')
    .forEach((el) => {
      el.style.animation = 'none';
      el.classList.remove('card-enter', 'sheet-fan-in', 'sheet-fan-out', 'toast-enter', 'toast-exit', 'dialog-enter', 'dialog-exit', 'toggling', 'is-dragging');
      el.style.opacity = '';
      el.style.transform = '';
    });
  document.querySelectorAll('.grid-sort').forEach((el) => {
    el.classList.remove('grid-sort', 'exiting');
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
  });
});
```

### 4.6 축소 모션 테스트 방법

1. OS 수준: Windows 설정 → 접근성 → 시각 효과 → "창 애니메이션 표시" 끄기, 또는 브라우저 개발자 도구에서 `prefers-reduced-motion: reduce` 에뮬레이션
2. 브라우저 DevTools: Rendering 탭 → "Emulate CSS media feature prefers-reduced-motion: reduce"
3. 모든 모션 요소가 즉시 상태로 수렴하고, 레이아웃이 깨지지 않으며, 기능이 정상 동작하는지 확인

---

## 5. 구현 가이드 (Implementation Guide)

### 5.1 새 애니메이션 추가 절차

1. **토큰 정의**: `animations.css` `:root` 에 새로운 지속시간/이징/지연 토큰을 추가합니다 (하드코딩 금지).
2. **키프레임 정의**: `@keyframes` 에 애니메이션 이름을 정의합니다.
3. **클래스 정의**: `.<애니메이션>-enter`, `.<애니메이션>-exiting`, `.<애니메이션>-toggling` 등 유틸리티 클래스를 정의합니다.
4. **JS 헬퍼 구현**: `animation.js` 에 제어 함수를 추가하고, 반드시 `motionEnabled()` 로 분기합니다.
5. **축소 모션 처리**: `@media (prefers-reduced-motion: reduce)` 에서 `animation: none !important` 를 적용하고, JS `change` 리스너에서 정리 로직을 추가합니다.
6. **will-change 사용**: 실제로 움직일 요소에만 `.will-change-transform`, `.will-change-opacity`, `.will-change-transform-opacity` 클래스를 부여합니다 (스파게티 방지).
7. **문서화**: 이 문서의 애니메이션 카탈로그 표에 새 항목을 추가합니다.

### 5.2 네이밍 컨벤션 (Naming Conventions)

| 접두사/접미사 | 의미 | 예시 |
|--------------|------|------|
| `@keyframes <Name>` | 키프레임 이름 (대문자 시작, CamelCase) | `cardEnter`, `flipOpen`, `sheetFanIn` |
| `.<name>-enter` | 입장 애니메이션 클래스 | `.card-enter`, `.toast-enter`, `.dialog-enter` |
| `.<name>-exiting` | 퇴장/이탈 애니메이션 클래스 | `.grid-sort.exiting` |
| `.<name>-toggling` | 토글 중 애니메이션 클래스 | `.btn-favorite.toggling`, `.btn-theme.toggling` |
| `.is-<state>` | 상태 플래그 클래스 | `.is-flipping`, `.is-dragging` |
| `.will-change-<prop>` | will-change 유틸리티 | `.will-change-transform`, `.will-change-opacity` |
| `animateClass()` | JS: 클래스 부여 + 완료 대기 | `animateClass(el, className, durationMs)` |
| `motionEnabled()` | JS: 축소 모션 여부 판정 | `if (!motionEnabled()) { ... }` |

**금지된 네이밍:** `anim1`, `fadeIn`, `slide` 등 범용적인 이름 (충돌 방지를 위해 앱 전용 접두사 사용 권장).

### 5.3 파일 조직 (File Organization)

```
web_server/
  public/
    animations.css        # 모든 키프레임, 모션 토큰, 모션 유틸리티 클래스
    animation.js          # 모든 JS 애니메이션 제어 헬퍼
    design-tokens.css     # 전역 이징/트랜지션 토큰 (--ease-default, --transition-*)
    style.css             # 컴포넌트별 트랜지션 (호버, 버튼, 카드 등)
    components-cards.css  # 카드 컴포넌트 트랜지션 (--card-transition 등)
```

- **애니메이션 정의 (키프레임 + 토큰 + 클래스)**: `animations.css` 에만 집중
- **애니메이션 제어 로직 (클래스 토글, 이벤트 리스너, Promise 대기)**: `animation.js` 에만 집중
- **컴포넌트별 미세 트랜지션 (호버, 버튼 활성, 입력 포커스)**: 해당 컴포넌트 CSS 파일 (`style.css`, `components-cards.css`)
- **전역 토큰**: `design-tokens.css` (`--ease-default`, `--transition-base` 등)

### 5.4 구현 예시: 새 애니메이션 추가

새로운 "알림 배지 펄스" 애니메이션을 추가한다고 가정합니다.

**1단계 — 토큰 추가 (`animations.css`):**

```css
:root {
  --anim-duration-pulse: 400ms;   /* 배지 펄스 */
  --ease-pulse: cubic-bezier(0.4, 0, 0.6, 1); /* 펄스 이징 */
}
```

**2단계 — 키프레임 + 클래스 (`animations.css`):**

```css
@keyframes badgePulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.2); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}
.badge-pulse {
  animation: badgePulse var(--anim-duration-pulse) var(--ease-pulse) infinite;
  will-change: transform, opacity;
}
```

**3단계 — JS 헬퍼 (`animation.js`):**

```javascript
function pulseBadge(el, times = 1) {
  if (!el || !motionEnabled()) return Promise.resolve();
  el.classList.add('badge-pulse');
  return new Promise((resolve) => {
    let count = 0;
    const handler = () => {
      count++;
      if (count >= times) {
        el.removeEventListener('animationiteration', handler);
        el.classList.remove('badge-pulse');
        resolve();
      }
    };
    el.addEventListener('animationiteration', handler);
  });
}
```

**4단계 — 축소 모션 처리 (`animations.css` + `animation.js`):**

```css
@media (prefers-reduced-motion: reduce) {
  .badge-pulse {
    animation: none !important;
  }
}
```

```javascript
prefersReducedMotion.addEventListener('change', () => {
  document.querySelectorAll('.badge-pulse').forEach((el) => {
    el.classList.remove('badge-pulse');
    el.style.animation = '';
  });
});
```

### 5.5 애니메이션 락 (Motion Lock)

동시 애니메이션을 방지하여 인지 부하를 줄입니다. 여러 애니메이션이 동시에 트리거되면 큐에 순차적으로 실행됩니다:

```javascript
// animation.js:18-39
const motionLock = (function () {
  let active = false;
  const queue = [];
  function runNext() {
    if (active || queue.length === 0) return;
    active = true;
    const job = queue.shift();
    job.run().finally(() => {
      active = false;
      runNext();
    });
  }
  return {
    enqueue(job) {
      queue.push(job);
      if (!active) runNext();
    },
  };
})();
```

사용 예시:

```javascript
motionLock.enqueue({
  run: () => animateClass(el, 'card-enter', 250),
});
```

### 5.6 animateClass 헬퍼

요소에 애니메이션 클래스를 부여하고, `animationend` 또는 `transitionend` 이벤트까지 대기합니다. 타임아웃 안전 장치 (`duration + 50ms`) 도 포함됩니다:

```javascript
function animateClass(el, className, durationMs) {
  if (!el) return Promise.resolve();
  const timeout = durationMs || 300;
  return new Promise((resolve) => {
    if (!motionEnabled()) {
      el.classList.add(className);
      resolve();
      return;
    }
    let done = false;
    function onEnd(e) {
      if (e && e.target !== el) return;
      done = true;
      el.removeEventListener('animationend', onEnd);
      el.removeEventListener('transitionend', onEnd);
      resolve();
    }
    el.addEventListener('animationend', onEnd, { once: true });
    el.addEventListener('transitionend', onEnd, { once: true });
    el.classList.add(className);
    setTimeout(() => {
      if (!done) resolve();
    }, timeout + 50);
  });
}
```

---

## 6. 테스트 체크리스트 (Testing Checklist)

앱에 테스트 프레임워크가 설치되어 있지 않으므로 (`package.json` 에 테스트 스크립트 없음), 수동 테스트와 브라우저 DevTools 기반 검증을 중심으로 수행합니다.

### 6.1 기기/화면 크기별 모션 테스트

| 항목 | 데스크탑 | 태블릿 | 모바일 | 검증 방법 |
|------|----------|--------|--------|-----------|
| 카드 입장 스태거 | □ | □ | □ | DevTools 기기 모드 전환, 애니메이션 재생 확인 |
| 3D 플립 | □ | □ | □ | `perspective: 1000px` 백페이스 숨김 확인 |
| 시트 팬아웃 | □ | □ | □ | 폴더 열기/닫기, 40ms 순차 지연 확인 |
| 토스트 위치 | □ | □ | □ | 오른쪽 하단 고정, 뷰포트 벗어남 없음 |
| 다이얼로그 | □ | □ | □ | 중앙 스케일 페이드, 오버레이 차단 |
| 드래그앤드롭 | □ | □ | □ | 마우스/터치 드래그, 커서 추종, 리프트 |
| 카드 정렬 | □ | □ | □ | 드래그 순서 변경, 트랜지션 부드러움 |
| 즐겨찾기 토글 | □ | □ | □ | 스타 채움/해제, 200ms bounce |
| 테마 토글 | □ | □ | □ | 300ms 회전, 다크/라이트 전환 |

### 6.2 축소 모션 테스트 (Reduced Motion Testing)

| 항목 | 검증 내용 | 기대 결과 |
|------|-----------|-----------|
| OS 축소 모션 켜기 | Windows 접근성 설정 또는 DevTools 에뮬레이션 | 모든 애니메이션 비활성화 |
| CSS 토큰 0.01ms | `--anim-duration-*` 가 0.01ms 로 치환 | 개발자 도구에서 계산된 스타일 확인 |
| `animation: none` | `.card-enter` 등 클래스 애니메이션 제거 | 애니메이션 클래스 적용 시 시각적 움직임 없음 |
| `transition: none` | `.grid-sort` 등 트랜지션 제거 | 상태 즉시 변경, 중간 프레임 없음 |
| `scroll-behavior: auto` | 스크롤 즉시 이동 | 부드러운 스크롤 없음 |
| JS `motionEnabled()` | `prefersReducedMotion.matches` === `true` | 모든 헬퍼 함수가 즉시 상태 적용 |
| 런타임 변경 | 설정 토글 중 실행 중인 애니메이션 정리 | 애니메이션 클래스 제거, 스타일 리셋 |
| 기능 손실 없음 | 축소 모션 시 모든 기능 정상 동작 | 토글, 드래그, 정렬, 다이얼로그 등 동작 확인 |

### 6.3 성능 테스트 (Performance Testing)

| 항목 | 목표 값 | 검증 방법 |
|------|---------|-----------|
| 애니메이션 FPS | 60fps (드롭 프레임 없음) | Chrome DevTools Performance 탭, FPS meter |
| 컴포지트 전용 속성 | `transform`, `opacity` 만 애니메이션 대상 | `left/top`, `width/height` 애니메이션 금지 확인 |
| will-change 남용 방지 | 실제로 움직일 요소에만 적용 | `.will-change-*` 클래스 남용 검토 |
| 애니메이션 락 | 동시 굵은 모션 1개 이하 | Performance 탭에서 동시 실행 애니메이션 수 확인 |
| 메모리 누수 | 애니메이션 클래스 제거 후 DOM 노드 누수 없음 | 메모리 프로파일러, 토스트 반복 표시/제거 테스트 |
| 드래그 리프트 | `pointer-events: none` 으로 히트 테스트 방해 없음 | 드래그 이미지 아래 요소 클릭 가능 확인 |
| 장기 실행 | 토스트/다이얼로그 반복 개폐 후 성능 저하 없음 | 50회 이상 반복 후 FPS 측정 |

### 6.4 접근성 테스트 (Accessibility Testing)

| 항목 | 검증 내용 |
|------|-----------|
| `prefers-reduced-motion` 존중 | OS 설정 변경 시 앱이 즉시 반응 |
| 애니메이션 무한 루프 금지 | `animation-iteration-count: 1 !important` (축소 모션) |
| 화면 낭독기 호환 | 토스트에 `role="status"`, `aria-live="polite"` |
| 포커스 표시 유지 | 애니메이션 중 포커스 링 가려지지 않음 |
| 이동성 장애 사용자 | 빠른 이동 모션이 없어도 기능 완전 사용 가능 |

### 6.5 크로스 브라우저 테스트

| 브라우저 | 검증 항목 |
|----------|-----------|
| Chrome/Edge | CSS 키프레임, `matchMedia`, `animationend` 이벤트 |
| Firefox | `backface-visibility`, `transform-style: preserve-3d` |
| Safari | `-webkit-backdrop-filter` (글래스), 키프레임 접두사 필요 여부 |
| 모바일 Safari | 터치 드래그, 뷰포트 고정 토스트 위치 |

### 6.6 테스트 실행 명령 (수동)

```bash
# 개발 서버 시작
cd web_server
npm run dev

# 브라우저에서 http://localhost:3000 접속
# DevTools → Rendering → "Emulate CSS media feature prefers-reduced-motion: reduce" 활성화
# DevTools → Performance → 애니메이션 녹화 후 FPS/프레임 드롭 확인
```

---

## 참고 파일

- `web_server/public/animations.css` — 모든 키프레임, 모션 토큰, 모션 유틸리티 클래스, 축소 모션 CSS
- `web_server/public/animation.js` — 모든 JS 애니메이션 제어 헬퍼, `motionEnabled()`, `animateClass()`, `motionLock`
- `web_server/public/design-tokens.css` — 전역 이징/트랜지션 토큰, 다크 모드 토큰
- `web_server/public/style.css` — 컴포넌트별 트랜지션 (호버, 버튼, 입력 필드 등)
- `web_server/public/components-cards.css` — 카드 컴포넌트 트랜지션 (`--card-transition`, 스켈레톤, 스피너 등)
