# 유튜브 학습 인덱스

> 2026-12-06 심층 분석 + 실제 실행 완료. 상세 문서는 `doc/todo/youtube/`, 실습 코드는 `practice/`, 원문 스크립트는 `youtube-transcript/`에 있다.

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

## 실행 서버 (단일 포트 통합 — 2026-12-06)
```bash
node web_server/src/server.js   # 전부 http://localhost:3000 에서 서빙
```
| 경로 | 내용 |
|------|------|
| `/` | hero (랜딩) — 메뉴에 전체 진입점 통합 |
| `/ndvia` | NVIDIA LLM 리포트 |
| `/index.html?root=study` | 문서 뷰어 |
| `/practice/` | 유튜브 실습 데모 3종 (애니메이션·PDF·할일메모) |
