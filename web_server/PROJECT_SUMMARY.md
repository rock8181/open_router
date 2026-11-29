# OpenRouter Study Document Viewer — 프로젝트 최종 요약

**작성일**: 2026-11-29  
**대상**: `C:\work\openrouter\web_server`  
**언어**: 한국어 (ko-KR)

---

## 1. 프로젝트 개요 (Project Overview)

### 1.1 목적

OpenRouter 관련 설계 문서(`open_router/doc`)와 Claude 스킬 학습 문서(`study/01_skill_claude`)의 마크다운 파일을 웹 브라우저에서 탐색 및 열람할 수 있는 문서 뷰어 웹 서버를 구축하는 것이 본 프로젝트의 목적이다.

사용자는 웹 인터페이스를 통해 폴더별 문서 목록을 대시보드로 조회하고, 특정 마크다운 파일을 HTML로 렌더링하여 읽으며, 전체 문서에 대해 키워드 검색을 수행할 수 있다. 기존 코드의 "닫힌 카드에서 파일명이 안 보이는 버그"(P0)를 수정하고, 편의 기능(P1)을 단계적으로 추가하는 것이 핵심 과제였다.

### 1.2 핵심 기능

- 폴더별 문서 카드 그리드/목록 뷰 (`GET /`, `GET /documents`)
- 마크다운 파일 HTML 렌더링 뷰어 (`GET /view`, `marked` 라이브러리)
- 문서 내용 전체 텍스트 검색 (`GET /api/search`, 300ms 디바운스)
- 헬스체크 엔드포인트 (`GET /health`)
- 닫힌 카드에서도 파일/폴더명 가시 노출 (Bug-01 수정)
- 브레드크럼, 즐겨찾기, 최근 문서, 테마 토글, 키보드 단축키 등 편의 기능

### 1.3 기술 스택

| 계층 | 기술 | 버전 / 비고 |
|------|------|-------------|
| 런타임 | Node.js | v24.20.0 (Docker 미사용) |
| 웹 프레임워크 | Express | `^4.19.2` |
| 마크다운 렌더링 | marked | `^12.0.2` |
| 정적 파일 제공 | Express.static | CSS/JS 에셋 |
| 템플릿 | EJS | 대시보드/뷰 페이지 렌더링 |
| 프런트엔드 | Vanilla HTML/CSS/JS | 프레임워크 미사용 |
| 패키지 관리자 | npm | Node.js 기본 포함 |
| 포트 | 3000 | 로컬 개발 서버 전용 |
| 린터 | ESLint | `^8.57.0` (`npm run lint`) |
| 스타일 언어 | 순수 CSS | Sass/PostCSS 미사용 |

### 1.4 디렉토리 구조

```
web_server/
├── public/                       # 정적 에셋
│   ├── index.html                # 메인 페이지 (사이드바, 툴바, 그리드, 뷰어 오버레이)
│   ├── app.js                    # 클라이언트 애플리케이션 로직
│   ├── app.v2.js                 # 구 버전 애플리케이션 로직 (호환성 유지)
│   ├── animation.js              # 애니메이션 제어 헬퍼 (motionLock, animateClass 등)
│   ├── animations.css            # 키프레임, 모션 토큰, reduced-motion CSS
│   ├── design-tokens.css         # HSL 디자인 토큰 (색상/타이포/간격/반경/그림자/글래스/모션)
│   ├── style.css                 # 전역 스타일, 컴포넌트 트랜지션
│   ├── motion-design.css         # 모션 디자인 스타일
│   ├── micro-interactions.css    # 마이크로 인터랙션 스타일
│   ├── components-cards.css      # 카드 컴포넌트 스타일
│   ├── RESPONSIVE_IMPROVEMENTS.css  # 반응형 개선 스타일
│   ├── animations.css            # 애니메이션 키프레임
│   ├── components/               # HTML 컴포넌트 템플릿
│   │   ├── viewer.html           # 문서 뷰어 모달
│   │   ├── toast.html            # 토스트 알림
│   │   ├── tags.html             # 태그/배지
│   │   ├── search.html           # 검색 박스
│   │   ├── recent-docs.html      # 최근 문서 목록
│   │   ├── keyboard-shortcuts.html # 단축키 도움말
│   │   ├── favorite.html         # 즐겨찾기 스타 버튼
│   │   ├── dialog.html           # 확인 다이얼로그
│   │   ├── card.html             # 문서 카드 템플릿
│   │   └── breadcrumb.html       # 브레드크럼
│   └── ...
├── src/                          # 서버 소스
│   ├── server.js                 # Express 앱 진입점 및 라우팅
│   ├── data/
│   │   ├── documents.json        # 문서 데이터
│   │   ├── tags.json             # 태그 데이터
│   │   ├── favorites.json        # 즐겨찾기 데이터
│   │   ├── store.js              # 데이터 스토어
│   │   └── access-log.json       # 접근 로그
│   └── ...
├── .github/workflows/deploy.yml  # 배포 워크플로
├── Dockerfile                    # 컨테이너 정의 (미사용)
├── docker-compose.yml            # 컴포즈 정의 (미사용)
├── nginx.conf                    # nginx 설정
├── healthcheck.sh                # 헬스체크 스크립트
├── package.json                  # npm 의존성 및 스크립트
├── package-lock.json
├── .eslintrc.json                # ESLint 설정
├── .env.example                  # 환경 변수 예시
├── .gitignore
├── README.md                     # 프로젝트 README
├── INDEX.md                      # 인덱스 문서
├── DESIGN_SYSTEM.md              # 디자인 시스템 정의
├── 01_architecture.md            # 아키텍처 설계
├── 02_frontend-ui.md             # 프런트엔드 UI 설계
├── 03_backend-api.md             # 백엔드 API 명세
├── 04_search-indexing.md         # 검색 인덱싱 설계
├── COMPONENT_ARCHITECTURE.md     # 컴포넌트 아키텍처 (Atomic Design)
├── PRODUCT_REQUIREMENTS.md       # 제품 요구사항 (PRD)
├── PROJECT_MANAGEMENT.md         # 프로젝트 관리
├── API_DOCS.md                   # API 문서
├── USER_GUIDE.md                 # 사용자 가이드
├── DEPLOYMENT.md                 # 배포 가이드
├── CONTRIBUTING.md               # 기여 가이드
├── ACCESSIBILITY_REQUIREMENTS.md # 접근성 요구사항
├── ACCESSIBILITY_AUDIT.md        # 접근성 감사
├── ACCESSIBILITY_AUDIT_REPORT.md # 접근성 감사 보고서 (WCAG 2.1 AA)
├── ACCESSIBILITY_TEST_PLAN.md    # 접근성 테스트 계획
├── MOBILE_RESPONSIVE.md          # 모바일 반응형 설계
├── MOTION_DOCUMENTATION.md       # 모션/애니메이션 문서화
├── PERFORMANCE.md                # 성능 가이드
├── PERFORMANCE_OPTIMIZATION.md   # 성능 최적화
├── PERFORMANCE_TEST_PLAN.md      # 성능 테스트 계획
├── INTERACTION_DESIGN.md         # 인터랙션 디자인
├── UX_DESIGN.md                  # UX 디자인
├── VISUAL_HIERARCHY.md           # 시각적 계층 구조
├── CROSS_BROWSER_TEST_PLAN.md    # 크로스 브라우저 테스트 계획
├── TEST_PLAN.md                  # 테스트 계획
├── TESTING.md                    # 테스트 가이드
├── INTEGRATION_TEST_PLAN.md      # 통합 테스트 계획
├── SECURITY.md                   # 보안 문서
├── SECURITY_REQUIREMENTS.md      # 보안 요구사항
└── DenysDavydov.tab-browser-ultimate-1.0.2.vsix  # VS Code 확장
```

