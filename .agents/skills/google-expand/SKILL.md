---
name: google-expand
description: Google 검색(agent-browser)으로 답변을 찾고, 결과를 확장/심화해 정리하는 스킬. 사용자가 특정 주제에 대해 질문하면 agent-browser로 google.com에서 검색해 정보를 수집한 뒤, 원문 요약 + 보충 배경 + 관련 맥락 + 실용적 적용 근거로 구성된 확장 답변을 생성합니다. allowed-tools: Bash(agent-browser:*)
---

# google-expand

Google 검색을 통해 정보를 수집하고, 검색 결과를 바탕으로 답변을 확장(심화 보충)하는 스킬입니다.

## 동작 흐름

1. 사용자 질문 접수 (예: "React Server Components란 무엇인가")
2. agent-browser로 `google.com` 접속 → 검색어 입력 → 검색 실행
3. 상위 검색 결과 페이지에서 본문/스니펫/링크 추출 (접근성 트리 기반 element ref 사용)
4. 수집된 정보를 바탕으로 확장 답변 작성:
   - **핵심 요약**: 검색 결과 기준 한 줄~세 줄 요약
   - **보충 배경**: 개념 기원, 문제 배경, 왜 등장했는지
   - **상세 동작**: 원리, 주요 특징, 동작 메커니즘
   - **실용 적용**: 예시 코드/시나리오, 사용 시 주의점
   - **참고 출처**: 수집한 검색 결과 링크 목록 (제목 + URL)

## 사용 예시 (자연어 트리거)

- "React Server Components에 대해 구글에서 찾아보고 확장해서 설명해줘"
- "Next.js App Router 라우팅 원리를 구글 검색으로 조사해 확장된 답변을 줘"
- "Tailwind CSS v4의 주요 변경점을 구글에서 찾아서 정리해줘"

## 구현 시 주의사항

- agent-browser는 Chrome/Chromium CDP 기반이므로 `agent-browser install`로 브라우저를 먼저 설치해야 합니다.
- 검색 결과는 동적으로 로드되므로, 페이지 로드 완료 대기 (`wait`/`networkidle`) 후 데이터 추출합니다.
- 구글 셀렉터는 자주 변경되므로, 접근성 트리(ref `@eN`) 기반 클릭/추출을 우선 사용하고, 실패 시 텍스트 매칭 fallback을 둡니다.
- 수집한 URL은 반드시 원문 출처로 표기하여 저작권/출처 표시를 누락하지 않습니다.
- 확장 답변은 검색 결과에만 의존하지 않고, 모델의 배경 지식을 보태되 factual한 내용은 검색 출처를 기반으로 합니다.

## 스킬 활성화

이 스킬을 사용하려면 대화에서 `google-expand` 스킬을 호출하거나, 위 동작 흐름에 따라 agent-browser CLI를 직접 사용해 검색 후 답변을 구성하면 됩니다.
