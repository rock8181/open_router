---
title: 폐쇄 루프 에이전트 평가 — 총점 대신 원자 체크리스트 (2026-12-20)
tags: [daily-topic, voc-ai, llm-eval, agent, golden-data]
---

# 폐쇄 루프 에이전트 평가 — 총점 대신 원자 체크리스트 (2026-12-20)

VOC AI를 "잘 답변하는 AI"에서 "스스로 평가하고 실패 원인을 찾아 개선하는 시스템"으로 옮기는 첫 설계. 오늘의 메인 주제는 2026-12-13 개정된 논문 Closed-Loop Agent Evaluation(arXiv:2611.07051, v1 2026-11-04 제출, v2 2026-12-13 개정)이다.

- 흐름: 답변·궤적 수집 → LLM은 원자 단위 yes/no만 수집 → 버전 관리되는 결정적 규칙이 결론 계산 → 두 모델 교차 채점해 κ로 신뢰도 확인 → 실패만 Golden Data로 → 수정 후 회귀 게이트로 배포 판단
- 핵심 전환: LLM-as-judge에게 "몇 점?"을 묻지 않는다. "근거 문서를 인용했는가, 절차 단계를 빠뜨렸는가, 담당 부서를 안내했는가" 같은 원자 항목만 yes/no로 묻고, 합산·판정은 규칙이 한다. 규칙은 버전 관리되므로 어제 점수와 오늘 점수를 같은 자로 비교할 수 있다.
- 숫자(논문 사례, 중국어 비즈니스 분석 에이전트 실사용 8,537턴·4,393세션): 원자 데이터+규칙 방식이 직접 LLM 점수보다 신뢰도가 높았다(ICC 0.86 vs 0.81, κ 0.81 vs 0.63). 문제 세션 55개 중 실행 오류만으로는 6개만 잡혀, trace 모니터링만으로는 문제의 89%를 놓쳤다.
- 회귀 게이트 주의: 턴 단위 검정은 오경보 98%, 사용자 단위 클러스터 보정 후 4.5%. 같은 사용자의 반복 질문을 독립 표본으로 세면 멀쩡한 배포도 막힌다.
- VOC 적용 예시: "담당자 추가가 안 됩니다" 답변을 원자 항목으로 쪼갠다 — 권한 상태를 조회했는가 / 장애 공지를 확인했는가 / 절차를 순서대로 안내했는가 / 근거 문서를 인용했는가 / 안 되면 2선 담당을 안내했는가. 항목별 실패율이 곧 개선 우선순위다.
- 한계: 에이전트 1개·중국어 1개 사례, 채점 표본 107세션으로 작고, 모델 간 합의는 정확성과 다르다. 사람 gold set 대조가 다음 단계이며, 우리 Golden Data로 재검증해야 한다. v2에서 무엇이 바뀌었는지는 미확인(수치는 v1 본문 기준).

## 오늘의 브리핑 후보 3가지

1. **Closed-Loop Agent Evaluation** (arXiv:2611.07051, v1 2026-11-04, v2 2026-12-13) — 메인 주제. VOC 적용: judge를 원자 체크리스트로 바꾸고 규칙으로 합산, κ<0.6 항목은 정의 재작성 전까지 지표에서 제외. 기대 지표: 항목별 실패율, 교차 채점 κ, 회귀 오경보율. https://arxiv.org/abs/2611.07051v1
2. **AWS UAEF — Universal Agent Evaluation Framework** (2026년 11월 공개, 정확한 일자는 원문에서 미확인) — 36개 지표×7개 차원, trace를 공통 형식으로 바꿔 결정적 지표(도구 선택 정확도 등)와 LLM judge 지표를 함께 채점, 베이스라인 대비 5% 하락 시 회귀 분류. VOC 적용: 도구 자체보다 trace 표준화와 `expected_tool_calls` 채점 방식 차용. 한계: Bedrock·DynamoDB 등 AWS 의존, 사내망 환경과 충돌 가능. https://aws.amazon.com/blogs/machine-learning/uaef-a-framework-agnostic-system-for-closed-loop-evaluation-of-ai-agents
3. **NIST AI 800-3** (2026-02-17 발행, 최신 뉴스가 아닌 평가 통계 방법론) — benchmark accuracy(Golden Dataset에서의 점수)와 generalized accuracy(실제 VOC 전체에서의 성능)를 구분하고 신뢰구간을 함께 본다. VOC 적용: "Golden 200건에서 2%p 개선"이 신뢰구간 안이면 개선 선언 금지, 문항 난이도로 Golden Dataset의 쉬운 문항 편중 점검. https://www.nist.gov/publications/expanding-ai-evaluation-toolbox-statistical-models

## 오늘 실제로 적용해볼 것

실습에서 원자 체크리스트 채점과 κ 계산을 직접 돌려본 뒤, 실제 VOC 답변 20건을 골라 원자 항목 5개로 두 모델이 교차 채점하게 하고 항목별 κ를 구한다. 통과 기준: κ≥0.6인 항목만 지표로 채택하고, 그 아래 항목은 정의를 다시 쓴다.

- 학습 문서(사이트): `/closed-loop-eval.html`
- 실습: `practice/closed-loop-eval/` (체크리스트 채점·κ·회귀 게이트를 직접 조작)
- 트렌드 플레이어: `/trend/2026-12-20.html`

## 출처
- Closed-Loop Agent Evaluation: Layered Measurement and Self-Calibration (arXiv:2611.07051, v2 2026-12-13): https://arxiv.org/abs/2611.07051v1
- AWS — UAEF, a framework-agnostic system for closed-loop evaluation of AI agents (2026년 11월): https://aws.amazon.com/blogs/machine-learning/uaef-a-framework-agnostic-system-for-closed-loop-evaluation-of-ai-agents
- NIST AI 800-3 — Expanding the AI Evaluation Toolbox with Statistical Models (2026-02-17): https://www.nist.gov/publications/expanding-ai-evaluation-toolbox-statistical-models