---

## 2. 디자인 시스템 (Design System)

`design-tokens.css`와 `DESIGN_SYSTEM.md`에 정의된 단일 진실 공급원(Single Source of Truth)이다. 모든 시각적 속성은 CSS 커스텀 프로퍼티(`--color-*`, `--space-*`, `--radius-*` 등)를 참조하며, 원시 헥스 값은 컴포넌트에서 사용하지 않는다.

### 2.1 색상 토큰 (HSL, 라이트/다크 모드)

| 토큰 | 역할 | 라이트 모드 (HSL) | 다크 모드 (HSL) |
|------|------|-------------------|-----------------|
| `--color-bg` | 페이지 전체 배경 | hsl(216, 22%, 98%) | hsl(220, 30%, 7%) |
| `--color-surface` | 카드, 사이드바, 모달 표면 | hsl(0, 0%, 100%) | hsl(220, 25%, 12%) |
| `--color-surface-elevated` | 승격된 표면 | hsl(216, 18%, 95%) | hsl(220, 22%, 17%) |
| `--color-text-primary` | 본문, 제목 | hsl(220, 18%, 12%) | hsl(200, 15%, 96%) |
| `--color-text-secondary` | 보조 설명 | hsl(220, 14%, 46%) | hsl(200, 10%, 68%) |
| `--color-text-muted` | placeholder, disabled | hsl(220, 10%, 58%) | hsl(200, 8%, 48%) |
| `--color-accent` | 주요 액션, 링크 | hsl(42, 92%, 58%) | hsl(42, 100%, 66%) |
| `--color-border` | 테두리 | hsl(214, 24%, 88%) | hsl(220, 20%, 26%) |
| `--color-focus` | 포커스 링 | hsl(250, 72%, 56%) | hsl(250, 85%, 64%) |
| `--color-success` | 성공 | hsl(140, 72%, 44%) | hsl(140, 82%, 54%) |
| `--color-warning` | 경고 | hsl(34, 96%, 56%) | hsl(34, 100%, 64%) |
| `--color-error` | 오류 | hsl(0, 84%, 52%) | hsl(0, 85%, 66%) |
| `--color-info` | 정보 | hsl(204, 92%, 56%) | hsl(204, 100%, 66%) |

사용 예시:
```css
:root {
  --color-bg: hsl(216, 22%, 98%);
  --color-text-primary: hsl(220, 18%, 12%);
  --color-accent: hsl(42, 92%, 58%);
}

[data-tone="dark"] {
  --color-bg: hsl(220, 30%, 7%);
  --color-text-primary: hsl(200, 15%, 96%);
  --color-accent: hsl(42, 100%, 66%);
}
```

시스템 다크 모드 폴백: `@media (prefers-color-scheme: dark)`에서 `data-tone="light"`가 아니면 다크 토큰 적용.

### 2.2 타이포그래피

| 항목 | 값 |
|------|-----|
| 기본 폰트 크기 | `16px` (`1rem`) |
| 기본 행간 | `1.5` |
| 본문 가중치 | `400` |
| 제목 가중치 | `600` |
| 폰트 스택 (sans) | `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans KR', sans-serif` |
| 폰트 스택 (mono) | `ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', monospace` |
| 한국어 폰트 | Nanum Gothic (본문), Nanum Myeongjo (인용/명조) |

모듈러 스케일:
| 역할 | 클래스 | 크기 | 행간 | 가중치 |
|------|--------|------|------|--------|
| text-xs | `.text-xs` | 0.75rem | 1rem | 400 |
| text-sm | `.text-sm` | 0.875rem | 1.25rem | 400 |
| text-base | `.text-base` | 1rem | 1.5rem | 400 |
| text-lg | `.text-lg` | 1.125rem | 1.75rem | 400 |
| text-xl | `.text-xl` | 1.25rem | 1.75rem | 400 |
| text-2xl | `.text-2xl` | 1.5rem | 2rem | 400 |
| text-3xl | `.text-3xl` | 1.875rem | 2.25rem | 600 |
| text-4xl | `.text-4xl` | 2.25rem | 2.5rem | 600 |

본문 최대 줄 길이: `72ch`. 외부 웹폰트 로드 미사용 (시스템 폰트 우선). 이모지 아이콘 사용 금지 (인라인 SVG 또는 Lucide/Heroicons SVG 사용).

### 2.3 간격 스케일 (4px 베이스)

| 토큰 | 값 | 사용 예 |
|------|-----|---------|
| `--space-0` | `0` | — |
| `--space-1` | `4px` | 요소 내 미세 간격 |
| `--space-2` | `8px` | 버튼 아이콘 여백 |
| `--space-3` | `12px` | 밀집 목록 |
| `--space-4` | `16px` | 카드 내부 패딩 |
| `--space-5` | `20px` | 입력 필드 여백 |
| `--space-6` | `24px` | 섹션 간격, 헤더 패딩 |
| `--space-8` | `32px` | 페이지 여백 |
| `--space-10` | `40px` | 큰 여백 |
| `--space-12` | `48px` | 빈 상태(Empty State) 패딩 |

### 2.4 반경 토큰

| 토큰 | 값 | 사용 예 |
|------|-----|---------|
| `--radius-sm` | `6px` | 배지, 작은 버튼, 태그 |
| `--radius-md` | `10px` | 입력 필드, 모달, 카드 (기본) |
| `--radius-lg` | `16px` | 대형 카드, 뷰어 패널 |
| `--radius-xl` | `24px` | 주요 컨테이너, 오버레이 |
| `--radius-full` | `9999px` | 원형 버튼, 아바타, 알약 배지 |

