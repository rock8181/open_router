/* OpenRouter Document Viewer — API: health check */
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
};
