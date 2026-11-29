# CSS 감사 보고서 (CSS Audit Report)

**대상 디렉터리:** `C:\work\openrouter\web_server/public/`  
**감사 일자:** 2026-11-28  
**감사 범위:** style.css, design-tokens.css, components-cards.css, motion-design.css, micro-interactions.css, animations.css, animation.js  
**작성자:** Kilo (CSS 엔지니어)

---

## 1. 감사 대상 파일 목록

| 파일 | 경로 | 라인 수 |
|------|------|---------|
| design-tokens.css | `web_server/public/design-tokens.css` | 461 |
| style.css | `web_server/public/style.css` | 2070 |
| components-cards.css | `web_server/public/components-cards.css` | 1149 |
| motion-design.css | `web_server/public/motion-design.css` | 453 |
| micro-interactions.css | `web_server/public/micro-interactions.css` | 958 |
| animations.css | `web_server/public/animations.css` | 268 |
| animation.js | `web_server/public/animation.js` | 402 |

---

## 2. CSS 구문 오류 (Syntax Errors)

### 2.1 `outline-radius` — 유효하지 않은 CSS 속성

`outline-radius`는 CSS 표준 속성이 아닙니다. `outline`은 `border-radius`로 둥글게 할 수 없습니다.

**발견 위치:**
- `style.css:169` — `outline-radius: var(--card-radius);`
- `components-cards.css:169` — `outline-radius: var(--card-radius);`

**조치:** 해당 선언 삭제. 테두리 둥글기는 `border-radius`로 처리하세요.

### 2.2 micro-interactions.css 내 JavaScript 코드 (주석 외부)

`micro-interactions.css` 하단(약 815행 이후)에 JavaScript 코드가 CSS 주석 블록 바깥에 작성되어 있습니다. CSS 파일에 순수 JS 코드가 포함되면 브라우저 CSS 파서가 구문 오류를 일으킵니다.

**발견 위치:**
- `micro-interactions.css:815`~`958` — `function miRipple(e)`, `function miToast(...)`, `function miModalOpen(...)`, `function miModalClose(...)`, `function miTooltipReposition(...)` 등 순수 JS 코드가 CSS 파일 내에 존재

**조치:** 모든 JavaScript 코드를 `micro-interactions.css`에서 제거하고 `animation.js` 또는 별도 `micro-interactions.js`로 분리하세요. CSS 파일에는 스타일 선언만 포함해야 합니다.

---

## 3. 사용되지 않거나 중복된 CSS 규칙 (Unused / Duplicate Rules)

### 3.1 중복 클래스 정의

| 클래스 | 정의 위치 1 | 정의 위치 2 | 문제 |
|--------|------------|------------|------|
| `.glass` | `design-tokens.css:444` | `style.css:94` | 동일 클래스명 중복 정의. style.css의 `.glass`가 design-tokens.css의 `.glass`를 오버라이드하여 글래스모피즘 토큰(`--glass-bg` 등)이 무시됨. |
| `.glass-panel` | `style.css:103` | (design-tokens.css에 없음) | style.css에만 정의됨. 중복은 아니지만 `.glass`와 역할이 유사해 혼란 야기. |
| `.toast` / `.toast-container` | `style.css:907-943` | `animations.css:149-172` | 동일 클래스명으로 중복 정의. 애니메이션 토스트와 정적 토스트가 충돌 가능. |
| `.card` / `.gf-root` | `style.css:1825-1833` | `components-cards.css:60-73` | 동일 선택자에 중복 스타일 정의. `background`, `border`, `box-shadow`, `transition` 등이 충돌. |
| `@keyframes toastIn` | `style.css:940` | (유사 키프레임 `toastSlideIn` animations.css:135) | 이름만 다르고 동작이 동일한 토스트 입장 애니메이션이 두 곳 정의됨. |

### 3.2 중복 토큰 정의 (`:root` 블록 다중 선언)

`style.css`는 `design-tokens.css`에서 이미 정의된 토큰을 자체 `:root` 블록에서 재정의합니다. 로드 순서에 따라 디자인 시스템 토큰이 무효화될 수 있습니다.

| 토큰 | design-tokens.css | style.css (재정의) |
|------|------------------|-------------------|
| `--color-bg` | 라인 45 | `style.css:40` |
| `--color-surface` | 라인 47 | `style.css:41` |
| `--color-text-primary` | 라인 59 | `style.css:43` |
| `--color-text-secondary` | 라인 60 | `style.css:44` |
| `--color-text-muted` | 라인 61 | `style.css:45` |
| `--color-accent` | 라인 34 | `style.css:46` |
| `--color-border` | 라인 53 | `style.css:48` |
| `--radius-sm/md/lg/xl/full` | 라인 140-144 | `style.css:56-60` |
| `--text-xs/sm/base/lg/xl/2xl/3xl/4xl` | 라인 101-116 | `style.css:1427-1458` |
| `--space-0~24` | 라인 126-135 | `style.css:1521-1534` |

