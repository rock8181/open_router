# 시각 계층 시스템 (Visual Hierarchy System)

이 문서는 `web_server/public/index.html` 및 `style.css`의 시각적 계층 문제를 해결하기 위한 기준서입니다.

## 문제 진단

현재 CSS의 주요 문제:

- 모든 카드(`.gf-root`, `.recent-card`, `.nav-item`)가 동일한 테두리, 그림자, 여백을 가져 시각적 구분이 없음
- 명확한 초점( focal point )이 없으며 모든 요소가 동등한 시각적 가중치를 가짐
- 관련 요소 간의 근접성(grouping)이 일관되지 않음
- 여백이 전체적으로 균일해 중요한 콘텐츠가 부각되지 않음
- 호버(hover), 선택(selected), 비활성(disabled) 등 인터랙션 상태의 시각적 표시가 미약함

---

## 1. 시각 가중치 척도 (Visual Weight Scale)

5단계 가중치 척도를 정의합니다. 숫자가 높을수록 시선을 더 강하게 끌며, 계층 상의 '강조' 정도를 나타냅니다.

| 레벨 | 이름 | 목적 | 예시 요소 | CSS 특성 |
|------|------|------|-----------|----------|
| 1 | 은은함 (Subtle) | 배경, 테두리, 보조 정보 | 테두리선, 보조 라벨, 구분선 | `opacity: 0.4~0.6`, 얇은 테두리(1px), 회색 텍스트 |
| 2 | 보통 (Normal) | 일반 콘텐츠, 본문 텍스트 | 본문 설명, 메타 정보 | 기본 텍스트 색상, 일반 가중치 폰트 |
| 3 | 강조 (Emphasis) | 주요 콘텐츠, 섹션 제목 | 카드 제목, 섹션 헤딩 | 진한 텍스트 색상, `font-weight: 600` |
| 4 | 강강조 (Strong) | 주요 액션, 선택된 상태 | 기본 버튼, 활성 내비게이션 | 액센트 색상 배경, `font-weight: 700` |
| 5 | 지배적 (Dominant) | 페이지 최우선 초점 | 페이지 제목, 모달, 토스트 알림 | 가장 큰 글자 크기, 가장 진한 색상, 그림자/배경 강조 |

### CSS 토큰 예시 (추가 권장)

```css
:root {
  /* 시각 가중치별 불투명도 */
  --weight-1-opacity: 0.45; /* 은은함 */
  --weight-2-opacity: 0.65; /* 보통 */
  --weight-3-opacity: 0.85; /* 강조 */
  --weight-4-opacity: 1.0;  /* 강강조 */
  --weight-5-opacity: 1.0;  /* 지배적 */

  /* 가중치별 글씨 두께 */
  --weight-1-font-weight: 400;
  --weight-2-font-weight: 500;
  --weight-3-font-weight: 600;
  --weight-4-font-weight: 700;
  --weight-5-font-weight: 800;
}
```

**적용 규칙:** 한 화면에서 지배적(5) 요소는 하나만 두는 것을 권장합니다. 여러 요소가 5레벨이 되면 초점이 분산됩니다.

---

## 2. 색상 사용 규칙 (Color Usage Rules)

액센트 색상은 '행동 가능 인터랙션 요소'와 '선택 상태'에만 제한적으로 사용합니다. 중성 색상은 콘텐츠 본문과 배경에 사용합니다.

### 사용 가이드라인

| 색상 역할 | 사용 시점 | 사용 금지 시점 | 현재 CSS 예시 |
|-----------|-----------|----------------|---------------|
| `--color-accent` (190, 85%, 45%) | 기본 버튼, 활성 내비게이션, 선택된 토글, 링크 | 본문 텍스트, 구분선, 배경, disabled 상태 | `.glass-key`, `.nav-item.active`, `.dialog-btn-confirm` |
| `--color-text-primary` | 본문 제목, 주요 레이블 | 보조 설명, 플레이스홀더 | `.gf-name`, `.section-title` |
| `--color-text-secondary` | 부제목, 메타 정보 | 주요 제목, 액션 버튼 텍스트 | `.brand p`, `.breadcrumb` |
| `--color-text-muted` | placeholder, 보조 라벨, disabled 텍스트 | 필수 입력 안내, 오류 메시지 | `.sort-indicator`, `.nav h3` |
| `--color-border` | 카드 테두리, 입력 필드 테두리 | 액션 강조 테두리 | `.gf-root`, `.search-box input` |
| `--color-error` | 오류 토스트, 삭제 버튼, 검증 에러 | 일반 안내, 성공 메시지 | `.toast--error`, `#closeViewerBtn` |

