#!/usr/bin/env node
'use strict';

/*
 * DCInside 갤러리 리스트 클론 유사도 검증기
 * - 외부 패키지 없이 HTML을 정규식/토크나이저로 파싱한다.
 * - 점수 = 구간 커버리지 30 + 구조 일치 30 + 디자인 토큰 40
 * - 사용: node compare.js [--json] [--original path] [--clone path] [--tokens path]
 */

const fs = require('fs');
const path = require('path');

const THRESHOLD = 85;
const MAX = { sections: 30, structure: 30, tokens: 40 };

const DEFAULTS = {
  original: path.resolve(__dirname, '..', 'original', 'snapshot.html'),
  clone: path.resolve(__dirname, '..', 'site', 'index.html'),
  tokens: path.resolve(__dirname, '..', 'spec', 'design-tokens.json')
};

const SECTIONS = [
  { key: 'header', label: '헤더 (로고/검색)', selectors: ['dchead', 'dcheader'] },
  { key: 'gnb', label: 'GNB 메뉴', selectors: ['gnb_list'] },
  { key: 'visitBar', label: '최근방문/즐겨찾기 바', selectors: ['visit_bookmark', 'newvisit_history'] },
  { key: 'galleryTitle', label: '갤러리 타이틀', selectors: ['page_head'] },
  { key: 'issueBox', label: '개념/이슈 박스', selectors: ['issue_wrap', 'issuebox'] },
  { key: 'toolbar', label: '리스트 툴바 (탭/정렬)', selectors: ['list_array_option', 'array_tab'] },
  { key: 'boardList', label: '게시판 리스트 테이블', selectors: ['gall_list'] },
  { key: 'bottomArea', label: '하단 버튼/페이징/검색', selectors: ['bottom_paging_box', 'bottom_search'] },
  { key: 'loginBox', label: '우측 로그인 박스', selectors: ['login_box'] },
  { key: 'contentBoxes', label: '우측 콘텐츠 박스', selectors: ['content_box'] },
  { key: 'footer', label: '푸터', selectors: ['dcfoot'] }
];

const STRUCTURE_METRICS = [
  { key: 'tableRows', label: '게시글 행 수 (<tr>)' },
  { key: 'tableColumns', label: '리스트 컬럼 수 (<th>)' },
  { key: 'categoryTabs', label: '카테고리 탭 수' },
  { key: 'paginationItems', label: '페이징 항목 수' },
  { key: 'gnbItems', label: 'GNB 항목 수' },
  { key: 'sidebarBoxes', label: '우측 사이드바 박스 수' }
];

function parseArgs(argv) {
  const opts = { json: false, original: DEFAULTS.original, clone: DEFAULTS.clone, tokens: DEFAULTS.tokens };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') opts.json = true;
    else if (arg === '--original') opts.original = path.resolve(argv[++i] || '');
    else if (arg === '--clone') opts.clone = path.resolve(argv[++i] || '');
    else if (arg === '--tokens') opts.tokens = path.resolve(argv[++i] || '');
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else {
      console.error('알 수 없는 인자: ' + arg);
      console.error('사용법: node compare.js [--json] [--original path] [--clone path] [--tokens path]');
      process.exit(2);
    }
  }
  return opts;
}

function readText(file, label) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (err) {
    console.error('[오류] ' + label + ' 파일을 읽을 수 없습니다: ' + file);
    console.error('       ' + err.message);
    process.exit(2);
  }
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripComments(html) {
  return String(html).replace(/<!--[\s\S]*?-->/g, '');
}

function countMatches(text, re) {
  const m = String(text).match(re);
  return m ? m.length : 0;
}

function findOpeningTag(html, tag, classPart) {
  const re = new RegExp('<' + tag + '\\b[^>]*>', 'gi');
  let m;
  while ((m = re.exec(html))) {
    if (!classPart) return m;
    const cls = /class\s*=\s*"([^"]*)"/i.exec(m[0]);
    if (cls && cls[1].split(/\s+/).indexOf(classPart) !== -1) return m;
  }
  return null;
}

function balancedSlice(text, startIdx, tag) {
  const re = new RegExp('<' + tag + '\\b[^>]*>|</' + tag + '\\s*>', 'gi');
  re.lastIndex = startIdx;
  let depth = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m[0][1] === '/') depth--;
    else if (!/\/>$/.test(m[0])) depth++;
    if (depth === 0) return text.slice(startIdx, m.index + m[0].length);
  }
  return text.slice(startIdx);
}

function blockByClass(html, tag, cls) {
  const m = findOpeningTag(html, tag, cls);
  return m ? balancedSlice(html, m.index, tag) : '';
}

