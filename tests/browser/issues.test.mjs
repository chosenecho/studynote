import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {questions} from '../../docs/assets/javascripts/labs/quiz-bank.mjs';

const root = path.resolve('dist'), out = path.resolve('artifacts/browser/issues');
fs.mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.mjs': 'application/javascript', '.svg': 'image/svg+xml', '.json': 'application/json'};
let cacheFixture = null;
const server = http.createServer((req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    if (cacheFixture && name === '/search/search_index.json') {
      cacheFixture.requests.push(req.headers['if-none-match'] || null);
      const headers = {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', ETag: cacheFixture.etag};
      if (req.headers['if-none-match'] === cacheFixture.etag) res.writeHead(304, headers).end();
      else res.writeHead(200, headers).end(cacheFixture.body);
      return;
    }
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep)) {res.writeHead(403).end(); return;}
    res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
    res.end(fs.readFileSync(file));
  } catch {res.writeHead(404).end();}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({headless: true});
const report = {checks: [], errors: [], expectedFaults: []};
const ok = name => report.checks.push(name);
let page;
let injectingLanguageFailure = false;
try {
  page = await browser.newPage({viewport: {width: 1280, height: 900}});
  page.on('pageerror', e => {
    const message = String(e);
    if (injectingLanguageFailure && /importScripts.*lunr\.zh\.min\.js/.test(message)) report.expectedFaults.push(message);
    else report.errors.push(message);
  });
  page.on('console', message => {
    if (/Invalid query:/.test(message.text())) report.errors.push(message.text());
  });
  let indexRequests = 0, blockIndex = true;
  await page.route('**/search/search_index.json', route => {
    indexRequests++;
    return blockIndex ? route.abort() : route.continue();
  });
  await page.goto(base + '/courses/operating-systems/chapter-04/', {waitUntil: 'networkidle'});
  assert.equal(indexRequests, 0, 'Search must not fetch its index before interaction');
  const query = page.locator('.md-search__input');
  await query.fill('抖动');
  await page.getByRole('button', {name: '重新加载搜索', exact: true}).waitFor({state: 'visible'});
  assert.match(await page.locator('.md-search-result__meta').innerText(), /加载失败/);
  blockIndex = false;
  const beforeRetry = page.url();
  await page.getByRole('button', {name: '重新加载搜索', exact: true}).click();
  await page.waitForSelector('.md-search-result__link');
  assert.equal(page.url(), beforeRetry);
  assert.equal(indexRequests, 2);
  ok('Search index is lazy; network failure recovers in the same page by retry');
  for (const term of ['分片', '溢出', '抖动', '饥饿', '补码溢出', 'PV 操作', '子网']) {
    await query.fill(term);
    await page.waitForFunction(term => [...document.querySelectorAll('.md-search-result__link')].some(a => new URL(a.href).searchParams.get('h') === term), term);
    assert.match(await page.locator('.md-search-result__meta').innerText(), /\d+ 个/);
  }
  const searchFor = async term => {
    await query.fill(term);
    await page.waitForFunction(term => !document.querySelector('.md-search__input').hasAttribute('aria-busy') && [...document.querySelectorAll('.md-search-result__link')].some(a => new URL(a.href).searchParams.get('h') === term), term);
    return page.locator('.md-search-result__link').evaluateAll(links => [...new Set(links.map(link => new URL(link.href).pathname))].sort());
  };
  const pvPages = await searchFor('PV 操作');
  assert.deepEqual(await searchFor('PV操作'), pvPages, 'Equivalent PV spellings return the same pages');
  assert(pvPages.includes('/courses/operating-systems/chapter-02/'), 'PV search reaches the semaphore explanation');
  const inodePages = await searchFor('inode');
  assert(inodePages.includes('/courses/operating-systems/chapter-05/'), 'inode reaches the i-node explanation');
  assert.deepEqual(await searchFor('索引节点'), inodePages, 'Established i-node terminology shares the same target pages');
  ok('PV whitespace variants and inode aliases reach the relevant operating-system explanations');
  const tlbPages = await searchFor('TLB');
  assert.deepEqual(await searchFor('快表'), tlbPages, 'TLB and 快表 return their full equivalent page set');
  assert(tlbPages.includes('/labs/address/'), 'Both TLB spellings reach the address exercise');
  await searchFor('死锁避免');
  const avoidance = await page.locator('.md-search-result__link').evaluateAll(links => links.slice(0, 2).map(link => new URL(link.href).hash));
  assert.deepEqual(avoidance, ['#s9', '#s10'], 'Safety and banker method precede detection and comparison sections');
  const diskIndex = JSON.parse(fs.readFileSync(path.join(root, 'search/search_index.json')));
  const diskTruth = [...new Set(diskIndex.docs.filter(doc => (doc.title + ' ' + doc.text).includes('磁盘调度')).map(doc => '/' + doc.location.split('#')[0]))].sort();
  assert.deepEqual(await searchFor('磁盘调度'), diskTruth, 'Separate 磁盘 and 调度 words do not admit unrelated pages; new literal glossary entries remain searchable');
  ok('Complete phrases reject disk-scheduling false positives; avoidance ranking and TLB equivalents reach established targets');
  for (const term of ['死锁', '补码', '量化']) {
    await searchFor(term);
    const sizes = await page.locator('.md-search-result__article p').evaluateAll(nodes => nodes.map(node => node.textContent.length));
    assert(sizes.length && sizes.every(size => size <= 222), `${term}: every worker/fallback snippet is bounded`);
    assert.equal(await page.locator('.md-search-result__article p').evaluateAll(nodes => nodes.some(node => /\\[a-zA-Z(\[]/.test(node.textContent))), false, `${term}: summaries do not expose raw TeX`);
    if (term === '量化') assert.match(await page.locator('.md-search-result__list').innerText(), /f_s≥ 2f_h|f_s≥2f_h|M=2\^\(N\)/, 'Simple math keeps meaningful quantities and Unicode operators');
    const links = page.locator('.md-search-result__link');
    assert.equal(await page.locator('.md-search-result__meta').innerText(), `${await links.count()} 个符合条件的结果`);
    assert(await page.locator('.search-course-label').count() > 0, 'Course results identify their course');
  }
  ok('Worker and fallback excerpts stay within 220 characters plus ellipses, with accurate counts and course labels');
  const firstResult = page.locator('.md-search-result__link').first();
  await query.press('ArrowDown');
  assert(await firstResult.evaluate(link => link === document.activeElement));
  await firstResult.press('ArrowDown');
  assert(await page.locator('.md-search-result__link').nth(1).evaluate(link => link === document.activeElement));
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert(await query.evaluate(input => input === document.activeElement));
  const beforeComposition = page.url();
  await page.evaluate(() => {
    window.searchResultClicks = 0;
    window.holdSearchNavigation = true;
    document.querySelector('.md-search-result__list').addEventListener('click', event => {
      if (event.target.closest('.md-search-result__link')) {
        window.searchResultClicks++;
        if (window.holdSearchNavigation) event.preventDefault();
      }
    });
  });
  await query.dispatchEvent('keydown', {key: 'Enter', code: 'Enter', isComposing: true, bubbles: true, cancelable: true});
  await query.dispatchEvent('keydown', {key: 'Enter', code: 'Enter', keyCode: 229, bubbles: true, cancelable: true});
  assert.equal(await page.evaluate(() => window.searchResultClicks), 0, 'IME confirmation never clicks a search result');
  assert.equal(page.url(), beforeComposition, 'IME confirmation never follows a search result');
  await query.press('Enter');
  assert.equal(await page.evaluate(() => window.searchResultClicks), 1, 'Ordinary Enter clicks exactly one result');
  await page.evaluate(() => { window.holdSearchNavigation = false; });
  const destination = await firstResult.getAttribute('href');
  await Promise.all([page.waitForURL(destination), query.press('Enter')]);
  assert.equal(page.url(), destination, 'Enter from the field follows the first result');
  await page.goto(beforeComposition, {waitUntil: 'networkidle'});
  await searchFor('死锁');
  ok('Arrow keys move native result focus, Enter opens a result, and IME confirmation stays in the field');
  // A nested article stops Chromium from naming links from their contents.
  const resultLinks = page.locator('.md-search-result__link');
  const titleIds = new Set();
  assert(await resultLinks.count() > 0);
  for (const link of await resultLinks.all()) {
    const heading = link.getByRole('heading');
    const title = (await heading.innerText()).trim();
    const id = await heading.getAttribute('id');
    assert(title && id && !titleIds.has(id) && await heading.isVisible());
    titleIds.add(id);
    assert.equal(await link.getAttribute('aria-labelledby'), id);
    assert.equal(await link.and(page.getByRole('link', {name: title, exact: true})).count(), 1);
  }
  ok('Each result link exposes its own visible heading as its accessible name');
  assert.match(await page.locator('.md-search-result__link').first().innerText(), /死锁与必要条件/);
  ok('Chinese search keeps the Lunr-ranked chapter result instead of replacing it wholesale with fallback ordering');
  assert.equal((await page.locator('.md-search-result__list').innerText()).includes('<p>'), false, 'Fallback snippets omit HTML tags');
  await page.screenshot({path: path.join(out, 'search-desktop.png'), animations: 'disabled'});
  assert.equal(await page.locator('[aria-live] .md-search-result__list').count(), 0, 'Only the status message is a live region');
  await query.fill('qzxvnonexistent');
  await page.waitForFunction(() => document.querySelector('.md-search-result__meta').textContent.includes('没有找到'));
  assert(await page.getByRole('link', {name: '查看术语与缩写表'}).isVisible());
  assert.equal(await page.getByRole('button', {name: '重新加载搜索', exact: true}).isVisible(), false);
  await page.getByRole('button', {name: '清空搜索'}).click();
  await page.waitForFunction(() => document.querySelectorAll('.md-search-result__link').length === 0);
  ok('Chinese input events, zero-result alternatives and reset update the result panel');

  // The panel must be dismissable from the field icon and from the page behind it:
  // the header trigger only exists below 60em, and the overlay used to swallow the click.
  const settled = (open) => page.waitForFunction(state => document.querySelector('#__search').checked === state, open);
  await page.setViewportSize({width: 1280, height: 900});
  await query.click();
  await settled(true);
  await page.locator('.md-search__icon[for="__search"]').click();
  await settled(false);
  await query.click();
  await settled(true);
  const main = await page.locator('.md-main').boundingBox();
  await page.mouse.click(main.x + main.width / 2, main.y + main.height - 40);
  await settled(false);
  await page.setViewportSize({width: 390, height: 844});
  await page.getByRole('button', {name: '打开搜索', exact: true}).click();
  await settled(true);
  await page.locator('.md-search__icon[for="__search"]').click();
  await settled(false);
  ok('Search panel closes from its own field icon and from the page behind it');

  // An empty field is just the field: no result area, and both option icons share the
  // field's centre line inside their 44px targets. The reset control then closes the panel,
  // because there is nothing for it to clear.
  for (const width of [1280, 928, 390]) {
    await page.setViewportSize({width, height: 844});
    if (width >= 960) await query.click();
    else await page.getByRole('button', {name: '打开搜索', exact: true}).click();
    await settled(true);
    const idle = await page.evaluate(() => {
      const out = document.querySelector('.md-search__output');
      const form = document.querySelector('.md-search__form').getBoundingClientRect();
      const centres = [...document.querySelectorAll('.md-search__options svg')].map(svg => {
        const box = svg.getBoundingClientRect();
        return Math.abs(box.y + box.height / 2 - (form.y + form.height / 2));
      });
      return {hidden: getComputedStyle(out).display === 'none', height: out.getBoundingClientRect().height, centres};
    });
    assert.equal(idle.hidden, true, 'An empty query must not open a result area at ' + width);
    assert.equal(idle.height, 0, 'The hidden result area must not take layout space at ' + width);
    assert.deepEqual(idle.centres.map(offset => offset < 1), [true, true], 'Both option icons sit on the field centre line at ' + width);
    await page.locator('.md-search__options button').click();
    await settled(false);
  }
  ok('Empty search shows only the field, keeps its option icons centred, and the reset control dismisses it');

  for (const width of [1280, 1024]) {
    await page.setViewportSize({width, height: 900});
    await query.fill('抖动');
    await page.waitForSelector('.md-search-result__link');
    await query.focus();
    let reachedMain = false;
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => !!document.activeElement.closest('.md-main'))) reachedMain = true;
    }
    assert.equal(reachedMain, true, 'Tab must reach the page content at ' + width);
    assert.equal(await page.locator('#__search').isChecked(), false);
  }
  ok('Thirty consecutive Tab presses escape search and reach navigation/content at 1280 and 1024px');
  await page.setViewportSize({width: 390, height: 844});
  const searchButton = page.getByRole('button', {name: '打开搜索', exact: true});
  assert.equal(await page.locator('#' + await searchButton.getAttribute('aria-controls')).getAttribute('role'), 'search');
  await searchButton.click();
  await page.screenshot({path: path.join(out, 'search-mobile.png'), animations: 'disabled'});
  const clearSize = await page.getByRole('button', {name: '清空搜索'}).evaluate(el => ({width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height}));
  assert(clearSize.width >= 44 && clearSize.height >= 44, JSON.stringify(clearSize));
  await page.keyboard.press('Escape');
  assert.equal(await searchButton.evaluate(el => el === document.activeElement), true);
  assert(await searchButton.isVisible());
  assert.equal(await searchButton.getAttribute('aria-expanded'), 'false');
  ok('Mobile search Escape restores focus to the visible trigger');

  const drawer = page.locator('[data-drawer-toggle]');
  await drawer.focus(); await page.keyboard.press('Space');
  assert.equal(await drawer.getAttribute('aria-expanded'), 'true');
  const controlled = await drawer.getAttribute('aria-controls');
  assert.equal(await page.locator('#' + controlled).getAttribute('inert'), null);
  assert.equal(await page.locator('.md-content').evaluate(el => el.inert), true);
  await page.screenshot({path: path.join(out, 'drawer-mobile.png'), animations: 'disabled'});
  for (let i = 0; i < 35; i++) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('.md-sidebar--primary, [data-drawer-toggle]')), true);
  }
  await page.keyboard.press('Escape');
  assert.equal(await drawer.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('.md-content').evaluate(el => el.inert), false);
  assert.equal(await drawer.evaluate(el => el === document.activeElement), true);
  await drawer.click(); assert.equal(await drawer.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('s');
  assert.equal(await drawer.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#__search').isChecked(), true);
  assert.equal(await page.locator('.md-content').evaluate(el => el.inert), false);
  await page.keyboard.press('Escape');
  await drawer.click();
  await page.locator('.md-overlay[for="__drawer"]').click({position: {x: 380, y: 400}});
  assert.equal(await drawer.getAttribute('aria-expanded'), 'false');
  assert.equal(await drawer.evaluate(el => el === document.activeElement), true);
  await drawer.click();
  await page.setViewportSize({width: 1280, height: 900});
  assert.equal(await page.locator('.md-content').evaluate(el => el.inert), false);
  assert.equal(await page.locator('.md-sidebar--primary').evaluate(el => el.inert), false);
  ok('Drawer has an actual controlled region, keyboard containment and reversible background inert state');

  await page.goto(base + '/labs/quiz/', {waitUntil: 'networkidle'});
  await page.locator('[data-clear]').click();
  const os = questions.find(q => q.course === 'os');
  await page.locator('#quiz-course').selectOption('os');
  await page.locator('input[value="' + ((os.answer + 1) % os.options.length) + '"]').check();
  await page.getByRole('button', {name: '提交答案', exact: true}).click();
  await page.locator('#quiz-course').selectOption('cn');
  await page.locator('#quiz-course').selectOption('os');
  assert.equal(await page.locator('[data-next]').isEnabled(), true);
  assert.match(await page.locator('[data-quiz-feedback]').innerText(), /本题答错/);
  await page.reload({waitUntil: 'networkidle'});
  assert.equal(await page.locator('#quiz-course').inputValue(), 'os');
  assert.match(await page.locator('[data-missed]').innerText(), /1 题/);
  await page.locator('[data-new]').click();
  assert.match(await page.locator('[data-missed]').innerText(), /1 题/);
  await page.locator('[data-missed]').click();
  assert.match(await page.locator('.study-caption').innerText(), /1 \/ 1 题/);
  await page.locator('input[value="' + os.answer + '"]').check();
  await page.getByRole('button', {name: '提交答案', exact: true}).click();
  await page.locator('[data-next]').click();
  await page.reload({waitUntil: 'networkidle'});
  assert.match(await page.locator('[data-quiz-body]').innerText(), /答对 1 \/ 1 题/);
  assert.equal(await page.locator('[data-missed]').isDisabled(), true);
  assert.match(await page.locator('[data-quiz-history]').innerText(), /累计作答 2 次/);
  await page.locator('[data-clear]').click();
  assert.match(await page.locator('[data-quiz-history]').innerText(), /尚无作答记录/);
  ok('Quiz course state, persisted scores and wrong-answer notebook survive navigation and reload; clearing removes history');

  let blockLab = true;
  await page.route('**/assets/javascripts/labs/labs.mjs*', route => blockLab ? route.abort() : route.continue());
  await page.goto(base + '/labs/paging/', {waitUntil: 'networkidle'});
  await page.getByRole('button', {name: '重新加载练习', exact: true}).waitFor();
  blockLab = false;
  await page.getByRole('button', {name: '重新加载练习', exact: true}).click();
  await page.getByRole('button', {name: '运行并核对', exact: true}).waitFor();
  ok('Exercise entry module failure can be retried without reloading the page');
  for (const dependency of ['labs-core', 'quiz-bank', 'quiz-state']) {
    let blockedDependency = true;
    await page.route('**/assets/javascripts/labs/' + dependency + '.mjs*', route => blockedDependency ? route.abort() : route.continue());
    await page.goto(base + '/labs/quiz/', {waitUntil: 'networkidle'});
    await page.getByRole('button', {name: '重新加载练习', exact: true}).waitFor();
    blockedDependency = false;
    await page.getByRole('button', {name: '重新加载练习', exact: true}).click();
    await page.getByRole('button', {name: '提交答案', exact: true}).waitFor();
  }
  ok('Retries refresh failed nested exercise models and question-bank dependencies');

  await page.route('**/search/search_index.json', async route => {
    await new Promise(resolve => setTimeout(resolve, 4500));
    await route.continue().catch(() => {});
  });
  await page.goto(base + '/courses/operating-systems/chapter-04/', {waitUntil: 'networkidle'});
  await page.locator('.md-search__input').fill('抖动');
  await page.waitForSelector('.md-search-result__link', {timeout: 12000});
  assert.doesNotMatch(await page.locator('.md-search-result__meta').innerText(), /加载超时|加载失败/);
  await page.unroute('**/search/search_index.json');
  ok('An index delayed beyond 4s still initializes without a premature reliability timeout');

  let stalledRoute;
  await page.route('**/search/search_index.json', route => { stalledRoute = route; });
  await page.goto(base + '/courses/operating-systems/chapter-04/', {waitUntil: 'networkidle'});
  await page.locator('.md-search__input').fill('抖动');
  await page.waitForFunction(() => document.querySelector('.md-search-result__meta').textContent.includes('加载超时'), null, {timeout: 20000});
  assert.equal(await page.locator('[data-study-search]').getAttribute('aria-busy'), null);
  await page.unroute('**/search/search_index.json');
  await stalledRoute.abort().catch(() => {});
  await page.getByRole('button', {name: '重新加载搜索', exact: true}).click();
  await page.waitForSelector('.md-search-result__link');
  ok('A permanently stalled index reaches a bounded timeout and can recover by retry');

  // Real HTTP cache test: Playwright routing disables browser caching, so this
  // uses a separate un-routed context and the server's ETag fixture instead.
  const cacheContext = await browser.newContext();
  const cachedPage = await cacheContext.newPage();
  try {
    const corpus = JSON.parse(fs.readFileSync(path.join(root, 'search/search_index.json')));
    const versioned = term => JSON.stringify({...corpus, docs: [...corpus.docs, {location: 'reference/#cache-probe', title: term, text: term}]});
    cacheFixture = {etag: '"search-v1"', body: versioned('旧版索引证据'), requests: []};
    await cachedPage.goto(base + '/?q=' + encodeURIComponent('旧版索引证据'));
    await cachedPage.waitForSelector('.md-search-result__link');
    const warmRequests = cacheFixture.requests.length;
    cacheFixture.etag = '"search-v2"';
    cacheFixture.body = versioned('新版索引证据');
    await cachedPage.goto(base + '/?q=' + encodeURIComponent('新版索引证据'));
    await cachedPage.waitForSelector('.md-search-result__link');
    assert.match(await cachedPage.locator('.md-search-result__list').innerText(), /新版索引证据/);
    assert(cacheFixture.requests.length > warmRequests, 'A fresh cached mutable index must be revalidated on the new page');
    assert(cacheFixture.requests.slice(warmRequests).includes('"search-v1"'), 'The warm browser sends the prior ETag to validate the cached index');
    ok('A warm fresh browser cache revalidates the mutable index URL and receives the changed ETag corpus');
  } finally {
    cacheFixture = null;
    await cacheContext.close();
  }

  let blockLanguage = true;
  injectingLanguageFailure = true;
  await page.route('**/lunr.zh.min.js', route => blockLanguage ? route.abort() : route.continue());
  await page.goto(base + '/courses/operating-systems/chapter-04/', {waitUntil: 'networkidle'});
  await page.locator('.md-search__input').fill('抖动');
  await page.getByRole('button', {name: '重新加载搜索', exact: true}).waitFor();
  blockLanguage = false;
  injectingLanguageFailure = false;
  await page.getByRole('button', {name: '重新加载搜索', exact: true}).click();
  await page.waitForSelector('.md-search-result__link');
  ok('Search worker language-file failure is recoverable with a new worker');
  await page.goto(base + '/courses/operating-systems/chapter-04/?h=' + encodeURIComponent('抖动'), {waitUntil: 'networkidle'});
  assert(await page.locator('.md-content__inner mark').count() > 0, 'Search destination highlights the matching text');
  ok('Search destination highlighting is preserved without eagerly loading the index');

  const blocked = await browser.newPage();
  blocked.on('pageerror', e => report.errors.push(String(e)));
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', {configurable: true, get() {throw Error('blocked');}}));
  await blocked.goto(base + '/labs/quiz/', {waitUntil: 'networkidle'});
  assert.match(await blocked.locator('[data-quiz-storage]').innerText(), /浏览器未允许保存/);
  await blocked.locator('input[value="0"]').check();
  await blocked.getByRole('button', {name: '提交答案', exact: true}).click();
  assert.equal(await blocked.locator('[data-next]').isEnabled(), true);
  ok('Storage denial leaves a working quiz and an explicit temporary-session message');
  await blocked.close();
  const index = JSON.parse(fs.readFileSync(path.join(root, 'search/search_index.json')));
  assert.equal(index.docs.some(d => /正在载入练习|需要 JavaScript|本章已复习\s*字号/.test(d.text)), false);
  ok('Search index omits controls and JavaScript fallback notices');
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(base + '/labs/quiz/', {waitUntil: 'networkidle'});
  await page.screenshot({path: path.join(out, 'quiz-mobile.png'), fullPage: true});
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.passed = false; report.failure = error.stack;
  if (page) {
    report.state = await page.evaluate(() => ({query: document.querySelector('.md-search__input')?.value, search: document.querySelector('.md-search__output')?.innerText, focus: document.activeElement.outerHTML.slice(0, 500)}));
    await page.screenshot({path: path.join(out, 'failure.png'), fullPage: true});
  }
  throw error;
} finally {
  fs.writeFileSync(path.join(out, 'browser-checks.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
