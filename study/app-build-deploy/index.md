# 앱 빌드·배포 실전 기록 (app-build-deploy/)

2026-12-05 하루 동안 수행한 **웹앱 전면 개편 → Vercel 배포 → Tauri 2(Rust) 안드로이드 앱 빌드 → GitHub Actions CI 디버깅 → ego-browser 자동화** 전 과정을 주제별로 나눈 학습 문서 모음이다.

- 학습일: 2026-12-05
- 방법: 실전 리팩터링 + CI 7회 시도·디버깅 (로그 기반 원인 분석)
- 상태: **웹 배포 완료 / 안드로이드 APK 빌드 성공**

## 문서 목차

| # | 문서 | 주제 | 난이도 | 링크 |
|---|------|------|--------|------|
| 01 | [웹앱 전면개편](./01_웹앱_전면개편.md) | 구조 분석 → 14개 기능 재구축 → 보안(XSS·CORS·토큰) | ★★☆ | [바로가기](./01_웹앱_전면개편.md) |
| 02 | [배포와 CI 인프라](./02_배포와_CI_인프라.md) | Vercel 설정, 프론트엔드 이원화 문제, GitHub Actions 구성 | ★★☆ | [바로가기](./02_배포와_CI_인프라.md) |
| 03 | [Tauri 2 안드로이드 앱](./03_Tauri2_안드로이드.md) | Rust 백엔드 구조, tauri.conf.json, 모바일 엔트리포인트 | ★★★ | [바로가기](./03_Tauri2_안드로이드.md) |
| 04 | [CI 디버깅 타임라인](./04_CI_디버깅_타임라인.md) | 7회 실패→성공, 실패 원인·수정 매핑 | ★★☆ | [바로가기](./04_CI_디버깅_타임라인.md) |
| 05 | [ego-browser 자동화](./05_ego-browser_자동화.md) | 로그 읽기, 아티팩트 다운로드, 세션 쿠키 활용 | ★☆☆ | [바로가기](./05_ego-browser_자동화.md) |
| 06 | [체크리스트와 교훈](./06_체크리스트와_교훈.md) | 재사용 가능한 검증 체크리스트, Windows·PowerShell 함정 | ★☆☆ | [바로가기](./06_체크리스트와_교훈.md) |

## 이 폴더의 학습 포인트 3가지

1. **"실패 로그가 곧 답이다"** — CI 7회 실패의 원인은 모두 로그에 그대로 있었다. 추측 대신 로그를 읽는 습관.
2. **"플랫폼 규칙은 문서가 아니라 동작으로 확인한다"** — GITHUB_PATH 적용 시점, Tauri target 축약명, PNG 아이콘 필수 등은 실행해봐야 알 수 있었다.
3. **"작게 쪼개 반복 검증한다"** — 웹 개편은 15분 스프린트 12개로, 안드로이드는 CI 1회 수정→재실행 사이클로 진행해 회귀 리스크를 최소화했다.

## 관련 산출물

| 산출물 | 위치 | 비고 |
|--------|------|------|
| 배포된 웹앱 | https://openrouter-ten-sooty.vercel.app/ | 조용한 독서실 테마 |
| 안드로이드 APK | `tauri-android/artifacts/openrouter-learning-debug.apk` | 120MB, debug, aarch64 (커밋 안 함) |
| 성공한 CI 실행 | [run #7](https://github.com/rock8181/open_router/actions/runs/47544832316) | 11m 56s |
| Rust 백엔드 | `tauri-android/src-tauri/src/` | lib.rs + main.rs 구조 |
| 통합 웹 서버 | `web_server/src/server.js` + `document-routes.js` | 문서 API + NVIDIA 공존 |
