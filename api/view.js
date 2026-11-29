import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  const { root, file } = req.query;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!file) {
    return res.status(400).json({ error: 'invalid_parameter', message: '파일 경로가 필요합니다.', details: { file } });
  }

  try {
    // 정적 문서 경로: public/docs/<root>/<file>
    const filePath = path.join(process.cwd(), 'public', 'docs', root, file);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'not_found', message: '파일을 찾을 수 없습니다.', details: { root, file } });
    }

    const stat = fs.statSync(filePath);
    const content = fs.readFileSync(filePath, 'utf-8');

    return res.status(200).json({
      path: file,
      name: path.basename(filePath),
      content,
      size: Buffer.byteLength(content, 'utf-8'),
      modifiedAt: stat.mtime.toISOString(),
      root
    });
  } catch (e) {
    return res.status(500).json({ error: 'internal_server_error', message: e.message });
  }
}