**조치:** `style.css`의 중복 토큰 정의를 제거하고 `design-tokens.css`를 단일 진실 공급원(Single Source of Truth)으로 사용하세요. 스타일 오버라이드가 필요한 경우 `[data-tone="dark"]` 또는 별도 테마 블록을 사용하세요.

### 3.3 잠재적 미사용 규칙 (HTML 확인이 필요)

다음 클래스/유틸리티는 정의되어 있으나 사용 여부가 불분명합니다. HTML 템플릿과 대조 후 미확인 시 삭제 검토:
- `.col-start-1`, `.col-end-13` (`style.css:1821-1822`)
- `.text-inverse` (`style.css:1474`)
- `.hairline`, `.divider-hairline`, `.divider-gradient` (`style.css:1943-1985`)
- `.accent-corner`, `.bg-pattern-glow` (`style.css:1989-2029`)
- `.elev-0~4` (`design-tokens.css:435-439`)
- `.glass--light/medium/heavy` (`design-tokens.css:450-461`)

---

## 4. CSS 커스텀 프로퍼티 정의 순서 (변수 정의-사용 순서)

CSS 커스텀 프로퍼티는 **사용 전에 정의되어야** 합니다. 스타일시트 로드 순서가 중요합니다.

### 4.1 교차 파일 의존성 문제

| 사용 위치 | 사용 변수 | 정의 위치 | 문제 |
|-----------|-----------|-----------|------|
| `micro-interactions.css:28-30` | `--z-toast`, `--z-dialog-overlay`, `--z-dialog`, `--z-tooltip` | `design-tokens.css:263-268` | design-tokens.css가 먼저 로드되어야 함 |
| `micro-interactions.css:34` | `--color-text-primary` | `design-tokens.css:59` (style.css:43에서 오버라이드) | style.css 로드 순서에 따라 값이 달라짐 |
| `micro-interactions.css:443` | `--ease-smooth` | `animations.css:20` | **animations.css보다 먼저 로드되면 undefined** |
| `micro-interactions.css:72` | `--radius-md` | `design-tokens.css:141` / `style.css:57` | 중복 정의로 인해 어느 값이 적용되는지 불명확 |
| `components-cards.css:174` | `--shadow-lg` | `style.css:68-69` | style.css에 의존. design-tokens.css에는 없음 |
| `components-cards.css:268` | `--color-surface-elev` | `style.css:42` | **design-tokens.css에는 `--color-surface-elevated`만 있고 `--color-surface-elev`는 없음** |
| `motion-design.css:280` | `--shadow-lg` | `style.css:68-69` | style.css 의존 |
| `animations.css:200` | `--color-text-primary` | `design-tokens.css` / `style.css` | 중복 정의로 값 불명확 |

### 4.2 이름 불일치 (`--color-surface-elev` vs `--color-surface-elevated`)

- `design-tokens.css`는 `--color-surface-elevated` (라인 48, 302, 385) 사용
- `style.css`와 `components-cards.css`는 `--color-surface-elev` (라인 42 등) 사용

`components-cards.css`가 `style.css`보다 먼저 로드되면 `--color-surface-elev`가 undefined 상태에서 참조됩니다.

**조치:** 이름을 `--color-surface-elevated`로 통일하고, `design-tokens.css`를 가장 먼저 로드하도록 HTML `<link>` 순서를 조정하세요.

---

## 5. 색상 대비 검증 (WCAG 2.1 AA 4.5:1 최소)

텍스트와 배경의 대비율이 4.5:1 미만인 조합이 다수 발견되었습니다.

### 5.1 라이트 모드 대비 실패 (예상)

| 전경색 (텍스트) | 배경색 | 예상 대비 | 판정 |
|----------------|--------|-----------|------|
| `hsl(220, 14%, 46%)` (`--color-text-secondary`, design-tokens:60) | `hsl(216, 22%, 98%)` (`--color-bg`) | 약 3.7:1 | **FAIL** |
| `hsl(220, 10%, 58%)` (`--color-text-muted`, design-tokens:61) | `hsl(216, 22%, 98%)` (`--color-bg`) | 약 2.7:1 | **FAIL** |
| `hsl(220, 15%, 45%)` (`--color-text-secondary`, style.css:44) | `hsl(210, 20%, 97%)` (`--color-bg`, style.css:40) | 약 3.8:1 | **FAIL** |
| `hsl(220, 10%, 60%)` (`--color-text-muted`, style.css:45) | `hsl(210, 20%, 97%)` (`--color-bg`) | 약 3.2:1 | **FAIL** |

