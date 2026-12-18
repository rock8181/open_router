---
title: 컨텍스트 예산 설계 — 선별과 압축 (2026-12-19)
tags: [daily-topic, context-engineering, voc-ai, agent]
---

# 컨텍스트 예산 설계 — 선별과 압축 (2026-12-19)

VOC deepagent가 RAG·실시간 VOC DB·사용자/부서 정보·시스템 이슈를 한 번에 읽을 때, 전부 넣는 것이 아니라 토큰 예산 안에서 가치 높은 것만 골라 넣는 설계.

- 흐름: 후보 컨텍스트 수집 → 토큰·가치·최신성 점수화 → 예산 안에서 선별 → 오래된 도구 결과 비우기(clearing) → 그래도 길면 요약 압축(compaction) → 근거 붙인 답변
- 컨텍스트가 길어질수록 모델의 회상 정확도는 떨어진다(context rot). 목표는 "가장 작은 고신호 토큰 집합"이다.
- 선별 기준: 질문 관련도 × 최신성 ÷ 토큰 비용. 오류코드·권한 상태처럼 짧고 결정적인 정보가 긴 과거 이력보다 우선한다.
- 도구 결과 비우기: 이미 처리한 긴 조회 결과는 한 줄 요약만 남기고 원문은 버린다. 필요하면 다시 조회하면 된다.
- 압축: 대화가 길어지면 결정 사항·미해결 이슈만 남겨 요약하고 새 컨텍스트로 이어간다. 원문 세부사항은 잃으므로 마지막 수단이다.
- 예시: "담당자 추가가 안 됩니다" — 권한 상태(짧음·결정적)와 최근 장애 공지를 넣고, 3개월 전 유사 VOC 전문 5건은 제목+결론 한 줄로 줄인다.

- 학습 문서(사이트): `/context-budget.html`
- 실습: `practice/context-budget/` (예산·전략·비우기 토글을 바꾸며 선별 결과 확인)

## 출처
- Anthropic — Effective context engineering for AI agents: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
- LangChain — raven-1: a model for evaluating agent trajectories (2026-12-16): https://www.langchain.com/blog/raven-1-evaluating-agent-trajectories
