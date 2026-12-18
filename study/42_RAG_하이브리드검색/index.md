---
title: RAG 하이브리드 검색 (2026-12-18)
tags: [daily-topic, rag, voc-ai]
---

# RAG 하이브리드 검색 (2026-12-18)

VOC AI 답변의 근거 검색을 키우는 하이브리드 검색 학습 문서.

- 흐름: VOC 질문 → BM25 키워드 + 임베딩 의미 검색 동시 실행 → RRF 순위 융합 → 리랭킹으로 상위 선별 → 근거 붙인 답변
- BM25는 오류코드·메뉴명처럼 글자 그대로 맞는 말을, 임베딩은 풀어 쓴 질문을 잡는다.
- RRF: 점수 단위가 다른 두 목록을 순위만으로 합친다. `Σ 1/(k+순위)`, k는 보통 60.
- 리랭킹(cross-encoder)은 융합 후보 상위만 질문과 함께 다시 읽어 최종 근거를 좁힌다.

- 학습 문서(사이트): `/rag-hybrid.html`
- 실습: `practice/rag-hybrid-search/` (질문·비중·top-k·리랭킹을 바꾸며 순위 확인)

## 출처
- Anthropic — Contextual Retrieval: https://www.anthropic.com/research/contextual-retrieval
- Microsoft Learn — Hybrid Search Scoring (RRF): https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking
