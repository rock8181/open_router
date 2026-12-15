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
