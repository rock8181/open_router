---
title: 오늘의 이슈 트렌드 2026-12-19 — raven-1, 긴 에이전트 궤적을 싸게 채점하기
tags: [daily-topic, trend, langchain, llm-eval, voc-ai]
---

# 오늘의 이슈 트렌드 (2026-12-19)

LangChain이 2026-12-16 공개한 raven-1은 에이전트 실행 전체 기록(궤적, trajectory)을 읽고 평가 질문에 답하는 전용 모델이다.

- 문제: 에이전트 궤적이 길어져 평가 자체가 비싸다. LangChain 내부 표본 700개 스레드 중 22개(약 3.1%)가 100만 토큰을 넘었고 최장은 660만 토큰이었다.
- 방식: 7천만 파라미터 필터 모델이 궤적을 128토큰 청크로 읽어 질문과 관련된 부분만 고르고, 결정 모델이 압축된 부분만 보고 최대 10개 질문에 한 번에 답하며 근거 구간(evidence span)을 지목한다. 최대 500만 토큰까지 지원한다.
- 숫자(LangChain 내부 벤치마크, 질문·답변 23,767쌍): 77.3점, 궤적 1,000개당 1.14달러. Claude Opus 5.5 정확도의 약 90%를 약 450배 낮은 비용으로 낸다고 주장한다. 중앙값 궤적은 7만 2천 토큰, 95백분위는 160만 토큰이었다.
- 가격: 요청당 0.00075달러 + 입력 100만 토큰당 0.0025달러(20만 토큰 초과분은 20% 요율). LangSmith Online Evaluators에서 2026-12-31까지 무료, 베타.
- VOC 적용: 답변 한 건이 아니라 도구 선택·조회 순서·근거 사용까지 전체 과정을 채점하고, 틀린 지점의 근거 구간을 바로 확인할 수 있다. 단, 사내 VOC 궤적을 외부 서비스로 보내는 것은 보안 검토가 먼저다. 내부 벤치마크 수치이므로 우리 Golden Data로 재검증해야 한다.

- 트렌드 플레이어: `/trend/2026-12-19.html`

## 출처
- LangChain 공식 발표 (2026-12-16): https://www.langchain.com/blog/raven-1-evaluating-agent-trajectories
- LangChain 기술 글 (2026-12-16): https://www.langchain.com/blog/how-we-built-raven-1-million-token-trajectories
