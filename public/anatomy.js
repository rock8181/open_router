/* anatomy.js — 세 장면 단계 전환.
   홈(작업대)·VOC AI 평가(관제 콘솔)는 디자인이 다르지만
   단계 고정/자동 순환 규칙은 공유한다. 콘솔은 점수 티커가 따로 붙는다. */
(function () {
  var fallback = {
    learn: { step: 'STEP 1 · 학습', title: '스탠드 불빛 아래, 책을 펼쳐요', desc: '학습 문서를 한 편씩 읽고 메모를 남기면 지식이 책 탑처럼 차곡차곡 쌓입니다.' },
    practice: { step: 'STEP 2 · 실습', title: '모니터 앞에서 손으로 확인해요', desc: '실습 데모와 계산기를 직접 만지면 읽은 개념이 코드로 살아납니다.' },
    update: { step: 'STEP 3 · 자료 업데이트', title: '책장에 새 자료가 꽂혀요', desc: 'AI 트렌드와 리포트가 계속 수집돼, 다음 학습 재료가 자동으로 준비됩니다.' }
  };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.anatomy-card').forEach(function (card) {
    var buttons = Array.prototype.slice.call(card.querySelectorAll('.anatomy-step-btn'));
    var stations = Array.prototype.slice.call(card.querySelectorAll('.anatomy-station'));
    var order = buttons.map(function (b) { return b.getAttribute('data-step'); });
    if (!order.length) return;
    var stepEl = card.querySelector('[data-anatomy-step]');
    var titleEl = card.querySelector('[data-anatomy-title]');
    var descEl = card.querySelector('[data-anatomy-desc]');
    var index = 0, timer = null, pinned = false;

    function textFor(key) {
      var btn = buttons.filter(function (b) { return b.getAttribute('data-step') === key; })[0];
      if (btn && btn.getAttribute('data-readout-title')) {
        return { step: btn.getAttribute('data-readout-step') || '', title: btn.getAttribute('data-readout-title'), desc: btn.getAttribute('data-readout-desc') || '' };
      }
      return fallback[key] || { step: '', title: key, desc: '' };
    }
    function show(key, override) {
      index = order.indexOf(key);
      card.setAttribute('data-active', key);
      var t = override || textFor(key);
      if (stepEl) stepEl.textContent = t.step;
      if (titleEl) titleEl.textContent = t.title;
      if (descEl) descEl.textContent = t.desc;
      buttons.forEach(function (btn) { btn.setAttribute('aria-pressed', btn.getAttribute('data-step') === key ? 'true' : 'false'); });
      stations.forEach(function (st) { st.classList.toggle('is-active', st.getAttribute('data-step') === key); });
    }
    function start() {
      if (reduced || pinned || timer) return;
      timer = window.setInterval(function () { show(order[(index + 1) % order.length]); }, 3600);
    }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    function pin(key) { pinned = true; stop(); show(key); }

    buttons.concat(stations).forEach(function (el) {
      var key = el.getAttribute('data-step');
      el.addEventListener('click', function () { pin(key); });
      el.addEventListener('mouseenter', function () { pin(key); });
      el.addEventListener('focus', function () { pin(key); });
      el.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pin(key); }
      });
    });
    card.addEventListener('mouseleave', function () { pinned = false; start(); });

    if (card.getAttribute('data-anatomy') === 'console') {
      var scoreEl = card.querySelector('[data-console-score]');
      if (scoreEl && !reduced) {
        var scores = [87, 92, 78, 95, 84, 90, 73, 96];
        var si = 0;
        window.setInterval(function () {
          si = (si + 1) % scores.length;
          scoreEl.textContent = 'SCORE ' + scores[si];
        }, 2200);
      }
    }

    if (reduced) {
      var stage = card.querySelector('.anatomy-stage');
      if (stage && stage.pauseAnimations) stage.pauseAnimations();
    }
    show(order[0]);
    start();
  });
})();
