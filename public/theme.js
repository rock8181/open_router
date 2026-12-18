/* 테마 전환: 라이트(화이트)/다크 선택을 저장하고 상단 메뉴에 토글 버튼을 넣는다. */
(function () {
  var KEY = 'quiet-reading-theme';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.setAttribute('data-theme', saved);
    document.documentElement.style.colorScheme = saved === 'light' ? 'only light' : 'only dark';
  }
  function current() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function addButton() {
    var nav = document.querySelector('.site-nav');
    if (!nav || nav.querySelector('.theme-toggle-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle-btn';
    btn.style.cssText = 'margin-left:auto;flex:none;min-height:36px;padding:0 14px;border-radius:9999px;border:1px solid var(--border-strong,#c9bfb0);background:var(--surface,#fff);color:var(--ink,#211d18);font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;';
    function label() { btn.textContent = current() === 'dark' ? '☀ 화이트' : '🌙 다크'; }
    label();
    btn.setAttribute('aria-label', '라이트/다크 모드 전환');
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      document.documentElement.style.colorScheme = next === 'light' ? 'only light' : 'only dark';
      try { localStorage.setItem(KEY, next); } catch (e) {}
      label();
    });
    nav.appendChild(btn);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addButton);
  } else {
    addButton();
  }
})();

/* 레이아웃 테마: 선택하면 색만이 아니라 전체 구조가 바뀐다. 화이트/다크와 독립. */
(function () {
  var KEY = 'quiet-reading-layout';
  var LAYOUTS = [
    { id: 'reading', name: '조용한 독서실', desc: '기본 구조 · 상단 메뉴와 한 줄 흐름' },
    { id: 'console', name: '관제 콘솔', desc: '왼쪽 사이드바 · 카드 그리드 대시보드' },
    { id: 'magazine', name: '매거진', desc: '큰 세리프 제목 · 2단 편집 레이아웃' },
    { id: 'dashboard', name: '미니멀 대시보드', desc: '상단 탭 · 촘촘한 목록 중심' }
  ];
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var valid = LAYOUTS.some(function (l) { return l.id === saved; });
  document.documentElement.setAttribute('data-layout', valid ? saved : 'reading');
  if (!document.querySelector('link[href="/layout-themes.css"]')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/layout-themes.css';
    document.head.appendChild(link);
  }
  function current() { return document.documentElement.getAttribute('data-layout') || 'reading'; }
  function addPicker() {
    var nav = document.querySelector('.site-nav');
    if (!nav || nav.querySelector('.layout-picker')) return;
    var wrap = document.createElement('div');
    wrap.className = 'layout-picker';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'layout-picker-btn';
    btn.textContent = '🎨 테마';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    var panel = document.createElement('div');
    panel.className = 'layout-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'radiogroup');
    panel.setAttribute('aria-label', '레이아웃 테마 선택');
    var title = document.createElement('p');
    title.className = 'layout-panel-title';
    title.textContent = '테마를 고르면 전체 구조가 바뀝니다';
    panel.appendChild(title);
    LAYOUTS.forEach(function (l) {
      var opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'layout-option';
      opt.setAttribute('role', 'radio');
      opt.setAttribute('aria-checked', current() === l.id ? 'true' : 'false');
      opt.innerHTML = '<i class="layout-swatch layout-swatch-' + l.id + '"></i><span><strong>' + l.name + '</strong><span>' + l.desc + '</span></span>';
      opt.addEventListener('click', function () {
        document.documentElement.setAttribute('data-layout', l.id);
        try { localStorage.setItem(KEY, l.id); } catch (e) {}
        panel.querySelectorAll('.layout-option').forEach(function (o) { o.setAttribute('aria-checked', 'false'); });
        opt.setAttribute('aria-checked', 'true');
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      });
      panel.appendChild(opt);
    });
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
    });
    document.addEventListener('click', function (ev) {
      if (!wrap.contains(ev.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    });
    wrap.appendChild(btn);
    wrap.appendChild(panel);
    var toggle = nav.querySelector('.theme-toggle-btn');
    if (toggle) nav.insertBefore(wrap, toggle); else nav.appendChild(wrap);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addPicker);
  } else {
    addPicker();
  }
})();
