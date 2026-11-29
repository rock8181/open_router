import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  const { root, dir = '' } = req.query;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const dataPath = path.join(process.cwd(), 'public', 'api-documents-' + root + '-.json');
    if (!fs.existsSync(dataPath)) {
      return res.status(404).json({ error: 'not_found', message: '문서 루트를 찾을 수 없습니다.', details: { root } });
    }

    const allItems = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

    // dir 필터링
    let items = allItems;
    if (dir && dir !== '') {
      const dirPrefix = dir + '/';
      items = allItems.filter(item => item.path.startsWith(dirPrefix) && !item.path.substring(dirPrefix.length).includes('/'));
    }

    return res.status(200).json({ root, dir, items });
  } catch (e) {
    return res.status(500).json({ error: 'internal_server_error', message: e.message });
  }
}
