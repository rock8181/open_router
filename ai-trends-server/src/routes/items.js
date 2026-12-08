const express = require('express');

function parseInteger(value, fallback) {
  if (value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isInteger(num) ? num : NaN;
}

function createItemsRouter({ store }) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const limit = parseInteger(req.query.limit, 20);
    const offset = parseInteger(req.query.offset, 0);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: { code: 'invalid_limit', message: 'limit은 1~100 사이 정수여야 합니다.' } });
    }
    if (!Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({ error: { code: 'invalid_offset', message: 'offset은 0 이상 정수여야 합니다.' } });
    }
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const source = typeof req.query.source === 'string' ? req.query.source.slice(0, 40) : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.slice(0, 40) : '';
    res.json(store.list({ q, source, tag, limit, offset }));
  });

  router.get('/:id', (req, res) => {
    const item = store.get(String(req.params.id));
    if (!item) {
      return res.status(404).json({ error: { code: 'not_found', message: '아이템을 찾을 수 없습니다.' } });
    }
    res.json(item);
  });

  return router;
}

module.exports = { createItemsRouter };
