#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULTS = {
  data: path.join(ROOT, 'data', 'documents.json'),
  src: path.join(ROOT, 'site', 'index.html')
};

const START_MARKER = '<!-- DOCS_ROWS_START -->';
const END_MARKER = '<!-- DOCS_ROWS_END -->';
const ROW_COUNT = 50;
const ROW_INDENT = ' '.repeat(16);
const FALLBACK_REPLY = '<a class="reply_numbox" href="#"><span class="reply_num">[0]</span></a>';

function fail(message) {
  console.error('[오류] ' + message);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { data: DEFAULTS.data, src: DEFAULTS.src, out: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--data' || arg === '--src' || arg === '--out') {
      const value = argv[++i];
      if (!value) fail(arg + ' 옵션에 파일 경로가 필요합니다.');
      if (arg === '--data') opts.data = path.resolve(value);
      else if (arg === '--src') opts.src = path.resolve(value);
      else opts.out = path.resolve(value);
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      fail('알 수 없는 인자: ' + arg + ' (사용법: --data, --src, --out)');
    }
  }
  return opts;
}

function readText(file, label) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (err) {
    fail(label + ' 파일을 읽을 수 없습니다: ' + file + '\n       ' + err.message);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function oneLine(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function hash32(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function formatDate(value) {
  const raw = String(value || '');
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (iso) return iso[1].slice(2) + '/' + iso[2] + '/' + iso[3];
  const time = Date.parse(raw);
  if (!isNaN(time)) {
    const d = new Date(time);
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return String(d.getUTCFullYear()).slice(2) + '/' + pad(d.getUTCMonth() + 1) + '/' + pad(d.getUTCDate());
  }
  return '00/00/00';
}

function formatFetchedAt(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(value || ''));
  if (!m) return { short: '00/00/00', full: '' };
  return {
    short: m[1].slice(2) + '/' + m[2] + '/' + m[3],
    full: m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] + ':' + (m[6] || '00')
  };
}

function timeValue(value) {
  const t = Date.parse(String(value || ''));
  return isNaN(t) ? 0 : t;
}

function sortDocuments(documents) {
  return documents.slice().sort(function (a, b) {
    const diff = timeValue(b.updatedAt) - timeValue(a.updatedAt);
    if (diff) return diff;
    const pa = String(a.path || '');
    const pb = String(b.path || '');
    return pa < pb ? -1 : pa > pb ? 1 : 0;
  });
}

function pick(list, index) {
  return list[index % list.length];
}

function docTitle(doc) {
  return escapeHtml(oneLine(doc.title) || '(제목 없음)');
}

function docRoot(doc) {
  return escapeHtml(oneLine(doc.root) || 'doc');
}

function rootCount(data, documents) {
  const roots = data.roots;
  if (Array.isArray(roots)) return roots.length;
  if (roots && typeof roots === 'object') return Object.keys(roots).length;
  const seen = {};
  documents.forEach(function (doc) { seen[String(doc.root || '')] = true; });
  return Object.keys(seen).length;
}

function extractTemplate(html) {
  const rows = html.match(/<tr class="ub-content us-post">[\s\S]*?<\/tr>/g) || [];
  if (!rows.length) fail('us-post 행 템플릿을 찾을 수 없습니다. (site/index.html 마커 구간 확인)');
  let base = rows[0];
  if (!/<a class="reply_numbox"/.test(base)) {
    const replyRow = rows.filter(function (row) { return /<a class="reply_numbox"/.test(row); })[0];
    const replyMatch = replyRow ? /<a class="reply_numbox"[\s\S]*?<\/a>/.exec(replyRow) : null;
    const reply = replyMatch ? replyMatch[0] : FALLBACK_REPLY;
    base = base.replace(/(<\/a>)(\s*)(<\/td>)/, function (_, closeA, ws, closeTd) {
      return closeA + '\n' + reply + ws + closeTd;
    });
  }
  return base;
}

function renderRow(template, doc, num) {
  const root = docRoot(doc);
  const title = docTitle(doc);
  const tags = Array.isArray(doc.tags) ? doc.tags : [];
  const docPath = String(doc.path || '');
  const view = 100 + (hash32(docPath) % 9900);
  const recommend = tags.length * 2 + (hash32(docPath + '#recommend') % 5);

  let row = template;

  row = row.replace(/(<td class="gall_num">)[\s\S]*?(<\/td>)/, function (_, open, close) {
    return open + num + close;
  });

  row = row.replace(/(<a href="#"><em class="icon_img icon_txt"><\/em>)[\s\S]*?(<\/a>)/, function (_, open, close) {
    return open + '<span class="gall_subject">' + root + '</span>' + title + close;
  });

  if (tags.length) {
    row = row.replace(/(<span class="reply_num">)\[\d*\](<\/span>)/, function (_, open, close) {
      return open + '[' + tags.length + ']' + close;
    });
  } else {
    row = row.replace(/\s*<a class="reply_numbox"[\s\S]*?<\/a>/, '');
  }

  row = row.replace(/<div class="addbox">[\s\S]*?<\/div>/, function () {
    return '<div class="addbox"><span class="nickname"><em>' + root + '</em></span></div>';
  });

  row = row.replace(/<td class="gall_date"[^>]*>[\s\S]*?<\/td>/, function () {
    return '<td class="gall_date">' + formatDate(doc.updatedAt) + '</td>';
  });

  row = row.replace(/(<td class="gall_count">)[\s\S]*?(<\/td>)/, function (_, open, close) {
    return open + view + close;
  });

  row = row.replace(/(<td class="gall_recommend">)[\s\S]*?(<\/td>)/, function (_, open, close) {
    return open + recommend + close;
  });

  return row;
}

function reindent(row, indent, newline) {
  const out = [];
  row.split(/\r?\n/).forEach(function (line) {
    const text = line.trim();
    if (!text) return;
    let depth = 2;
    if (/^<\/?tr\b/.test(text)) depth = 0;
    else if (/^<\/?td\b/.test(text)) depth = 1;
    out.push(indent + '  '.repeat(depth) + text);
  });
  return out.join(newline);
}

function replaceRows(html, rowsBlock) {
  const start = html.indexOf(START_MARKER);
  const end = html.indexOf(END_MARKER);
  if (start === -1) fail(START_MARKER + ' 마커를 찾을 수 없습니다.');
  if (end === -1) fail(END_MARKER + ' 마커를 찾을 수 없습니다.');
  if (end < start) fail(END_MARKER + '가 ' + START_MARKER + '보다 앞에 있습니다.');
  const newline = html.indexOf('\r\n') !== -1 ? '\r\n' : '\n';
  const lineStart = html.lastIndexOf('\n', end - 1) + 1;
  let indent = html.slice(lineStart, end);
  if (/\S/.test(indent)) indent = '';
  const before = html.slice(0, start + START_MARKER.length);
  const after = html.slice(end);
  return before + newline + rowsBlock + newline + indent + after;
}

function replaceSection(html, name, render) {
  const startMarker = '<!-- DOCS_' + name + '_START -->';
  const endMarker = '<!-- DOCS_' + name + '_END -->';
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start === -1) fail(startMarker + ' 마커를 찾을 수 없습니다.');
  if (end === -1) fail(endMarker + ' 마커를 찾을 수 없습니다.');
  if (end < start) fail(endMarker + '가 ' + startMarker + '보다 앞에 있습니다.');
  const inner = html.slice(start + startMarker.length, end);
  return html.slice(0, start + startMarker.length) + render(inner) + html.slice(end);
}

