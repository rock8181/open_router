(() => {
  const hubLink = document.getElementById('hubLink');
  if (hubLink && location.pathname.startsWith('/trends')) hubLink.hidden = false;
  const storeStats = document.getElementById('storeStats');
  const sourceList = document.getElementById('sourceList');
  const refreshBtn = document.getElementById('refreshBtn');

  function row(dt, dd) {
    const wrapper = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = dt;
    const desc = document.createElement('dd');
    desc.textContent = dd;
    wrapper.append(term, desc);
    return wrapper;
  }

  function formatTime(iso) {
    if (!iso) return '미실행';
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('ko');
  }

  async function refresh() {
    refreshBtn.disabled = true;
    try {
      const [statusRes, sourcesRes] = await Promise.all([fetch('api/status'), fetch('api/sources')]);
      const status = await statusRes.json();
      const sourcesData = sourcesRes.ok ? await sourcesRes.json() : { sources: [] };

      storeStats.replaceChildren(
        row('전체 항목', `${status.store.total}건`),
        row('마지막 수집', formatTime(status.store.lastCollectedAt)),
        row('cron', status.cron),
        row('실행 중', status.running ? '예' : '아니오'),
        ...Object.entries(status.store.bySource || {}).map(([name, count]) => row(name, `${count}건`))
      );

      const labels = new Map((sourcesData.sources || []).map(s => [s.name, s.label]));
      sourceList.replaceChildren();
      if (!status.sources.length) {
        const li = document.createElement('li');
        li.className = 'source-row';
        li.textContent = '이 세션에서 아직 수집이 실행되지 않았습니다.';
        sourceList.append(li);
      }
      for (const source of status.sources) {
        const li = document.createElement('li');
        li.className = 'source-row';
        const dot = document.createElement('span');
        dot.className = `dot ${source.lastError ? 'err' : source.skipped ? 'warn' : 'ok'}`;
        const text = document.createElement('span');
        const name = labels.get(source.name) || source.name;
        const detail = source.lastError
          ? `오류: ${source.lastError}`
          : source.skipped
            ? `건너뜀 (${source.reason || '미설정'})`
            : `최근 ${source.lastCount}건 · 누적 ${source.savedTotal}건`;
        text.textContent = `${name} · ${formatTime(source.lastRun)} · ${detail}`;
        li.append(dot, text);
        sourceList.append(li);
      }
    } catch (err) {
      storeStats.replaceChildren(row('오류', err.message));
    } finally {
      refreshBtn.disabled = false;
    }
  }

  refreshBtn.addEventListener('click', refresh);
  refresh();
  setInterval(refresh, 15000);
})();
