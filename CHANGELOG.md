# Changelog

모든 주목할 만한 변경 사항은 이 파일에 기록됩니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 따릅니다.
이 프로젝트는 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## [Unreleased]

### Added
- NVIDIA API LLM 수집 웹 서버 재구축 (`web_server/`, 포트 3001)
  - `POST /api/collect` 등 수동 수집 + `node-cron` 정기 수집 (기본 매시간, `NVIDIA_CRON` 환경변수로 변경, `off`로 비활성화)
  - 제목 기준 중복 수집 방지 (HTML 엔티티 디코딩 후 정규화)
  - `doc-manager.js` — 경로 탐색 차단, HTML 엔티티 디코딩, 파일명 sanitize
  - `nvidia-fetcher.js` — NVIDIA 개발자 블로그/Nemotron 페이지에서 LLM 관련 글 수집
  - `/ndvia` 뷰어 (다크 테마 SPA, marked 서버 렌더링)
  - `node --test` 기반 테스트 43개 전부 통과 (`npm test`)

### Changed
- 프로젝트 폴더 구조 정리 및 문서 경로 변경
  - `doc/개발가이드/01_기본_사용_가이드.md` -> `doc/01_기본_사용_가이드.md`
  - `open_router/doc/01_apikey.md` -> `open_router/01_apikey.md`
  - `open_router/doc/02_aistudiokey.md` -> `open_router/02_aistudiokey.md`
  - `study/01_skill_claude/` 하위 문서들 -> `study/` 루트로 이동
  - `timelaps/doc/01_할일.md` -> `timelaps/01_할일.md`
  - `web_server/doc/` 하위 문서들 -> `web_server/` 루트로 이동
- 학습 문서(`study/`)와 실습 코드(`practice/`) 분리
  - `study/01_분석_21st-mcp/` 내 Next.js 실습 프로젝트를 `practice/21st-mcp/`로 이관
  - 분석 문서(`study/01_분석_21st-mcp.md`)는 `study/`에 유지
  - `practice/index.md`, `practice/21st-mcp/index.md` 추가
- 중복/빈 폴더 정리
  - 루트 `01_분석_21st-mcp/`, `01_分析_21st-mcp/`, `01_skill_claude/`(빈 폴더) 제거
  - `study/01_分析_21st-mcp/`(중국어 변형 중복) 제거
  - `.next/` 빌드 캐시 및 `*.tsbuildinfo` git 추적 제외 (`.gitignore` 추가)

### Added
- `AGENTS.md` — 에이전트 작업 규칙 추가
  - agent-browser는 항상 `--headed` 모드(사용자 표시)로 실행 (0번 섹션)
- 각 디렉터리별 `index.md` 문서 추가 및 링크 연결
  - `index.md` (최상위 루트 인덱스)
  - `doc/index.md`
  - `open_router/index.md`
  - `study/index.md`
  - `timelaps/index.md`
  - `web_server/index.md`
- OpenRouter 서비스 분석 문서 5개 추가
  - `study/01_분석_claude-mem.md` — Claude-Mem (1위)
  - `study/01_분석_freellmapi.md` — FreeLLAMAPI (2위)
  - `study/01_분석_claude-code-setup.md` — Claude Code Setup (3위)
  - `study/01_분석_elephant-goldfish.md` — Elephant-Goldfish Model (4위)

## [1.0.0] - 2026-12-05

### Added
- **학습 문서 뷰어 전면 개편** — "조용한 독서실" 테마로 완전 재설계
  - UI: Pretendard + Noto Serif KR, 3단 레이아웃(탐색/본문/메모), 다크모드, 반응형
  - 기능: 문서 목록/검색/필터/정렬, 3단 뷰어(ToC/본문/메모), 완료 토글, 진도율, 메모/체크리스트 localStorage, ToC 자동 생성, 코드 블록 복사
  - 히어로 페이지: 편집형 독서대 미리보기, 실시간 문서 카운트(30초 갱신), 다크모드 동기화
