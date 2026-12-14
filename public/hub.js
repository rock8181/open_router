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
})();
