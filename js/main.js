import { initDial } from './dial.js';

const find = selector => document.querySelector(selector);
const main = find('main');
const clean = value => typeof value === 'string' ? value.trim() : '';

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
const iconPaths = {
  down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7', open: 'M5 19L19 5M6 5h13v13',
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

// Keep the existing mix when interrupted. Only the new destination fades in,
// so jumping several stops never requires replaying each backdrop.
function followBackdrop(layers, setInkVisible) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 1450;
  const settle = 120;
  let active = 0, frame = 0, start;
  const weights = layers.map((_, i) => Number(i === 0));
  let from = weights.slice();

  function paint(t) {
    const ease = t * t * (3 - 2 * t);
    layers.forEach((layer, i) => {
      if (!layer) return;
      const weight = from[i] + (Number(i === active) - from[i]) * ease;
      if (t !== 1 && weight === weights[i]) return;
      weights[i] = weight;
      layer.style.opacity = weight * (i ? .22 : .1);
      layer.style.transform = `scale(${(i ? 1.01 : 1) + .028 * (1 - weight)})`;
      layer.style.visibility = weight ? 'visible' : 'hidden';
    });
    setInkVisible(weights[0] > 0);
  }

  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    paint(t);
    frame = t < 1 ? requestAnimationFrame(tick) : 0;
  }

  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    paint(1);
  }

  motion.addEventListener('change', finish);
  finish();
  return index => {
    if (index === active) return;
    active = index;
    if (motion.matches) return finish();
    from = weights.slice();
    start = performance.now() + settle;
    if (!frame) frame = requestAnimationFrame(tick);
  };
}