### 2.5 그림자 토큰 (0~4 단계)

| 토큰 | 값 |
|------|-----|
| `--shadow-0` | `none` |
| `--shadow-1` | `0 1px 3px 0 hsl(...) / 0.08`, `0 1px 2px -1px hsl(...) / 0.06` |
| `--shadow-2` | `0 4px 6px -1px hsl(...) / 0.1`, `0 2px 4px -2px hsl(...) / 0.06` |
| `--shadow-3` | `0 10px 15px -3px hsl(...) / 0.12`, `0 4px 6px -4px hsl(...) / 0.08` |
| `--shadow-4` | `0 20px 25px -5px hsl(...) / 0.14`, `0 8px 10px -6px hsl(...) / 0.1` |

다크 모드에서는 그림자 불투명도를 높여 표면 분리를 뚜렷하게 한다.

### 2.6 글래스모피즘

| 클래스 | 효과 | 사용처 |
|--------|------|--------|
| `.glass` | 배경 + 테두리 + 그림자 | 레이아웃 패널 |
| `.glass--light` | `blur(8px) saturate(110%)` | 가벼운 오버레이 |
| `.glass--medium` | `blur(16px) saturate(120%)` | 일반 패널 |
| `.glass--heavy` | `blur(24px) saturate(130%)` | 모달, 오버레이 |

과도한 채도 포화(`saturate(160%)`)는 배제하고 차분한 유리 표면만 사용한다.

### 2.7 모션 / 트랜지션 토큰

| 토큰 | 값 | 용도 |
|------|-----|------|
| `--ease-default` | `cubic-bezier(0.4, 0, 0.2, 1)` | 일반 전환 |
| `--ease-in-out` | `cubic-bezier(0.76, 0, 0.24, 1)` | 일반 전환 |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | 표준 ease-out |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 스프링 효과 |
| `--transition-fast` | `150ms var(--ease-default)` | 호버 효과 |
| `--transition-base` | `250ms var(--ease-default)` | 기본 트랜지션 |
| `--transition-slow` | `350ms var(--ease-default)` | 느린 전환 |
| `--transition-motion` | `500ms var(--ease-spring)` | 모션 전환 |

### 2.8 z-index 레이어 계층

| 레이어 | z-index | 용도 |
|--------|---------|------|
| 베이스 | `1` | 일반 콘텐츠 |
| 드롭다운 / 툴팁 | `900` | 플로팅 메뉴 |
| 모달 오버레이 | `1000` | 모달 backdrop |
| 모달 패널 | `1010` | 모달 콘텐츠 |
| 토스트 알림 | `1100` | 화면 하단 알림 |
| 스킵 링크 | `1000` | 키보드 내비게이션 진입점 |

`design-tokens.css`의 유틸리티 토큰: `--z-toast: 2000`, `--z-dialog-overlay: 1500`, `--z-dialog: 1600`, `--z-viewer-overlay: 1100`, `--z-viewer-panel: 1150`, `--z-tooltip: 900`.

### 2.9 접근성 규칙

- 최소 대비 비율: 텍스트와 배경 간 `4.5:1` 이상 (WCAG AA), 대문자/굵은 글꼴(18pt 이상 또는 14pt bold 이상)은 `3:1` 허용
- UI 컴포넌트(입력 필드 테두리, 버튼 등)와 인접 색상 간 `3:1` 이상
- 색상만으로 정보를 전달하지 않는다 (예: 오류 상태는 색상 + 아이콘 + 텍스트)
- 모든 상호작용 요소는 `:focus-visible` 스타일 (`2px solid var(--color-focus)`, `outline-offset: 2px`)
- `outline: none` 금지
- 건너뛰기 링크(Skip Link) 제공
- 폼 입력에는 연결된 `<label>` 또는 `aria-label` 필수

> 참고: ACCESSIBILITY_AUDIT_REPORT.md에 따르면 텍스트-muted/secondary/accent의 대비가 4.5:1 미달 등 일부 미준수 항목이 식별되었으며, 우선순위 순으로 수정 후 재검토가 권장된다.

---

## 3. 컴포넌트 (Components)

Atomic Design 방법론에 따라 5개 계층(Atoms → Molecules → Organisms → Templates → Pages)으로 구성된다. 모든 컴포넌트는 Vanilla JS 전역 객체(`window.Card`, `window.Viewer` 등)로 노출된다.

### 3.1 Atoms (원자)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| Button | 인라인 / `style.css` | 기본 동작 버튼 (기본, 기본색, 액센트, 위험) | `--color-*`, `--radius-*`, `--space-*` |
| Badge | `components/card.html` (.gfc-badge) | 파일/폴더 유형 라벨 | `--color-border`, `--color-text-secondary` |
| Tag Chip | `components/tags.html` (.tc-chip) | 태그 선택/제거 표시 | `--color-accent`, `--radius-full` |
| Favorite Star | `components/favorite.html` (.fb-btn) | 즐겨찾기 토글 버튼 | `--color-warning`, `--radius-md` |
| Toast | `components/toast.html` (.toast) | 비차단 알림 (성공/경고/오류/정보) | z-index 토큰, `--shadow-*` |
| Skip Link | `index.html` | 본문 건너뛰기 (키보드 내비게이션 진입점) | `--color-accent` |
| Kbd Hint | `index.html` (.keyboard-hints kbd) | 키보드 단축키 표시 | `--color-bg`, `--color-border` |

### 3.2 Molecules (분자)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| SearchBox | `components/search.html` | 입력 + 인라인 결과 목록 + ARIA listbox | Search JS, `--radius-md`, `--space-*` |
| FolderNav | `index.html` + `app.js` (sidebar) | 폴더 루트 선택, 검색, 상태 표시 | Card, Tags, Toast |
| Toolbar | `index.html` + `app.js` (initInjectedUI) | 보기 모드, 정렬, 내보내기, 테마, 즐겨찾기 필터 | ViewMode, Sort, Export, Theme |
| Pagination | `app.js` (renderPagination) | 이전/다음 페이지, 페이지 정보 | `--color-border`, `--radius-sm` |

### 3.3 Organisms (유기체)

