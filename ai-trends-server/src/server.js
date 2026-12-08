const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const config = require('./config');
const { createApp } = require('./app');
const { startScheduler } = require('./scheduler');

const app = createApp();

if (require.main === module) {
  app.listen(config.port, config.host, () => {
    console.log(`ai-trends-server running at http://${config.host}:${config.port}`);
    const task = startScheduler(app.locals.collector, config.collectCron);
    console.log(task ? `[cron] 수집 스케줄 활성화 (${config.collectCron})` : '[cron] 수집 스케줄 비활성화');
  });
}

module.exports = app;
