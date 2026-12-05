const express = require('express');
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOTS = {
  open_router: path.resolve(__dirname, '../../open_router'),
  study: path.resolve(__dirname, '../../study'),
  'google-news': path.resolve(__dirname, '../../doc/report/google-news'),
  ndvia: path.resolve(__dirname, '../../doc/report/ndvia')
};
const ROOT_KEYS = Object.keys(ROOTS);
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_SEARCH_RESULTS = 100;
const recent = [];
const favorites = new Set();

function buildError(code, message, details = null) {
  return { error: { code, message, details } };
}

function sendError(res, status, code, message, details = null) {
  return res.status(status).json(buildError(code, message, details));
}

function isValidRoot(root) {
  return typeof root === 'string' && ROOT_KEYS.includes(root);
}

function hasUnsafePath(value) {
  if (typeof value !== 'string' || value.includes('\0') || path.isAbsolute(value)) return true;
  return value.split(/[\\/]+/).includes('..');
}

function isWithin(root, target) {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(target);
  return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

function resolveExisting(rootKey, relativePath) {
  if (!isValidRoot(rootKey)) {
    const error = new Error('허용되지 않은 루트 디렉터리입니다.');
    error.status = 403;
    error.code = 'invalid_root';
    throw error;
  }
  if (hasUnsafePath(relativePath)) {
    const error = new Error('경로가 올바르지 않습니다.');
    error.status = 400;
    error.code = 'invalid_parameter';
    throw error;
  }

  const rootPath = fs.realpathSync(ROOTS[rootKey]);
  const candidate = path.resolve(rootPath, relativePath);
  if (!isWithin(rootPath, candidate)) {
    const error = new Error('허용된 경로 밖입니다.');
    error.status = 403;
    error.code = 'forbidden';
    throw error;
  }

  let resolved;
  try {
    resolved = fs.realpathSync(candidate);
  } catch (e) {
    const error = new Error('대상을 찾을 수 없습니다.');
    error.status = 404;
    error.code = 'not_found';
    throw error;
  }
  if (!isWithin(rootPath, resolved)) {
    const error = new Error('심볼릭 링크가 허용된 경로를 벗어났습니다.');
    error.status = 403;
    error.code = 'forbidden';
    throw error;
  }
  return { rootPath, resolved };
}

function routeError(res, error) {
  return sendError(
    res,
    error.status || 500,
    error.code || 'internal_server_error',
    error.status ? error.message : '서버 오류가 발생했습니다.'
  );
}

function isMarkdown(filePath) {
  return /\.(md|markdown)$/i.test(filePath);
}

function listMarkdown(targetDir, rootPath, rootKey) {
  const items = [];
  function walk(dir, depth) {
    if (depth > 20) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, depth + 1);
      } else if (entry.isFile() && isMarkdown(entry.name)) {
        const stat = fs.statSync(fullPath);
        if (stat.size > MAX_FILE_SIZE) continue;
        items.push({
          name: entry.name,
          type: 'file',
          path: path.relative(rootPath, fullPath).replace(/\\/g, '/'),
          root: rootKey,
          size: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          extension: path.extname(entry.name).toLowerCase()
        });
      }
    }
  }
  walk(targetDir, 0);
  return items.sort((a, b) => a.path.localeCompare(b.path, 'ko'));
}

function readDocument(rootKey, relativePath) {
  const { rootPath, resolved } = resolveExisting(rootKey, relativePath);
  const stat = fs.statSync(resolved);
  if (!stat.isFile() || !isMarkdown(resolved)) {
    const error = new Error('마크다운 문서만 읽을 수 있습니다.');
    error.status = 400;
    error.code = 'invalid_parameter';
    throw error;
  }
  if (stat.size > MAX_FILE_SIZE) {
    const error = new Error('문서는 2MB를 초과할 수 없습니다.');
    error.status = 413;
    error.code = 'file_too_large';
    throw error;
  }
  return {
    rootPath,
    resolved,
    stat,
    content: fs.readFileSync(resolved, 'utf8')
  };
}

