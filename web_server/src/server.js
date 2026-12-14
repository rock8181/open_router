require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const express = require('express');
const path = require('path');
const cron = require('node-cron');
const { marked } = require('marked');
const { fetchNvidiaLLMInfo } = require('./nvidia-fetcher');
let googleNewsFetcher = null;
try { googleNewsFetcher = require('./serpapi-news-fetcher'); } catch (e) { console.warn('serpapi-news-fetcher not available'); }
const fetchGoogleNews = googleNewsFetcher ? googleNewsFetcher.fetchGoogleNews : null;
const buildMarkdown = googleNewsFetcher ? googleNewsFetcher.buildMarkdown : null;
const docManager = require('./doc-manager');
const { createDocumentRouter } = require('./document-routes');
const { getGoogleNewsDocDir } = require('./doc-manager');

let serpapiFetcher = null;
try { serpapiFetcher = require('./serpapi-fetcher'); } catch (e) { console.warn('serpapi-fetcher not available'); }

let llm = null;
try { llm = require('./llm-client'); } catch (e) { console.warn('llm-client not available'); }

const DEFAULT_CRON = '0 * * * *'; // 매시간 정각

const collectStatus = {
  lastRun: null,
  lastResult: null,
  lastError: null,
  isRunning: false
};

const googleNewsCollectStatus = {
  lastRun: null,
  lastResult: null,
  lastError: null,
  isRunning: false
};

