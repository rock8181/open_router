/* ============================================================
   OpenRouter Learning Workspace — app.js
   능동적 학습 워크스페이스 (학습 완료 체크, ToC, 메모, 검색)
   ============================================================ */

const BASE = '';
const PAGE_SIZE = 20;
const RECENT_LIMIT = 10;

let displayedCount = 0;

const LS_COMPLETED = 'workspace:completed';
const LS_MEMO = 'workspace:memo';
const LS_DARK = 'workspace:darkMode';
const LS_TAGS = 'workspace:tags';
const LS_RECENT = 'workspace:recent';
const LS_CHECKLIST = 'workspace:checklist';

const ROOTS = ['doc', 'study', 'open_router'];

// _daily/*는 매일 루프 내부 저장물(실습·트렌드 HTML, 오늘 박스 매니페스트)이다.
// 본문이 html 필드에 있어 문서 뷰어로 열면 제목만 보이므로 목록에서 숨기고,
// 직접 링크로 들어오면 실제 페이지(/api/daily-page)로 보낸다.
function isInternalDailyPath(path) {
  return String(path || '').startsWith('_daily/');
}

// 카테고리는 저장 구조(root/폴더)가 아니라 읽는 목적 기준으로 나눈다.
const CATEGORIES = [
  { key: 'all', label: '전체 문서', desc: '모든 문서를 최신순으로 모아 봅니다.' },
  { key: 'daily', label: '오늘의 트렌드 공부', desc: '매일 자정에 추가되는 AI 기술 주제 문서입니다.' },
  { key: 'voc', label: 'VOC AI·답변 시스템', desc: 'RAG·LLM 평가·에이전트로 사내 VOC 답변을 정확하게 만드는 공부입니다.' },
  { key: 'aidev', label: 'AI 개발 신기술', desc: 'AI로 소프트웨어를 개발하는 신개념·신기술 노트입니다.' },
  { key: 'study', label: '학습·실전 노트', desc: '개발 실전 기록과 학습 노트입니다.' },
  { key: 'report', label: '리포트·트렌드', desc: '수집한 AI 뉴스와 리포트입니다.' },
  { key: 'guide', label: '가이드·레퍼런스', desc: '설치·배포·연동 가이드와 참고 문서입니다.' },
  { key: 'records', label: '작업 기록', desc: '날짜별 작업·학습 기록입니다.' }
];
const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map(c => [c.key, c.label]));
let dailyDocKeys = new Set();

const VOC_PATTERN = /rag|voc|langchain|deepagent|llm\s*평가|임베딩|벡터\s*검색|리랭킹/i;
const AIDEV_PATTERN = /claude|mcp|에이전트|agent|ai[-_ ]?코딩|코딩\s*스킬|superpowers|프롬프트|바이브\s*코딩/i;

function categoriesOf(item) {
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const text = `${item.title || ''} ${item.path} ${item.summary || ''} ${tags.join(' ')}`;
  const cats = [];
  if (tags.includes('daily-topic') || dailyDocKeys.has(`${item.root}|${item.path}`)) cats.push('daily');
  if (item.root === 'doc' && item.path.startsWith('report/')) return [...cats, 'report'];
  if (item.root === 'doc' && item.path.startsWith('todo/')) return [...cats, 'records'];
  if (VOC_PATTERN.test(text)) cats.push('voc');
  if (AIDEV_PATTERN.test(text) || /ai-claude|ai-models|\/mcp\/|automation|04_AI/.test(item.path)) cats.push('aidev');
  if (!cats.length) cats.push(item.root === 'study' ? 'study' : 'guide');
  else if (item.root === 'study' && !cats.includes('daily')) cats.push('study');
  return cats;
}

function categoryOf(item) {
  return categoriesOf(item)[0];
}


let currentCategory = 'all';
let currentDir = '';
let items = [];
let sortBy = 'date';
let sortDir = 'asc';
let viewMode = 'list';
let tagFilter = null;
let statusFilter = 'all';
let darkMode = false;
let currentFile = null;
let searchDebounce = null;
let currentSearchQuery = '';

let completed = loadJson(LS_COMPLETED, {});
let memos = loadJson(LS_MEMO, {});
let dark = loadJson(LS_DARK, null);
let tags = loadJson(LS_TAGS, {});
let recent = loadJson(LS_RECENT, []);
let checklist = loadJson(LS_CHECKLIST, {});



function loadJson(key, def) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? def : JSON.parse(raw);
  } catch (e) {
    return def;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* ignore */
  }
}

