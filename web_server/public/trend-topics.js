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
      {"time": "0:18", "label": "도구 검색 — BM25 vs 임베딩"},
      {"time": "0:42", "label": "숫자로 보기 — 토큰 65% 감소"},
      {"time": "1:02", "label": "VOC 적용 워크스루"},
      {"time": "1:30", "label": "주의점과 결론"}
    ],
    "sources": [
      {"label": "LangChain 공식 변경 기록", "url": "https://docs.langchain.com/oss/python/releases/changelog"},
      {"label": "DiffVibe 보도 (12월 17일)", "url": "https://diffvibe.com/articles/perplexity-for-engineering-launches-as-a-coding-agent-on-mac-and-cli"}
    ],
    "supabase": {"root": "study", "path": "43_오늘의이슈트렌드-2026-12-18/index.md"}
  }
];
(function () {
  var list = (window.TREND_TOPICS || []).slice().sort(function (a, b) { return b.date < a.date ? -1 : 1; });
  if (!list.length) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function render(item) {
    var box = document.getElementById("trendToday");
    if (!box) return;
    var chapters = item.chapters.map(function (c) {
      return '<li><span class="trend-time">' + esc(c.time) + '</span> ' + esc(c.label) + '</li>';
    }).join("");
    var sources = item.sources.map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>';
    }).join(" · ");
    box.innerHTML =
      '<p class="trend-date">' + esc(item.date) + '</p>' +
      '<h3 class="trend-title">' + esc(item.title) + '</h3>' +
      '<p class="trend-headline">' + esc(item.headline) + '</p>' +
      '<iframe class="trend-frame" title="오늘의 이슈 트렌드 재생" src="' + esc(item.html) + '" loading="lazy" style="width:100%;aspect-ratio:16/10.4;border:0;border-radius:14px"></iframe>' +
      '<ul class="trend-chapters">' + chapters + '</ul>' +
      '<p class="trend-sources">출처: ' + sources + '</p>';
  }
  render(list[0]);
  var archive = document.getElementById("trendArchive");
  var empty = document.getElementById("trendArchiveEmpty");
  if (archive) {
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
})();