| 컴포넌트 | 경로 | 목적 | 의존성 |
|----------|------|------|--------|
| DocumentCard | `components/card.html` + `app.js` (createCard) | 문서/폴더 카드 (그리드/목록 뷰, 호버 미리보기, 드래그) | Card JS, Viewer, Dialog, Favorite, Tags |
| DocumentViewer | `components/viewer.html` + `index.html` (viewerOverlay) | 문서 내용 모달 뷰어 (복사, 즐겨찾기, 닫기, 포커스 트랩) | Viewer JS, Toast, Dialog |
| ConfirmDialog | `components/dialog.html` + `index.html` (dialogOverlay) | 확인/취소 모달 (Promise 기반) | Dialog JS, `--radius-lg`, z-index |
| KeyboardShortcuts | `components/keyboard-shortcuts.html` | 단축키 도움말 모달 (`?` 키 전역 등록) | KbdShortcuts JS, `<kbd>` 스타일 |
| RecentDocs | `components/recent-docs.html` | 최근 문서 목록 (사이드바) | RecentDocs JS, `--radius-md` |

### 3.4 Templates (템플릿)

| 템플릿 | 경로 | 설명 |
|--------|------|------|
| Main Layout | `index.html` | 사이드바 (폴더 네비 + 검색 + 상태) + 메인 (툴바 + 브레드크럼 + 그리드 + 페이지네이션) |
| Viewer Template | `index.html` (viewerOverlay) | 전체 화면 문서 뷰어 오버레이 (좌측 콘텐츠, 우측 헤더/액션) |
| Dialog Template | `index.html` (dialogOverlay) | 확인 다이얼로그 오버레이 |

### 3.5 Pages (페이지)

| 페이지 | 경로 | 설명 |
|--------|------|------|
| 문서 목록 페이지 | `index.html` (기본 뷰) | 폴더/문서 그리드, 검색, 정렬, 페이지네이션, 최근 문서 |
| 검색 결과 페이지 | `index.html` (search mode) | 검색어 기반 필터링된 문서 목록 |
| 문서 뷰어 페이지 | `index.html` (viewer overlay) | 개별 문서 내용 표시 모달 |

### 3.6 컴포넌트 API 주요 예시

**DocumentCard:**
```javascript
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

**DocumentViewer:**
```javascript
Viewer.open({
  title: '01_skill_claude.md',
  content: '# 문서 제목\n\n본문 내용...',
  onOpen: () => console.log('뷰어 오픈'),
  onClose: () => console.log('뷰어 닫힘'),
  onCopyError: () => Toast.error('클립보드 복사에 실패했습니다.')
});
Viewer.close();
```

**SearchBox:**
```javascript
Search.init('#search-box', {
  onSearch: (q) => searchDocuments(q),
  onSelect: (item) => Viewer.open({ title: item.name, content: item.content }),
  debounceMs: 300
});
```

**Toast:**
```javascript
Toast.success('파일이 저장되었습니다.', 3000);
Toast.error('클립보드 복사에 실패했습니다.');
```

**Dialog (Promise 기반):**
```javascript
const confirmed = await Dialog.confirm({
  title: '파일 삭제',
  message: '이 파일을 삭제하시겠습니까?',
  cancelLabel: '취소',
  confirmLabel: '삭제'
});
if (confirmed) { /* 삭제 실행 */ }
```

### 3.7 키보드 단축키

| 단축키 | 기능 |
|--------|------|
| `Ctrl + F` | 검색 입력 필드 포커스 |
| `Ctrl + N` | 새 폴더 만들기 |
| `Ctrl + O` | 선택된 문서/폴더 열기 |
| `Esc` | 검색 취소, 모달 닫기, 카드 닫기 |
| `Ctrl + S` | 즐겨찾기 토글 (선택 항목) |
| `Ctrl + D` | 삭제 (선택 항목, 확인 다이얼로그) |
| `↑ / ↓` | 카드/목록 항목 이동 |
| `Enter` | 포커스된 항목 열기 |
| `/` | 검색 입력 필드 포커스 (즉시 검색 모드) |
| `?` | 단축키 도움말 모달 오픈 |
| `Ctrl + Z` | 실행취소 |
| `Ctrl + Shift + Z` / `Ctrl + Y` | 다시실행 |

단축키는 전역 리스너로 동작하며, 입력 필드 포커스 시에는 제외된다. 맥 사용자는 `Cmd` 키로 대체 동작한다.

---

## 4. 접근성 (Accessibility)

### 4.1 WCAG 2.1 AA 준수 수준

목표 수준: **WCAG 2.1 AA (레벨 A + AA)**

감사 결과(`ACCESSIBILITY_AUDIT_REPORT.md`):

| # | 성공 기준 | 결과 | 요약 |
|---|-----------|------|------|
| 1.1.1 | 텍스트가 아닌 콘텐츠 | △ 부분 준수 | 대부분 aria-label 확보. 이모티콘은 aria-label로 가림. |
| 1.3.1 | 정보와 관계 | △ 부분 준수 | 뷰-토글 그룹에 fieldset/legend missing. |
| 1.4.3 | 대비 (최소) 4.5:1 | ❌ 미준수 | 텍스트-muted(60% 명도), secondary(45%) 등이 4.5:1 미달 추정. |
| 1.4.4 | 텍스트 크기 조정 | ⚠ 부분 준수 | rem 단위 사용. 고정 min-height로 200% 확대 시 클리핑 위험. |
| 1.4.5 | 텍스트 이미지 | ✅ 준수 | 텍스트 이미지 사용 없음. |
| 2.1.1 | 키보드 | ✅ 준수 | 모든 상호작용 요소가 키보드로 조작 가능. |
| 2.1.2 | 키보드 트랩 없음 | ❌ 미준수 | confirmDialog에 포커스 트랩 부재. |
| 2.1.4 | 문자 키 단축키 | ❌ 미준수 | `?` 단축키가 입력 필드 포커스 여부와 무관하게 전역 작동. |
| 2.2.1 | 타이밍 조정 가능 | ✅ 준수 (N/A) | 시간 제한 기능 없음. |
| 2.3.1 | 세 번 깜빡임 | ✅ 준수 (N/A) | 깜빡이는 콘텐츠 없음. prefers-reduced-motion 대응 양호. |
| 2.4.3 | 포커스 순서 | ✅ 준수 | DOM 순서 논리적. 건너뛰기 링크 최상단 배치. |
| 2.4.7 | 포커스 표시 | ✅ 준수 | focus-visible 아웃라인 스타일 전역 정의. |
| 2.4.11 | 포커스 가리지 않음 | ✅ 준수 | 고정 헤더가 포커스를 가리지 않음. |
| 2.5.1 | 포인터 제스처 | ❌ 미준수 | 드래그 앤 드롭 재정렬에 키보드 대안 없음. |
| 2.5.3 | 레이블이 이름에 포함 | ✅ 준수 | 표시 텍스트와 접근성 이름이 일치. |
| 2.5.5 | 타겟 크기 (44×44px) | ❌ 미준수 | theme-toggle 40×40, view-btn 32px, pagination 36×36 등 미달. |
| 2.5.6 | 동시 입력 기구 | ✅ 준수 | 입력 기구 제한 없음. |
| 4.1.2 | 이름, 역할, 값 | ❌ 미준수 | 카드 aria-expanded 항시 false. copyBtn aria-checked без role. dialog aria-labelledby 누락. |

### 4.2 ARIA 패턴

| 요소 | ARIA 속성 | 예 |
|------|-----------|-----|
| 버튼 역할의 div | `role="button"`, `aria-label`, `aria-pressed`(토글 시) | 카드 클릭 영역 |
| 모달 | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-hidden` | 뷰어 오버레이 |
| 내비게이션 | `aria-label`, `aria-current="page"`(활성 항목) | 사이드바 |
| 검색 | `aria-label`, `aria-live="polite"`(상태) | 검색 박스, 상태 메시지 |
| 이미지/아이콘 | `alt` 또는 `aria-hidden="true"`(장식용) | 문서 썸네일, 구분선 |

