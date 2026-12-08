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
- `vercel.json`: `public/`, `practice/`, `doc/report/`는 정적, `api/*.js`는 서버리스. `/` → `/hero.html` 302.
- 새 API 엔드포인트는 `api/<이름>.js` 생성과 `/api/(health|documents|...|<이름>)` 라우트 등록을 함께 해야 한다.
- 배포 후 라이브 URL에서 UI·API를 재검증한다.

## 데이터·생성 파일
- `scripts/build-static-api.js`, `scripts/embed-app-data.js`는 Supabase(`SUPABASE_URL`, `SUPABASE_API_SECRET_KEY`)에서 `public/data/*`와 `web_server/public/app.js` 일부를 다시 쓴다. 손으로 고치기 전에 스크립트가 덮어쓰는 범위를 확인한다.
- `api/*.js`는 `SUPABASE_*`와 오타 별칭 `SUPERBASE_*` 환경변수를 모두 읽는다.
- 로컬 Express API는 Supabase(설정 시) 또는 파일시스템 문서를 쓰고, Vercel `api/*.js`는 Supabase REST를 쓴다. 같은 경로라도 데이터 소스가 다를 수 있다.

## 폴더·기록 규칙 (필수)
- `study/`(문서)와 `practice/`(코드) 분리, `NN_한글설명` 접두사 정렬, 하위 폴더마다 자체 `index.md`, 루트 `index.md`는 전체 목차.
- 새 폴더/파일을 만들면 루트 `index.md`와 해당 하위 `index.md`를 갱신한다.
- 작업 마무리 시 `doc/todo/daily/YYYY-MM-DD_주제.md`에 한 일·배운 점·문제·다음 할 일을 기록한다. 주간 리뷰는 일요일, 월간 회고는 말일.
- 커밋 메시지는 한국어로 간결하게. 커밋 후 `git push origin master` (origin: rock8181/open_router).
- 프로젝트 스킬은 `.agents/skills/<name>/SKILL.md`에 둔다.

## 0. 브라우저 검증: VS Code AI Browser 확장 (필수)
`agent-browser` CLI는 쓰지 않는다. VS Code 확장 **AI Browser**(`DenysDavydov.tab-browser-ultimate`)의 내장 브라우저로 검증해 사용자가 실시간으로 볼 수 있게 한다.

### 0.1 최초 설정
1. VS Code 1.112+에 VSIX 수동 설치 (`web_server/DenysDavydov.tab-browser-ultimate-1.0.2.vsix`).
2. Command Palette → `AI Browser: Enable Integrated Browser API`.
3. VS Code를 **완전 종료 후 재실행** (`Reload Window`로는 부족).

### 0.2 Kilo 연결 (MCP)
AI Browser는 로컬 MCP 서버(`http://127.0.0.1:43110/mcp`, Streamable HTTP)를 띄운다. 확장 메뉴 → **Connect Other Agent** → 설정을 복사해 전역 `kilo.jsonc`의 `mcp`에 넣고 Kilo를 재시작한다. 토큰은 워크스페이스마다 다르며 저장소에 커밋하지 않는다(`.mcp.json`은 gitignored).

### 0.3 검증 절차
1. 서버 기동: `node web_server/src/server.js`
2. `AI Browser: Show` → `http://localhost:3000/...`
3. MCP 도구(`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill`, `browser_console` 등)로 스냅샷 → 조작 → 콘솔 에러 확인
4. API는 HTTP 클라이언트로 확인: `curl http://localhost:3000/api/health`
5. 기능 체크리스트 14항목: `doc/todo/05_기능_체크리스트_및_자동_검증_가이드.md`, 브라우저 시나리오: `web_server/TESTING.md` §2
6. 결과를 일일 기록에 남기고, 전 항목 통과 후에만 커밋·푸시. 실패 시 수정 → 서버 재시작 → 재검증.

## 현재 배포 사이트
- `/` → `/hero.html` 리다이렉트, 문서 뷰어 `/index.html?root=<root>`
- API: `/api/documents?root=<root>&dir=<dir>`, `/api/view?root=<root>&file=<파일>`
