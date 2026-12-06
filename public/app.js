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

const ROOTS = [
  { key: 'doc', label: '문서 가이드' },
  { key: 'study', label: '학습 문서' },
  { key: 'open_router', label: 'OpenRouter' }
];
const ROOT_LABELS = Object.fromEntries(ROOTS.map(r => [r.key, r.label]));

let currentRoot = 'doc';
let currentDir = '';
let items = [];
let sortBy = 'name';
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

console.log('[workspace] 초기화 완료', { currentRoot });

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

function getStatus(path) {
  if (completed[path]) return 'completed';
  if (memos[path]) return 'in-progress';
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

function calculateProgress(items) {
  const total = items.length;
  let done = 0;
  items.forEach((item) => {
    if (completed[item.path]) done++;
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
  ROOTS.forEach((root) => {
    const isActive = currentRoot === root.key;
    const rootItems = items.filter((i) => i.root === root.key);
    const { total, done, percent } = calculateProgress(rootItems);
    const item = document.createElement('button');
    item.className = `nav-item ${isActive ? 'active' : ''}`;
    item.setAttribute('type', 'button');
    item.dataset.root = root.key;
    item.dataset.dir = '';
    if (isActive) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
    item.innerHTML = `
      <span class="nav-icon" aria-hidden="true"></span>
      <span class="nav-label">${escapeHtml(root.label)}</span>
      <span class="nav-count">${done}/${total}</span>
      <span class="nav-progress">${percent}%</span>
    `;
    item.addEventListener('click', () => loadDocuments(root.key, ''));
    navTree.appendChild(item);
  });
  renderProgressBar();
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
      tagFilter = tagFilter === tag ? null : tag;
      loadDocuments(currentRoot, currentDir, tagFilter);
    });
    tagList.appendChild(el);
  });
}

function renderRecent() {
  recentList.innerHTML = '';
  const recentItems = recent.slice(0, 5);
  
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
      <span>${escapeHtml(item.name)}</span>
    `;
    el.addEventListener('click', () => {
      loadDocuments(item.root, item.path.replace(/\/[^/]*$/, ''));
      openDocument(item.root, item.path);
    });
    recentList.appendChild(el);
  });
}

function addRecent(item) {
  recent = recent.filter((r) => r.path !== item.path);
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
      if (tagFilter) {
        const itemTags = Array.isArray(item.tags) ? item.tags : [];
        if (!itemTags.includes(tagFilter)) return false;
      }
      if (statusFilter !== 'all' && getStatus(item.path) !== statusFilter) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'name') {
        return sortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      return sortDir === 'asc'
        ? new Date(a.modifiedAt || 0) - new Date(b.modifiedAt || 0)
        : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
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
    const status = getStatus(item.path);
    const statusClass = `status-${status}`;
    const statusLabel = getStatusLabel(status);
    const tagsHtml = (Array.isArray(item.tags) ? item.tags : []).map(t => `<span class="doc-tag">#${escapeHtml(t)}</span>`).join(' ');
    const highlightedTitle = highlightSearchTerms(item.name, currentSearchQuery);
    const highlightedSummary = highlightSearchTerms(summaryFromContent(item.content || item.summary || ''), currentSearchQuery);

    const card = document.createElement('article');
    card.className = 'doc-card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', escapeHtml(item.name));
    card.innerHTML = `
      <div class="doc-card-meta">
        ${tagsHtml ? `<div>${tagsHtml}</div>` : ''}
        <span class="doc-date">${formatDate(item.modifiedAt)}</span>
      </div>
      <h3 class="doc-title">${highlightedTitle}</h3>
      <p class="doc-summary">${highlightedSummary}</p>
      <div class="doc-footer">
        <span class="doc-root">${item.root}</span>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>
    `;
    card.addEventListener('click', () => openDocument(item.root, item.path));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openDocument(item.root, item.path);
      }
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

async function loadDocuments(root, dir, tag) {
  currentRoot = root;
  currentDir = dir;
  tagFilter = tag || null;
  displayedCount = 0;
  
  // 로딩 스켈레톤 표시
  docsGrid.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const skeleton = document.createElement('article');
    skeleton.className = 'doc-card skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.innerHTML = `
      <div class="doc-card-meta">
        <div class="skeleton skeleton-text" style="width: 40%"></div>
      </div>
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
    const data = await fetchJson(`/api/documents?root=${encodeURIComponent(root)}&dir=${encodeURIComponent(dir)}`);
    items = data.items || [];
    renderDocuments();
    renderTags();
    renderProgressBar();
    docsTitle.textContent = ROOT_LABELS[root] || root;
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
  errorRetryBtn.onclick = () => loadDocuments(currentRoot, currentDir, tagFilter);
}

async function openDocument(root, file) {
  currentFile = { root, file };
  const key = `${root}|${file}`;

  // 즉시 리더 뷰로 전환 + 스켈레톤 표시
  docsView.hidden = true;
  docsView.setAttribute('aria-hidden', 'true');
  readerView.hidden = false;
  readerView.setAttribute('aria-hidden', 'false');

  readerTitle.textContent = file;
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

  generateToc();
  memoTextarea.value = memos[key] || '';
  memoStatus.textContent = '';

  history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);

  try {
    const data = await fetchJson(
      `/api/view?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`
    );

    const status = getStatus(key);
    readerTitle.textContent = data.name;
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

    const checklistKey = getChecklistKey(root, file);
    const saved = getSavedChecklist(checklistKey);
    readerContent.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      const label = cb.closest('label') || cb.parentElement;
      const text = label?.textContent?.trim() || '';
      if (saved[text]) cb.checked = true;
      cb.addEventListener('change', () => {
        saved[text] = cb.checked;
        saveChecklist(checklistKey, saved);
      });
    });

    addRecent({ root, file, name: data.name });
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
    history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);
  }
}

