/* 매일 AI 주제 누적 목록 — 자정 루프가 항목을 한 줄씩 추가한다. 최신 날짜가 오늘의 트렌드 공부, 나머지는 이전 공부. */
window.DAILY_TOPICS = [
  {
    "date": "2026-12-18",
    "title": "RAG 하이브리드 검색",
    "summary": "BM25 키워드와 임베딩 의미 검색을 RRF로 융합하고 리랭킹으로 좁혀 VOC 답변 근거를 놓치지 않는 법.",
    "doc": "/rag-hybrid.html",
    "practice": "/practice/rag-hybrid-search/index.html",
    "supabase": {
      "root": "study",
      "path": "42_RAG_하이브리드검색/index.md"
    }
  },
  {
    "date": "2026-12-19",
    "title": "컨텍스트 예산 설계 — 선별과 압축",
    "summary": "VOC deepagent가 읽을 후보를 가치 밀도로 골라 토큰 예산 안에 넣고, 오래된 도구 결과는 비우고 긴 이력은 압축하는 법.",
    "doc": "/context-budget.html",
    "practice": "/practice/context-budget/index.html",
    "supabase": {
      "root": "study",
      "path": "46_컨텍스트예산-선별압축/index.md"
    }
  },
  {
    "date": "2026-12-20",
    "title": "폐쇄 루프 에이전트 평가 — 총점 대신 원자 체크리스트",
    "summary": "LLM은 원자 항목 yes/no만 수집하고 규칙이 합산한다. κ로 항목 신뢰도를 확인하고 실패만 Golden Data로 올리는 VOC AI 평가 루프.",
    "doc": "/closed-loop-eval.html",
    "practice": "/practice/closed-loop-eval/index.html",
    "supabase": {
      "root": "study",
      "path": "48_폐쇄루프-에이전트평가-원자체크리스트/index.md"
    }
  },
  {
    "date": "2026-12-21",
    "title": "judge 점수 보정 — 통과율 82%는 진짜 82%가 아니다",
    "summary": "judge 통과율에는 채점자 자신의 오류가 섞여 있다. 사람 라벨로 민감도·특이도를 재서 보정 통과율과 신뢰구간으로 보고하는 법.",
    "doc": "/judge-calibration.html",
    "practice": "/practice/judge-calibration/index.html",
    "supabase": {
      "root": "study",
      "path": "54_저지점수-보정-신뢰구간/index.md"
    }
  },
  {
    "date": "2026-12-22",
    "title": "근거 없음 게이트 — 충실하지만 틀린 답변, 그리고 답변 보류",
    "summary": "근거 문서에 답이 없어도 충실도는 안 떨어지고 모델은 답해 버린다. 증거 지지를 판정하는 게이트와 답불가 Golden 세트로 false-answer rate를 재는 법.",
    "doc": "/abstention-gate.html",
    "practice": "/practice/abstention-gate/index.html",
    "supabase": {
      "root": "study",
      "path": "60_근거없음-게이트-답변보류/index.md"
    }
  }
];
