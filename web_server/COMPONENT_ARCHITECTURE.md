# OpenRouter 학습 문서 뷰어 — 컴포넌트 아키텍처

## 개요

본 문서는 `web_server/public/` 디렉터리에 구현된 OpenRouter 학습 문서 뷰어의 컴포넌트 아키텍처를 정의합니다.

- **디자인 토큰**: `design-tokens.css` (HSL CSS 커스텀 프로퍼티, 라이트/다크 모드)
- **전역 스타일**: `style.css` (유틸리티, 레이아웃, 타이포그래피)
- **애니메이션**: `animations.css` + `animation.js` (키프레임, 모션 잠금, reduced-motion)
- **애플리케이션 로직**: `app.js` / `app.v2.js` (상태, 데이터 페칭, 뷰어 제어)
- **컴포넌트 템플릿**: `components/*.html` (HTML 템플릿 + 스타일 + Vanilla JS 모듈)
- **언어**: 모든 사용자 대면 텍스트는 한국어 (ko-KR)

---

## 1. 컴포넌트 분류 (Atomic Design)

아토믹 디자인 방법론에 따라 컴포넌트를 5개 계층으로 분류합니다.

| 계층 | 설명 | 예시 (본 프로젝트) |
|------|------|-------------------|
| **Atoms** | 독립적으로 분해 불가능한 최소 단위 | 버튼, 배지, 태그, 별(즐겨찾기), 토스트 알림, 단축키 힌트 |
| **Molecules** | 여러 원자가 결합된 기능 단위 | 검색 입력 + 결과 목록, 즐겨찾기 토글 버튼, 알림 닫기 버튼 |
| **Organisms** | 여러 분자가 결합된 섹션 단위 | 폴더 네비게이션, 툴바, 문서 카드, 문서 뷰어 모달, 확인 다이얼로그 |
| **Templates** | 유기체 배열로 페이지 구조를 정의 | 메인 레이아웃 (사이드바 + 메인), 뷰어 오버레이 |
| **Pages** | 템플릿에 실제 데이터 바인딩 | 문서 목록 페이지, 검색 결과 페이지, 문서 뷰어 페이지 |

### 계층 의존 방향

```
Pages → Templates → Organisms → Molecules → Atoms → Design Tokens
```

하위 계층은 상위 계층을 참조하지 않습니다. 토큰 변경은 모든 계층에 전파되며, 상위 계층은 하위 계층의 공개 API만 사용합니다.

---

## 2. 컴포넌트 인벤토리

### Atoms (원자)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| Button | 인라인 / `style.css` | 기본 동작 버튼 (기본, 기본색, 액센트, 위험) | `--color-*`, `--radius-*`, `--space-*` |
| Badge | `components/card.html` (.gfc-badge) | 파일/폴더 유형 라벨 | `--color-border`, `--color-text-secondary` |
| Tag Chip | `components/tags.html` (.tc-chip) | 태그 선택/제거 표시 | `--color-accent`, `--radius-full` |
| Favorite Star | `components/favorite.html` (.fb-btn) | 즐겨찾기 토글 버튼 | `--color-warning`, `--radius-md` |
| Toast | `components/toast.html` (.toast) | 비차단 알림 (성공/경고/오류/정보) | z-index 토큰, `--shadow-*` |
| Skip Link | `index.html` | 본문 건너뛰기 (키보드 내비게이션 진입점) | `--color-accent` |
| Kbd Hint | `index.html` (.keyboard-hints kbd) | 키보드 단축키 표시 | `--color-bg`, `--color-border` |

### Molecules (분자)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| SearchBox | `components/search.html` | 입력 + 인라인 결과 목록 + ARIA listbox | Search JS, `--radius-md`, `--space-*` |
| FolderNav | `index.html` + `app.js` (sidebar) | 폴더 루트 선택, 검색, 상태 표시 | Card (최근 문서), Tags, Toast |
| Toolbar | `index.html` + `app.js` (initInjectedUI) | 보기 모드, 정렬, 내보내기, 테마, 즐겨찾기 필터 | ViewMode, Sort, Export, Theme |
| Pagination | `app.js` (renderPagination) | 이전/다음 페이지, 페이지 정보 | `--color-border`, `--radius-sm` |