영향을 받는 요소 예시:
- `.nav h3` (`style.css:221`) — `color: hsl(var(--color-text-secondary))`
- `.search-box label` (`style.css:268`) — `color: hsl(var(--color-text-secondary))`
- `.breadcrumb` (`style.css:336`) — `color: hsl(var(--color-text-secondary))`
- `.status` (`style.css:317`) — `color: hsl(var(--color-text-muted))`
- `.gf-meta` (`style.css:522`) — `color: hsl(var(--color-text-muted))`
- `.sort-indicator` (`style.css:815`) — `color: hsl(var(--color-text-muted))`
- `.keyboard-hints` (`style.css:883`) — `color: hsl(var(--color-text-muted))`
- `.tag-chip` (`style.css:767`) — `color: hsl(var(--color-text-secondary))`

### 5.2 다크 모드 대비 실패 (예상)

| 전경색 | 배경색 | 예상 대비 | 판정 |
|--------|--------|-----------|------|
| `hsl(200, 8%, 48%)` (`--color-text-muted`, design-tokens:316) | `hsl(220, 30%, 7%)` (`--color-bg`, design-tokens:300) | 약 3.9:1 | **FAIL** |

### 5.3 비텍스트 대비 (UI 컴포넌트 3:1 기준)

경계선(보더)과 같은 비텍스트 요소는 3:1 대비가 필요합니다:
- `--color-border`: `hsl(214, 24%, 88%)` on `hsl(216, 22%, 98%)` — 대비가 매우 낮아 경계선 구분이 어려울 수 있음.

**조치:**
1. `--color-text-secondary` 라이트 모드 값을 `hsl(220, 14%, 46%)`에서 최소 `hsl(220, 14%, 35%)` 이하로 어두워지세요 (4.5:1 확보).
2. `--color-text-muted` 라이트 모드 값을 `hsl(220, 10%, 58%)`에서 최소 `hsl(220, 10%, 45%)` 이하로 어두워지세요.
3. 다크 모드 `--color-text-muted`를 `hsl(200, 8%, 48%)`에서 `hsl(200, 8%, 58%)` 이상으로 밝게 조정하세요.
4. 모든 텍스트 색상에 대해 실제 대비율을 측정 도구(WebAIM Contrast Checker 등)로 검증하세요.

---

## 6. 터치 타겟 크기 검증 (44x44px 최소)

다음 인터랙티브 요소가 44x44px보다 작습니다. WCAG 2.2 AA (Target Size, 24x24) 및 권장 44x44 기준에 미달합니다.

| 선택자 | 현재 크기 | 위치 | 판정 |
|--------|-----------|------|------|
| `.gf-btn-star` | 36x36px | `style.css:533-534` | **FAIL** |
| `.gf-btn-add`, `.gf-btn-more` | 40x40px | `style.css:633-634`, `components-cards.css:539-540` | **FAIL** |
| `.theme-toggle` | 40x40px | `style.css:822-823` | **FAIL** |
| `.star-btn` | 40x40px | `style.css:1145-1146` | **FAIL** |
| `.pagination button` | min-width 36px, min-height 36px | `style.css:853-854` | **FAIL** |
| `.dialog-btn` | min-height 36px | `style.css:996` | **FAIL** |
| `.view-btn` | min-height 32px | `style.css:794` | **FAIL** |
| `.mi-modal-close` | 32x32px | `micro-interactions.css:622-623` | **FAIL** |
| `.card-checkbox input`, `.card-radio input` | 18x18px | `components-cards.css:625-626` | **FAIL** |
| `.tag-remove` | 16x16px | `components-cards.css:845-846` | **FAIL** |
| `.viewer-actions button` | min-width 44px, min-height 44px | `style.css:1114-1115` | PASS |
| `.toolbar button` | min-width 44px, min-height 44px | `style.css:355-356` | PASS |
| `.sidebar-toggle` | 44x44px | `style.css:165-168` | PASS |
| `.nav-item` | min-height 44px | `style.css:240` | PASS |
| `.search-box input` | min-height 44px | `style.css:280` | PASS |

