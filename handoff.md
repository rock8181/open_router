# Handoff — 2026-12-09 (AI 트렌드 서버 5001 구축 · superpowers 설치)

이 문서는 다음 세션에서 이어서 작업할 수 있도록 이번 작업의 상태를 정리한 핸드오프입니다.

## 이번에 한 일 (요약)

1. **superpowers 스킬 설치** (사용자 요청)
   - `find-skills`로 `obra/superpowers`를 찾아 `npx skills add obra/superpowers -y`로 15개 스킬을 `.agents/skills/`에 설치.
   - brainstorming → builder-check 서브에이전트 리뷰 → writing-plans → executing-plans(TDD) 흐름으로 작업.
2. **`ai-trends-server/` 신규 구축** (5001 포트, 기존 `web_server` 무영향)
   - Express + node-cron + dotenv, 루트 `.env` 키를 서버에서만 사용.
   - 수집: Hacker News, arXiv, AI 랩 RSS 5종, Google News(SerpAPI) + 6시간 cron + 수동 수집 API.
   - 저장: `data/items.json` (URL 정규화 SHA-1 중복 제거, 원자적 쓰기, 쓰기 직렬화, `MAX_ITEMS` 보존 정책).
   - API: `/api/health`, `/api/items`(목록·검색·필터·페이지네이션), `/api/items/:id`, `/api/items/:id/summarize`(LLM), `/api/collect`, `/api/status`, `/api/sources`.
   - UI: 모바일 퍼스트 대시보드(검색·태그/소스 필터·다크 모드·읽음/북마크·AI 요약 버튼) + `/status.html` + PWA(manifest·서비스워커).
   - 보안: CSP 등 보안 헤더, 슬라이딩 윈도 레이트 리밋, 루프백 외 요청은 `ADMIN_TOKEN` 필수(실패-클로즈), 외부 데이터 `textContent` 렌더링.
3. **문서·기록**
   - 설계: `doc/superpowers/specs/2026-12-08-ai-trends-server-design.md`
   - 계획: `doc/superpowers/plans/2026-12-08-ai-trends-server-phase1.md`
   - 일일 기록: `doc/todo/daily/2026-12-09_AI트렌드서버_웹서버_구축.md`
   - README / 검증 체크리스트: `ai-trends-server/README.md`, `ai-trends-server/VERIFICATION_CHECKLIST.md`
   - 학습 노트 9편: `study/ai-trends-server-2026-12-09/index.md`

## 현재 상태

- 서버: `http://127.0.0.1:5001` 실행 중 (cron `0 */6 * * *`). 데이터 `ai-trends-server/data/items.json` 2,559건 (gitignore됨).
- 커밋: `e5f4e0e` (로컬 `master`). **push는 하지 않음** — 사용자 확인 후 진행.
- `LLM_MODEL` 미설정: AI 요약은 503 안내를 반환. 모델 ID를 `.env`에 넣으면 즉시 동작.

## 검증 상태

- `npm test` (ai-trends-server): **27/27 통과**.
- `npm run e2e`: **10/10 통과**.
- 실수집: 2,559건 저장, 재수집 시 신규 0건 (중복 제거 확인).
- ego-browser 실브라우저 검증: 카드·검색·태그 필터·다크 모드·읽음/북마크(localStorage)·AI 요약 503 토스트·상태 페이지·서비스워커 등록 확인. 모바일 390px 가로 오버플로 0 (수정 후).

## 남은 일 / 주의사항

- **남은 스프린트**: S16 자동 태그, S18 무한 스크롤, S21 웹훅 알림, S22 GitHub Trending 소스, S23 소스 확장, S24 캐시, S27 접근성 감사, S29 운영 문서, S30 최종 검증·회고. 상세: `study/ai-trends-server-2026-12-09/09_스프린트_진행_현황_30.md`.
- 서버 재시작 시 `Get-NetTCPConnection -LocalPort 5001 -State Listen`으로 실제 PID를 확인하고 종료할 것 (래퍼 프로세스와 리스너 PID가 다를 수 있음).
- Ego Lite 업데이트 안내(0.6.4.32)가 계속 표시됨. 사용자 승인 없이 `ego-browser upgrade` 금지.
- 작업 트리에 이전부터 있던 다른 수정 파일(`api/`, `practice/`, `public/` 등)은 건드리지 않았고 커밋에도 포함하지 않음.
- `.env`는 git에 포함되지 않음 (키 노출 금지 유지).

## 공부 문서

이번에 배운 내용을 주제별 문서로 정리했다:
[`study/ai-trends-server-2026-12-09/index.md`](study/ai-trends-server-2026-12-09/index.md)

## 관련 기록

- 일일 기록: [`doc/todo/daily/2026-12-09_AI트렌드서버_웹서버_구축.md`](doc/todo/daily/2026-12-09_AI트렌드서버_웹서버_구축.md)
- 설계 문서: [`doc/superpowers/specs/2026-12-08-ai-trends-server-design.md`](doc/superpowers/specs/2026-12-08-ai-trends-server-design.md)
- 구현 계획: [`doc/superpowers/plans/2026-12-08-ai-trends-server-phase1.md`](doc/superpowers/plans/2026-12-08-ai-trends-server-phase1.md)
- 프로젝트: [`ai-trends-server/README.md`](ai-trends-server/README.md)
