/* A small navigation layer over the existing renderers. No framework or
   content fetch is required. Existing hashes remain valid. */
(() => {
  'use strict';
  // Life-portfolio introductions record purpose, choices and experience.
  // Implementation status and versioned evidence belong in the linked project repositories.

  const detailViews = new Set(['fictionDetailPage', 'disciplinePeriodPage',
    'cognitionDetailPage', 'survivalDetailPage', 'projectPage']);
  const byId = id => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const memory = new Map();
  const lastVisit = new Map();
  let generation = 0;
  let inputVersion = 0;
  let chapterHeadings = [];
  let scrollFrame = 0;
  let saveTimer = 0;

  function routeLink(label, route, className = '', up = false) {
    const a = el('a', className, label);
    a.href = route; a.dataset.route = route;
    if (up) a.dataset.up = 'true';
    return a;
  }
  function toLink(button, route, up = false) {
    const a = routeLink(undefined, route, button.className, up);
    for (const attribute of button.attributes) {
      if (!['class', 'onclick', 'type'].includes(attribute.name)) a.setAttribute(attribute.name, attribute.value);
    }
    a.append(...button.childNodes);
    button.replaceWith(a);
    return a;
  }
  function arrow(node) {
    const dot = node.querySelector(':scope > .portal-dot, :scope > .category-dot');
    if (dot) dot.remove();
    if (!node.querySelector(':scope > .entry-arrow, :scope > .cognition-card-arrow, :scope > .survival-major-arrow, :scope > .period-arrow')) {
      const mark = el('span', 'entry-arrow', '→');
      mark.setAttribute('aria-hidden', 'true'); node.append(mark);
    }
  }
  function flattenDirectory() {
    const main = byId('abilityPage').querySelector('main');
    const columns = [...main.querySelectorAll('.category-grid')].map(column => [...column.children]);
    if (!columns.length) return;
    const ordered = [];
    for (let row = 0; row < Math.max(...columns.map(column => column.length)); row++) {
      columns.forEach(column => { if (column[row]) ordered.push(column[row]); });
    }
    main.replaceChildren(...ordered); // Preserve the old desktop row order on every device.
  }
  function prepareLinks(view, info) {
    view.querySelectorAll('button').forEach(button => {
      let route = '';
      let up = false;
      const slug = button.dataset.slug;
      if (button.dataset.route) route = button.dataset.route;
      else if (button.matches('.brand')) route = '#home';
      else if (button.matches('.back-link') && info.parent) { route = info.parent.route; up = true; }
      else if (button.matches('.category')) route = '#ability/' + encodeURIComponent(button.querySelector('.category-title').textContent);
      else if (button.matches('.project-work')) route = info.route + '/' + button.dataset.index;
      else if (button.matches('.fiction-work') && slug) route = '#ability/Fiction/' + slug;
      else if (button.matches('.cognition-theme-card') && slug) route = '#ability/Cognition/' + slug;
      else if (button.matches('.period-item') && slug) route = '#ability/Discipline/' + slug;
      else if (button.matches('.survival-major-node') && slug) route = '#ability/Survival%20Skills/' + slug;
      else if (button.matches('.survival-subnode, .survival-priority-node') && slug) route = '#ability/Survival%20Skills/situation-assessment/' + slug;
      if (route) toLink(button, route, up);
    });
    // A shared project view gets a new parent even after its button became a link.
    const back = view.querySelector('.topbar .back-link');
    if (back && info.parent) {
      back.href = info.parent.route; back.dataset.route = info.parent.route; back.dataset.up = 'true';
      back.textContent = '← ' + info.parent.label;
    }
    view.querySelectorAll('.fiction-work, .survival-subnode, .survival-priority-node').forEach(arrow);
  }
  function stampControls(view) {
    view.querySelectorAll('a, button, summary').forEach((node, index) => {
      if (!node.id) node.id = view.id + '-control-' + index;
    });
  }
  function breadcrumbs(view, info) {
    view.querySelector('.breadcrumbs')?.remove();
    if (info.trail.length < 3) return;
    const nav = el('nav', 'breadcrumbs'); nav.setAttribute('aria-label', 'Breadcrumb');
    const list = el('ol');
    info.trail.forEach((part, index) => {
      const li = el('li');
      if (index === info.trail.length - 1) {
        const label = el('span', '', part.label); label.setAttribute('aria-current', 'page'); li.append(label);
      } else li.append(routeLink(part.label, part.route, '', true));
      list.append(li);
    });
    nav.append(list); view.querySelector('.topbar').after(nav);
  }
  function tocList(info, headings) {
    const list = el('ol', 'toc-list');
    headings.forEach(heading => {
      const li = el('li');
      const a = routeLink(heading.dataset.tocLabel || heading.textContent.trim(), info.route + '?section=' + heading.id);
      a.dataset.chapterLink = heading.id;
      li.append(a); list.append(li);
    });
    return list;
  }
  function updateTocVisibility() {
    const main = document.querySelector('.view.active .reading-main');
    if (!main) return;
    const copy = main.querySelector('.reading-copy');
    const mobile = main.querySelector('.toc-mobile');
    const rail = main.querySelector('.toc-rail');
    if (!mobile || !rail) return;
    const readingHeight = copy.scrollHeight - (mobile.hidden ? 0 : mobile.offsetHeight);
    const needed = chapterHeadings.length >= 2 && readingHeight > window.innerHeight * 1.7;
    mobile.hidden = !needed; rail.hidden = !needed;
    main.classList.toggle('has-toc', needed);
  }
  function prepareReading(view, info) {
    chapterHeadings = [];
    if (!detailViews.has(view.id)) return;
    const main = view.querySelector('main');
    main.classList.add('reading-main');
    let copy = main.querySelector(':scope > .reading-copy');
    if (!copy) { copy = el('div', 'reading-copy'); copy.append(...main.childNodes); main.append(copy); }
    main.querySelectorAll('.toc-rail, .toc-mobile, .page-return').forEach(node => node.remove());
    // Keep the original empty sections, but omit them from chapter navigation.
    chapterHeadings = [...copy.querySelectorAll('h2')].filter(heading => {
      const section = heading.closest('.fiction-section');
      return !section?.querySelector('.fiction-empty, .fiction-full-link');
    });
    chapterHeadings.forEach((heading, index) => {
      if (!heading.id) heading.id = view.id + '-section-' + (index + 1);
      heading.dataset.chapter = 'true'; heading.tabIndex = -1;
    });
    if (chapterHeadings.length >= 2) {
      const rail = el('aside', 'toc-rail'); rail.setAttribute('aria-label', 'On this page');
      rail.append(el('p', 'toc-heading', 'ON THIS PAGE'), tocList(info, chapterHeadings));
      const mobile = el('details', 'toc-mobile');
      mobile.append(el('summary', '', 'On this page · 本頁章節'), tocList(info, chapterHeadings));
      const heading = copy.querySelector(':scope > header, :scope > .period-heading');
      if (heading) heading.after(mobile); else copy.prepend(mobile);
      main.append(rail);
    }
    if (info.parent) {
      const bottom = el('nav', 'page-return'); bottom.setAttribute('aria-label', 'Return to collection');
      bottom.append(routeLink('← Back to ' + info.parent.label, info.parent.route, '', true)); copy.append(bottom);
    }
    updateTocVisibility();
  }
  function decorate(info) {
    const view = document.querySelector('.view.active');
    prepareLinks(view, info); breadcrumbs(view, info); prepareReading(view, info);
    const main = view.querySelector('main');
    if (!main.id) main.id = view.id + '-main';
    main.tabIndex = -1;
    const title = view.querySelector('h1');
    if (!title.id) title.id = view.id + '-title';
    title.tabIndex = -1;
    main.setAttribute('aria-labelledby', title.id);
    if (!view.querySelector('.skip-link')) {
      const skip = el('a', 'skip-link', 'Skip to content · 跳至內容');
      skip.href = info.route; skip.dataset.skip = 'true'; view.prepend(skip);
    }
    stampControls(view); applyLanguageTags(view);
    return { view, title };
  }
  function updateChapterPosition() {
    if (!chapterHeadings.length) return;
    const bar = document.querySelector('.view.active .topbar');
    const limit = (bar?.getBoundingClientRect().height || 64) + 40;
    let current = chapterHeadings[0];
    for (const heading of chapterHeadings) { if (heading.getBoundingClientRect().top <= limit) current = heading; }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = chapterHeadings.at(-1);
    document.querySelectorAll('.view.active [data-chapter-link]').forEach(link => {
      if (link.dataset.chapterLink === current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function moveToSection(id, smooth = false) {
    const target = byId(id);
    if (!target?.closest('.view.active') || !target.hasAttribute('data-chapter')) return false;
    document.querySelector('.view.active .toc-mobile')?.removeAttribute('open');
    const bar = document.querySelector('.view.active .topbar');
    const y = Math.max(0, window.scrollY + target.getBoundingClientRect().top - bar.getBoundingClientRect().height - 24);
    target.focus({ preventScroll: true });
    window.scrollTo({ top: y, left: 0,
      behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    updateChapterPosition();
    return true;
  }
  function remember(write = true, focus = document.activeElement) {
    const entry = Router.getCurrentEntry();
    if (!entry) return;
    const view = document.querySelector('.view.active');
    const snapshot = {
      x: window.scrollX,
      y: window.scrollY,
      focusId: view?.contains(focus) && focus.id ? focus.id : entry.focusId
    };
    const saved = { ...entry, ...snapshot };
    memory.set(entry.id, saved);
    lastVisit.set(entry.route, saved);
    if (write) Router.updateCurrentEntry(snapshot);
  }

  function render(info, saved = null, initial = false) {
    const token = ++generation;
    const input = inputVersion;
    renderRoutePage(info);
    const { view, title } = decorate(info);
    const restore = () => {
      if (token !== generation || input !== inputVersion) return;
      updateTocVisibility();
      const focus = saved?.focusId ? byId(saved.focusId) : null;
      if (saved) {
        if (focus && view.contains(focus) && focus.getClientRects().length) focus.focus({ preventScroll: true });
        else if (!initial) title.focus({ preventScroll: true });
        window.scrollTo({ left: saved.x || 0, top: saved.y || 0, behavior: 'instant' });
      } else if (!info.section || !moveToSection(info.section)) {
        if (!initial) title.focus({ preventScroll: true });
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      remember(); updateChapterPosition();
    };
    requestAnimationFrame(restore);
    // Only schedule another layout/scroll restoration when web fonts are still loading.
    if (document.fonts?.status === 'loading') {
      document.fonts.ready.then(() => requestAnimationFrame(restore));
    }
  }

  document.addEventListener('click', event => {
    const a = event.target.closest('a');
    if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || a.target === '_blank' ||
        a.hasAttribute('download')) return;
    if (a.dataset.skip) {
      event.preventDefault();
      const main = a.closest('.view').querySelector('main');
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(type => {
    window.addEventListener(type, () => { inputVersion++; }, { passive: true, capture: true });
  });
  window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; updateChapterPosition(); });
    clearTimeout(saveTimer); saveTimer = setTimeout(() => remember(), 180);
  }, { passive: true });
  window.addEventListener('pagehide', () => remember());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') remember();
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateTocVisibility, 120);
  });

  flattenDirectory();
  Router.start({
    render,
    remember: focus => remember(true, focus),
    rememberPrevious: () => remember(false),
    getSaved: route => lastVisit.get(route),
    getSavedById: id => memory.get(id),
    onSection: id => moveToSection(id, true),
    onSameRoute: () => {
      document.querySelector('.view.active h1')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      remember();
    }
  });
})();