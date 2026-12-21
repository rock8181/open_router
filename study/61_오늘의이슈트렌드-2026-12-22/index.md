---
title: 오늘의 이슈 트렌드 2026-12-22 — 근거 없음 게이트, 충실하지만 틀린 답변
tags: [daily-topic, trend, voc-ai, rag, abstention]
---

# 오늘의 이슈 트렌드 (2026-12-22)

VOC AI 최신 기술 브리핑 3회차. 메인 주제는 2026-12-15 제출된 Faithful but Wrong(arXiv:2612.23682)과, 답불가 문항을 만든 Faithful or Silent?(arXiv:2612.28091, 2026-09-01 제출 — 최신 논문은 아니다)이다.

- 문제: 검색 문서에 답이 없어도 충실도(groundedness) 지표는 거의 안 떨어지고, 모델은 주제가 비슷한 문서가 있으면 그럴듯하게 답한다. 충실하지만 틀린 답변이다.
- 숫자: 답이 컨텍스트에 있을 때 정답률 68.5%, 없을 때 2.3%인데 groundedness는 79.9%→71.3%만 움직였다(421개 질의). 로마자 표기 시 정답률 −21.6%p에도 어휘 groundedness는 −1.0%p였다. 답불가 테스트에서는 한 계열의 false-answer rate가 BM25 12.4%에서 강한 dense 검색 32.8%로 올랐다.
- 방식: 답변 전에 근거 충분성을 판정하는 게이트를 둔다. 주제 유사도가 아니라 증거 지지를 보고, 부족하면 보류·2선 이관하거나 질의를 재작성해 재검색한다(rank fusion으로 격차 34.4% 회복 보고).
- VOC 적용: 답불가 Golden 세트로 false-answer rate를 상시 측정하고, 충실도만이 아니라 근거 존재 여부와 정답률을 함께 모니터링한다. reason-first 프롬프트는 계열마다 효과가 뒤집혀(절반/무효/2배) 게이트를 대신할 수 없다.
- 함께 본 후보: When Do Agents Go Wrong(arXiv:2612.10794, 2026-12-07, 궤적 메타지표 TUE/PDD/RAC·7종 실패 분류, 세부 수치 미확인), RAGLynx Validate the Evaluator(arXiv:2612.19492, 2026-12-11, 평가자 정확도 90.7% vs RAGChecker 66.3% vs RAGAS 46.0%, 자기 rubric 유리함 주의).
- 한계: 다국어 로마자 맥락의 수치, entailment 구간 넓음, 보조 논문은 2026-09-01 제출. 임계값은 우리 데이터로 재검증 필요.
- 오늘의 실험: 답불가 VOC 질의 50건으로 false-answer rate 측정, 게이트 임계값 조정. 통과 기준 false-answer ≤5%, 답가능 정답률 하락 ≤3%p.

- 트렌드 플레이어: `/trend/2026-12-22.html`
- 학습 문서: `/abstention-gate.html`, 실습: `/practice/abstention-gate/index.html`

## 출처

- https://arxiv.org/abs/2612.23682 (2026-12-15 제출)
- https://arxiv.org/abs/2612.28091 (2026-09-01 제출)
- https://arxiv.org/abs/2612.10794 (2026-12-07 제출)
- https://arxiv.org/abs/2612.19492 (2026-12-11 제출)
