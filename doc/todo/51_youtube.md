# 유튜브 학습 인덱스

> 2026-12-06 전 영상 심층 분석 + 실제 실행 완료. 상세 문서는 `doc/todo/youtube/`, 실습 코드는 `practice/`, 원문 스크립트는 `youtube-transcript/`에 있다. 7개 영상 모두 분석 및 웹서버 메뉴 연동 완료.

## 영상 1 — 코드만으로 애니메이션 만들기
- URL: https://youtu.be/lDm6ht0njf8 · 채널: 소스놀이터
- 심층 분석: `doc/todo/youtube/youtube_study_01_claude_animation.md`
- 실습 코드: `practice/claude-animation/moon-fishing-cat.html` (Canvas 절차 그래픽 + Web Audio 합성 + MediaRecorder WebM 수출, 에셋 0개)
- 검증: ego-browser 10/10 PASS + 스크린샷 (`practice/shots/animation.png`)

## 영상 2 — 클로드 앱 (유료앱 대체)
- URL: https://youtu.be/q2yPMCrKT1M · 채널: 그린코끼리 AI
- 심층 분석: `doc/todo/youtube/youtube_study_02_claude_demo.md`
- 실습 코드:
  - `practice/claude-apps/pdf-merge.html` — 광고 없는 PDF 합치기·나누기 (pdf-lib, SRI 적용)
  - `practice/claude-apps/todo-memo.html` — 항상 위에 떠 있는 할 일 메모 (Document PiP + Notification API)
- 검증: ego-browser PASS (PiP API 사용 가능, localStorage 영속화 확인)

## 영상 3 — 모던 웹 가이던스 스킬 (구글 크롬 팀)
- URL: https://youtube.com/shorts/HR5eKguH5fk · 채널: 빌더 조쉬
- 심층 분석: `doc/todo/youtube/youtube_study_03_ai_education.md`
- **스킬 실제 설치 완료**: `.agents/skills/modern-web-guidance/` (GoogleChrome/modern-web-guidance, 별 23.4k, 가이드 209개)
- **실제 검사 실행**: `legacy-scan` → hero/index/login에서 SRI 누락 + div progressbar 발견 → 전부 수정 → 재검사 0건
- 실습: `npx modern-web-guidance@latest list|search|retrieve|legacy-scan`

## 영상 4 — 슬랙 '고쳐 줘' 오르카 봇 (AI 에이전트 팀)
- URL: https://www.youtube.com/watch?v=PTFzK4iRgv8 · 채널: AI씬
- 심층 분석: `doc/todo/youtube/youtube_study_04_orca_bot.md`
- 실습 코드: `practice/orca-bot/index.html` — 슬랙 스타일 명령 입력 + 에이전트 팀(지휘·그림·검사) 분담 시뮬레이션 + 테스트 완료 후 PR 생성·승인 플로우
- 검증: 브라우저 직접 동작 확인 (포트 3000 서빙)

## 영상 5 — Gortex 코드 지식 그래프 (토큰 94% 절감)
- URL: https://www.youtube.com/watch?v=NDyzH0aPioc · 채널: AI학과 민둥이 | 요즘 AI 사용법
- 심층 분석: `doc/todo/youtube/youtube_study_05_gortex.md`
- 실습 코드: `practice/gortex/index.html` — 코드 지식 그래프 SVG 시각화 + 스마트 컨텍스트 선택 + 전체 파일 읽기 vs 그래프 기반 토큰 비교 (31,530 → 972)
- 검증: 브라우저 직접 동작 확인 (포트 3000 서빙)

## 영상 6 — Antigravity 2.0 숨은 신기능 Top7 (구글 개발자)
- URL: https://www.youtube.com/watch?v=Xskn7GACiiE · 채널: 인공지능아재의 슈퍼인공지능아카데미
- 심층 분석: `doc/todo/youtube/youtube_study_06_antigravity.md`
- 실습 코드: `practice/antigravity/index.html` — 오케스트레이터/익스큐터 모델 분리, 육각형 벌집 스웜 UI, 슬래시 BTW 사이드 포킹, 슬래시 명령어 삼중사, 150KB 커맨드 K 검색, 마켓플레이스
- 검증: 브라우저 직접 동작 확인 (포트 3000 서빙)

## 영상 7 — 2026년 12월 깃허브 AI 오픈소스 TOP10 (ECC #2)
- URL: https://www.youtube.com/watch?v=RuW2BAtTaa8 · 채널: 깃잔디
- 심층 분석: `doc/todo/youtube/youtube_study_07_github-top10.md`
- 실습 코드: `practice/github-top10/index.html` — TOP10 카드 뷰 + ECC 자가 개선 사이클(계획→테스트→자가 검토→재사용) + 스킬 체이닝 + 보너스 3개(VoiceStudio·autoresearch·HyperFrames)
- 검증: 브라우저 직접 동작 확인 (포트 3000 서빙)

## 영상 8 — AI로 게임 잘 만드는 16편 (모델·도구·제작법)
- URL: https://youtu.be/MN6H94vIF4c · 채널: 아일의 워크룸 | Asle's Workroom
- 심층 분석: `doc/todo/youtube/youtube_study_08_ai_games.md`
- 실습 코드: `practice/ai-game-16/index.html` — 카피바라 배달 탑다운 미니 게임 (Canvas 2D, Web Audio 합성음, localStorage 최고점수, 외부 에셋 0개)
- 검증: 포트 3000 서빙 확인 + DOM/Canvas 스텁 스모크 테스트(시작·키 입력·300프레임 무오류)

## 실행 서버 (단일 포트 통합 — 2026-12-06)
```bash
node web_server/src/server.js   # 전부 http://localhost:3000 에서 서빙
```
| 경로 | 내용 |
|------|------|
| `/` | hero (랜딩) — 메뉴에 전체 진입점 통합 |
| `/ndvia` | NVIDIA LLM 리포트 |
| `/index.html?root=study` | 문서 뷰어 |
| `/practice/` | 유튜브 실습 데모 8종 (애니메이션·PDF·할일메모·오르카 봇·Gortex·Antigravity·GitHub TOP10·카피바라 배달) |

## 병렬 워크 ECC 스킬 적용 현황
- ECC (영상 7, 2위 별 31만6,000개): 계획·테스트·자가 검토·재사용 사이클을 모든 분석·구현 작업에 적용
- 스킬 체이닝: 수집 → 분석 → 작성 → 검수 단계를 레고 블록처럼 연결
- 웹서버 메뉴 연동: `/practice/` 인덱스에 8개 실습 데모 전체 등록 완료