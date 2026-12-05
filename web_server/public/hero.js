(function () {
  var target = document.getElementById('heroDocCount');
  if (!target || typeof fetch !== 'function') return;

  // 테마 동기화 (로컬스토리지에서 다크 모드 읽어 적용)
  try {
    var saved = localStorage.getItem('workspace:darkMode');
    if (saved === 'true') document.documentElement.dataset.tone = 'dark';
  } catch (e) {}

  target.textContent = '문서 수를 불러오는 중…';
  target.style.opacity = '0.6';
  target.style.transition = 'opacity 0.3s ease';

  Promise.all([
    fetch('/api/documents?root=study&dir=').then(function (response) {
      if (!response.ok) throw new Error('study documents unavailable');
      return response.json();
    }),
    fetch('/api/documents?root=open_router&dir=').then(function (response) {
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
})();