- **백엔드 통합** — 문서 뷰어 API + NVIDIA 수집 기능 공존
  - `document-routes.js`: `/api/documents`, `/api/view`, `/api/search`, `/api/tags`, `/api/recent`, `/api/favorites`
  - `server.js`: PORT 3000, CORS 조건부, 관리 토큰 인증, Vercel 서버리스 호환(`module.exports = app`)
  - 보안: 경로 탐색/심볼릭 링크 차단, 파일 크기 2MB 제한, 확장자 검증
- **QA 자동화** — `node:test` 기반 59개 계약 테스트 (`ui-contract`, `deployment-contract`, `nvidia-fetcher`, `doc-manager`)
- **배포 설정** — Vercel 프로덕션 배포 완료 (https://openrouter-ten-sooty.vercel.app/)
  - `vercel.json`: `includeFiles`로 `study/**`, `open_router/**` 포함, 캐시 정책 합리화
  - 루트 `package.json`: `npm start/test/lint` → `web_server` 기준 실행
  - CI: GitHub Actions master/main 브랜치, Node 20, web_server 경로 캐시
  - `.gitignore`: 공개 사본 `.mcp.json`, `.env*`, `*.tsbuildinfo` 제외
- **보안/접근성** — WCAG AA 대비 충족, DOMPurify XSS 방지, 관리 토큰 인증, 터치 타겟 ≥44px, 다크모드 0.3s 트랜지션
- **검색 UX** — 실시간 검색(300ms 디바운스), 검색어 하이라이트(`<mark>`), 현재 검색어 상태 관리
- **히어로 페이지** — 실시간 문서 카운트(30초 갱신), 스토리지 이벤트 감지, 수동 새로고침 버튼, 다크모드 동기화

### Changed
- 루트 `package.json` 스크립트: `web_server` 접두사 추가 (`npm --prefix web_server ...`)
- `vercel.json`: `includeFiles` 추가, 캐시 정책 변경(HTML/JS/CSS/MD/JSON → `max-age=0, must-revalidate`)
- CI: 브랜치 `main` → `master/main`, Node 18 → 20, 캐시 경로 `web_server/package-lock.json`
- 색상 토큰: muted/ink-soft 밝기 조정으로 WCAG AA 대비 충족(라이트/다크 모두)

### Fixed
- 공개 `public/docs/.../.mcp.json` 및 `tsconfig.tsbuildinfo` 제거
- 루트 `npm start` 경로 오류(`src/server.js` → `web_server`)
- CORS 와일드카드 → 조건부(`CORS_ORIGIN` 환경변수)
- 문서 뷰어 API 상실(NVIDIA 서버로 교체됨) 복구
- XSS 취약점: `marked` → `DOMPurify.sanitize(marked.parse())` 폴백
- 터치 타겟 크기 44px 미만 버튼 전체 수정

### Security
- 관리 API(`POST /api/collect`, `DELETE /api/docs/:filename`) 토큰 인증 필수(Vercel 환경)
- 경로 탐색/심볼릭 링크/파일 크기/확장자 검증으로 서버 사이드 보호
- 공개 정적 파일에서 `.env`, `.mcp.json`, `*.tsbuildinfo` 제외

## [0.9.0] - 2026-12-04

### Added
- NVIDIA API LLM 수집 웹 서버 재구축 (`web_server/`, 포트 3001)
  - `POST /api/collect` 등 수동 수집 + `node-cron` 정기 수집 (기본 매시간, `NVIDIA_CRON` 환경변수로 변경, `off`로 비활성화)
  - 제목 기준 중복 수집 방지 (HTML 엔티티 디코딩 후 정규화)
  - `doc-manager.js` — 경로 탐색 차단, HTML 엔티티 디코딩, 파일명 sanitize
  - `nvidia-fetcher.js` — NVIDIA 개발자 블로그/Nemotron 페이지에서 LLM 관련 글 수집
  - `/ndvia` 뷰어 (다크 테마 SPA, marked 서버 렌더링)
  - `node --test` 기반 테스트 43개 전부 통과 (`npm test`)

### Changed
- 프로젝트 폴더 구조 정리 및 문서 경로 변경
  - `doc/개발가이드/01_기본_사용_가이드.md` -> `doc/01_기본_사용_가이드.md`
  - `open_router/doc/01_apikey.md` -> `open_router/01_apikey.md`
  - `open_router/doc/02_aistudiokey.md` -> `open_router/02_aistudiokey.md`
  - `study/01_skill_claude/` 하위 문서들 -> `study/` 루트로 이동
  - `timelaps/doc/01_할일.md` -> `timelaps/01_할일.md`
  - `web_server/doc/` 하위 문서들 -> `web_server/` 루트로 이동
- 학습 문서(`study/`)와 실습 코드(`practice/`) 분리
  - `study/01_분석_21st-mcp/` 내 Next.js 실습 프로젝트를 `practice/21st-mcp/`로 이관
  - 분석 문서(`study/01_분석_21st-mcp.md`)는 `study/`에 유지
  - `practice/index.md`, `practice/21st-mcp/index.md` 추가
- 중복/빈 폴더 정리
  - 루트 `01_분석_21st-mcp/`, `01_分析_21st-mcp/`, `01_skill_claude/`(빈 폴더) 제거
  - `study/01_分析_21st-mcp/`(중국어 변형 중복) 제거
  - `.next/` 빌드 캐시 및 `*.tsbuildinfo` git 추적 제외 (`.gitignore` 추가)

### Added
- `AGENTS.md` — 에이전트 작업 규칙 추가
  - agent-browser는 항상 `--headed` 모드(사용자 표시)로 실행 (0번 섹션)
- 각 디렉터리별 `index.md` 문서 추가 및 링크 연결
  - `index.md` (최상위 루트 인덱스)
  - `doc/index.md`
  - `open_router/index.md`
  - `study/index.md`
  - `timelaps/index.md`
  - `web_server/index.md`
- OpenRouter 서비스 분석 문서 5개 추가
  - `study/01_분석_claude-mem.md` — Claude-Mem (1위)
  - `study/01_분석_freellmapi.md` — FreeLLAMAPI (2위)
  - `study/01_분석_claude-code-setup.md` — Claude Code Setup (3위)
  - `study/01_분석_elephant-goldfish.md` — Elephant-Goldfish Model (4위)
  - `study/01_분석_21st-mcp.md` — 21st.dev MCP (5위)
- 웹 서버 구축 (`web_server/`)
  - `src/server.js` — Express 백엔드 (문서 목록/뷰어/검색 API)
  - `public/index.html` — 다크 테마 문서 뷰어 UI
  - `public/style.css` — 스타일시트
  - `public/app.js` — 프론트엔드 로직
  - `01_architecture.md` — 시스템 아키텍처 설계
  - `02_frontend-ui.md` — 프론트엔드 UI 설계
  - `03_backend-api.md` — 백엔드 API 설계
  - `04_search-indexing.md` — 검색/인덱싱 설계
- 개발 가이드 문서 추가
  - `doc/01_기본_사용_가이드.md` — Git 사용 가이드
- `.gitignore` 추가 (node_modules, .env 제외)

### Changed
- `open_router/doc/01_apikey.md` — OpenRouter API 키 마스킹 처리
- `open_router/doc/02_aistudiokey.md` — Gemini API 키 마스킹 처리
- `study/01_skill_claude/01_분석_claude-mem.md` — OpenRouter API 키 마스킹 처리

### Security
- 민감 정보(API 키, 토큰) 커밋에서 제외 및 마스킹 처리

## [1.0.0] - 2026-11-21

### Added
- 초기 커밋: OpenRouter 스터디 문서 및 웹 서버
- GitHub 저장소 연결: https://github.com/rock8181/open_router.git

---

## 웹 서버 실행 방법

```powershell
# 의존성 설치
cd web_server
npm install

# 서버 실행
node src/server.js
```

접속: `http://localhost:3000`
