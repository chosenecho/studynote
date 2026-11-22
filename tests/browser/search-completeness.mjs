// The search panel must return every page whose text contains the query.
// The worker's tokenizer splits only on whitespace and punctuation, so a Chinese phrase
// reaches it as one long token: it under-matches, and it pads the list with pages that
// do not contain the query at all. `merge()` in docs/assets/javascripts/search.mjs
// repairs both halves by letting the entry text decide membership; this asserts that
// repair against the index the page actually downloaded.
// Usage: node tests/browser/search-completeness.mjs [dist|https://SITE]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';

const target = process.argv[2] || 'dist';
const remote = /^https?:\/\//.test(target);
const root = path.resolve(remote ? 'dist' : target);
const legacyTerms = ['死锁', '中断', '页表', '加密', 'SPOOLing', '索引', '抖动', '子网', 'TCP', '缓存', '帧', '调度'];
// #45 query expectations use literal corpus evidence, not the implementation's
// former 60% bigram heuristic (which admitted unrelated 磁盘 + 调度 passages).
const expectations = {
  信号量: {must: ['labs/semaphore/'], first: /信号量/},
  死锁: {must: ['courses/operating-systems/chapter-03/'], first: /死锁与必要条件/},
  死锁避免: {variants: ['避免死锁', '银行家算法'], must: ['courses/operating-systems/chapter-03/', 'labs/banker/'], top: ['courses/operating-systems/chapter-03/#s9', 'courses/operating-systems/chapter-03/#s10']},
  页面置换: {must: ['courses/operating-systems/chapter-04/', 'labs/paging/'], first: /页面置换/},
  磁盘调度: {must: ['courses/operating-systems/chapter-06/'], top: ['courses/operating-systems/chapter-06/#s9']},
  'PV操作': {variants: ['信号量'], must: ['courses/operating-systems/chapter-02/', 'labs/semaphore/']},
  'PV 操作': {variants: ['信号量']},
  inode: {variants: ['i 结点'], must: ['courses/operating-systems/chapter-05/']},
  索引节点: {variants: ['i 结点']},
  TLB: {variants: ['TLB', '快表'], must: ['courses/operating-systems/chapter-04/', 'labs/address/']},
  快表: {variants: ['TLB', '快表']},
  补码: {must: ['courses/computer-organization/chapter-02/', 'labs/complement/'], first: /补码/},
  量化: {must: ['courses/computer-networks/chapter-02/', 'courses/multimedia-technology/chapter-05/'], first: /量化/},
  qzxvnonexistent: {must: []}
};
const terms = [...new Set([...legacyTerms, ...Object.keys(expectations)])];
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'};

function page(html) {
  return String(html).replace(/<[^>]*>/g, '').toLowerCase();
}

function truthPages(index, term) {
  const variants = expectations[term]?.variants || [term];
  const pages = new Set();
  for (const doc of index.docs) {
    const content = page(doc.title) + ' ' + page(doc.text);
    if (variants.some(variant => variant.toLowerCase().split(/\s+/).every(part => content.includes(part)))) {
      pages.add((doc.location || '').split('#')[0]);
    }
  }
  return pages;
}

const server = http.createServer((req, res) => {
  let name = '';
  try {
    name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    const body = fs.readFileSync(file);
    res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store', 'Content-Length': body.length});
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404).end();
  }
});

