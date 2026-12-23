import { createScene } from './scene.js';
import * as audio from './audio.js';
import { TO, FROM, CARD, TOMBOLA, HOUSES, ALL_LIT, ENDING, TOUR } from './message.js';

const $ = id => document.getElementById(id);
const canvas = $('globe'), say = $('say');

/* ---------- talking ---------- */
let hintT;
function tell(text, next = 0) {
  if (say.textContent !== text) { say.textContent = text; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); }
  clearTimeout(hintT); if (next) hintT = setTimeout(() => tell(`All of it is yours now, ${TO}.`), next);
}
const body = document.body, ring = $('ring'), dots = $('count');
const inDialog = () => document.querySelector('dialog[open]');

/* ---------- what each thing does ---------- */
function perform(key, i) {
  if (key === 'shake') { scene.shake(); audio.sfx('shake'); navigator.vibrate?.(60); return; }
  const r = scene.play(key, i);
  if (key === 'tree') { body.classList.toggle('dark', r); document.querySelector('meta[name=theme-color]').content = r ? '#0f1f36' : '#f3d3bd'; audio.sfx(r ? 'tree' : 'tick'); }
  else audio.sfx(key === 'house' ? 'tick' : key);
}

/* ---------- the tour ----------
   ask:  camera on one thing, hand on it, waiting for her to press
   tell: it happened, a line to read, then the next one by itself
   If she stops: a nudge, then the town does that step for her and carries on. */
const STEPS = ['tree', 'cat', 'house', 'bell', 'vespa', 'snowman', 'shake'].flatMap(key => key === 'house'
  ? [...HOUSES.map((line, i) => ({ key, i, ask: TOUR.house[i], line })), { note: ALL_LIT }]
  : { key, ask: TOUR[key][0], line: TOUR[key][1] });
const REAL = STEPS.filter(s => s.key);
let at = -1, phase = 'wait', since = Date.now(), until = 0, nudged = false, alone = false;
const store = { get() { try { return +localStorage.getItem('italia-step') || 0; } catch { return 0; } }, set(v) { try { v ? localStorage.setItem('italia-step', v) : localStorage.removeItem('italia-step'); } catch {} } };
dots.innerHTML = REAL.map(() => '<i></i>').join('');
function progress() { const n = REAL.filter(s => STEPS.indexOf(s) < at + (phase === 'tell' ? 1 : 0)).length; [...dots.children].forEach((d, k) => d.classList.toggle('on', k < n)); dots.setAttribute('aria-label', `${n} of ${REAL.length} done`); }

function hello() {
  const saved = Math.min(store.get(), STEPS.length - 1); phase = 'hello'; since = Date.now();
  if (saved > 0) { // she left in the middle: put the town back as she left it
    STEPS.slice(0, saved).forEach(s => { if (s.key === 'tree' || s.key === 'house') perform(s.key, s.i); });
    at = saved - 1; tell(TOUR.back); progress();
  } else tell(TOUR.hello);
}
function go(n) {
  at = n; since = Date.now(); nudged = false; store.set(n); ring.classList.remove('big');
  const s = STEPS[n]; if (!s) return finale();
  if (s.note) { scene.focus(null); phase = 'tell'; tell(s.note); audio.sfx('tree'); until = Date.now() + 3800; }
  else { phase = 'ask'; scene.focus(s.key === 'shake' ? null : { key: s.key, i: s.i }); tell(s.ask); }
  body.classList.toggle('near', !s.note && s.key !== 'shake'); progress();
}
function doStep(auto) {
  const s = STEPS[at]; alone = auto; phase = 'tell'; since = Date.now(); perform(s.key, s.i); tell(s.line); until = Date.now() + 1900 + s.line.length * 42; progress();
}
function finale() {
  phase = 'over'; store.set(0); scene.focus(null); body.classList.remove('near'); scene.party(); audio.sfx('tree'); tell('You did it. The whole town is awake.'); setTimeout(ending, 6500);
}
function miss() { ring.classList.remove('no'); void ring.offsetWidth; ring.classList.add('no', 'big'); tell(TOUR.miss); since = Date.now(); nudged = true; audio.sfx('tick'); }

