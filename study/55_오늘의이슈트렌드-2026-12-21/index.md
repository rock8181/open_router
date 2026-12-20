---
title: 오늘의 이슈 트렌드 2026-12-21 — judge 점수 보정, 통과율 82%의 진실
tags: [daily-topic, trend, voc-ai, llm-eval, llm-as-judge]
---

# 오늘의 이슈 트렌드 (2026-12-21)

VOC AI 최신 기술 브리핑 2회차. 메인 주제는 2026-12-15 제출된 From Judge Scores to Assurance Evidence(arXiv:2612.25066)이다.

- 문제: LLM-as-judge 통과율을 그대로 보고하면 judge 자신의 오류까지 섞인 숫자를 시스템 성능으로 착각한다. 편향 방향도 모르고, 신뢰구간은 실제보다 좁게 나온다.
- 방식: 사람 라벨 소표본으로 judge의 민감도·특이도를 재고, Rogan–Gladen 보정식으로 진짜 통과율을 추정하며, 보정 불확실성까지 포함한 신뢰구간으로 보고한다.
- 숫자: JailbreakBench judge 보고 34.0% → 보정 27.0%(95% CI 15.1~39.0%). 논문 예시에서는 보정이 배포 기준선을 넘기고 구간을 거의 6배 넓혔다. VOC 예시(통과율 82%, 민감도 97%, 특이도 60%)는 보정 73.7%, 구간 폭 6.8%p→21.1%p.
- VOC 적용: Golden Data를 채점 기준만이 아니라 judge 보정 표본으로 쓰고, 대시보드에는 원시 통과율이 아닌 보정값과 구간 하한을 올린다.
- 함께 본 후보: Criterion-Level LLM Judging(arXiv:2612.24087, 2026-12-15, Ocado 운영 데이터 63쌍·기준 182개, 기준별 개별 호출이 사람 판단과 가장 일치), Hierarchical LLM-as-a-Judge(arXiv:2612.22542, 2026-12-14, 신호 1,000개를 스코어카드로 압축해 Go/No-Go 권고, 비교 교란 지적 있음).
- 한계: 보정 표본 비용, judge 오류율의 시간 drift, 후보 논문들의 작은 표본. 우리 데이터로 재검증 필요.

- 트렌드 플레이어: `/trend/2026-12-21.html`
- 학습 문서: `/judge-calibration.html`, 실습: `/practice/judge-calibration/index.html`

## 출처

- https://arxiv.org/abs/2612.25066 (2026-12-15 제출)
- https://arxiv.org/abs/2612.24087 (2026-12-15 제출)
- https://arxiv.org/abs/2612.22542 (2026-12-14 제출)
