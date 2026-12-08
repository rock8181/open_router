# 01. superpowers 워크플로우로 기획→설계→구현→검증 진행하기

- 학습일: 2026-12-09
- 방법: `obra/superpowers` 스킬 설치 후 실제 프로젝트에 적용
- 상태: 완료

## 설치

```powershell
npx --yes skills find superpower        # 생태계 검색
npx --yes skills add obra/superpowers -y # 15개 스킬을 .agents/skills/에 설치
```

설치된 핵심 스킬: `using-superpowers`, `brainstorming`, `writing-plans`, `executing-plans`,
`test-driven-development`, `verification-before-completion`, `dispatching-parallel-agents` 등.

## 실제 적용 순서

1. **using-superpowers** — 작업 전에 관련 스킬을 먼저 확인하라는 규칙. "Let's build X" → brainstorming 먼저.
2. **brainstorming** — 요구가 불명확하면 질문으로 구체화한다. 이번 세션에서는:
   - 기존 `web_server` 확장 vs 새 독립 서버 → 사용자가 "새 독립 서버" 선택
   - 설계 문서 작성 → **builder-check 서브에이전트**가 6개 질문을 던짐 (ADMIN_TOKEN 정책, 완료 정의, 읽음/북마크 저장 위치, LLM 모델·비용, 모바일의 의미, 모니터링 검증)
   - 6개 모두 사람이 아니라 빌더가 결정할 수 있는 항목이라 문서에 `결정 사항`으로 기록
   - HARD-GATE: 설계 승인 전에는 코드 금지. 사용자가 "묻지 말고 진행"을 선언해 게이트 해제
3. **writing-plans** — `doc/superpowers/plans/2026-12-08-ai-trends-server-phase1.md`에
   파일 구조, 인터페이스, TDD 단계, Review Focus(입력 계열별 실패 모드)를 담은 계획 작성.
4. **executing-plans** — Native 실행(직접 구현). 각 태스크마다 RED→GREEN, 완료 계약(테스트 출력 확인) 준수.
   Windows에는 스킬의 bash 스크립트가 없으므로 todo 목록 + 일일 기록을 원장(ledger)으로 대체 (Ruling).
5. **verification-before-completion** — "통과했을 것이다"가 아니라 실제 실행 출력으로 확인 후 완료 보고.

## 배운 점

- 스킬은 지식이 아니라 **프로세스**를 강제한다: 질문 없이 뛰어드는 것을 막고, 설계 없이 구현하는 것을 막는다.
- builder-check는 서브에이전트에게 문서만 보여주고 "계획을 세울 때 불명확한 것"을 묻는 방식이라, 작성자가 당연하다고 넘긴 빈틈을 잡아낸다.
- 사용자가 질문을 옵트아웃하면 프로세스 게이트는 해제되지만, 계획 문서·TDD·검증 기록은 그대로 유지하는 것이 안전하다.

## 관련 문서

- [02. AI 뉴스 수집 파이프라인](02_AI_뉴스_수집_파이프라인.md)
- [06. 테스트 전략](06_테스트_전략_node_test.md)
- [09. 스프린트 진행 현황](09_스프린트_진행_현황_30.md)
