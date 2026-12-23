// All sound is generated here. No audio files.
let ctx, master, musicBus, verb, timer, on = true;
const hz = m => 440 * 2 ** ((m - 69) / 12);

const C = 72;
const SONGS = [
  { bpm: 92, bar: 3, tune: [[7,1.5],[9,.5],[7,1],[4,3],[7,1.5],[9,.5],[7,1],[4,3],[14,2],[14,1],[11,3],[12,2],[12,1],[7,3],
      [9,2],[9,1],[12,1.5],[11,.5],[9,1],[7,1.5],[9,.5],[7,1],[4,3],[9,2],[9,1],[12,1.5],[11,.5],[9,1],[7,1.5],[9,.5],[7,1],[4,3],
      [14,2],[14,1],[17,1.5],[14,.5],[11,1],[12,3],[16,3],[12,1],[7,1],[4,1],[7,1.5],[5,.5],[2,1],[0,3],[0,3]],
    bass: 'CCCCGGCCFFCCFFCCGGCCCGCC' },
  { bpm: 150, bar: 4, tune: [[4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],
      [4,1],[2,1],[2,1],[4,1],[2,2],[7,2],[4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],
      [5,1],[4,1],[4,1],[4,.5],[4,.5],[7,1],[7,1],[5,1],[2,1],[0,4]], bass: 'CCCCFCGGCCCCFCGC' },
  { bpm: 126, bar: 4, tune: [[7,1.5],[5,.5],[4,1],[2,1],[0,1],[2,1],[4,1],[0,1],[2,.5],[4,.5],[5,.5],[2,.5],[4,1.5],[2,.5],[0,1],[-1,1],[0,2],
      [7,1.5],[5,.5],[4,1],[2,1],[0,1],[2,1],[4,1],[0,1],[2,.5],[4,.5],[5,.5],[2,.5],[4,1.5],[2,.5],[0,1],[-1,1],[0,2]], bass: 'CCGCCCGC' },
];
const ROOT = { C: [48, 55, 64], F: [53, 57, 60], G: [43, 55, 59] };

export function start() {
  if (ctx) { if (ctx.state !== 'running' && on) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = on ? .8 : 0; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
  verb = ctx.createConvolver();
  const n = ctx.sampleRate * 2.2, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  verb.buffer = b;
  const wet = ctx.createGain(); wet.gain.value = .22; verb.connect(wet).connect(master); musicBus.connect(verb);
  let song = 0, queueT = ctx.currentTime + .4, events = [], base = 0;
  const load = () => {
    const s = SONGS[song++ % SONGS.length], q = 60 / s.bpm; events = []; let t = 0;
    for (const [p, d] of s.tune) { events.push([t * q, C + p, .2]); t += d; }
    [...s.bass].forEach((r, i) => ROOT[r].forEach((m, k) => events.push([(i * s.bar + k) * q, m + 12, .07])));
    events.sort((a, b) => a[0] - b[0]); base = queueT; queueT += t * q + 1.6;
  };
  timer = setInterval(() => {
    if (ctx.state !== 'running') return;
    if (!events.length) load();
    while (events.length && base + events[0][0] < ctx.currentTime + .4) { const [t, m, v] = events.shift(); if (base + t > ctx.currentTime - .1) box(m, base + t, v, musicBus); }
  }, 100);
}
function tone(f, t, d, v, type = 'sine', out = master) {
  t = Math.max(t, ctx.currentTime);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); return o;
}
function box(m, t, v, out) { const f = hz(m); tone(f, t, 1.5, v, 'sine', out); tone(f * 3.01, t, .5, v * .22, 'sine', out); tone(f * 5.4, t, .15, v * .1, 'sine', out); }
function noise(d, f0, f1, v, q = 1) {
  const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = b; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(f).connect(g).connect(master); s.start();
}
const SFX = {
  tree() { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => box(C + n, ctx.currentTime + i * .07, .16, musicBus)); },
  tick() { box(C + 12 + [0, 2, 4, 7, 9][Math.random() * 5 | 0], ctx.currentTime, .16, musicBus); },
  bell() { for (let k = 0; k < 3; k++) [1, 2, 2.4, 3, 4.2, 5.4].forEach((r, i) => tone(294 * r, ctx.currentTime + k * .75, 2.6 / (1 + i * .5), .13 / (1 + i), 'sine')); },
  cat() {
    const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(760, t + .16); o.frequency.linearRampToValueAtTime(430, t + .55);
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2100, t + .2); f.frequency.linearRampToValueAtTime(800, t + .55);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .08); g.gain.linearRampToValueAtTime(0, t + .58); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + .6);
  },
  dog() { for (const k of [0, .24]) { const t = ctx.currentTime + k, o = tone(420, t, .16, .2, 'sawtooth'); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(230, t + .12); } },
  vespa() { const t = ctx.currentTime; tone(620, t, .13, .08, 'square'); tone(620, t + .18, .2, .08, 'square'); for (let i = 0; i < 26; i++) tone(70 + i * 1.6, t + .4 + i * .06, .05, .1, 'triangle'); },
  snowman() { const o = tone(300, ctx.currentTime, .4, .2); o.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + .22); },
  shake() { noise(1.1, 500, 2600, .16); for (let i = 0; i < 9; i++) tone(2600 + Math.random() * 2200, ctx.currentTime + i * .075, .22, .035); },
  snip() { noise(.09, 5000, 2500, .3, 2); },
  paper() { noise(.28, 1800, 4200, .12); },
  boom() { noise(.5, 700, 120, .3); },
};
export function sfx(name) { if (ctx && on) SFX[name]?.(); }
export function soften(q) { if (ctx) musicBus.gain.setTargetAtTime(q ? .16 : .5, ctx.currentTime, 1.2); }
export function toggle() { on = !on; start(); if (ctx) { master.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .05); } return on; }
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