### 예시: 버튼 색상 적용 규칙

```css
/* 높음: 주 액션 - 액센트 사용 (가중치 4) */
.btn--primary {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  border-color: hsl(var(--color-accent));
  font-weight: 600;
}

/* 중간: 보조 액션 - 테두리만 액센트, 배경은 중성 (가중치 3) */
.btn--secondary {
  background: hsl(var(--color-surface));
  color: hsl(var(--color-text-primary));
  border: 1px solid hsl(var(--color-border));
}

/* 낮음: 텍스트 링크 - 색상만 액센트 (가중치 3) */
.btn--text {
  background: transparent;
  color: hsl(var(--color-accent));
  border: none;
  text-decoration: underline;
}
```

---

## 3. 간격 규칙 (Spacing Rules)

근접성 원리에 따라 관련 요소는 가깝게, 관련 없는 요소는 멀리 배치합니다. 현재 CSS는 카드 간격(`gap: 16px`)이 전체 영역에서 동일하게 적용되어 시각적 그룹화가 어렵습니다.

### 간격 토큰 (권장)

```css
:root {
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
}
```

### 근접성 그룹화 규칙

| 관계 | 간격 | 적용 예시 |
|------|------|-----------|
| 같은 카드 내 요소 | `var(--space-xs)` ~ `var(--space-sm)` | 제목과 설명, 배지와 제목 |
| 관련 카드 그룹 내부 | `var(--space-md)` | 그리드 내 카드 간격 |
| 서로 다른 섹션 | `var(--space-lg)` ~ `var(--space-xl)` | `.recent-section`과 `.grid` 사이 |
| 페이지 주요 영역 | `var(--space-2xl)` | 사이드바와 메인 콘텐츠 사이 |

### 예시: 카드 내부 간격 개선

```css
/* Before: 모든 카드가 동일한 패딩과 gap */
.gf-card-body {
  gap: 8px; /* 모든 간격이 동일 */
  inset: 24px;
}

/* After: 관계에 따른 차등 간격 */
.gf-card-body {
  display: flex;
  flex-direction: column;
}

.type-badge {
  margin-bottom: var(--space-xs); /* 배지와 제목 사이: 가깝게 */
}

.gf-name {
  margin-bottom: var(--space-sm); /* 제목과 메타 사이: 중간 */
}

.gf-meta {
  margin-bottom: var(--space-md); /* 메타와 다음 블록 사이: 충분히 떨어뜨림 */
}
```

### 섹션 간 여백 예시

```css
/* Before: 섹션 간격이 일정함 */
.recent-section {
  margin: 24px 32px;
}

/* After: 주요 섹션 간격 차등화 */
.grid-section {
  margin-bottom: var(--space-2xl); /* 메인 그리드와 최근 문서 사이: 넓게 */
}

.recent-section {
  margin: 0 32px var(--space-xl); /* 최근 문서 섹션 하단: 중간 정도 */
}
```

---

## 4. 카드 상태 시스템 (Card State System)

카드는 다음 5가지 시각적 상태를 가져야 합니다. 현재 CSS는 hover 외에 선택(selected), 비활성(disabled) 상태 표시가 부족합니다.

### 상태별 시각적 차이

| 상태 | 테두리 | 배경 | 그림자 | 텍스트 색 | 변형 | 목적 |
|------|--------|------|--------|-----------|------|------|
| default | `--color-border` (1px) | `--color-surface` | 약함 | text-primary | none | 기본 상태 |
| hover | `--color-accent` (1px) | `--color-surface-elev` | 중간 | text-primary | translateY(-4px) | 인터랙션 가능 표시 |
| active (클릭) | `--color-accent-hover` | `--color-accent` / 0.1 | 강함 | text-primary | scale(0.98) | 클릭 피드백 |
| selected | `--color-accent` (2px) | `--color-accent` / 0.05 | 없음 | text-accent | 왼쪽 액센트 바 | 선택 상태 표시 |
| disabled | `--color-border` / 0.3 | `--color-bg` / 0.5 | 없음 | text-muted / 0.5 | opacity 0.6 | 비활성 표시 |

### CSS 예시