function guide() {
  requestAnimationFrame(guide); const now = Date.now();
  if (inDialog() || document.hidden) { const d = now - (guide.t || now); since += d; until += d; guide.t = now; ring.classList.remove('on'); return; }
  guide.t = now; const s = STEPS[at], idle = now - since, swipe = phase === 'ask' && s.key === 'shake';
  const p = phase === 'ask' && !swipe ? scene.point() : phase === 'hello' || swipe ? [scene.place.cx, scene.place.cy] : null;
  ring.classList.toggle('on', !!p && (phase !== 'ask' || swipe || idle > 650)); ring.classList.toggle('swipe', swipe); ring.classList.toggle('dim', phase === 'ask' && !swipe);
  if (p) ring.style.transform = `translate(${p[0]}px,${p[1]}px)`;
  if (phase === 'hello' && idle > 9000) { alone = true; go(at + 1); }
  if (phase === 'ask') {
    if (!nudged && !alone && idle > 5000) { nudged = true; ring.classList.add('big'); tell(swipe ? TOUR.shake[0] : TOUR.nudge); }
    if (idle > (alone ? 3600 : 10000)) doStep(true);
    else if (!alone && idle > 8800) tell(TOUR.auto);
  }
  if (phase === 'tell' && now > until) go(at + 1);
}

/* ---------- when she presses ---------- */
const REPLY = {
  tree: ['Christmas night again.', 'Back to sunset.'],
  shake: ['It’s snowing on the whole town.', 'Everyone inside is holding on to something.', 'More snow. Good choice.'],
  cat: ['Panettone did that on purpose.', 'Panettone would like some of your dinner.'],
  bell: ['It’s always 11:59 here. Plenty of time.', 'Last minutetalia strikes again.'],
  vespa: ['He’s not late. He’s dramatic.', 'Still delivering the same present.'],
  dog: ['He hates the cone. He’s being very brave for you.', 'Best patient of the year.'],
  snowman: ['He practises this at night.', 'Still nothing under there.'],
}, said = {};
function onTap({ key, i, x, y }) {
  audio.start();
  if (phase === 'hello') { alone = false; go(at + 1); return; }
  if (phase === 'ask') {
    const s = STEPS[at]; alone = false;
    if (s.key === 'shake') { doStep(false); return; }
    if (key === 'drag') return; if (key === 'shake') { perform('shake'); return; }
    const p = scene.point(), close = p && x != null && Math.hypot(x - p[0], y - p[1]) < 95;
    if (close || (key === s.key && (i ?? null) === (s.i ?? null))) doStep(false); else miss(); return;
  }
  if (phase === 'tell') { alone = false; if (key !== 'drag' && key !== 'shake' && Date.now() - since > 1000) go(at + 1); return; }
  if (phase !== 'free' || key === 'drag') return;
  if (key === 'next') return;
  perform(key, i);
  if (key === 'house') tell(HOUSES[i], 5200);
  else if (key === 'tree') tell(REPLY.tree[body.classList.contains('dark') ? 0 : 1], 4200);
  else { const l = REPLY[key], n = said[key] = (said[key] ?? -1) + 1; tell(l[n % l.length], 4200); }
}

// fireworks are over: everything goes quiet, two lines, then her postcard
function ending() {
  const last = $('last'); let over = false;
  last.replaceChildren(...ENDING.map(t => { const s = document.createElement('span'); s.textContent = t; return s; }));
  body.classList.add('quiet'); audio.soften(true);
  const back = () => { if (over) return; over = true; body.classList.remove('quiet'); audio.soften(false); tell('This one is for you.'); setTimeout(openCard, 1500); };
  setTimeout(back, 11000); setTimeout(() => last.onclick = back, 5000);
}
function free() { if (phase === 'free') return; phase = 'free'; body.classList.remove('tour'); tell(`All of it is yours now, ${TO}.`); }

