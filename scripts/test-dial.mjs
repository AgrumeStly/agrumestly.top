import assert from 'node:assert/strict';
import { initDial } from '../js/dial.js';

// Virtual clock: exercise the browser-facing API without sleeping or installing packages.
let now = 0, id = 0;
const callbacks = new Map();
const motion = new EventTarget();
motion.matches = false;
globalThis.window = Object.assign(new EventTarget(), { innerHeight: 800, matchMedia: () => motion });
globalThis.performance = { now: () => now };
globalThis.setTimeout = (fn, ms) => {
  callbacks.set(++id, { fn, time: now + ms });
  return id;
};
globalThis.requestAnimationFrame = fn => setTimeout(fn, 16);
globalThis.cancelAnimationFrame = globalThis.clearTimeout = key => callbacks.delete(key);
function advance(ms) {
  const end = now + ms;
  while (callbacks.size) {
    const [key, { time, fn }] = [...callbacks].sort((a, b) => a[1].time - b[1].time)[0];
    if (time > end) break;
    callbacks.delete(key);
    now = time;
    fn(now);
  }
  now = end;
}
const send = (type, fields) => window.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), fields));
const wheel = (deltaY, deltaMode = 0) => send('wheel', { deltaY, deltaMode });
const key = key => send('keydown', { key });
const finger = (type, y) => send(type, { touches: [{ clientX: 50, clientY: y }] });
const log = [];
const dial = initDial({ count: 6, render: value => log.push(value) });
const position = () => log.at(-1);
function settled(expected) {
  advance(2100);
  assert.equal(position(), expected);
  assert.equal(callbacks.size, 0);
}
assert.equal(position(), 0);
assert.ok(send('wheel', { deltaY: 100, deltaMode: 0, ctrlKey: true }));
assert.ok(send('keydown', { key: 'ArrowLeft', altKey: true }));
settled(0);
wheel(-100);
advance(70);
assert.ok(position() < 0 && position() > -.17);
settled(0);
wheel(100);
advance(160);
console.log('Single notch travel at 160 ms:', position());
assert.ok(position() > .1 && position() < .22);
advance(320);
const held = position();
assert.ok(held > .14 && held < .17);
advance(260);
const returning = position();
assert.ok(returning > .07 && returning < .11);
console.log('Travel at 480 / 740 ms:', held, returning);
settled(0);
// Equal pushes: movement, resistance, then release beyond the crest.
for (const sign of [1, -1]) {
  const origin = position();
  wheel(sign * 100);
  advance(460);
  const first = Math.abs(position() - origin);
  wheel(sign * 100);
  advance(460);
  const second = Math.abs(position() - origin);
  wheel(sign * 100);
  advance(340);
  const third = Math.abs(position() - origin);
  console.log('Three evenly spaced pushes:', first, second, third);
  assert.ok(Math.abs(first - .15182) < .001 && Math.abs(second - .18727) < .001);
  assert.ok(third > .74 && third < .81);
  advance(260);
  assert.ok(Math.abs(position() - origin) > .90);
  advance(200);
  assert.ok(Math.abs(position() - origin) > .94);
  settled(origin + sign);
}
wheel(100);
advance(650);
wheel(100);
settled(0);
wheel(3, 1);
settled(0);
wheel(1, 2);
settled(0);
wheel(100);
advance(100);
wheel(100);
settled(0);
wheel(280);
settled(0);
wheel(282);
advance(90);
wheel(-5);
settled(1);
wheel(100);
advance(60);
wheel(-100);
settled(1);
for (const sample of [8, 16, 30, 31, 27, 19, 13, 7, 5, 4, 3, 2, ...Array(80).fill(1)]) {
  wheel(sample);
  advance(12);
}
settled(1);
for (let i = 0; i < 14; i++) {
  wheel(22);
  advance(12);
}
settled(2);
key('Home');
settled(0);
for (let i = 0; i < 4; i++) {
  wheel(100);
  advance(48);
}
settled(1);
for (let i = 0; i < 9; i++) {
  wheel(100);
  advance(16);
}
settled(3);
wheel(-100);
advance(300);
const turning = position();
wheel(100);
advance(64);
assert.ok(position() > turning);
settled(3);
key('End');
settled(6);
wheel(100);
advance(70);
assert.ok(position() > 6 && position() < 6.17);
settled(6);
key('PageUp');
key('ArrowLeft');
settled(4);
dial.goTo(-3);
settled(0);
finger('touchstart', 500);
advance(50);
finger('touchmove', 360);
send('touchend');
assert.equal(send('click', { detail: 1 }), false);
assert.equal(send('click', { detail: 0 }), true);
settled(0);
finger('touchstart', 600);
advance(250);
finger('touchmove', 320);
advance(110);
send('touchend');
settled(1);
finger('touchstart', 200);
send('touchend');
assert.equal(send('click', { detail: 1 }), true);
motion.matches = true;
motion.dispatchEvent(new Event('change'));
key('PageDown');
assert.equal(position(), 2);
wheel(-100);
assert.equal(position(), 2);
wheel(-100);
assert.equal(position(), 2);
wheel(-100);
settled(1);
key('PageDown');
assert.equal(position(), 2);
settled(2);
motion.matches = false;
dial.goTo(6);
dial.destroy();
key('Home');
wheel(-100);
settled(2);
console.log('Dial simulation passed');
