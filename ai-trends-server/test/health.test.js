const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('GET /api/health returns ok status', async () => {
  const app = createApp({ store: minimalStore(), sources: [] });
  const server = await listen(app);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.match(body.timestamp, /^\d{4}-\d{2}-\d{2}T/);
    assert.strictEqual(typeof body.uptime, 'number');
  } finally {
    server.close();
  }
});

function minimalStore() {
  return {
    list: () => ({ count: 0, total: 0, items: [] }),
    get: () => null,
    upsertMany: async () => ({ saved: 0, skipped: 0 }),
    stats: () => ({ total: 0, bySource: {}, lastCollectedAt: null })
  };
}
