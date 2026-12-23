/* 오늘의 이슈 트렌드 누적 목록 — 자정 루프가 항목을 하나씩 추가한다. 최신 날짜가 오늘, 나머지는 이전 트렌드. */
window.TREND_TOPICS = [
  {
    "date": "2026-12-18",
    "title": "도구 검색과 가벼운 하네스 — 에이전트 설계의 이동",
    "headline": "에이전트의 경쟁력은 모델만이 아니라, 필요한 도구와 맥락만 골라 넣는 설계에서 갈립니다.",
    "html": "/trend/2026-12-18.html",
    "video": "/trend/2026-12-18.mp4",
    "poster": "/trend/2026-12-18-poster.jpg",
    "chapters": [
      {"time": "0:00", "label": "문제 제기 — 도구 설명이 다 실린다"},
      {"time": "0:15", "label": "도구 검색 — BM25 vs 임베딩"},
      {"time": "0:32", "label": "숫자로 보기 — 토큰 65% 감소"},
      {"time": "0:48", "label": "VOC 적용 워크스루"},
      {"time": "1:08", "label": "주의점과 결론"}
    ],
    "sources": [
      {"label": "LangChain 공식 변경 기록", "url": "https://docs.langchain.com/oss/python/releases/changelog"},
      {"label": "DiffVibe 보도 (12월 17일)", "url": "https://diffvibe.com/articles/perplexity-for-engineering-launches-as-a-coding-agent-on-mac-and-cli"}
    ],
    "supabase": {"root": "study", "path": "43_오늘의이슈트렌드-2026-12-18/index.md"}
  },
  {
    "date": "2026-12-19",
    "title": "raven-1 — 긴 에이전트 궤적을 싸게 채점하기",
    "headline": "채점이 싸지면 표본 검사가 아니라 모든 실행을 전수 검사할 수 있습니다.",
    "html": "/trend/2026-12-19.html",
    "chapters": [
      {"time": "0:00", "label": "문제 제기 — 궤적이 평가보다 길다"},
      {"time": "0:18", "label": "두 단계 — 필터 후 판단"},
      {"time": "0:36", "label": "숫자로 보기 — 77.3점, 1,000개 $1.14"},
      {"time": "0:54", "label": "VOC 적용 — 과정 전체 채점"},
      {"time": "1:12", "label": "주의점과 결론"}
    ],
    "sources": [
      {"label": "LangChain 공식 발표 (12월 16일)", "url": "https://www.langchain.com/blog/raven-1-evaluating-agent-trajectories"},
      {"label": "LangChain 기술 글 (12월 16일)", "url": "https://www.langchain.com/blog/how-we-built-raven-1-million-token-trajectories"}
    ],
    "supabase": {"root": "study", "path": "47_오늘의이슈트렌드-2026-12-19/index.md"}
  },
  {
    "date": "2026-12-20",
    "title": "폐쇄 루프 평가 — 총점 대신 원자 체크리스트",
    "headline": "스스로 평가하고 실패 원인을 찾아 개선하는 VOC AI로 가는 첫 설계입니다.",
    "html": "/trend/2026-12-20.html",
    "chapters": [
      {
        "time": "0:00",
        "label": "문제 제기 — 총점 흔들림·89% 놓침"
      },
      {
        "time": "0:18",
        "label": "원자 체크리스트 + 규칙 합산"
      },
      {
        "time": "0:36",
        "label": "숫자로 보기 — κ 0.81 vs 0.63"
      },
      {
        "time": "0:54",
        "label": "VOC 적용 — 실패율·Golden Data·게이트"
      },
      {
        "time": "1:12",
        "label": "후보 UAEF·NIST와 결론"
      }
    ],
    "sources": [
      {
        "label": "Closed-Loop Agent Evaluation (arXiv:2611.07051, v2 12월 13일)",
        "url": "https://arxiv.org/abs/2611.07051v1"
      },
      {
        "label": "AWS UAEF (2026년 11월)",
        "url": "https://aws.amazon.com/blogs/machine-learning/uaef-a-framework-agnostic-system-for-closed-loop-evaluation-of-ai-agents"
      },
      {
        "label": "NIST AI 800-3 (2026-02-17)",
        "url": "https://www.nist.gov/publications/expanding-ai-evaluation-toolbox-statistical-models"
      }
    ],
    "supabase": {
      "root": "study",
      "path": "49_오늘의이슈트렌드-2026-12-20/index.md"
    }
  },
  {
    "date": "2026-12-21",
    "title": "judge 점수 보정 — 통과율 82%의 진실",
    "headline": "통과율을 보고하기 전에 채점자부터 채점하세요. 보정하면 82%가 73.7%가 됩니다.",
    "html": "/trend/2026-12-21.html",
    "chapters": [
      {"time": "0:00", "label": "문제 제기 — 통과율 82%의 함정"},
      {"time": "0:18", "label": "사람 라벨로 재서 보정"},
      {"time": "0:36", "label": "숫자로 보기 — 34.0%에서 27.0%로"},
      {"time": "0:54", "label": "VOC 적용 — 구간 하한으로 판단"},
      {"time": "1:12", "label": "후보·결론"}
    ],
    "sources": [
      {"label": "From Judge Scores to Assurance Evidence (arXiv:2612.25066, 12월 15일)", "url": "https://arxiv.org/abs/2612.25066"},
      {"label": "Criterion-Level LLM Judging (arXiv:2612.24087, 12월 15일)", "url": "https://arxiv.org/abs/2612.24087"},
      {"label": "Hierarchical LLM-as-a-Judge (arXiv:2612.22542, 12월 14일)", "url": "https://arxiv.org/abs/2612.22542"}
    ],
    "supabase": {"root": "study", "path": "55_오늘의이슈트렌드-2026-12-21/index.md"}
  },
  {
    "date": "2026-12-22",
    "title": "근거 없음 게이트 — 충실하지만 틀린 답변",
    "headline": "근거가 없으면 정답률은 2.3%로 무너져도 충실도는 71.3%로 남습니다. 답변 전에 근거부터 보세요.",
    "html": "/trend/2026-12-22.html",
    "chapters": [
      {"time": "0:00", "label": "문제 제기 — 충실하지만 틀린 답변"},
      {"time": "0:18", "label": "숫자로 보기 — 정답률 68.5% vs 2.3%"},
      {"time": "0:36", "label": "답불가 테스트 — false-answer 12.4%에서 32.8%로"},
      {"time": "0:54", "label": "VOC 적용 — 근거 없음 게이트"},
      {"time": "1:12", "label": "후보·실험·결론"}
    ],
    "sources": [
      {"label": "Faithful but Wrong (arXiv:2612.23682, 12월 15일)", "url": "https://arxiv.org/abs/2612.23682"},
      {"label": "When Do Agents Go Wrong (arXiv:2612.10794, 12월 7일)", "url": "https://arxiv.org/abs/2612.10794"},
      {"label": "RAGLynx Validate the Evaluator (arXiv:2612.19492, 12월 11일)", "url": "https://arxiv.org/abs/2612.19492"}
    ],
    "supabase": {"root": "study", "path": "61_오늘의이슈트렌드-2026-12-22/index.md"}
  }
];
(function () {
  /* 매일 갱신은 Supabase 매니페스트(_daily/manifest/index.md의 trend 배열)가 가리킨다.
     GitHub 푸시 없이 문서만 바꾸면 오늘 트렌드가 바뀐다. 실패하면 위 정적 목록 폴백. */
  var staticList = (window.TREND_TOPICS || []).slice();
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function render(item) {
    var box = document.getElementById("trendToday");
    if (!box || !item) return;
    var chapters = (item.chapters || []).map(function (c) {
      return '<li><span class="trend-time">' + esc(c.time) + '</span> ' + esc(c.label) + '</li>';
    }).join("");
    var sources = (item.sources || []).map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>';
    }).join(" · ");
    box.innerHTML =
      '<p class="trend-date">' + esc(item.date) + '</p>' +
      '<h3 class="trend-title">' + esc(item.title) + '</h3>' +
      '<p class="trend-headline">' + esc(item.headline) + '</p>' +
      '<iframe class="trend-frame" title="오늘의 이슈 트렌드 재생" src="' + esc(item.html) + '" loading="lazy" scrolling="no"></iframe>' +
      '<ul class="trend-chapters">' + chapters + '</ul>' +
      '<p class="trend-sources">출처: ' + sources + '</p>';
  }
  function renderAll(list) {
    list = list.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (!list.length) return;
    render(list[0]);
    var archive = document.getElementById("trendArchive");
    var empty = document.getElementById("trendArchiveEmpty");
    if (archive) {
      archive.innerHTML = "";
      list.slice(1).forEach(function (item) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "trend-archive-btn";
        btn.textContent = item.date + " · " + item.title;
        btn.addEventListener("click", function () { render(item); document.getElementById("trendTitle").scrollIntoView({behavior:"smooth"}); });
        li.appendChild(btn); archive.appendChild(li);
      });
      if (empty) empty.hidden = list.length > 1;
    }
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== window.location.origin) return;
    var d = e.data || {};
    if (d.type !== "trend-frame-height" || !(d.height > 0)) return;
    var frame = document.querySelector(".trend-frame");
    if (frame) frame.style.height = Math.min(Math.max(d.height, 480), 1600) + "px";
  });
  renderAll(staticList);
  fetch('/api/view?root=study&file=' + encodeURIComponent('_daily/manifest/index.md'), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (manifest) {
      var parsed = JSON.parse(manifest.content || '{}');
      var live = Array.isArray(parsed.trend) ? parsed.trend : [];
      if (!live.length) return;
      var byDate = {};
      staticList.forEach(function (t) { byDate[t.date] = t; });
      live.forEach(function (t) { if (t && t.date) byDate[t.date] = t; });
      renderAll(Object.keys(byDate).map(function (k) { return byDate[k]; }));
    })
    .catch(function () { /* 정적 폴백 유지 */ });
})();
