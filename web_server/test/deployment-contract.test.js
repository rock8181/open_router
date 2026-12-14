const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.join(__dirname, '..', '..');
const vercel = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8'));
const PUBLIC_ROOTS = [
  { label: '배포 public', directory: path.join(REPO_ROOT, 'public') },
  { label: 'web_server public', directory: path.join(REPO_ROOT, 'web_server', 'public') }
];

function listEntries(directory) {
  const entries = [];

  function visit(current, prefix) {
    const children = fs.readdirSync(current, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const child of children) {
      const relative = path.join(prefix, child.name);
      const absolute = path.join(current, child.name);
      entries.push({ absolute, relative, dirent: child });
      if (child.isDirectory()) visit(absolute, relative);
    }
  }

  visit(directory, '');
  return entries;
}

function isSecretCopy(relativePath) {
  return relativePath.split(path.sep).some((segment) => {
    const name = segment.toLowerCase();
    return name === '.env' || name.startsWith('.env.') || name === '.mcp' || name.startsWith('.mcp.');
  });
}

function localAssetReferences(source) {
  const references = [];
  const tags = source.match(/<(?:script|link|img)\b[^>]*>/gi) || [];

  for (const tag of tags) {
    const attribute = tag.match(/\s(?:src|href)\s*=\s*(?:["']([^"']*)["']|([^\s>]+))/i);
    if (!attribute) continue;
    const reference = (attribute[1] || attribute[2] || '').trim();
    if (!reference || reference.startsWith('#') || reference.startsWith('//')) continue;
    if (/^[a-z][a-z\d+.-]*:/i.test(reference)) continue;
    if (reference.includes('${') || reference.includes('{{')) continue;
    references.push(reference);
  }

  return references;
}

function resolveAsset(publicDirectory, htmlFile, reference) {
  const withoutQuery = reference.split(/[?#]/)[0];
  let decoded;
  try {
    decoded = decodeURIComponent(withoutQuery);
  } catch {
    decoded = withoutQuery;
  }

  return decoded.startsWith('/')
    ? path.resolve(publicDirectory, `.${decoded}`)
    : path.resolve(path.dirname(htmlFile), decoded);
}

test('vercel.json — 문서 뷰어, API, 히어로 라우트를 유지한다', () => {
  const routes = Array.isArray(vercel.routes) ? vercel.routes : [];
  const root = routes.find((route) => route.src === '/');
  const api = routes.find((route) => route.src === '/api/(.*)');
  const assets = routes.find((route) => route.src === '/(.+\\.(html|css|js|json|md|ico|png|jpg|jpeg|webp|svg|woff2))');

  assert.ok(root, '/ 라우트가 필요합니다');
  assert.strictEqual(root.status, 302);
  assert.strictEqual(root.headers && root.headers.location, '/hub.html');
  assert.ok(api, '/api/(.*) 라우트가 필요합니다');
  assert.strictEqual(api.dest, '/api/$1');
  assert.ok(assets, '정적 자산 catch-all 라우트가 필요합니다');
  assert.strictEqual(assets.dest, '/public/$1');
  assert.ok(routes.indexOf(api) < routes.indexOf(assets), 'API 라우트가 정적 라우트보다 먼저 와야 합니다');

  const builds = Array.isArray(vercel.builds) ? vercel.builds : [];
  assert.ok(builds.some((build) => build.src === 'public/**' && build.use === '@vercel/static'));
  assert.ok(builds.some((build) => build.src === 'api/*.js' && build.use === '@vercel/node'));
  assert.ok(fs.statSync(path.join(REPO_ROOT, 'web_server', 'src', 'server.js')).isFile());
});

test('배포 진입점과 핵심 정적 자산이 존재한다', () => {
  for (const relative of ['index.html', 'app.js', 'style.css', 'hero.html', 'hero.js', 'hero.css']) {
    const absolute = path.join(REPO_ROOT, 'public', relative);
    assert.ok(fs.statSync(absolute).isFile(), `배포 자산 누락: public/${relative}`);
  }
});

for (const { label, directory } of PUBLIC_ROOTS) {
  test(`${label} — HTML의 로컬 스크립트·스타일·이미지 참조가 존재한다`, () => {
    const htmlFiles = listEntries(directory)
      .filter((entry) => entry.dirent.isFile() && entry.absolute.toLowerCase().endsWith('.html'));
    const missing = [];
    const escaping = [];

    for (const htmlFile of htmlFiles) {
      const source = fs.readFileSync(htmlFile.absolute, 'utf8');
      for (const reference of localAssetReferences(source)) {
        const resolved = resolveAsset(directory, htmlFile.absolute, reference);
        const relative = path.relative(directory, resolved);
        if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
          escaping.push(`${htmlFile.relative}: ${reference}`);
        } else if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
          missing.push(`${htmlFile.relative}: ${reference}`);
        }
      }
    }

    assert.deepEqual(escaping, [], `public 외부를 참조하는 자산: ${escaping.join(', ')}`);
    assert.deepEqual(missing, [], `존재하지 않는 정적 자산: ${missing.join(', ')}`);
  });

  test(`${label} — .env/.mcp 비밀파일 배포 사본이 없다`, () => {
    const secretCopies = listEntries(directory)
      .filter((entry) => isSecretCopy(entry.relative))
      .map((entry) => entry.relative);

    assert.deepEqual(secretCopies, [], `public에 비밀파일이 포함되어서는 안 됩니다: ${secretCopies.join(', ')}`);
  });
}