### 4.3 키보드 내비게이션

- 모든 기능은 키보드만으로 조작 가능
- `tabIndex`는 `0` 또는 `-1`만 사용, 양수 `tabIndex` 미사용
- 모달이 열리면 포커스를 모달 내부로 이동시키고, 닫힐 때 이전 포커스 요소로 복원
- `Escape` 키로 모달/오버레이를 닫을 수 있음
- 스페이스바와 엔터 키로 버튼 역할을 하는 요소를 활성화 가능
- 그리드 내 방향키(`→`/`↓`/`←`/`↑`)로 카드 간 포커스 이동

### 4.4 스크린 리더 테스트 계획

| 도구 | 플랫폼 |
|------|--------|
| NVDA | Windows |
| JAWS | Windows |
| VoiceOver | macOS / iOS |
| TalkBack | Android |

테스트 시나리오: 페이지 진입 및 건너뛰기 링크, 사이드바 네비게이션, 카드 그리드 및 문서 열기, 모달 및 토스트, 단축키 충돌.

### 4.5 수정 필요 사항 (우선순위 순)

1. **P0**: 텍스트-muted/secondary/accent 대비 확보 (4.5:1)
2. **P0**: confirmDialog 포커스 트랩 추가
3. **P0**: `?` 키 단축키 입력 필드 포커스 시에만 작동
4. **P0**: 드래그 앤 드롭 키보드 대안 추가
5. **P0**: 44×44px 타겟 크기 미달 요소 확대 (theme-toggle, view-btn, pagination, dialog-btn, star-btn, card-star 등)
6. **P1**: aria-expanded 상태 토글, copyBtn role, dialog aria-labelledby, theme-toggle aria-pressed

---

## 5. 성능 (Performance)

### 5.1 Core Web Vitals 목표

| 지표 | 목표 | 측정 도구 |
|------|------|-----------|
| LCP (Largest Contentful Paint) | ≤ 2.5초 | Lighthouse, Chrome UX Report |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | Lighthouse |
| INP (Interaction to Next Paint) | ≤ 200ms | Lighthouse, web-vitals |
| TTFB (Time to First Byte) | ≤ 600ms | Lighthouse |

### 5.2 최적화 전략

- **크리티컬 렌더링 경로**: CSS는 `<head>`에 링크, 스크립트는 `<body>` 끝에 `defer`로 파서 차단 방지. `link rel="preload"`로 CSS 우선순위 지정.
- **DOM 크기 관리**: 카드를 한 번에 모두 생성하지 않고, `content-visibility: auto` + `contain-intrinsic-size` 적용 고려.
- **애니메이션 성능**: `getBoundingClientRect()`를 카드 생성 시 한 번만 계산해 캐시. `mousemove` 핸들러에 `{ passive: true }` 추가. `will-change`는 상호작용 시에만 동적 추가/제거 (상시 적용 금지).
- **backdrop-filter 최적화**: `blur(24px)` → `blur(12px)` 또는 `blur(8px)`로 축소. 스크롤 중에는 backdrop-filter 끄고 상호작용 시에만 적용. `contain: paint`로 리페인트 범위 제한.
- **번들 크기**: 번들러 미사용 (순수 vanilla JS). 파일 크기 정기 측정, gzip/brotli 압축 활성화, 미사용 CSS 제거, JS 최소화.
- **캐싱 전략**: CSS/JS는 `public, max-age=31536000, immutable`, HTML은 `no-cache` 또는 단기 캐시, API 응답은 `no-cache` 또는 ETag 기반 조건부 캐시.
- **이미지 최적화 (향후)**: WebP/AVIF 우선, `loading="lazy"`, `decoding="async"`, Unsplash 소스 대신 자체 서버 제공.

### 5.3 알려진 성능 현안

- 카드당 `mousemove` 이벤트에서 `getBoundingClientRect()` 호출 → 레이아웃 스래싱 (개선 방안 문서화됨)
- 모든 카드에 `will-change: transform` 상시 적용 → 컴포지터 오버헤드
- 스크롤 중 무거운 `backdrop-filter` 적용
- 지연 로딩(lazy loading) 전략 부재

---

## 6. 모바일 반응형 (Mobile Responsiveness)

### 6.1 브레이크포인트 (모바일 우선)

| 브레이크포인트 | 대상 기기 | 적용 스타일 |
|---------------|----------|------------|
| 기본 (< 768px) | 모바일 | 단일 컬럼, 상단 사이드바 |
| >= 768px | 태블릿/데스크톱 | 멀티 컬럼, 좌측 사이드 패널 |
| (선택) >= 1024px | 대형 데스크톱 | 확장된 그리드, 추가 패널 |

모바일 베이스 스타일을 작성하고 `min-width: 768px` 미디어 쿼리에서만 데스크톱 전용 스타일을 오버라이드한다.

### 6.2 레이아웃 적응

| 컴포넌트 | 모바일 (≤767px) | 태블릿/데스크톱 (≥768px) |
|----------|----------------|------------------------|
| Layout | `flex-direction: column`, 사이드바 상단 드로어 | `flex-direction: row`, 사이드바 320px 고정 |
| Sidebar | 가로 스크롤, `border-bottom`, 패딩 16px | 세로 스택, `border-right`, 패딩 24px |
| Grid (DocumentCard) | `grid-template-columns: 1fr`, padding 16px | `repeat(auto-fill, minmax(280px, 1fr))`, padding 24px 32px |
| List View | `aspect-ratio: auto`, `min-height: 72px` | 동일 |
| Viewer Panel | `border-top`, `border-left: none` | `border-left`, `border-top: none` |
| Toolbar | `flex-direction: column` | 행 정렬, gap 16px |
| Toast | `inset: auto 16px 16px auto` | `inset: auto 24px 24px auto` |