function renderConceptList(inner, ctx) {
  let i = 0;
  return inner.replace(/<li><a href="#">[\s\S]*?<\/a><span class="writer">[\s\S]*?<\/span><\/li>/g, function () {
    const doc = pick(ctx.sorted, i);
    i++;
    return '<li><a href="#">' + docTitle(doc) + '</a><span class="writer">' + docRoot(doc) + '</span></li>';
  });
}

function renderConceptImg(inner, ctx) {
  const doc = pick(ctx.sorted, 10);
  let out = inner.replace(/(<strong><a href="#">)[\s\S]*?(<\/a><\/strong>)/, function (_, open, close) {
    return open + docTitle(doc) + close;
  });
  out = out.replace(/(<a href="#">- )[\s\S]*?(<\/a>)/, function (_, open, close) {
    return open + docRoot(doc) + close;
  });
  return out.replace(/(<span class="writer_info"><b>작성자<\/b> : )[\s\S]*?(<\/span>)/, function (_, open, close) {
    return open + docRoot(doc) + close;
  });
}

function renderSurveyDate(inner, ctx) {
  return ctx.fetched.short;
}

function renderNotice(inner, ctx) {
  const count = ctx.documents.length;
  let out = inner.replace(/(<span class="reply_num">)\[\d*\](<\/span>)/, function (_, open, close) {
    return open + '[' + count + ']' + close;
  });
  out = out.replace(/<td class="gall_date"[^>]*>[\s\S]*?<\/td>/, function () {
    return '<td class="gall_date" title="' + ctx.fetched.full + '">' + ctx.fetched.short + '</td>';
  });
  out = out.replace(/(<td class="gall_count">)[\s\S]*?(<\/td>)/, function (_, open, close) {
    return open + count + close;
  });
  return out.replace(/(<td class="gall_recommend">)[\s\S]*?(<\/td>)/, function (_, open, close) {
    return open + ctx.rootCount + close;
  });
}

