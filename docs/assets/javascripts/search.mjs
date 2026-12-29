const root = document.querySelector('[data-study-search]');
if (root) {
  const input = root.querySelector('.md-search__input');
  const form = root.querySelector('form');
  const toggle = document.getElementById('__search');
  const meta = root.querySelector('.md-search-result__meta');
  const list = root.querySelector('.md-search-result__list');
  const recovery = root.querySelector('[data-search-recovery]');
  const retry = recovery.querySelector('button');
  const config = JSON.parse(document.getElementById('__config').textContent);
  const base = new URL(config.base, location.href);
  const originalTrigger = document.querySelector('.md-header label[for="__search"]');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = originalTrigger.className;
  trigger.dataset.searchToggle = '';
  trigger.setAttribute('aria-label', '打开搜索');
  trigger.setAttribute('aria-controls', 'study-search-panel');
  trigger.append(...originalTrigger.childNodes);
  originalTrigger.replaceWith(trigger);
  let worker = null, controller = null, ready = false, loading = false, failed = false, generation = 0, timer = 0, queryTimeout = 0;
  const pendingQueries = [];
  const aliases = {FCFS: '先来先服务', SPF: '短进程优先', SJF: '短进程优先', RR: '时间片轮转', CPU: '处理器', DRAM: '动态随机存储器', ISA: '指令系统', DOS: '操作系统', PCB: '进程控制块', TLB: '快表', DMA: '直接存储器存取', INODE: 'i 结点'};
  // Only established equivalents expand automatically; other abbreviations keep
  // the existing explicit suggestion so a broad alias cannot silently change intent.
  function searchQuery(value) {
    const key = value.trim().toLowerCase().replace(/\s+/g, ' ');
    if (/^p\s*v\s*操作$/.test(key)) return '信号量';
    if (/^(inode|i\s*[结节]点|索引[结节]点)$/.test(key)) return 'i 结点';
    if (/^(tlb|快表)$/.test(key)) return 'TLB';
    if (key === '死锁避免') return '避免死锁';
    return value.trim();
  }
  const courseNames = {'operating-systems': '操作系统', 'computer-organization': '计算机组成原理', 'computer-networks': '计算机网络', 'multimedia-technology': '多媒体技术'};
  let documents = [];
  let byLocation = new Map();
  let lastQuery = '';
  let returnOnClose = false;
  let suppressFocusOpen = false;
  // No query yet: the panel is only the field, with no empty result area under it.
  root.dataset.searchIdle = '';

  function sync() {
    trigger.setAttribute('aria-expanded', String(toggle.checked));
    trigger.setAttribute('aria-label', toggle.checked ? '关闭搜索' : '打开搜索');
    root.querySelector('.md-search__scrollwrap').tabIndex = toggle.checked ? 0 : -1;
    if (toggle.checked) load();
    else {
      // Return focus to the opener when the panel closes from a keyboard action
      // (Esc). On desktop the header trigger is display:none, so fall back to the
      // field itself; suppress the "focus opens the panel" handler so it stays closed.
      if (returnOnClose && trigger.getClientRects().length) trigger.focus({preventScroll: true});
      else if (returnOnClose) { suppressFocusOpen = true; input.focus({preventScroll: true}); suppressFocusOpen = false; }
      else if (document.activeElement === input) input.blur();
    }
    returnOnClose = false;
  }
  function setOpen(open, restore = false) {
    const drawer = document.getElementById('__drawer');
    if (open && drawer?.checked) {
      drawer.checked = false;
      drawer.dispatchEvent(new Event('change', {bubbles: true}));
    }
    returnOnClose = restore;
    toggle.checked = open;
    toggle.dispatchEvent(new Event('change', {bubbles: true}));
  }
  function fail(message) {
    window.clearTimeout(queryTimeout);
    controller?.abort();
    worker?.terminate();
    worker = null;
    loading = ready = false;
    failed = true;
    delete root.dataset.searchIdle;
    pendingQueries.length = 0;
    list.replaceChildren();
    root.removeAttribute('aria-busy');
    input.removeAttribute('aria-busy');
    meta.textContent = message;
    recovery.hidden = false;
    retry.disabled = false;
    retry.hidden = false;
    retry.textContent = '重新加载搜索';
  }
  const share = root.querySelector('[data-md-component="search-share"]');
  function updateShare() {
    const url = new URL(location.href);
    url.searchParams.delete('h');
    url.searchParams.set('q', input.value.trim());
    share.href = url.href;
  }
  share.addEventListener('click', async event => {
    event.preventDefault();
    try { await navigator.clipboard.writeText(share.href); }
    catch { meta.textContent = '浏览器未允许复制，请手动复制：' + share.href; }
  });
  input.addEventListener('input', updateShare);
  input.value = new URL(location.href).searchParams.get('q') || '';
  updateShare();
  function query() {
    updateShare();
    if (!ready || !worker) return;
    lastQuery = input.value.trim();
    recovery.hidden = true;
    root.querySelector('.search-alias-hint')?.remove();
    window.clearTimeout(queryTimeout);
    if (!lastQuery) {
      root.dataset.searchIdle = '';
      input.removeAttribute('aria-busy');
      list.replaceChildren();
      meta.textContent = '输入章节名或概念开始搜索';
      return;
    }
    delete root.dataset.searchIdle;
    input.setAttribute('aria-busy', 'true');
    meta.textContent = '正在搜索…';
    pendingQueries.push(lastQuery);
    worker.postMessage({type: 2, data: searchQuery(lastQuery)});
    queryTimeout = window.setTimeout(() => fail('搜索未能完成，请重新加载搜索或浏览首页。'), 4000);
  }
  function safeMarkup(html) {
    const parsed = new DOMParser().parseFromString(String(html), 'text/html');
    function copy(node) {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent);
      const fragment = document.createDocumentFragment();
      for (const child of node.childNodes) fragment.append(copy(child));
      if (node.nodeName === 'MARK') { const mark = document.createElement('mark'); mark.append(fragment); return mark; }
      return fragment;
    }
    return copy(parsed.body);
  }
  function queryVariants() {
    const query = searchQuery(lastQuery).toLowerCase();
    // Explicit corpus-backed equivalents, not loose character overlap. Avoidance
    // is taught as 避免死锁 in 安全性 and as the 银行家算法 worked method.
    const variants = query === 'tlb' ? ['tlb', '快表']
      : query === '避免死锁' ? ['避免死锁', '银行家算法'] : [query];
    return variants.map(value => value.match(/[\p{L}\p{N}]+/gu) || []);
  }
  function queryParts() {
    return [...new Set(queryVariants().flat())];
  }
  // The worker returns markup with <mark> highlights, so match against the plain
  // copy of the same entry instead of the rendered one.
  function plainDoc(doc) {
    return byLocation.get(doc.location) || {title: String(doc.title).replace(/<[^>]*>/g, ''), text: String(doc.text).replace(/<[^>]*>/g, '')};
  }
  // Membership requires a complete phrase (or every whitespace-separated term).
  // Two unrelated words such as 磁盘 and 调度 in a long entry are not 磁盘调度.
  function matchScore(doc) {
    const source = plainDoc(doc);
    const title = source.title.toLowerCase();
    const content = (source.title + ' ' + source.text).toLowerCase();
    const variants = queryVariants();
    return Math.max(0, ...variants.map((parts, i) => {
      if (!parts.length || !parts.every(part => content.includes(part))) return 0;
      // Prefer the user's primary phrase, then exact title matches. Worker order
      // breaks ties; no locations or chapter numbers participate in ranking.
      // Within the same phrase/title tier, a focused explanation outranks a long
      // revision checklist that mentions the same term among many other topics.
      // The bounded bonus cannot outrank a stronger phrase or title tier.
      const titleHit = parts.every(part => title.includes(part));
      const titleCoverage = parts.join('').length / Math.max(1, title.length);
      return (variants.length - i) * 100 + (titleHit ? 50 + 30 * titleCoverage : 0)
        + 2 / (1 + source.text.length / 200);
    }));
  }
  // Rescue terms absent from the worker index using the same downloaded data.
  function fallbackResults() {
    const parts = queryParts();
    if (!parts.length) return [];
    const matches = [];
    for (const doc of documents) {
      const score = matchScore(doc);
      if (score) matches.push({doc, score});
    }
    matches.sort((a, b) => b.score - a.score);
    const groups = new Map();
    const escape = value => String(value).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    for (const {doc} of matches) {
      const key = doc.location.split('#')[0];
      if (!groups.has(key)) groups.set(key, []);
      const group = groups.get(key);
      if (group.length >= 3) continue;
      const plain = doc.text.replace(/\s+/g, ' ');
      const offset = Math.max(0, plain.toLowerCase().indexOf(parts[0]) - 50);
      group.push({...doc, title: escape(doc.title), text: escape(plain.slice(offset, offset + 220))});
    }
    return [...groups.values()];
  }
  function readableMath(source) {
    const symbols = {ge: '≥', geq: '≥', geqslant: '≥', le: '≤', leq: '≤', leqslant: '≤',
      times: '×', div: '÷', cdot: '·', pm: '±', approx: '≈', equiv: '≡', sim: '∼',
      alpha: 'α', beta: 'β', eta: 'η', tau: 'τ', Delta: 'Δ', rho: 'ρ', nu: 'ν', mu: 'μ',
      log: 'log', sum: 'Σ', infty: '∞', quad: ' ', qquad: ' ', cdots: '…',
      lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋', langle: '⟨', rangle: '⟩',
      oplus: '⊕', ll: '≪', leftarrow: '←', bmod: ' mod '};
    const text = source.replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
      .replace(/\\pmod\{([^{}]*)\}/g, '(mod $1)')
      .replace(/\\([a-zA-Z]+)/g, (command, name) => symbols[name] ?? command)
      .replace(/([_^])\{([^{}]*)\}/g, '$1($2)');
    // Nested/unsupported notation stays in the full article; don't display partial
    // TeX commands or pretend a truncated complex formula is a faithful rendering.
    if (/[\\{}]/.test(text)) return '〔公式见正文〕';
    return text.trim();
  }
  function summaryText(doc) {
    const plain = plainDoc(doc).text;
    return plain.replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g,
      (_, inline, display, dollars, single) => readableMath(inline ?? display ?? dollars ?? single))
      .replace(/\s+/g, ' ').trim();
  }
  // Build every excerpt from the same plain index entry: the worker may return
  // the full section while fallback results are already shortened. Keep the match
  // in view and bound visible text to 220 characters plus at most two ellipses.
  function excerpt(doc) {
    const text = summaryText(doc);
    const parts = queryParts();
    const lower = text.toLowerCase();
    const positions = parts.map(part => lower.indexOf(part)).filter(index => index >= 0);
    const start = Math.max(0, (positions.length ? Math.min(...positions) : 0) - 50);
    const body = text.slice(start, start + 220);
    const fragment = document.createDocumentFragment();
    if (start) fragment.append('…');
    const pattern = parts.length ? new RegExp(parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'giu') : null;
    let offset = 0;
    for (const match of pattern ? body.matchAll(pattern) : []) {
      fragment.append(body.slice(offset, match.index));
      const mark = document.createElement('mark');
      mark.textContent = match[0]; fragment.append(mark);
      offset = match.index + match[0].length;
    }
    fragment.append(body.slice(offset));
    if (start + body.length < text.length) fragment.append('…');
    return fragment;
  }
  // The complete index repairs worker omissions, including a relevant section on
  // a page already returned by the worker. Keep its order for equal phrase scores.
  function merge(items) {
    if (!queryParts().length) return items;
    const groups = new Map();
    const seen = new Set();
    for (const group of [...items, ...fallbackResults()]) {
      for (const doc of group) {
        if (!matchScore(doc) || seen.has(doc.location)) continue;
        const key = doc.location.split('#')[0];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(doc);
        seen.add(doc.location);
      }
    }
    const ranked = [...groups.values()];
    for (const group of ranked) group.sort((a, b) => matchScore(b) - matchScore(a));
    return ranked.sort((a, b) => matchScore(b[0]) - matchScore(a[0]));
  }
  function render(items) {
    items = merge(items);
    delete root.dataset.searchIdle;
    input.removeAttribute('aria-busy');
    recovery.hidden = true;
    const fragment = document.createDocumentFragment();
    let shown = 0;
    for (const group of items) {
      const row = document.createElement('li');
      row.className = 'md-search-result__item';
      for (const [i, doc] of group.entries()) {
        const url = new URL(doc.location, base);
        if (url.origin !== base.origin) continue;
        url.searchParams.set('h', lastQuery);
        const link = document.createElement('a');
        link.className = 'md-search-result__link';
        link.href = url.href;
        const article = document.createElement('article');
        article.className = 'md-search-result__article md-typeset';
        const title = document.createElement(i ? 'h3' : 'h2');
        // The link wraps an article, which Chromium's name-from-content walk does
        // not enter, so point the link at its visible title explicitly. The id is
        // positional per render and never contains index or document strings.
        const titleId = 'study-search-result-title-' + shown;
        title.id = titleId;
        link.setAttribute('aria-labelledby', titleId);
        title.append(safeMarkup(doc.title));
        article.append(title);
        const course = courseNames[url.pathname.match(/\/courses\/([^/]+)\//)?.[1]];
        if (course) {
          const label = document.createElement('small');
          label.className = 'search-course-label';
          label.textContent = course;
          article.prepend(label);
        }
        if (doc.text) { const snippet = document.createElement('p'); snippet.append(excerpt(doc)); article.append(snippet); }
        link.append(article);
        row.append(link);
        shown++;
      }
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    meta.textContent = shown ? `${shown} 个符合条件的结果` : '没有找到符合条件的结果，请换个关键词或查看首页';
    if (!shown) { recovery.hidden = false; retry.hidden = true; }
    const alias = aliases[lastQuery.toUpperCase()];
    if (!shown && alias) {
      const hint = document.createElement('p');
      hint.className = 'search-alias-hint';
      hint.textContent = '试试中文词：';
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = alias;
      button.addEventListener('click', () => { input.value = alias; query(); input.focus(); });
      hint.append(button); meta.after(hint);
    }
  }
  async function load(force = false) {
    if (ready || loading || (failed && !force)) return;
    failed = false;
    loading = true;
    recovery.hidden = true;
    retry.hidden = false;
    root.setAttribute('aria-busy', 'true');
    meta.textContent = '正在加载搜索引擎…';
    controller = new AbortController();
    const token = ++generation;
    // Loading includes network transfer and worker setup. Its reliability deadline
    // is separate from the unchanged 4s query watchdog and measured open budget.
    const timeout = window.setTimeout(() => { if (token === generation && !ready) fail('搜索加载超时，请重试或浏览首页。'); }, 15000);
    try {
      const response = await fetch(new URL('search/search_index.json', base), {signal: controller.signal, cache: force ? 'reload' : 'no-cache'});
      if (!response.ok) throw Error('search index request failed');
      const data = await response.json();
      if (!Array.isArray(data.docs) || !data.config) throw Error('invalid search index');
      if (token !== generation || !loading) return;
      const parser = new DOMParser();
      const plain = value => {
        const text = String(value);
        // The build strips markup from section text. Parse entries that still
        // need HTML decoding or normalization, such as titles with entities.
        return /[<&\r\0]|^\s/.test(text)
          ? parser.parseFromString(text, 'text/html').body.textContent
          : text;
      };
      documents = data.docs.map(doc => ({...doc, title: plain(doc.title), text: plain(doc.text)}));
      byLocation = new Map(documents.map(doc => [doc.location, doc]));
      worker = new Worker(new URL(config.search, location.href));
      worker.onerror = event => { event.preventDefault(); window.clearTimeout(timeout); if (token === generation) fail('搜索引擎未能载入，请重试或浏览首页。'); };
      worker.onmessage = event => {
        if (token !== generation) return;
        if (event.data.type === 1) {
          window.clearTimeout(timeout);
          loading = false; ready = true;
          root.removeAttribute('aria-busy');
          meta.textContent = '输入章节名或概念开始搜索';
          query();
        } else if (event.data.type === 3) {
          const completed = pendingQueries.shift();
          if (completed !== input.value.trim()) return;
          window.clearTimeout(queryTimeout);
          lastQuery = completed;
          render(event.data.data.items || []);
        }
      };
      worker.postMessage({type: 0, data: {...data, options: {suggest: false}}});
    } catch {
      window.clearTimeout(timeout);
      if (token === generation && loading) fail('搜索索引加载失败，请重试或浏览首页。');
    }
  }
  trigger.addEventListener('click', () => { setOpen(!toggle.checked, toggle.checked); if (toggle.checked) input.focus(); });
  toggle.addEventListener('change', sync);
  input.addEventListener('focus', () => { if (suppressFocusOpen) return; if (!toggle.checked) setOpen(true); else load(); });
  input.addEventListener('input', event => { if (!toggle.checked) setOpen(true); window.clearTimeout(timer); if (event.isComposing) return; timer = window.setTimeout(() => { if (!ready) load(); else query(); }, 150); });
  input.addEventListener('compositionend', () => { window.clearTimeout(timer); if (!ready) load(); else query(); });
  retry.addEventListener('click', () => { retry.disabled = true; retry.textContent = '正在重试…'; load(true); });
  form.addEventListener('submit', event => { event.preventDefault(); query(); });
  form.addEventListener('reset', () => {
    // The reset control clears the query. With nothing to clear, closing the panel is
    // what reaching for that × means, since the alternative is a button that does nothing.
    const hadQuery = !!input.value.trim();
    window.setTimeout(() => {
      query();
      if (hadQuery) input.focus();
      else setOpen(false, true);
    }, 0);
  });
  root.addEventListener('keydown', event => {
    // Enter confirms Chinese/Japanese candidates; Safari may report that key as
    // 229 after compositionend. Do not navigate or close during IME confirmation.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false, true); return; }
    const links = [...list.querySelectorAll('.md-search-result__link')];
    const index = links.indexOf(event.target);
    if (event.target !== input && index < 0) return;
    if (input.value.trim() !== lastQuery) return;
    if (event.key === 'Enter' && event.target === input && links.length && !input.hasAttribute('aria-busy')) {
      event.preventDefault(); links[0].click(); return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !links.length || input.hasAttribute('aria-busy')) return;
    event.preventDefault();
    // Keep native list/link semantics and move real focus, rather than assigning
    // option roles to navigable result cards or trapping Tab in a custom widget.
    if (event.key === 'ArrowUp' && index === 0) { input.focus(); return; }
    const next = index < 0 ? (event.key === 'ArrowDown' ? 0 : links.length - 1) : Math.min(links.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1));
    links[next].focus({preventScroll: true});
    links[next].scrollIntoView({block: 'nearest'});
  });
  // Labels inside the search UI are a single toggle: open when the panel is closed,
  // close when it is open. The state is captured on pointerdown, because losing focus
  // already closes the panel before the click arrives; toggling on the click-time state
  // reopened it and left the panel impossible to dismiss. Cancelling the default stops
  // the label from flipping #__search itself on top of that.
  let labelOpens = false;
  root.addEventListener('pointerdown', event => {
    if (!event.target.closest('label[for="__search"]')) return;
    labelOpens = !toggle.checked;
    event.preventDefault();
  });
  root.addEventListener('click', event => {
    if (!event.target.closest('label[for="__search"]')) {
      if (!toggle.checked) { setOpen(true); input.focus(); }
      return;
    }
    event.preventDefault();
    if (labelOpens) { setOpen(true); input.focus(); }
    else setOpen(false, true);
  });
  root.addEventListener('focusout', event => {
    if (event.relatedTarget) {
      if (!root.contains(event.relatedTarget) && toggle.checked) setOpen(false);
    } else window.setTimeout(() => { if (!root.contains(document.activeElement) && toggle.checked) setOpen(false); }, 0);
  });
  document.addEventListener('focusin', event => {
    if (toggle.checked && event.target !== trigger && !root.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (!['/', 's', 'f'].includes(event.key) || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    event.preventDefault(); setOpen(true); input.focus();
  });
  if (input.value) { setOpen(true); input.focus(); } else sync();
  // Highlight destination text without eagerly downloading the search index.
  const content = document.querySelector('.md-content__inner');
  const highlight = new URL(location.href).searchParams.get('h') || '';
  if (content && highlight.length <= 100 && config.features?.includes('search.highlight')) {
    const terms = [...new Set(searchQuery(highlight).match(/[\p{L}\p{N}]+/gu) || [])].sort((a, b) => b.length - a.length);
    if (terms.length) {
      const pattern = new RegExp(terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'giu');
      const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, {acceptNode(node) {
        return node.parentElement.closest('script,style,pre,code,mark,textarea,button,select,dialog,.arithmatex,.katex,.study-toolbar,[data-study-lab],.headerlink') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }});
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const matches = [...node.textContent.matchAll(pattern)];
        if (!matches.length) continue;
        const fragment = document.createDocumentFragment();
        let offset = 0;
        for (const match of matches) {
          fragment.append(node.textContent.slice(offset, match.index));
          const mark = document.createElement('mark'); mark.textContent = match[0]; fragment.append(mark);
          offset = match.index + match[0].length;
        }
        fragment.append(node.textContent.slice(offset)); node.replaceWith(fragment);
      }
    }
  }
}
