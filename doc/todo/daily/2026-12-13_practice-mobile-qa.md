# 2026-12-13 - 실습 데모 모바일 전수 점검 (병렬 QA)

## 한 일
- 홈 변경: `/` → `/hub.html` (Express·vercel.json), 문서 뷰어·실습 목록·NVIDIA 리포트의 "홈" 링크가 허브로 연결됨.
- gstack QA 흐름을 따라 `dispatching-parallel-agents` 스킬로 실습 데모를 6개 그룹으로 나눠 병렬 점검·수정.
  - A: fun-snake, fun-breaker, fun-2048
  - B: fun-shooter, fun-flappy, trend-survivor
  - C: trend-runner, trend-memory, ai-game-16
  - D: threejs-cinematic 3편, claude-animation, claude-apps 2편
  - E: github-top10, gortex, orca-bot, antigravity, modern-web-guidance (+keep-awake·shots는 웹 데모 아님)
  - F: craft-anything-dcinside, 21st-mcp
- 공통 수정: 모바일(≤640px)에서 게임 `.stage`를 `100dvh` 기반으로 확대, 고정 내비를 문서 흐름으로 전환(겹침 제거), HUD/토스트 `pointer-events:none`, 터치 타깃 44px, safe-area 대응.
- 개별 수정: threejs의 "홈" 링크가 "실습 목록"을 덮던 문제, 21st-mcp 폴더 그리드 768px 잘림, 현대 웹 가이던스 잘못 닫힌 `</td>`, 2048 버튼 높이·보드 폭, craft 클론 viewport를 `device-width`로(데스크톱 충실도 유지).

## 검증 (직접 확인)
- CDP(Chrome DevTools Protocol)로 390×844 모바일·1280×800 데스크톱을 정확히 에뮬레이션해 20개 페이지 캡처.
  - 모바일 전 페이지 `scrollWidth == clientWidth` (가로 오버플로 0), 내비 `position: static`, 게임 stage 366×608(이전 약 366×219).
  - 데스크톱은 기존 레이아웃 유지(내비 fixed, stage 948×593).
  - 콘솔 오류 0 (일부 페이지의 favicon 404 제외).
- craft-anything-dcinside `node verify/compare.js` → 100/100 PASS.
- `web_server`: `npm test` 93/93, `npm run lint` 통과. `ai-trends-server`: `npm test` 27/27.

## 문제
- 처음 만든 헤드리스 Chrome 캡처는 PNG만 390px이고 실제 레이아웃은 Windows 최소 창 폭 484px이라 오른쪽이 잘려 보였다 → CDP `Emulation.setDeviceMetricsOverride`로 정확히 390px 에뮬레이션해 해결.
- `file://`에서는 허브의 API fetch가 CORS로 막히고 콘솔 리스너가 페이지마다 누적됐다 → 실제 서버(3100) 경유 + 캡처 후 리스너 해제로 해결.
- 포트 3000은 사용자가 띄워 둔 기존 서버가 사용 중이라 건드리지 않고 3100에 별도 QA 서버를 띄웠다.

## 다음 할 일
- 배포는 이번 요청에 없어 실행하지 않음. 필요 시 `vercel deploy --prod` (hub 홈 변경·practice 수정 포함).
- 실제 iOS/Android 기기에서 `dvh`·safe-area·터치 제스처 확인.
