(function () {
  var target = document.getElementById('heroDocCount');
  var refreshBtn = document.getElementById('heroDocRefresh');
  if (!target || typeof fetch !== 'function') return;

  // 테마 동기화 (로컬스토리지에서 다크 모드 읽어 적용)
  function syncTheme() {
    try {
      var saved = localStorage.getItem('workspace:darkMode');
      if (saved === 'true') document.documentElement.dataset.tone = 'dark';
    } catch (e) {}
  }
  syncTheme();
  window.addEventListener('storage', syncTheme);

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fetchCounts() {
    target.textContent = '문서 수를 불러오는 중…';
    target.style.opacity = '0.6';
    target.style.transition = reduceMotion ? 'none' : 'opacity 0.3s ease';

    return Promise.all([
      fetch('/data/documents/study/index.json').then(function (response) {
        if (!response.ok) throw new Error('study documents unavailable');
        return response.json();
      }),
      fetch('/data/documents/open_router/index.json').then(function (response) {
        if (!response.ok) throw new Error('open_router documents unavailable');
        return response.json();
      })
    ]).then(function (results) {
      var studyCount = results[0] && Array.isArray(results[0].items) ? results[0].items.length : 0;
      var guideCount = results[1] && Array.isArray(results[1].items) ? results[1].items.length : 0;
      target.textContent = '현재 학습 노트 ' + studyCount + '편과 설정 가이드 ' + guideCount + '편을 읽을 수 있습니다.';
      target.style.opacity = '1';
    }).catch(function () {
      target.textContent = '학습 노트와 설정 가이드를 한 화면에서 탐색할 수 있습니다.';
      target.style.opacity = '1';
    });
  }

  // 초기 로드
  fetchCounts();

  // 주기적 갱신 (30초마다)
  setInterval(fetchCounts, 30000);

  // 스토리지 변경 감지 (메인 앱에서 문서 추가/삭제 시)
  window.addEventListener('storage', function (e) {
    if (e.key && (e.key.startsWith('workspace:') || e.key.startsWith('docviewer:'))) {
      fetchCounts();
    }
  });

  // 수동 새로고침 버튼 (존재하는 경우)
  if (refreshBtn) {
    refreshBtn.addEventListener('click', fetchCounts);
  }
})();