```css
/* 카드 기본 상태 (가중치 2~3) */
.card {
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface));
  color: hsl(var(--color-text-primary));
  border-radius: 12px;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s, transform 0.2s;
}

/* hover: 인터랙션 가능 표시 (가중치 3) */
.card:hover {
  border-color: hsl(var(--color-accent));
  background: hsl(var(--color-surface-elev));
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-text-primary) / 0.1);
}

/* active: 클릭 피드백 (가중치 4, momentary) */
.card:active {
  transform: scale(0.98);
  box-shadow: 0 4px 8px hsl(var(--color-text-primary) / 0.08);
}

/* selected: 선택된 상태 표시 (가중치 4, 지속) */
.card--selected {
  border: 2px solid hsl(var(--color-accent));
  background: hsl(var(--color-accent) / 0.05);
  position: relative;
}

.card--selected::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 4px;
  background: hsl(var(--color-accent));
  border-top-left-radius: 12px;
  border-bottom-left-radius: 12px;
}

/* disabled: 비활성 상태 (가중치 1) */
.card--disabled,
.card:disabled {
  opacity: 0.5;
  pointer-events: none;
  border-color: hsl(var(--color-border) / 0.3);
  background: hsl(var(--color-bg) / 0.5);
  color: hsl(var(--color-text-muted) / 0.6);
  transform: none !important;
  box-shadow: none !important;
  cursor: not-allowed;
}
```

### 기존 `.gf-root`에 적용 예시

```css
.gf-root {
  /* 기본 상태 */
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface));
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s, transform 0.2s;
}

.gf-root:hover {
  border-color: hsl(var(--color-accent));
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-text-primary) / 0.15);
}

.gf-root:active {
  transform: scale(0.98);
}

.gf-root--selected {
  border: 2px solid hsl(var(--color-accent));
  background: hsl(var(--color-accent) / 0.05);
}

.gf-root--selected .gf-name {
  color: hsl(var(--color-accent-hover));
  font-weight: 700;
}

.gf-root--disabled {
  opacity: 0.5;
  pointer-events: none;
  border-color: hsl(var(--color-border) / 0.3);
  background: hsl(var(--color-bg) / 0.4);
  cursor: not-allowed;
}
```

---

## 5. 컴포넌트 스타일링 가이드라인

### 버튼 (Buttons)

| 변형 | 사용 시점 | 시각적 특성 |
|------|-----------|-------------|
| Primary | 주요 액션 (저장, 확인, 추가) | 액센트 배경, 흰 텍스트, 가중치 4 |
| Secondary | 보조 액션 (취소, 새로고침) | 중성 배경, 테두리 1px, 가중치 3 |
| Ghost | 텍스트 링크 형태 액션 | 배경 없음, 액센트 텍스트, underline |
| Destructive | 삭제, 영구 제거 | 오류 색상, 가중치 4 |
| Disabled | 비활성 액션 | opacity 0.5, pointer-events none |

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn--primary {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  border: 1px solid hsl(var(--color-accent));
}

.btn--primary:hover {
  background: hsl(var(--color-accent-hover));
}

.btn--secondary {
  background: hsl(var(--color-surface));
  color: hsl(var(--color-text-primary));
  border: 1px solid hsl(var(--color-border));
}

.btn--ghost {
  background: transparent;
  color: hsl(var(--color-accent));
  border: none;
  text-decoration: underline;
  padding: 0;
}

.btn--disabled {
  opacity: 0.5;
  pointer-events: none;
  cursor: not-allowed;
}
```

### 입력 필드 (Inputs)

```css
.input {
  width: 100%;
  min-height: 44px;
  padding: 12px 16px;
  background: hsl(var(--color-bg));
  border: 1px solid hsl(var(--color-border));
  border-radius: 8px;
  color: hsl(var(--color-text-primary));
  font-size: 0.9rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input:focus {
  border-color: hsl(var(--color-accent));
  box-shadow: 0 0 0 3px hsl(var(--color-accent) / 0.15);
  outline: none;
}

.input--error {
  border-color: hsl(var(--color-error));
}

.input--error:focus {
  box-shadow: 0 0 0 3px hsl(var(--color-error) / 0.15);
}

.input--disabled {
  background: hsl(var(--color-bg) / 0.3);
  color: hsl(var(--color-text-muted) / 0.5);
  border-color: hsl(var(--color-border) / 0.3);
  cursor: not-allowed;
}
```

### 배지 (Badges)

배지는 카테고리나 상태를 나타내는 작은 라벨입니다. 액센트 색상은 '선택/활성' 상태에만 사용합니다.

```css
.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.65rem;
  font-weight: 600;
}

.badge--neutral {
  background: hsl(var(--color-surface-elev));
  color: hsl(var(--color-text-secondary));
  border: 1px solid hsl(var(--color-border));
}

.badge--accent {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
}

.badge--success {
  background: hsl(var(--color-success) / 0.1);
  color: hsl(var(--color-success));
  border: 1px solid hsl(var(--color-success) / 0.3);
}

