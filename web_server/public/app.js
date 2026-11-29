/* ============================================================
   OpenRouter Learning Archive — app.js
   학습 아카이브 뷰어 (읽기 전용 중심)
   ============================================================ */

const BASE = '';
const PAGE_SIZE = 20;
const RECENT_LIMIT = 10;
const SEARCH_DEBOUNCE = 300;

let currentRoot = 'study';
let currentDir = '';
let items = [];
let sortBy = 'name';
let sortDir = 'asc';
let viewMode = 'grid';
let tagFilter = null;
let darkMode = false;
let searchTimer = null;

let favorites = loadJson('archive:favorites', []);
let tags = loadJson('archive:tags', {});
let recent = loadJson('archive:recent', []);

console.log('[archive] 초기화 완료', { currentRoot });

/* --------------------------------------------------------------
   Utils
   -------------------------------------------------------------- */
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

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function summaryFromContent(content, maxChars = 200) {
  if (!content) return '';
  const text = content.replace(/#{1,6}\s+/g, '').replace(/\[\]\(.*?\)/g, '').replace(/[`*_~]/g, '').trim();
  return text.length > maxChars ? text.slice(0, maxChars).trim() + '…' : text;
}

/* --------------------------------------------------------------
   DOM Refs
   -------------------------------------------------------------- */
const navTree = document.getElementById('navTree');
const tagList = document.getElementById('tagList');
const recentList = document.getElementById('recentList');
const docsGrid = document.getElementById('docsGrid');
const emptyState = document.getElementById('emptyState');
const pageTitle = document.getElementById('pageTitle');
const docCountNum = document.getElementById('docCountNum');
const docCountBadge = document.getElementById('docCountBadge');
const breadcrumbList = document.getElementById('breadcrumbList');
const viewerOverlay = document.getElementById('viewerOverlay');
const viewerTitle = document.getElementById('viewerTitle');
const viewerContent = document.getElementById('viewerContent');
const viewerTag = document.getElementById('viewerTag');
const viewerDate = document.getElementById('viewerDate');
const closeViewerBtn = document.getElementById('closeViewerBtn');
const copyBtn = document.getElementById('copyBtn');
const themeToggleBtn = document.getElementById('themeToggle');
const sortSelect = document.getElementById('sortSelect');

/* --------------------------------------------------------------
   Theme
   -------------------------------------------------------------- */
function setDarkMode(on) {
  darkMode = on;
  document.documentElement.dataset.tone = darkMode ? 'dark' : '';
  saveJson('archive:darkMode', darkMode);
  themeToggleBtn.querySelector('.theme-icon').textContent = darkMode ? '☀️' : '🌙';
  themeToggleBtn.title = darkMode ? '라이트 모드' : '다크 모드';
}

themeToggleBtn.addEventListener('click', () => setDarkMode(!darkMode));

/* --------------------------------------------------------------
   API Helpers
   -------------------------------------------------------------- */
async function fetchJson(url) {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* --------------------------------------------------------------
   Render: Sidebar Nav
   -------------------------------------------------------------- */
function renderNavTree() {
  navTree.innerHTML = '';
  const item = document.createElement('button');
  item.className = `nav-item ${currentRoot === 'study' ? 'active' : ''}`;
  item.setAttribute('type', 'button');
  item.dataset.root = 'study';
  item.dataset.dir = '';
  item.innerHTML = `
    <span class="nav-icon">📁</span>
    <span class="nav-label">Study</span>
  `;
  item.addEventListener('click', () => loadDocuments('study', ''));
  navTree.appendChild(item);
}

/* --------------------------------------------------------------
   Render: Tags
   -------------------------------------------------------------- */
async function renderTags() {
  try {
    const data = await fetchJson('/api/tags');
    tagList.innerHTML = '';
    data.tags.slice(0, 8).forEach(({ tag, count }) => {
      const el = document.createElement('button');
      el.className = `tag-item ${tagFilter === tag ? 'active' : ''}`;
      el.type = 'button';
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
  } catch (e) {
    console.warn('[archive] 태그 로드 실패', e);
  }
}

/* --------------------------------------------------------------
   Render: Recent
   -------------------------------------------------------------- */
function renderRecent() {
  recentList.innerHTML = '';
  recent.slice(0, 5).forEach((item) => {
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

/* --------------------------------------------------------------
   Render: Document Cards
   -------------------------------------------------------------- */
function renderDocuments() {
  docsGrid.innerHTML = '';
  emptyState.hidden = true;

  if (items.length === 0) {
    emptyState.hidden = false;
    return;
  }

  const sorted = [...items].sort((a, b) => {
    if (sortBy === 'name') {
      return sortDir === 'asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name);
    }
    return sortDir === 'asc'
      ? new Date(a.modifiedAt || 0) - new Date(b.modifiedAt || 0)
      : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
  });

  const start = 0;
  const end = Math.min(start + PAGE_SIZE, sorted.length);

  for (let i = start; i < end; i++) {
    const item = sorted[i];
    const card = document.createElement('article');
    card.className = 'doc-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', escapeHtml(item.name));

    const tagHtml = tags[item.path]
      ? `<span class="doc-tag">#${escapeHtml(tags[item.path])}</span>`
      : '';
    const dateHtml = formatDate(item.modifiedAt);

    card.innerHTML = `
      <div class="doc-card-meta">
        ${tagHtml}
        <time class="doc-date">${dateHtml}</time>
      </div>
      <h3 class="doc-title">${escapeHtml(item.name)}</h3>
      <p class="doc-summary">${escapeHtml(summaryFromContent(item.content || '', 180))}</p>
      <div class="doc-footer">
        <span class="doc-root">${escapeHtml(item.root)}</span>
      </div>
    `;

    card.addEventListener('click', () => openDocument(item.root, item.path));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDocument(item.root, item.path);
      }
    });
    docsGrid.appendChild(card);
  }

  docCountNum.textContent = items.length;
}

/* --------------------------------------------------------------
   Load Documents
   -------------------------------------------------------------- */
async function loadDocuments(root, dir, tag) {
  currentRoot = root;
  currentDir = dir || '';
  tagFilter = tag || null;

  // UI 상태 업데이트
  pageTitle.textContent = root === 'study' ? 'Study' : root;
  docCountNum.textContent = '0';
  docsGrid.innerHTML = '';

  // 스켈레톤 표시
  for (let i = 0; i < 6; i++) {
    const skel = document.createElement('div');
    skel.className = 'doc-card';
    skel.innerHTML = `
      <div class="doc-card-meta">
        <span class="skeleton skeleton-title" style="width:40%"></span>
        <time class="skeleton skeleton-text" style="width:30%"></time>
      </div>
      <h3 class="skeleton skeleton-title" style="width:70%"></h3>
      <p class="skeleton skeleton-summary" style="width:100%"></p>
      <p class="skeleton skeleton-summary wide" style="width:60%"></p>
      <div class="doc-footer">
        <span class="skeleton skeleton-text" style="width:20%"></span>
      </div>
    `;
    docsGrid.appendChild(skel);
  }

  try {
    const data = await fetchJson(`/api/documents?root=${encodeURIComponent(root)}&dir=${encodeURIComponent(currentDir)}`);
    items = data.items || [];

    // 태그 필터 적용
    if (tagFilter) {
      items = items.filter((item) => tags[item.path] === tagFilter);
    }

    renderNavTree();
    renderTags();
    renderRecent();
    renderDocuments();
    updateBreadcrumb();
  } catch (e) {
    console.error('[archive] 문서 로드 실패', e);
    docsGrid.innerHTML = '';
    emptyState.querySelector('.empty-title').textContent = '문서를 불러오지 못했습니다.';
    emptyState.querySelector('.empty-desc').textContent = '잠시 후 다시 시도해 주세요.';
    emptyState.hidden = false;
  }
}

/* --------------------------------------------------------------
   Open Document (Viewer)
   -------------------------------------------------------------- */
async function openDocument(root, file) {
  try {
    const data = await fetchJson(`/api/view?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);
    viewerTitle.textContent = data.name || file;
    viewerTag.textContent = data.root || root;
    viewerDate.textContent = formatDate(data.modifiedAt);
    viewerContent.innerHTML = data.html || `<p>${escapeHtml(data.content || '')}</p>`;

    // 최근 학습 추가
    addRecent({ name: data.name || file, path: file, root });
    renderRecent();

    viewerOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  } catch (e) {
    console.error('[archive] 문서 열기 실패', e);
  }
}

function addRecent(item) {
  recent = recent.filter((r) => r.path !== item.path);
  recent.unshift(item);
  recent = recent.slice(0, RECENT_LIMIT);
  saveJson('archive:recent', recent);
}

function closeViewer() {
  viewerOverlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  viewerContent.innerHTML = '';
}

closeViewerBtn.addEventListener('click', closeViewer);
copyBtn.addEventListener('click', async () => {
  const text = viewerContent.textContent || '';
  try {
    await navigator.clipboard.writeText(text);
    const orig = copyBtn.querySelector('.action-label').textContent;
    copyBtn.querySelector('.action-label').textContent = '복사됨';
    setTimeout(() => { copyBtn.querySelector('.action-label').textContent = orig; }, 1500);
  } catch (e) {
    console.warn('[archive] 복사 실패', e);
  }
});

// 뷰어 외부 클릭 시 닫기
viewerOverlay.addEventListener('click', (e) => {
  if (e.target === viewerOverlay) closeViewer();
});
// Esc 키로 닫기
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && viewerOverlay.getAttribute('aria-hidden') === 'false') {
    closeViewer();
  }
  if (e.key === '?' && !e.target.closest('input, textarea')) {
    e.preventDefault();
    toggleShortcutModal();
  }
});

/* --------------------------------------------------------------
   Breadcrumb
   -------------------------------------------------------------- */
function updateBreadcrumb() {
  breadcrumbList.innerHTML = `
    <li class="breadcrumb-item"><span class="breadcrumb-label">Home</span></li>
    <li class="breadcrumb-separator">›</li>
    <li class="breadcrumb-item current"><span class="breadcrumb-label">${escapeHtml(pageTitle.textContent)}</span></li>
  `;
}

/* --------------------------------------------------------------
   Sort / View Mode
   -------------------------------------------------------------- */
sortSelect.addEventListener('change', (e) => {
  sortBy = e.target.value;
  renderDocuments();
});

document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    viewMode = btn.dataset.view;
    docsGrid.style.display = viewMode === 'list' ? 'block' : 'grid';
    docsGrid.style.gridTemplateColumns = viewMode === 'list' ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))';
    docsGrid.style.gap = viewMode === 'list' ? '12px' : '16px';
    renderDocuments();
  });
});

// 리스트 모드일 때 카드 스타일 조정
document.addEventListener('DOMContentLoaded', () => {
  // 초기 로드
  setDarkMode(false);
  loadDocuments('study', '');
});

/* --------------------------------------------------------------
   Shortcut Modal (trigger 시에만 렌더링)
   -------------------------------------------------------------- */
function toggleShortcutModal() {
  const modal = document.getElementById('shortcutModal');
  const hidden = modal.getAttribute('aria-hidden') === 'true';
  modal.setAttribute('aria-hidden', hidden ? 'false' : 'true');
  if (hidden) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

document.getElementById('shortcutModal').querySelector('.modal-close').addEventListener('click', () => {
  document.getElementById('shortcutModal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
});

document.getElementById('shortcutModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('shortcutModal')) {
    document.getElementById('shortcutModal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
});
