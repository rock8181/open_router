# 폐쇄 루프 평가 실습 (2026-12-20)

VOC 답변 12건을 원자 체크리스트(yes/no 5항목)로 채점하는 방식을 직접 조작해 보는 순수 HTML/CSS/JS 데모. Closed-Loop Agent Evaluation(arXiv:2611.07051)의 핵심을 축소 재현했다.

- 채점 방식 전환(총점 직접 vs 원자+규칙), 두 모델 교차 채점 κ 계산, κ 기준선 슬라이더로 지표 채택/제외 판정
- 회귀 게이트: 턴 단위 검정 vs 사용자 클러스터 보정의 오경보율 비교
- 학습 문서: `/closed-loop-eval.html`, `study/48_폐쇄루프-에이전트평가-원자체크리스트/`
- 실행: `/practice/closed-loop-eval/index.html`