**조치:** FAIL 판정된 모든 요소의 `width`/`height` 또는 `min-width`/`min-height`를 44px 이상으로 상향하세요. 아이콘 버튼은 패딩을 늘려 타겟 영역을 확대하세요.

---

## 7. 반응형 브레이크포인트 검증

### 7.1 사용 중인 브레이크포인트

| 브레이크포인트 | 유형 | 사용 파일 |
|---------------|------|----------|
| `max-width: 767px` | 모바일 | `style.css:917, 1291`, `micro-interactions.css:418` |
| `min-width: 768px` | 태블릿 | `style.css:1247`, `1895` |
| `min-width: 1024px` | 데스크톱 | `style.css:1906` |
| `min-width: 640px` | 컨테이너 패딩 | `style.css:1795` |

### 7.2 문제점

1. **767px / 768px 1px 갭:** `max-width: 767px`와 `min-width: 768px` 사이에 1px의 간격이 존재합니다 (767.5px 등 소수점 뷰포트). 두 브레이크포인트를 통일하세요 (예: 모두 768px 기준).
2. **design-tokens.css에 브레이크포인트 없음:** 디자인 토큰 파일은 순수 변수 정의만 포함하고 있어 미디어 쿼리 대응이 없습니다. 이는 토큰 파일로서 정상이나, 컴포넌트별 미디어 쿼리가 분산되어 유지보수가 어렵습니다.
3. **미디어 쿼리 분산:** 동일한 브레이크포인트가 style.css 여러 위치(라인 917, 1247, 1291, 1795, 1895, 1906)에 중복 정의되어 있어 일관된 관리가困难합니다.
4. **`prefers-reduced-motion`은 잘 구현됨:** 모든 애니메이션 파일에 동작 감소 미디어 쿼리가 존재합니다 (양호).

**조치:**
1. 브레이크포인트를 상수화하여 한 곳에서 관리하세요 (예: CSS 변수 `--breakpoint-mobile: 768px` 또는 Sass 변수).
2. `max-width: 767px`를 `max-width: 767.98px` 또는 `min-width: 768px`와 일치하도록 수정하세요.
3. 모바일 우선(mobile-first) 방식을 통일하세요.

---

## 8. 토큰 미사용 하드코딩 값 (Hardcoded Values)

다음 값들은 디자인 토큰(`--space-*`, `--text-*`, `--radius-*` 등)을 사용하지 않고 하드코딩되어 있습니다.

### style.css
| 라인 | 속성 | 하드코딩 값 | 대체 토큰 |
|------|------|------------|-----------|
| 28 | `padding` | `8px 16px` | `var(--space-1) var(--space-4)` |
| 142-143 | `width`/`height` | `420px` / `320px` | 토큰 없음 (신규 토큰 추가 필요) |
| 160 | `padding` | `24px` | `var(--space-6)` |
| 200 | `margin-bottom` | `32px` | `var(--space-8)` |
| 201 | `padding-bottom` | `20px` | `--space-5` (`20px`) |
| 231 | `margin-bottom` | `8px` | `var(--space-2)` |
| 248 | `margin-bottom` | `12px` | `var(--space-3)` |
| 262 | `font-size` | `0.75rem` | `var(--text-xs)` |
| 274 | `font-size` | `0.75rem` | `var(--text-xs)` |
| 275, 301 | `font-weight` | `600` | `var(--font-weight-semibold)` |
| 340-341 | `padding` | `12px 16px` | `var(--space-3) var(--space-4)` |
| 349 | `font-size` | `0.875rem` | `var(--text-sm)` |
| 431 | `transition` | `0.3s cubic-bezier(...)` | `var(--transition-base)` |
| 448 | `outline-offset` | `4px` | `var(--space-1)` |

### components-cards.css
| 라인 | 속성 | 하드코딩 값 | 대체 토큰 |
|------|------|------------|-----------|
| 219 | `padding` | `16px` | `var(--space-4)` |
| 266 | `padding` | `12px 16px` | `var(--space-3) var(--space-4)` |
| 282 | `padding` | `0 8px` | `var(--space-2)` |
| 353 | `padding` | `4px 10px` | `var(--space-1) var(--space-3)` |
| 362 | `padding` | `8px 16px` | `var(--space-3) var(--space-4)` |
| 371 | `padding` | `10px 20px` | `var(--space-4) var(--space-5)` |
| 575 | `padding` | `0 12px` | `var(--space-3)` |
| 586 | `padding` | `0 8px` / `0 14px` | 토큰 |
| 627 | `width`/`height` | `18px` | 아이콘 크기 토큰 부재 |
| 680 | `width`/`height` | `44px` / `24px` | 토큰 부재 |
| 743 | `width`/`height` | `120px` | 일러스트 크기 토큰 부재 |
| 794 | `font-size` | `3rem` | `--text-4xl`은 `2.25rem`이므로 신규 토큰 필요 |