.badge--error {
  background: hsl(var(--color-error) / 0.1);
  color: hsl(var(--color-error));
  border: 1px solid hsl(var(--color-error) / 0.3);
}
```

### 태그 (Tags)

태그는 필터링이나 라벨링에 사용됩니다. 선택된 상태와 아닌 상태를 명확히 구분합니다.

```css
.tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface-elev));
  color: hsl(var(--color-text-secondary));
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
}

.tag:hover {
  border-color: hsl(var(--color-accent));
  color: hsl(var(--color-text-primary));
}

.tag--selected {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
  border-color: hsl(var(--color-accent));
  font-weight: 600;
}

.tag--disabled {
  opacity: 0.5;
  pointer-events: none;
  cursor: not-allowed;
}
```

### 아바타 (Avatars)

사용자나 문서 소유자를 나타낼 때 사용합니다. 기본 크기 토큰을 둡니다.

```css
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  background: hsl(var(--color-surface-elev));
  color: hsl(var(--color-text-secondary));
  font-weight: 600;
  font-size: 0.75rem;
  border: 2px solid hsl(var(--color-border));
}

.avatar--sm { width: 24px; height: 24px; font-size: 0.625rem; }
.avatar--md { width: 32px; height: 32px; font-size: 0.75rem; }
.avatar--lg { width: 40px; height: 40px; font-size: 0.875rem; }

.avatar--online::after {
  content: '';
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 8px;
  height: 8px;
  background: hsl(var(--color-success));
  border: 2px solid hsl(var(--color-surface));
  border-radius: 50%;
}

.avatar--disabled {
  opacity: 0.5;
  filter: grayscale(100%);
}
```

---

## 6. Before/After CSS 예시

### 예시 1: 카드 시각적 차별화

**Before:** 모든 카드가 동일한 스타일로 보여 클릭 가능한지, 선택된 것인지 구분 불가.

```css
/* Before */
.gf-root {
  background: hsl(var(--color-surface));
  border: 1px solid hsl(var(--color-border));
  border-radius: 12px;
  transition: transform 0.3s, box-shadow 0.3s;
}

.gf-root:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-text-primary) / 0.15);
  border-color: hsl(var(--color-accent));
}
```

**After:** 기본/호버/선택/비활성 상태를 구분하고, 선택된 카드에 왼쪽 액센트 바를 추가해 시각적 무게를 부여함.

```css
/* After */
.gf-root {
  border: 1px solid hsl(var(--color-border));
  background: hsl(var(--color-surface));
  border-radius: 12px;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s, transform 0.2s;
}

.gf-root:hover {
  border-color: hsl(var(--color-accent));
  background: hsl(var(--color-surface-elev));
  transform: translateY(-4px);
  box-shadow: 0 12px 24px hsl(var(--color-text-primary) / 0.15);
}

.gf-root:active {
  transform: scale(0.98);
}

.gf-root--selected {
  border: 2px solid hsl(var(--color-accent));
  background: hsl(var(--color-accent) / 0.05);
  position: relative;
}

.gf-root--selected::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 4px;
  background: hsl(var(--color-accent));
  border-top-left-radius: 12px;
  border-bottom-left-radius: 12px;
}

.gf-root--disabled {
  opacity: 0.5;
  pointer-events: none;
  border-color: hsl(var(--color-border) / 0.3);
  background: hsl(var(--color-bg) / 0.4);
  cursor: not-allowed;
}
```

### 예시 2: 내비게이션 아이템 그룹화

**Before:** 모든 내비게이션 아이템이 동일한 시각적 가중치를 가짐.

```css
/* Before */
.nav-item {
  width: 100%;
  padding: 12px 16px;
  margin-bottom: 8px;
  background: hsl(var(--color-surface-elev));
  border: 1px solid hsl(var(--color-border));
  border-radius: 8px;
  color: hsl(var(--color-text-primary));
  transition: background 0.2s, border-color 0.2s;
}

.nav-item.active {
  background: hsl(var(--color-accent));
  color: hsl(var(--color-bg));
}
```

**After:** 활성 상태에 왼쪽 액센트 바 추가, 비활성 상태에 opacity 적용, 섹션 제목과의 근접성 강화.

```css
/* After */
.nav-group {
  margin-bottom: var(--space-lg);
}

.nav-group h3 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  color: hsl(var(--color-text-muted));
  margin-bottom: var(--space-sm);
  text-transform: uppercase;
}

.nav-item {
  width: 100%;
  padding: 10px 14px;
  margin-bottom: var(--space-xs);
  background: hsl(var(--color-surface-elev));
  border: 1px solid hsl(var(--color-border));
  border-left: 3px solid transparent;
  border-radius: 8px;
  color: hsl(var(--color-text-secondary));
  font-size: 0.9rem;
  text-align: left;
  transition: all 0.2s;
  position: relative;
}

