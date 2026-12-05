'use strict';

const API = {
  async get(p) { const r = await fetch(p); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
  async post(p, b) { const o = { method: 'POST', headers: { 'Content-Type': 'application/json' } }; if (b !== undefined) o.body = JSON.stringify(b); const r = await fetch(p, o); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
  async del(p) { const r = await fetch(p, { method: 'DELETE' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
};

const els = {
  listView: document.getElementById('listView'),
  grid: document.getElementById('docsGrid'),
  empty: document.getElementById('emptyState'),
  search: document.getElementById('searchInput'),
  sort: document.getElementById('sortSelect'),
  btnCollect: document.getElementById('btnCollect'),
  btnRefresh: document.getElementById('btnRefresh'),
  badge: document.getElementById('statusBadge'),
  count: document.getElementById('statCount'),
  last: document.getElementById('statLast'),
  schedule: document.getElementById('statSchedule'),
  listCount: document.getElementById('listCount'),
  reader: document.getElementById('reader'),
  rTitle: document.getElementById('readerTitle'),
  rSource: document.getElementById('readerSource'),
  rDate: document.getElementById('readerDate'),
  rContent: document.getElementById('readerContent'),
  btnBack: document.getElementById('btnBack'),
  btnDelete: document.getElementById('btnDelete'),
  toast: document.getElementById('toast'),
  tpl: document.getElementById('docCardTpl'),
};

const S = { docs: [], term: '', sort: 'date', fn: null, toastT: null };

function fmtDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d) ? '-' : d.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function toast(msg) {
  els.toast.textContent = msg; els.toast.hidden = false;
  if (S.toastT) clearTimeout(S.toastT);
  S.toastT = setTimeout(() => { els.toast.hidden = true; }, 4000);
}
function badge(label, cls) { els.badge.textContent = label; els.badge.className = 'status-pill ' + cls; }

function filterDocs(docs, term) {
  const t = (term || '').trim().toLowerCase();
  return docs.filter(d => !t || `${d.title || ''} ${d.summary || ''}`.toLowerCase().includes(t));
}

function render() {
  const vis = filterDocs(S.docs, S.term);
  vis.sort((a, b) => S.sort === 'name'
    ? String(a.title || '').localeCompare(String(b.title || ''), 'ko')
    : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0));

  els.count.textContent = String(S.docs.length);
  els.listCount.textContent = vis.length + '개';
  els.grid.innerHTML = '';

  if (!vis.length) {
    els.empty.hidden = false;
    els.empty.querySelector('.empty-title').textContent = t ? '검색 결과 없음' : '수집된 보고서가 없습니다';
    els.empty.querySelector('.empty-desc').textContent = t ? '다른 검색어로 시도해 보세요.' : '수집 버튼을 눌러 NVIDIA LLM 관련 글을 가져오세요.';
    return;
  }
  els.empty.hidden = true;

  const frag = document.createDocumentFragment();
  for (const d of vis) {
    const node = els.tpl.content.cloneNode(true);
    const row = node.querySelector('.doc-row');
    row.dataset.filename = d.filename || '';
    row.querySelector('.doc-row-title').textContent = d.title || '제목 없음';
    row.querySelector('.doc-row-summary').textContent = d.summary || '(요약 없음)';
    row.querySelector('.meta-source').textContent = d.source || 'NVIDIA';
    const dt = row.querySelector('.meta-date');
    dt.textContent = fmtDate(d.modifiedAt);
    dt.dateTime = d.modifiedAt || '';
    const open = () => openDoc(d.filename);
    row.querySelector('.btn-open').addEventListener('click', e => { e.stopPropagation(); open(); });
    row.addEventListener('click', open);
    row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    frag.appendChild(node);
  }
  els.grid.appendChild(frag);
}

async function openDoc(fn) {
  if (!fn) return;
  try {
    const d = await API.get(`/api/docs/${encodeURIComponent(fn)}`);
    S.fn = fn;
    els.reader.dataset.filename = fn;
    els.rTitle.textContent = d.title || fn;
    els.rSource.textContent = 'NVIDIA';
    els.rDate.textContent = fmtDate(S.docs.find(x => x.filename === fn)?.modifiedAt);
    els.rContent.innerHTML = d.html || '';
    els.listView.hidden = true;
    els.reader.hidden = false;
    window.scrollTo(0, 0);
  } catch (e) { toast('문서를 불러오지 못했습니다: ' + e.message); }
}

async function loadDocs() {
  try {
    const d = await API.get('/api/docs');
    S.docs = Array.isArray(d.docs) ? d.docs : [];
    render();
  } catch (e) { console.error(e); toast('문서 목록 로드 실패: ' + e.message); }
}

async function loadStatus() {
  try {
    const s = await API.get('/api/status');
    els.last.textContent = s.lastRun ? fmtDate(s.lastRun) : '-';
    els.schedule.textContent = s.schedule === '0 * * * *' ? '매시간' : s.schedule === 'off' ? '비활성' : s.schedule || '-';
    if (s.isRunning) badge('수집 중', 'status-running');
    else if (s.lastError) badge('수집 오류', 'status-error');
    else if (s.lastRun) badge('수집됨 ' + fmtTime(s.lastRun), 'status-ok');
    else badge('대기', 'status-idle');
  } catch (e) { console.error(e); badge('상태 오류', 'status-error'); }
}

async function collect() {
  els.btnCollect.disabled = true;
  badge('수집 중', 'status-running');
  try {
    await API.post('/api/collect');
    await loadDocs();
    await loadStatus();
    toast('수집 완료');
  } catch (e) { toast('수집 실패: ' + e.message); badge('수집 오류', 'status-error'); }
  finally { els.btnCollect.disabled = false; }
}

async function del() {
  const fn = els.reader.dataset.filename;
  if (!fn) { toast('삭제할 문서가 없습니다.'); return; }
  if (!window.confirm(`"${fn}" 문서를 삭제하시겠습니까?`)) return;
  els.btnDelete.disabled = true;
  try {
    await API.del(`/api/docs/${encodeURIComponent(fn)}`);
    els.reader.hidden = true;
    els.listView.hidden = false;
    els.reader.removeAttribute('data-filename');
    S.fn = null;
    await loadDocs();
    await loadStatus();
    toast('삭제 완료');
  } catch (e) { toast('삭제 실패: ' + e.message); }
  finally { els.btnDelete.disabled = false; }
}

function back() {
  els.reader.hidden = true;
  els.listView.hidden = false;
  els.reader.removeAttribute('data-filename');
  S.fn = null;
}

els.btnCollect.addEventListener('click', collect);
els.btnRefresh.addEventListener('click', () => { loadDocs(); loadStatus(); });
els.search.addEventListener('input', e => { S.term = e.target.value; render(); });
els.sort.addEventListener('change', e => { S.sort = e.target.value; render(); });
els.btnBack.addEventListener('click', back);
els.btnDelete.addEventListener('click', del);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !els.reader.hidden) back(); });

loadDocs();
loadStatus();
setInterval(loadStatus, 30000);