### 6.3 터치 타겟

- 권장 최소 크기: 44×44px (Apple HIG), 48×48px (Material Design 권장)
- 상호작용 요소 간 간격: 최소 8px
- 적용 대상: 버튼, 링크, 입력 필드, 체크박스, 라디오 버튼, 뷰어 닫기/복사 버튼
- 모든 상호작용 요소에 `min-height: 48px`, `min-width: 48px` 적용 권장 (일부는 44px 미만 요소 존재 → 개선 필요)

### 6.4 뷰포트

- `100vh` 대신 `100dvh`(동적 뷰포트 높이) 사용
- `<meta name="viewport" content="width=device-width, initial-scale=1.0">`
- `user-scalable=no` 또는 `maximum-scale` 제한은 적용하지 않음 (사용자 확대/축소 보장)
- `touch-action: manipulation`으로 모바일 더블탭 줌 지연 방지 권장

### 6.5 검색 박스 모바일

- 모바일: 전체 너비(`width: 100%`), 고정 너비(`200px`) 제거
- 데스크톱: 사이드바 내에 통합, 사이드바 너비에 맞춰 유동적 확장

---

## 7. 애니메이션 (Animation)

### 7.1 모션 원칙

1. **목적 지향 모션**: 모든 애니메이션은 명확한 목적이 있어야 함. 장식용 모션(무한 루프 스피너 등)은 금지.
2. **공간 연속성**: 요소가 나타날 때/사라질 때는 실제 위치에서 시작/끝나야 함 (화면 밖 이동 금지).
3. **시간 연속성**: 한 번에 한 가지 굵은 모션만 재생. `motionLock` 큐로 동시 애니메이션 방지.
4. **비례 응답**: 사용자 입력에 대한 모션 응답은 입력 크기와 비례.
5. **한 번의 조율된 드러남**: 페이지 로드 시 하나의 오케스트레이션된 reveal만 허용.
6. **`prefers-reduced-motion` 준수**: 동작 감소 선호 시 모든 애니메이션/트랜지션 비활성화.

### 7.2 모션 토큰 (animations.css)

| 토큰 | 값 | 용도 |
|------|-----|------|
| `--anim-duration-fast` | `150ms` | 호버 효과 |
| `--anim-duration-normal` | `200ms` | 토스트, 다이얼로그, 즐겨찾기 |
| `--anim-duration-slow` | `250ms` | 카드 입장, 드래그앤드롭 |
| `--anim-duration-slower` | `300ms` | 3D 플립 열기, 테마 토글 |
| `--anim-duration-slowest` | `350ms` | 3D 플립 닫기 |
| `--ease-entrance` | `cubic-bezier(0.23, 1, 0.32, 1)` | 카드 입장, 토스트 입장 |
| `--ease-hinge` | `cubic-bezier(0.45, 0, 0.55, 1)` | 힌지(플립) |
| `--ease-bounce` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 스타 채움, 시트 팬아웃 |
| `--ease-smooth` | `cubic-bezier(0.4, 0, 0.2, 1)` | 일반 전환 |
| `--sheet-fan-delay` | `40ms` | 폴더 내 파일 시트 순차 지연 |

### 7.3 주요 애니메이션 카탈로그

| # | 애니메이션 | 키프레임/클래스 | 트리거 | 지속시간 | 이징 | 지연 |
|---|-----------|----------------|--------|----------|------|------|
| 1 | 카드 입장 | `cardEnter`, `.card-enter` | `staggerEnter()` | 250ms | ease-entrance | 인덱스 × 60ms |
| 2 | 3D 플립 열기 | `flipOpen`/`flipOpenBack`, `.is-flipping` | `flipCard(true)` | 300ms | ease-hinge | 없음 |
| 3 | 3D 플립 닫기 | `flipClose`/`flipCloseBack`, `.is-flipping.close` | `flipCard(false)` | 350ms | ease-hinge | 없음 |
| 4 | 시트 팬아웃 인 | `sheetFanIn`, `.sheet-fan-in` | `fanSheets(true)` | 200ms | ease-bounce | 인덱스 × 40ms |
| 5 | 시트 팬아웃 아웃 | `sheetFanOut`, `.sheet-fan-out` | `fanSheets(false)` | 200ms | ease-smooth | 인덱스 × 40ms |
| 6 | 토스트 입장 | `toastSlideIn`, `.toast-enter` | `showToast()` | 200ms | ease-entrance | 없음 |
| 7 | 토스트 퇴장 | `toastSlideOut`, `.toast-exit` | `showTimeout()` | 200ms | ease-smooth | 없음 |
| 8 | 다이얼로그 입장 | `dialogScaleFadeIn`, `.dialog-enter` | `openDialog()` | 200ms | ease-smooth | 없음 |
| 9 | 다이얼로그 퇴장 | `dialogScaleFadeOut`, `.dialog-exit` | `closeDialog()` | 200ms | ease-smooth | 없음 |
| 10 | 드래그 리프트 | `.is-dragging` | `setupDragVisual()` | 실시간 | - | 없음 |
| 11 | 드롭오버 | `.drag-over` | `setDragOver()` | 150ms | ease-smooth | 없음 |
| 12 | 카드 정렬 | `.grid-sort` | `sortCards()` | 250ms/200ms | ease-smooth/ease | 없음 |
| 13 | 스타 채움 | `starFill`, `.toggling` | `toggleFavorite()` | 200ms | ease-bounce | 없음 |
| 14 | 테마 회전 | `themeRotate`, `.toggling` | `toggleTheme()` | 300ms | ease-smooth | 없음 |
| 15 | 호버 리프트 | `.gf-root:hover` | 마우스 호버 | 150-200ms | ease-smooth | 없음 |

### 7.4 축소 모션 정책 (`prefers-reduced-motion: reduce`)

- 모든 애니메이션/트랜지션 지속 시간을 `0.01ms`로 단축
- `.card-enter`, `.is-flipping`, `.sheet-fan-*`, `.toast-enter/exit`, `.dialog-enter/exit`, `.btn-favorite.toggling`, `.btn-theme.toggling`에 `animation: none !important` 적용
- `.is-dragging`에 `transform: none !important`, `box-shadow: none !important`
- `.grid-sort`에 `transition: none !important`
- `scroll-behavior: auto !important`
- JavaScript에서 `motionEnabled()`로 분기, 축소 모션 시 즉시 최종 상태 적용
- 런타임 설정 변경 시(`matchMedia 'change'` 이벤트) 실행 중인 애니메이션 정리

