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
  }
];