const browser = await chromium.launch({headless: true});
const failures = [];
try {
  if (!remote) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = remote ? target.replace(/\/$/, '') : 'http://127.0.0.1:' + server.address().port;
  const index = JSON.parse(fs.readFileSync(path.join(root, 'search', 'search_index.json'), 'utf8'));

  const context = await browser.newContext({viewport: {width: 1280, height: 900}});
  const page_ = await context.newPage();
  await page_.goto(base + '/', {waitUntil: 'networkidle', timeout: 60_000});
  await page_.evaluate(() => {
    document.querySelector('.md-search__input').focus();
    if (!document.querySelector('#__search').checked) document.querySelector('[data-search-toggle]').click();
  });
  await page_.waitForFunction(() => {
    const meta = document.querySelector('.md-search-result__meta');
    return meta.textContent === '输入章节名或概念开始搜索'
      && !document.querySelector('[data-study-search]').hasAttribute('aria-busy');
  }, {timeout: 30_000});

  const rows = [];
  for (const term of terms) {
    const found = await page_.evaluate(async q => {
      const input = document.querySelector('.md-search__input');
      const meta = document.querySelector('.md-search-result__meta');
      const list = document.getElementById('study-search-results');
      const settled = () => {
        const text = meta.textContent;
        if (!/\d+ 个符合条件/.test(text) && !text.includes('没有找到')) return false;
        const links = [...list.querySelectorAll('.md-search-result__link')];
        return links.length ? links.some(a => new URL(a.href).searchParams.get('h') === q) : true;
      };
      input.value = q;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      await new Promise(resolve => {
        const deadline = performance.now() + 8000;
        const tick = () => settled() || performance.now() > deadline ? resolve() : requestAnimationFrame(tick);
        tick();
      });
      const links = [...list.querySelectorAll('.md-search-result__link')];
      return {pages: [...new Set(links.map(a => new URL(a.href).pathname.replace(/^\//, '')))],
        count: links.length, meta: meta.textContent,
        top: links.slice(0, 3).map(a => new URL(a.href).pathname.replace(/^\//, '') + new URL(a.href).hash),
        firstTitle: links[0]?.querySelector('h2,h3')?.textContent || '',
        snippets: links.map(a => a.querySelector('p')?.textContent || '')};
    }, term);
    const expected = truthPages(index, term);
    const missing = [...expected].filter(p => !found.pages.includes(p));
    const extra = found.pages.filter(p => !expected.has(p));
    const spec = expectations[term];
    for (const required of spec?.must || []) if (!found.pages.includes(required)) failures.push(`${term}: required page missing: ${required}`);
    for (const [i, location] of (spec?.top || []).entries()) if (found.top[i] !== location) failures.push(`${term}: rank ${i + 1} expected ${location}, got ${found.top[i]}`);
    if (spec?.first && !spec.first.test(found.firstTitle)) failures.push(`${term}: unexpected first title ${found.firstTitle}`);
    if (found.snippets.some(text => text.length > 222 || /\\[a-zA-Z(\[]|\$[^$]+\$/.test(text))) failures.push(`${term}: unbounded excerpt or raw LaTeX`);
    if (found.count && found.meta !== `${found.count} 个符合条件的结果`) failures.push(`${term}: count differs from rendered links`);
    rows.push({term, expected: expected.size, shown: found.pages.length, links: found.count, top: found.top, missing, extra});
    if (missing.length) failures.push(`${term}: ${missing.length} page(s) missing — ${missing.slice(0, 3).join(', ')}`);
    if (extra.length) failures.push(`${term}: ${extra.length} page(s) without the term — ${extra.slice(0, 3).join(', ')}`);
    if (!expected.size && found.count) failures.push(`${term}: results for a term the index does not contain`);
  }
  await context.close();

  const spool = rows.find(r => r.term === 'SPOOLing');
  if (!spool?.links) failures.push('SPOOLing: no results, the worker index lost the term entirely');

  console.log(JSON.stringify({mode: remote ? 'live' : 'dist', terms: rows,
    missing: rows.reduce((s, r) => s + r.missing.length, 0),
    extra: rows.reduce((s, r) => s + r.extra.length, 0)}, null, 1));
  if (failures.length) {
    console.log('\n' + failures.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Search completeness passed: ${rows.length} terms, ${rows.reduce((s, r) => s + r.expected, 0)} pages`);
  }
} finally {
  await browser.close();
  if (!remote) await new Promise(resolve => server.close(resolve));
}