function hasSelector(html, sel) {
  const s = escapeRe(sel);
  const classRe = /class\s*=\s*"([^"]*)"/gi;
  let m;
  while ((m = classRe.exec(html))) {
    const names = m[1].toLowerCase().split(/\s+/);
    if (names.indexOf(sel.toLowerCase()) !== -1) return true;
  }
  if (new RegExp('id\\s*=\\s*"' + s + '"', 'i').test(html)) return true;
  return new RegExp('<' + s + '\\b', 'i').test(html);
}

function measure(html) {
  const clean = stripComments(html);
  const table = blockByClass(clean, 'table', 'gall_list');
  const tabs = blockByClass(clean, 'div', 'array_tab');
  const gnb = blockByClass(clean, 'ul', 'gnb_list');
  const pagingCounts = [];
  const pagingRe = /<div\b[^>]*class\s*=\s*"[^"]*bottom_paging_box[^"]*"[^>]*>/gi;
  let m;
  while ((m = pagingRe.exec(clean))) {
    const block = balancedSlice(clean, m.index, 'div');
    pagingCounts.push(countMatches(block, /<(?:a|em|span|strong)\b/gi));
  }
  return {
    tableRows: countMatches(table, /<tr\b/gi),
    tableColumns: countMatches(table, /<th\b/gi) || countMatches(table, /<col\b/gi),
    categoryTabs: countMatches(tabs, /<button\b/gi),
    paginationItems: pagingCounts.length ? Math.max.apply(null, pagingCounts) : 0,
    gnbItems: countMatches(gnb, /<li\b/gi),
    sidebarBoxes: countMatches(clean, /class\s*=\s*"[^"]*\bcontent_box\b[^"]*"/gi)
  };
}

function ratio(original, clone) {
  if (original === 0) return clone === 0 ? 1 : 0;
  return Math.min(clone, original) / Math.max(clone, original);
}

function normalizeHex(hex) {
  let h = String(hex).toLowerCase();
  if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  return h;
}

function expandHexes(text) {
  return String(text).replace(/#[0-9a-fA-F]{3,8}\b/g, function (m) { return normalizeHex(m); });
}

function compact(text) {
  return String(text)
    .toLowerCase()
    .replace(/["'`]/g, '')
    .replace(/\+/g, ' ')
    .replace(/\s+/g, '');
}

function evalToken(value, corpus) {
  const raw = String(value);
  const corpusHex = expandHexes(corpus);
  const corpusLower = corpus.toLowerCase();

  const hexes = [];
  raw.replace(/#[0-9a-fA-F]{3,8}\b/g, function (h) {
    const n = normalizeHex(h);
    if (hexes.indexOf(n) === -1) hexes.push(n);
    return h;
  });
  if (hexes.length) {
    const missing = hexes.filter(function (h) { return corpusHex.indexOf(h) === -1; });
    return { checkable: true, ok: missing.length === 0, kind: 'hex', detail: missing.length ? '누락 ' + missing.join(', ') : hexes.join(', ') };
  }

  const pxs = [];
  raw.replace(/\d+(?:\.\d+)?px/g, function (p) {
    if (pxs.indexOf(p) === -1) pxs.push(p);
    return p;
  });
  if (pxs.length) {
    const missing = pxs.filter(function (p) { return corpusLower.indexOf(p) === -1; });
    return { checkable: true, ok: missing.length === 0, kind: 'px', detail: missing.length ? '누락 ' + missing.join(', ') : pxs.join(', ') };
  }

  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const ok = new RegExp('(^|[^0-9])' + trimmed + '([^0-9]|$)').test(corpusLower);
    return { checkable: true, ok: ok, kind: 'weight', detail: trimmed };
  }

  let family = trimmed.split(',')[0]
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\bv?\d+(?:\.\d+)+\b/gi, ' ')
    .replace(/\b\d+\s*\/\s*\d+\b/g, ' ')
    .trim();
  if (!family) return { checkable: false, reason: '빈 값' };
  if (family.length > 80) return { checkable: false, reason: '설명문' };
  const ok = compact(corpus).indexOf(compact(family)) !== -1;
  return { checkable: true, ok: ok, kind: 'text', detail: family };
}

