const path = require('path');

const config = {
  port: Number(process.env.PORT) || 5001,
  host: process.env.HOST || '127.0.0.1',
  collectCron: process.env.COLLECT_CRON || '0 */6 * * *',
  adminToken: process.env.ADMIN_TOKEN || '',
  llmModel: process.env.LLM_MODEL || '',
  serpQuery: process.env.SERP_QUERY || 'AI technology',
  maxItems: Number(process.env.MAX_ITEMS) || 5000,
  dataFile: path.resolve(__dirname, '../data/items.json')
};

module.exports = config;