function extractTags(content) {
  const tags = new Set();
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (frontmatter) {
    const inline = frontmatter[1].match(/^tags:[ \t]*\[?([^\]\n]+)\]?[ \t]*$/m);
    if (inline) {
      inline[1].split(/[\s,]+/).forEach(tag => tags.add(tag.replace(/^['"]|['"]$/g, '')));
    }
    const block = frontmatter[1].match(/^tags:\s*\n((?:\s*-\s*.+\r?\n?)+)/m);
    if (block) {
      block[1].split(/\r?\n/).forEach(line => {
        const tag = line.replace(/^\s*-\s*/, '').trim();
        if (tag) tags.add(tag);
      });
    }
  }

  let inCode = false;
  content.split(/\r?\n/).forEach(line => {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const matches = line.match(/#([\w가-힣_]+)/g) || [];
    matches.forEach(match => {
      const tag = match.slice(1);
      if (!/^\d/.test(tag)) tags.add(tag);
    });
  });
  tags.delete('');
  return [...tags];
}

function scanContent(rootKey, query, results) {
  const rootPath = ROOTS[rootKey];
  if (!fs.existsSync(rootPath)) return;
  const files = listMarkdown(rootPath, rootPath, rootKey);
  const normalized = query.toLocaleLowerCase('ko');
  for (const item of files) {
    try {
      const content = fs.readFileSync(path.join(rootPath, item.path), 'utf8');
      const lower = content.toLocaleLowerCase('ko');
      const title = item.name.toLocaleLowerCase('ko');
      let score = title.includes(normalized) ? 10 : 0;
      const index = lower.indexOf(normalized);
      if (index !== -1) score += 5;
      if (score === 0) continue;
      const start = Math.max(0, index - 60);
      const end = Math.min(content.length, Math.max(index, 0) + normalized.length + 100);
      results.push({
        ...item,
        file: item.path,
        score,
        snippet: (index === -1 ? content.slice(0, 160) : content.slice(start, end)).replace(/\s+/g, ' ').trim()
      });
    } catch (e) {
      // 읽기 실패한 문서는 검색 결과에서만 제외한다.
    }
  }
}

function createDocumentRouter() {
  const router = express.Router();

  router.get('/documents', (req, res) => {
    const { root, dir = '' } = req.query;
    try {
      const { rootPath, resolved } = resolveExisting(root, dir);
      if (!fs.statSync(resolved).isDirectory()) {
        return sendError(res, 404, 'not_found', '디렉터리를 찾을 수 없습니다.');
      }
      const items = listMarkdown(resolved, rootPath, root);
      return res.json({ root, dir, items, total: items.length });
    } catch (error) {
      return routeError(res, error);
    }
  });

  router.get('/view', (req, res) => {
    const { root, file } = req.query;
    try {
      if (!file) return sendError(res, 400, 'invalid_parameter', 'file이 필요합니다.');
      const document = readDocument(root, file);
      const key = `${root}|${file}`;
      return res.json({
        path: file,
        name: path.basename(document.resolved),
        content: document.content,
        html: marked.parse(document.content, { gfm: true }),
        size: document.stat.size,
        modifiedAt: document.stat.mtime.toISOString(),
        root,
        favorite: favorites.has(key),
        tags: extractTags(document.content),
        accessCount: 0,
        lastAccessed: null
      });
    } catch (error) {
      return routeError(res, error);
    }
  });

  router.get('/search', (req, res) => {
    const { q, root } = req.query;
    if (!q || typeof q !== 'string' || !q.trim()) {
      return sendError(res, 400, 'invalid_parameter', '검색어가 필요합니다.');
    }
    if (root && !isValidRoot(root)) {
      return sendError(res, 403, 'invalid_root', '허용되지 않은 루트 디렉터리입니다.');
    }
    if (q.length > 200) {
      return sendError(res, 400, 'invalid_parameter', '검색어는 200자 이하여야 합니다.');
    }
    const results = [];
    const roots = root ? [root] : ROOT_KEYS;
    roots.forEach(rootKey => scanContent(rootKey, q.trim(), results));
    results.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path, 'ko'));
    return res.json({ query: q.trim(), root, results: results.slice(0, 20), total: results.length });
  });

  router.get('/tags', (req, res) => {
    const tagIndex = new Map();
    ROOT_KEYS.forEach(rootKey => {
      const rootPath = ROOTS[rootKey];
      if (!fs.existsSync(rootPath)) return;
      listMarkdown(rootPath, rootPath, rootKey).slice(0, MAX_SEARCH_RESULTS).forEach(item => {
        try {
          const content = fs.readFileSync(path.join(rootPath, item.path), 'utf8');
          extractTags(content).forEach(tag => {
            if (!tagIndex.has(tag)) tagIndex.set(tag, new Set());
            tagIndex.get(tag).add(`${rootKey}|${item.path}`);
          });
        } catch (e) {
          // 태그 인덱싱 실패 문서는 건너뛴다.
        }
      });
    });
    const tags = [...tagIndex.entries()]
      .map(([tag, documents]) => ({ tag, count: documents.size }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'));
    return res.json({ tags, total: tags.length });
  });

  router.get('/tags/:tag', (req, res) => {
    const tag = String(req.params.tag || '');
    if (!/^[\w가-힣-]{1,50}$/u.test(tag)) {
      return sendError(res, 400, 'invalid_parameter', '태그 이름이 올바르지 않습니다.');
    }
    const items = [];
    ROOT_KEYS.forEach(rootKey => {
      const rootPath = ROOTS[rootKey];
      if (!fs.existsSync(rootPath)) return;
      listMarkdown(rootPath, rootPath, rootKey).forEach(item => {
        try {
          const content = fs.readFileSync(path.join(rootPath, item.path), 'utf8');
          if (extractTags(content).includes(tag)) items.push(item);
        } catch (e) {
          // 읽기 실패 문서는 제외한다.
        }
      });
    });
    return res.json({ tag, items, total: items.length });
  });

  router.get('/recent', (req, res) => {
    const items = recent.slice(0, 10);
    res.json({ items, total: items.length });
  });

  router.post('/recent', (req, res) => {
    const { root, path: filePath } = req.body || {};
    try {
      const { resolved } = resolveExisting(root, filePath);
      const key = `${root}|${filePath}`;
      const existing = recent.findIndex(item => item.key === key);
      if (existing !== -1) recent.splice(existing, 1);
      const entry = {
        key,
        root,
        path: filePath,
        name: path.basename(resolved),
        type: fs.statSync(resolved).isDirectory() ? 'directory' : 'file',
        accessedAt: new Date().toISOString()
      };
      recent.unshift(entry);
      if (recent.length > 50) recent.length = 50;
      const safeEntry = { ...entry };
      delete safeEntry.key;
      res.json({ recorded: safeEntry, recent: recent.slice(0, 10).map(item => {
        const copy = { ...item };
        delete copy.key;
        return copy;
      }) });
    } catch (error) {
      routeError(res, error);
    }
  });

  router.get('/favorites', (req, res) => {
    const items = [];
    favorites.forEach(key => {
      const [root, ...parts] = key.split('|');
      const filePath = parts.join('|');
      try {
        const { resolved } = resolveExisting(root, filePath);
        const stat = fs.statSync(resolved);
        items.push({ root, path: filePath, name: path.basename(resolved), type: 'file', size: stat.size, modifiedAt: stat.mtime.toISOString() });
      } catch (e) {
        favorites.delete(key);
      }
    });
    res.json({ items, total: items.length });
  });

  router.post('/favorites', (req, res) => {
    const { root, path: filePath } = req.body || {};
    try {
      resolveExisting(root, filePath);
      const key = `${root}|${filePath}`;
      const favorited = !favorites.has(key);
      if (favorited) favorites.add(key);
      else favorites.delete(key);
      res.json({ favorited, path: filePath, root });
    } catch (error) {
      routeError(res, error);
    }
  });

  return router;
}

module.exports = { createDocumentRouter, extractTags, listMarkdown, resolveExisting };
