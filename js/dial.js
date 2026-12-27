// Position is measured in detents. Zero is the introduction.
export function initDial({ count, render }) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const bound = n => Math.max(0, Math.min(count, n));
  const stop = n => bound(Math.round(n));
  const ignored = e => e.defaultPrevented || e.target.closest?.(
    'input, textarea, select, [contenteditable], [data-dial-ignore]'
  );
  // Keep physical input separate from the much shorter movement on screen.
  const wheelTravel = 540;
  const breakaway = .52;
  const shoulder = .18;
  const releaseDelay = 520;
  const returnRate = 6.8;
  const snapRate = 7.8;
  const captureRate = 8.2;
  const directRate = 13;
  let detent = 0, travel = 0, approach = 0;
  let pullRate = 20, capturing = false;

  function beginPull(index) {
    detent = stop(index);
    travel = approach = 0;
  }

  function pullBy(step) {
    // A small dead band around the crest prevents trackpad jitter from
    // repeatedly switching the active project after the mechanism clicks.
    travel += step;
    const distance = Math.abs(travel);
    const jumps = distance < breakaway ? 0 : 1 + Math.floor(distance - breakaway);
    const before = detent;
    if (jumps) {
      const next = bound(detent + Math.sign(travel) * jumps);
      approach = Math.sign(next - detent);
      travel -= next - detent;
      detent = next;
    }
    // Don't accumulate hidden travel against either end stop.
    travel = Math.max(-detent - .3, Math.min(count - detent + .3, travel));
    // Seat close to the new notch until the input catches up with it.
    if (travel * approach >= 0) approach = 0;
    const d = Math.abs(travel);
    const displacement = Math.min(d, shoulder) * .85 + Math.max(0, d - shoulder) * .18;
    // Keep the slower capture through the remaining samples of a swipe.
    capturing = detent !== before || approach !== 0;
    pullRate = jumps ? 19 : d > shoulder ? 14 : 24;
    aim(detent + Math.sign(travel) * displacement * (approach ? .2 : 1));
  }
  let position = 0, target = 0, speed = 0;
  let settlingRate = directRate;
  let frame = 0, previous = 0, timer = 0;
  let touch = null, suppressUntil = 0;
  let lastWheel = -Infinity, peak = 0, direction = 0, fading = false;

  function animate(now) {
    frame = 0;
    const dt = Math.max(0, Math.min(0.064, (now - previous) / 1000));
    previous = now;
    // Exact critically damped spring step, also stable on low-refresh displays.
    const inputRate = capturing ? captureRate : (touch?.dragging ? 38 : pullRate);
    const rate = touch?.dragging || timer ? inputRate : settlingRate;
    const gap = position - target;
    const decay = Math.exp(-rate * dt);
    const impulse = speed + rate * gap;
    position = target + (gap + impulse * dt) * decay;
    speed = (speed - rate * impulse * dt) * decay;
    if (Math.abs(position - target) < 0.0005 && Math.abs(speed) < 0.01) {
      position = target;
      speed = 0;
    } else {
      frame = requestAnimationFrame(animate);
    }
    render(position);
  }

  function aim(n) {
    if (listeners.signal.aborted) return;
    const edge = bound(n);
    target = edge + 0.16 * Math.tanh((n - edge) * 2);
    if (motion.matches) {
      cancelAnimationFrame(frame);
      frame = speed = 0;
      const next = stop(target);
      if (position !== next) render(position = next);
    } else if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function settle(index, rate) {
    if (!Number.isFinite(index)) return;
    clearTimeout(timer);
    timer = 0;
    touch = null;
    fading = true;
    settlingRate = rate;
    const destination = stop(index);
    if ((destination - position) * speed <= 0) speed = 0;
    // Keep the release inside the chosen detent even after a fast fling.
    const limit = rate * Math.abs(destination - position);
    speed = Math.max(-limit, Math.min(limit, speed));
    aim(destination);
  }

  function goTo(index) {
    settle(index, directRate);
  }

  function wheel(e) {
    if (touch || ignored(e) || e.ctrlKey || e.metaKey || !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    const elapsed = now - lastWheel;
    lastWheel = now;
    const sign = Math.sign(e.deltaY);
    const pixels = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 35 : e.deltaMode === 2 ? 160 : 1);
    const reverse = sign !== direction;
    // A trackpad may keep sending diminishing deltas after the fingers lift.
    // Stop integrating the tail, but allow a fresh push or reversal immediately.
    if (reverse || elapsed > 145 || pixels >= Math.max(8, peak * 0.55)) {
      fading = false;
      peak = pixels;
    } else if (fading || pixels < peak * 0.28) {
      fading = true;
      peak *= 0.96;
      return;
    }
    direction = sign;
    // Opposing input first unwinds the current pull. Once released, interrupt
    // a long glide from the nearest visible detent instead of its far end.
    if (reverse) {
      if (!timer) target = stop(position);
      speed = 0;
    }
    if (!timer) beginPull(target);
    clearTimeout(timer);
    timer = setTimeout(() => settle(detent, returnRate), releaseDelay);
    pullBy(sign * pixels / wheelTravel);
  }

  function start(e) {
    if (e.touches.length !== 1) {
      if (touch) goTo(target);
      return;
    }
    if (ignored(e)) return;
    suppressUntil = 0;
    const { clientX: x, clientY: y } = e.touches[0];
    touch = { x, y, time: performance.now(), velocity: 0, dragging: false };
  }

  function move(e) {
    if (!touch || e.touches.length !== 1) return;
    const { clientX: x, clientY: y } = e.touches[0];
    const dy = touch.y - y;
    if (!touch.dragging) {
      if (Math.max(Math.abs(x - touch.x), Math.abs(dy)) < 7) return;
      if (Math.abs(x - touch.x) > Math.abs(dy)) {
        touch = null;
        return;
      }
      clearTimeout(timer);
      timer = speed = 0;
      beginPull(position);
      touch.origin = detent;
      touch.dragging = true;
    }
    if (e.cancelable) e.preventDefault();
    const now = performance.now();
    const step = dy / Math.min(540, Math.max(260, window.innerHeight * 0.57));
    const velocity = step / Math.max(16, now - touch.time);
    touch.velocity = velocity * touch.velocity <= 0 ? velocity : 0.5 * (touch.velocity + velocity);
    touch.y = y;
    touch.time = now;
    pullBy(step);
  }

  function end(e) {
    if (!touch?.dragging) {
      touch = null;
      return;
    }
    const now = performance.now();
    suppressUntil = now + 400;
    // Velocity can extend a committed swipe, never turn a short flick into one.
    const crossed = detent !== touch.origin;
    const coast = !crossed || e.type === 'touchcancel' || motion.matches ? 0 :
      touch.velocity * Math.max(0, 75 - (now - touch.time));
    if (coast) pullBy(Math.max(-.65, Math.min(.65, coast)));
    settle(detent, crossed ? snapRate : returnRate);
  }

  function key(e) {
    if (ignored(e) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const current = stop(target);
    const next = {
      ArrowUp: current - 1, ArrowLeft: current - 1, PageUp: current - 1,
      ArrowDown: current + 1, ArrowRight: current + 1, PageDown: current + 1,
      Home: 0, End: count
    }[e.key];
    if (!Number.isFinite(next)) return;
    e.preventDefault();
    goTo(next);
  }

  const { signal } = listeners;
  window.addEventListener('keydown', key, { signal });
  window.addEventListener('wheel', wheel, { signal, passive: false });
  window.addEventListener('touchstart', start, { signal, passive: true });
  window.addEventListener('touchmove', move, { signal, passive: false });
  window.addEventListener('touchend', end, { signal });
  window.addEventListener('touchcancel', end, { signal });
  window.addEventListener('click', e => {
    if (e.detail && performance.now() < suppressUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, { signal, capture: true });
  motion.addEventListener('change', () => goTo(target), { signal });
  render(0);
  return {
    goTo,
    destroy() {
      listeners.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    }
  };
}