### Organisms (유기체)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| DocumentCard | `components/card.html` + `app.js` (createCard) | 문서/폴더 카드 (그리드/목록 뷰, 호버 미리보기, 드래그) | Card JS, Viewer, Dialog, Favorite, Tags |
| DocumentViewer | `components/viewer.html` + `index.html` (viewerOverlay) | 문서 내용 모달 뷰어 (복사, 즐겨찾기, 닫기, 포커스 트랩) | Viewer JS, Toast, Dialog |
| ConfirmDialog | `components/dialog.html` + `index.html` (dialogOverlay) | 확인/취소 모달 (Promise 기반) | Dialog JS, `--radius-lg`, z-index |
| KeyboardShortcuts | `components/keyboard-shortcuts.html` | 단축키 도움말 모달 (`?` 키 전역 등록) | KbdShortcuts JS, `<kbd>` 스타일 |
| RecentDocs | `components/recent-docs.html` | 최근 문서 목록 (사이드바) | RecentDocs JS, `--radius-md` |

### Templates (템플릿)

| 템플릿 | 경로 | 설명 |
|--------|------|------|
| Main Layout | `index.html` | 사이드바 (폴더 네비 + 검색 + 상태) + 메인 (툴바 + 브레드크럼 + 그리드 + 페이지네이션) |
| Viewer Template | `index.html` (`viewerOverlay`) | 전체 화면 문서 뷰어 오버레이 (좌측 콘텐츠, 우측 헤더/액션) |
| Dialog Template | `index.html` (`dialogOverlay`) | 확인 다이얼로그 오버레이 |

### Pages (페이지)

| 페이지 | 경로 | 설명 |
|--------|------|------|
| 문서 목록 페이지 | `index.html` (기본 뷰) | 폴더/문서 그리드, 검색, 정렬, 페이지네이션, 최근 문서 |
| 검색 결과 페이지 | `index.html` (search mode) | 검색어 기반 필터링된 문서 목록 |
| 문서 뷰어 페이지 | `index.html` (viewer overlay) | 개별 문서 내용 표시 모달 |

---

## 3. 컴포넌트 API

각 컴포넌트의 props (입력), events (출력), slots (자식 콘텐츠)를 정의합니다. 모든 컴포넌트는 Vanilla JS 전역 객체로 노출됩니다 (`window.Card`, `window.Viewer` 등).

### 3.1 DocumentCard (`components/card.html`, `app.js` createCard)

**Props (데이터 객체 `item`)**

| 키 | 타입 | 필수 | 설명 |
|----|------|------|------|
| `name` | string | Y | 문서/폴더 표시 이름 |
| `path` | string | Y | 문서/폴더 경로 |
| `type` | `'file'\|'directory'` | Y | 항목 유형 |
| `size` | number | N | 파일 크기 (바이트) |
| `modifiedAt` | string | N | 수정 일시 (ISO) |
| `root` | string | N | 검색 결과 루트 |
| `snippet` | string | N | 검색 결과 스니펫 |
| `index` | number | N | 입장 애니메이션 지연 순서 |

**Handlers (콜백 객체)**

| 핸들러 | 시그니처 | 호출 시점 |
|--------|----------|----------|
| `onOpenFile` | `(item) => void` | 파일 카드 Enter/Space/클릭 |
| `onOpenDir` | `(item) => void` | 폴더 카드 Enter/Space/클릭 |
| `onAdd` | `(item) => void` | 카드 내 `+` 버튼 클릭 |
| `onMore` | `(item, isDir) => void` | 카드 내 `···` 버튼 클릭 |

**Events (DOM)**

- `click` `.gfc-root` — 카드 활성화 (폴더 열기 / 파일 뷰어)
- `keydown` Enter/Space — 키보드 활성화
- `click` `.gfc-btn--add` / `.gfc-btn--more` — 이벤트 전파 차단 후 해당 핸들러 호출

**Slots** — 없음 (템플릿 기반 내부 렌더링)

**Ref (앱 내 구현)**

`app.js`의 `createCard(item, index)`는 `.gf-root` 클래스를 사용하며, 별도의 전역 `Card` 객체는 `components/card.html`에 정의됩니다. 두 구현은 클래스명과 데이터 속성이 다릅니다. 신규 개발은 `components/card.html`의 `window.Card` API를 기준으로 하되, 기존 `app.js`와 호환성을 유지합니다.

---

### 3.2 DocumentViewer (`components/viewer.html`, `index.html` viewerOverlay)

**Props (`Viewer.open(opts)`)**

