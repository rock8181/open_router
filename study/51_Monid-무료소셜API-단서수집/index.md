---
title: "Monid 무료 소셜 API — 트렌드 단서를 스스로 끌어오는 방법"
tags: [monid, social-api, trend, voc-ai, ai-coding, agent-tools]
---

# Monid 무료 소셜 API — 단서 수집 (2026-12-20)

핵심 한 문장: Monid는 여러 데이터 도구를 하나의 키 뒤에 모아 둔 게이트웨이라, 에이전트가 유튜브·틱톡·레딧을 직접 검색해 트렌드 단서를 먼저 끌어올 수 있다.

## 1. 문제: 단서는 사람이 던져줘야 했다

지금까지 매일 자정 루프의 후보는 사람이 링크를 던져주거나, 웹 검색으로 공식 발표와 논문을 뒤져 찾는 방식이었다. 유튜브 쇼츠나 틱톡에서 먼저 뜨는 실무 팁, 레딧에서 논의되는 도구 비교 같은 신호는 사람이 발견해 알려주기 전까지 루프에 들어오지 못했다. 단서 수집의 병목이 사람의 발견 속도에 묶여 있던 셈이다.

## 2. Monid 개념: 도구 게이트웨이

Monid는 LLM 게이트웨이인 OpenRouter의 도구 버전이다. 모델 호출이 아니라 도구 호출을 라우팅한다.

- **하나의 키, 하나의 잔액** — 제공자마다 가입하고 키를 받는 대신 Monid 키 하나로 수백 개 엔드포인트를 쓴다.
- **discover → inspect → run** — 필요한 것을 말로 설명하면 맞는 엔드포인트를 찾고(discover), 입력 형식과 가격을 먼저 확인한 뒤(inspect), 실행한다(run).
- **가격 먼저 확인** — inspect가 호출당 정확한 가격을 보여준다. 실행 전에 비용을 아는 것이 이 구조의 핵심 안전장치다.
- 결과는 구조화된 JSON으로 돌아와 에이전트가 바로 이어서 처리할 수 있다.

## 3. 무료 sft 엔드포인트와 한도

Simple Free Tools(sft) 제공자의 무료 엔드포인트가 있어 비용 없이 소셜 검색을 쓸 수 있다.

- 유튜브 검색 `/free/youtube/search`, 그 밖에 틱톡·레딧·인스타그램·X·링크드인 검색과 유튜브 자막 등
- 무료 한도: **시간당 50회, 하루 200회**를 소셜 도구들이 공유하고, 모든 sft 엔드포인트 합쳐 하루 300회. 워크스페이스 단위다.
- 공개 데이터만 다룬다. 비공개·삭제된 대상은 404로 돌아온다.
- **유료 주의**: 무료가 아닌 엔드포인트는 워크스페이스 잔액에서 호출당 과금된다. inspect로 가격을 확인하지 않고 run하지 않으며, 유료 실행은 사전 확인을 거친다. 무료 한도는 언제든 바뀔 수 있으니 가격 0 표기를 매번 확인한다.

## 4. 우리 연결 상태와 헬퍼

2026-12-20에 Monid 계정을 만들고 API 키를 보안 저장소에 연결했다. 키 값은 문서·코드·채팅 어디에도 남기지 않는다.

헬퍼 사용법:

```bash
python3 ~/workspace/custom-connectors/custom.monid/bin/monid.py discover "youtube search"
python3 ~/workspace/custom-connectors/custom.monid/bin/monid.py inspect sft /free/youtube/search
python3 ~/workspace/custom-connectors/custom.monid/bin/monid.py run sft /free/youtube/search '{"body":{"query":"LLM evaluation","limit":5}}'
```

원칙 두 가지:

- **검색어는 공개 키워드만.** 사내 시스템명, 내부 이슈, 개인 정보는 검색어로 보내지 않는다.
- **inspect 없이 run 없음.** 가격과 입력 형식을 확인한 뒤에만 실행한다.

## 5. 실제 검증 예시 (2026-12-20)

연결 직후 무료 유튜브 검색으로 `LLM evaluation RAGAS DeepEval`을 조회했다.

- 비용 **0원**으로 영상 목록이 돌아왔다. 각 항목에 제목, 채널, 조회수, 길이, 게시일, 설명 스니펫이 들어 있다.
- 상위 결과는 RAGAS와 DeepEval을 비교하는 2026년 영상들이었다. 우리 VOC AI 평가 주제와 바로 맞닿은 단서가 사람 개입 없이 수집된 것이다.
- 다만 검색 결과의 설명 스니펫은 원문 검증이 아니다. 후보로만 쓰고, 실제 주제 채택은 원문과 공식 문서 확인 뒤에 한다.

## 6. 매일 자정 루프에서 쓰는 방식

자정 루프의 단서 수집 갈래를 하나 더 연다.

1. **키워드 풀** — VOC AI 평가, LLM-as-a-Judge, RAG 평가, 에이전트 평가, Golden Dataset 같은 축에서 그날의 검색어를 고른다.
2. **소셜 단서 수집** — Monid 무료 검색으로 유튜브·틱톡·레딧에서 최근 인기 콘텐츠와 논의 방향을 끌어온다. 잘된 영상의 자막 첫 문장(훅) 분석은 트렌드 플레이어 도입부에도 쓸 수 있다.
3. **원문 검증** — 소셜 단서는 후보일 뿐이다. 발표일, 원문 링크, 공식 문서를 확인해 검증된 것만 그날의 문서·실습 주제로 채택한다. 검증 안 된 주장은 브리핑에 사실로 쓰지 않는다.
4. **기록** — 어떤 단서를 어디서 가져왔는지 출처를 남겨, 다음 날 같은 단서를 중복 수집하지 않는다.

공식 발표·논문 갈래와 소셜 갈래를 함께 쓰면, 검증된 기술과 현장의 관심 신호를 같이 볼 수 있다.

## 출처

- 영상: https://youtube.com/shorts/cvgYJvJOinw — 틱톡·유튜브를 긁어오는 무료 API(Monid) 소개
- Monid 문서: https://monid.ai/docs
- Monid API 빠른 시작: https://monid.ai/docs/guide/quickstart-api
- Monid 스킬 파일: https://monid.ai/SKILL.md
