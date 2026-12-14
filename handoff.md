# HANDOFF.md

## Goal
last30days 스킬로 최신 AI 코딩 스킬을 조사해 `doc/` 새 폴더에 한국어 문서로 정리하고, 이 반복 절차를 재사용 가능한 프로젝트 스킬(`daily-ai-study`)로 만든다.

## Status
- [x] last30days 디스커버리 3단계 프로토콜 실행 (도메인: AI coding, 수집 창 2026-11-14 ~ 2026-12-14)
- [x] 후보 n1 판정 (GLM-5.4 loop transformer, junk=false, worthiness=82) 및 심층 리서치
- [x] 앵글 2개(podcast, x_article) 작성 후 finalize
- [x] 새 폴더 `doc/04_AI_코딩_스킬/` 생성 + `index.md` + 날짜 문서 작성
- [x] `doc/index.md` 목차에 새 폴더 등록
- [x] 일일 기록 `doc/todo/daily/2026-12-14_AI코딩스킬-라스트30데이즈.md` 작성
- [x] 프로젝트 스킬 `.agents/skills/daily-ai-study/SKILL.md` 생성
- [ ] 문서에 적은 실습 후보 실행 (아직 시작 안 함)

## Current state
- 동작함: last30days 디스커버리 프로토콜 전체(후보 수집 → 판정 → 리서치 → 앵글 → finalize). 최종 브리프는 HN·GitHub 근거로 토픽 1개가 컨피던스 플로어 통과.
- 실행 중인 서버·백그라운드 프로세스: 없음. 열린 세션: 없음.
- 원시 산출물(저장소 밖, 엔진 save dir `C:\Users\rock8\Documents\Last30Days`): `ai-coding-discover-raw.md`, `discover-nominations.json`, `discover-pending.json`.
- 작업 트리: 이번 작업에서 추가/수정한 것은 아래 Key files 목록뿐. 그 외 다수의 수정(M) 파일과 미추적(??) 항목은 이전 세션이 남긴 것으로 이번 작업과 무관하며 건드리지 않았다.
- `doc/index.md`는 기존 CRLF 파일이라 편집 시에도 CRLF가 유지됨 (삭제 0줄, 추가 4줄).

## Blockers and open questions
- Reddit 수집 불가: 이 네트워크에서 HTTP 403 Blocked + r/all 스키마 드리프트. → 브리핑이 HN·GitHub 중심으로 편향됨.
- X, Digg 소스 미설정(`~/.config/last30days/.env` 설정 필요, 값은 이 문서에 기록하지 않음).
- 도메인 게이트("AI coding") 특성상 이번 창에서 플로어 통과 토픽이 1개뿐 - 더 넓히려면 도메인 키워드를 바꾸거나 X·Reddit을 설정해야 함.
- 실습 후보 3개는 제안일 뿐 실행 여부는 미정.

## Next steps
1. 실습 1순위 실행: OpenRouter에서 GLM-5.4로 `web_server`의 작은 과제 하나를 맡기고 `npm test`, `npm run lint`로 검증.
2. 실습 2순위: `practice/mini-loop-transformer/`에 같은 블록을 N회 재사용하는 미니 루프 트랜스포머를 구현하고 동일 파라미터 스택형과 비교(loss·shape·params).
3. 실습 3순위: https://z.ai/blog/glm-5.4 를 읽고 루프 트랜스포머 포인트를 `study/`에 한국어 요약으로 추가.
4. 매일 반복할 때: `daily-ai-study` 스킬을 로드해 같은 절차 실행 (도메인만 요청에 맞게 변경).

## Key files
- `doc/04_AI_코딩_스킬/index.md`: 새 폴더의 목차·작성 규칙 (앞으로 실행별 문서를 쌓는 곳).
- `doc/04_AI_코딩_스킬/2026-12-14_GLM-5.4_루프_트랜스포머_실습.md`: 이번 브리핑 + 실습 후보 3개 문서.
- `doc/index.md`: 새 폴더 등록(04 항목 추가).
- `doc/todo/daily/2026-12-14_AI코딩스킬-라스트30데이즈.md`: 일일 기록(한 일·배운 점·문제·다음 할 일).
- `.agents/skills/daily-ai-study/SKILL.md`: 이 반복 절차를 고정한 프로젝트 스킬(명령·템플릿·흔한 실수 포함).
- `C:\Users\rock8\Documents\Last30Days\ai-coding-discover-raw.md`: 엔진 원시 브리프(저장소 밖).

## Verification
- `python ~/.agents/skills/last30days/scripts/last30days.py --resolve-save-dir` → `C:\Users\rock8\Documents\Last30Days`.
- leg 1: 후보 1개(n1). leg 2: "1 topic cleared the floor" (HN 댓글 390·포인트 1,209, GitHub 댓글 5, 인터랙션 1,604). leg 3: "Saved output to ...ai-coding-discover-raw.md" + 브리프 출력.
- 새/수정 파일 바이트 검사: 모두 BOM=False, CR=0 (한글 UTF-8, LF) - `doc/index.md`는 기존 CRLF 유지, `git diff --numstat`에서 4줄 추가·0줄 삭제(줄바꿈 재작성 없음).
- 코드 변경이 없어 테스트·린트는 실행하지 않음.
