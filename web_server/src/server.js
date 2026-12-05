const express = require('express');
const path = require('path');
const cron = require('node-cron');
const { marked } = require('marked');

const { fetchNvidiaLLMInfo } = require('./nvidia-fetcher');
const docManager = require('./doc-manager');
const { createDocumentRouter } = require('./document-routes');

const DEFAULT_CRON = '0 * * * *'; // 매시간 정각

const collectStatus = {
  lastRun: null,
  lastResult: null,
  lastError: null,
  isRunning: false
};

/** 제목 비교용 정규화 (엔티티 디코딩 포함, 중복 수집 방지) */
function requireAdmin(req, res, next) {
  if (!process.env.VERCEL) return next();
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    return res.status(404).json({ error: { code: 'not_found', message: '요청한 리소스를 찾을 수 없습니다.', details: null } });
  }
  if (req.get('authorization') !== `Bearer ${expected}`) {
    return res.status(403).json({ error: { code: 'forbidden', message: '관리자 인증이 필요합니다.', details: null } });
  }
  return next();
}

function normalizeTitle(title) {
  return docManager.decodeEntities(String(title || '')).trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * NVIDIA LLM 정보를 가져와 doc/report/ndvia에 저장한다.
 * 이미 동일 제목의 문서가 있으면 건너뛴다 (주기 수집 시 중복 방지).
 * @param {{ fetcher?: Function }} [options]
 */
async function collectNvidiaDocs(options = {}) {
  const fetcher = options.fetcher || fetchNvidiaLLMInfo;

  if (collectStatus.isRunning) {
    return { alreadyRunning: true };
  }
  collectStatus.isRunning = true;
  collectStatus.lastError = null;

  try {
    const infos = await fetcher();
    const existing = docManager.listDocs();
    const existingTitles = new Set(existing.map(d => normalizeTitle(d.title)));

    const saved = [];
    let skipped = 0;
    for (const info of infos) {
      const key = normalizeTitle(info && info.title);
      if (!key || existingTitles.has(key)) {
        skipped += 1;
        continue;
      }
      try {
        const result = docManager.saveDoc(info);
        saved.push(result);
        existingTitles.add(key);
      } catch (e) {
        console.warn('[collect] 문서 저장 실패', info && info.title, e.message);
      }
    }

    collectStatus.lastRun = new Date().toISOString();
    collectStatus.lastResult = { count: saved.length, skipped, files: saved };
    return collectStatus.lastResult;
  } catch (e) {
    collectStatus.lastError = e.message;
    collectStatus.lastRun = new Date().toISOString();
    throw e;
  } finally {
    collectStatus.isRunning = false;
  }
}

/**
 * 정기 수집 스케줄러를 시작한다.
 * @param {string} [cronExpression] - 미지정 시 NVIDIA_CRON 환경변수, 기본값 매시간 정각
 * @returns {import('node-cron').ScheduledTask | null} 비활성이면 null
 */
function startScheduler(cronExpression) {
  const expr = cronExpression || process.env.NVIDIA_CRON || DEFAULT_CRON;
  if (String(expr).toLowerCase() === 'off') return null;
  if (!cron.validate(expr)) {
    throw new Error(`유효하지 않은 cron 표현식: ${expr}`);
  }
  return cron.schedule(expr, () => {
    collectNvidiaDocs().catch(err => console.error('[cron] 정기 수집 실패:', err.message));
  });
}

/**
 * Express 앱을 생성한다. 테스트에서는 inject된 fetcher로 외부 네트워크를 대체한다.
 * @param {{ fetcher?: Function }} [options]
 */
function createApp(options = {}) {
  const app = express();

  app.use((req, res, next) => {
    if (process.env.CORS_ORIGIN) {
      res.header('Access-Control-Allow-Origin', process.env.CORS_ORIGIN);
      res.header('Vary', 'Origin');
    }
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });

  app.use(express.static(path.join(__dirname, '../public')));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', createDocumentRouter());

  const buildError = (code, message, details = null) => ({ error: { code, message, details } });

  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/hero.html'));
  });

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  app.get('/api/status', (req, res) => {
    res.json({
      ...collectStatus,
      schedule: process.env.NVIDIA_CRON || DEFAULT_CRON
    });
  });

  app.get('/api/docs', (req, res) => {
    try {
      const docs = docManager.listDocs();
      res.json({ count: docs.length, docs });
    } catch (e) {
      res.status(500).json(buildError('list_failed', e.message));
    }
  });

  app.get('/api/docs/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!docManager.validateFilename(filename)) {
      return res.status(400).json(buildError('invalid_filename', '잘못된 파일명입니다.', { filename }));
    }
    const content = docManager.readDoc(filename);
    if (content === null) {
      return res.status(404).json(buildError('not_found', '문서를 찾을 수 없습니다.', { filename }));
    }
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : filename.replace(/\.md$/i, '');
    const html = marked.parse(content);
    res.json({ filename, title, html, raw: content });
  });

  app.post('/api/collect', requireAdmin, async (req, res) => {
    try {
      const result = await collectNvidiaDocs({ fetcher: options.fetcher });
      if (result.alreadyRunning) {
        return res.status(409).json({ success: false, ...result, message: '이미 수집이 진행 중입니다.' });
      }
      res.json({ success: true, ...result });
    } catch (e) {
      res.status(502).json(buildError('collect_failed', e.message));
    }
  });

  app.delete('/api/docs/:filename', requireAdmin, (req, res) => {
    const filename = String(req.params.filename || '');
    if (!docManager.validateFilename(filename)) {
      return res.status(400).json(buildError('invalid_filename', '잘못된 파일명입니다.', { filename }));
    }
    const ok = docManager.deleteDoc(filename);
    if (!ok) {
      return res.status(404).json(buildError('not_found', '문서를 찾을 수 없습니다.', { filename }));
    }
    res.json({ success: true, filename });
  });

  // NVIDIA 보고서 뷰어
  app.get('/ndvia', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/ndvia.html'));
  });

  app.use((req, res) => {
    res.status(404).json(buildError('not_found', '요청한 리소스를 찾을 수 없습니다.', { path: req.originalUrl }));
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error(err);
    res.status(err.status || 500).json(buildError('internal_server_error', '서버 오류가 발생했습니다.'));
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    const task = process.env.VERCEL ? null : startScheduler();
    console.log(`Web server running at http://localhost:${port}`);
    console.log(`NVIDIA docs dir: ${docManager.DOC_DIR}`);
    console.log(
      task
        ? `[cron] 정기 수집 활성화 (NVIDIA_CRON=${process.env.NVIDIA_CRON || DEFAULT_CRON})`
        : '[cron] 정기 수집 비활성화'
    );
  });
}

module.exports = app;
module.exports.app = app;
module.exports.createApp = createApp;
module.exports.collectNvidiaDocs = collectNvidiaDocs;
module.exports.startScheduler = startScheduler;
module.exports.collectStatus = collectStatus;