| 키 | 타입 | 필수 | 설명 |
|----|------|------|------|
| `title` | string | N | 뷰어 헤더 제목 |
| `content` | string | N | 문서 본문 (텍스트) |
| `onOpen` | `() => void` | N | 오픈 후 콜백 |
| `onClose` | `() => void` | N | 닫기 후 콜백 (객체 속성으로 설정) |
| `onCopyError` | `() => void` | N | 클립보드 복사 실패 콜백 |

**Events**

- `click` 닫기 버튼 / 오버레이 배경 — 뷰어 닫기
- `keydown` Escape — 뷰어 닫기 + 포커스 복원
- `click` 복사 — 클립보드에 내용 복사, "복사됨" 피드백 (1.5초)

**Focus Management**

- 오픈 시 마지막 포커스 요소 저장, 닫기 시 복원
- 모달 내부 포커스 트랩 (Tab 순환)
- 초기 포커스: 닫기 버튼

**Slots** — 없음 (템플릿 기반)

---

### 3.3 SearchBox (`components/search.html`)

**Props (`Search.init(container, options)`)**

| 키 | 타입 | 기본 | 설명 |
|----|------|------|------|
| `container` | `Element\|string` | Y | 검색 컴포넌트 루트 요소 또는 CSS 선택자 |
| `options.onSearch` | `(q: string) => void` | null | 검색어 입력/검색 버튼 클릭 시 호출 |
| `options.onSelect` | `(item: object) => void` | null | 결과 선택 시 호출 |
| `options.debounceMs` | number | 300 | 입력 디바운스 시간 (ms) |

**Events**

- `input` — 디바운스 후 `onSearch(q)` 호출, 결과 목록 표시/숨김
- `keydown` ArrowDown/Up — 결과 목록 이동 (`aria-activedescendant` 갱신)
- `keydown` Enter — 활성 결과 선택 또는 검색 실행
- `keydown` Escape — 결과 목록 닫기, 입력 블러
- `click` 결과 옵션 — `onSelect(item)` 호출

**Accessibility**

- `role="search"`, `aria-label="문서 검색"`
- 입력: `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls="sc-results"`
- 결과: `role="listbox"`, 옵션: `role="option"`, `aria-selected`, `aria-current`

**Slots** — 없음 (템플릿 기반)

---

### 3.4 FolderNav (`index.html` sidebar + `app.js`)

**Props (데이터 속성)**

| 속성 | 타입 | 설명 |
|------|------|------|
| `data-root` | string | 폴더 루트 식별자 (예: `open_router`, `study`) |
| `aria-label` | string | 네비게이션 레이블 (예: "폴더") |

**Events**

- `click` `.nav-item` — 해당 루트 문서 로드 (`loadDocuments(root, dir)`)
- 모바일: 항목 클릭 시 사이드바 드로어 닫기, `aria-expanded` 토글

**Dependencies**

- `app.js` `sidebarItems` 이벤트 리스너, `loadDocuments`
- CSS: `.nav-item`, `.sidebar-toggle`, `.glass-panel`

**Slots** — 없음 (정적 HTML, `app.js`에서 동적 클래스 토글)

---

### 3.5 Toolbar (`index.html` + `app.js` initInjectedUI)

**Props (JS 주입)**

`app.js`의 `initInjectedUI()`가 DOM에 동적 추가:

| 요소 | 설명 |
|------|------|
| 보기 모드 토글 | 그리드 ↔ 목록 전환 (`toggleViewMode`) |
| 정렬 셀렉트 | 이름/날짜/크기 × 오름/내림차순 |
| 내보내기 버튼 | CSV / JSON 다운로드 (`exportData`) |
| 즐겨찾기 필터 | 즐겨찾기 항목만 표시 토글 (`favFilter`) |
| 테마 토글 | 라이트/다크 모드 (`setDarkMode`) |
| 문서 수 표시 | `docCount` (`0개 문서` 등) |

**Events**

- `click` 보기 모드 — `viewMode` 토글 + `renderGrid()`
- `change` 정렬 셀렉트 — `sortBy`/`sortDir` 갱신 + `renderGrid()`
- `click` 내보내기 — CSV/JSON 파일 다운로드
- `click` 즐겨찾기 필터 — `favFilter` 토글 + 필터 버튼 스타일 갱신
- `click` 테마 — `data-tone` 속성 토글 + localStorage 저장