function flattenTokens(obj, prefix, out) {
  if (!obj || typeof obj !== 'object') return;
  Object.keys(obj).forEach(function (key) {
    if (key === '$meta') return;
    const value = obj[key];
    const p = prefix ? prefix + '.' + key : key;
    if (Array.isArray(value)) {
      value.forEach(function (item, i) {
        if (item && typeof item === 'object' && Object.prototype.hasOwnProperty.call(item, 'value')) {
          out.push({ path: p + '[' + i + ']', value: String(item.value) });
        } else {
          flattenTokens(item, p + '[' + i + ']', out);
        }
      });
    } else if (value && typeof value === 'object') {
      if (Object.prototype.hasOwnProperty.call(value, 'value')) out.push({ path: p, value: String(value.value) });
      else flattenTokens(value, p, out);
    }
  });
}

function collectCssFiles(dir, depth, out) {
  if (depth > 4) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    return;
  }
  entries.forEach(function (entry) {
    if (entry.name === 'node_modules' || entry.name === '.git') return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectCssFiles(full, depth + 1, out);
    else if (/\.css$/i.test(entry.name)) out.push(full);
  });
}

function buildCorpus(clonePath, cloneHtml) {
  if (/\.css$/i.test(clonePath)) {
    return { text: cloneHtml, files: [clonePath] };
  }
  const files = [];
  collectCssFiles(path.dirname(clonePath), 0, files);
  let text = cloneHtml;
  files.forEach(function (file) {
    try { text += '\n/* ' + file + ' */\n' + fs.readFileSync(file, 'utf8'); } catch (err) { /* skip */ }
  });
  return { text: text, files: files };
}

function pad(s, n) {
  s = String(s);
  let width = 0;
  for (const ch of s) width += ch.charCodeAt(0) > 0x2e80 ? 2 : 1;
  return s + ' '.repeat(Math.max(0, n - width));
}

function line(char, n) {
  return char.repeat(n);
}

