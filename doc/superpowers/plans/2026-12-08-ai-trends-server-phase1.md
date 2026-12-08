# ai-trends-server Phase 1 Implementation Plan (S1-S10)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Native 실행).

**Goal:** 5001 포트에서 도는 AI 기술 트렌드 수집·조회 웹서버 v1(수집 기반 + API + 모바일 대시보드).

**Architecture:** 독립 Express 앱. 소스 모듈이 정규화된 아이템을 반환하고, 수집 서비스가 소스별로 격리 실행해 JSON 저장소에 중복 제거 저장한다. node-cron이 주기 실행하며 REST API와 정적 대시보드가 이를 노출한다.

**Tech Stack:** Node.js 18+, Express 4, node-cron, dotenv, node:test.

**Spec:** `doc/superpowers/specs/2026-12-08-ai-trends-server-design.md`

> **실행 결과 (2026-12-09):** Task 1~10 완료. `npm test` 27/27, `npm run e2e` 10/10, ego-browser 데스크톱·모바일(390px) 실검증 통과. 상세 기록은 `doc/todo/daily/2026-12-09_AI트렌드서버_웹서버_구축.md`.

## Global Constraints

- 포트 기본값 5001 (`PORT` env로 변경)
- 루트 `.env` 사용: `SERPAPI_KEY`(또는 `serpapi_key`), `open_router_key`, `ADMIN_TOKEN`, `COLLECT_CRON`, `HOST`, `LLM_MODEL`
- 의존성은 express, node-cron, dotenv만 (개발: 없음). HTTP는 내장 fetch 사용
- API 키는 서버 프로세스에서만 사용, 응답/로그/클라이언트에 노출 금지
- 기존 `web_server/` 무변경
- UI 텍스트 한국어, 모바일 퍼스트
- 아이템 스키마: `{ id, title, url, summary, source, publishedAt, tags[], collectedAt, read, bookmarked }`
- 모든 스프린트 완료 조건: `node --test` 통과 + 실제 브라우저(ego-browser) 검증 + 회고 기록

## Review Focus

1. 한 소스의 네트워크 실패가 전체 수집을 죽이지 않는가 → Task 7 per-source isolation 테스트
2. 트래킹 쿼리·http/https 차이 등 URL 변형이 중복 저장을 만드는가 → Task 2 normalizeId 테스트
3. 수동 수집과 cron 동시 실행 시 items.json 데이터가 유실되는가 → Task 2 직렬 쓰기 테스트
4. 느린/거대한 외부 응답이 서버를 멈추는가 → Task 3-6 fetch timeout 테스트 (AbortSignal)
5. 좁은 모바일 화면에서 카드·필터·검색이 깨지지 않는가 → Task 10 ego-browser 모바일 뷰포트 검증

---

### Task 1: 프로젝트 스캐폴드 + health API (S1)

**Files:**
- Create: `ai-trends-server/package.json`, `src/config.js`, `src/app.js`, `src/server.js`, `test/health.test.js`, `.gitignore`, `.env.example`

**Interfaces:**
- Produces: `createApp({ store?, collector? }) -> express app`; `GET /api/health -> { status: 'ok', timestamp, uptime }`

- [ ] Step 1: 실패 테스트 작성 - `test/health.test.js`: app을 listen(0)으로 띄우고 fetch로 `/api/health` 호출, `status === 'ok'`와 timestamp 형식 확인
- [ ] Step 2: `node --test` 실행 → 모듈 없음으로 실패 확인
- [ ] Step 3: `src/config.js` (ROOT_ENV 경로 로드, port/host/cron/adminToken/llmModel export), `src/app.js` (createApp + /api/health + 정적 `public/`), `src/server.js` (listen + 스케줄러 시작) 구현
- [ ] Step 4: `node --test` 통과 확인
- [ ] Step 5: `PORT=5001 node src/server.js` 후 curl로 health 확인, 커밋

### Task 2: JSON 저장소 + 중복 제거 + 원자적 쓰기 (S2)

**Files:**
- Create: `src/store.js`, `test/store.test.js`

**Interfaces:**
- Produces: `createStore(filePath) -> { list({ q, source, tag, limit, offset }), get(id), upsertMany(items), stats() }`
- `makeId(url) -> 40자 hex(sha1)`; `normalizeUrl(url) -> string` (소문자 호스트, 트래킹 파라미터 제거, 후행 슬래시 정리)
- `upsertMany(items) -> { saved, skipped }` (URL id 기준 중복 제거)

- [ ] Step 1: 실패 테스트 - 중복 URL(트래킹 파라미터 변형 포함) 저장 시 1건만 남는지, list 필터/q 검색, 동시 upsert 2건 병렬 시 모두 보존되는지
- [ ] Step 2: `node --test` 실패 확인
- [ ] Step 3: 구현 - 메모리 캐시 + 쓰기 직렬화(promise chain) + tmp 파일 rename 원자 쓰기
- [ ] Step 4: 통과 확인, 커밋