**Accessibility**

- `role="toolbar"`, `aria-label="메인 툴바"`
- 보기 모드 버튼: `aria-pressed`, `title`
- 정렬 셀렉트: `aria-label="정렬 기준"`, visually-hidden 라벨
- 테마 토글: `aria-label="테마 전환"`, visually-hidden 상태 텍스트

**Slots** — 없음

---

### 3.6 Pagination (`app.js` renderPagination)

**Props (함수 매개변수)**

| 키 | 타입 | 설명 |
|----|------|------|
| `total` | number | 전체 항목 수 |
| `count` | number | 현재 페이지 표시 항목 수 |
| `page` | number (모듈 스코프) | 현재 페이지 (1-based) |
| `PAGE_SIZE` | constant | 12 (고정) |

**Events**

- `click` 이전 — `page--` + `renderGrid()` (페이지 1이면 비활성)
- `click` 다음 — `page++` + `renderGrid()` (마지막 페이지면 비활성)

**Accessibility**

- `aria-label="페이지네이션"` (nav 요소)
- 버튼: `disabled` 속성, 텍스트 라벨 ("이전"/"다음")
- 현재 페이지 정보: 스크린 리더 접근 가능한 텍스트 ("페이지 X / Y (Z개)")

**Slots** — 없음 (JS로 DOM 생성)

---

### 3.7 기타 컴포넌트 API 요약

| 컴포넌트 | 메서드 | props/options | events |
|----------|--------|-------------|--------|
| `Tags` | `init(container, options)`, `render(items)`, `toggle(idx)`, `remove(idx)`, `update(items)`, `destroy()` | `items`, `onChange`, `onRemove` | 칩 클릭 (선택 토글), 제거 버튼 클릭 |
| `Toast` | `init()`, `show(opts)`, `success/error/warning/info(message, duration)`, `dismiss(id)`, `dismissAll()`, `destroy()` | `message`, `type`, `duration`, `persistent` | 닫기 버튼 클릭, 자동Dismiss 타이머 |
| `Dialog` | `init()`, `confirm(opts)` → `Promise<boolean>`, `alert(opts)`, `close()`, `destroy()` | `title`, `message`, `cancelLabel`, `confirmLabel` | 확인 (resolve true), 취소/ESC/오버레이 클릭 (resolve false) |
| `Favorite` | `init(btn, options)`, `toggle(force)`, `setPressed(pressed)`, `sync()`, `destroy()` | `onChange(pressed)` | 클릭/Enter/Space 토글 |
| `RecentDocs` | `init(container, options)`, `render(items)`, `update(items)`, `select(idx)`, `destroy()` | `items`, `onSelect(item)` | 항목 클릭/Enter |
| `Breadcrumb` | `init(container, options)`, `render(items)`, `update(items)`, `destroy()` | `items` (label, path, current), `onNavigate(item)` | 링크 클릭 (이동 이벤트) |
| `KbdShortcuts` | `init(options)`, `open(options)`, `close()`, `setShortcuts(shortcuts)`, `destroy()` | `shortcuts` 배열 | `?` 키 전역 오픈, Escape/닫기 버튼 닫기 |

---

## 4. 구성 가이드라인 (Composition Guidelines)

### 4.1 계층별 조합 규칙

1. **Atoms만으로 Molecules 구성**: 버튼 + 입력 + 결과 목록 = SearchBox
2. **Molecules + Atoms로 Organisms 구성**: SearchBox + 버튼 + 상태 표시 = FolderNav (사이드바)
3. **Organisms + Templates로 Pages 구성**: DocumentCard × N + Pagination + Toolbar = 문서 목록 페이지
4. **Pages는 데이터를 바인딩만 담당**: 로직은 Organism 이하의 컴포넌트 API를 통해 위임

### 4.2 props 전달 방향 (단방향)

```
부모 → 자식: 데이터 (props, 속성)
자식 → 부모: 이벤트 (콜백, CustomEvent)
```

예: Toolbar가 `viewMode` 변경을 DocumentGrid(DocumentCard 모음)에 알림 → DocumentCard가 개별 카드 렌더링

### 4.3 전역 상태 관리

앱 전역 상태는 `app.js` 모듈 스코프에 보유:
- `currentRoot`, `currentDir`, `items`, `page`, `viewMode`, `sortBy`, `sortDir`, `tagFilter`, `favFilter`, `darkMode`
- `favorites`, `tags`, `recent` (localStorage 연동)

