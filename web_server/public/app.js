/* ============================================================
   OpenRouter Learning Workspace — app.js
   능동적 학습 워크스페이스 (학습 완료 체크, ToC, 메모)
   ============================================================ */

const BASE = '';
const PAGE_SIZE = 20;
const RECENT_LIMIT = 10;

/* localStorage keys */
const LS_COMPLETED = 'workspace:completed';   // { [path]: true }
const LS_MEMO = 'workspace:memo';             // { [path]: memo text }
const LS_DARK = 'workspace:darkMode';
const LS_TAGS = 'workspace:tags';

let currentRoot = 'study';
let currentDir = '';
let items = [];
let sortBy = 'name';
let sortDir = 'asc';
let viewMode = 'grid';
let tagFilter = null;
let statusFilter = 'all';
let darkMode = false;
let currentFile = null; // 현재 읽고 있는 문서 경로

let completed = loadJson(LS_COMPLETED, {});
let memos = loadJson(LS_MEMO, {});
let dark = loadJson(LS_DARK, false);
let tags = loadJson(LS_TAGS, {});

console.log('[workspace] 초기화 완료', { currentRoot });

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

/* --------------------------------------------------------------
   DOM Refs
   -------------------------------------------------------------- */
const navTree = document.getElementById('navTree');
const tagList = document.getElementById('tagList');
const recentList = document.getElementById('recentList');
const docsGrid = document.getElementById('docsGrid');
const emptyState = document.getElementById('emptyState');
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
const aiResult = document.getElementById('aiResult');
const aiSummarize = document.getElementById('aiSummarize');
const aiQuiz = document.getElementById('aiQuiz');
const themeToggleBtn = document.getElementById('themeToggle');
const shortcutModal = document.getElementById('shortcutModal');

/* --------------------------------------------------------------
   Theme
   -------------------------------------------------------------- */
function setDarkMode(on) {
  darkMode = on;
  document.documentElement.dataset.tone = darkMode ? 'dark' : '';
  saveJson(LS_DARK, darkMode);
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
   Progress Calculation
   -------------------------------------------------------------- */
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
  overallProgressFill.style.width = percent + '%';
}

/* --------------------------------------------------------------
   Render: Sidebar Nav + Progress
   -------------------------------------------------------------- */
function renderNavTree() {
  navTree.innerHTML = '';
  const { total, done, percent } = calculateProgress(items);
  const item = document.createElement('button');
  item.className = `nav-item ${currentRoot === 'study' ? 'active' : ''}`;
  item.setAttribute('type', 'button');
  item.dataset.root = 'study';
  item.dataset.dir = '';
  item.innerHTML = `
    <span class="nav-icon">📁</span>
    <span class="nav-label">Study</span>
    <span class="nav-count">${done}/${total}</span>
    <span class="nav-progress">${percent}%</span>
  `;
  item.addEventListener('click', () => loadDocuments('study', ''));
  navTree.appendChild(item);
  renderProgressBar();
}

/* --------------------------------------------------------------
   Render: Tags
   -------------------------------------------------------------- */
async function renderTags() {
  try {
    const data = await fetchJson('/api/tags');
    // 태그를 localStorage에 저장 (영속성)
    const tagMap = {};
    data.tags.forEach(({ tag }) => { tagMap[tag] = true; });
    saveJson(LS_TAGS, tagMap);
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
    console.warn('[workspace] 태그 로드 실패', e);
  }
}

/* --------------------------------------------------------------
   Render: Recent
   -------------------------------------------------------------- */
let recent = loadJson('workspace:recent', []);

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

function addRecent(item) {
  recent = recent.filter((r) => r.path !== item.path);
  recent.unshift(item);
  recent = recent.slice(0, RECENT_LIMIT);
  saveJson('workspace:recent', recent);
  renderRecent();
}

/* --------------------------------------------------------------
   Render: Document Cards
   -------------------------------------------------------------- */
