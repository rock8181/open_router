(() => {
  const chips = new Map();
  for (const chip of document.querySelectorAll('.status-chip[data-status]')) {
    chips.set(chip.dataset.status, chip);
  }
  const badges = new Map();
  for (const badge of document.querySelectorAll('.tool-badge[data-badge]')) {
    badges.set(badge.dataset.badge, badge);
  }

  function setChip(name, text, state) {
    const chip = chips.get(name);
    if (!chip) return;
    const label = chip.querySelector('.status-text');
    if (label) label.textContent = text;
    chip.dataset.state = state;
  }

  function setBadge(name, text, state) {
    const badge = badges.get(name);
    if (!badge) return;
    badge.textContent = text;
    badge.dataset.state = state;
  }

  function disableTool(name) {
    for (const link of document.querySelectorAll(`a[data-hub-tool="${name}"]`)) {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.classList.add('is-disabled');
    }
  }

  async function getJson(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  async function probe(url) {
    try {
      const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function checkServer() {
    try {
      await getJson('api/health');
      setChip('server', '서버 정상', 'ok');
    } catch {
      setChip('server', '서버 오프라인', 'off');
    }
  }

  async function checkDocs() {
    // 로컬 Express는 /api/docs, Vercel 서버리스는 /api/documents를 제공한다.
    for (const url of ['api/documents?root=study', 'api/docs']) {
      try {
        const body = await getJson(url);
        const count = Number(body.total ?? body.count ?? (Array.isArray(body.items) ? body.items.length : NaN));
        if (!Number.isFinite(count)) continue;
        setChip('docs', `문서 ${count}편`, 'ok');
        setBadge('docs', `문서 ${count}편`, 'ok');
        return;
      } catch {
        // 다음 후보 시도
      }
    }
    setChip('docs', '문서 API 응답 없음', 'off');
    setBadge('docs', '로컬 서버에서 사용', 'off');
  }

  async function checkTrends() {
    try {
      const body = await getJson('trends/api/status');
      const total = body.store ? Number(body.store.total) || 0 : 0;
      setChip('trends', `트렌드 ${total}건`, 'ok');
      setBadge('trends', `수집 ${total}건`, 'ok');
    } catch {
      setChip('trends', '트렌드 서버 미연결', 'off');
      setBadge('trends', '로컬 서버에서 사용', 'off');
      disableTool('trends');
    }
  }

  async function checkBonuschip() {
    // 로컬은 /bonuschip/(doc 클론), Vercel은 /bonus/(배포된 계산기 앱)를 쓴다.
    for (const candidate of ['bonuschip/index.html', 'bonus/index.html']) {
      if (!(await probe(candidate))) continue;
      const target = candidate.replace('index.html', '');
      for (const link of document.querySelectorAll('a[data-hub-tool="bonuschip"]')) {
        link.setAttribute('href', target);
      }
      setChip('bonuschip', '계산기 준비됨', 'ok');
      setBadge('bonuschip', '사용 가능', 'ok');
      return;
    }
    setChip('bonuschip', '계산기 미연결', 'off');
    setBadge('bonuschip', '로컬 서버에서 사용', 'off');
    disableTool('bonuschip');
  }

  Promise.all([checkServer(), checkDocs(), checkTrends(), checkBonuschip()]);

  /* 오늘의 트렌드 공부: Supabase 매니페스트 우선, daily-topics.js는 폴백 */
  async function renderDaily() {
    const todayBox = document.getElementById('dailyToday');
    const archive = document.getElementById('dailyArchive');
    const empty = document.getElementById('dailyArchiveEmpty');
    if (!todayBox || !archive) return;
    let topics = Array.isArray(window.DAILY_TOPICS) ? window.DAILY_TOPICS.slice() : [];
    /* 매일 갱신은 Supabase 매니페스트(_daily/manifest/index.md, JSON)가 가리킨다.
       GitHub 푸시 없이 문서만 바꾸면 오늘 박스가 바뀐다. 실패하면 정적 목록 폴백. */
    try {
      const manifest = await getJson('/api/view?root=study&file=' + encodeURIComponent('_daily/manifest/index.md'));
      const parsed = JSON.parse(manifest.content || '{}');
      const live = Array.isArray(parsed.daily) ? parsed.daily : [];
      const byDate = new Map(topics.map((t) => [t.date, t]));
      for (const t of live) if (t && t.date) byDate.set(t.date, t);
      topics = Array.from(byDate.values());
    } catch { /* 정적 폴백 유지 */ }
    topics = topics.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!topics.length) { todayBox.innerHTML = '<p class="daily-loading">등록된 주제가 없어요.</p>'; if (empty) empty.hidden = false; return; }

    let registered = new Set();
    try {
      const data = await getJson('/api/documents?root=study');
      registered = new Set((data.items || []).map((i) => i.path));
    } catch { /* Supabase 조회 실패 시 배지만 생략 */ }

    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const viewer = (t) => t.supabase ? `/index.html?root=${encodeURIComponent(t.supabase.root)}&file=${encodeURIComponent(t.supabase.path)}` : t.doc;
    const badge = (t) => t.supabase && registered.has(t.supabase.path)
      ? '<span class="tool-badge daily-badge">Supabase 저장됨</span>' : '';
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' });
    const [latest, ...past] = topics;
    const isToday = latest.date === todayStr;

    todayBox.innerHTML = `
      <p class="daily-date">${esc(latest.date)}${isToday ? ' · 오늘' : ' · 최근 주제'}</p>
      <h3 class="daily-title">${esc(latest.title)}</h3>
      <p class="daily-summary">${esc(latest.summary)}</p>
      <div class="daily-actions">
        <a class="button button-primary" href="${esc(latest.doc)}">문서 읽기</a>
        <a class="button" href="${esc(latest.practice)}">실습 하기</a>
        <a class="button" href="${esc(viewer(latest))}">문서함에서 보기</a>
        ${badge(latest)}
      </div>`;

    archive.innerHTML = past.map((t) => `
      <li><a class="tool-row" href="${esc(t.doc)}">
        <span class="tool-row-main"><strong>${esc(t.date)} · ${esc(t.title)}</strong><span>${esc(t.summary)}</span></span>
        ${badge(t)}<span class="tool-arrow" aria-hidden="true">→</span>
      </a></li>`).join('');
    if (empty) empty.hidden = past.length > 0;
  }
  renderDaily();

})();
