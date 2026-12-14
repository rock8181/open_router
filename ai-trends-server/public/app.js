(() => {
  const hubLink = document.getElementById('hubLink');
  if (hubLink && location.pathname.startsWith('/trends')) hubLink.hidden = false;

  const state = { q: '', source: '', tag: '', limit: 20, offset: 0, total: 0, tags: [] };

  const els = {
    collect: document.getElementById('collectBtn'),
    theme: document.getElementById('themeBtn'),
    search: document.getElementById('searchInput'),
    source: document.getElementById('sourceSelect'),
    chips: document.getElementById('tagChips'),
    list: document.getElementById('itemList'),
    meta: document.getElementById('meta'),
    empty: document.getElementById('empty'),
    more: document.getElementById('moreBtn'),
    status: document.getElementById('statusBar'),
    toast: document.getElementById('toast')
  };

  const THEME_KEY = 'ai-trends-theme';
  const VIEW_KEY = 'ai-trends-view';

  function viewState() {
    try { return JSON.parse(localStorage.getItem(VIEW_KEY)) || {}; } catch { return {}; }
  }

  function setViewState(id, patch) {
    const all = viewState();
    all[id] = { ...(all[id] || {}), ...patch };
    localStorage.setItem(VIEW_KEY, JSON.stringify(all));
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    els.theme.setAttribute('aria-pressed', String(theme === 'dark'));
    els.theme.textContent = theme === 'dark' ? '라이트' : '다크';
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  function el(tag, attrs = {}, text) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('ko', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { els.toast.hidden = true; }, 3000);
  }

  function card(item) {
    const li = el('li', { class: 'card' });
    const view = viewState()[item.id] || {};
    if (view.read) li.classList.add('is-read');
    if (view.bookmarked) li.classList.add('is-bookmarked');

    const head = el('div', { class: 'card-head' });
    head.append(el('span', { class: 'badge' }, item.source), el('time', { datetime: item.publishedAt }, formatDate(item.publishedAt)));
    li.append(head);

    const safeUrl = /^https?:\/\//i.test(item.url) ? item.url : null;
    if (safeUrl) {
      const link = el('a', { class: 'card-title', href: safeUrl, target: '_blank', rel: 'noopener noreferrer' }, item.title);
      li.append(link);
    } else {
      li.append(el('span', { class: 'card-title' }, item.title));
    }

    if (item.summary) li.append(el('p', { class: 'card-summary' }, item.summary));

    if (item.tags.length) {
      const tags = el('div', { class: 'card-tags' });
      for (const tag of item.tags) tags.append(el('span', { class: 'tag' }, tag));
      li.append(tags);
    }

    const actions = el('div', { class: 'card-actions' });

    const readBtn = el('button', { class: 'mini', type: 'button', 'aria-pressed': String(Boolean(view.read)) }, '읽음');
    readBtn.addEventListener('click', () => {
      const next = !(viewState()[item.id] || {}).read;
      setViewState(item.id, { read: next });
      li.classList.toggle('is-read', next);
      readBtn.setAttribute('aria-pressed', String(next));
    });

    const bookmarkBtn = el('button', { class: 'mini', type: 'button', 'aria-pressed': String(Boolean(view.bookmarked)) }, '북마크');
    bookmarkBtn.addEventListener('click', () => {
      const next = !(viewState()[item.id] || {}).bookmarked;
      setViewState(item.id, { bookmarked: next });
      li.classList.toggle('is-bookmarked', next);
      bookmarkBtn.setAttribute('aria-pressed', String(next));
    });

    const summarizeBtn = el('button', { class: 'mini', type: 'button' }, 'AI 요약');
    summarizeBtn.addEventListener('click', async () => {
      summarizeBtn.disabled = true;
      summarizeBtn.textContent = '요약 중…';
      try {
        const res = await fetch(`api/items/${encodeURIComponent(item.id)}/summarize`, { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
        const paragraph = el('p', { class: 'llm-summary' }, data.summary);
        const existing = li.querySelector('.llm-summary');
        if (existing) existing.replaceWith(paragraph);
        else li.append(paragraph);
      } catch (err) {
        showToast(`요약 실패: ${err.message}`);
      } finally {
        summarizeBtn.disabled = false;
        summarizeBtn.textContent = 'AI 요약';
      }
    });

    actions.append(readBtn, bookmarkBtn, summarizeBtn);
    li.append(actions);
    return li;
  }

  function renderTags(items) {
    const counts = new Map();
    for (const item of items) for (const tag of item.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    state.tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([tag]) => tag);

    els.chips.replaceChildren();
    if (!state.tags.length) return;
    const all = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(!state.tag) }, '전체');
    all.addEventListener('click', () => { state.tag = ''; load(true); });
    els.chips.append(all);
    for (const tag of state.tags) {
      const chip = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.tag === tag) }, tag);
      chip.addEventListener('click', () => {
        state.tag = state.tag === tag ? '' : tag;
        load(true);
      });
      els.chips.append(chip);
    }
  }

  async function load(reset = false) {
    if (reset) {
      state.offset = 0;
      els.list.replaceChildren();
    }
    const params = new URLSearchParams({ limit: String(state.limit), offset: String(state.offset) });
    if (state.q) params.set('q', state.q);
    if (state.source) params.set('source', state.source);
    if (state.tag) params.set('tag', state.tag);

    try {
      const res = await fetch(`api/items?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.total = data.total;
      for (const item of data.items) els.list.append(card(item));
      els.more.hidden = state.offset + data.items.length >= data.total;
      els.meta.textContent = `${data.total}개 항목${state.q ? ` · “${state.q}” 검색` : ''}${state.tag ? ` · #${state.tag}` : ''}`;
      els.empty.hidden = data.total !== 0;
      if (reset) renderTags(data.items);
    } catch (err) {
      showToast(`목록을 불러오지 못했습니다: ${err.message}`);
    }
  }

  async function loadSources() {
    try {
      const res = await fetch('api/sources');
      if (!res.ok) return;
      const data = await res.json();
      const names = Object.keys(data.collected || {});
      const current = els.source.value;
      els.source.replaceChildren(el('option', { value: '' }, '모든 소스'));
      for (const name of names) {
        const count = data.collected[name];
        els.source.append(el('option', { value: name }, `${name} (${count})`));
      }
      els.source.value = names.includes(current) ? current : '';
    } catch { /* ignore */ }
  }

  async function loadStatus() {
    try {
      const res = await fetch('api/status');
      if (!res.ok) return;
      const data = await res.json();
      els.status.replaceChildren();
      for (const source of data.sources) {
        const dotClass = source.lastError ? 'err' : (source.skipped ? 'warn' : (source.lastRun ? 'ok' : ''));
        const item = el('span', { class: 'status-item', title: source.lastError || source.reason || '' });
        item.append(el('span', { class: `dot ${dotClass}` }), document.createTextNode(`${source.name}${source.lastCount ? ` ${source.lastCount}건` : ''}`));
        els.status.append(item);
      }
      els.status.append(el('span', { class: 'status-item' }, `총 ${data.store.total}건 · cron ${data.cron}`));
    } catch { /* ignore */ }
  }

  let searchTimer = null;
  els.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = els.search.value.trim();
      load(true);
    }, 300);
  });

  els.source.addEventListener('change', () => {
    state.source = els.source.value;
    load(true);
  });

  els.more.addEventListener('click', () => {
    state.offset += state.limit;
    load(false);
  });

  els.theme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  els.collect.addEventListener('click', async () => {
    els.collect.disabled = true;
    els.collect.textContent = '수집 중…';
    try {
      const res = await fetch('api/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
      const saved = (data.results || []).reduce((sum, r) => sum + (r.saved || 0), 0);
      showToast(`수집 완료: 새 항목 ${saved}건`);
      await Promise.all([load(true), loadSources(), loadStatus()]);
    } catch (err) {
      showToast(`수집 실패: ${err.message}`);
    } finally {
      els.collect.disabled = false;
      els.collect.textContent = '새로 수집';
    }
  });

  initTheme();
  load(true);
  loadSources();
  loadStatus();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* 오프라인 캐시는 부가 기능 */ });
    });
  }
})();
