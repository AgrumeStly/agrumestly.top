(() => {
  'use strict';
  const { clean, resolve, ui, preferred, remember } = window.SiteI18n;
  const main = document.querySelector('main');
  const footer = document.querySelector('footer');
  const brand = document.querySelector('.brand');
  const languageGroup = document.querySelector('.language-switch');
  let language = preferred();
  let data = null;
  let view = null;
  const diagnose = message => console.warn(`[site.yml] ${message}`);
  const element = (tag, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  };
  function text(node, value) {
    node.textContent = value.text;
    node.lang = value.lang;
  }
  function linkURL(value) {
    if (!clean(value)) return null;
    try {
      const url = new URL(value);
      if (['https:', 'http:'].includes(url.protocol) && url.hostname && !url.username && !url.password) return url.href;
      if (url.protocol === 'mailto:' && /^[^\s@?]+@[^\s@?]+$/.test(url.pathname)) return url.href;
    } catch { /* Invalid links become plain content. */ }
    return null;
  }
  function imageURL(value) {
    const path = clean(value);
    if (!path || path.startsWith('//') || path.includes('\\')) return null;
    try {
      // Relative paths start at the site root, not data/.
      const url = new URL(path, `${location.origin}/`);
      if (url.username || url.password) return null;
      if (url.protocol === 'https:' || (url.origin === location.origin && !/^[a-z][a-z\d+.-]*:/i.test(path))) return url.href;
    } catch { /* Invalid image sources use the letter avatar. */ }
    return null;
  }
  function validate(raw) {
    const mapping = value => value && typeof value === 'object' && !Array.isArray(value);
    if (!mapping(raw) || !clean(raw.name)) throw new Error('data/site.yml: name must be a non-empty string.');
    const bilingual = (value, path) => {
      if (value == null) return {};
      if (!mapping(value)) { diagnose(`${path}: expected zh/en text; ignored.`); return {}; }
      const result = {};
      for (const code of ['zh', 'en']) {
        if (value[code] != null && typeof value[code] !== 'string') diagnose(`${path}.${code}: expected text; ignored.`);
        result[code] = clean(value[code]);
      }
      return result;
    };
    const array = key => {
      if (raw[key] == null) return [];
      if (!Array.isArray(raw[key])) { diagnose(`${key}: expected a list; ignored.`); return []; }
      return raw[key];
    };
    if (raw.avatar != null && typeof raw.avatar !== 'string') diagnose('avatar: expected an image path or empty value; using the letter avatar.');
    return {
      name: clean(raw.name), avatar: clean(raw.avatar), bio: bilingual(raw.bio, 'bio'),
      links: array('links').flatMap((item, index) => {
        if (!mapping(item) || !clean(item.label) || !linkURL(item.url)) {
          diagnose(`links[${index}]: missing label or valid URL; skipped.`); return [];
        }
        return [{ label: clean(item.label), validURL: linkURL(item.url) }];
      }),
      projects: array('projects').flatMap((item, index) => {
        if (!mapping(item)) { diagnose(`projects[${index}]: expected a mapping; skipped.`); return []; }
        const name = bilingual(item.name, `projects[${index}].name`);
        if (!resolve(name, language).text) { diagnose(`projects[${index}]: missing name; skipped.`); return []; }
        const validURL = linkURL(item.url);
        if (clean(item.url) && !validURL) diagnose(`projects[${index}].url: invalid URL; rendered as text.`);
        return [{ name, description: bilingual(item.description, `projects[${index}].description`), validURL }];
      })
    };
  }
  const iconPaths = {
    email: 'M3 5h18v14H3z M3 6l9 7 9-7',
    github: 'M9 19c-4 1-4-2-6-2 M15 22v-4c0-1 .1-1.4-.5-2 3-.3 5.5-1.5 5.5-6a4.7 4.7 0 0 0-1-3.3c.3-1 .3-2.3-.1-3.2 0 0-1.2-.4-3.4 1.2a12 12 0 0 0-7 0C6.3 3.1 5.1 3.5 5.1 3.5c-.4.9-.4 2.2-.1 3.2A4.7 4.7 0 0 0 4 10c0 4.5 2.5 5.7 5.5 6-.6.6-.5 1.2-.5 2v4',
    blog: 'M4 3h13v18H4z M17 7h3v14h-3 M7 7h7 M7 11h7 M7 15h4',
    x: 'M4 3l16 18h-4L2 3h4 M20 3L4 21',
    link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2'
  };
  function icon(kind) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(key, value);
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', Object.hasOwn(iconPaths, kind) ? iconPaths[kind] : iconPaths.link);
    svg.append(path);
    return svg;
  }
  function avatarPicture(path) {
    const frame = element('div', 'avatar');
    const fallback = element('span', 'avatar-letter');
    const label = element('span');
    fallback.setAttribute('aria-hidden', 'true');
    fallback.append(label);
    frame.append(fallback);
    const src = imageURL(path);
    let image = null;
    if (src) {
      image = element('img');
      image.width = 320;
      image.height = 320;
      image.loading = 'eager';
      image.decoding = 'async';
      image.style.objectFit = 'cover';
      image.alt = ''; // Decorative: the adjacent heading already identifies the person.
      image.addEventListener('error', () => image.remove(), { once: true });
      frame.append(image);
    }
    return {
      node: frame,
      update() {
        const initial = Array.from(data.name)[0];
        if (label.textContent !== initial) label.textContent = initial;
        if (image) {
          image.lang = language === 'zh' ? 'zh-CN' : 'en';
          if (!image.hasAttribute('src')) image.src = src;
        }
      }
    };
  }
  function build() {
    const updates = [];
    const texts = [];
    const bind = (node, value) => texts.push({ node, value });
    const fragment = document.createDocumentFragment();
    const profile = element('section', 'profile');
    profile.setAttribute('aria-labelledby', 'profile-name');
    {
      const avatar = avatarPicture(data.avatar);
      profile.append(avatar.node);
      updates.push(avatar.update);
      profile.classList.add('has-avatar');
    }
    const details = element('div', 'profile-details');
    const name = element('h1');
    name.id = 'profile-name';
    name.textContent = data.name;
    details.append(name);
    if (resolve(data.bio, language).text) {
      const bio = element('p', 'bio');
      details.append(bio);
      bind(bio, () => resolve(data.bio, language));
    }
    const socials = data.links;
    if (socials.length) {
      const socialGroup = element('nav', 'socials');
      updates.push(() => { const label = ui('socialsLabel', language); socialGroup.setAttribute('aria-label', label.text); socialGroup.lang = label.lang; });
      for (const item of socials) {
        const link = element('a', 'social-link');
        link.href = item.validURL;
        const label = element('span', 'social-label');
        const url = new URL(item.validURL);
        const kind = url.protocol === 'mailto:' ? 'email' : url.hostname === 'github.com' ? 'github' : ['x.com', 'twitter.com'].includes(url.hostname) ? 'x' : url.hostname.startsWith('blog.') ? 'blog' : 'link';
        label.textContent = item.label;
        link.append(icon(kind), label);
        socialGroup.append(link);
      }
      details.append(socialGroup);
    }
    profile.append(details);
    fragment.append(profile);
    const projects = data.projects;
    if (projects.length) {
      const section = element('section', 'projects');
      section.id = 'projects';
      section.setAttribute('aria-labelledby', 'projects-heading');
      const heading = element('h2');
      heading.id = 'projects-heading';
      bind(heading, () => ui('projectsTitle', language));
      const list = element('div', 'project-list');
      for (const [index, item] of projects.entries()) {
        const article = element('article', 'project');
        article.id = `project-${index + 1}`;
        article.style.setProperty('--entry-delay', `${80 + Math.min(index, 6) * 45}ms`);
        const content = element(item.validURL ? 'a' : 'div', 'project-content');
        if (item.validURL) content.href = item.validURL;
        const copy = element('div', 'project-copy');
        const title = element('h3');
        title.id = `project-title-${index + 1}`;
        if (item.validURL) content.setAttribute('aria-labelledby', title.id);
        copy.append(title);
        bind(title, () => resolve(item.name, language));
        if (resolve(item.description, language).text) {
          const description = element('p', 'project-description');
          copy.append(description);
          bind(description, () => resolve(item.description, language));
        }
        content.append(copy);
        article.append(content);
        list.append(article);
      }
      section.append(heading, list);
      fragment.append(section);
    }
    const footerCopy = element('p', 'footer-copy');
    bind(footerCopy, () => ({ text: `${data.name} · ${ui('footerTagline', language).text}`, lang: language === 'zh' ? 'zh-CN' : 'en' }));
    footer.replaceChildren(footerCopy);
    main.replaceChildren(fragment);
    main.setAttribute('aria-busy', 'false');
    view = { texts, attributes: () => updates.forEach(update => update()) };
  }
  function updateLanguageIndicator() {
    const selected = languageGroup.querySelector('[aria-pressed="true"]');
    // Layout dimensions ignore the button's momentary pressed transform.
    languageGroup.style.setProperty('--indicator-x', `${selected.offsetLeft + 8}px`);
    languageGroup.style.setProperty('--indicator-width', `${Math.max(0, selected.offsetWidth - 16)}px`);
  }
  function renderChrome() {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    text(document.querySelector('.skip-link'), ui('skipToContent', language));
    const groupLabel = ui('languageLabel', language);
    languageGroup.setAttribute('aria-label', groupLabel.text);
    languageGroup.lang = groupLabel.lang;
    languageGroup.querySelectorAll('button').forEach(button => {
      const code = button.dataset.language;
      text(button, ui(code === 'zh' ? 'languageZh' : 'languageEn', code));
      button.setAttribute('aria-pressed', String(code === language));
    });
    updateLanguageIndicator();
    if (data) {
      if (brand.textContent !== data.name) brand.textContent = data.name;
      brand.removeAttribute('aria-label');
      const title = ui('pageTitle', language);
      document.title = `${data.name} · ${title.text}`;
      document.querySelector('title').lang = title.lang;
      const bio = resolve(data.bio, language);
      const description = bio.text ? bio : { text: `${data.name} · ${ui('socialsLabel', language).text}`, lang: title.lang };
      const meta = document.querySelector('meta[name="description"]');
      meta.content = description.text;
      meta.lang = description.lang;
      view.attributes();
    } else {
      document.title = '个人主页 / Personal site';
      document.querySelector('meta[name="description"]').content = '';
    }
  }
  function contentBindings() {
    const error = document.querySelector('.load-error');
    return view?.texts || (error ? [{ node: error, value: () => ui('loadError', language) }] : []);
  }
  function renderLanguageImmediately() {
    renderChrome();
    contentBindings().forEach(binding => text(binding.node, binding.value()));
  }

  // One interruptible transition owns temporary styles. Links and focus are never replaced.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const textStyles = new Map();
  const heightStyles = new Map();
  const moveStyles = new Map();
  let languageTransition = null;

  function freezeTransition() {
    const previous = languageTransition;
    if (!previous) return;
    languageTransition = null;
    for (const node of textStyles.keys()) {
      const style = getComputedStyle(node);
      node.style.opacity = style.opacity;
      node.style.transform = style.transform;
    }
    for (const node of heightStyles.keys()) node.style.height = `${node.getBoundingClientRect().height}px`;
    for (const node of moveStyles.keys()) node.style.transform = getComputedStyle(node).transform;
    previous.animations.forEach(record => record.animation.cancel());
  }
  function restoreNaturalLayout() {
    for (const [node, style] of textStyles) {
      node.style.opacity = style.opacity;
      node.style.transform = style.transform;
    }
    for (const [node, style] of heightStyles) {
      node.style.height = style.height;
      node.style.overflow = style.overflow;
    }
    for (const [node, transform] of moveStyles) node.style.transform = transform;
    textStyles.clear();
    heightStyles.clear();
    moveStyles.clear();
    document.body.classList.remove('is-language-transition');
  }
  function finishLanguageNow() {
    if (!languageTransition && !textStyles.size && !heightStyles.size && !moveStyles.size) return;
    freezeTransition();
    restoreNaturalLayout();
    renderLanguageImmediately();
  }
  function layoutGroups() {
    return [...document.querySelectorAll('.bio, .socials, .projects > h2, .project-copy, .footer-copy, .load-error')];
  }
  function pinLayout() {
    const groups = layoutGroups();
    const sizes = groups.map(node => node.getBoundingClientRect().height);
    groups.forEach((node, index) => {
      if (!heightStyles.has(node)) heightStyles.set(node, { height: node.style.height, overflow: node.style.overflow });
      node.style.height = `${sizes[index]}px`;
      // Keep focus rings on links visible; only non-interactive text wrappers may clip while growing.
      node.style.overflow = node.matches('.socials') ? 'visible' : 'clip';
    });
  }
  function track(state, node, keyframes, duration) {
    const animation = node.animate(keyframes, { duration, easing, fill: 'both' });
    // Save the original finished promise: reading it again after cancel() creates a new pending promise.
    const record = { animation, done: animation.finished.catch(() => {}) };
    state.animations.push(record);
    return record;
  }
  async function transitionLanguage() {
    freezeTransition();
    renderChrome();
    const changes = [];
    for (const binding of contentBindings()) {
      const value = binding.value();
      if (binding.node.textContent !== value.text) changes.push({ node: binding.node, value });
      else binding.node.lang = value.lang;
    }
    if (reducedMotion.matches || typeof Element.prototype.animate !== 'function') {
      restoreNaturalLayout();
      renderLanguageImmediately();
      return;
    }
    if (!changes.length && !textStyles.size) return;

    const state = { animations: [] };
    languageTransition = state;
    document.body.classList.add('is-language-transition');
    pinLayout();
    for (const { node } of changes) {
      if (!textStyles.has(node)) textStyles.set(node, { opacity: node.style.opacity, transform: node.style.transform });
    }
    try {
      const fadeOut = changes.map(({ node }) => track(state, node, [
        { opacity: getComputedStyle(node).opacity, transform: getComputedStyle(node).transform },
        { opacity: 0, transform: 'translateY(-2px)' }
      ], 100));
      await Promise.all(fadeOut.map(record => record.done));
      if (languageTransition !== state) return;

      const scroll = { left: window.scrollX, top: window.scrollY };
      const links = [...document.querySelectorAll('.social-link')];
      const localPosition = node => {
        const box = node.getBoundingClientRect();
        const parent = node.closest('.socials').getBoundingClientRect();
        return { x: box.left - parent.left, y: box.top - parent.top };
      };
      const positions = links.map(localPosition);
      changes.forEach(({ node, value }) => {
        text(node, value);
        node.style.opacity = '0';
        node.style.transform = 'translateY(2px)';
      });
      fadeOut.forEach(record => record.animation.cancel());
      for (const node of links) {
        if (!moveStyles.has(node)) moveStyles.set(node, node.style.transform);
        node.style.transform = moveStyles.get(node);
      }

      // Animate real heights, so dividers and following rows move in document flow; text is never scaled.
      const groups = [...heightStyles.keys()];
      const before = groups.map(node => node.getBoundingClientRect().height);
      groups.forEach(node => { node.style.height = heightStyles.get(node).height; });
      const after = groups.map(node => node.getBoundingClientRect().height);
      groups.forEach((node, index) => {
        node.style.height = `${before[index]}px`;
        if (Math.abs(before[index] - after[index]) > .1) track(state, node, [
          { height: `${before[index]}px` }, { height: `${after[index]}px` }
        ], 220);
      });
      links.forEach((node, index) => {
        const next = localPosition(node);
        const x = positions[index].x - next.x;
        const y = positions[index].y - next.y;
        if (Math.abs(x) > .1 || Math.abs(y) > .1) track(state, node, [
          { transform: `translate(${x}px, ${y}px)` }, { transform: moveStyles.get(node) || 'none' }
        ], 220);
      });
      for (const node of textStyles.keys()) track(state, node, [
        { opacity: getComputedStyle(node).opacity, transform: getComputedStyle(node).transform },
        { opacity: 1, transform: textStyles.get(node).transform || 'none' }
      ], 220);
      window.scrollTo(scroll);
      await Promise.all(state.animations.map(record => record.done));
    } finally {
      if (languageTransition === state) {
        restoreNaturalLayout();
        state.animations.forEach(record => record.animation.cancel());
        languageTransition = null;
      }
    }
  }
  languageGroup.addEventListener('click', event => {
    const code = event.target.closest('button')?.dataset.language;
    if (!['zh', 'en'].includes(code) || code === language) return;
    language = code;
    remember(language);
    document.body.classList.add('has-switched-language');
    transitionLanguage().catch(error => {
      console.warn('[language] Transition stopped:', error);
      finishLanguageNow();
    });
  });
  window.addEventListener('resize', finishLanguageNow);
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finishLanguageNow(); });
  document.fonts?.addEventListener('loadingdone', () => {
    if (!languageTransition) return;
    // A font swap may change wrapping. Retarget from the current sizes rather than jumping to auto.
    transitionLanguage().catch(error => {
      console.warn('[language] Font reflow stopped:', error);
      finishLanguageNow();
    });
  });
  renderLanguageImmediately();
  requestAnimationFrame(() => { languageGroup.dataset.ready = 'true'; });
  if (typeof ResizeObserver === 'function') new ResizeObserver(updateLanguageIndicator).observe(languageGroup);
  else window.addEventListener('resize', updateLanguageIndicator);
  async function load() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('data/site.yml', { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (!window.jsyaml?.load) throw new Error('YAML parser unavailable: assets/vendor/js-yaml.min.js');
      // JSON_SCHEMA accepts only standard data tags; no executable/custom YAML tags.
      const parsed = window.jsyaml.load(await response.text(), {
        schema: window.jsyaml.JSON_SCHEMA, filename: 'data/site.yml', maxDepth: 20, maxAliases: 0
      });
      data = validate(parsed);
      build();
      renderLanguageImmediately();
    } catch (error) {
      const position = error.mark ? ` (line ${error.mark.line + 1}, column ${error.mark.column + 1})` : '';
      console.error(`[site.yml] Content loading failed${position}:`, error);
      data = null;
      view = null;
      const message = element('p', 'load-error');
      message.setAttribute('role', 'alert');
      main.replaceChildren(message);
      main.setAttribute('aria-busy', 'false');
      footer.replaceChildren();
      renderLanguageImmediately();
    } finally { clearTimeout(timeout); }
  }
  load();
})();