function showToast(message, type = 'info', duration = 3000) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 200);
  }, duration);
  return toast;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function highlightSearchTerms(text, query) {
  if (!query || !text) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const terms = query.trim().split(/\s+/).filter(t => t.length > 0);
  if (terms.length === 0) return escaped;
  const regex = new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return escaped.replace(regex, '<mark class="search-highlight">$1</mark>');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function summaryFromContent(content, maxChars = 180) {
  if (!content) return '';
  const text = content
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[\]\(.*?\)/g, '')
    .replace(/[`*_~]/g, '')
    .trim();
  return text.length > maxChars ? text.slice(0, maxChars).trim() + '…' : text;
}

function getStatus(itemOrKey) {
  const key = typeof itemOrKey === 'string' ? itemOrKey : `${itemOrKey.root}|${itemOrKey.path}`;
  if (completed[key]) return 'completed';
  if (memos[key]) return 'in-progress';
  return 'not-started';
}

function getStatusLabel(status) {
  const labels = {
    'not-started': '미학습',
    'in-progress': '학습 중',
    completed: '완료',
  };
  return labels[status] || '미학습';
}

function getChecklistKey(root, path) {
  return `${root}|${path}`;
}

function getSavedChecklist(key) {
  return checklist[key] || {};
}

function saveChecklist(key, value) {
  checklist[key] = value;
  saveJson(LS_CHECKLIST, checklist);
}

const navTree = document.getElementById('navTree');
const tagList = document.getElementById('tagList');
const recentList = document.getElementById('recentList');
const docsGrid = document.getElementById('docsGrid');
const emptyState = document.getElementById('emptyState');
const errorState = document.getElementById('errorState');
const errorRetryBtn = document.getElementById('errorRetryBtn');
const docsTitle = document.getElementById('docsTitle');
const docsDescription = document.getElementById('docsDescription');
const docCountNum = document.getElementById('docCountNum');
const completedCountNum = document.getElementById('completedCountNum');
const overallProgress = document.getElementById('overallProgress');
const overallProgressFill = document.getElementById('overallProgressFill');
const doneCount = document.getElementById('doneCount');
const totalCount = document.getElementById('totalCount');
const statusFilterEl = document.getElementById('statusFilter');
const sortSelect = document.getElementById('sortSelect');
const readerView = document.getElementById('readerView');
const docsView = document.getElementById('docsView');
const readerBack = document.getElementById('readerBack');
const readerTitle = document.getElementById('readerTitle');
const readerStatusBadge = document.getElementById('readerStatusBadge');
const readerDate = document.getElementById('readerDate');
const readerToggleComplete = document.getElementById('readerToggleComplete');
const readerContent = document.getElementById('readerContent');
const readerToc = document.getElementById('readerToc');
const tocList = document.getElementById('tocList');
const tocToggle = document.getElementById('tocToggle');

function setTocCollapsed(collapsed) {
  if (!tocToggle) return;
  tocList.hidden = collapsed;
  tocToggle.setAttribute('aria-expanded', String(!collapsed));
  tocToggle.textContent = collapsed ? '목차 펼치기' : '목차 접기';
}

tocToggle?.addEventListener('click', () => setTocCollapsed(!tocList.hidden));
const memoTextarea = document.getElementById('memoTextarea');
const memoSave = document.getElementById('memoSave');
const memoClear = document.getElementById('memoClear');
const memoStatus = document.getElementById('memoStatus');
const themeToggleBtn = document.getElementById('themeToggle');
const shortcutModal = document.getElementById('shortcutModal');
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const copyDocumentBtn = document.getElementById('copyDocument');

function setDarkMode(on) {
  darkMode = on;
  document.documentElement.dataset.tone = darkMode ? 'dark' : '';
  saveJson(LS_DARK, darkMode);
  const symbol = themeToggleBtn?.querySelector('.theme-symbol');
  if (symbol) symbol.style.color = darkMode ? '#fff' : '#000';
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute('aria-pressed', darkMode ? 'true' : 'false');
    themeToggleBtn.setAttribute('aria-label', darkMode ? '라이트 모드로 전환' : '다크 모드로 전환');
    const iconText = themeToggleBtn.querySelector('.theme-icon');
    if (iconText) iconText.textContent = darkMode ? '다크' : '라이트';
  }
}

themeToggleBtn?.addEventListener('click', () => setDarkMode(!darkMode));

async function fetchJson(url) {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function safeFileName(path) {
  return path.replace(/\//g, '__');
}

function calculateProgress(items) {
  const total = items.length;
  let done = 0;
  items.forEach((item) => {
    if (completed[`${item.root}|${item.path}`]) done++;
  });
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, percent };
}

function renderProgressBar() {
  const { total, done, percent } = calculateProgress(items);
  totalCount.textContent = total;
  doneCount.textContent = done;
  completedCountNum.textContent = done;
  overallProgress.textContent = percent + '%';
  if (overallProgressFill) overallProgressFill.value = percent;
}

function renderNavTree() {
  navTree.innerHTML = '';
  CATEGORIES.forEach((cat) => {
    const count = cat.key === 'all' ? items.length : items.filter((i) => categoriesOf(i).includes(cat.key)).length;
    if (cat.key !== 'all' && count === 0) return;
    const isActive = currentCategory === cat.key;
    const item = document.createElement('button');
    item.className = `nav-item ${isActive ? 'active' : ''}`;
    item.setAttribute('type', 'button');
    item.dataset.category = cat.key;
    if (isActive) item.setAttribute('aria-current', 'page');
    item.innerHTML = `
      <span class="nav-icon" aria-hidden="true"></span>
      <span class="nav-label">${escapeHtml(cat.label)}</span>
      <span class="nav-count">${count}</span>
    `;
    item.addEventListener('click', () => selectCategory(cat.key));
    navTree.appendChild(item);
  });
  renderProgressBar();
}

function selectCategory(key) {
  currentCategory = CATEGORY_LABELS[key] ? key : 'all';
  if (!readerView.hidden) closeReader(false);
  const cat = CATEGORIES.find((c) => c.key === currentCategory);
  docsTitle.textContent = cat.label;
  if (docsDescription) docsDescription.textContent = cat.desc;
  history.replaceState({}, '', currentCategory === 'all' ? '?' : `?category=${encodeURIComponent(currentCategory)}`);
  renderNavTree();
  renderDocuments();
}

function renderTags() {
  const counts = new Map();
  items.forEach((item) => {
    (Array.isArray(item.tags) ? item.tags : []).forEach((t) => {
      counts.set(t, (counts.get(t) || 0) + 1);
    });
  });
  const sorted = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, 8);

  tagList.innerHTML = '';
  if (!sorted.length) {
    const empty = document.createElement('p');
    empty.className = 'rail-empty';
    empty.textContent = '태그가 없습니다.';
    tagList.appendChild(empty);
    return;
  }

  sorted.forEach(([tag, count]) => {
    const el = document.createElement('button');
    const isActive = tagFilter === tag;
    el.className = `tag-item ${isActive ? 'active' : ''}`;
    el.type = 'button';
    el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    el.innerHTML = `
      <span class="tag-dot" style="background:hsl(var(--color-accent))"></span>
      <span>#${escapeHtml(tag)}</span>
      <span style="font-size:0.7rem;color:hsl(var(--color-text-muted));margin-left:auto">${count}</span>
    `;
    el.addEventListener('click', () => {
      if (!readerView.hidden) closeReader(true);
      tagFilter = tagFilter === tag ? null : tag;
      renderTags();
      renderDocuments();
    });
    tagList.appendChild(el);
  });
}

function renderRecent() {
  recentList.innerHTML = '';
  const recentItems = recent.filter((r) => !isInternalDailyPath(r.file || r.path)).slice(0, 5);
  
  if (recentItems.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'rail-empty';
    empty.textContent = '아직 읽은 문서가 없습니다.';
    recentList.appendChild(empty);
    return;
  }
  
  recentItems.forEach((item) => {
    const el = document.createElement('button');
    el.className = 'recent-item';
    el.type = 'button';
    el.innerHTML = `
      <span class="tag-dot" style="background:hsl(var(--color-text-muted))"></span>
      <span>${escapeHtml(String(item.title || item.name || '').replace(/\.md$/i, ''))}</span>
    `;
    const itemPath = item.file || item.path;
    el.addEventListener('click', () => openDocument(item.root, itemPath));
    recentList.appendChild(el);
  });
}

function addRecent(item) {
  recent = recent.filter((r) => (r.file || r.path) !== (item.file || item.path));
  recent.unshift(item);
  recent = recent.slice(0, RECENT_LIMIT);
  saveJson(LS_RECENT, recent);
  renderRecent();
}

let filteredSortedItems = [];

function renderDocuments(reset = true) {
  if (reset) {
    docsGrid.innerHTML = '';
    displayedCount = 0;
    emptyState.hidden = true;
    errorState.hidden = true;

    // 빈 상태 텍스트 원복
    emptyState.querySelector('.empty-title').textContent = '표시할 학습 노트가 없습니다.';
    emptyState.querySelector('.empty-desc').textContent = '검색어나 필터를 바꾸어 보세요. 새로운 마크다운 노트도 이곳에서 만날 수 있습니다.';

    filteredSortedItems = items.filter((item) => {
      if (item.type !== 'file' || !item.extension || !item.extension.toLowerCase().includes('.md')) return false;
      if (currentCategory !== 'all' && !categoriesOf(item).includes(currentCategory)) return false;
      if (tagFilter) {
        const itemTags = Array.isArray(item.tags) ? item.tags : [];
        if (!itemTags.includes(tagFilter)) return false;
      }
      if (statusFilter !== 'all' && getStatus(item) !== statusFilter) return false;
      if (currentSearchQuery) {
        const haystack = [item.title, item.name, item.path, item.summary, CATEGORY_LABELS[categoryOf(item)], ...(Array.isArray(item.tags) ? item.tags : [])]
          .filter(Boolean).join('\n').toLocaleLowerCase('ko');
        const terms = currentSearchQuery.toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
        if (!terms.every(term => haystack.includes(term))) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'name') {
        return sortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      // "최신 순" 라벨에 맞춰 항상 최신 문서가 먼저 오도록 정렬
      return new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
    });
  }

  if (filteredSortedItems.length === 0) {
    emptyState.hidden = false;
    errorState.hidden = true;
    docCountNum.textContent = '0';
    removeLoadMoreButton();
    return;
  }

  errorState.hidden = true;

  removeLoadMoreButton();

  const start = displayedCount;
  const end = Math.min(displayedCount + PAGE_SIZE, filteredSortedItems.length);

  for (let i = start; i < end; i++) {
    const item = filteredSortedItems[i];
    const status = getStatus(item);
    const statusClass = `status-${status}`;
    const statusLabel = getStatusLabel(status);
    const tagsHtml = (Array.isArray(item.tags) ? item.tags : []).map(t => `<span class="doc-tag">#${escapeHtml(t)}</span>`).join(' ');
    const displayTitle = String(item.title || item.name || '').replace(/\.md$/i, '');
    const highlightedTitle = highlightSearchTerms(displayTitle, currentSearchQuery);
    const highlightedSummary = highlightSearchTerms(summaryFromContent(item.content || item.summary || ''), currentSearchQuery);
    const href = `?root=${encodeURIComponent(item.root)}&file=${encodeURIComponent(item.path)}`;

    const card = document.createElement('a');
    card.className = 'doc-card';
    card.href = href;
    card.setAttribute('aria-label', displayTitle);
    card.innerHTML = `
      <div class="doc-card-meta">
        ${tagsHtml ? `<div>${tagsHtml}</div>` : ''}
        <span class="doc-date">${formatDate(item.modifiedAt)}</span>
      </div>
      <h3 class="doc-title">${highlightedTitle}</h3>
      <p class="doc-summary">${highlightedSummary}</p>
      <div class="doc-footer">
        <span class="doc-category">${escapeHtml(CATEGORY_LABELS[categoryOf(item)])}</span>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>
    `;
    card.addEventListener('click', (e) => {
      e.preventDefault();
      openDocument(item.root, item.path);
    });
    docsGrid.appendChild(card);
  }

  displayedCount = end;
  docCountNum.textContent = filteredSortedItems.length;

  if (displayedCount < filteredSortedItems.length) {
    addLoadMoreButton();
  }
}

function addLoadMoreButton() {
  const existing = docsGrid.querySelector('.load-more-btn');
  if (existing) existing.remove();

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'load-more-btn';
  btn.textContent = `더 보기 (${filteredSortedItems.length - displayedCount}개 남음)`;
  btn.setAttribute('aria-label', `남은 ${filteredSortedItems.length - displayedCount}개 문서 불러오기`);
  btn.addEventListener('click', () => renderDocuments(false));
  docsGrid.appendChild(btn);
}

function removeLoadMoreButton() {
  const existing = docsGrid.querySelector('.load-more-btn');
  if (existing) existing.remove();
}

async function loadDocuments() {
  displayedCount = 0;
  docsGrid.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const skeleton = document.createElement('article');
    skeleton.className = 'doc-card skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.innerHTML = `
      <div class="doc-card-meta"><div class="skeleton skeleton-text" style="width: 40%"></div></div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-summary"></div>
      <div class="skeleton skeleton-summary" style="width: 60%"></div>
      <div class="doc-footer">
        <div class="skeleton" style="width: 80px; height: 18px"></div>
        <div class="skeleton" style="width: 70px; height: 22px"></div>
      </div>
    `;
    docsGrid.appendChild(skeleton);
  }
  emptyState.hidden = true;
  errorState.hidden = true;
  docCountNum.textContent = '…';

  try {
    const [dailyTopics, ...results] = await Promise.all([
      fetchJson('/daily-topics.json').catch(() => []),
      ...ROOTS.map((root) => fetchJson(`/api/documents.js?root=${encodeURIComponent(root)}`).catch(() => ({ items: [] })))
    ]);
    dailyDocKeys = new Set((Array.isArray(dailyTopics) ? dailyTopics : [])
      .filter((t) => t.supabase && t.supabase.root && t.supabase.path)
      .map((t) => `${t.supabase.root}|${t.supabase.path}`));
    items = results.flatMap((d) => d.items || []).filter((i) => !isInternalDailyPath(i.path));
    if (!items.length) throw new Error('no documents');
    const cat = CATEGORIES.find((c) => c.key === currentCategory) || CATEGORIES[0];
    docsTitle.textContent = cat.label;
    if (docsDescription) docsDescription.textContent = cat.desc;
    renderNavTree();
    renderTags();
    renderDocuments();
  } catch (e) {
    console.error('[workspace] 문서 로드 실패', e);
    docsGrid.innerHTML = '';
    showErrorState('문서를 불러오지 못했습니다.', '잠시 후 다시 시도해 주세요.');
  }
}

function showErrorState(title, desc) {
  emptyState.hidden = true;
  errorState.hidden = false;
  document.getElementById('errorTitle').textContent = title;
  document.getElementById('errorDesc').textContent = desc;
  errorRetryBtn.onclick = () => loadDocuments();
}

async function openDocument(root, file, pushHistory = true) {
  if (isInternalDailyPath(file)) {
    window.location.replace(/\.html$/i.test(file)
      ? `/api/daily-page?file=${encodeURIComponent(file)}`
      : '/hub.html');
    return;
  }
  currentFile = { root, file };
  const key = `${root}|${file}`;
  document.body.dataset.mode = 'reader';

  // 즉시 리더 뷰로 전환 + 스켈레톤 표시
  docsView.hidden = true;
  docsView.setAttribute('aria-hidden', 'true');
  readerView.hidden = false;
  readerView.setAttribute('aria-hidden', 'false');

  readerTitle.textContent = String(file).split('/').pop().replace(/\.md$/i, '');
  readerTitle.setAttribute('tabindex', '-1');
  readerTitle.focus();
  readerStatusBadge.textContent = getStatusLabel(getStatus(key));
  readerStatusBadge.className = `status-badge status-${getStatus(key)}`;
  readerDate.textContent = '';
  readerToggleComplete.setAttribute('aria-pressed', completed[key] ? 'true' : 'false');
  readerToggleComplete.classList.toggle('completed', completed[key]);

  // 리더 본문 스켈레톤
  readerContent.innerHTML = `
    <div class="reader-skeleton" aria-hidden="true">
      <div class="skeleton skeleton-title" style="width: 60%"></div>
      <div class="skeleton skeleton-text" style="width: 80%"></div>
      <div class="skeleton skeleton-text" style="width: 100%"></div>
      <div class="skeleton skeleton-text" style="width: 70%"></div>
      <div class="skeleton skeleton-text" style="width: 90%"></div>
      <div class="skeleton skeleton-text" style="width: 50%"></div>
    </div>
  `;

  resetToc();
  memoTextarea.value = memos[key] || '';
  memoStatus.textContent = '';

  if (pushHistory) history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);

  try {
    const data = await fetchJson(`/api/view.js?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);

    const status = getStatus(key);
    readerTitle.textContent = String(data.name || file).replace(/\.md$/i, '');
    readerStatusBadge.textContent = getStatusLabel(status);
    readerStatusBadge.className = `status-badge status-${status}`;
    readerDate.textContent = formatDate(data.modifiedAt);

    if (typeof marked !== 'undefined' && typeof DOMPurify !== 'undefined') {
      readerContent.innerHTML = DOMPurify.sanitize(marked.parse(data.content, { gfm: true }));
    } else if (typeof marked !== 'undefined') {
      const html = marked.parse(data.content, { gfm: true });
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = html;
      readerContent.textContent = tempDiv.textContent;
    } else {
      readerContent.textContent = data.content;
    }

    setupCodeCopy();
    setupHyperframes();
    generateToc();
    setTocCollapsed(window.matchMedia('(max-width: 768px)').matches);
    rewriteContentLinks(root, file);

    const checklistKey = getChecklistKey(root, file);
    const saved = getSavedChecklist(checklistKey);
    readerContent.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.disabled = false;
      const label = cb.closest('label') || cb.parentElement;
      const text = label?.textContent?.trim() || '';
      if (saved[text]) cb.checked = true;
      cb.addEventListener('change', () => {
        saved[text] = cb.checked;
        saveChecklist(checklistKey, saved);
      });
    });

    addRecent({ root, file, name: data.name, title: data.title || data.name });
  } catch (e) {
    console.error('[workspace] 문서 열기 실패', e);
    showToast('문서를 불러오지 못했습니다.', 'error');
    docsView.hidden = true;
    docsView.setAttribute('aria-hidden', 'true');
    readerView.hidden = false;
    readerView.setAttribute('aria-hidden', 'false');
    readerTitle.textContent = file;
    readerTitle.setAttribute('tabindex', '-1');
    readerTitle.focus();
    readerStatusBadge.textContent = '오류';
    readerStatusBadge.className = 'status-badge status-not-started';
    readerDate.textContent = '';
    readerToggleComplete.setAttribute('aria-pressed', 'false');
    readerToggleComplete.classList.remove('completed');
    readerContent.innerHTML = `
      <div class="reader-error" style="text-align:center;padding:48px 24px;color:var(--danger);">
        <p style="margin:0 0 12px;font-size:16px;font-weight:600;">문서를 불러오지 못했습니다.</p>
        <p style="margin:0 0 16px;color:var(--muted);">네트워크 오류 또는 파일이 존재하지 않습니다.</p>
        <button type="button" class="retry-btn" style="min-height:36px;padding:8px 16px;border:1px solid var(--danger);border-radius:4px;background:transparent;color:var(--danger);font:inherit;cursor:pointer;" onclick="openDocument('${root}', '${file}')">다시 시도</button>
      </div>
    `;
    generateToc();
    memoTextarea.value = '';
    memoStatus.textContent = '';
    if (pushHistory) history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);
  }
}

