# ai-trends-server

최신 AI 기술 동향(Hacker News, arXiv, AI 랩 RSS, Google News)을 주기적으로 수집하고 모바일 친화 대시보드로 조회하는 독립 웹서버. 포트 **5001**.

기존 `web_server/`(문서 뷰어)와 완전히 분리된 프로젝트입니다.

## 빠른 시작

```powershell
npm install
npm start          # http://127.0.0.1:5001
npm test           # 단위/통합 테스트 (node --test)
npm run e2e        # API + 정적 자산 E2E 검증
```

키는 저장소 루트의 `.env`에서 읽습니다(`dotenv`). `.env`는 git에 커밋되지 않습니다.

## 환경변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `PORT` | `5001` | 서버 포트 |
| `HOST` | `127.0.0.1` | 바인드 주소. 외부(0.0.0.0)로 열면 `ADMIN_TOKEN` 필수 |
| `COLLECT_CRON` | `0 */6 * * *` | 주기 수집 스케줄 (`off`로 비활성) |
| `ADMIN_TOKEN` | (없음) | 원격에서 수집/요약 API 호출 시 Bearer 토큰 |
| `SERPAPI_KEY` / `serpapi_key` | (루트 .env) | Google News 수집 |
| `open_router_key` | (루트 .env) | LLM 요약 (OpenRouter) |
| `LLM_MODEL` | (없음) | 요약에 쓸 OpenRouter 모델 ID. 없으면 요약 API는 503 |
| `SERP_QUERY` | `AI technology` | Google News 검색어 |
| `MAX_ITEMS` | `5000` | 저장소 최대 보관 건수 (초과 시 오래된 항목 정리) |

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/health` | 헬스체크 |
| GET | `/api/items?q=&source=&tag=&limit=&offset=` | 목록·검색·필터 (limit 1~100, 기본 20) |
| GET | `/api/items/:id` | 상세 |
| POST | `/api/items/:id/summarize` | LLM 한국어 요약 (LLM 설정 필요) |
| POST | `/api/collect` | 즉시 수집 (원격 호출 시 토큰 필요) |
| GET | `/api/status` | 소스별 마지막 실행/오류/건수, 저장소 통계, cron |
| GET | `/api/sources` | 등록된 소스와 수집된 소스별 건수 |

## 수집 소스

- **Hacker News** (Algolia API, 키 불필요)
- **arXiv** cs.AI / cs.LG (Atom API, 키 불필요)
- **AI 랩 RSS** (NVIDIA, Hugging Face, Google AI, Microsoft AI, OpenAI)
- **Google News** (SerpAPI 키 필요 - 없으면 건너뜀)

URL은 정규화(트래킹 파라미터 제거, http/https 통합) 후 SHA-1 id로 중복 제거됩니다.

## 구조

```
src/
  server.js        # 부트스트랩: dotenv → app → listen → cron
  app.js           # createApp(): 라우트 조립, 테스트에서 의존성 주입
  config.js        # 환경변수 기본값
  store.js         # JSON 저장소 (원자적 쓰기, 중복 제거, 보존 정책)
  collector.js     # 소스별 격리 수집 + 상태 기록
  scheduler.js     # node-cron 등록
  llm.js           # OpenRouter 요약/태그 (설정 시에만)
  security.js      # 보안 헤더(CSP) + 인메모리 레이트 리밋
  routes/items.js  # 목록/상세 API
  sources/         # hackernews · arxiv · rss · serpapi-news
public/            # 모바일 퍼스트 대시보드 + 상태 페이지 + PWA(sw.js)
test/              # node:test 단위/통합 테스트
scripts/e2e.js     # E2E 검증 스크립트
```

## 보안

- API 키는 서버 프로세스에서만 사용하며 클라이언트로 전달하지 않습니다.
- CSP, nosniff, frame-ancestors 'none' 등 보안 헤더 적용.
- `/api` 레이트 리밋 (기본 120회/분/IP).
- 외부 입력(RSS/JSON)은 정규화·길이 제한 후 저장하고, UI는 `textContent`로만 렌더링합니다.

## 스프린트 진행

30 스프린트 로드맵은 `doc/superpowers/specs/2026-12-08-ai-trends-server-design.md` 참고.

- [x] S1~S10 수집 기반 + API + 대시보드
- [x] S11~S15 반응형·다크모드·태그필터·읽음/북마크·LLM 요약 API
- [x] S17 검색 UX(부분), S19 상태 페이지, S20 PWA, S25 보존 정책, S26 보안, S28 E2E
- [ ] S16 자동 태그, S18 무한 스크롤, S21 웹훅 알림, S22~S24 소스·캐시 확장, S27 접근성 감사, S29~S30 문서·최종 검증
