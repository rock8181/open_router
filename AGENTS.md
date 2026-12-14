# AGENTS.md

Kilo 에이전트용 저장소 지침. 개인 학습·실습 모노레포이며 문서와 커밋 메시지는 한국어로 쓴다.

## 저장소 지도
- `web_server/` — 문서 뷰어 본체: Express(`src/server.js`, 기본 포트 3000) + Vanilla JS UI(`public/`). 테스트는 `web_server/test/*.test.js`.
- `public/`(루트) — `web_server/public/`의 배포용 사본(핵심 파일 해시 동일). Vercel은 루트 `public/`을, 로컬 Express는 `web_server/public/`을 서빙하므로 UI 수정 시 양쪽을 갱신한다.
- `api/*.js` — Vercel 서버리스 API(Supabase REST). `vercel.json` routes에 이름이 등록된 것만 동작한다.
- `study/` = 분석 문서만, `practice/` = 실행 코드만. 서로 섞지 않는다.
- `doc/` — 가이드, `doc/todo/` 일일·주간·월간 기록, `doc/report/` 수집기 생성물, `doc/bonuschip/` 클론 사이트.
- `ai-trends-server/` — 별도 Express 앱(포트 5001, PWA). `tauri-android/` — Tauri 2 Android 앱(CI가 APK 빌드).
- `open_router/`(OpenRouter 키 가이드), `youtube-transcript/`(자막 캐시), `tool/`, `timelaps/` — 기타.
- `.kilo/worktrees/` — Agent Manager 워크트리(node_modules 포함). 검색·수정하지 않는다.

## 명령
루트 npm 스크립트는 모두 `web_server/`로 위임된다.
- `npm start` / `npm run dev` → `node src/server.js` (로컬 http://localhost:3000, `PORT`로 변경)
- `npm run lint` → ESLint(`web_server/src`), `npm test` → `node --test` 전체
- 단일 테스트: `cd web_server; node --test test/server.test.js` (이름 필터: `--test-name-pattern="health"`)
- 서버는 루트 `.env`를 로드한다(`web_server/src/server.js:1`). `.env`는 절대 커밋하지 않는다.
- `ai-trends-server/`: `npm start`(5001), `npm test`, `npm run e2e`
- bonuschip 클론: `node doc/bonuschip/site/server.js` → http://localhost:4000/
- Windows PowerShell: `&&` 체이닝 불가. `;` 또는 `if ($?) { ... }` 사용.
- ESLint는 single quote·semicolon·2칸 들여쓰기·**unix 줄바꿈**을 강제한다(CRLF 저장 시 lint 실패).

## CI
- `ci.yml`: `web_server`에서 Node 20, `npm ci` → lint → test → `npm audit --audit-level=high` → Docker 빌드.
- `deploy.yml`은 `main` 브랜치에만 반응한다. 실제 작업 브랜치는 `master`라 일반 푸시로는 서버 배포가 돌지 않는다.
- `android.yml`: `tauri-android/**` 변경 시 APK 아티팩트 업로드.

## 배포 (Vercel)
- 프로덕션: https://openrouter-ten-sooty.vercel.app/ — `vercel deploy --prod`
- `vercel.json`: `public/`, `practice/`, `doc/report/`는 정적, `api/*.js`는 서버리스. `/` → `/hub.html` 302.
- 새 API 엔드포인트는 `api/<이름>.js` 생성과 `/api/(health|documents|...|<이름>)` 라우트 등록을 함께 해야 한다.
- 배포 후 라이브 URL에서 UI·API를 재검증한다.

## 데이터·생성 파일
- `scripts/build-static-api.js`, `scripts/embed-app-data.js`는 Supabase(`SUPABASE_URL`, `SUPABASE_API_SECRET_KEY`)에서 `public/data/*`와 `web_server/public/app.js` 일부를 다시 쓴다. 손으로 고치기 전에 스크립트가 덮어쓰는 범위를 확인한다.
- `scripts/sync-documents.js`는 로컬 `doc/`·`study/`·`open_router/` 마크다운을 Supabase `documents`에 동기화한다(기본 미리보기, `--apply`로 insert/update, 삭제 없음). 실서버 viewer는 이 테이블을 읽으므로 문서가 라이브에 안 보이면 이 스크립트로 확인한다.
- `api/*.js`는 `SUPABASE_*`와 오타 별칭 `SUPERBASE_*` 환경변수를 모두 읽는다.
- 로컬 Express API는 Supabase(설정 시) 또는 파일시스템 문서를 쓰고, Vercel `api/*.js`는 Supabase REST를 쓴다. 같은 경로라도 데이터 소스가 다를 수 있다.

## 폴더·기록 규칙 (필수)
- `study/`(문서)와 `practice/`(코드) 분리, `NN_한글설명` 접두사 정렬, 하위 폴더마다 자체 `index.md`, 루트 `index.md`는 전체 목차.
- 새 폴더/파일을 만들면 루트 `index.md`와 해당 하위 `index.md`를 갱신한다.
- 작업 마무리 시 `doc/todo/daily/YYYY-MM-DD_주제.md`에 한 일·배운 점·문제·다음 할 일을 기록한다. 주간 리뷰는 일요일, 월간 회고는 말일.
- 커밋 메시지는 한국어로 간결하게. 커밋 후 `git push origin master` (origin: rock8181/open_router).
- 프로젝트 스킬은 `.agents/skills/<name>/SKILL.md`에 둔다.

## 작업 방식 (필수)
- **가능하면 모든 작업은 병렬 워크로 한다**: 서로 독립적인 영역(페이지 그룹, 폴더, 테스트 파일)은 `dispatching-parallel-agents` 스킬로 서브에이전트를 동시에 파견하고, 내가 결과를 통합·검증한다. 같은 파일을 공유하거나 앞 결과에 의존하는 작업만 순차로 한다.
- 독립 문제를 발견하면 하나씩 처리하지 말고 문제 영역별로 나눠 병렬로 조사·수정한다.
- 통합 후에는 항상 전체 테스트·lint·브라우저 검증으로 다시 확인한다.

## 0. 브라우저 검증: ego-lite (ego-browser) (필수)
실제 UI 검증은 **ego-lite(ego-browser)** 로 한다. `agent-browser` CLI는 쓰지 않는다.
1. 먼저 `ego-browser skill`로 설치된 버전의 사용 가이드를 확인한다.
2. PowerShell에서는 UTF-8 `.mjs` 파일을 만들어 `ego-browser nodejs -e "await import('file:///C:/.../task.mjs')"`로 실행한다(여러 줄·큰따옴표 스크립트를 `-e`에 직접 넣지 않는다).
3. 서버 기동 → `page.goto(url)` → `snapshot()`/`evaluate()`/`click()`으로 실제 화면 확인 → 콘솔 오류·404 확인.
4. API는 HTTP 클라이언트로 확인: `curl http://localhost:3000/api/health`
5. 검증 결과를 일일 기록에 남기고, 통과 후에만 배포한다. 실패 시 수정 → 재검증.
6. 참고: VS Code AI Browser 확장(`DenysDavydov.tab-browser-ultimate`)은 사용자가 화면을 실시간으로 보고 싶을 때 보조로 쓴다.

## 현재 배포 사이트
- `/` → `/hub.html` 리다이렉트(학습 허브가 홈), 문서 뷰어 `/index.html?root=<root>`
- API: `/api/documents?root=<root>&dir=<dir>`, `/api/view?root=<root>&file=<파일>`