function tableRow(cells, widths) {
  return '| ' + cells.map(function (c, i) { return pad(c, widths[i]); }).join(' | ') + ' |';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('사용법: node compare.js [--json] [--original path] [--clone path] [--tokens path]');
    process.exit(0);
  }

  const originalHtml = stripComments(readText(opts.original, '원본'));
  let cloneHtml;
  try {
    cloneHtml = stripComments(fs.readFileSync(opts.clone, 'utf8'));
  } catch (err) {
    console.error('[대기] 클론 파일이 아직 없습니다: ' + opts.clone);
    console.error('       클론이 생성되면 다시 실행하세요. (exit 2)');
    process.exit(2);
  }

  const sectionItems = SECTIONS.map(function (s) {
    const hit = s.selectors.some(function (sel) { return hasSelector(cloneHtml, sel); });
    return { key: s.key, label: s.label, selectors: s.selectors, pass: hit };
  });
  const sectionHits = sectionItems.filter(function (i) { return i.pass; }).length;
  const sectionScore = sectionHits / sectionItems.length * MAX.sections;

  const originalMetrics = measure(originalHtml);
  const cloneMetrics = measure(cloneHtml);
  const structureItems = STRUCTURE_METRICS.map(function (m) {
    const o = originalMetrics[m.key];
    const c = cloneMetrics[m.key];
    return { key: m.key, label: m.label, original: o, clone: c, ratio: ratio(o, c) };
  });
  const structureScore = structureItems.reduce(function (sum, i) { return sum + i.ratio; }, 0) /
    structureItems.length * MAX.structure;

  let tokenItems = [];
  let tokenSummary = { matched: 0, total: 0, skipped: 0 };
  const tokenText = (function () {
    try { return fs.readFileSync(opts.tokens, 'utf8'); } catch (err) {
      console.error('[경고] 디자인 토큰 파일을 읽을 수 없어 토큰 점수를 0으로 계산합니다: ' + opts.tokens);
      return null;
    }
  })();
  if (tokenText) {
    let tokens;
    try {
      tokens = JSON.parse(tokenText);
    } catch (err) {
      console.error('[경고] design-tokens.json 파싱 실패: ' + err.message);
      tokens = null;
    }
    if (tokens) {
      const flat = [];
      flattenTokens({ colors: tokens.colors, typography: tokens.typography }, '', flat);
      const corpus = buildCorpus(opts.clone, cloneHtml);
      tokenItems = flat.map(function (t) {
        const r = evalToken(t.value, corpus.text);
        return { path: t.path, value: t.value, status: !r.checkable ? 'SKIP' : (r.ok ? 'PASS' : 'FAIL'), kind: r.kind, detail: r.detail || r.reason || '' };
      });
      const checkable = tokenItems.filter(function (t) { return t.status !== 'SKIP'; });
      tokenSummary = {
        matched: checkable.filter(function (t) { return t.status === 'PASS'; }).length,
        total: checkable.length,
        skipped: tokenItems.length - checkable.length
      };
    }
  }
  const tokenScore = tokenSummary.total ? tokenSummary.matched / tokenSummary.total * MAX.tokens : 0;

  const total = sectionScore + structureScore + tokenScore;
  const rounded = Math.round(total * 10) / 10;
  const pass = rounded >= THRESHOLD;

  if (opts.json) {
    const out = {
      original: opts.original,
      clone: opts.clone,
      tokens: opts.tokens,
      threshold: THRESHOLD,
      sections: { score: Math.round(sectionScore * 10) / 10, max: MAX.sections, items: sectionItems },
      structure: { score: Math.round(structureScore * 10) / 10, max: MAX.structure, items: structureItems },
      tokenMatch: { score: Math.round(tokenScore * 10) / 10, max: MAX.tokens, summary: tokenSummary, items: tokenItems },
      total: rounded,
      pass: pass
    };
    console.log(JSON.stringify(out, null, 2));
    process.exit(pass ? 0 : 1);
  }

  const W = 78;
  console.log(line('+', W - 1) + '+');
  console.log('|' + pad(' DCInside 클론 유사도 검증 (compare.js)', W - 2) + '|');
  console.log(line('+', W - 1) + '+');
  console.log(' 원본 : ' + opts.original);
  console.log(' 클론 : ' + opts.clone);
  console.log(' 토큰 : ' + opts.tokens);
  console.log('');

  console.log('[' + '1' + '] 구간 커버리지 (SECTION COVERAGE)  ' +
    (Math.round(sectionScore * 10) / 10) + ' / ' + MAX.sections);
  const widths1 = [26, 6, 8];
  console.log('+' + line('-', widths1[0] + 2) + '+' + line('-', widths1[1] + 2) + '+' + line('-', widths1[2] + 2) + '+');
  console.log(tableRow(['구간', '결과', '배점'], widths1));
  console.log('+' + line('-', widths1[0] + 2) + '+' + line('-', widths1[1] + 2) + '+' + line('-', widths1[2] + 2) + '+');
  sectionItems.forEach(function (item) {
    console.log(tableRow([item.label, item.pass ? 'PASS' : 'FAIL', (MAX.sections / SECTIONS.length).toFixed(1)], widths1));
  });
  console.log('+' + line('-', widths1[0] + 2) + '+' + line('-', widths1[1] + 2) + '+' + line('-', widths1[2] + 2) + '+');
  console.log('');

  console.log('[2] 구조 일치 (STRUCTURE MATCH)  ' + (Math.round(structureScore * 10) / 10) + ' / ' + MAX.structure);
  const widths2 = [28, 9, 9, 8];
  console.log('+' + line('-', widths2[0] + 2) + '+' + line('-', widths2[1] + 2) + '+' + line('-', widths2[2] + 2) + '+' + line('-', widths2[3] + 2) + '+');
  console.log(tableRow(['항목', '원본', '클론', '일치율'], widths2));
  console.log('+' + line('-', widths2[0] + 2) + '+' + line('-', widths2[1] + 2) + '+' + line('-', widths2[2] + 2) + '+' + line('-', widths2[3] + 2) + '+');
  structureItems.forEach(function (item) {
    console.log(tableRow([item.label, item.original, item.clone, (item.ratio * 100).toFixed(0) + '%'], widths2));
  });
  console.log('+' + line('-', widths2[0] + 2) + '+' + line('-', widths2[1] + 2) + '+' + line('-', widths2[2] + 2) + '+' + line('-', widths2[3] + 2) + '+');
  console.log('');

  console.log('[3] 디자인 토큰 일치 (TOKEN MATCH)  ' + (Math.round(tokenScore * 10) / 10) + ' / ' + MAX.tokens);
  console.log('  일치 ' + tokenSummary.matched + ' / ' + tokenSummary.total +
    '  (검사 제외 ' + tokenSummary.skipped + '개: 설명문/복합값)');
  const failures = tokenItems.filter(function (t) { return t.status === 'FAIL'; });
  if (failures.length) {
    failures.forEach(function (t) {
      console.log('  FAIL  ' + t.path + ' = ' + t.value + (t.detail ? '  (' + t.detail + ')' : ''));
    });
  } else if (tokenSummary.total) {
    console.log('  PASS  모든 검사 가능 토큰이 클론 CSS/HTML에서 발견되었습니다.');
  }
  console.log('');

  console.log(line('=', W - 1));
  console.log(' TOTAL  ' + rounded + ' / 100   ->   ' + (pass ? 'PASS' : 'FAIL') + '  (기준 ' + THRESHOLD + '점)');
  console.log(line('=', W - 1));

  process.exit(pass ? 0 : 1);
}

main();