function build(data) {
  const name = clean(data?.name);
  if (!name) throw new Error('Missing name');
  document.title = find('h1').textContent = name;
  find('meta[name=description]').content = find('.bio').textContent = clean(data.bio);
  const avatar = find('.avatar');
  const fallback = () => avatar.textContent = Array.from(name)[0];
  const src = imageURL(clean(data.avatar));
  if (src) {
    const photo = new Image();
    photo.alt = '';
    photo.onerror = fallback;
    photo.src = src;
    avatar.append(photo);
  } else fallback();

  for (const item of Array.isArray(data.links) ? data.links : []) {
    const href = linkURL(clean(item?.url));
    const label = clean(item?.label);
    if (!href || !label) continue;
    const link = document.createElement('a');
    link.href = href;
    const hint = document.createElement('span');
    hint.className = 'link-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = label.toLowerCase();
    link.setAttribute('aria-label', label);
    const kind = link.protocol === 'mailto:' ? 'email' : link.hostname === 'github.com' ? 'github'
      : ['x.com', 'twitter.com'].includes(link.hostname) ? 'x' : link.hostname.startsWith('blog.') ? 'blog' : 'link';
    link.append(icon(kind), hint);
    find('nav').append(link);
  }

  const profile = find('.profile');
  const projects = find('.projects');
  const down = find('.down');
  const home = find('.home');
  const ink = find('.ink');
  const rows = [];
  let dial, controller, visible, lastPosition, current;
  let keyboard = false;
  window.addEventListener('keydown', e => {
    if (!e.metaKey && !e.altKey && !e.ctrlKey) keyboard = true;
  });
  const pointer = () => { keyboard = false; };
  window.addEventListener('pointerdown', pointer);
  window.addEventListener('wheel', pointer, { passive: true });
  for (const item of Array.isArray(data.projects) ? data.projects : []) {
    if (!clean(item?.name)) continue;
    const index = rows.length + 1;
    const row = document.createElement('a');
    row.className = 'project';
    row.target = '_blank';
    row.rel = 'noopener noreferrer';
    row.tabIndex = -1;
    const title = document.createElement('span');
    title.textContent = clean(item.name);
    const href = linkURL(clean(item.url));
    const arrow = icon('open');
    if (href) title.append(arrow);
    const description = document.createElement('p');
    description.textContent = clean(item.description);
    row.append(title, description);
    row.addEventListener('click', e => {
      if (!row.hasAttribute('aria-current')) {
        e.preventDefault();
        dial.goTo(index);
      }
    });
    projects.append(row);
    const src = imageURL(clean(item.image));
    const image = src && new Image();
    if (image) {
      image.alt = '';
      image.onerror = () => image.remove();
      image.src = src;
      find('.backdrops').append(image);
    }
    rows.push({ row, description, arrow, href, image, index });
  }

  function syncInk() {
    if (visible) controller?.resume();
    else controller?.pause();
  }

  const follow = followBackdrop([ink, ...rows.map(row => row.image)], show => {
    if (visible === show) return;
    visible = show;
    syncInk();
  });

  function render(position) {
    lastPosition = position;
    const progress = Math.max(0, Math.min(1, position));
    const active = Math.max(0, Math.min(rows.length, Math.round(position)));
    const spacing = Math.max(100, Math.min(178, window.innerHeight * 0.205));
    // The profile includes the avatar and navigation, so it needs more
    // clearance than two project titles, particularly in landscape.
    const introSpacing = window.innerHeight <= 480 ? 144 : 198;
    const offset = (introSpacing - spacing) * (1 - progress) ** 2;
    const firstTitleY = (1 - position) * spacing + offset;
    profile.style.opacity = (1 - progress) ** 2;
    profile.style.transform = `translate(-50%, calc(-50% + ${firstTitleY - introSpacing}px)) scale(${1 - progress * .14})`;
    profile.inert = active !== 0;
    down.hidden = active !== 0 || !rows.length;
    home.hidden = active === 0;
    projects.inert = active === 0;
    follow(active);
    for (const { row, description, arrow, href, index } of rows) {
      const delta = index - position;
      const d = Math.abs(delta);
      const selected = active === index;
      row.hidden = d >= 3 || progress === 0;
      const opacity = Math.max(0, 1 - d / 3) ** 2;
      row.style.opacity = progress * opacity;
      row.style.transform = `translate(calc(-50% + ${d * d * Math.min(30, innerWidth * .045)}px), calc(-50% + ${delta * spacing + offset}px)) scale(${1 / (1 + .64 * d)})`;
      description.style.opacity = arrow.style.opacity = Math.max(0, 1 - d * 2);
      description.hidden = d >= .5;
      if (selected !== row.hasAttribute('aria-current')) {
        if (selected) {
          row.setAttribute('aria-current', 'true');
          row.tabIndex = 0;
          if (href) row.href = href;
        } else {
          row.removeAttribute('aria-current');
          row.tabIndex = -1;
          row.removeAttribute('href');
        }
      }
    }
    if (active !== current && current !== undefined) {
      const next = active ? rows[active - 1].row : down;
      if (keyboard || document.activeElement?.matches('.project, .home, .down')) {
        next.focus({ preventScroll: true });
      }
    }
    current = active;
  }

  down.append(icon('down'));
  home.append(icon('up'));
  down.onclick = () => dial.goTo(1);
  home.onclick = () => dial.goTo(0);
  dial = initDial({ count: rows.length, render });
  window.addEventListener('resize', () => render(lastPosition));
  main.setAttribute('aria-busy', 'false');
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    try {
      const { initInk } = await import('./ink-background.js');
      controller = initInk(ink);
      syncInk();
    } catch (error) { console.warn('Ink background unavailable', error); }
  }));
}

async function load() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('data/site.yml', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    build(window.jsyaml.load(await response.text(), {
      schema: window.jsyaml.JSON_SCHEMA, filename: 'data/site.yml', maxDepth: 20, maxAliases: 0
    }));
  } catch (error) {
    console.error('[site.yml] Content loading failed', error);
    const message = document.createElement('p');
    message.className = 'load-error';
    message.setAttribute('role', 'alert');
    message.textContent = 'Could not load this page. Please try again later.';
    main.replaceChildren(message);
    main.setAttribute('aria-busy', 'false');
  } finally { clearTimeout(timeout); }
}
load();