function renderDocuments() {
  docsGrid.innerHTML = '';
  emptyState.hidden = true;

  const filtered = items.filter((item) => {
    if (item.type !== 'file' || !item.extension || !item.extension.toLowerCase().includes('.md')) return false;
    if (tagFilter && tags[item.path] !== tagFilter) return false;
    if (statusFilter !== 'all' && getStatus(item.path) !== statusFilter) return false;
    return true;
  });

  if (filtered.length === 0) {
    emptyState.hidden = false;
    docCountNum.textContent = '0';
    return;
  }

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'name') {
      return sortDir === 'asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name);
    }
    return sortDir === 'asc'
      ? new Date(a.modifiedAt || 0) - new Date(b.modifiedAt || 0)
      : new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
  });

  const end = Math.min(PAGE_SIZE, sorted.length);

  for (let i = 0; i < end; i++) {
    const item = sorted[i];
    const status = getStatus(item.path);
    const tagHtml = tags[item.path]
      ? `<span class="doc-tag">#${escapeHtml(tags[item.path])}</span>`
      : '';
    const dateHtml = formatDate(item.modifiedAt);

    const card = document.createElement('article');
    card.className = 'doc-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', escapeHtml(item.name));
    card.innerHTML = `
      <div class="doc-card-meta">
        ${tagHtml}
        <span class="status-badge status-${status}">${getStatusLabel(status)}</span>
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

  docCountNum.textContent = filtered.length;
}

/* --------------------------------------------------------------
   Load Documents
   -------------------------------------------------------------- */
async function loadDocuments(root, dir, tag) {
  currentRoot = root;
  currentDir = dir || '';
  tagFilter = tag || null;

  docsTitle.textContent = root === 'study' ? 'Study' : root;
  docCountNum.textContent = '0';
  docsGrid.innerHTML = '';
  emptyState.hidden = true;

  // 스켈레톤 표시
  for (let i = 0; i < 4; i++) {
    const skel = document.createElement('div');
    skel.className = 'doc-card';
    skel.innerHTML = `
      <div class="doc-card-meta">
        <span class="skeleton skeleton-title" style="width:40%"></span>
        <span class="status-badge status-not-started" style="font-size:0.7rem">미학습</span>
        <time class="skeleton skeleton-text" style="width:30%"></time>
      </div>
      <h3 class="skeleton skeleton-title" style="width:70%"></h3>
      <p class="skeleton skeleton-summary" style="width:100%"></p>
      <div class="doc-footer">
        <span class="skeleton skeleton-text" style="width:20%"></span>
      </div>
    `;
    docsGrid.appendChild(skel);
  }

  try {
    const data = await fetchJson(
      `/api/documents?root=${encodeURIComponent(root)}&dir=${encodeURIComponent(currentDir)}`
    );
    items = data.items || [];

    renderNavTree();
    renderTags();
    renderRecent();
    renderDocuments();
    updateBreadcrumb();
  } catch (e) {
    console.error('[workspace] 문서 로드 실패', e);
    docsGrid.innerHTML = '';
    emptyState.querySelector('.empty-title').textContent = '문서를 불러오지 못했습니다.';
    emptyState.querySelector('.empty-desc').textContent = '잠시 후 다시 시도해 주세요.';
    emptyState.hidden = false;
  }
}

/* --------------------------------------------------------------
   Open Document (3-Panel Reader)
   -------------------------------------------------------------- */
async function openDocument(root, file) {
  currentFile = file;

  try {
    const data = await fetchJson(
      `/api/view?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`
    );

    readerTitle.textContent = data.name || file;
    readerDate.textContent = formatDate(data.modifiedAt);

    const status = getStatus(file);
    readerStatusBadge.className = `status-badge status-${status}`;
    readerStatusBadge.textContent = getStatusLabel(status);

    // 메모 로드
    const memo = memos[file] || '';
    memoTextarea.value = memo;
    memoStatus.textContent = memo ? '저장된 메모가 있습니다.' : '';

    // 본문 렌더링 (marked)
    readerContent.innerHTML = data.html || `<p>${escapeHtml(data.content || '')}</p>`;

    // 코드 블록에 복사 버튼 추가
    readerContent.querySelectorAll('pre').forEach((pre) => {
      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.type = 'button';
      btn.textContent = '복사';
      btn.addEventListener('click', async () => {
        const code = pre.querySelector('code');
        if (!code) return;
        try {
          await navigator.clipboard.writeText(code.textContent);
          btn.textContent = '복사됨';
          setTimeout(() => (btn.textContent = '복사'), 1500);
        } catch (e) {
          console.warn('[workspace] 코드 복사 실패', e);
        }
      });
      pre.appendChild(btn);
    });

    // ToC 생성
    generateToc();

    // 체크리스트 체크박스 상태 복원 및 저장
    setupChecklistCheckboxes();

    // 뷰 모드 전환
    docsView.style.display = 'none';
    readerView.style.display = 'flex';
    readerView.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = '';

    addRecent({ name: data.name || file, path: file, root });
  } catch (e) {
    console.error('[workspace] 문서 열기 실패', e);
  }
}

/* --------------------------------------------------------------
   Table of Contents Auto-Generation
   -------------------------------------------------------------- */
function generateToc() {
  tocList.innerHTML = '';
  const headings = readerContent.querySelectorAll('h1, h2, h3, h4, h5, h6');

  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName.charAt(1), 10);
    const text = heading.textContent.trim();
    const id = `toc-${index}`;
    heading.id = id;

    const li = document.createElement('li');
    li.className = `toc-item level-${level}`;
    li.textContent = text;
    li.addEventListener('click', () => {
      heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    tocList.appendChild(li);
  });

  readerToc.classList.toggle('hidden', headings.length === 0);

  // 스크롤 시 ToC 하이라이트
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tocList.querySelectorAll('.toc-item').forEach((item) => {
            item.classList.toggle('active', item.textContent === entry.target.textContent.trim());
          });
        }
      });
    },
    { threshold: 0.3, rootMargin: '-100px 0% -70% 0%' }
  );

  headings.forEach((h) => observer.observe(h));
}

/* --------------------------------------------------------------
   체크리스트 체크박스 상태 저장/복원 (localStorage)
   -------------------------------------------------------------- */
function setupChecklistCheckboxes() {
  if (!currentFile) return;
  const checkboxes = readerContent.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(cb => {
    cb.disabled = false; // marked.js가 disabled로 렌더링하므로 활성화
    const key = `checklist:${currentFile}:${cb.id || cb.textContent.trim()}`;
    const isChecked = completed[key] === true;
    cb.checked = isChecked;
    cb.onchange = (e) => {
      completed[key] = e.target.checked;
      saveJson(LS_COMPLETED, completed);
    };
  });
}

/* --------------------------------------------------------------
   학습 완료 토글
   -------------------------------------------------------------- */
readerToggleComplete.addEventListener('click', () => {
  if (!currentFile) return;
  const newStatus = !completed[currentFile];
  completed[currentFile] = newStatus;
  saveJson(LS_COMPLETED, completed);

  const status = getStatus(currentFile);
  readerStatusBadge.className = `status-badge status-${status}`;
  readerStatusBadge.textContent = getStatusLabel(status);
  readerToggleComplete.classList.toggle('completed', status === 'completed');
  readerToggleComplete.querySelector('.toggle-icon').textContent =
    status === 'completed' ? '✔' : '⭕';
  readerToggleComplete.querySelector('.toggle-text').textContent =
    status === 'completed' ? '학습 완료' : '학습 완료';

  renderDocuments();
  renderNavTree();
});

/* --------------------------------------------------------------
   Memo Save / Clear
   -------------------------------------------------------------- */
memoSave.addEventListener('click', () => {
  if (!currentFile) return;
  memos[currentFile] = memoTextarea.value;
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '메모가 저장되었습니다.';
  memoStatus.style.color = 'hsl(var(--color-success))';
  setTimeout(() => {
    memoStatus.textContent = '';
  }, 2000);
  renderDocuments();
  renderNavTree();
});

memoClear.addEventListener('click', () => {
  if (!currentFile) return;
  memoTextarea.value = '';
  delete memos[currentFile];
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '메모가 초기화되었습니다.';
  memoStatus.style.color = 'hsl(var(--color-text-muted))';
  setTimeout(() => {
    memoStatus.textContent = '';
  }, 2000);
  renderDocuments();
  renderNavTree();
});

memoTextarea.addEventListener('input', () => {
  if (!currentFile) return;
  const hasMemo = memoTextarea.value.trim().length > 0;
  memoStatus.textContent = hasMemo ? '미저장 변경 사항이 있습니다.' : '';
  memoStatus.style.color = 'hsl(var(--color-warning))';
});

/* --------------------------------------------------------------
   AI Features (Stub - OpenRouter API 연동 준비)
   -------------------------------------------------------------- */
aiSummarize.addEventListener('click', () => {
  aiResult.textContent = 'AI 요약 기능은 OpenRouter API 키 설정 후 사용할 수 있습니다.';
  aiResult.style.background = 'hsl(var(--color-surface-elev))';
});

aiQuiz.addEventListener('click', () => {
  aiResult.textContent = '퀴즈 생성 기능은 OpenRouter API 키 설정 후 사용할 수 있습니다.';
  aiResult.style.background = 'hsl(var(--color-surface-elev))';
});

/* --------------------------------------------------------------
   Back to List
   -------------------------------------------------------------- */
readerBack.addEventListener('click', () => {
  readerView.style.display = 'none';
  docsView.style.display = 'flex';
  readerView.setAttribute('aria-hidden', 'true');
  currentFile = null;
  readerContent.innerHTML = '';
  tocList.innerHTML = '';
  memoTextarea.value = '';
  memoStatus.textContent = '';
  renderDocuments();
});

/* --------------------------------------------------------------
   Breadcrumb
   -------------------------------------------------------------- */
function updateBreadcrumb() {
  // Breadcrumb is static in HTML for now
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

statusFilterEl.addEventListener('change', (e) => {
  statusFilter = e.target.value;
  renderDocuments();
});

/* --------------------------------------------------------------
   Shortcut Modal
   -------------------------------------------------------------- */
function toggleShortcutModal() {
  const hidden = shortcutModal.getAttribute('aria-hidden') === 'true';
  shortcutModal.setAttribute('aria-hidden', hidden ? 'false' : 'true');
  if (hidden) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!readerView.hidden) {
      readerBack.click();
    } else if (shortcutModal.getAttribute('aria-hidden') === 'false') {
      shortcutModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }
  if (e.key === '?' && !e.target.closest('input, textarea')) {
    e.preventDefault();
    toggleShortcutModal();
  }
  if (e.key === 'c' || e.key === 'C') {
    if (!readerView.hidden && currentFile) {
      readerToggleComplete.click();
    }
  }
});

shortcutModal.querySelector('.modal-close').addEventListener('click', () => {
  shortcutModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
});

shortcutModal.addEventListener('click', (e) => {
  if (e.target === shortcutModal) {
    shortcutModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
});

/* --------------------------------------------------------------
   Init
   -------------------------------------------------------------- */
function initApp() {
  try {
    setDarkMode(dark);
  } catch (e) {
    console.warn('[workspace] setDarkMode 실패, 기본 모드로 진행', e.message);
  }
  loadDocuments('study', '');
}

if (typeof window !== 'undefined' && window.addEventListener) {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
} else {
  initApp();
}