function generateToc() {
  tocList.innerHTML = '';
  const headings = readerContent.querySelectorAll('h1, h2, h3, h4, h5, h6');
  const tocItems = [];
  
  headings.forEach((h, idx) => {
    if (!h.id) h.id = `heading-${idx}`;
    const li = document.createElement('li');
    li.className = `toc-item level-${h.tagName.slice(1)}`;
    
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-link';
    btn.textContent = h.textContent;
    btn.setAttribute('aria-label', h.textContent);
    btn.addEventListener('click', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      h.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        btn.click();
      }
    });
    
    li.appendChild(btn);
    tocList.appendChild(li);
    tocItems.push({ heading: h, button: btn, li });
  });
  
  // 키보드 내비게이션 (위/아래 화살표)
  tocList.addEventListener('keydown', (e) => {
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
  });
  
  // IntersectionObserver로 현재 읽는 섹션 감지 → TOC active 갱신
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        const tocItem = tocItems.find(item => item.heading.id === id);
        if (tocItem) {
          tocItems.forEach(item => item.li.classList.remove('active'));
          tocItem.li.classList.add('active');
        }
      }
    });
  }, { root: readerContent, rootMargin: '0px 0px -80% 0px', threshold: 0.1 });
  
  tocItems.forEach(item => observer.observe(item.heading));
}

readerBack?.addEventListener('click', () => {
  readerView.hidden = true;
  readerView.setAttribute('aria-hidden', 'true');
  docsView.hidden = false;
  docsView.setAttribute('aria-hidden', 'false');
  currentFile = null;
  history.pushState({}, '', '?');
});

function syncViewFromState(state) {
  if (state && state.root && state.file) {
    openDocument(state.root, state.file);
  } else {
    readerView.hidden = true;
    readerView.setAttribute('aria-hidden', 'true');
    docsView.hidden = false;
    docsView.setAttribute('aria-hidden', 'false');
    currentFile = null;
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
    const data = await fetchJson(
      `/api/view?root=${encodeURIComponent(currentFile.root)}&file=${encodeURIComponent(currentFile.file)}`
    );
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

function copyDocument() {
  if (!currentFile) return;
  fetchJson(
    `/api/view?root=${encodeURIComponent(currentFile.root)}&file=${encodeURIComponent(currentFile.file)}`
  ).then(data => {
    if (navigator.clipboard) {
      return navigator.clipboard.writeText(data.content);
    }
    const textarea = document.createElement('textarea');
    textarea.value = data.content;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }).then(() => {
    const feedback = document.createElement('div');
    feedback.className = 'copy-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    feedback.textContent = '문서 전체가 복사되었습니다.';
    document.body.appendChild(feedback);
    setTimeout(() => feedback.remove(), 2000);
  }).catch(e => console.error('[workspace] 문서 복사 실패', e));
}

let shortcutModalLastFocus = null;

function toggleShortcutModal() {
  const isHidden = shortcutModal.getAttribute('aria-hidden') === 'true';
  shortcutModal.setAttribute('aria-hidden', !isHidden);
  
  if (!isHidden) {
    shortcutModalLastFocus = document.activeElement;
    const firstFocusable = shortcutModal.querySelector('.modal-close, button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();
    trapFocus(shortcutModal);
  } else if (shortcutModalLastFocus) {
    shortcutModalLastFocus.focus();
    shortcutModalLastFocus = null;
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
    const query = searchInput.value.trim();
    currentSearchQuery = query;
    searchClear.hidden = !query;
    if (!query) {
      loadDocuments(currentRoot, currentDir, tagFilter);
      return;
    }
    fetchJson(`/api/search?q=${encodeURIComponent(query)}&root=${encodeURIComponent(currentRoot)}`)
      .then(data => {
        items = data.results || [];
        renderDocuments();
      })
      .catch(e => {
        console.error('[workspace] 검색 실패', e);
        showToast('검색에 실패했습니다. 다시 시도해 주세요.', 'error');
        items = [];
        renderDocuments();
      });
  }, 300);
});

searchClear?.addEventListener('click', () => {
  searchInput.value = '';
  currentSearchQuery = '';
  searchClear.hidden = true;
  loadDocuments(currentRoot, currentDir, tagFilter);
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
  if (urlRoot && ROOT_LABELS[urlRoot]) {
    currentRoot = urlRoot;
    currentDir = '';
  }

  renderNavTree();
  renderTags();
  renderRecent();
  loadDocuments(currentRoot, currentDir);

  const file = params.get('file');
  if (urlRoot && file) {
    history.replaceState({ root: urlRoot, file }, '', `?root=${encodeURIComponent(urlRoot)}&file=${encodeURIComponent(file)}`);
    setTimeout(() => openDocument(urlRoot, file), 200);
  } else {
    history.replaceState({}, '', '?');
  }
  
  // 사이드바 섹션 토글 (모바일 아코디언)
  document.querySelectorAll('.sidebar-section-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', !expanded);
    });
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
  window.copyDocument = copyDocument;
}
