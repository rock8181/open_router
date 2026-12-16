/* anatomy.js - 학습 순환 다이어그램 단계 전환.
   자동으로 단계를 순환하고, 버튼·스테이션을 누르거나 가리키면 그 단계로 고정한다. */
(function () {
  var card = document.querySelector('.anatomy-card');
  if (!card) return;

  var steps = {
    learn: {
      step: 'STEP 1 · 학습',
      title: '문서를 읽어 개념을 쌓아요',
      desc: '학습 문서를 한 편씩 읽고 메모를 남기면, 지식이 책 탑처럼 차곡차곡 쌓입니다.'
    },
    practice: {
      step: 'STEP 2 · 실습',
      title: '손으로 돌려보며 확인해요',
      desc: '실습 데모와 계산기를 직접 만지면 읽은 개념이 기어처럼 맞물려 돌아갑니다.'
    },
    update: {
      step: 'STEP 3 · 자료 업데이트',
      title: '새 소식이 자료를 채워요',
      desc: 'AI 트렌드와 리포트가 계속 수집돼, 다음 학습 재료가 자동으로 준비됩니다.'
    }
  };
  var order = ['learn', 'practice', 'update'];
  var stepEl = card.querySelector('[data-anatomy-step]');
  var titleEl = card.querySelector('[data-anatomy-title]');
  var descEl = card.querySelector('[data-anatomy-desc]');
  var buttons = Array.prototype.slice.call(card.querySelectorAll('.anatomy-step-btn'));
  var stations = Array.prototype.slice.call(card.querySelectorAll('.anatomy-station'));
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = 0;
  var timer = null;
  var pinned = false;

  function show(key) {
    index = order.indexOf(key);
    card.setAttribute('data-active', key);
    stepEl.textContent = steps[key].step;
    titleEl.textContent = steps[key].title;
    descEl.textContent = steps[key].desc;
    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-step') === key ? 'true' : 'false');
    });
  }

  function start() {
    if (reduced || pinned || timer) return;
    timer = window.setInterval(function () {
      show(order[(index + 1) % order.length]);
    }, 3400);
  }

  function stop() {
    if (timer) { window.clearInterval(timer); timer = null; }
  }

  function pin(key) {
    pinned = true;
    stop();
    show(key);
  }

  buttons.forEach(function (btn) {
    var key = btn.getAttribute('data-step');
    btn.addEventListener('click', function () { pin(key); });
    btn.addEventListener('mouseenter', function () { pin(key); });
    btn.addEventListener('focus', function () { pin(key); });
  });
  stations.forEach(function (station) {
    var key = station.getAttribute('data-step');
    station.addEventListener('click', function () { pin(key); });
    station.addEventListener('mouseenter', function () { pin(key); });
    station.addEventListener('focus', function () { pin(key); });
    station.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        pin(key);
      }
    });
  });

  if (reduced) {
    var stage = card.querySelector('.anatomy-stage');
    if (stage && stage.pauseAnimations) stage.pauseAnimations();
  }
  card.addEventListener('mouseleave', function () { pinned = false; start(); });
  show('learn');
  start();
})();