컴포넌트는 전역 상태를 직접 수정하지 않고, 콜백을 통해 앱 레이어에 의도를 전달합니다.

### 4.4 인스턴스 수명 주기

| 단계 | 설명 |
|------|------|
| `init()` | DOM 바인딩, 이벤트 리스너 등록, `initialized` 플래그 |
| `render()` / `open()` | 데이터 바인딩, 화면 표시 |
| `update()` / `close()` | 데이터 갱신 또는 화면 숨김 + 포커스 복원 |
| `destroy()` | 이벤트 리스너 제거, 참조 해제, 메모리 누수 방지 |

중복 초기화 방지: `initialized` 플래그 확인 후 조기 반환.

### 4.5 에러 처리 패턴

- 비동기 데이터 페칭 실패 → `showGridError(message, onRetry)` 또는 `toast(msg, 'error')`
- 사용자 작업 취소 → 확인 다이얼로그 (`Dialog.confirm`)로 명시적 확인
- 클립보드 실패 → `onCopyError` 콜백 또는 toast 오류

---

## 5. 테마 통합 (Theme Integration)

### 5.1 디자인 토큰 계층

```
디자인 토큰 (design-tokens.css)
  ├── 색상 (--color-*) — 의미 체계 (primary, secondary, accent, 상태, 표면, 텍스트, 테두리)
  ├── 타이포그래피 (--font-*, --text-*)
  ├── 간격 (--space-*) — 4px 베이스 유닛
  ├── 반경 (--radius-*)
  ├── 그림자 (--shadow-*) — 0~4 단계
  ├── 글래스모피즘 (--glass-*)
  ├── 모션 (--transition-*, --ease-*)
  └── 컴포넌트 토큰 (--btn-*, --card-*, --input-*, --badge-*, --tag-*)
```

### 5.2 컴포넌트 토큰 사용 규칙

1. **원시 hex 값 금지**: 모든 색상은 `hsl(var(--color-*))` 또는 `hsl(var(--color-*) / alpha)` 참조
2. **반경/간격 토큰 사용**: `--radius-md`, `--space-4` 등 하드코딩 px 금지
3. **컴포넌트 토큰 우선**: 버튼은 `--btn-height-md`, 카드는 `--card-padding-md` 등
4. **다크 모드 대응**: `[data-tone="dark"]` 및 `prefers-color-scheme: dark` 미디어 쿼리에서 토큰 재정의

### 5.3 테마 전환

```javascript
// setDarkMode (app.js)
function setDarkMode(on) {
  darkMode = on;
  document.documentElement.dataset.tone = darkMode ? 'dark' : '';
  saveJson(LS_DARK, darkMode);
}
```

- `data-tone="dark"`: 명시적 다크 모드 (localStorage persistence)
- `prefers-color-scheme: dark`: 시스템 설정 폴백 (design-tokens.css 미디어 쿼리)
- 토글 버튼: `index.html` `#themeToggle`, 아이콘 🌙/☀️ + visually-hidden 라벨

### 5.4 글래스모피즘 적용

| 클래스 | 효과 | 사용처 |
|--------|------|--------|
| `.glass` | 배경 + 테두리 + 그림자 | 레이아웃 패널 (사이드바, 헤더, 카드) |
| `.glass--light` | blur(8px) saturate(110%) | 가벼운 오버레이 |
| `.glass--medium` | blur(16px) saturate(120%) | 일반 패널 |
| `.glass--heavy` | blur(24px) saturate(130%) | 모달, 오버레이 |

---

## 6. 반응형 행동 (Responsive Behavior)

### 6.1 브레이크포인트

| 브레이크포인트 | 미디어 쿼리 | 적용 범위 |
|---------------|------------|----------|
| 모바일 | `(max-width: 767px)` | 단일 열, 사이드바 드로어, 툴바 세로 정렬 |
| 태블릿 이상 | `(min-width: 768px)` | 사이드바 고정, 2열 이상 그리드, 뷰어 좌우 분할 |
| 데스크톱 | `(min-width: 1024px)` | 최대 섹션 패딩, 넓은 그리드 |

### 6.2 컴포넌트별 적응

