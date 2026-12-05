'use strict';

// ==================== API 헬퍼 ====================
const API = {
  async get(p) {
    const r = await fetch(p);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  async post(p, b) {
    const o = { method: 'POST', headers: { 'Content-Type': 'application/json' } };
    if (b !== undefined) o.body = JSON.stringify(b);
    const r = await fetch(p, o);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  async del(p) {
    const r = await fetch(p, { method: 'DELETE' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};

// ==================== 테마 관리 ====================
const THEMES = ['dark', 'light', 'system'];
const LS_THEME = 'ndvia:theme';

function getTheme() {
  return localStorage.getItem(LS_THEME) || 'dark';
}
function setTheme(theme) {
  localStorage.setItem(LS_THEME, theme);
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
  updateThemeLabel();
}
function updateThemeLabel() {
  const t = getTheme();
  const labels = { dark: '🌙 다크', light: '☀️ 라이트', system: '🖥️ 시스템' };
  setText(el.themeLabel, labels[t] || labels.dark);
}

// ==================== 소스 필터 ====================
const SOURCES = [
  { id: 'nvidia-blog', label: 'NVIDIA', color: 'green' },
  { id: 'serpapi-news', label: 'SerpAPI', color: 'blue' },
  { id: 'arxiv', label: 'arXiv', color: 'red' },
  { id: 'hackernews', label: 'HN', color: 'orange' },
];
const SOURCE_MAP = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
const SRC_CLASS = {
  'nvidia-blog': 'src-nvidia',
  'serpapi-news': 'src-serpapi',
  arxiv: 'src-arxiv',
  hackernews: 'src-hackernews',
};
function srcClass(id) { return SRC_CLASS[id] || 'src-nvidia'; }
let activeSources = new Set(); // 빈 Set = 전체

function filterBySource(docs) {
  if (!activeSources.size) return docs;
  return docs.filter((d) => activeSources.has(d.source));
}

// ==================== DOM 참조 ====================
const el = {
  list: document.getElementById('list'),
  rows: document.getElementById('rows'),
  empty: document.getElementById('empty'),
  search: document.getElementById('search'),
  sort: document.getElementById('sort'),
  collect: document.getElementById('collect'),
  refresh: document.getElementById('refresh'),
  status: document.getElementById('status'),
  listCount: document.getElementById('listCount'),
  reader: document.getElementById('reader'),
  rTitle: document.getElementById('rTitle'),
  rSource: document.getElementById('rSource'),
  rDate: document.getElementById('rDate'),
  rBody: document.getElementById('rBody'),
  back: document.getElementById('back'),
  del: document.getElementById('del'),
  toast: document.getElementById('toast'),
  themeToggle: document.getElementById('themeToggle'),
  themeLabel: document.getElementById('themeLabel'),
  heroCount: document.getElementById('heroCount'),
  heroSources: document.getElementById('heroSources'),
  heroLast: document.getElementById('heroLast'),
  sourceFilter: document.getElementById('sourceFilter'),
};

// ==================== 상태 ====================
const S = { docs: [], status: null, term: '', sort: 'date', fn: null, toastT: null };

// ==================== 유틸 ====================
function on(node, ev, fn) { if (node) node.addEventListener(ev, fn); }
function setText(node, v) { if (node) node.textContent = v; }

function fmtDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d)
    ? '-'
    : d.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function toast(msg) {
  if (!el.toast) return;
  el.toast.textContent = msg;
  el.toast.hidden = false;
  if (S.toastT) clearTimeout(S.toastT);
  S.toastT = setTimeout(() => { el.toast.hidden = true; }, 3500);
}
function setStatus(label, cls) {
  if (!el.status) return;
  el.status.className = 'status ' + cls;
  el.status.textContent = '';
  const dot = document.createElement('span');
  dot.className = 'status-dot';
  dot.setAttribute('aria-hidden', 'true');
  el.status.appendChild(dot);
  el.status.appendChild(document.createTextNode(label));
}
function applyMono(node) {
  if (!node) return;
  node.classList.add('font-mono');
  node.style.fontVariantNumeric = 'tabular-nums';
}

// ==================== HTML 정제 (XSS 방지) ====================
const ALLOWED_TAGS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'A', 'UL', 'OL', 'LI',
  'CODE', 'PRE', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
  'STRONG', 'EM', 'B', 'I', 'HR', 'BR', 'SPAN', 'DIV', 'IMG',
]);
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const clean = (node) => {
    Array.from(node.children).forEach((child) => {
      if (!ALLOWED_TAGS.has(child.tagName)) { child.remove(); return; }
      Array.from(child.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'style' || name === 'id') {
          child.removeAttribute(attr.name);
          return;
        }
        if ((name === 'href' || name === 'src') && /^\s*javascript:/i.test(attr.value)) {
          child.removeAttribute(attr.name);
        }
      });
      clean(child);
    });
  };
  clean(doc.body);
  return doc.body.innerHTML;
}