### 7.5 애니메이션 제어 로직 (animation.js)

- `motionLock`: 동시 애니메이션 큐잉, 순차 실행
- `animateClass(el, className, durationMs)`: 클래스 부여 + `animationend`/`transitionend` 대기 + 타임아웃 안전 장치
- `staggerEnter(cards, { delay, duration })`: 카드 입장 스태거
- `flipCard(card, open)`: 3D 플립 열기/닫기
- `fanSheets(container, show)`: 파일 시트 부채꼴 표시/숨김
- `showToast(msg, kind, duration)`: 토스트 표시 (기본 3000ms)
- `openDialog(el)` / `closeDialog(el)`: 다이얼로그 표시/숨김
- `setupDragVisual(card)` / `setDragOver(el, over)`: 드래그앤드롭 시각
- `sortCards(cards, newOrder)`: 카드 정렬 애니메이션
- `toggleFavorite(btn)`: 즐겨찾기 스타 채움
- `toggleTheme(btn)`: 테마 토글 회전

---

## 8. 생성/수정 파일 목록 (Files Created/Modified)

### 8.1 정적 에셋 (public/)

| 파일 | 설명 |
|------|------|
| `public/index.html` | 메인 페이지 (사이드바, 툴바, 그리드, 뷰어 오버레이, 다이얼로그 오버레이) |
| `public/app.js` | 클라이언트 애플리케이션 로직 (상태, 데이터 페칭, 뷰어 제어) |
| `public/app.v2.js` | 구 버전 애플리케이션 로직 (호환성 유지) |
| `public/animation.js` | 애니메이션 제어 헬퍼 (motionLock, animateClass, 모든 모션 함수) |
| `public/animations.css` | 키프레임, 모션 토큰, reduced-motion CSS |
| `public/design-tokens.css` | HSL 디자인 토큰 (색상/타이포/간격/반경/그림자/글래스/모션/컴포넌트 토큰) |
| `public/style.css` | 전역 스타일, 컴포넌트 트랜지션, 호버/버튼/입력 필드 스타일 |
| `public/motion-design.css` | 모션 디자인 스타일 |
| `public/micro-interactions.css` | 마이크로 인터랙션 스타일 |
| `public/components-cards.css` | 카드 컴포넌트 트랜지션, 스켈레톤, 스피너 |
| `public/RESPONSIVE_IMPROVEMENTS.css` | 반응형 개선 스타일 |

### 8.2 컴포넌트 템플릿 (public/components/)

| 파일 | 설명 |
|------|------|
| `public/components/viewer.html` | 문서 뷰어 모달 |
| `public/components/toast.html` | 토스트 알림 |
| `public/components/tags.html` | 태그/배지 |
| `public/components/search.html` | 검색 박스 |
| `public/components/recent-docs.html` | 최근 문서 목록 |
| `public/components/keyboard-shortcuts.html` | 단축키 도움말 모달 |
| `public/components/favorite.html` | 즐겨찾기 스타 버튼 |
| `public/components/dialog.html` | 확인 다이얼로그 |
| `public/components/card.html` | 문서 카드 템플릿 |
| `public/components/breadcrumb.html` | 브레드크럼 |

### 8.3 서버 소스 (src/)

| 파일 | 설명 |
|------|------|
| `src/server.js` | Express 앱 진입점 및 라우팅 |
| `src/data/documents.json` | 문서 데이터 |
| `src/data/tags.json` | 태그 데이터 |
| `src/data/favorites.json` | 즐겨찾기 데이터 |
| `src/data/store.js` | 데이터 스토어 |
| `src/data/access-log.json` | 접근 로그 |

### 8.4 문서 (문서 파일)

| 파일 | 설명 |
|------|------|
| `DESIGN_SYSTEM.md` | 디자인 시스템 정의 (색상, 타이포, 간격, 반경, 그림자, 글래스, 컴포넌트, 애니메이션, 접근성) |
| `01_architecture.md` | 웹 서버 아키텍처 설계 |
| `02_frontend-ui.md` | 프런트엔드 UI 설계 |
| `03_backend-api.md` | 백엔드 API 명세 |
| `04_search-indexing.md` | 검색 인덱싱 설계 |
| `COMPONENT_ARCHITECTURE.md` | 컴포넌트 아키텍처 (Atomic Design) |
| `PRODUCT_REQUIREMENTS.md` | 제품 요구사항 (PRD) |
| `PROJECT_MANAGEMENT.md` | 프로젝트 관리 |
| `API_DOCS.md` | API 문서 |
| `USER_GUIDE.md` | 사용자 가이드 |
| `DEPLOYMENT.md` | 배포 가이드 |
| `CONTRIBUTING.md` | 기여 가이드 |
| `ACCESSIBILITY_REQUIREMENTS.md` | 접근성 요구사항 |
| `ACCESSIBILITY_AUDIT.md` | 접근성 감사 |
| `ACCESSIBILITY_AUDIT_REPORT.md` | 접근성 감사 보고서 (WCAG 2.1 AA) |
| `ACCESSIBILITY_TEST_PLAN.md` | 접근성 테스트 계획 |
| `MOBILE_RESPONSIVE.md` | 모바일 반응형 설계 |
| `MOTION_DOCUMENTATION.md` | 모션/애니메이션 문서화 |
| `PERFORMANCE.md` | 성능 가이드 |
| `PERFORMANCE_OPTIMIZATION.md` | 성능 최적화 |
| `PERFORMANCE_TEST_PLAN.md` | 성능 테스트 계획 |
| `INTERACTION_DESIGN.md` | 인터랙션 디자인 |
| `UX_DESIGN.md` | UX 디자인 |
| `VISUAL_HIERARCHY.md` | 시각적 계층 구조 |
| `CROSS_BROWSER_TEST_PLAN.md` | 크로스 브라우저 테스트 계획 |
| `TEST_PLAN.md` | 테스트 계획 |
| `TESTING.md` | 테스트 가이드 |
| `INTEGRATION_TEST_PLAN.md` | 통합 테스트 계획 |
| `SECURITY.md` | 보안 문서 |
| `SECURITY_REQUIREMENTS.md` | 보안 요구사항 |
| `README.md` | 프로젝트 README |
| `INDEX.md` | 인덱스 문서 |

### 8.5 인프라/배포