| 컴포넌트 | 모바일 (≤767px) | 태블릿/데스크톱 (≥768px) |
|----------|----------------|------------------------|
| Layout | `flex-direction: column`, 사이드바 상단 드로어 | `flex-direction: row`, 사이드바 320px 고정 |
| Sidebar | 가로 스크롤, `border-bottom`, 패딩 16px | 세로 스택, `border-right`, 패딩 24px |
| Nav | `flex` 행, `white-space: nowrap` | `flex` 열, 항목별 전체 너비 |
| SearchBox | `flex: 1`, `min-width: 200px` | 전체 너비, `margin-bottom: 24px` |
| Grid (DocumentCard) | `grid-template-columns: 1fr`, padding 16px | `repeat(auto-fill, minmax(280px, 1fr))`, padding 24px 32px |
| List View | `aspect-ratio: auto`, `min-height: 72px` | 동일 (목록 모드는 고정) |
| Viewer Panel | `border-top`, `border-left: none` | `border-left`, `border-top: none` |
| Toolbar | `flex-direction: column`, `align-items: flex-start` | 행 정렬, gap 16px |
| Pagination | 중앙 정렬, 패딩 16px 32px | 동일 |
| Toast | `inset: auto 16px 16px auto` | `inset: auto 24px 24px auto` |

### 6.3 터치 타겟

모든 상호작용 요소는 최소 44×44px (`--btn-height-md`, `min-height: 44px`)를 보장합니다.

### 6.4 Reduced Motion

`prefers-reduced-motion: reduce` 시 모든 애니메이션/트랜지션을 `0.01ms`로 단축하고, `animation: none` 적용. 파라랙스, 카드 입장, 플립, 토스트 슬라이드 등은 비활성화.

---

## 7. 접근성 속성 (Accessibility Attributes)

### 7.1 공통 ARIA 패턴

| 요소 | 역할 | 속성 |
|------|------|------|
| 버튼 | `role="button"` (내장) | `aria-pressed`, `aria-expanded`, `aria-busy`, `aria-label` |
| 링크 | `role="link"` (내장) | `aria-current="page"` (현재 위치) |
| 입력 | `role="search"`, `role="combobox"` | `aria-label`, `aria-expanded`, `aria-controls`, `aria-activedescendant` |
| 목록 | `role="list"`, `role="listbox"` | `aria-label`, `role="listitem"`, `role="option"` |
| 모달 | `role="dialog"`, `aria-modal="true"` | `aria-labelledby`, `aria-describedby`, `aria-hidden` |
| 지역 | `role="region"` | `aria-label` |
| 상태 알림 | `role="alert"` | `aria-live="polite"`/`"assertive"`, `aria-atomic="true"` |

### 7.2 키보드 지원

| 컴포넌트 | 키 | 동작 |
|----------|----|------|
| DocumentCard | Enter, Space | 카드 활성화 (폴더 열기/파일 뷰어) |
| DocumentCard | Tab | 포커스 가능 (`tabindex="0"`) |
| SearchBox | ArrowDown/Up | 결과 목록 이동 |
| SearchBox | Enter | 결과 선택 또는 검색 실행 |
| SearchBox | Escape | 결과 닫기, 입력 블러 |
| Viewer / Dialog | Escape | 모달 닫기 + 포커스 복원 |
| Viewer / Dialog | Tab | 모달 내부 포커스 트랩 (순환) |
| Breadcrumb | Enter, Space | 링크 이동 (버튼 구현 시) |
| 전역 | `/` | 검색 입력 포커스 |
| 전역 | `Ctrl+F` | 검색 입력 포커스 |
| 전역 | `Ctrl+O` | 포커스 카드 열기 |
| 전역 | `?` | 단축키 도움말 모달 오픈 |
| 전역 | `Escape` | 뷰어 닫기 |

### 7.3 포커스 표시

모든 포커스 가능 요소에 `:focus-visible` 스타일 적용:
- `outline: 2px solid hsl(var(--color-focus))`
- `outline-offset: 2px`

### 7.4 한국어 접근성

- `lang="ko"` (html 루트)
- 모든 라벨, 플레이스홀더, 토스트 메시지 한국어
- 한글 전용 폰트: Nanum Gothic (본문), Nanum Myeongjo (인용/명조)
- `letter-spacing: -0.01em` (본문), `-0.02em` (제목) — 한글 가독성 최적화
- `text-rendering: optimizeLegibility`

---

## 8. 코드 예시 (Key Components)

### 8.1 DocumentCard

