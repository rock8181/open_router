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
    if (!r.ok) {
      let msg = `HTTP ${r.status}`;
      try { const j = await r.json(); if (j && j.error && j.error.message) msg = j.error.message; } catch (e) { /* ignore */ }
      throw new Error(msg);
    }
    return r.json();
  },
  async del(p) {
    const r = await fetch(p, { method: 'DELETE' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};

// 배포본(Vercel)에는 /api/documents, /api/view 만 있으므로 로컬 API 실패 시 이쪽으로 폴백한다.
const DOC_ROOT = 'doc';
const NDVIA_DIR = 'report/ndvia/';

function httpStatus(err) {
  const m = String((err && err.message) || '').match(/HTTP\s+(\d{3})/);
  return m ? Number(m[1]) : 0;
}

// 내부 상태 코드(HTTP 404 등)를 그대로 노출하지 않는다.
function friendlyError(err) {
  const code = httpStatus(err);
  if (code === 404) return '요청한 기능을 사용할 수 없습니다';
  if (code === 401 || code === 403) return '접근 권한이 없습니다';
  if (code >= 500) return '서버 오류가 발생했습니다';
  return String((err && err.message) || err || '알 수 없는 오류');
}

// ==================== LLM API 연동 ====================
async function summarizeDoc(filename) {
  return API.post('/api/summarize', { filename });
}
async function generateBriefing() {
  return API.post('/api/briefing');
}
async function chatAboutNews(question) {
  return API.post('/api/chat', { question });
}
async function autoTag(filename) {
  return API.post('/api/tag', { filename });
}

// ==================== 테마 프리셋 (4종) ====================
const THEMES = ['dark', 'light', 'contrast', 'mono'];
const THEME_LABEL = { dark: '다크', light: '라이트', contrast: '강한대비', mono: '모노' };
const LS_THEME = 'ndvia:theme';

function getTheme() {
  const t = localStorage.getItem(LS_THEME);
  return THEMES.includes(t) ? t : 'dark';
}
function setTheme(theme) {
  if (!THEMES.includes(theme)) theme = 'dark';
  localStorage.setItem(LS_THEME, theme);
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeLabel();
}
function updateThemeLabel() {
  const t = getTheme();
  setText(el.themeLabel, THEME_LABEL[t] || THEME_LABEL.dark);
}
function cycleTheme() {
  const cur = getTheme();
  const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
  setTheme(next);
  toast('테마: ' + (THEME_LABEL[next] || next));
}

// ==================== 소스 필터 ====================
const SOURCES = [
  { id: 'nvidia-blog', label: 'NVIDIA', color: 'nvidia' },
  { id: 'serpapi-news', label: 'SerpAPI', color: 'serpapi' },
  { id: 'arxiv', label: 'arXiv', color: 'arxiv' },
  { id: 'hackernews', label: 'HackerNews', color: 'hackernews' },
];
const SOURCE_MAP = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
const SRC_CLASS = {
  'nvidia-blog': 'src-nvidia',
  'serpapi-news': 'src-serpapi',
  arxiv: 'src-arxiv',
  hackernews: 'src-hackernews',
};
function srcClass(id) { return SRC_CLASS[id] || 'src-nvidia'; }
function docSource(d) { return (d && d.source) || 'nvidia-blog'; }
let activeSources = new Set(); // 빈 Set = 전체

function filterBySource(docs) {
  if (!activeSources.size) return docs;
  return docs.filter((d) => activeSources.has(docSource(d)));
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
  rowTpl: document.getElementById('rowTpl'),
  themeToggle: document.getElementById('themeToggle'),
  themeToggleReader: document.getElementById('themeToggleReader'),
  themeLabel: document.getElementById('themeLabel'),
  heroCount: document.getElementById('heroCount'),
  heroSources: document.getElementById('heroSources'),
  heroLast: document.getElementById('heroLast'),
  sourceFilter: document.getElementById('sourceFilter'),
  thinkingToggle: document.getElementById('thinkingToggle'),
  thinkingBody: document.getElementById('thinkingBody'),
  orchestratorModel: document.getElementById('orchestratorModel'),
  executorModel: document.getElementById('executorModel'),
  parallelStatus: document.getElementById('parallelStatus'),
  count: document.getElementById('count'),
  lastRun: document.getElementById('lastRun'),
  schedule: document.getElementById('schedule'),
  briefingBtn: document.getElementById('briefingBtn'),
  briefingModal: document.getElementById('briefingModal'),
  briefingContent: document.getElementById('briefingContent'),
  briefingClose: document.getElementById('briefingClose'),
  chatToggle: document.getElementById('chatToggle'),
  chatPanel: document.getElementById('chatPanel'),
  chatClose: document.getElementById('chatClose'),
  chatForm: document.getElementById('chatForm'),
  chatInput: document.getElementById('chatInput'),
  chatSend: document.getElementById('chatSend'),
  chatHistory: document.getElementById('chatHistory'),
};

// ==================== 상태 ====================
const S = { docs: [], status: null, term: '', sort: 'date', fn: null, toastT: null, collecting: false, restricted: false };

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

// ==================== 마크다운 렌더 (AI 결과) ====================
function renderMarkdown(md) {
  const text = String(md == null ? '' : md);
  if (window.marked && typeof window.marked.parse === 'function') {
    try {
      return sanitizeHtml(window.marked.parse(text));
    } catch (e) { /* fallback below */ }
  }
  return null;
}
function setMarkdown(node, md) {
  if (!node) return;
  const html = renderMarkdown(md);
  if (html != null) node.innerHTML = html;
  else node.textContent = String(md == null ? '' : md);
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

// ==================== 스켈레톤 ====================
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

// ==================== 카드 AI 액션 ====================
function setCardResult(card, node) {
  const out = card.querySelector('.card-ai-result');
  if (!out) return;
  out.textContent = '';
  out.hidden = false;
  if (node) out.appendChild(node);
}

async function handleSummary(card, d) {
  if (S.restricted) return;
  const btn = card.querySelector('.card-ai-summary');
  if (btn) btn.disabled = true;
  const loading = document.createElement('span');
  loading.className = 'briefing-loading';
  loading.innerHTML = '<span class="spinner"></span>요약 생성 중...';
  setCardResult(card, loading);
  try {
    const r = await summarizeDoc(d.filename);
    const p = document.createElement('div');
    p.textContent = (r && r.summary) ? r.summary : '(요약 결과 없음)';
    setCardResult(card, p);
  } catch (e) {
    const err = document.createElement('div');
    err.textContent = '요약 실패: ' + friendlyError(e);
    setCardResult(card, err);
    toast('요약 실패: ' + friendlyError(e));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleTag(card, d) {
  if (S.restricted) return;
  const btn = card.querySelector('.card-ai-tag');
  if (btn) btn.disabled = true;
  const loading = document.createElement('span');
  loading.className = 'briefing-loading';
  loading.innerHTML = '<span class="spinner"></span>태그 생성 중...';
  setCardResult(card, loading);
  try {
    const r = await autoTag(d.filename);
    const tags = (r && Array.isArray(r.tags)) ? r.tags : [];
    const row = document.createElement('div');
    row.className = 'tag-row';
    if (!tags.length) {
      row.textContent = '(태그 결과 없음)';
    } else {
      for (const t of tags) {
        const chip = document.createElement('span');
        chip.className = 'tag-chip';
        chip.textContent = t;
        row.appendChild(chip);
      }
    }
    setCardResult(card, row);
  } catch (e) {
    const err = document.createElement('div');
    err.textContent = '태그 실패: ' + friendlyError(e);
    setCardResult(card, err);
    toast('태그 실패: ' + friendlyError(e));
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ==================== 카드 렌더 (2열 그리드) ====================
function buildCard(d) {
  const node = el.rowTpl ? el.rowTpl.content.firstElementChild.cloneNode(true) : null;
  const card = node || document.createElement('article');
  if (!node) card.className = 'card';
  card.setAttribute('role', 'listitem');
  card.tabIndex = 0;
  card.dataset.filename = d.filename || '';

  const src = SOURCE_MAP[docSource(d)] || { label: d.source || 'NVIDIA' };
  const badge = card.querySelector('.badge');
  if (badge) {
    badge.className = 'badge ' + srcClass(docSource(d));
    badge.textContent = src.label;
  }
  const dt = card.querySelector('.card-date');
  if (dt) {
    dt.dateTime = d.modifiedAt || '';
    dt.textContent = fmtDate(d.modifiedAt);
  }
  const title = card.querySelector('.card-title');
  if (title) title.textContent = d.title || '제목 없음';
  const summary = card.querySelector('.card-summary');
  if (summary) summary.textContent = d.summary || '(요약 없음)';

  const open = () => openDoc(d.filename);
  const openBtn = card.querySelector('.btn-open');
  if (openBtn) openBtn.addEventListener('click', (e) => { e.stopPropagation(); open(); });

  const sumBtn = card.querySelector('.card-ai-summary');
  const tagBtn = card.querySelector('.card-ai-tag');
  if (S.restricted) {
    if (sumBtn) sumBtn.remove();
    if (tagBtn) tagBtn.remove();
  } else {
    if (sumBtn) sumBtn.addEventListener('click', (e) => { e.stopPropagation(); handleSummary(card, d); });
    if (tagBtn) tagBtn.addEventListener('click', (e) => { e.stopPropagation(); handleTag(card, d); });
  }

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
      if (d) {
        d.textContent = S.term
          ? '다른 검색어로 시도해 보세요.'
          : (S.restricted
            ? '읽기 전용 모드입니다. AI 기능은 로컬 서버에서 사용할 수 있습니다.'
            : '수집 버튼을 눌러 NVIDIA LLM 관련 글을 가져오세요.');
      }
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
    chip.dataset.source = s.id;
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

// ==================== 히어로/메타 통계 ====================
function updateHero(docs, status) {
  const n = (status && status.nvidia) ? status.nvidia : (status || {});
  const last = n.lastRun || (status && status.lastRun) || null;
  setText(el.heroCount, String(docs.length));
  setText(el.heroSources, String((status && status.sources && status.sources.length) || 0));
  setText(el.heroLast, last ? fmtTime(last) : '-');
  setText(el.count, String(docs.length));
  setText(el.lastRun, last ? fmtTime(last) : '-');
  setText(el.schedule, (status && status.schedule) || '-');
}

// ==================== 사고 과정(thinking) 구성 ====================
function buildThinking(raw) {
  const box = el.thinkingBody;
  if (!box) return;
  box.textContent = '';
  const text = String(raw || '');
  const pick = (re) => { const m = text.match(re); return m ? m[1].trim() : ''; };
  const rows = [
    ['출처', pick(/^-\s*출처:\s*(.+)$/m)],
    ['소스', pick(/^-?\s*소스:\s*(.+)$/m)],
    ['수집일', pick(/^-?\s*수집일:\s*(.+)$/m)],
    ['발행일', pick(/^-?\s*발행일:\s*(.+)$/m)],
  ].filter((r) => r[1]);
  for (const [k, v] of rows) {
    const row = document.createElement('div');
    row.className = 'tb-row';
    const kk = document.createElement('span');
    kk.className = 'tb-k';
    kk.textContent = k;
    const vv = document.createElement('span');
    vv.className = 'tb-v mono';
    vv.textContent = v;
    row.append(kk, vv);
    box.appendChild(row);
  }
  const summary = pick(/##\s*요약\s*\n([\s\S]*?)\n##\s/m) || pick(/##\s*요약\s*\n([\s\S]*)/m);
  if (summary) {
    const s = document.createElement('div');
    s.className = 'tb-summary';
    s.textContent = summary;
    box.appendChild(s);
  }
  if (!box.children.length) {
    box.textContent = '표시할 사고 과정 정보가 없습니다.';
  }
}

// ==================== 액션 ====================
async function fetchDoc(fn) {
  try {
    return await API.get(`/api/docs/${encodeURIComponent(fn)}`);
  } catch (e) {
    const v = await API.get(`/api/view?root=${DOC_ROOT}&file=${NDVIA_DIR}${encodeURIComponent(fn)}`);
    return {
      filename: fn,
      title: v.title || v.name || fn,
      html: v.html || '',
      raw: v.content || '',
      modifiedAt: v.modifiedAt || '',
      tags: Array.isArray(v.tags) ? v.tags : [],
    };
  }
}

async function openDoc(fn) {
  if (!fn) return;
  try {
    const d = await fetchDoc(fn);
    S.fn = fn;
    if (el.reader) el.reader.dataset.filename = fn;
    setText(el.rTitle, d.title || fn);
    const src = SOURCE_MAP[docSource(d)] || { label: d.source || 'NVIDIA' };
    if (el.rSource) {
      el.rSource.className = 'badge ' + srcClass(docSource(d));
      el.rSource.textContent = src.label;
    }
    setText(el.rDate, fmtDate(d.modifiedAt || (S.docs.find((x) => x.filename === fn) || {}).modifiedAt));
    buildThinking(d.raw);
    if (el.thinkingBody) el.thinkingBody.hidden = true;
    if (el.thinkingToggle) el.thinkingToggle.setAttribute('aria-expanded', 'false');
    if (el.rBody) el.rBody.innerHTML = sanitizeHtml(d.html);
    if (el.list) el.list.hidden = true;
    if (el.reader) { el.reader.hidden = false; el.reader.scrollTop = 0; }
  } catch (e) { toast('문서를 불러오지 못했습니다: ' + friendlyError(e)); }
}

function mapFallbackDocs(payload) {
  const items = (payload && Array.isArray(payload.items)) ? payload.items : [];
  return items
    .filter((it) => it && typeof it.path === 'string' && it.path.startsWith(NDVIA_DIR))
    .map((it) => {
      const filename = it.path.split('/').pop();
      return {
        filename,
        title: it.title || filename,
        summary: '',
        modifiedAt: it.modifiedAt || '',
        source: 'nvidia-blog',
      };
    });
}

async function fetchDocs() {
  try {
    const d = await API.get('/api/docs');
    return Array.isArray(d.docs) ? d.docs : [];
  } catch (e) {
    const d = await API.get(`/api/documents?root=${DOC_ROOT}`);
    return mapFallbackDocs(d);
  }
}

async function loadDocs() {
  renderSkeleton(6);
  try {
    S.docs = await fetchDocs();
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
      if (desc) desc.textContent = friendlyError(e);
    }
    toast('문서 목록 로드 실패: ' + friendlyError(e));
  }
}

function hideControl(node) {
  if (!node) return;
  node.hidden = true;
  node.style.display = 'none';
}

// /api/status 가 없으면(Vercel 배포본) 수집·AI 기능을 숨기고 읽기 전용 안내를 보여준다.
function applyRestrictedMode() {
  if (S.restricted) return;
  S.restricted = true;
  setStatus('읽기 전용 · AI 기능은 로컬 서버에서', 'status-idle');
  ['collect', 'briefingBtn', 'chatToggle', 'del'].forEach((k) => hideControl(el[k]));
  if (el.chatPanel) el.chatPanel.hidden = true;
  if (el.briefingModal) el.briefingModal.hidden = true;
  if (el.parallelStatus) el.parallelStatus.textContent = '읽기 전용 모드';
  render();
}

async function loadStatus() {
  if (S.restricted) return;
  try {
    const s = await API.get('/api/status');
    S.status = s;
    const n = (s && s.nvidia) ? s.nvidia : (s || {});
    updateHero(S.docs, s);
    if (n.isRunning) setStatus('수집 중', 'status-running');
    else if (n.lastError) setStatus('수집 오류', 'status-error');
    else if (n.lastRun) setStatus('수집됨 ' + fmtTime(n.lastRun), 'status-ok');
    else setStatus('대기', 'status-idle');
    if (!S.collecting) setParallelIdle();
  } catch (e) {
    if (httpStatus(e) === 404) { applyRestrictedMode(); return; }
    console.error(e);
    setStatus('상태 오류', 'status-error');
  }
}

// ---- 병렬 작업(EV 충전) 상태 바 ----
function setParallelActive(label) {
  if (!el.parallelStatus) return;
  el.parallelStatus.classList.add('is-active');
  el.parallelStatus.textContent = label;
  const dots = document.createElement('span');
  dots.className = 'pb-dots';
  dots.innerHTML = '<i></i><i></i><i></i>';
  el.parallelStatus.appendChild(dots);
}
function setParallelIdle() {
  if (!el.parallelStatus) return;
  el.parallelStatus.classList.remove('is-active');
  el.parallelStatus.textContent = '병렬 작업 대기 중';
}

async function collect() {
  if (S.restricted || S.collecting) return;
  S.collecting = true;
  if (el.collect) el.collect.disabled = true;
  setStatus('수집 중', 'status-running');
  const srcs = (S.status && S.status.sources) || ['nvidia-blog'];
  setParallelActive('병렬 수집 중: ' + srcs.map((s) => (SOURCE_MAP[s] || {}).label || s).join(', '));
  try {
    await API.post('/api/collect');
    await loadDocs();
    await loadStatus();
    toast('수집 완료');
  } catch (e) {
    toast('수집 실패: ' + friendlyError(e));
    setStatus('수집 오류', 'status-error');
  } finally {
    S.collecting = false;
    if (el.collect) el.collect.disabled = false;
    setParallelIdle();
  }
}

async function del() {
  if (S.restricted) return;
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
  } catch (e) { toast('삭제 실패: ' + friendlyError(e)); }
  finally { if (el.del) el.del.disabled = false; }
}

function back() {
  if (el.reader) { el.reader.hidden = true; el.reader.removeAttribute('data-filename'); }
  if (el.list) el.list.hidden = false;
  S.fn = null;
}

// ==================== 브리핑 ====================
function openBriefing() {
  if (S.restricted || !el.briefingModal) return;
  el.briefingModal.hidden = false;
  if (el.briefingContent) {
    el.briefingContent.textContent = '';
    const loading = document.createElement('div');
    loading.className = 'briefing-loading';
    loading.innerHTML = '<span class="spinner"></span>브리핑 생성 중...';
    el.briefingContent.appendChild(loading);
  }
  generateBriefing()
    .then((r) => { setMarkdown(el.briefingContent, r && r.briefing); })
    .catch((e) => {
      if (el.briefingContent) el.briefingContent.textContent = '브리핑 생성 실패: ' + friendlyError(e);
      toast('브리핑 생성 실패: ' + friendlyError(e));
    });
}
function closeBriefing() {
  if (el.briefingModal) el.briefingModal.hidden = true;
}

// ==================== AI 채팅 ====================
const LS_CHAT = 'ndvia:chat';
const chat = { history: [], open: false };

function loadChatHistory() {
  try {
    const raw = localStorage.getItem(LS_CHAT);
    const arr = raw ? JSON.parse(raw) : [];
    chat.history = Array.isArray(arr) ? arr.filter((m) => m && (m.role === 'user' || m.role === 'bot') && typeof m.text === 'string') : [];
  } catch (e) { chat.history = []; }
}
function saveChatHistory() {
  try {
    localStorage.setItem(LS_CHAT, JSON.stringify(chat.history.slice(-50)));
  } catch (e) { /* ignore quota errors */ }
}
function renderChatHistory() {
  if (!el.chatHistory) return;
  el.chatHistory.textContent = '';
  for (const m of chat.history) appendChatBubble(m.role, m.text, false);
  el.chatHistory.scrollTop = el.chatHistory.scrollHeight;
}
function appendChatBubble(role, text, scroll = true) {
  if (!el.chatHistory) return null;
  const wrap = document.createElement('div');
  wrap.className = 'chat-msg ' + (role === 'user' ? 'user' : 'bot');
  const body = document.createElement('div');
  body.className = 'chat-bubble';
  if (role === 'user') body.textContent = text;
  else setMarkdown(body, text);
  wrap.appendChild(body);
  el.chatHistory.appendChild(wrap);
  if (scroll) el.chatHistory.scrollTop = el.chatHistory.scrollHeight;
  return body;
}
function setChatOpen(open) {
  if (!el.chatPanel) return;
  chat.open = open;
  if (open) {
    el.chatPanel.hidden = false;
    requestAnimationFrame(() => el.chatPanel.classList.add('is-open'));
    if (el.chatToggle) el.chatToggle.setAttribute('aria-expanded', 'true');
    if (el.chatInput) el.chatInput.focus();
  } else {
    el.chatPanel.classList.remove('is-open');
    if (el.chatToggle) el.chatToggle.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!chat.open) el.chatPanel.hidden = true; }, 220);
  }
}
function toggleChat() { setChatOpen(!chat.open); }

async function sendChat() {
  if (S.restricted) return;
  const q = ((el.chatInput && el.chatInput.value) || '').trim();
  if (!q) return;
  chat.history.push({ role: 'user', text: q });
  appendChatBubble('user', q);
  if (el.chatInput) el.chatInput.value = '';

  const thinking = appendChatBubble('bot', '');
  if (thinking) thinking.innerHTML = '<span class="spinner"></span>';

  try {
    const r = await chatAboutNews(q);
    const answer = (r && r.answer) ? r.answer : '(응답 없음)';
    chat.history.push({ role: 'bot', text: answer });
    if (thinking) { thinking.innerHTML = ''; setMarkdown(thinking, answer); }
    saveChatHistory();
  } catch (e) {
    const msg = '오류: ' + friendlyError(e);
    chat.history.push({ role: 'bot', text: msg });
    if (thinking) thinking.textContent = msg;
    saveChatHistory();
    toast('채팅 실패: ' + friendlyError(e));
  } finally {
    if (el.chatHistory) el.chatHistory.scrollTop = el.chatHistory.scrollHeight;
  }
}

// ==================== 모델 선택 저장 ====================
const LS_ORCH = 'ndvia:orchestratorModel';
const LS_EXEC = 'ndvia:executorModel';
function restoreModels() {
  if (el.orchestratorModel) {
    const v = localStorage.getItem(LS_ORCH);
    if (v) el.orchestratorModel.value = v;
  }
  if (el.executorModel) {
    const v = localStorage.getItem(LS_EXEC);
    if (v) el.executorModel.value = v;
  }
}

// ==================== 이벤트 바인딩 ====================
on(el.themeToggle, 'click', cycleTheme);
on(el.themeToggleReader, 'click', cycleTheme);
on(el.collect, 'click', collect);
on(el.refresh, 'click', () => { loadDocs(); loadStatus(); });
on(el.search, 'input', (e) => { S.term = e.target.value; render(); });
on(el.sort, 'change', (e) => { S.sort = e.target.value; render(); });
on(el.back, 'click', back);
on(el.del, 'click', del);
on(el.thinkingToggle, 'click', () => {
  if (!el.thinkingBody || !el.thinkingToggle) return;
  const open = el.thinkingToggle.getAttribute('aria-expanded') === 'true';
  el.thinkingToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
  el.thinkingBody.hidden = open;
});
on(el.orchestratorModel, 'change', (e) => localStorage.setItem(LS_ORCH, e.target.value));
on(el.executorModel, 'change', (e) => localStorage.setItem(LS_EXEC, e.target.value));

// 브리핑
on(el.briefingBtn, 'click', openBriefing);
on(el.briefingClose, 'click', closeBriefing);
if (el.briefingModal) {
  el.briefingModal.addEventListener('click', (e) => {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-close') === 'briefing') closeBriefing();
  });
}

// 채팅
on(el.chatToggle, 'click', toggleChat);
on(el.chatClose, 'click', () => setChatOpen(false));
on(el.chatForm, 'submit', (e) => { e.preventDefault(); sendChat(); });

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    if (el.search) { el.search.focus(); el.search.select(); }
    return;
  }
  if (e.key === 'Escape') {
    if (el.briefingModal && !el.briefingModal.hidden) { closeBriefing(); return; }
    if (chat.open) { setChatOpen(false); return; }
    if (el.reader && !el.reader.hidden) back();
  }
});

// ==================== 초기화 ====================
renderSourceFilter();
restoreModels();
setTheme(getTheme());
loadChatHistory();
renderChatHistory();
loadDocs();
loadStatus();
setInterval(loadStatus, 30000);