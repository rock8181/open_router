const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.NVIDIA_DOCS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ndvia-test-'));

const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert');
const docManager = require('../src/doc-manager');
const DOC_DIR = process.env.NVIDIA_DOCS_DIR;

beforeEach(() => {
  fs.rmSync(DOC_DIR, { recursive: true, force: true });
  fs.mkdirSync(DOC_DIR, { recursive: true });
});

after(() => {
  fs.rmSync(DOC_DIR, { recursive: true, force: true });
});

test('saveDoc — 파일이 생성되고 마크다운에 제목/출처/요약 포함', () => {
  const result = docManager.saveDoc({
    title: 'Test Doc',
    url: 'https://example.com/article',
    source: 'nvidia-blog',
    summary: 'This is a summary.',
    content: 'Full content here.',
    publishedDate: '2026-12-01'
  });

  assert.ok(result.filename.endsWith('.md'));
  assert.ok(fs.existsSync(result.path));
  assert.strictEqual(result.title, 'Test Doc');
  assert.ok(result.size > 0);

  const md = fs.readFileSync(result.path, 'utf-8');
  assert.match(md, /^# Test Doc/m);
  assert.match(md, /- 출처: https:\/\/example\.com\/article/);
  assert.match(md, /- 소스: nvidia-blog/);
  assert.match(md, /- 수집일: \d{4}-\d{2}-\d{2}T/);
  assert.match(md, /- 발행일: 2026-12-01/);
  assert.match(md, /## 요약\nThis is a summary\./);
  assert.match(md, /## 원문\nFull content here\./);
});

test('saveDoc — content 없으면 "원문 링크 참조" 삽입', () => {
  const result = docManager.saveDoc({ title: 'NoContent', summary: 's' });
  const md = fs.readFileSync(result.path, 'utf-8');
  assert.match(md, /## 원문\n원문 링크 참조/);
});

test('saveDoc — HTML 엔티티 제목은 디코딩되어 파일명/내용에 반영', () => {
  const result = docManager.saveDoc({
    title: 'A &amp; B &#8212; C',
    summary: 'entities'
  });

  assert.strictEqual(result.title, 'A & B — C');
  assert.ok(result.filename.includes('A & B — C'));
  const md = fs.readFileSync(result.path, 'utf-8');
  assert.match(md, /^# A & B — C/m);
});

test('saveDoc — 파일명 금지 문자가 제거됨', () => {
  const result = docManager.saveDoc({
    title: 'a/b\\c:d*e?f"g<h>i|j',
    summary: 'forbidden chars'
  });

  const forbidden = /[\\/:*?"<>|]/;
  const base = result.filename.replace(/\.md$/, '');
  assert.ok(!forbidden.test(base), `filename contains forbidden char: ${result.filename}`);
  assert.ok(result.filename.endsWith('.md'));
});

test('listDocs — 최신순 정렬, title/summary 파싱', () => {
  const a = docManager.saveDoc({ title: 'Doc A', summary: 'summary A' });
  const b = docManager.saveDoc({ title: 'Doc B', summary: 'summary B' });
  const c = docManager.saveDoc({ title: 'Doc C', summary: 'summary C' });

  const old = new Date('2020-01-01T00:00:00Z');
  const mid = new Date('2023-06-15T00:00:00Z');
  const recent = new Date('2026-12-01T00:00:00Z');
  fs.utimesSync(a.path, old, old);
  fs.utimesSync(b.path, mid, mid);
  fs.utimesSync(c.path, recent, recent);

  const docs = docManager.listDocs();
  assert.strictEqual(docs.length, 3);
  assert.strictEqual(docs[0].title, 'Doc C');
  assert.strictEqual(docs[1].title, 'Doc B');
  assert.strictEqual(docs[2].title, 'Doc A');

  assert.strictEqual(docs[0].summary, 'summary C');
  assert.strictEqual(docs[1].summary, 'summary B');
  assert.strictEqual(docs[2].summary, 'summary A');

  for (const doc of docs) {
    assert.ok(doc.filename.endsWith('.md'));
    assert.ok(typeof doc.size === 'number' && doc.size > 0);
    assert.ok(!Number.isNaN(Date.parse(doc.modifiedAt)));
    assert.ok(path.isAbsolute(doc.path));
  }
});

test('readDoc — 존재하는 파일 읽기 성공', () => {
  const saved = docManager.saveDoc({ title: 'Readable', summary: 'read me' });
  const content = docManager.readDoc(saved.filename);
  assert.ok(typeof content === 'string');
  assert.match(content, /# Readable/);
  assert.match(content, /read me/);
});

test('readDoc — 경로 탐색(../outside.md) → null', () => {
  assert.strictEqual(docManager.readDoc('../outside.md'), null);
  assert.strictEqual(docManager.readDoc('..\\outside.md'), null);
  assert.strictEqual(docManager.readDoc('sub/dir/file.md'), null);
});

test('deleteDoc — 경로 탐색(../../etc/passwd) → false, 파일 삭제 안 됨', () => {
  const sentinel = path.join(path.dirname(DOC_DIR), 'sentinel-outside.md');
  fs.writeFileSync(sentinel, 'do not delete', 'utf-8');
  try {
    assert.strictEqual(docManager.deleteDoc('../../etc/passwd'), false);
    assert.strictEqual(docManager.deleteDoc('../sentinel-outside.md'), false);
    assert.strictEqual(fs.existsSync(sentinel), true);
  } finally {
    fs.rmSync(sentinel, { force: true });
  }
});

test('readDoc/deleteDoc — .txt 확장자 → null/false', () => {
  const txtPath = path.join(DOC_DIR, 'note.txt');
  fs.writeFileSync(txtPath, 'plain text', 'utf-8');

  assert.strictEqual(docManager.readDoc('note.txt'), null);
  assert.strictEqual(docManager.deleteDoc('note.txt'), false);
  assert.ok(fs.existsSync(txtPath));
});

test('readDoc — 존재하지 않는 파일 → null', () => {
  assert.strictEqual(docManager.readDoc('does-not-exist.md'), null);
});

test('deleteDoc — 존재하는 파일 삭제 성공', () => {
  const saved = docManager.saveDoc({ title: 'ToDelete', summary: 'bye' });
  assert.strictEqual(docManager.deleteDoc(saved.filename), true);
  assert.strictEqual(fs.existsSync(saved.path), false);
  assert.strictEqual(docManager.deleteDoc(saved.filename), false);
});

test('sanitizeFilename — 결과에 금지 문자가 없음', () => {
  const input = 'a/b\\c:d*e?f"g<h>i|j   and   spaces...';
  const out = docManager.sanitizeFilename(input);
  assert.ok(!/[\\/:*?"<>|]/.test(out), `forbidden char in: ${out}`);
  assert.ok(!/\s{2,}/.test(out), `double spaces in: ${out}`);
  assert.ok(!/[. ]$/.test(out), `trailing dot/space in: ${out}`);
  assert.ok(out.length <= 100);
  assert.strictEqual(docManager.sanitizeFilename('A &amp; B'), 'A & B');
  assert.strictEqual(docManager.sanitizeFilename('   '), '');
});

test('validateFilename — 유효성 규칙', () => {
  assert.strictEqual(docManager.validateFilename('doc.md'), true);
  assert.strictEqual(docManager.validateFilename(''), false);
  assert.strictEqual(docManager.validateFilename('   '), false);
  assert.strictEqual(docManager.validateFilename('../doc.md'), false);
  assert.strictEqual(docManager.validateFilename('a/b.md'), false);
  assert.strictEqual(docManager.validateFilename('a\\b.md'), false);
  assert.strictEqual(docManager.validateFilename('doc.txt'), false);
  assert.strictEqual(docManager.validateFilename(path.resolve(DOC_DIR, 'abs.md')), false);
  assert.strictEqual(docManager.validateFilename(null), false);
  assert.strictEqual(docManager.validateFilename(123), false);
});