// ==================== 필터/정렬 ====================
function filterDocs(docs, term) {
  const t = (term || '').trim().toLowerCase();
  return docs.filter((d) => !t || `${d.title || ''} ${d.summary || ''}`.toLowerCase().includes(t));
}
function visibleDocs() {
  let vis = filterBySource(S.docs);
  vis = filterDocs(vis, S.term).slice();
  vis.sort((a, b) => (S.sort === 'name'
    ? String(a.title || '').localeCompare(String(b.title || ''), 'ko')
    : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0)));
  return vis;
}

// ==================== 스켈레톤 (6개 카드) ====================
function renderSkeleton(n) {
  if (el.empty) el.empty.hidden = true;
  if (!el.rows) return;
  el.rows.textContent = '';
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const card = document.createElement('div');
    card.className = 'skeleton-row';
    const l1 = document.createElement('div');
    l1.className = 'skeleton-line';
    l1.style.width = '55%';
    const l2 = document.createElement('div');
    l2.className = 'skeleton-line';
    l2.style.width = '92%';
    const l3 = document.createElement('div');
    l3.className = 'skeleton-line';
    l3.style.width = '74%';
    card.append(l1, l2, l3);
    frag.appendChild(card);
  }
  el.rows.appendChild(frag);
}

// ==================== 카드 렌더 (2열 그리드) ====================
function buildCard(d) {
  const card = document.createElement('article');
  card.className = 'row';
  card.setAttribute('role', 'listitem');
  card.tabIndex = 0;
  card.dataset.filename = d.filename || '';

  const main = document.createElement('div');
  main.className = 'row-main';
  const title = document.createElement('h3');
  title.className = 'row-title';
  title.textContent = d.title || '제목 없음';
  const summary = document.createElement('p');
  summary.className = 'row-summary';
  summary.textContent = d.summary || '(요약 없음)';
  main.append(title, summary);

  const meta = document.createElement('div');
  meta.className = 'row-meta';
  const src = SOURCE_MAP[d.source] || { label: d.source || 'NVIDIA' };
  const badge = document.createElement('span');
  badge.className = 'tag tag-source ' + srcClass(d.source);
  badge.dataset.source = src.label;
  badge.textContent = src.label;
  const dt = document.createElement('time');
  dt.className = 'tag tag-date mono';
  dt.dateTime = d.modifiedAt || '';
  dt.textContent = fmtDate(d.modifiedAt);
  meta.append(badge, dt);

  const act = document.createElement('div');
  act.className = 'row-act';
  const openBtn = document.createElement('button');
  openBtn.className = 'btn btn-ghost btn-sm act-open';
  openBtn.type = 'button';
  openBtn.textContent = '열기 →';
  act.appendChild(openBtn);

  card.append(main, meta, act);

  const open = () => openDoc(d.filename);
  openBtn.addEventListener('click', (e) => { e.stopPropagation(); open(); });
  card.addEventListener('click', open);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });
  return card;
}

function render() {
  const vis = visibleDocs();
  setText(el.listCount, vis.length + '개');
  if (!el.rows) return;
  el.rows.textContent = '';

  if (!vis.length) {
    if (el.empty) {
      el.empty.hidden = false;
      const t = el.empty.querySelector('.empty-title');
      const d = el.empty.querySelector('.empty-desc');
      if (t) t.textContent = S.term ? '검색 결과 없음' : '수집된 보고서가 없습니다';
      if (d) d.textContent = S.term ? '다른 검색어로 시도해 보세요.' : '수집 버튼을 눌러 NVIDIA LLM 관련 글을 가져오세요.';
    }
    return;
  }
  if (el.empty) el.empty.hidden = true;

  const frag = document.createDocumentFragment();
  for (const d of vis) frag.appendChild(buildCard(d));
  el.rows.appendChild(frag);
}

// ==================== 소스 필터 UI ====================
function renderSourceFilter() {
  if (!el.sourceFilter) return;
  el.sourceFilter.textContent = '';
  const frag = document.createDocumentFragment();
  for (const s of SOURCES) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip ' + srcClass(s.id);
    chip.dataset.source = s.label;
    chip.setAttribute('aria-pressed', activeSources.has(s.id) ? 'true' : 'false');
    const dot = document.createElement('span');
    dot.className = 'chip-dot';
    dot.setAttribute('aria-hidden', 'true');
    chip.append(dot, document.createTextNode(s.label));
    chip.addEventListener('click', () => {
      if (activeSources.has(s.id)) activeSources.delete(s.id);
      else activeSources.add(s.id);
      renderSourceFilter();
      render();
    });
    frag.appendChild(chip);
  }
  el.sourceFilter.appendChild(frag);
}

