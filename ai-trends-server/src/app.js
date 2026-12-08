const express = require('express');
const path = require('path');
const config = require('./config');
const { createStore } = require('./store');
const { createCollector } = require('./collector');
const defaultSources = require('./sources');
const { createItemsRouter } = require('./routes/items');
const { createLlm } = require('./llm');
const { securityHeaders, createRateLimiter } = require('./security');

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function createApp(options = {}) {
  const store = options.store || createStore(options.dataFile || config.dataFile, { maxItems: config.maxItems });
  const sources = options.sources || defaultSources;
  const collector = options.collector || createCollector({ sources, store });
  const llm = options.llm || createLlm();

  const app = express();
  app.locals.collector = collector;
  app.locals.store = store;

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use('/api', createRateLimiter(options.rateLimit || { windowMs: 60000, max: 120 }));
  app.use(express.json({ limit: '100kb' }));

  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });

  app.use(express.static(path.join(__dirname, '../public')));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
  });

  function requireAdmin(req, res, next) {
    if (LOOPBACK.has(req.socket.remoteAddress)) return next();
    const token = config.adminToken;
    const provided = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token || provided !== token) {
      return res.status(401).json({ error: { code: 'unauthorized', message: '관리자 토큰이 필요합니다.' } });
    }
    return next();
  }

  app.post('/api/collect', requireAdmin, async (req, res, next) => {
    try {
      const result = await collector.run();
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/status', (req, res) => {
    res.json({
      ...collector.status(),
      cron: config.collectCron,
      store: store.stats()
    });
  });

  app.get('/api/sources', (req, res) => {
    res.json({
      sources: sources.map(source => ({
        name: source.name,
        label: source.label || source.name,
        configured: source.isConfigured ? source.isConfigured() : true
      })),
      collected: store.stats().bySource
    });
  });

  app.use('/api/items', createItemsRouter({ store }));

  app.post('/api/items/:id/summarize', requireAdmin, async (req, res, next) => {
    const item = store.get(String(req.params.id));
    if (!item) {
      return res.status(404).json({ error: { code: 'not_found', message: '아이템을 찾을 수 없습니다.' } });
    }
    if (!llm.isConfigured()) {
      return res.status(503).json({ error: { code: 'llm_unavailable', message: 'LLM이 설정되지 않았습니다. .env의 open_router_key와 LLM_MODEL을 확인하세요.' } });
    }
    try {
      const summary = await llm.summarize(item);
      res.json({ id: item.id, summary });
    } catch (err) {
      next(err);
    }
  });

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: '요청한 리소스를 찾을 수 없습니다.', details: { path: req.originalUrl } } });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: { code: 'internal_server_error', message: '서버 오류가 발생했습니다.' } });
  });

  return app;
}

module.exports = { createApp };