| 파일 | 설명 |
|------|------|
| `package.json` | npm 의존성 및 스크립트 (start, dev, lint) |
| `package-lock.json` | 잠금 파일 |
| `.eslintrc.json` | ESLint 설정 |
| `.env.example` | 환경 변수 예시 |
| `.gitignore` | Git 무시 파일 |
| `Dockerfile` | 컨테이너 정의 (미사용) |
| `docker-compose.yml` | 컴포즈 정의 (미사용) |
| `nginx.conf` | nginx 설정 |
| `healthcheck.sh` | 헬스체크 스크립트 |
| `.github/workflows/deploy.yml` | 배포 워크플로 |

---

## 9. 실행 방법 (How to Run)

### 9.1 전제 조건

- Node.js v24.20.0 이상이 설치되어 있어야 함
- Docker는 미설치 (로컬 Node.js 프로세스로 직접 실행)

### 9.2 설치 및 실행

```powershell
# 웹 서버 프로젝트 디렉토리로 이동
Set-Location -LiteralPath "C:\work\openrouter\web_server"

# 의존성 설치
npm install

# 서버 시작
npm start
# 또는
node src/server.js
```

정상 시작 시 콘솔에 다음과 같이 출력된다:
```
Server running at http://localhost:3000
```

### 9.3 접속 URL

| 경로 | 설명 |
|------|------|
| `http://localhost:3000/` | 대시보드 (문서 목록) |
| `http://localhost:3000/health` | 헬스체크 |
| `http://localhost:3000/documents?path=...` | 특정 폴더 문서 목록 JSON |
| `http://localhost:3000/view?file=...` | 마크다운 파일 뷰어 |
| `http://localhost:3000/api/search?q=...` | 문서 내용 검색 API |

### 9.4 종료

콘솔에서 `Ctrl + C`를 누르면 서버가 종료된다.

### 9.5 린트 실행

```powershell
npm run lint
```

### 9.6 환경 변수

`.env.example`을 참조해 `.env` 파일을 생성하고 필요한 환경 변수를 설정한다.

---

## 10. 향후 개선 사항 (Future Improvements)

### 10.1 접근성 개선 (P0 - 우선순위 높음)

1. **텍스트 대비 개선**: 텍스트-muted/secondary/accent의 대비 비율을 4.5:1 이상으로 확보 (style.css의 HSL 값 조정)
2. **확인 다이얼로그 포커스 트랩**: `confirmDialog`에 뷰어 오버레이 수준의 포커스 트랩 추가
3. **단축키 입력 필드 제외**: `?` 키 핸들러가 입력 필드 포커스 시에만 작동하도록 `isInputFocused()` 체크 추가
4. **드래그 앤 드롭 키보드 대안**: 키보드 정렬/이동 단축키(예: Ctrl+Shift+↑/↓) 추가
5. **터치 타겟 크기 확대**: theme-toggle(40×40), view-btn(32px), pagination(36×36), gf-btn(40×40), star-btn(40×40), card-star(32×32)를 최소 44×44px로 확대
6. **ARIA 역할/값 수정**: 카드 `aria-expanded` 상태 토글, `copyBtn`에 `role="checkbox"` 추가, `dialog-overlay`에 `aria-labelledby` 추가, `theme-toggle`에 `aria-pressed` 추가

### 10.2 성능 개선

1. `app.js`에서 `getBoundingClientRect()`를 카드 생성 시 한 번만 계산하도록 수정 (레이아웃 스래싱 방지)
2. `mousemove` 핸들러에 `{ passive: true }` 추가
3. `will-change: transform` 상시 적용 제거, 상호작용 시 동적 추가/제거
4. `backdrop-filter` blur 반경 축소 및 스크롤 시 간소화
5. 정적 자산에 gzip/brotli 압축 및 캐시 헤더 적용
6. 이미지 추가 시 WebP/AVIF + `loading="lazy"` 적용
7. Lighthouse 점검: LCP ≤ 2.5s, CLS ≤ 0.1, INP ≤ 200ms

### 10.3 기능 확장 (PRD 릴리즈 계획 기준)

| 릴리즈 | 포함 내용 | 우선순위 |
|--------|----------|----------|
| v1.0 (핫픽스) | Bug-01: 닫힌 카드 파일/폴더명 가시성 | P0 |
| v1.1 | FEAT-01 브레드크럼, FEAT-02 검색, FEAT-03 최근 문서, FEAT-11 키보드 단축키, FEAT-12 테마 토글 | P1 |
| v1.2 | FEAT-04 미리보기, FEAT-06 뷰 토글, FEAT-07 즐겨찾기, FEAT-13 정렬 | P1 |
| v1.3 | FEAT-05 드래그 재정렬, FEAT-08 빠른 작업, FEAT-09 태그, FEAT-10 내보내기, FEAT-14 페이징, FEAT-15 Undo/Redo | P1 |

### 10.4 아키텍처 확장

- 정적 사이트 생성기(SSG) 방식으로 마크다운을 미리 HTML로 빌드하여 배포
- 인증/인가 기능 추가 (특정 문서 접근 제한)
- 검색 엔진 대체 (Lunr.js 등 클라이언트 측 검색 도입)
- 다크 모드 지원 및 반응형 UI 개선 (이미 부분 구현됨)
- 서비스 워커 도입으로 오프라인/느린 네트워크 대응
- 웹 폰트 로딩 최적화 (현재 시스템 폰트 사용 중)

### 10.5 테스트 및 모니터링

- 테스트 프레임워크 도입 (현재는 수동 테스트 중심, `package.json`에 테스트 스크립트 없음)
- `web-vitals` 스크립트 추가로 실제 사용자 모니터링(RUM) 수행
- 정기적인 Lighthouse 감사 실행 및 회귀 방지
- 크로스 브라우저 테스트 (Chrome/Edge, Firefox, Safari, 모바일 Safari)
- 축소 모션 테스트 자동화

---

## 부록: 주요 문서 참조

- `DESIGN_SYSTEM.md` — 디자인 시스템 전체 정의
- `COMPONENT_ARCHITECTURE.md` — 컴포넌트 아키텍처 및 API
- `MOTION_DOCUMENTATION.md` — 모션/애니메이션 카탈로그 및 축소 모션 정책
- `MOBILE_RESPONSIVE.md` — 모바일 우선 반응형 설계
- `ACCESSIBILITY_AUDIT_REPORT.md` — WCAG 2.1 AA 감사 보고서
- `ACCESSIBILITY_REQUIREMENTS.md` — 접근성 요구사항
- `PERFORMANCE.md` — 성능 가이드 및 Core Web Vitals 목표
- `PRODUCT_REQUIREMENTS.md` — 제품 요구사항 (PRD) 및 릴리즈 계획
- `01_architecture.md` — 아키텍처 설계 및 엔드포인트 명세
