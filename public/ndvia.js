'use strict';

const API = {
  async get(p) { const r = await fetch(p); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
  async post(p, b) { const o = { method: 'POST', headers: { 'Content-Type': 'application/json' } }; if (b !== undefined) o.body = JSON.stringify(b); const r = await fetch(p, o); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
  async del(p) { const r = await fetch(p, { method: 'DELETE' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); },
};

const el = {
  list: document.getElementById('list'),
  rows: document.getElementById('rows'),
  empty: document.getElementById('empty'),
  search: document.getElementById('search'),
  sort: document.getElementById('sort'),
  collect: document.getElementById('collect'),
  refresh: document.getElementById('refresh'),
  status: document.getElementById('status'),
  count: document.getElementById('count'),
  lastRun: document.getElementById('lastRun'),
  schedule: document.getElementById('schedule'),
  listCount: document.getElementById('listCount'),
  reader: document.getElementById('reader'),
  rTitle: document.getElementById('rTitle'),
  rSource: document.getElementById('rSource'),
  rDate: document.getElementById('rDate'),
  rBody: document.getElementById('rBody'),
  back: document.getElementById('back'),
  del: document.getElementById('del'),
  toast: document.getElementById('toast'),
  tpl: document.getElementById('rowTpl'),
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
  el.toast.textContent = msg; el.toast.hidden = false;
  if (S.toastT) clearTimeout(S.toastT);
  S.toastT = setTimeout(() => { el.toast.hidden = true; }, 3500);
}
function setStatus(label, cls) { el.status.textContent = label; el.status.className = 'status ' + cls; }

function filterDocs(docs, term) {
  const t = (term || '').trim().toLowerCase();
  return docs.filter(d => !t || `${d.title || ''} ${d.summary || ''}`.toLowerCase().includes(t));
}

function render() {
  const vis = filterDocs(S.docs, S.term);
  vis.sort((a, b) => S.sort === 'name'
    ? String(a.title || '').localeCompare(String(b.title || ''), 'ko')
    : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0));

  el.count.textContent = String(S.docs.length);
  el.listCount.textContent = vis.length + '개';
  el.rows.innerHTML = '';

  if (!vis.length) {
    el.empty.hidden = false;
    el.empty.querySelector('.empty-title').textContent = S.term ? '검색 결과 없음' : '수집된 보고서가 없습니다';
    el.empty.querySelector('.empty-desc').textContent = S.term ? '다른 검색어로 시도해 보세요.' : '수집 버튼을 눌러 NVIDIA LLM 관련 글을 가져오세요.';
    return;
  }
  el.empty.hidden = true;

  const frag = document.createDocumentFragment();
  for (const d of vis) {
    const node = el.tpl.content.cloneNode(true);
    const row = node.querySelector('.row');
    row.dataset.filename = d.filename || '';
    row.querySelector('.row-title').textContent = d.title || '제목 없음';
    row.querySelector('.row-summary').textContent = d.summary || '(요약 없음)';
    row.querySelector('.tag-source').textContent = d.source || 'NVIDIA';
    const dt = row.querySelector('.tag-date');
    dt.textContent = fmtDate(d.modifiedAt);
    dt.dateTime = d.modifiedAt || '';
    const open = () => openDoc(d.filename);
    row.querySelector('.act-open').addEventListener('click', e => { e.stopPropagation(); open(); });
    row.addEventListener('click', open);
    row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    frag.appendChild(node);
  }
  el.rows.appendChild(frag);
}

async function openDoc(fn) {
  if (!fn) return;
  try {
    const d = await API.get(`/api/docs/${encodeURIComponent(fn)}`);
    S.fn = fn;
    el.reader.dataset.filename = fn;
    el.rTitle.textContent = d.title || fn;
    el.rSource.textContent = 'NVIDIA';
    el.rDate.textContent = fmtDate(S.docs.find(x => x.filename === fn)?.modifiedAt);
    el.rBody.innerHTML = d.html || '';
    el.list.hidden = true;
    el.reader.hidden = false;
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
    el.lastRun.textContent = s.lastRun ? fmtDate(s.lastRun) : '-';
    el.schedule.textContent = s.schedule === '0 * * * *' ? '매시간' : s.schedule === 'off' ? '비활성' : s.schedule || '-';
    if (s.isRunning) setStatus('수집 중', 'status-running');
    else if (s.lastError) setStatus('수집 오류', 'status-error');
    else if (s.lastRun) setStatus('수집됨 ' + fmtTime(s.lastRun), 'status-ok');
    else setStatus('대기', 'status-idle');
  } catch (e) { console.error(e); setStatus('상태 오류', 'status-error'); }
}

async function collect() {
  el.collect.disabled = true;
  setStatus('수집 중', 'status-running');
  try {
    await API.post('/api/collect');
    await loadDocs();
    await loadStatus();
    toast('수집 완료');
  } catch (e) { toast('수집 실패: ' + e.message); setStatus('수집 오류', 'status-error'); }
  finally { el.collect.disabled = false; }
}

async function del() {
  const fn = el.reader.dataset.filename;
  if (!fn) { toast('삭제할 문서가 없습니다.'); return; }
  if (!window.confirm(`"${fn}" 문서를 삭제하시겠습니까?`)) return;
  el.del.disabled = true;
  try {
    await API.del(`/api/docs/${encodeURIComponent(fn)}`);
    el.reader.hidden = true;
    el.list.hidden = false;
    el.reader.removeAttribute('data-filename');
    S.fn = null;
    await loadDocs();
    await loadStatus();
    toast('삭제 완료');
  } catch (e) { toast('삭제 실패: ' + e.message); }
  finally { el.del.disabled = false; }
}

function back() {
  el.reader.hidden = true;
  el.list.hidden = false;
  el.reader.removeAttribute('data-filename');
  S.fn = null;
}

el.collect.addEventListener('click', collect);
el.refresh.addEventListener('click', () => { loadDocs(); loadStatus(); });
el.search.addEventListener('input', e => { S.term = e.target.value; render(); });
el.sort.addEventListener('change', e => { S.sort = e.target.value; render(); });
el.back.addEventListener('click', back);
el.del.addEventListener('click', del);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.reader.hidden) back(); });

loadDocs();
loadStatus();
setInterval(loadStatus, 30000);