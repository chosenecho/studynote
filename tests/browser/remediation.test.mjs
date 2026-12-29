import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {questions} from '../../docs/assets/javascripts/labs/quiz-bank.mjs';
const root=path.resolve('dist'), out=path.resolve('artifacts/p1-p2/browser');
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  try{
    const uri=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const name=uri.endsWith('/')?uri+'index.html':uri;
    const file=path.resolve(root,'.'+name);
    if(!file.startsWith(root+path.sep))throw Error();
    const data=fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(data);
  }catch{res.writeHead(404,{'Content-Type':'text/html'}).end(fs.readFileSync(path.join(root,'404.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port, browser=await chromium.launch({headless:true});
const report={checks:[],errors:[]}, ok=name=>report.checks.push(name);
let page;

// Exercise actual links/history; never scroll the target from the test to make it pass.
async function anchorMatrix(browser) {
  report.anchors=[];
  for (const size of [{width:390,height:844},{width:1280,height:720},{width:640,height:360,scale:2},{width:320,height:700}]) {
    const context=await browser.newContext({viewport:{width:size.width,height:size.height},deviceScaleFactor:size.scale||1});
    const p=await context.newPage();
    p.on('pageerror',e=>report.errors.push(String(e)));
    async function measure(route) {
      const read=()=>p.evaluate(()=>{
        const id=decodeURIComponent(location.hash.slice(1));
        const targets=[...document.querySelectorAll('[id]')].filter(el=>el.id===id);
        const target=targets[0], readable=target?.matches('.exercise-item')?target.querySelector('p'):target;
        return {url:location.href,id,count:targets.length,top:readable?.getBoundingClientRect().top,
          bottom:readable?.getBoundingClientRect().bottom,header:document.querySelector('.md-header').getBoundingClientRect().bottom};
      });
      const initial=await read();
      await p.evaluate(async()=>{
        await document.fonts.ready;
        // Load images above the fragment too, including lazy figures skipped by the initial jump.
        const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));
        await Promise.all([...document.images].filter(img=>target&&(img.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING)).map(async img=>{
          img.loading='eager';
          try { await img.decode(); } catch {}
        }));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      });
      await p.waitForTimeout(250);
      const settled=await read();
      report.anchors.push({route,size,initial,settled});
      for (const [phase,landing] of [['initial',initial],['settled',settled]]) {
        assert.equal(landing.count,1,route+' unique fragment '+JSON.stringify(landing));
        assert(landing.top>=landing.header-1&&landing.top<size.height-24,
          route+' '+phase+' readable below header '+JSON.stringify({size,landing}));
      }
    }
    for (const slug of ['operating-systems','computer-organization','computer-networks','multimedia-technology']) {
      const chapter=`/courses/${slug}/chapter-02/`;
      await p.goto(base+chapter+'#s1',{waitUntil:'load'});
      await measure(slug+':direct-section');
      await p.reload({waitUntil:'load'});
      await measure(slug+':reload');
      // Course overview now routes chapter cards through its learning overview.
      await p.goto(base+`/courses/${slug}/`,{waitUntil:'load'});
      await p.locator('article a[href="learn/"]').first().click();
      await p.locator('article a[href="../chapter-02/#exercise-1"]').click();
      await p.waitForLoadState('load');
      await measure(slug+':course-exercise-card');
      await p.goBack({waitUntil:'load'});
      assert.equal(new URL(p.url()).pathname,`/courses/${slug}/learn/`);
      await p.goForward({waitUntil:'load'});
      await measure(slug+':history-forward');
      // Existing cross-page chapter links and same-document exercise links.
      await p.goto(base+`/courses/${slug}/learn/`,{waitUntil:'load'});
      await p.locator('article a[href="../chapter-02/#s1"]').click();
      await p.waitForLoadState('load');
      await measure(slug+':cross-page-section');
      // Native history restores the scroll position at the instant of clicking,
      // not necessarily the old hash: clicking may itself scroll the table into view.
      await p.evaluate(()=>document.addEventListener('click',()=>{
        window.__fragmentClickScrollY=scrollY;
      },{once:true,capture:true}));
      await p.locator('article a[href="#exercise-1"]').first().click();
      await measure(slug+':same-page-exercise');
      const priorScroll=await p.evaluate(()=>window.__fragmentClickScrollY);
      await p.goBack();
      await p.waitForTimeout(250);
      assert.equal(new URL(p.url()).hash,'#s1');
      const restoredScroll=await p.evaluate(()=>scrollY);
      const previousTargetTop=await p.locator('#s1').evaluate(el=>el.getBoundingClientRect().top);
      report.anchors.push({route:slug+':hash-history-back-restoration',size,priorScroll,restoredScroll,previousTargetTop});
      assert(Math.abs(restoredScroll-priorScroll)<2||(previousTargetTop>=48&&previousTargetTop<size.height-24),
        'Back restores pre-click viewport or resolves the previous fragment '+JSON.stringify({priorScroll,restoredScroll,previousTargetTop}));
      await p.goForward();
      await measure(slug+':hash-history-forward');
    }
    let delayedFigures=0;
    await p.route('**/figures/process-states.svg',async route=>{
      delayedFigures++;
      await new Promise(resolve=>setTimeout(resolve,350));
      await route.continue();
    });
    await p.goto(base+'/courses/operating-systems/chapter-02/#s10',{waitUntil:'load'});
    await measure('delayed-figure-before-section');
    assert(delayedFigures>0,'Delayed figure route really intercepted an image');
    await p.unroute('**/figures/process-states.svg');
    if(size.width===1280) {
      const toc=p.locator('.md-sidebar--secondary');
      const last=toc.locator('a.md-nav__link[href^="#"]').last();
      await last.scrollIntoViewIfNeeded();
      const box=await last.boundingBox();
      assert(box&&box.y>=48&&box.y+box.height<=size.height,'Last TOC entry is scroll-reachable');
      await last.click();
      await measure('desktop-last-toc-entry');
      assert.equal(await p.locator('label.md-header__button[for="__drawer"]').isVisible(),false,'Desktop drawer control is hidden after navigation redesign');
    }
    await p.goto(base+'/?q='+encodeURIComponent('补码'),{waitUntil:'load'});
    const result=p.locator('.md-search-result__link[href*="computer-organization/chapter-"][href*="#"]').first();
    await result.waitFor({state:'visible'});
    const destination=await result.getAttribute('href');
    await result.click();
    await p.waitForLoadState('load');
    await measure('search-result-click');
    const target=new URL(destination,base);
    target.search='?q='+encodeURIComponent('补码');
    await p.goto(target.href,{waitUntil:'load'});
    await measure('query-result-direct');
    await context.close();
  }
  ok('Real fragment matrix: direct/reload, course exercise cards, section links, history, search click/query direct across four viewport modes');
}
try{
  await anchorMatrix(browser);
  if (!process.env.NAV_ANCHORS_ONLY) {
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  page=await context.newPage();
  const api=[];
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('request',r=>{if(new URL(r.url()).host==='api.github.com')api.push(r.url());});
  await page.goto(base+'/',{waitUntil:'networkidle'});
  assert.match(await page.locator('h1').innerText(),/自考计算机/);
  assert.equal(await page.locator('.grid.cards h2').count(),4);
  await page.screenshot({path:path.join(out,'home-desktop.png'),animations:'disabled'});
  await page.goto(base+'/courses/operating-systems/chapter-06/',{waitUntil:'networkidle'});
  await page.goto(base+'/',{waitUntil:'networkidle'});
  assert.match(await page.locator('[data-recent-chapter=os]').getAttribute('href'),/chapter-06\/$/);
  assert.match(await page.locator('[data-next-chapter="os-"]').getAttribute('href'),/chapter-01\/$/);
  const other=await page.context().newPage();
  await other.goto(base+'/courses/operating-systems/chapter-04/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('[data-recent-chapter=os]').href.endsWith('chapter-04/'));
  await other.close();
  ok('Homepage audience/heading hierarchy, independent recent/completion links and cross-tab reading history');
  await page.locator('label[for=__palette_1]').click();
  const contrast=await page.locator('.md-button--primary').first().evaluate(el=>{
    const c=getComputedStyle(el), lum=value=>{
      const rgb=value.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
      return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    };
    const a=lum(c.color),b=lum(c.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  assert(contrast>=4.5,'Actual dark palette CTA contrast: '+contrast);
  report.dark_cta_contrast=contrast;
  await page.locator('label[for=__palette_0]').click();
  ok('Actual Material dark palette primary CTA meets 4.5:1 contrast');
  await page.goto(base+'/courses/operating-systems/chapter-02/',{waitUntil:'networkidle'});
  await page.locator('[data-reading-size]').selectOption('20');
  await page.locator('.exercise-answer summary').first().click();
  assert.equal(await page.locator('article td').first().evaluate(el=>getComputedStyle(el).fontSize),'20px');
  assert.equal(await page.locator('.exercise-answer p').first().evaluate(el=>getComputedStyle(el).fontSize),'20px');
  assert(await page.locator('article a[href="#exercise-5"]').count()>0);
  assert.equal(await page.locator('#exercise-5').count(),1);
  assert.match(await page.locator('.headerlink').first().getAttribute('aria-label'),/链接到/);
  await page.locator('[data-reading-size]').selectOption('16');
  ok('Table and disclosure font scales with reading size; navigation resolves unique question anchors');
  for (const [slug,id] of [['operating-systems','os'],['computer-organization','co'],['computer-networks','cn'],['multimedia-technology','mm']]) {
    await page.goto(base+`/courses/${slug}/`,{waitUntil:'load'});
    const steps=page.locator('.course-steps a');
    assert.equal(await steps.count(),3,'Three native course step links');
    assert.deepEqual(await steps.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['exam/','learn/',`../../labs/quiz/?course=${id}`]);
    await steps.nth(0).click();
    assert.equal(new URL(page.url()).pathname,`/courses/${slug}/exam/`);
    await page.goBack({waitUntil:'load'});
    await page.locator('.course-steps a').nth(1).click();
    assert.equal(new URL(page.url()).pathname,`/courses/${slug}/learn/`);
    await page.goBack({waitUntil:'load'});
    await page.locator('.course-steps a').nth(2).click();
    await page.waitForFunction(id=>document.querySelector('#quiz-course')?.value===id,id);
    assert.equal(new URL(page.url()).searchParams.get('course'),id);
  }
  for(const chapter of ['01','02','03','04','05','06','07','09']) {
    await page.goto(base+`/courses/multimedia-technology/chapter-${chapter}/`,{waitUntil:'load'});
    const captions=page.locator('article figure figcaption');
    assert.equal(await captions.count(),1,'One semantic figure caption in chapter '+chapter);
    assert.match(await captions.textContent(),new RegExp(`图 ${Number(chapter)}-1`));
    assert.equal(await captions.evaluate(el=>getComputedStyle(el).display!=='none'),true);
    assert(await captions.evaluate(el=>el.closest('figure').querySelector('img')!==null));
  }
  await page.goto(base+'/courses/operating-systems/chapter-02/',{waitUntil:'load'});
  const producer=page.locator('article pre code').filter({hasText:'producer:'});
  assert.equal(await producer.count(),1);
  assert.match(await producer.textContent(),/consumer:/);
  assert.match(await producer.textContent(),/P\(empty\)/);
  ok('Eight semantic multimedia captions, OS producer/consumer code, four-course native review links and query-preselected quizzes');
  await page.goto(base+'/reference/glossary/',{waitUntil:'load'});
  for (const term of ['SPF','MIPS','QoS','SA']) {
    assert(await page.locator('article table td').filter({hasText:new RegExp(`(^|[^A-Za-z])${term}([^A-Za-z]|$)`)}).count()>0,term+' remains inside a glossary table cell');
  }
  ok('SPF/MIPS/QoS/SA glossary terms remain in rendered table cells');

  await page.goto(base+'/courses/computer-networks/chapter-09/',{waitUntil:'networkidle'});
  const rows=page.locator('article table').first().locator('tbody tr');
  for (const [index,numbers] of [[0,[1,4,9]],[1,[2,3,4,5]]]) {
    assert.deepEqual(await rows.nth(index).locator('td').last().locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),numbers.map(n=>'#exercise-'+n));
  }
  await rows.first().locator('a[href="#exercise-9"]').click();
  await page.waitForFunction(()=>location.hash==='#exercise-9');
  assert.equal(await page.locator('#exercise-9').count(),1);
  for (const [slug,last] of [['operating-systems','06'],['computer-organization','06'],['computer-networks','09'],['multimedia-technology','09']]) {
    await page.goto(base+`/courses/${slug}/exam/${last}/`,{waitUntil:'networkidle'});
    assert.equal(await page.locator('head link[rel="next"]').count(),0,'Course terminal head stops next: '+slug);
    assert.equal(await page.locator('.md-footer__link--next').count(),0,'Course terminal footer stops next: '+slug);
    assert.match(await page.locator('article a[href]').filter({hasText:'本章讲解与练习'}).getAttribute('href'),/learn/);
    assert(await page.locator('article a[href*="#exercise-1"]').count()>0,'Terminal retains chapter self-test exit');
    await page.goto(base+`/courses/${slug}/`,{waitUntil:'networkidle'});
    assert.equal(await page.locator('head link[rel="prev"]').count(),0,'Course overview head stops previous: '+slug);
    assert.equal(await page.locator('.md-footer__link--prev').count(),0,'Course overview footer stops previous: '+slug);
    await page.goto(base+`/courses/${slug}/chapter-01/`,{waitUntil:'networkidle'});
    assert.match(await page.locator('.md-footer__link--next').getAttribute('href'),/chapter-02/);
    await page.locator('.md-footer__link--next').click();
    assert.match(new URL(page.url()).pathname,/chapter-02\/$/);
    await page.locator('.md-footer__link--prev').click();
    assert.match(new URL(page.url()).pathname,/chapter-01\/$/);
  }
  ok('Multi-section navigation links every question, while all four course boundaries stop head/footer next without breaking within-course next');
  for (const size of [{width:390,height:844},{width:1280,height:720}]) {
    await page.setViewportSize(size);
    await page.goto(base+'/courses/operating-systems/chapter-02/#s10',{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    const landing=await page.locator('#s10').evaluate(el=>({top:el.getBoundingClientRect().top,header:document.querySelector('.md-header').getBoundingClientRect().bottom}));
    assert(landing.top>=landing.header-1&&landing.top< size.height/2,'Cross-page section anchor stays below fixed header: '+JSON.stringify({size,landing}));
  }
  await page.setViewportSize({width:1280,height:900});
  ok('Cross-page section anchors remain visible below the fixed header at mobile and short desktop sizes');
  let release;
  const hold=new Promise(resolve=>release=resolve);
  await page.route('**/figures/*.svg',async route=>{await hold;await route.continue();});
  await page.goto(base+'/courses/computer-networks/chapter-05/',{waitUntil:'domcontentloaded'});
  const img=page.locator('.figure-zoom img').first();
  await img.scrollIntoViewIfNeeded();
  const before=await img.boundingBox();
  assert(before.height>50,'Unloaded SVG reserves height');
  release();
  await page.waitForFunction(()=>[...document.querySelectorAll('.figure-zoom img')].every(i=>i.complete&&i.naturalWidth));
  const after=await img.boundingBox();
  assert(Math.abs(before.height-after.height)<1,'SVG intrinsic load changes reserved height');
  await page.unroute('**/figures/*.svg');
  ok('Delayed SVG reserves the same aspect-ratio box before and after loading');
  for(const size of [{width:390,height:844},{width:844,height:390},{width:320,height:700}]){
    await page.setViewportSize(size);
    await page.locator('.figure-zoom').first().click();
    const fit=await page.locator('.image-dialog img').boundingBox();
    const view=await page.locator('.image-viewport').boundingBox();
    assert(fit.width<=view.width+1&&fit.height<=view.height+1,JSON.stringify({fit,view,size}));
    await page.locator('.image-fit').click();
    assert.equal(await page.locator('.image-fit').getAttribute('aria-pressed'),'true');
    await page.locator('.image-fit').click();
    await page.screenshot({path:path.join(out,'figure-'+size.width+'.png'),animations:'disabled'});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.documentElement.classList.contains('dialog-open'));
    assert.equal(await page.locator('.image-dialog').isVisible(),false);
    assert.equal(await page.locator('.figure-zoom').first().evaluate(el=>el===document.activeElement),true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dialog-open')),false);
  }
  ok('Mobile/landscape/narrow image fit, original toggle, Escape, restored focus and scroll unlock');
  await page.goto(base+'/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('.grid.cards > ul > li').count(),4);
  await page.goto(base+'/search/?q='+encodeURIComponent('抖动'));
  await page.waitForURL(base+'/?q='+encodeURIComponent('抖动'));
  await page.waitForSelector('.md-search-result__link');
  assert.equal(api.length,0,'No runtime GitHub repository facts');
  ok('Home dashboard, query-preserving search entry and static repository link without API calls');
  await page.goto(base+'/labs/quiz/',{waitUntil:'networkidle'});
  await page.locator('#quiz-course').selectOption('os');
  await page.locator('#quiz-chapter').selectOption('2');
  await page.locator('#quiz-count').selectOption('10');
  await page.locator('#quiz-shuffle').check();
  assert.match(await page.locator('.study-caption').innerText(),/1 \/ 2 题.*第 2 章/);
  const order=await page.locator('.study-option input').evaluateAll(els=>els.map(el=>el.value));
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('#quiz-chapter').inputValue(),'2');
  assert.deepEqual(await page.locator('.study-option input').evaluateAll(els=>els.map(el=>el.value)),order);
  const prompt=await page.locator('legend').innerText(), q=questions.find(q=>q.prompt===prompt);
  const display=order.indexOf(String(q.answer));
  await page.locator('input[value="'+q.answer+'"]').check();
  await page.getByRole('button',{name:'提交答案',exact:true}).click();
  assert.match(await page.locator('[data-quiz-feedback]').innerText(),new RegExp('正确答案：'+String.fromCharCode(65+display)));
  ok('Chapter/short/random controls persist; answer feedback uses the displayed option letter');
  assert.equal(order.length,4);
  await page.goto(base+'/labs/semaphore/',{waitUntil:'networkidle'});
  await page.locator('[name=prediction]').fill('1');
  await page.getByRole('button',{name:'运行并核对',exact:true}).click();
  assert.match(await page.locator('.lab-metrics').innerText(),/最终 S=1.*阻塞队列：空/);
  assert.match(await page.locator('.study-result').innerText(),/预测正确/);
  await page.getByRole('button',{name:'显示全部步骤',exact:true}).click();
  assert.equal(await page.locator('.study-steps li:visible').count(),4);
  await page.locator('[name=events]').fill('P0:P P1:P P1:V');
  await page.getByRole('button',{name:'运行并核对',exact:true}).click();
  assert.equal(await page.locator('[name=events]').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('[name=events]').evaluate(el=>el===document.activeElement),true);
  await page.getByRole('button',{name:'恢复示例',exact:true}).click();
  assert.equal(await page.locator('[name=events]').inputValue(),'P0:P P1:P P0:V P1:V');
  await page.goto(base+'/labs/cidr/',{waitUntil:'networkidle'});
  await page.locator('[name=prediction]').fill('10.23.32.0');
  await page.getByRole('button',{name:'运行并核对',exact:true}).click();
  assert.match(await page.locator('.study-result').innerText(),/预测正确/);
  await page.getByRole('button',{name:'显示全部步骤',exact:true}).click();
  assert.match(await page.locator('.study-steps').innerText(),/10.23.47.255/);
  assert.match(await page.locator('.study-steps').innerText(),/4094/);
  await page.locator('[name=routes]').fill('10.23.45.67/20');
  await page.getByRole('button',{name:'运行并核对',exact:true}).click();
  assert.equal(await page.locator('[name=routes]').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('[name=routes]').evaluate(el=>el===document.activeElement),true);
  ok('PV and CIDR examples, predictions, step controls, blocked-caller validation, route error focus and reset');
  const nojs=await browser.newContext({javaScriptEnabled:false});
  const staticPage=await nojs.newPage();
  for(const lab of ['semaphore','cidr']){
    await staticPage.goto(base+'/labs/'+lab+'/');
    assert.match(await staticPage.locator('article').innerText(),/算例/);
    assert(await staticPage.locator('article noscript').isVisible());
  }
  await staticPage.goto(base+'/courses/computer-organization/chapter-05/');
  assert(await staticPage.locator('.arithmatex .katex').count()>0);
  const source=await staticPage.content();
  assert(!source.includes('vendor/katex/katex.min.js'));
  const bundle=staticPage.locator('script[src*=bundle]');
  assert.equal(await bundle.count(),1);
  assert.equal(await bundle.evaluate(el=>el.hasAttribute('defer')),true,'The theme bundle is deferred');
  for(const url of ['/','/courses/operating-systems/','/courses/computer-organization/','/courses/computer-networks/','/courses/multimedia-technology/']){
    await staticPage.goto(base+url);
    const image=await staticPage.locator('meta[property="og:image"]').getAttribute('content');
    assert(image.startsWith('https://studynote.chosenecho.top/assets/images/social/'));
    const response=await page.request.get(base+new URL(image).pathname);
    assert.equal(response.status(),200);
    const bytes=await response.body();
    assert.deepEqual([...bytes.subarray(1,4)],[80,78,71]);
  }
  const multimedia=base+'/courses/multimedia-technology/';
  for(let n=1;n<=9;n++){
    const chapter=String(n).padStart(2,'0');
    for(const path of [`chapter-${chapter}/`,`exam/${chapter}/`]){
      await staticPage.goto(multimedia+path);
      const article=staticPage.locator('article');
      const answers=article.locator('details');
      assert(await answers.count()>0,`${path} has no disclosures`);
      assert.equal(await article.locator('details[open]').count(),0,`${path} exposed an answer`);
      if(path.startsWith('exam/')){
        assert.equal(await article.locator('h2').count(),6);
        assert(await article.locator(`a[href^="../../chapter-${chapter}/#"]`).count()>0,`${path} needs a direct return link`);
      }
      for(const width of [320,390]){
        await staticPage.setViewportSize({width,height:844});
        const overflow=await staticPage.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert(overflow<=1,`${path} without JS at ${width}px overflows by ${overflow}px`);
      }
      const summary=answers.first().locator('summary');
      await summary.press('Enter');
      assert(await summary.evaluate(el=>el===document.activeElement && getComputedStyle(el).outlineStyle!=='none'),`${path} visible keyboard focus`);
      assert.notEqual(await answers.first().getAttribute('open'),null,`${path} keyboard disclosure`);
    }
  }
  ok('All nine multimedia chapters and exams fit without JS at 320 and 390px and expose keyboard disclosures and review links');
  await staticPage.setViewportSize({width:320,height:844});
  await staticPage.goto(multimedia+'exam/05/');
  await staticPage.locator('article a[href="#pcm-check"]').first().press('Enter');
  const shortPractice=staticPage.url();
  assert.equal(new URL(shortPractice).hash,'#pcm-check');
  const pcmPrompt=staticPage.locator('article li:has(> #pcm-check)');
  assert.equal(await pcmPrompt.evaluate(li=>[...li.parentElement.children].indexOf(li)+1),10);
  await staticPage.locator('article details summary').press('Enter');
  await staticPage.goto('about:blank');
  await staticPage.goto(shortPractice);
  await staticPage.evaluate(()=>document.fonts.ready);
  assert.equal(await staticPage.locator('article details[open]').count(),0);
  const pcmBox=await pcmPrompt.boundingBox();
  assert(pcmBox.y>=await staticPage.locator('.md-header').evaluate(el=>el.getBoundingClientRect().bottom));
  assert(pcmBox.y+pcmBox.height<=844);
  ok('No-JS short practice reopens at PCM prompt 10 with the answer closed');
  await nojs.close();
  await page.setViewportSize({width:320,height:640});
  await page.goto(multimedia+'exam/05/');
  await page.locator('article summary').press('Enter');
  await page.locator('article a[href="#pcm-check"]').last().click();
  await page.waitForURL(shortPractice);
  await page.waitForFunction(()=>{
    const question=document.querySelector('#pcm-check').closest('li').getBoundingClientRect();
    const top=document.querySelector('.md-top').getBoundingClientRect();
    return question.top>=top.bottom && question.bottom<=innerHeight;
  });
  ok('Returning to PCM prompt 10 keeps the question below the floating back-to-top button');
  ok('No-JS pre-rendered formulas, deferred theme bundle and five valid course-aware PNG share cards');
  }
  assert.deepEqual(report.errors,[]);
  report.passed=true;
}catch(error){report.passed=false;report.failure=error.stack;if(page)await page.screenshot({path:path.join(out,'failure.png'),fullPage:true});throw error;}
finally{
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({...report,anchors:report.anchors?.length}));
  await browser.close(); await new Promise(resolve=>server.close(resolve));
}