let tocObserver = null;

function resetToc() {
  if (tocObserver) {
    tocObserver.disconnect();
    tocObserver = null;
  }
  tocList.innerHTML = '';
}

function generateToc() {
  resetToc();
  const headings = readerContent.querySelectorAll('h1, h2, h3, h4, h5, h6');
  if (!headings.length) {
    const empty = document.createElement('li');
    empty.className = 'toc-empty';
    empty.textContent = '이 문서에는 목차가 없습니다.';
    tocList.appendChild(empty);
    return;
  }
  const tocItems = [];

  headings.forEach((h, idx) => {
    if (!h.id) h.id = `heading-${idx}`;
    const li = document.createElement('li');
    li.className = `toc-item level-${h.tagName.slice(1)}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-link';
    btn.textContent = h.textContent;
    btn.setAttribute('aria-label', `${h.textContent} 섹션으로 이동`);
    btn.addEventListener('click', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      h.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      tocItems.forEach(item => item.li.classList.toggle('active', item.heading === h));
    });

    li.appendChild(btn);
    tocList.appendChild(li);
    tocItems.push({ heading: h, button: btn, li });
  });

  // 키보드 내비게이션 (위/아래 화살표) — onkeydown 할당으로 중복 리스너 방지
  tocList.onkeydown = (e) => {
    const focusableButtons = tocList.querySelectorAll('.toc-link');
    const currentIndex = Array.from(focusableButtons).findIndex(btn => btn === document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    if (e.key === 'ArrowDown') {
      nextIndex = Math.min(currentIndex + 1, focusableButtons.length - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      nextIndex = Math.max(currentIndex - 1, 0);
      e.preventDefault();
    } else if (e.key === 'Home') {
      nextIndex = 0;
      e.preventDefault();
    } else if (e.key === 'End') {
      nextIndex = focusableButtons.length - 1;
      e.preventDefault();
    } else {
      return;
    }

    focusableButtons[nextIndex].focus();
  };

  // 현재 읽는 섹션 감지 → TOC active 갱신 (뷰포트 기준: 데스크톱 내부 스크롤·
  // 태블릿 reader-body 스크롤·모바일 페이지 스크롤 모두에서 동작)
  const visible = new Set();
  tocObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    if (!visible.size) return;
    const first = tocItems.find(item => visible.has(item.heading));
    if (!first) return;
    tocItems.forEach(item => item.li.classList.toggle('active', item === first));
  }, { root: null, rootMargin: '0px 0px -70% 0px', threshold: 0 });

  tocItems.forEach(item => tocObserver.observe(item.heading));
}

const VIEWER_ROOTS = new Set(['doc', 'study', 'open_router']);

// 문서 본문 안의 상대 링크를 실제 동작하는 URL로 변환한다.
// - 알려진 루트의 .md → 뷰어 딥링크 (?root=…&file=…)
// - practice/… → 정적 실습 페이지 경로
function rewriteContentLinks(root, file) {
  const baseSegments = [root, ...(file.includes('/') ? file.split('/').slice(0, -1) : [])];
  readerContent.querySelectorAll('a[href]').forEach((a) => {
    const raw = a.getAttribute('href');
    if (!raw || /^(https?:|mailto:|tel:|javascript:|data:|#|\/)/i.test(raw)) return;
    let pathPart = raw.split('#')[0];
    if (!pathPart) return;
    // 마크다운에 퍼센트 인코딩된 한글 파일명이 흔하므로 먼저 디코딩 (이중 인코딩 방지)
    try { pathPart = decodeURIComponent(pathPart); } catch (e) { /* 원문 유지 */ }
    const segments = [...baseSegments];
    pathPart.split('/').forEach((seg) => {
      if (seg === '..') segments.pop();
      else if (seg !== '.' && seg !== '') segments.push(seg);
    });
    const [head, ...rest] = segments;
    if (/\.md$/i.test(pathPart) && VIEWER_ROOTS.has(head)) {
      const targetFile = rest.join('/');
      a.href = `?root=${encodeURIComponent(head)}&file=${encodeURIComponent(targetFile)}`;
      a.title = `${head} · ${targetFile}`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
openDocument(head, targetFile);
      });
    } else if (head === 'practice') {
      a.href = '/' + segments.join('/');
    }
  });
}

function closeReader(pushHistory = true) {
  readerView.hidden = true;
  readerView.setAttribute('aria-hidden', 'true');
  docsView.hidden = false;
  docsView.setAttribute('aria-hidden', 'false');
  currentFile = null;
  document.body.dataset.mode = 'list';
  if (pushHistory) history.pushState({}, '', '?');
  docsTitle.setAttribute('tabindex', '-1');
  docsTitle.focus();
}

readerBack?.addEventListener('click', () => closeReader(true));

function syncViewFromState(state) {
  if (state && state.root && state.file) {
    openDocument(state.root, state.file, false);
  } else {
    closeReader(false);
  }
}

window.addEventListener('popstate', (e) => {
  syncViewFromState(e.state);
});

readerToggleComplete?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  completed[key] = !completed[key];
  saveJson(LS_COMPLETED, completed);
  const status = getStatus(key);
  readerStatusBadge.textContent = getStatusLabel(status);
  readerStatusBadge.className = `status-badge status-${status}`;
  readerToggleComplete.setAttribute('aria-pressed', completed[key] ? 'true' : 'false');
  readerToggleComplete.classList.toggle('completed', completed[key]);
  renderProgressBar();
  renderDocuments();
  renderNavTree();
});

memoSave?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memos[key] = memoTextarea.value;
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '저장되었습니다.';
  setTimeout(() => { memoStatus.textContent = ''; }, 2000);
});

memoClear?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memoTextarea.value = '';
  delete memos[key];
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '초기화되었습니다.';
  setTimeout(() => { memoStatus.textContent = ''; }, 2000);
});

memoTextarea?.addEventListener('input', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memos[key] = memoTextarea.value;
  saveJson(LS_MEMO, memos);
});

async function copyDocument() {
  if (!currentFile) return;
  try {
    const data = await fetchJson(`/api/view.js?root=${encodeURIComponent(currentFile.root)}&file=${encodeURIComponent(currentFile.file)}`);
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(data.content);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = data.content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    const feedback = document.createElement('div');
    feedback.className = 'copy-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    feedback.textContent = '문서 전체가 복사되었습니다.';
    document.body.appendChild(feedback);
    setTimeout(() => feedback.remove(), 2000);
  } catch (e) {
    console.error('[workspace] 문서 복사 실패', e);
  }
}

copyDocumentBtn?.addEventListener('click', copyDocument);

// 문서 안 HyperFrames 플레이어 임베드.
// 마크다운의 <div data-hyperframe="/study-frames/<이름>.html"></div> 자리표시자를
// 허용 패턴에 맞을 때만 iframe으로 교체한다. 임의 URL은 허용하지 않는다.
function setupHyperframes() {
  readerContent.querySelectorAll('[data-hyperframe]').forEach(el => {
    const src = el.getAttribute('data-hyperframe') || '';
    if (!/^\/study-frames\/[a-z0-9-]+\.html$/.test(src)) {
      el.remove();
      return;
    }
    const frame = document.createElement('iframe');
    frame.className = 'hyperframe-embed';
    frame.src = src;
    frame.title = 'HyperFrames 설명 플레이어';
    frame.loading = 'lazy';
    frame.setAttribute('allow', 'autoplay');
    el.replaceWith(frame);
  });
}

function setupCodeCopy() {
  readerContent.querySelectorAll('pre').forEach(pre => {
    if (pre.querySelector('.code-copy-btn')) return;
    const btn = document.createElement('button');
    btn.className = 'code-copy-btn';
    btn.textContent = '복사';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', '코드 복사');
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code');
      if (!code) return;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(code.textContent);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = code.textContent;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        btn.textContent = '복사됨';
        setTimeout(() => { btn.textContent = '복사'; }, 1500);
      } catch (e) {
        console.error('[workspace] 코드 복사 실패', e);
      }
    });
    pre.appendChild(btn);
  });
}

let shortcutModalLastFocus = null;

function toggleShortcutModal() {
  const isHidden = shortcutModal.getAttribute('aria-hidden') === 'true';
  shortcutModal.setAttribute('aria-hidden', !isHidden);

  if (isHidden) {
    shortcutModalLastFocus = document.activeElement;
    const firstFocusable = shortcutModal.querySelector('.modal-close, button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();
    trapFocus(shortcutModal);
  } else {
    releaseFocusTrap(shortcutModal);
    if (shortcutModalLastFocus) {
      shortcutModalLastFocus.focus();
      shortcutModalLastFocus = null;
    }
  }
}

function trapFocus(modal) {
  const focusableElements = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  
  modal._focusTrapHandler = (e) => {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };
  
  modal.addEventListener('keydown', modal._focusTrapHandler);
}

function releaseFocusTrap(modal) {
  if (modal._focusTrapHandler) {
    modal.removeEventListener('keydown', modal._focusTrapHandler);
    modal._focusTrapHandler = null;
  }
}

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
  if (e.key === '?') {
    e.preventDefault();
    toggleShortcutModal();
  } else if (e.key === 'Escape') {
    if (shortcutModal.getAttribute('aria-hidden') === 'false') {
      toggleShortcutModal();
    } else if (!readerView.hidden) {
      readerBack.click();
    }
  } else if (e.key === '/') {
    e.preventDefault();
    searchInput?.focus();
  } else if (e.key === 'Enter') {
    const focused = document.activeElement;
    if (focused.classList?.contains('doc-card')) {
      focused.click();
    }
  } else if (e.key === 'c' || e.key === 'C') {
    if (e.ctrlKey || e.metaKey) return;
    if (!readerView.hidden && currentFile) {
      readerToggleComplete.click();
    }
  }
});

shortcutModal?.querySelector('.modal-close')?.addEventListener('click', toggleShortcutModal);
shortcutModal?.addEventListener('click', (e) => {
  if (e.target === shortcutModal) toggleShortcutModal();
});

searchInput?.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    currentSearchQuery = searchInput.value.trim();
    searchClear.hidden = !currentSearchQuery;
    renderDocuments();
  }, 300);
});

searchClear?.addEventListener('click', () => {
  searchInput.value = '';
  currentSearchQuery = '';
  searchClear.hidden = true;
  currentSearchQuery = '';
  renderDocuments();
});

statusFilterEl?.addEventListener('change', (e) => {
  statusFilter = e.target.value;
  renderDocuments();
});

sortSelect?.addEventListener('change', (e) => {
  sortBy = e.target.value;
  renderDocuments();
});

document.querySelectorAll('.view-btn')?.forEach(btn => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.view;
    document.querySelectorAll('.view-btn').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
    docsGrid.dataset.view = viewMode;
  });
});

function initApp() {
  if (dark === null) {
    dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  setDarkMode(dark);

  const params = new URLSearchParams(window.location.search);
  const urlRoot = params.get('root');
  const urlCategory = params.get('category');
  if (urlCategory && CATEGORY_LABELS[urlCategory]) currentCategory = urlCategory;

  renderRecent();
  loadDocuments();

  const file = params.get('file');
  if (urlRoot && file) {
    history.replaceState({ root: urlRoot, file }, '', `?root=${encodeURIComponent(urlRoot)}&file=${encodeURIComponent(file)}`);
    setTimeout(() => openDocument(urlRoot, file), 200);
  } else if (!urlCategory) {
    history.replaceState({}, '', '?');
  }
  
  // 사이드바 섹션 토글 (모바일 아코디언)
  document.querySelectorAll('.sidebar-section-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', !expanded);
    });
  });

  // 모바일에서는 최근 문서 섹션을 접어 첫 화면을 짧게 유지
  if (window.matchMedia('(max-width: 680px)').matches) {
    const recentToggle = document.getElementById('recentTitle');
    if (recentToggle) recentToggle.setAttribute('aria-expanded', 'false');
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
  window.copyDocument = copyDocument;
}
