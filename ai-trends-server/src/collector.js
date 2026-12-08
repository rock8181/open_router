function createCollector({ sources = [], store, now = () => new Date() }) {
  const statusMap = new Map();
  let running = null;

  function entry(name) {
    if (!statusMap.has(name)) {
      statusMap.set(name, { name, lastRun: null, lastError: null, lastCount: 0, savedTotal: 0, skipped: false, reason: null });
    }
    return statusMap.get(name);
  }

  async function runSource(source) {
    const status = entry(source.name);
    const timestamp = now().toISOString();
    if (source.isConfigured && !source.isConfigured()) {
      status.lastRun = timestamp;
      status.lastError = null;
      status.skipped = true;
      status.reason = 'not configured';
      return { name: source.name, skipped: true, saved: 0 };
    }
    status.skipped = false;
    status.reason = null;
    try {
      const items = await source.fetchItems();
      const result = await store.upsertMany(items || []);
      status.lastRun = timestamp;
      status.lastError = null;
      status.lastCount = (items || []).length;
      status.savedTotal += result.saved;
      return { name: source.name, fetched: (items || []).length, ...result };
    } catch (err) {
      status.lastRun = timestamp;
      status.lastError = err.message;
      throw err;
    }
  }

  function run() {
    if (running) return running;
    running = (async () => {
      const settled = await Promise.allSettled(sources.map(runSource));
      const results = settled.map((outcome, index) => (
        outcome.status === 'fulfilled'
          ? outcome.value
          : { name: sources[index].name, error: outcome.reason && outcome.reason.message }
      ));
      return { finishedAt: now().toISOString(), results };
    })().finally(() => {
      running = null;
    });
    return running;
  }

  function status() {
    return {
      running: Boolean(running),
      sources: [...statusMap.values()].map(source => ({ ...source }))
    };
  }

  return { run, status };
}

module.exports = { createCollector };
