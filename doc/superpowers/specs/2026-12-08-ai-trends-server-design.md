# AI 트렌드 서버 (ai-trends-server) 설계

- 날짜: 2026-12-08
- 상태: 승인됨 (사용자가 질문 옵트아웃을 선언해 추천안으로 진행)
- 위치: `C:\work\openrouter\ai-trends-server\` (새 독립 서버)
- 포트: 5001

## 1. 의도 (Intent)

최신 AI 기술 동향(뉴스, 논문, 커뮤니티, 주요 랩 블로그)을 주기적으로 수집해 한 곳에서 조회할 수 있는 개인용 웹서버를 만든다. `.env`의 키를 서버에서만 사용하고, 모바일에서도 쓸 수 있어야 하며, ego-browser로 실제 브라우저 검증을 한다.

사용자가 원하는 것:
- 5001 포트에서 도는 웹서버
- 최신 AI 기술을 주기적으로 조회(수집)
- `.env` 키 값 활용
- 기획 → 설계 → 구현 → 검증을 병렬/애자일로, 30 스프린트 점진 고도화

## 2. 목표 / 비목표 / 안티골

### 목표
- 다중 소스 수집: SerpAPI Google News, Hacker News, arXiv, RSS(주요 AI 랩·NVIDIA 등)
- 주기 수집(node-cron) + 수동 수집 트리거
- 중복 제거, 메타데이터 저장, 목록·검색·필터 API
- 모바일 퍼스트 대시보드 (다크 모드, 태그 필터)
- LLM 요약·자동 태그 (OpenRouter 키, 선택 기능)
- 단위/통합 테스트 + 실제 브라우저 검증

### 비목표
- 다중 사용자 계정/결제/권한 체계
- 실시간 스트리밍 수집
- 기존 `web_server`의 동작 변경 (건드리지 않는다)

### 안티골 (기술적으로 동작해도 실패)
- API 키가 클라이언트에 노출됨
- 수집이 조용히 멈춰도 알 수 없음
- 모바일에서 사용 불가

## 3. 접근 비교

| 접근 | 장점 | 단점 |
|---|---|---|
| A. 기존 `web_server` 확장 | 기존 수집기·cron·LLM 재사용, 즉시 시작 | 배포본과 결합, 30 스프린트 진화 시 기존 사이트 리스크 |
| B. 새 독립 Express 서버 (선택) | 완전 격리, 5001 전용, 자유로운 진화 | 일부 코드 중복 |
| C. 정적 사이트 + CI 수집 | 서버 불필요 | 실시간성·수동 트리거·LLM 요약 불가 |

**선택: B.** 사용자가 "새 독립 서버로"를 선택. 기존 `web_server`는 그대로 두고 `ai-trends-server/`에 독립 구축한다.

## 4. 아키텍처

```
ai-trends-server/
  package.json            # express, node-cron, dotenv (dev: eslint)
  .env.example            # 키 이름만 (실제 값 없음)
  src/
    server.js             # 부트스트랩 (PORT=5001 기본)
    app.js                # createApp() - 테스트 가능한 Express 앱
    config.js             # 루트 .env 로드, 포트/cron/토큰 설정
    store.js              # JSON 영속 저장 + 중복 제거 + 원자적 쓰기
    scheduler.js          # node-cron 등록
    sources/
      index.js            # 소스 레지스트리
      serpapi-news.js     # Google News (SERPAPI_KEY)
      hackernews.js       # HN Algolia API (키 불필요)
      arxiv.js            # arXiv API (키 불필요)
      rss.js              # AI 랩/기업 블로그 RSS
    llm.js                # OpenRouter 요약·태그 (선택)
    routes/
      items.js            # /api/items, /api/items/:id
      collect.js          # /api/collect, /api/status, /api/sources
  public/
    index.html            # 모바일 퍼스트 대시보드
    app.js
    style.css
  data/
    items.json            # 수집 데이터 (gitignore)
  test/