```html
<!-- 템플릿: public/components/card.html -->
<template id="tmpl-card">
  <div class="gfc-root" role="button" tabindex="0" aria-expanded="false">
    <div class="gfc-stage" aria-hidden="true">
      <div class="gfc-back"></div>
      <div class="gfc-front">
        <div class="gfc-files">
          <div class="gfc-sheet">
            <div class="gfc-label">
              <span class="gfc-badge">파일</span>
              <h3 class="gfc-title">문서 제목</h3>
              <div class="gfc-meta">메타 정보</div>
            </div>
            <div class="gfc-toolbar">
              <button class="gfc-btn gfc-btn--add" type="button" aria-label="추가">+</button>
              <button class="gfc-btn gfc-btn--more" type="button" aria-label="더보기">···</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
```

```javascript
// 사용 예시
const card = Card.create(
  {
    name: '01_skill_claude.md',
    type: 'file',
    path: 'open_router/01_skill_claude.md',
    size: 1234,
    modifiedAt: '2026-01-15T10:30:00Z'
  },
  {
    onOpenFile: (item) => Viewer.open({ title: item.name, content: '본문...' }),
    onOpenDir: (item) => loadDocuments(item.root, item.path),
    onAdd: (item) => console.log('추가', item),
    onMore: (item, isDir) => console.log('더보기', item, isDir),
    index: 0
  }
);
document.getElementById('grid').appendChild(card.element);
```

### 8.2 DocumentViewer

```javascript
// 모달 오픈
Viewer.open({
  title: '01_skill_claude.md',
  content: '# 문서 제목\n\n본문 내용...',
  onOpen: () => console.log('뷰어 오픈'),
  onClose: () => console.log('뷰어 닫힘'),
  onCopyError: () => Toast.error('클립보드 복사에 실패했습니다.')
});

// 닫기
Viewer.close();
```

```html
<!-- 뷰어 오버레이: public/index.html (lines 84-96) -->
<div class="viewer-overlay glass" id="viewerOverlay" role="dialog" aria-modal="true" aria-label="문서 뷰어" aria-hidden="true">
  <div class="viewer-panel glass-panel" id="viewerPanel">
    <div class="viewer-header glass-panel">
      <h2 id="viewerTitle"></h2>
      <div class="viewer-actions">
        <button id="starBtn" type="button" class="star-btn" aria-label="즐겨찾기" title="즐겨찾기">☆</button>
        <button id="copyBtn" type="button" aria-label="내용 복사">복사</button>
        <button id="closeViewerBtn" type="button" aria-label="뷰어 닫기">닫기</button>
      </div>
    </div>
    <div class="viewer-content" id="viewerContent"></div>
  </div>
</div>
```

### 8.3 SearchBox

```html
<!-- 컨테이너 -->
<div id="search-box" data-search></div>
```

```javascript
// 초기화
Search.init('#search-box', {
  onSearch: (q) => {
    // API 호출 후 Search.render(results) 호출
    searchDocuments(q);
  },
  onSelect: (item) => {
    Viewer.open({ title: item.name, content: item.content });
  },
  debounceMs: 300
});

// 수동 렌더링 (검색 결과 수신 후)
Search.render([
  { title: '01_skill_claude.md', subtitle: 'open_router/doc' },
  { title: 'README.md', subtitle: 'study/01_skill_claude' }
]);
```

### 8.4 FolderNav

```html
<!-- 사이드바 네비게이션: public/index.html (lines 19-23) -->
<nav class="nav glass-panel" id="sidebar-nav" aria-label="폴더">
  <h3 class="visually-hidden">폴더</h3>
  <button class="nav-item active glass-item" id="nav-open_router" data-root="open_router" type="button" aria-label="open_router/doc">open_router/doc</button>
  <button class="nav-item glass-item" id="nav-study" data-root="study" type="button" aria-label="study/01_skill_claude">study/01_skill_claude</button>
</nav>
```

```javascript
// 사이드바 토글 (모바일)
const sidebarToggle = document.querySelector('.sidebar-toggle');
sidebarToggle.addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('is-open');
  sidebarToggle.setAttribute('aria-expanded', String(isOpen));
});

// 네비게이션 클릭
sidebarItems.forEach((el) => {
  el.addEventListener('click', () => loadDocuments(el.dataset.root));
});
```

### 8.5 Toolbar

