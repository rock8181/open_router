---
title: "현대 AI 생태계 도구 지도 — 11개 층으로 보는 AI 스택 (2026-12-21)"
tags: [ai-ecosystem, ai-architecture, mcp, agent, observability, ai-security]
---

# 현대 AI 생태계 도구 지도 — 11개 층으로 보는 AI 스택 (2026-12-21)

![현대 AI 생태계 도구 지도 인포그래픽](https://pbs.twimg.com/amplify_video_thumb/2134523543006371840/img/gWKNFP3ffi28iGtm?format=webp&name=large)

> 그림 출처: Tripti Tripathi (@triptitips), X 게시물 (2026-12-20) — https://x.com/triptitips/status/2134523595376492576/video/1

한 줄 요지: AI 서비스는 모델 하나가 아니라 모델·에이전트·도구 연결(MCP)·관측·보안까지 여러 층이 맞물린 시스템이고, 품질은 각 층의 도구보다 층과 층 사이의 연결 설계에서 갈린다.

## 1. 11개 층 한눈에 보기

원본 그림은 현대 AI 스택을 아래 11개 층으로 나누고, 층마다 대표 도구를 가지선으로 붙인 지도다. 도구 이름은 층을 이해하기 위한 대표 예만 추렸다.

| 층 | 역할 한 줄 | 대표 예 |
| --- | --- | --- |
| LLM | 추론·생성의 엔진 | GPT, Claude, Gemini, Llama |
| Agentic AI | 계획·도구 선택·반복 실행을 설계하는 프레임워크 층 | LangGraph, AutoGen, CrewAI |
| RAG | 외부 지식을 검색해 근거와 함께 답하게 함 | LlamaIndex, Haystack |
| Embedding | 텍스트를 의미 벡터로 바꿔 검색 가능하게 함 | OpenAI 임베딩, Cohere, BGE |
| MCP | 모델과 외부 도구·데이터를 표준 규격으로 연결 | MCP 서버, MCP 클라이언트 |
| AI Security | 입력·출력 검사, 권한, 가드레일 | NeMo Guardrails, Guardrails AI, Lakera |
| Observability | 호출 추적, 평가, 비용·지연 측정 | LangSmith, Langfuse, Arize Phoenix |
| Memory | 대화·사용자·작업 맥락을 저장하고 다시 꺼냄 | Mem0, Zep, Letta |
| AI Agent | 실제로 작업을 수행하는 에이전트 제품·런타임 | 코딩 에이전트, 컴퓨터 사용 에이전트 |
| Automation | 정해진 흐름을 자동 실행하는 워크플로 층 | n8n, Zapier, Make |
| Vector Database | 임베딩 벡터를 저장하고 유사도 검색 | Pinecone, Qdrant, Weaviate, pgvector |

눈에 띄는 점은 Agentic AI(설계 프레임워크)와 AI Agent(실행 주체)가 따로 있다는 것이다. 그림의 층 구분이 절대 기준은 아니지만, "프레임워크를 골랐다"와 "에이전트가 일을 잘한다"가 다른 문제라는 것을 보여준다.

## 2. 이 지도는 쇼핑 목록이 아니라 의존성 그래프다

그림을 도구 카탈로그로 읽으면 "뭘 더 사야 하나"만 남는다. 의존성 그래프로 읽으면 질문이 바뀐다. 어느 층이 흔들리면 어느 층이 같이 무너지는가.

- **RAG 품질**은 답변 모델보다 검색과 임베딩에서 먼저 결정된다. 근거 문서를 못 찾으면 좋은 모델도 지어낼 수밖에 없다.
- **에이전트 신뢰성**은 도구 연결 방식, 평가, 가드레일이 받친다. 도구를 잘못 고르거나 권한이 넓으면 모델이 똑똑해도 사고가 난다.
- **메모리**는 관측 가능성이 없으면 검증할 수 없다. 무엇을 기억했고 왜 꺼냈는지 추적되지 않으면, 틀린 기억이 조용히 답변을 오염시킨다.
- **MCP**는 연결 규격인 동시에 권한·거버넌스 문제다. 어떤 도구를 누구 권한으로 열 것인가가 설계의 핵심이다.

그래서 실패는 대개 구성 요소 자체보다 **인수인계 지점**에서 난다.

> Model → Retrieval → Context → Agent → Tool → Memory → Evaluation

각 화살표마다 "넘어간 것이 맞는지 누가, 무엇으로 확인하는가"를 정해 두는 것이 도구 개수를 늘리는 것보다 중요하다.

## 3. 통합 VOC AI 답변 시스템에 대입하면

지금 만드는 통합 VOC AI 답변 시스템(deepagent가 RAG·실시간 VOC DB·사람/부서 정보·시스템 현안을 도구로 골라 답하는 구조)을 이 지도에 올려 보면, 이미 쓰고 있는 층과 비어 있는 층이 보인다.

| 지도 층 | VOC 시스템에서 해당하는 것 | 점검 포인트 |
| --- | --- | --- |
| LLM | 사내 LLM API | 모델 교체 시 평가 재실행 |
| Agentic AI / AI Agent | deepagent의 도구 선택·실행 루프 | 도구 선택 정확도, 반복 상한 |
| RAG + Embedding + Vector DB | VOC·문서 검색 | 검색 재현율, 근거 인용 여부 |
| MCP | VOC DB·사람 정보·현안 조회 도구 연결 | 도구별 권한 범위, 호출 로그 |
| Memory | 사람/부서 맥락, 이전 VOC 이력 | 무엇을 기억하고 언제 잊는가 |
| AI Security | 개인정보·권한 경계, 가드레일 | 남의 부서 정보가 새지 않는가 |
| Observability | 답변 추적, 1선·2선 답변 평가 | 실패 구간을 층별로 분리해 보는가 |
| Automation | VOC 등록 시 자동 답변, 평가·개선 루프 | 자동화 범위를 어디까지 열 것인가 |

평가·개선 루프와 연결하면 그림이 완성된다. Observability 층에서 층별 실패(검색 실패인지, 도구 선택 실패인지, 생성 실패인지)를 분리해 재고, 틀린 것만 Golden Data로 모아 해당 층을 고친 뒤 다시 평가한다. 지도의 가치는 "우리 시스템의 어느 층이 약한가"를 한 장으로 놓고 이야기할 수 있게 해 준다는 데 있다.

다음에 새 도구를 검토할 때는 이렇게 묻는 것으로 충분하다. 이 도구는 어느 층인가, 앞뒤 층과 무엇으로 연결되는가, 그 연결이 실패하면 어떻게 아는가.

## 출처

- 원본 게시물: Tripti Tripathi (@triptitips), "THE MODERN AI ECOSYSTEM - TOOLS" 인포그래픽 영상 (2026-12-20) — https://x.com/triptitips/status/2134523595376492576/video/1
- 이 문서는 원본 그림의 층 구성과 요지를 자기 말로 요약·재해석한 공부 노트이며, 도구 예시는 층 이해를 돕기 위해 선별한 것이다.
