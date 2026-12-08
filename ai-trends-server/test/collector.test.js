const test = require('node:test');
const assert = require('node:assert');
const { createCollector } = require('../src/collector');

function stubStore() {
  const saved = [];
  return {
    saved,
    upsertMany: async (items) => {
      saved.push(...items);
      return { saved: items.length, skipped: 0 };
    }
  };
}

test('isolates a failing source and records status', async () => {
  const store = stubStore();
  const sources = [
    { name: 'good', fetchItems: async () => [{ url: 'https://example.com/1', title: 'a' }] },
    { name: 'bad', fetchItems: async () => { throw new Error('boom'); } }
  ];
  const collector = createCollector({ sources, store });
  const result = await collector.run();

  assert.strictEqual(store.saved.length, 1);
  assert.strictEqual(result.results.length, 2);
  const status = collector.status();
  assert.strictEqual(status.running, false);
  assert.strictEqual(status.sources.find(s => s.name === 'bad').lastError, 'boom');
  assert.ok(status.sources.find(s => s.name === 'good').lastRun);
  assert.strictEqual(status.sources.find(s => s.name === 'good').lastCount, 1);
});

test('concurrent run calls share one in-flight execution', async () => {
  let calls = 0;
  const sources = [{
    name: 's',
    fetchItems: async () => {
      calls += 1;
      await new Promise(resolve => setTimeout(resolve, 20));
      return [];
    }
  }];
  const collector = createCollector({ sources, store: stubStore() });
  await Promise.all([collector.run(), collector.run()]);
  assert.strictEqual(calls, 1);
});

test('skips a source that is not configured', async () => {
  const sources = [{
    name: 'needs-key',
    isConfigured: () => false,
    fetchItems: async () => { throw new Error('should not be called'); }
  }];
  const collector = createCollector({ sources, store: stubStore() });
  const result = await collector.run();
  const status = collector.status().sources[0];
  assert.strictEqual(status.skipped, true);
  assert.strictEqual(result.results[0].skipped, true);
  assert.strictEqual(status.lastError, null);
});