.nav-item:hover {
  background: hsl(var(--color-surface-elev) / 0.9);
  border-color: hsl(var(--color-accent));
  color: hsl(var(--color-text-primary));
}

.nav-item.active {
  background: hsl(var(--color-accent) / 0.1);
  border-color: hsl(var(--color-accent));
  border-left-color: hsl(var(--color-accent));
  color: hsl(var(--color-accent-hover));
  font-weight: 600;
}

.nav-item--disabled {
  opacity: 0.4;
  pointer-events: none;
  cursor: not-allowed;
}
```

### 예시 3: 섹션 헤더와 카드 간 간격 (근접성)

**Before:** 모든 여백이 `24px`로 동일해 섹션 간 구분이 모호함.

```css
/* Before */
.recent-section {
  margin: 24px 32px;
}

.grid {
  padding: 24px 32px;
  gap: 16px;
}
```

**After:** 섹션 간격과 카드 내부 간격을 차등화해 시각적 그룹을 명확히 함.

```css
/* After */
.grid-section {
  margin-bottom: var(--space-2xl); /* 48px: 주요 섹션 간 간격 */
}

.grid {
  padding: var(--space-xl) var(--space-2xl);
  gap: var(--space-md); /* 16px: 카드 간 간격 */
}

.recent-section {
  margin: 0 var(--space-2xl) var(--space-xl);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-md);
}

.section-title {
  font-size: 1rem;
  color: hsl(var(--color-text-primary));
  font-weight: 600;
}

.section-link {
  font-size: 0.875rem;
  color: hsl(var(--color-accent));
  text-decoration: underline;
  font-weight: 500;
}
```

### 예시 4: 검색 박스 인터랙션 상태

**Before:** 입력 필드 포커스 시 테두리 색상만 변경돼 인터랙션 피드백이 약함.

```css
/* Before */
.search-box input:focus {
  outline: none;
  border-color: hsl(var(--color-accent));
}
```

**After:** 포커스 반효과(ring) 추가, disabled 상태 표시, 라벨과의 근접성 강화.

```css
/* After */
.search-box label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: hsl(var(--color-text-secondary));
  margin-bottom: var(--space-xs); /* 라벨과 입력 필드 사이: 가깝게 */
}

.search-box input {
  width: 100%;
  padding: 12px 16px;
  background: hsl(var(--color-bg));
  border: 1px solid hsl(var(--color-border));
  border-radius: 8px;
  color: hsl(var(--color-text-primary));
  font-size: 0.9rem;
  min-height: 44px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.search-box input:focus {
  border-color: hsl(var(--color-accent));
  box-shadow: 0 0 0 3px hsl(var(--color-accent) / 0.15);
  outline: none;
}

.search-box input--disabled {
  background: hsl(var(--color-bg) / 0.3);
  color: hsl(var(--color-text-muted) / 0.5);
  border-color: hsl(var(--color-border) / 0.3);
  cursor: not-allowed;
}

.search-box button {
  width: 100%;
  margin-top: var(--space-sm);
  padding: 12px 16px;
  background: hsl(var(--color-accent));
  border: none;
  border-radius: 8px;
  color: hsl(var(--color-bg));
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  transition: background 0.2s;
}

.search-box button:hover {
  background: hsl(var(--color-accent-hover));
}

.search-box button:disabled {
  background: hsl(var(--color-border) / 0.3);
  color: hsl(var(--color-text-muted) / 0.5);
  cursor: not-allowed;
}
```

---

## 적용 체크리스트

- [ ] 한 화면에 지배적(5) 시각 가중치 요소가 하나만 있는가?
- [ ] 카드에 default/hover/active/selected/disabled 5개 상태가 모두 정의되었는가?
- [ ] 관련 요소 간격이 `--space-xs`~`--space-sm`으로 가깝게 배치되었는가?
- [ ] 서로 다른 섹션 간격이 `--space-lg` 이상으로 떨어졌는가?
- [ ] 액센트 색상은 인터랙션 요소와 선택 상태에만 제한적으로 사용되는가?
- [ ] disabled 상태에는 `opacity`, `pointer-events: none`, `cursor: not-allowed`가 적용되었는가?
- [ ] `:focus-visible` 링이 모든 인터랙티브 요소에 존재하는가?

이 문서는 `web_server/public/style.css`와 함께 유지보수되며, 새 컴포넌트 추가 시 반드시 이 기준을 참고하여 적용하십시오.