const scene = createScene(canvas, TO, onTap);
scene.onBoom = () => audio.sfx('boom');
function layout() {
  const W = innerWidth, H = innerHeight, wide = W >= 900; let cx, cy, rp;
  if (wide) { rp = Math.min(H * .385, W * .225); cx = W * .745; cy = H * .46; }
  else {
    const h = document.querySelector('h1'), top = h.offsetTop + h.offsetHeight - 6, bottom = H - 152;
    rp = Math.min(W * .445, (bottom - top) / 2.3); cx = W / 2; cy = (top + bottom) / 2 - rp * .12;
  }
  scene.place = { cx, cy, rp }; scene.resize(cx, cy, rp);
}
layout(); document.fonts.ready.then(layout); addEventListener('resize', layout);
setTimeout(hello, 2600); requestAnimationFrame(guide);
addEventListener('pointerup', audio.start); addEventListener('keydown', e => { audio.start(); if ((e.key === 'Enter' || e.key === ' ') && !inDialog() && document.activeElement === document.body) { if (phase === 'ask') doStep(false); else if (phase === 'hello' || phase === 'tell') go(at + 1); } });
$('sound').onclick = e => { const on = audio.toggle(); e.currentTarget.setAttribute('aria-pressed', on); };

/* ---------- shaking the actual phone ---------- */
let motion = false, lastShake = 0;
function listen() {
  if (motion) return; motion = true; let p = null;
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    if (p) { const d = Math.abs(a.x - p[0]) + Math.abs(a.y - p[1]) + Math.abs(a.z - p[2]); if (d > 26 && Date.now() - lastShake > 700 && !document.querySelector('dialog[open]')) { lastShake = Date.now(); onTap({ key: 'shake' }); } }
    p = [a.x, a.y, a.z];
  });
}
const DM = window.DeviceMotionEvent;
if (DM && !DM.requestPermission) listen();
$('b-shake').onclick = () => { onTap({ key: 'shake' }); if (DM?.requestPermission && !motion) DM.requestPermission().then(s => s === 'granted' && listen()).catch(() => {}); };

/* ---------- dialogs ---------- */
const open = id => { audio.start(); audio.sfx('paper'); $(id).showModal(); document.activeElement?.blur(); };
document.querySelectorAll('dialog').forEach(d => {
  d.querySelector('.close').onclick = () => d.close();
  d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (d.id === 'd-letter' || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) d.close(); } });
});

/* tombola */
let bag = [];
const refill = first => { const rest = (first ? TOMBOLA.slice(2) : [...TOMBOLA]).sort(() => Math.random() - .5); bag = first ? [...TOMBOLA.slice(0, 2), ...rest] : rest; };
refill(true);
// after the postcard she is led through the two extras: card -> tombola -> snowflake -> free to play
let chain = false;
const swap = (from, to) => { chain = true; $(from).close(); to(); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => { if (!chain) free(); chain = false; }));
function openTombola() { open('d-tombola'); $('draw').classList.toggle('handy', phase !== 'free'); $('tonext').hidden = true; }
$('b-tombola').onclick = openTombola;
$('tonext').onclick = () => swap('d-tombola', openFlake);
$('draw').onclick = () => {
  if (!bag.length) refill(false);
  const [n, nap, eng, line] = bag.shift(), t = $('tile'); audio.sfx('shake');
  $('num').textContent = n; $('nap').textContent = nap; $('eng').textContent = eng; $('line').textContent = line; t.classList.remove('go'); void t.offsetWidth; t.classList.add('go'); $('draw').textContent = 'Draw another'; if (phase !== 'free') { $('draw').classList.remove('handy'); setTimeout(() => { $('tonext').hidden = false; $('draw').classList.add('soft'); }, 1500); }
};