function replaceSimpleList(inner, docs, offset) {
  let i = 0;
  return inner.replace(/<li><a href="#">[\s\S]*?<\/a><\/li>/g, function () {
    const doc = pick(docs, offset + i);
    i++;
    return '<li><a href="#">' + docTitle(doc) + '</a></li>';
  });
}

function renderTimebest(inner, ctx) {
  const head = pick(ctx.sorted, 11);
  const out = inner.replace(/<strong>[\s\S]*?<\/strong>/, function () {
    return '<strong>' + docTitle(head) + '</strong>';
  });
  return replaceSimpleList(out, ctx.sorted, 12);
}

function renderDcmedia(inner, ctx) {
  const head = pick(ctx.sorted, 17);
  const out = inner.replace(/<strong>[\s\S]*?<\/strong>/, function () {
    return '<strong>' + docTitle(head) + '</strong>';
  });
  return replaceSimpleList(out, ctx.sorted, 18);
}

function renderRecommend(inner, ctx) {
  const out = inner.replace(/(<span class="sub">\[<em>)[\s\S]*?(<\/em>\])/, function (_, open, close) {
    return open + 'documents' + close;
  });
  return replaceSimpleList(out, ctx.sorted, 21);
}

const SECTIONS = [
  ['CONCEPT_LIST', renderConceptList],
  ['CONCEPT_IMG', renderConceptImg],
  ['SURVEY_DATE', renderSurveyDate],
  ['NOTICE', renderNotice],
  ['TIMEBEST', renderTimebest],
  ['DCMEDIA', renderDcmedia],
  ['RECOMMEND', renderRecommend]
];

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('사용법: node build-rows.js [--data path] [--src path] [--out path]');
    console.log('  --data  문서 스냅샷 JSON (기본: ' + DEFAULTS.data + ')');
    console.log('  --src   원본 HTML (기본: ' + DEFAULTS.src + ')');
    console.log('  --out   출력 경로 (기본: --src 덮어쓰기)');
    return;
  }

  const dataText = readText(opts.data, '문서 데이터');
  let data;
  try {
    data = JSON.parse(dataText);
  } catch (err) {
    fail('JSON 파싱 실패 (' + opts.data + '): ' + err.message);
  }
  const documents = Array.isArray(data.documents) ? data.documents : [];
  if (!documents.length) fail('documents 배열이 비어 있습니다: ' + opts.data);

  const sorted = sortDocuments(documents);
  const html = readText(opts.src, 'HTML');
  const template = extractTemplate(html);
  const newline = html.indexOf('\r\n') !== -1 ? '\r\n' : '\n';

  const rows = [];
  for (let i = 0; i < ROW_COUNT; i++) {
    const doc = pick(sorted, i);
    rows.push(reindent(renderRow(template, doc, ROW_COUNT - i), ROW_INDENT, newline));
  }

  let output = replaceRows(html, rows.join(newline));

  const ctx = {
    documents,
    sorted,
    fetched: formatFetchedAt(data.fetchedAt),
    rootCount: rootCount(data, documents)
  };
  SECTIONS.forEach(function (section) {
    output = replaceSection(output, section[0], function (inner) {
      return section[1](inner, ctx);
    });
  });

  const outPath = opts.out || opts.src;
  fs.writeFileSync(outPath, output, 'utf8');

  console.log('생성 완료: ' + rows.length + '행 + ' + SECTIONS.length + '개 섹션 -> ' + outPath);
  console.log('데이터: ' + documents.length + '건, 루트 ' + ctx.rootCount + '개 (' + opts.data + ')');
  console.log('첫 행: ' + (oneLine(sorted[0].title) || '(제목 없음)') + ' [' + (oneLine(sorted[0].root) || 'doc') + ']');
}

main();
