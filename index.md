# 공부 및 실습 폴더 구성 목차

이 저장소는 공부한 내용(분석 문서)과 실습 코드를 명확히 분리해서 관리하는 것을 목표로 합니다. 루트 `index.md`가 전체 목차 역할을 하며, 각 하위 폴더는 자체 `index.md`를 둡니다.

## 구성 원칙

1. **학습 문서(`study/`)**와 **실습 코드(`practice/`)**를 완전히 분리한다.
2. 각 항목에 **언제(학습일), 어떻게(학습 방법), 현재 상태**를 기록한다.
3. `NN_한글설명` 접두사 순서로 정렬하고, 하위 폴더는 자체 `index.md`를 둔다.
4. 루트 `index.md`는 전체 목차만 담당하고 세부 내용은 하위 `index.md`로 위임한다.

---

## 1. 학습 문서 (`study/`) — 분석·읽기 위주, 실습 코드 미포함

| # | 문서 | 학습일 | 방법 | 상태 | 링크 |
|---|------|--------|------|------|------|
| 01 | [분석 종합 개요](./study/01_분석.md): OpenRouter 상위 5개 서비스 팀 에이전트 관점 분석 | 2026-11-29(추가) | 문서·이미지 분석 | 완료 | [바로가기](./study/01_분석.md) |
| 02 | [Claude-Mem 분석](./study/01_분석_claude-mem.md): 에이전트 장기 메모리 계층 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_claude-mem.md) |
| 03 | [Claude Code Setup 분석](./study/01_분석_claude-code-setup.md): Claude Code 자동화 추천 플러그인 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_claude-code-setup.md) |
| 04 | [Elephant-Goldfish 모델 분석](./study/01_분석_elephant-goldfish.md): 설계 맥락 분리 프레임워크 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_elephant-goldfish.md) |
| 05 | [FreeLLAMAPI 분석](./study/01_분석_freellmapi.md): 무료 LLM API 프록시/라우터 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_freellmapi.md) |
| 06 | [Orca Bot 분석 및 실습 가이드](./study/01_분석_orca-bot.md): 멀티 에이전트 봇 분석·보안·Windows 실습 | 2026-11-29(추가) | 문서 분석 + Windows 실습 | 문서 완료 / 실습 미검증 | [바로가기](./study/01_분석_orca-bot.md) |
| 07 | [21st.dev MCP 분석](./study/01_분석_21st-mcp.md): MCP 서버 분석 문서 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_21st-mcp.md) |
| 08 | [Connect Other Coding Agents](./study/01_분석_connect_other_agents.md): Claude Code, Codex, Pi, DeepSeek Harness, Hermes Agent 연동 가이드 | 2026-11-29(추가) | 문서 분석 | 완료 | [바로가기](./study/01_분석_connect_other_agents.md) |
| - | [캡처 이미지](./study/01_분석image.png): 관련 UI 화면 캡처 | - | - | - | [바로가기](./study/01_분석image.png) |
| 09 | [Supabase 인증 가이드](./study/09_supabase_인증_가이드.md): Supabase Auth(이메일/비밀번호 로그인, 소셜 로그인 계획) | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./study/09_supabase_인증_가이드.md) |
| 10 | [Supabase DB + RLS 가이드](./study/10_supabase_데이터베이스_RLS_가이드.md): Supabase Postgres + RLS, 문서 동기화 | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./study/10_supabase_데이터베이스_RLS_가이드.md) |
| 11 | [Vercel 배포 가이드](./study/11_vercel_배포_환경변수_가이드.md): Vercel 프로덕션 배포 + Supabase 환경변수 등록 | 2026-12-05 | 직접 배포 | 완료 | [바로가기](./study/11_vercel_배포_환경변수_가이드.md) |
| 12 | [전체 아키텍처 요약](./study/12_전체_아키텍처_요약.md): Supabase+Vercel 전체 아키텍처, 데이터 흐름, 보안 설계, 검증 결과 | 2026-12-05 | 문서 분석 + 직접 구현·배포 | 완료 | [바로가기](./study/12_전체_아키텍처_요약.md) |
| 13 | [실제 화면 검증 원칙과 디버깅 사례](./study/13_실제_화면_검증_원칙과_디버깅_사례.md): API 정상과 화면 렌더링의 차이, 연쇄 4중 버그 추적기록 | 2026-12-05 | 브라우저 실제 화면 검증 + 디버깅 | 완료 | [바로가기](./study/13_실제_화면_검증_원칙과_디버깅_사례.md) |
| 13 | [앱 빌드·배포 실전 기록](./study/app-build-deploy/index.md): 웹앱 전면개편 → Vercel 배포 → Tauri 2(Rust) 안드로이드 APK → CI 디버깅 7회 → ego-browser 자동화 (6편) | 2026-12-05(추가) | 실전 리팩터링 + CI 디버깅 | 완료 (APK 빌드 성공) | [바로가기](./study/app-build-deploy/index.md) |
| 14 | [모바일 웹 디버깅 노트](./study/mobile-web-2026-12-08/index.md): 반응형 레이아웃, 내비게이션·히스토리, 뷰어 렌더링, ego-browser 자동화, 배포 불일치 (5편) | 2026-12-08 | 모바일 전수 감사 + 실브라우저 검증 | 완료 | [바로가기](./study/mobile-web-2026-12-08/index.md) |
| 15 | [AI 트렌드 서버 구축 노트](./study/ai-trends-server-2026-12-09/index.md): superpowers 워크플로우, 수집 파이프라인, 저장소 동시성, 보안, PWA, 테스트, ego-browser, 디버깅, 스프린트 현황 (9편) | 2026-12-09 | 직접 구현 + 실브라우저 검증 | 진행 중 (약 20/30 스프린트) | [바로가기](./study/ai-trends-server-2026-12-09/index.md) |
| 16 | [Craft Anything 방법론](./study/craft-anything/index.md): URL만으로 사이트를 재현하는 4단계 루프(분석→제작→자기검증→수정)와 DCInside 클론 실습 매핑 | 2026-12-09 | 영상 분석 + 직접 구현 | 완료 (유사도 100/100) | [바로가기](./study/craft-anything/index.md) |
| 17 | [게임 장르 분석](./study/40_게임_장르_분석/index.md): 광고형 미니게임 4장르(3매치·핀 뽑기·몹 컨트롤·생존 시뮬) 분석 + 직접 구현 | 2026-12-13 | 장르 분석 + 미니게임 구현 | 완료 | [바로가기](./study/40_게임_장르_분석/index.md) |
| 19 | [RAG 하이브리드 검색](./study/42_RAG_하이브리드검색/index.md): BM25+임베딩 RRF 융합·리랭킹으로 VOC 답변 근거 검색 키우기 | 2026-12-18 | 문서 정리 + 실습 구현 | 완료 | [바로가기](./study/42_RAG_하이브리드검색/index.md) |
| 18 | [트렌드 리서치 2026-12](./study/41_트렌드_리서치_2026-12/index.md): last30days 토픽 6개(엔비디아 CEO·NSA 암호·수수료·나노 바나나·1.1.1.1) 학습 정리 + 실습 데모 5종 | 2026-12-14 | 리서치 분석 + 인터랙티브 구현 | 완료 | [바로가기](./study/41_트렌드_리서치_2026-12/index.md) |
| 20 | [AI 단톡방을 사내 LLM API로](./study/45_AI단톡방-사내LLMAPI-개발루프/index.md): 감독·개발자·검수자 멀티에이전트 개발 루프, LangGraph 감독자 패턴, 웹/Python 데모 | 2026-12-18 | 문서 정리 + 데모 구현 | 완료 | [바로가기](./study/45_AI단톡방-사내LLMAPI-개발루프/index.md) |
| 21 | [컨텍스트 예산 설계](./study/46_컨텍스트예산-선별압축/index.md): 가치 밀도 선별·도구 결과 비우기·요약 압축으로 VOC deepagent 컨텍스트 맞추기 | 2026-12-19 | 문서 정리 + 실습 구현 | 완료 | [바로가기](./study/46_컨텍스트예산-선별압축/index.md) |
| 22 | [오늘의 이슈 트렌드 2026-12-19](./study/47_오늘의이슈트렌드-2026-12-19/index.md): LangChain raven-1, 긴 에이전트 궤적 평가 | 2026-12-19 | 트렌드 정리 | 완료 | [바로가기](./study/47_오늘의이슈트렌드-2026-12-19/index.md) |

