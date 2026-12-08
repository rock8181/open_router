const cron = require('node-cron');

function startScheduler(collector, expression) {
  if (!expression || String(expression).toLowerCase() === 'off') return null;
  if (!cron.validate(String(expression))) {
    throw new Error(`유효하지 않은 cron 표현식: ${expression}`);
  }
  return cron.schedule(String(expression), () => {
    collector.run()
      .then(result => console.log('[cron] 수집 완료', JSON.stringify(result.results)))
      .catch(err => console.error('[cron] 수집 실패:', err.message));
  });
}

module.exports = { startScheduler };