/* snowflake */
const cut = $('cut'), pen = $('pen'), cx = cut.getContext('2d', { willReadFrequently: true }), px = pen.getContext('2d'); let path = null, undo = [];
function twelve(c, fn) { for (let k = 0; k < 6; k++) for (const m of [1, -1]) { c.save(); c.translate(320, 320); c.rotate(k * Math.PI / 3); c.scale(1, m); fn(c); c.restore(); } }
const trace = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
function snip(p) { cx.globalCompositeOperation = 'destination-out'; cx.lineWidth = 7; cx.lineJoin = cx.lineCap = 'round'; twelve(cx, c => { trace(c, p); c.closePath(); c.fill(); c.stroke(); }); cx.globalCompositeOperation = 'source-over'; }
function paper() {
  cx.clearRect(0, 0, 640, 640); cx.fillStyle = '#fff'; cx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 236 : 296; cx.lineTo(320 + Math.cos(a) * r, 320 + Math.sin(a) * r); } cx.fill();
  snip([[62, 8], [104, 34], [120, 6]]); snip([[170, 60], [215, 78], [196, 104]]); undo = [];
}
paper();
const pt = e => { const r = pen.getBoundingClientRect(), k = 640 / r.width; return [(e.clientX - r.left) * k - 320, (e.clientY - r.top) * k - 320]; };
pen.onpointerdown = e => { pen.setPointerCapture(e.pointerId); path = [pt(e)]; };
pen.onpointermove = e => { if (!path) return; path.push(pt(e)); px.clearRect(0, 0, 640, 640); px.strokeStyle = '#c8323a'; px.lineWidth = 4; px.lineJoin = 'round'; twelve(px, c => { trace(c, path); c.stroke(); }); };
pen.onpointerup = pen.onpointercancel = () => { if (!path) return; undo.push(cx.getImageData(0, 0, 640, 640)); if (undo.length > 12) undo.shift(); if (path.length < 3) { const [x, y] = path[0]; path = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * .5236) * 11, y + Math.sin(i * .5236) * 11]); } snip(path); path = null; px.clearRect(0, 0, 640, 640); audio.sfx('snip'); };
$('undo').onclick = () => { const u = undo.pop(); if (u) cx.putImageData(u, 0, 0); };
$('fresh').onclick = () => { paper(); audio.sfx('paper'); };
function openFlake() { open('d-flake'); if (!shown) { shown = true; setTimeout(demo, 1100); } }
$('b-flake').onclick = openFlake;
// the first time, the scissors make one cut by themselves so she sees how it works
let shown = false;
function demo() {
  if (path || undo.length || !$('d-flake').open) return;
  const pts = Array.from({ length: 30 }, (_, i) => { const a = i / 29 * 6.283; return [138 + Math.cos(a) * 24, 34 + Math.sin(a) * 15]; }); let i = 2;
  const t = setInterval(() => { px.clearRect(0, 0, 640, 640); if (path) { clearInterval(t); return; } px.strokeStyle = '#c8323a'; px.lineWidth = 4; twelve(px, c => { trace(c, pts.slice(0, i)); c.stroke(); }); if (++i > 30) { clearInterval(t); px.clearRect(0, 0, 640, 640); undo.push(cx.getImageData(0, 0, 640, 640)); snip(pts); audio.sfx('snip'); $('snowit').classList.add('handy'); } }, 35);
}
$('snowit').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(cut, 0, 0, 128, 128); scene.setFlake(c); $('d-flake').close(); scene.shake(1.2); audio.sfx('shake'); $('snowit').classList.remove('handy'); free(); tell('Those are yours. No two alike, except these ones.', 6000); };

/* postcard */
$('msg').textContent = CARD; $('sign').textContent = FROM;
let turnT;
const turn = $('turn');
function openCard() {
  const dark = body.classList.contains('dark'); $('shot').src = scene.photo(840, 1200, dark ? ['#0f1f36', '#33496b'] : ['#f3d3bd', '#e39c83']);
  $('card').classList.remove('flip'); turn.textContent = 'Press the card to turn it over'; turn.classList.add('handy'); open('d-letter');
  clearTimeout(turnT); turnT = setTimeout(() => { if ($('d-letter').open && !$('card').classList.contains('flip')) flip(); }, 6000);
}
function flip() {
  clearTimeout(turnT); const f = $('card').classList.toggle('flip'), tour = phase !== 'free'; audio.sfx('paper'); turn.classList.remove('handy');
  turn.textContent = f ? (tour ? 'Press here for one more thing' : 'Press the card to turn it back') : 'Press the card to turn it over';
  if (f && tour) turnT = setTimeout(() => turn.classList.add('handy'), 2500);
}
$('b-letter').onclick = openCard; $('card').onclick = flip;
turn.onclick = () => { if (phase !== 'free' && $('card').classList.contains('flip')) swap('d-letter', openTombola); else flip(); };

/* keep the phone awake while the town plays */
const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
awake(); addEventListener('pointerup', awake, { once: true }); document.addEventListener('visibilitychange', awake);