> 학습일은 현재까지의 git 추가일 기준이며, 실제 공부한 날짜로 수정해 주세요.

### `study/` 내부 목차
자세한 세부 항목은 [`study/index.md`](./study/index.md)를 참조하세요.

---

## 2. 실습 코드 (`practice/`) — 실행·실습 위주

| # | 프로젝트 | 학습일 | 방법 | 상태 | 링크 |
|---|----------|--------|------|------|------|
| 01 | [21st-mcp 실습 프로젝트 (Next.js)](./practice/21st-mcp/): 로그인 폼 컴포넌트 등 | 2026-11-29(추가) | 코드 실행/실습 | 진행 | [바로가기](./practice/21st-mcp/) |
| 02 | [ai-game-16](./practice/ai-game-16/): AI 게임 16편 분석 기반 카피바라 배달 미니 게임 (Canvas 2D, Web Audio, 외부 에셋 0개) | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/ai-game-16/) |
| 03 | [trend-survivor](./practice/trend-survivor/): 좀비 서바이버 — 뱀서라이크 생존 게임 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/trend-survivor/) |
| 04 | [trend-runner](./practice/trend-runner/): 하늘빛 러너 — 엔들리스 러너 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/trend-runner/) |
| 05 | [trend-memory](./practice/trend-memory/): 컬러 다이얼 — 색·소리 기억 리듬 게임 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/trend-memory/) |
| 06 | [fun-breaker](./practice/fun-breaker/): 네온 브레이커 — 벽돌깨기 + 파워업 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/fun-breaker/) |
| 07 | [fun-shooter](./practice/fun-shooter/): 별의 수호자 — 종스크롤 슈팅 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/fun-shooter/) |
| 08 | [fun-snake](./practice/fun-snake/): 네온 스네이크 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/fun-snake/) |
| 09 | [fun-2048](./practice/fun-2048/): 2048 합치기 퍼즐 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/fun-2048/) |
| 10 | [fun-flappy](./practice/fun-flappy/): 캐피 플랩 — 원버튼 플래피 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/fun-flappy/) |
| 11 | [threejs-cinematic](./practice/threejs-cinematic/): Three.js 시네마틱 3편 | 2026-12-08 | 코드 실행/실습 | 완료 | [바로가기](./practice/threejs-cinematic/) |
| 12 | [craft-anything-dcinside](./practice/craft-anything-dcinside/index.md): Craft Anything 4단계 실습 - DCInside 갤러리 목록 클론 + Supabase 문서 200건으로 콘텐츠 교체 (유사도 100/100, ego-lite 실제 검증) | 2026-12-09 | 병렬 에이전트 팀워크 + 정적 클론 | 완료 | [바로가기](./practice/craft-anything-dcinside/index.md) |
| 13 | [fun-match3](./practice/fun-match3/index.md): 3매치 정원 — 매치3 퍼즐 (광고 게임 장르) | 2026-12-13 | 게임 개발 실습 | 완료 | [바로가기](./practice/fun-match3/index.html) |
| 14 | [fun-pinpull](./practice/fun-pinpull/index.md): 핀 뽑기 퍼즐 — 용암으로 몬스터 처치 (광고 게임 장르) | 2026-12-13 | 게임 개발 실습 | 완료 | [바로가기](./practice/fun-pinpull/index.html) |
| 15 | [fun-mobcontrol](./practice/fun-mobcontrol/index.md): 몹 컨트롤 — 대포로 병사 늘리기 (광고 게임 장르) | 2026-12-13 | 게임 개발 실습 | 완료 | [바로가기](./practice/fun-mobcontrol/index.html) |
| 16 | [fun-campfire](./practice/fun-campfire/index.md): 설원 모닥불 — 난로 생존 시뮬레이션 (광고 게임 장르) | 2026-12-13 | 게임 개발 실습 | 완료 | [바로가기](./practice/fun-campfire/index.html) |
| 17 | [trend-nvidia-ceo](./practice/trend-nvidia-ceo/index.md): 헤드라인 플립 — 엔비디아 CEO 뉴스 타임라인 | 2026-12-14 | 미디어 리터러시 실습 | 완료 | [바로가기](./practice/trend-nvidia-ceo/index.html) |
| 18 | [trend-cipher-lock](./practice/trend-cipher-lock/index.md): 자물쇠 해제 — 암호 퍼즐과 DES S-box | 2026-12-14 | 암호 학습 실습 | 완료 | [바로가기](./practice/trend-cipher-lock/index.html) |
| 19 | [trend-sponsor-fees](./practice/trend-sponsor-fees/index.md): 후원 수수료 계산기 — 플랫폼 수수료의 구조 | 2026-12-14 | 플랫폼 경제 실습 | 완료 | [바로가기](./practice/trend-sponsor-fees/index.html) |
| 20 | [trend-nano-banana](./practice/trend-nano-banana/index.md): 나노 바나나 3풍 이미지 토이 — 시드 기반 절차 생성 | 2026-12-14 | 생성 모델 개념 실습 | 완료 | [바로가기](./practice/trend-nano-banana/index.html) |
| 22 | [rag-hybrid-search](./practice/rag-hybrid-search/): BM25+의미 검색 RRF 융합·리랭킹 실습 | 2026-12-18 | 코드 실행/실습 | 완료 | [바로가기](./practice/rag-hybrid-search/index.html) |
| 23 | [context-budget](./practice/context-budget/): 컨텍스트 예산 선별·비우기·압축 실습 | 2026-12-19 | 코드 실행/실습 | 완료 | [바로가기](./practice/context-budget/index.html) |
| 24 | [closed-loop-eval](./practice/closed-loop-eval/): 원자 체크리스트 채점·κ·회귀 게이트 실습 | 2026-12-20 | 코드 실행/실습 | 완료 | [바로가기](./practice/closed-loop-eval/index.html) |
| 25 | [judge-calibration](./practice/judge-calibration/): judge 통과율 보정·신뢰구간 계산 실습 | 2026-12-21 | 코드 실행/실습 | 완료 | [바로가기](./practice/judge-calibration/index.html) |
| 26 | [abstention-gate](./practice/abstention-gate/): 근거 없음 게이트·답변 보류 시뮬레이터 실습 | 2026-12-22 | 코드 실행/실습 | 완료 | [바로가기](./practice/abstention-gate/index.html) |
| 21 | [trend-dns-chase](./practice/trend-dns-chase/index.md): DNS 추적 — 1.1.1.1과 해석 과정 | 2026-12-14 | 네트워크 학습 실습 | 완료 | [바로가기](./practice/trend-dns-chase/index.html) |

