---
title: "오늘의 이슈 트렌드 2026-12-18 — 도구 검색과 가벼운 하네스"
tags: [daily-trend, langchain, deepagent, voc-ai]
---

# 오늘의 이슈 트렌드 (2026-12-18)

핵심 한 문장: 에이전트의 경쟁력은 모델만이 아니라, 필요한 도구와 맥락만 골라 넣는 설계에서 갈립니다.

## 1. LangChain 1.6 도구 검색 (12월 10일, 베타)
- 발표 사실: ToolSearchMiddleware가 기본 기능으로 추가됐다.
- 핵심: 모든 도구 설명을 매번 프롬프트에 넣지 않고, BM25 키워드·임베딩 의미 검색으로 필요한 도구만 불러온다. 사용자별 도구 목록, Anthropic/OpenAI 네이티브 도구 검색도 지원.
- 제한: 아직 베타. 도구를 숨기는 것은 권한 통제가 아니며, 인가는 별도로 강제해야 한다.
- 의미: 시스템마다 도구가 많은 통합 VOC에서 질문에 맞는 도구만 골라 정확도를 높이는 데 바로 닿는다.
- 출처: https://docs.langchain.com/oss/python/releases/changelog

## 2. Deep Agents 경량화
- 핵심 수치: 기본 프롬프트·도구 설명 축소로 기본 에이전트 한 턴 입력 토큰 5,395 → 1,895 (65% 감소, 공식 평가에서 품질 회귀 없음).
- 변화: 계획(todo) 기능은 선택 사항이 됐다.
- 의미: 가벼워진 만큼 실시간 VOC DB·사용자 정보·부서·시스템 이슈 같은 실시간 컨텍스트에 자리를 줄 수 있다.
- 출처: https://docs.langchain.com/oss/python/releases/changelog

## 3. Perplexity 코딩 에이전트 (12월 17일 보도)
- 보도 내용: Perplexity for Engineering이 Mac 앱·CLI로 출시, 로컬·원격·클라우드 실행, 사내 PR의 80%가 이 도구로 제작됐다고 함.
- 구분: 공식 발표가 아닌 보도 기준.
- 의미: AI로 소프트웨어를 개발하는 방식이 실험에서 일상 업무로 넘어가는 신호.
- 출처: https://diffvibe.com/articles/perplexity-for-engineering-launches-as-a-coding-agent-on-mac-and-cli

## 영상
- /trend/2026-12-18.mp4 (약 95초, 한국어 내레이션·자막)
