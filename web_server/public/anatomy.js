/* anatomy.js — 세 장면 단계 전환.
   홈(작업대)·보너스칩(슬롯머신)·VOC AI 평가(관제 콘솔)는 디자인이 다르지만
   단계 고정/자동 순환 규칙은 공유한다. 보너스칩은 레버·LED 카운트업,
   콘솔은 점수 티커가 따로 붙는다. */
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

    if (card.getAttribute('data-anatomy') === 'bonus') {
      var led = card.querySelector('[data-slot-led]');
      function spin() {
        card.classList.remove('is-spinning');
        void card.offsetWidth;
        card.classList.add('is-spinning');
        window.setTimeout(function () { card.classList.remove('is-spinning'); }, 1400);
      }
      var lever = card.querySelector('.lever-zone');
      if (lever) lever.addEventListener('click', spin);
      ['salary', 'bonus'].forEach(function (id) {
        var input = document.getElementById(id);
        if (input) input.addEventListener('input', function () { if (!pinned) show('input'); });
      });
      window.addEventListener('bonus:calculated', function (event) {
        var d = event.detail || {};
        pinned = true; stop(); spin();
        show('result', {
          step: 'JACKPOT · 계산 완료',
          title: '5년 총보상 ' + (d.totalText || ''),
          desc: (d.yearlyText ? '연간 ' + d.yearlyText + '씩 5년 누적 예상치예요. ' : '') + (d.loanText ? '추정 대출 한도는 ' + d.loanText + '입니다.' : '대출 한도는 입력 폼에서 켜면 함께 계산돼요.')
        });
        var target = parseInt(String(d.totalText || '').replace(/[^0-9]/g, ''), 10);
        if (led && target > 0) {
          if (reduced) { led.textContent = target.toLocaleString('ko-KR') + '원'; }
          else {
            var t0 = null;
            var tick = function (ts) {
              if (!t0) t0 = ts;
              var p = Math.min(1, (ts - t0) / 1500);
              var eased = 1 - Math.pow(1 - p, 3);
              led.textContent = Math.round(target * eased).toLocaleString('ko-KR') + '원';
              if (p < 1) window.requestAnimationFrame(tick);
            };
            window.requestAnimationFrame(tick);
          }
        }
        card.classList.remove('is-burst');
        void card.offsetWidth;
        card.classList.add('is-burst');
        window.setTimeout(function () { card.classList.remove('is-burst'); }, 3200);
      });
      window.addEventListener('bonus:reset', function () {
        pinned = false; show('input'); start();
        if (led) led.textContent = '5년 총보상 ?';
      });
    }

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