// ==================== 히어로 통계 ====================
function updateHero(docs, status) {
  const last = (status && (status.lastRun || (status.nvidia && status.nvidia.lastRun))) || null;
  setText(el.heroCount, String(docs.length));
  setText(el.heroSources, String((status && status.sources && status.sources.length) || 0));
  setText(el.heroLast, last ? fmtTime(last) : '-');
}

// ==================== 액션 ====================
async function openDoc(fn) {
  if (!fn) return;
  try {
    const d = await API.get(`/api/docs/${encodeURIComponent(fn)}`);
    S.fn = fn;
    if (el.reader) el.reader.dataset.filename = fn;
    setText(el.rTitle, d.title || fn);
    const src = SOURCE_MAP[d.source] || { label: d.source || 'NVIDIA' };
    if (el.rSource) {
      el.rSource.className = 'tag tag-source ' + srcClass(d.source);
      el.rSource.dataset.source = src.label;
      el.rSource.textContent = src.label;
    }
    setText(el.rDate, fmtDate((S.docs.find((x) => x.filename === fn) || {}).modifiedAt));
    applyMono(el.rDate);
    if (el.rBody) el.rBody.innerHTML = sanitizeHtml(d.html);
    if (el.list) el.list.hidden = true;
    if (el.reader) { el.reader.hidden = false; el.reader.scrollTop = 0; }
  } catch (e) { toast('문서를 불러오지 못했습니다: ' + e.message); }
}

async function loadDocs() {
  renderSkeleton(6);
  try {
    const d = await API.get('/api/docs');
    S.docs = Array.isArray(d.docs) ? d.docs : [];
    updateHero(S.docs, S.status || {});
    render();
  } catch (e) {
    console.error(e);
    if (el.rows) el.rows.textContent = '';
    if (el.empty) {
      el.empty.hidden = false;
      const t = el.empty.querySelector('.empty-title');
      const desc = el.empty.querySelector('.empty-desc');
      if (t) t.textContent = '문서를 불러오지 못했습니다';
      if (desc) desc.textContent = e.message;
    }
    toast('문서 목록 로드 실패: ' + e.message);
  }
}

async function loadStatus() {
  try {
    const s = await API.get('/api/status');
    S.status = s;
    const n = (s && s.nvidia) ? s.nvidia : (s || {});
    updateHero(S.docs, s);
    if (n.isRunning) setStatus('수집 중', 'status-running');
    else if (n.lastError) setStatus('수집 오류', 'status-error');
    else if (n.lastRun) setStatus('수집됨 ' + fmtTime(n.lastRun), 'status-ok');
    else setStatus('대기', 'status-idle');
  } catch (e) { console.error(e); setStatus('상태 오류', 'status-error'); }
}

async function collect() {
  if (el.collect) el.collect.disabled = true;
  setStatus('수집 중', 'status-running');
  try {
    await API.post('/api/collect');
    await loadDocs();
    await loadStatus();
    toast('수집 완료');
  } catch (e) { toast('수집 실패: ' + e.message); setStatus('수집 오류', 'status-error'); }
  finally { if (el.collect) el.collect.disabled = false; }
}

async function del() {
  const fn = el.reader && el.reader.dataset.filename;
  if (!fn) { toast('삭제할 문서가 없습니다.'); return; }
  if (!window.confirm(`"${fn}" 문서를 삭제하시겠습니까?`)) return;
  if (el.del) el.del.disabled = true;
  try {
    await API.del(`/api/docs/${encodeURIComponent(fn)}`);
    back();
    await loadDocs();
    await loadStatus();
    toast('삭제 완료');
  } catch (e) { toast('삭제 실패: ' + e.message); }
  finally { if (el.del) el.del.disabled = false; }
}

function back() {
  if (el.reader) { el.reader.hidden = true; el.reader.removeAttribute('data-filename'); }
  if (el.list) el.list.hidden = false;
  S.fn = null;
}

// ==================== 이벤트 바인딩 ====================
on(el.themeToggle, 'click', () => {
  const cur = getTheme();
  const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
  setTheme(next);
});
on(el.collect, 'click', collect);
on(el.refresh, 'click', () => { loadDocs(); loadStatus(); });
on(el.search, 'input', (e) => { S.term = e.target.value; render(); });
on(el.sort, 'change', (e) => { S.sort = e.target.value; render(); });
on(el.back, 'click', back);
on(el.del, 'click', del);

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    if (el.search) { el.search.focus(); el.search.select(); }
    return;
  }
  if (e.key === 'Escape' && el.reader && !el.reader.hidden) back();
});

// ==================== 초기화 ====================
applyMono(el.heroLast);
renderSourceFilter();
setTheme(getTheme());
loadDocs();
loadStatus();
setInterval(loadStatus, 30000);