### micro-interactions.css
| 라인 | 속성 | 하드코딩 값 | 문제 |
|------|------|------------|------|
| 140 | `animation` | `0.8s linear infinite` | `--mi-duration-*` 토큰 미사용 |
| 293 | `width`/`height` | `44px` / `24px` | 토큰 `--card-input-height-*` 존재하나 미사용 |
| 308-313 | `width`/`height` | `18px` | 토큰 부재 |
| 428-429 | `inset` | `24px` | `var(--space-6)` |
| 434 | `min-width`/`max-width` | `200px` / `360px` | 토큰 부재 |
| 489 | `height` | `3px` | 토큰 부재 |
| 622-623 | `width`/`height` | `32px` | `--card-icon-btn-sm` (28px) 또는 신규 토큰 필요 |

### animations.css
| 라인 | 속성 | 하드코딩 값 | 대체 토큰 |
|------|------|------------|-----------|
| 162 | `border-radius` | `8px` | `var(--radius-md)` |
| 199 | `transform` | `translateY(-8px) scale(1.02)` | 토큰 `--motion-distance` 사용 가능 |
| 204 | `transform` | `translateY(-4px)` | 토큰 사용 가능 |

**조치:** 하드코딩된 `px`/`rem`/`s` 값을 모두 해당하는 CSS 커스텀 프로퍼티로 대체하세요. 존재하지 않는 토큰은 `design-tokens.css`에 신규 추가하세요.

---

## 9. 우선순위별 수정 권장 사항

### P0 (치명적, 즉시 수정)
1. `micro-interactions.css`에서 JavaScript 코드 제거 (CSS 파서 오류)
2. `style.css:169`, `components-cards.css:169`에서 `outline-radius` 삭제 (유효하지 않은 속성)
3. `--color-text-secondary`, `--color-text-muted` 대비율 4.5:1 확보 (접근성 법적 리스크)
4. 터치 타겟 44x44px 미만 요소 수정 (`gf-btn-star`, `gf-btn-add/more`, `theme-toggle`, `pagination button`, `dialog-btn`, `view-btn`, `mi-modal-close`, 체크박스/라디오, 태그 제거 버튼)

### P1 (높음, 단기 수정)
5. `design-tokens.css`를 단일 토큰 소스로 통합 (중복 `:root` 토큰 제거)
6. `--color-surface-elev` / `--color-surface-elevated` 이름 통일
7. `micro-interactions.css:443`의 `var(--ease-smooth)` 로드 순서 의존성 해결
8. 브레이크포인트 767px/768px 갭 해소 및 통합 관리

### P2 (중간, 중기 수정)
9. 중복 클래스(`.glass`, `.toast`, `.card`, `.gf-root`) 통합
10. 하드코딩된 `px`/`rem`/`s` 값을 토큰으로 대체
11. 미사용 CSS 규칙 삭제 (HTML과 대조 후)

---

## 10. 요약

| 검사 항목 | 판정 | 주요 문제 |
|-----------|------|----------|
| CSS 구문 오류 | ❌ 실패 | `outline-radius` 무효, micro-interactions.css 내 JS 코드 |
| 중복/미사용 규칙 | ⚠️ 주의 | `.glass`, `.toast`, `.card`, `.gf-root` 중복; 토큰 다중 정의 |
| 커스텀 프로퍼티 정의 순서 | ⚠️ 주의 | `--ease-smooth` 로드 순서 의존, `--color-surface-elev` 이름 불일치 |
| 색상 대비 4.5:1 | ❌ 실패 | `text-secondary`, `text-muted` 라이트 모드 및 다크 모드 muted |
| 터치 타겟 44x44px | ❌ 실패 | 10개 이상의 인터랙티브 요소가 44px 미만 |
| 반응형 브레이크포인트 | ⚠️ 주의 | 767px/768px 갭, 분산된 미디어 쿼리 |
| 토큰 미사용 하드코딩 | ⚠️ 주의 | 다수의 `px`/`rem` 하드코딩 값 |

전반적으로 설계 토큰 체계는 잘 갖춰져 있으나, 구문 오류, 중복 정의, 접근성(대비·터치 타겟) 문제, 토큰 미사용 하드코딩이 다수 존재하여 통합된 정비가 필요합니다.