```html
<!-- 툴바: public/index.html (lines 35-63) -->
<header class="header glass-panel" id="appHeader">
  <div class="toolbar" id="toolbar" role="toolbar" aria-label="메인 툴바">
    <h1 id="pageTitle">문서 목록</h1>
    <div class="toolbar-controls">
      <div class="view-toggle" aria-label="보기 모드">
        <button type="button" class="view-btn active" data-view="grid" aria-pressed="true" title="그리드 보기">그리드</button>
        <button type="button" class="view-btn" data-view="list" aria-pressed="false" title="목록 보기">목록</button>
      </div>
      <div class="sort-controls">
        <label for="sortSelect" class="visually-hidden">정렬 기준</label>
        <select id="sortSelect" aria-label="정렬 기준">
          <option value="name">이름 순</option>
          <option value="date">수정일 순</option>
          <option value="size">크기 순</option>
        </select>
      </div>
      <button id="themeToggle" type="button" class="theme-toggle" aria-label="테마 전환" title="다크/라이트 모드 전환">
        <span class="theme-icon" aria-hidden="true">🌙</span>
        <span class="visually-hidden" id="themeLabel">다크 모드로 전환</span>
      </button>
      <div class="toolbar-actions">
        <button id="addBtn" type="button" class="glass-key" aria-label="추가" data-tooltip="새 문서/폴더 추가">+</button>
        <button id="refreshBtn" type="button" aria-label="새로고침" data-tooltip="목록 새로고침">새로고침</button>
        <button id="moreBtn" type="button" class="glass-key" aria-label="더보기" data-tooltip="추가 작업">···</button>
      </div>
      <span id="docCount" class="glass-label">0개 문서</span>
    </div>
  </div>
  <div class="breadcrumb" id="breadcrumb"></div>
</header>
```

```javascript
// app.js initInjectedUI() 에서 동적 추가
viewToggleBtn.addEventListener('click', toggleViewMode);
sortSelect.addEventListener('change', () => {
  const [by, dir] = sortSelect.value.split(':');
  sortBy = by;
  sortDir = dir;
  page = 1;
  renderGrid();
});
favFilterBtn.addEventListener('click', () => {
  favFilter = !favFilter;
  tagFilter = null;
  page = 1;
  updateFilterButtons();
  renderGrid();
});
```

### 8.6 Pagination

```javascript
// app.js renderPagination (lines 674-702)
function renderPagination(total, count) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) page = totalPages;
  paginationEl.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'pagination';
  // ... 스타일 적용 ...
  const prevBtn = document.createElement('button');
  prevBtn.textContent = MSG.prev; // '이전'
  prevBtn.disabled = page === 1;
  prevBtn.addEventListener('click', () => { if (page > 1) { page--; renderGrid(); } });
  const nextBtn = document.createElement('button');
  nextBtn.textContent = MSG.next; // '다음'
  nextBtn.disabled = page === totalPages;
  nextBtn.addEventListener('click', () => { if (page < totalPages) { page++; renderGrid(); } });
  const info = document.createElement('span');
  info.textContent = `${MSG.pageOf} ${page} / ${totalPages} (${count}개)`;
  wrap.appendChild(prevBtn);
  wrap.appendChild(info);
  wrap.appendChild(nextBtn);
  paginationEl.appendChild(wrap);
}
```

```html
<!-- 페이지네이션 컨테이너: public/index.html (line 80) -->
<nav class="pagination" id="pagination" aria-label="페이지네이션"></nav>
```

---

## 9. 개발 권장 사항

1. **신규 컴포넌트 생성 시**: `components/*.html` 패턴 (`<template>`, `<style>`, `<script>`, 사용 예시 주석) 준수
2. **전역 객체 네이밍**: `window.ComponentName` (PascalCase), 중복 초기화 방지
3. **토큰 사용**: `style.css` 또는 인라인 스타일에서 원시 값 대신 CSS 변수 참조
4. **접근성**: 모든 상호작용 요소에 `aria-label` 또는可见 텍스트, `:focus-visible` 아웃라인, 44×44px 터치 타겟
5. **한국어**: 모든 사용자 대면 텍스트는 한국어, `lang="ko"` 유지
6. **모션**: `prefers-reduced-motion` 존중, 애니메이션 잠금 (`motionLock`)로 동시 재생 방지
7. **수명 주기**: `init` → `render/open` → `update/close` → `destroy` 순서 준수, 이벤트 리스너 누수 방지