```

### 핵심 결정
- **런타임**: Node.js + Express 4 (레포 기존 스택과 동일)
- **환경변수**: 루트 `C:\work\openrouter\.env`를 dotenv로 로드. 키는 서버 프로세스에서만 사용.
  - 사용 키: `SERPAPI_KEY`(또는 `serpapi_key`), `open_router_key`(LLM 요약)
  - 무키 소스: Hacker News, arXiv, RSS
- **저장**: `data/items.json` (원자적 쓰기: tmp 파일 → rename). 데이터가 커지면 이후 스프린트에서 SQLite 검토.
- **정규화 스키마**: `{ id, title, url, summary, source, publishedAt, tags[], collectedAt, read, bookmarked }`
- **중복 제거**: URL 정규화 해시 기반 id
- **스케줄**: 기본 `0 */6 * * *` (6시간), `COLLECT_CRON`으로 조정, `off` 지원
- **API**:
  - `GET /api/health`
  - `GET /api/items?q=&source=&tag=&limit=&offset=`
  - `GET /api/items/:id`
  - `POST /api/collect` (ADMIN_TOKEN 보호)
  - `GET /api/status`, `GET /api/sources`
  - `POST /api/items/:id/summarize` (S15에서 추가)
- **보안**: ADMIN_TOKEN 기반 관리자 보호, 레이트 리밋(이후 스프린트), 클라이언트에 키 미노출, CORS는 로컬 기본.
- **UI**: 정적 HTML/CSS/JS, 모바일 퍼스트, 다크 모드, 카드 리스트, 태그 필터, 검색.

## 5. 30 스프린트 로드맵 (애자일)

각 스프린트 = 1개 증분: 구현 → 테스트 → ego-browser 검증 → 커밋 → 회고 기록.

| 스프린트 | 증분 |
|---|---|
| S1 | 서버 골격: 5001 포트, /api/health, 정적 셸 |
| S2 | 저장소: items.json, 정규화 스키마, 중복 제거, 원자적 쓰기 |
| S3 | Hacker News 수집 소스 |
| S4 | arXiv 수집 소스 |
| S5 | RSS 수집 소스 (AI 랩·NVIDIA 블로그) |
| S6 | SerpAPI Google News 수집 소스 |
| S7 | 스케줄러 + 수동 수집 API |
| S8 | 목록·필터 API |
| S9 | 상세·검색 API |
| S10 | 대시보드 UI 기본 (카드 리스트) |
| S11 | 모바일 레이아웃·반응형 |
| S12 | 다크 모드 |
| S13 | 태그 필터 |
| S14 | 읽음/북마크 (localStorage) |
| S15 | LLM 요약 (OpenRouter) |
| S16 | 자동 태그 |
| S17 | 검색 UX 개선 |
| S18 | 페이지네이션/무한 스크롤 |
| S19 | 상태·모니터링 페이지 |
| S20 | PWA 오프라인 |
| S21 | 알림 (웹훅) |
| S22 | 소스 확장 (GitHub Trending) |
| S23 | 소스 확장 (추가 랩 RSS·Product Hunt) |
| S24 | 성능: 캐시·인덱스 |
| S25 | 데이터 보존·정리 정책 |
| S26 | 보안 강화: rate limit, helmet, Zod 검증 |
| S27 | 접근성(a11y) 감사·수정 |
| S28 | E2E 자동 검증 스크립트 |
| S29 | 문서화·운영 가이드 |
| S30 | 최종 검증·회고·(선택) 배포 |

## 6. 검증 전략

- **단위/통합**: `node --test` (수집기 mock, 저장소, API)
- **API**: curl/Invoke-RestMethod로 엔드포인트 응답 확인
- **UI**: ego-browser 실제 브라우저 검증, 데스크톱 + 모바일 뷰포트
- **기능 체크리스트**: AGENTS.md의 14개 항목 준수
- 모든 항목 통과 후에만 커밋/푸시

## 7. 결정 사항 (Builder Check 반영)

- **ADMIN_TOKEN**: `127.0.0.1` 바인드(기본)에서는 `/api/collect`를 로컬 허용(개발 편의, `web_server`의 `requireAdmin`과 동일 정책). `HOST`를 외부로 열면 `ADMIN_TOKEN` 필수로 실패-클로즈. 대시보드 수집 버튼은 동일 출처 호출이며, 401 시 UI가 토큰을 입력받아 `sessionStorage`에만 보관 (번들에 토큰 미포함).
- **완료 정의(DoD)**: AGENTS.md의 14개 체크리스트는 기존 문서 뷰어 전용이므로, 이 프로젝트용 체크리스트를 `ai-trends-server/VERIFICATION_CHECKLIST.md`에 별도 작성 (수집기 mock 테스트, 저장소 중복 제거, API 응답, 모바일 뷰포트 UI, 콘솔 에러 0, 키 노출 없음 등). 각 스프린트는 이 체크리스트 통과 + 회고 기록을 DoD로 한다.
- **읽음/북마크**: S14는 localStorage만 구현 (인증 체계가 없으므로). 서버 스키마의 `read`/`bookmarked`는 미래 동기화용 예약 필드. 기기 간 동기화는 v1 비목표.
- **LLM**: 모델명은 `LLM_MODEL` env로 주입 (하드코딩 금지, 미설정 시 요약 API는 503 + 안내). 요약 기본 언어 한국어. 태그는 고정 택소노미(모델·논문·도구·뉴스·정책) + 소스 태그. S15는 온디맨드 요약, S16은 수집 시 자동 태그(1회 최대 20건 비용 캡, `AUTO_TAG=on`일 때만).
- **모바일 의미**: v1은 같은 LAN에서 `http://<PC-IP>:5001` 접속(HOST env로 개방, 기본 127.0.0.1). PWA 서비스워커는 보안 컨텍스트 제약상 데스크톱 localhost에서 검증하고, 모바일 UI는 ego-browser 모바일 뷰포트로 검증. TLS/터널은 S30 이후 선택.
- **모니터링**: `/api/status`에 소스별 lastRun/lastError/수집 건수. S19 모니터링 페이지, S21 웹훅 이벤트는 `collection_failed`, `source_error`, `zero_new_items`(옵션) 3종. "조용히 멈춤" 안티골은 status 타임스탬프 stale 표시 + 웹훅으로 검증.

## 8. 남은 열린 항목 (빌더 재량)

- SQLite 전환 시점: 데이터 1만 건 초과 또는 검색 성능 저하 시
- 외부 배포 여부: S30에서 결정 (Vercel 무료 플랜 재사용 가능)
- 알림 채널: 웹훅 기본, 텔레그램은 필요 시