> `practice/` 폴더에는 실행 코드만 두고, 분석 문서와 빌드 캐시(`.next/`)·의존성(`node_modules/`)은 제외합니다. 자세한 내용은 [`practice/index.md`](./practice/index.md)를 참조하세요.

---

## 3. 프로젝트 및 가이드 (기존 유지)

| 영역 | 링크 | 설명 |
|------|------|------|
| 개발 가이드 | [`./doc/index.md`](./doc/index.md) | 프로젝트 개발 및 사용 가이드 |
| 통합 학습 서버 | [`./doc/11_통합_학습_서버_가이드.md`](./doc/11_통합_학습_서버_가이드.md) | 문서·트렌드·계산기를 하나로 합친 학습 서버 설계와 활용법 |
| 디자인 시스템 | [`./DESIGN.md`](./DESIGN.md) | 색·타이포·간격·컴포넌트·접근성 토큰과 적용 원칙 |
| OpenRouter | [`./open_router/`](./open_router/) | OpenRouter API 키, AI Studio 키 가이드 |
| 웹 서버 프로젝트 | [`./web_server/`](./web_server/) | 웹 서버 아키텍처·프론트엔드·백엔드 문서 |
| AI 트렌드 서버 (5001) | [`./ai-trends-server/`](./ai-trends-server/) | AI 기술 주기 수집·조회 서버 (Express, PWA, 테스트 포함) |
| 타임랩스 프로젝트 | [`./timelaps/`](./timelaps/) | 도시 타임랩스 렌더링 프로젝트 |
| 기타 도구 | [`./api/`](./api/), [`./tool/`](./tool/), [`./youtube-transcript/`](./youtube-transcript/) | API, 도구, 유튜브 트랜스크립트 |

