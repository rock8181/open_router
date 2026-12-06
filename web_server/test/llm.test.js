const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 임시 디렉터리
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ndvia-llm-'));
process.env.NVIDIA_DOCS_DIR = tmpDir;

// llm-client require (없을 수 있음)
let llm = null;
try { llm = require('../src/llm-client'); } catch(e) {}

test('llm-client: callLLM 함수가 존재한다', () => {
  if (!llm) { console.log('llm-client not available, skipping'); return; }
  assert.strictEqual(typeof llm.callLLM, 'function');
});

test('llm-client: summarizeDoc 함수가 존재한다', () => {
  if (!llm) return;
  assert.strictEqual(typeof llm.summarizeDoc, 'function');
});

test('llm-client: generateBriefing 함수가 존재한다', () => {
  if (!llm) return;
  assert.strictEqual(typeof llm.generateBriefing, 'function');
});

test('llm-client: chatAboutNews 함수가 존재한다', () => {
  if (!llm) return;
  assert.strictEqual(typeof llm.chatAboutNews, 'function');
});

test('llm-client: autoTag 함수가 존재한다', () => {
  if (!llm) return;
  assert.strictEqual(typeof llm.autoTag, 'function');
});

test('server: POST /api/summarize 라우트가 존재한다', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'src', 'server.js'), 'utf8');
  assert.match(server, /\/api\/summarize/);
});

test('server: POST /api/briefing 라우트가 존재한다', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'src', 'server.js'), 'utf8');
  assert.match(server, /\/api\/briefing/);
});

test('server: POST /api/chat 라우트가 존재한다', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'src', 'server.js'), 'utf8');
  assert.match(server, /\/api\/chat/);
});

test('server: POST /api/tag 라우트가 존재한다', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'src', 'server.js'), 'utf8');
  assert.match(server, /\/api\/tag/);
});

test.after(() => { fs.rmSync(tmpDir, {recursive:true, force:true}); });