### Task 3: Hacker News 소스 (S3)

**Files:**
- Create: `src/sources/hackernews.js`, `test/sources.test.js`

**Interfaces:**
- Produces: `parseHackerNews(json) -> items[]`; 모듈 export `{ name: 'hackernews', label, fetchItems }` (`https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&hitsPerPage=30`)

- [ ] Step 1: 실패 테스트 - fixture JSON 파싱: 외부 URL 없는 글 제외, title/url/publishedAt 매핑, 30초 timeout 옵션 확인
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: 통과 확인, 커밋

### Task 4: arXiv 소스 (S4)

**Files:**
- Create: `src/sources/arxiv.js`, `test/sources.test.js` (추가)

**Interfaces:**
- Produces: `parseArxiv(xml) -> items[]`; `{ name: 'arxiv', fetchItems }` (`http://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=20`)

- [ ] Step 1: 실패 테스트 - Atom XML fixture: entry 수, 제목 공백 정리, `<id>`→url, published 매핑
- [ ] Step 2: 실패 확인 → Step 3: 구현(정규식 파서, 엔티티 디코딩 공용 유틸) → Step 4: 통과 확인, 커밋

### Task 5: RSS 소스 (S5)

**Files:**
- Create: `src/sources/rss.js`, `src/sources/rss-feeds.js`, `test/sources.test.js` (추가)

**Interfaces:**
- Produces: `parseRss(xml, { source }) -> items[]`; `{ name: 'rss', fetchItems }` - `rss-feeds.js`의 피드 배열(NVIDIA, Hugging Face, Google AI 등)을 순회, 피드 1개 실패는 나머지를 막지 않음

- [ ] Step 1: 실패 테스트 - RSS fixture 파싱(item/link/title/pubDate/description CDATA), 피드 일부 실패 시 나머지 수집
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: 통과 확인, 커밋

### Task 6: SerpAPI Google News 소스 (S6)

**Files:**
- Create: `src/sources/serpapi-news.js`, `test/sources.test.js` (추가)

**Interfaces:**
- Produces: `parseSerpApiNews(json) -> items[]`; `{ name: 'serpapi-news', hasKey: () => Boolean, fetchItems }` - 키 없으면 `{ skipped: true, reason }` 반환 (에러 아님)

- [ ] Step 1: 실패 테스트 - fixture: news_results 매핑, 키 미설정 시 graceful skip
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: 통과 확인, 커밋

### Task 7: 수집 서비스 + 스케줄러 + 수집 API (S7)

**Files:**
- Create: `src/collector.js`, `src/scheduler.js`, `test/collector.test.js`
- Modify: `src/app.js` (POST /api/collect, GET /api/status, GET /api/sources)

**Interfaces:**
- Produces: `createCollector({ sources, store }) -> { run(), status() }`; `status()` → 소스별 `{ lastRun, lastError, lastCount }`
- `requireAdmin` 미들웨어: HOST가 localhost면 통과, 아니면 `ADMIN_TOKEN` Bearer 필수

- [ ] Step 1: 실패 테스트 - 소스 1개가 throw해도 다른 소스 결과가 저장되고 status에 lastError 기록되는지
- [ ] Step 2: 실패 확인 → Step 3: 구현 (병렬 Promise.allSettled, 중복 실행 가드) → Step 4: 통과 확인, 커밋

### Task 8: 목록·필터 API (S8)

**Files:**
- Create: `src/routes/items.js`, `test/api.test.js`
- Modify: `src/app.js`

**Interfaces:**
- Produces: `GET /api/items?q=&source=&tag=&limit=&offset= -> { count, total, items }` (기본 limit 20, 최대 100)

- [ ] Step 1: 실패 테스트 - 시드 데이터로 필터/검색/페이지네이션 조합 검증
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: 통과 확인, 커밋

### Task 9: 상세 API + 입력 검증 (S9)

**Files:**
- Modify: `src/routes/items.js`, `test/api.test.js`

**Interfaces:**
- Produces: `GET /api/items/:id -> item | 404 { error: { code, message } }`

- [ ] Step 1: 실패 테스트 - 존재/미존재 id, 잘못된 limit(400)
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: 통과 확인, 커밋

### Task 10: 모바일 퍼스트 대시보드 UI (S10)

**Files:**
- Create: `public/index.html`, `public/app.js`, `public/style.css`

**Interfaces:**
- Consumes: `/api/items`, `/api/status`, `/api/sources`, `POST /api/collect`

- [ ] Step 1: 최소 UI 작성 - 카드 리스트, 검색, 소스 필터, 태그 칩, 수집 버튼, 상태 배지, 다크 모드 토글
- [ ] Step 2: 서버 기동 후 ego-browser로 데스크톱·모바일 뷰포트 검증 (카드/필터/검색/수집 버튼, 콘솔 에러 0)
- [ ] Step 3: `node --test` 전체 통과 확인, 커밋