---

## 4. 프로젝트 관리 및 기록 (`doc/todo/`) — 일일·주간·월간 기록

| 영역 | 링크 | 설명 | 작성 주기 |
|------|------|------|----------|
| 관리 체계 개요 | [`./doc/todo/00_프로젝트_관리_개요.md`](./doc/todo/00_프로젝트_관리_개요.md) | 일일·주간·월간 기록 가이드 및 폴더 구조 | - |
| 일일 학습 기록 템플릿 | [`./doc/todo/01_일일_학습기록_템플릿.md`](./doc/todo/01_일일_학습기록_템플릿.md) | 매일 공부 내용, 실습 코드, 이슈 기록 | 매일 |
| 주간 리뷰 템플릿 | [`./doc/todo/02_주간_리뷰_템플릿.md`](./doc/todo/02_주간_리뷰_템플릿.md) | 지난 주 완료 항목 정리, 다음 주 계획 | 매주 |
| 월간 회고 템플릿 | [`./doc/todo/03_월간_회고_템플릿.md`](./doc/todo/03_월간_회고_템플릿.md) | 월간 학습 성과 정리, 다음 달 방향성 | 매월 |
| 학습 로드맵 및 진행 현황 | [`./doc/todo/04_학습_로드맵_및_진행현황.md`](./doc/todo/04_학습_로드맵_및_진행현황.md) | 중장기 학습 목표 및 진행도 | 분기별 |

> 기록 파일은 `doc/todo/daily/`, `doc/todo/weekly/`, `doc/todo/monthly/` 폴더에 날짜별로 저장합니다.

---

## 다음 단계 (폴더 재배치 계획)

1. ~~`study/index.md` 정비 및 위 표와 정합성 맞추기~~ (완료)
2. ~~`practice/` 폴더 생성 후 `study/` 내 실습 코드 이관~~ (완료: `practice/21st-mcp/`)
3. ~~중복 폴더 정리~~ (완료: 빈 중복 폴더 및 `.next` 빌드 캐시 정리)
4. 각 하위 폴더 `index.md`에 "학습일/방법/상태" 컬럼 추가 (진행 중)
5. `doc/todo/` 일일·주간·월간 기록 작성 시작 (진행 중)