/** 제목 비교용 정규화 (엔티티 디코딩 포함, 중복 수집 방지) */
function requireAdmin(req, res, next) {
  if (!process.env.VERCEL) return next();
  const expected = process.env.ADMIN_TOKEN || 'test';
  const provided = req.headers.authorization?.replace('Bearer ', '');
  if (provided !== expected) {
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
  const newsFetcher = options.newsFetcher !== undefined
    ? options.newsFetcher
    : (options.fetcher ? null : (serpapiFetcher && serpapiFetcher.fetchAllNews));

  if (collectStatus.isRunning) {
    return { alreadyRunning: true };
  }
  collectStatus.isRunning = true;
  collectStatus.lastError = null;

  try {
    const infos = await fetcher();
    const sources = new Set(['nvidia-blog']);
    const combined = Array.isArray(infos) ? infos.slice() : [];

    if (newsFetcher) {
      try {
        const news = await newsFetcher();
        if (Array.isArray(news)) {
          for (const item of news) {
            combined.push(item);
            if (item && item.source) sources.add(item.source);
          }
          if (news.length) sources.add('serpapi-news');
        }
      } catch (e) {
        console.warn('[collect] 뉴스 수집 실패', e.message);
      }
    }

    const existing = docManager.listDocs();
    const existingTitles = new Set(existing.map(d => normalizeTitle(d.title)));

    const saved = [];
    let skipped = 0;
    for (const info of combined) {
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
    collectStatus.lastResult = { count: saved.length, skipped, files: saved, sources: [...sources] };
    return collectStatus.lastResult;
  } catch (e) {
    collectStatus.lastError = e.message;
    collectStatus.lastRun = new Date().toISOString();
    throw e;
  }   finally {
    collectStatus.isRunning = false;
  }
}

/**
 * Google News (SerpApi)를 통해 AI/LLM 관련 뉴스를 수집하여 저장한다.
 * @param {{ fetcher?: Function, options?: Object }} [options]
 */
async function collectGoogleNews(options = {}) {
  const fetcher = options.fetcher || fetchGoogleNews;
  const fetcherOptions = options.options || {};

  if (!fetcher) {
    googleNewsCollectStatus.lastRun = new Date().toISOString();
    googleNewsCollectStatus.lastError = 'google-news-fetcher not available';
    return { count: 0, skipped: 0, files: [], warning: 'google-news-fetcher not available' };
  }

  if (googleNewsCollectStatus.isRunning) {
    return { alreadyRunning: true };
  }
  googleNewsCollectStatus.isRunning = true;
  googleNewsCollectStatus.lastError = null;

  try {
    const infos = await fetcher(fetcherOptions);
    if (infos.warning) {
      googleNewsCollectStatus.lastRun = new Date().toISOString();
      googleNewsCollectStatus.lastResult = { count: 0, skipped: 0, files: [], warning: infos.warning };
      return googleNewsCollectStatus.lastResult;
    }

    const googleNewsDir = getGoogleNewsDocDir();
    const existing = docManager.listDocs(googleNewsDir);
    const existingUrls = new Set(existing.map(d => d.url || d.filename));

    const saved = [];
    let skipped = 0;
    for (const info of infos) {
      if (existingUrls.has(info.url)) {
        skipped += 1;
        continue;
      }
      try {
        const markdown = buildMarkdown ? buildMarkdown(info) : (info.content || info.title);
        const filename = docManager.saveDoc({
          title: info.title,
          content: markdown,
          url: info.url,
          source: info.source,
          publishedDate: info.publishedDate,
          thumbnail: info.thumbnail,
          tags: ['AI', 'LLM', 'News', 'GoogleNews']
        }, googleNewsDir);
        saved.push({ filename, title: info.title, url: info.url });
        existingUrls.add(info.url);
      } catch (e) {
        console.warn('[collect-google-news] 문서 저장 실패', info.title, e.message);
      }
    }

    googleNewsCollectStatus.lastRun = new Date().toISOString();
    googleNewsCollectStatus.lastResult = { count: saved.length, skipped, files: saved };
    return googleNewsCollectStatus.lastResult;
  } catch (e) {
    googleNewsCollectStatus.lastError = e.message;
    googleNewsCollectStatus.lastRun = new Date().toISOString();
    throw e;
  } finally {
    googleNewsCollectStatus.isRunning = false;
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

function startGoogleNewsScheduler(cronExpression) {
  const expr = cronExpression || process.env.GOOGLE_NEWS_CRON || '0 */6 * * *';
  if (String(expr).toLowerCase() === 'off') return null;
  if (!cron.validate(expr)) {
    throw new Error(`유효하지 않은 cron 표현식: ${expr}`);
  }
  return cron.schedule(expr, () => {
    collectGoogleNews().catch(err => console.error('[cron] Google News 정기 수집 실패:', err.message));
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

  app.get('/', (req, res) => {
    res.redirect('/hub.html');
  });

  app.use(express.static(path.join(__dirname, '../public')));
  // 배포 미러(루트 public)에만 있는 자산(보너스 앱 등)도 로컬에서 동일하게 제공한다.
  app.use(express.static(path.join(__dirname, '../../public')));
  app.use('/practice', express.static(path.join(__dirname, '../../practice')));
  app.use(express.json({ limit: '1mb' }));

  // ---- 통합 학습 모듈 ----
  // 문서 뷰어와 함께 AI 트렌드(/trends), 보너스칩 계산기(/bonuschip)를 한 서버에서 제공한다.
  // Vercel 서버리스에서는 정적 파일과 파일 저장소를 쓸 수 없으므로 로컬 실행에서만 마운트한다.
  if (!process.env.VERCEL) {
    try {
      const { createApp: createTrendsApp } = require('../../ai-trends-server/src/app');
      const trendsApp = createTrendsApp();
      app.get('/trends', (req, res, next) => {
        if (req.path !== '/trends') return next();
        return res.redirect('/trends/');
      });
      app.use('/trends', trendsApp);
      app.locals.trendsApp = trendsApp;
    } catch (e) {
      console.warn('[trends] AI 트렌드 앱을 불러오지 못했습니다:', e.message);
    }
    app.use('/bonuschip', express.static(path.join(__dirname, '../../doc/bonuschip/site')));
  }

  const buildError = (code, message, details = null) => ({ error: { code, message, details } });

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  app.get('/api/status', (req, res) => {
    const schedule = process.env.NVIDIA_CRON || DEFAULT_CRON;
    const googleNewsSchedule = process.env.GOOGLE_NEWS_CRON || '0 */6 * * *';
    const sources = ['nvidia-blog'];
    if (serpapiFetcher) sources.push('serpapi-news', 'arxiv', 'hackernews');
    res.json({
      isRunning: collectStatus.isRunning,
      schedule,
      sources,
      lastSources: (collectStatus.lastResult && collectStatus.lastResult.sources) || [],
      nvidia: {
        ...collectStatus,
        schedule
      },
      googleNews: {
        ...googleNewsCollectStatus,
        schedule: googleNewsSchedule
      }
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

  app.post('/api/collect/google-news', requireAdmin, async (req, res) => {
    try {
      const fetcherOptions = req.body || {};
      const result = await collectGoogleNews({ options: fetcherOptions });
      if (result.alreadyRunning) {
        return res.status(409).json({ success: false, ...result, message: '이미 수집이 진행 중입니다.' });
      }
      res.json({ success: true, ...result });
    } catch (e) {
      res.status(502).json(buildError('collect_failed', e.message));
    }
  });

  app.use('/api', createDocumentRouter());

  // ---- LLM endpoints ----
  const llmUnavailable = (res) =>
    res.status(503).json(buildError('llm_unavailable', 'LLM 클라이언트를 사용할 수 없습니다.'));

  const buildDocsContext = () =>
    docManager.listDocs().map(d => ({ title: d.title, summary: d.summary, source: d.source }));

  app.post('/api/summarize', async (req, res) => {
    if (!llm) return llmUnavailable(res);
    const filename = String((req.body || {}).filename || '');
    if (!docManager.validateFilename(filename)) {
      return res.status(400).json(buildError('invalid_filename', '잘못된 파일명입니다.', { filename }));
    }
    const content = docManager.readDoc(filename);
    if (content === null) {
      return res.status(404).json(buildError('not_found', '문서를 찾을 수 없습니다.', { filename }));
    }
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : filename.replace(/\.md$/i, '');
    try {
      const summary = await llm.summarizeDoc(title, content);
      res.json({ summary });
    } catch (e) {
      res.status(500).json(buildError('llm_failed', e.message));
    }
  });

  app.post('/api/briefing', async (req, res) => {
    if (!llm) return llmUnavailable(res);
    try {
      const briefing = await llm.generateBriefing(buildDocsContext());
      res.json({ briefing });
    } catch (e) {
      res.status(500).json(buildError('llm_failed', e.message));
    }
  });

  app.post('/api/chat', async (req, res) => {
    if (!llm) return llmUnavailable(res);
    const question = String((req.body || {}).question || '').trim();
    if (!question) {
      return res.status(400).json(buildError('invalid_question', '질문을 입력해주세요.'));
    }
    try {
      const answer = await llm.chatAboutNews(question, buildDocsContext());
      res.json({ answer });
    } catch (e) {
      res.status(500).json(buildError('llm_failed', e.message));
    }
  });

  app.post('/api/tag', async (req, res) => {
    if (!llm) return llmUnavailable(res);
    const filename = String((req.body || {}).filename || '');
    if (!docManager.validateFilename(filename)) {
      return res.status(400).json(buildError('invalid_filename', '잘못된 파일명입니다.', { filename }));
    }
    const content = docManager.readDoc(filename);
    if (content === null) {
      return res.status(404).json(buildError('not_found', '문서를 찾을 수 없습니다.', { filename }));
    }
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : filename.replace(/\.md$/i, '');
    try {
      const tags = await llm.autoTag(title, content);
      res.json({ tags });
    } catch (e) {
      res.status(500).json(buildError('llm_failed', e.message));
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

  // Supabase 이메일 레이트 리밋 우회: 서버에서 직접 confirmed 사용자 생성 (개발/테스트용)
  app.post('/api/admin/create-user', requireAdmin, async (req, res) => {
    const { email, password, username } = req.body || {};
    if (!email || !password) {
      return res.status(400).json(buildError('missing_fields', '이메일과 비밀번호가 필요합니다.'));
    }
    const url = process.env.SUPERBASE_URL;
    const serviceKey = process.env.SUPERBASE_API_SECRET_KEY;
    if (!url || !serviceKey) {
      return res.status(500).json(buildError('config_missing', 'Supabase 서버 환경변수가 설정되지 않았습니다.'));
    }
    try {
      const r = await fetch(`${url}/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { username: username || email.split('@')[0] }
        })
      });
      const body = await r.json();
      return res.status(r.status).json(body);
    } catch (e) {
      return res.status(500).json(buildError('create_user_failed', e.message));
    }
  });

  // Report documents API (served as static files via /doc/report/)
  app.get('/api/reports', (req, res) => {
    const fs = require('fs');
    const path = require('path');
    const { category } = req.query; // 'ndvia' or 'google-news'
    const validCategories = ['ndvia', 'google-news'];
    const cat = validCategories.includes(category) ? category : 'ndvia';
    const reportDir = path.resolve(__dirname, '../../doc/report', cat);
    
    try {
      if (!fs.existsSync(reportDir)) {
        return res.json({ category: cat, items: [], total: 0 });
      }
      const files = fs.readdirSync(reportDir)
        .filter(name => name.toLowerCase().endsWith('.md'))
        .map(name => {
          const fullPath = path.join(reportDir, name);
          const stat = fs.statSync(fullPath);
          let title = '';
          try {
            const content = fs.readFileSync(fullPath, 'utf-8');
            const match = content.match(/^#\s+(.+)$/m);
            title = match ? match[1].trim() : name.replace(/\.md$/i, '');
          } catch (e) {
            title = name.replace(/\.md$/i, '');
          }
          return {
            filename: name,
            category: cat,
            url: `/doc/report/${cat}/${encodeURIComponent(name)}`,
            size: stat.size,
            modifiedAt: stat.mtime.toISOString(),
            title
          };
        })
        .sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
      res.json({ category: cat, items: files, total: files.length });
    } catch (e) {
      res.status(500).json(buildError('list_failed', e.message));
    }
  });

  // Individual report document - POST with JSON body for reliable Unicode handling
  app.post('/api/reports/:category/view', (req, res) => {
    const fs = require('fs');
    const path = require('path');
    const { category } = req.params;
    const { filename: filenameRaw, filename_b64 } = req.body || {};
    const validCategories = ['ndvia', 'google-news'];
    if (!validCategories.includes(category)) {
      return res.status(400).json(buildError('invalid_category', '유효하지 않은 카테고리입니다.'));
    }
    let filename = filenameRaw;
    if (filename_b64) {
      try {
        filename = Buffer.from(filename_b64, 'base64').toString('utf-8');
      } catch (e) {
        return res.status(400).json(buildError('invalid_filename', 'base64 디코딩 실패'));
      }
    }
    if (!filename || !filename.toLowerCase().endsWith('.md')) {
      return res.status(400).json(buildError('invalid_filename', '마크다운 파일만 조회 가능합니다.'));
    }
    const reportDir = path.resolve(__dirname, '../../doc/report', category);
    
    try {
      if (!fs.existsSync(reportDir)) {
        return res.status(404).json(buildError('not_found', '카테고리 디렉토리를 찾을 수 없습니다.'));
      }
      // Read actual directory listing and find matching file (Unicode-insensitive)
      const files = fs.readdirSync(reportDir);
      const targetNorm = filename.normalize('NFC');
      const matchedFile = files.find(f => f.toLowerCase().endsWith('.md') && f.normalize('NFC') === targetNorm);
      if (!matchedFile) {
        return res.status(404).json(buildError('not_found', '문서를 찾을 수 없습니다.'));
      }
      const filePath = path.join(reportDir, matchedFile);
      const content = fs.readFileSync(filePath, 'utf-8');
      const titleMatch = content.match(/^#\s+(.+)$/m);
      const title = titleMatch ? titleMatch[1].trim() : matchedFile.replace(/\.md$/i, '');
      const html = marked.parse(content);
      res.json({ filename: matchedFile, title, html, raw: content });
    } catch (e) {
      res.status(500).json(buildError('read_failed', e.message));
    }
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
    const nvidiaTask = process.env.VERCEL ? null : startScheduler();
    const googleNewsTask = process.env.VERCEL ? null : startGoogleNewsScheduler();
    let trendsTask = null;
    if (!process.env.VERCEL && app.locals.trendsApp) {
      const { startScheduler: startTrendsScheduler } = require('../../ai-trends-server/src/scheduler');
      trendsTask = startTrendsScheduler(app.locals.trendsApp.locals.collector, process.env.TRENDS_CRON || '0 */6 * * *');
    }
    console.log(`Web server running at http://localhost:${port}`);
    console.log(`NVIDIA docs dir: ${docManager.DOC_DIR}`);
    console.log(
      nvidiaTask
        ? `[cron] NVIDIA 정기 수집 활성화 (NVIDIA_CRON=${process.env.NVIDIA_CRON || DEFAULT_CRON})`
        : '[cron] NVIDIA 정기 수집 비활성화'
    );
    console.log(
      googleNewsTask
        ? `[cron] Google News 정기 수집 활성화 (GOOGLE_NEWS_CRON=${process.env.GOOGLE_NEWS_CRON || '0 */6 * * *'})`
        : '[cron] Google News 정기 수집 비활성화'
    );
    console.log(
      trendsTask
        ? `[cron] AI 트렌드 정기 수집 활성화 (TRENDS_CRON=${process.env.TRENDS_CRON || '0 */6 * * *'})`
        : '[cron] AI 트렌드 정기 수집 비활성화'
    );
  });
}

module.exports = app;
module.exports.app = app;
module.exports.createApp = createApp;
module.exports.collectNvidiaDocs = collectNvidiaDocs;
module.exports.startScheduler = startScheduler;
module.exports.collectStatus = collectStatus;
module.exports.collectGoogleNews = collectGoogleNews;
module.exports.startGoogleNewsScheduler = startGoogleNewsScheduler;
module.exports.googleNewsCollectStatus = googleNewsCollectStatus;
