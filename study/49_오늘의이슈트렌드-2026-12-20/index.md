---
title: 오늘의 이슈 트렌드 2026-12-20 — 폐쇄 루프 평가, 총점 대신 원자 체크리스트
tags: [daily-topic, trend, voc-ai, llm-eval, agent]
---

# 오늘의 이슈 트렌드 (2026-12-20)

VOC AI 최신 기술 브리핑 첫 회차. 메인 주제는 2026-12-13 개정된 Closed-Loop Agent Evaluation(arXiv:2611.07051, v1 2026-11-04)이다.

- 문제: LLM-as-judge 총점은 채점할 때마다 흔들리고, 왜 틀렸는지 알려주지 않는다. 실행 오류 모니터링만으로는 문제 세션의 89%를 놓쳤다(논문 사례 107세션 중 문제 55개, 실행 오류로 잡힌 것은 6개).
- 방식: LLM은 원자 단위 yes/no 데이터만 수집하고, 결론은 버전 관리되는 결정적 규칙이 계산한다. 두 모델이 교차 채점해 κ로 항목 신뢰도를 확인한다.
- 숫자: 원자+규칙 방식 ICC 0.86·κ 0.81, 직접 LLM 점수 ICC 0.81·κ 0.63. 회귀 게이트는 사용자 클러스터 보정으로 오경보 98%→4.5%.
- VOC 적용: 답변을 "근거 인용 여부, 절차 누락, 담당 안내" 같은 원자 항목으로 채점하면 항목별 실패율이 곧 개선 우선순위가 되고, 실패 사례만 Golden Data로 승격할 수 있다.
- 함께 본 후보: AWS UAEF(2026년 11월, 36개 지표×7개 차원, trace 표준화 차용), NIST AI 800-3(2026-02-17, Golden 점수와 실성능의 구분·신뢰구간).
- 한계: 에이전트 1개·중국어 사례, 표본 작음, 모델 합의≠정확성. 우리 Golden Data로 재검증 필요.

- 트렌드 플레이어: `/trend/2026-12-20.html`
- 학습 문서: `/closed-loop-eval.html`, 실습: `/practice/closed-loop-eval/index.html`

## 출처
- Closed-Loop Agent Evaluation (arXiv:2611.07051, v2 2026-12-13): https://arxiv.org/abs/2611.07051v1
- AWS UAEF (2026년 11월): https://aws.amazon.com/blogs/machine-learning/uaef-a-framework-agnostic-system-for-closed-loop-evaluation-of-ai-agents
- NIST AI 800-3 (2026-02-17): https://www.nist.gov/publications/expanding-ai-evaluation-toolbox-statistical-models
