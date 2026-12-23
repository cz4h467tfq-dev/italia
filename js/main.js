import { createScene } from './scene.js';
import * as audio from './audio.js';
import { TO, FROM, CARD, TOMBOLA, HOUSES, ALL_LIT, ENDING } from './message.js';

const $ = id => document.getElementById(id);
const canvas = $('globe'), say = $('say');

/* ---------- things to find ---------- */
const HINTS = [
  ['tree', 'Tap the tree. It wants to be lit.'],
  ['cat', 'The orange cat has a plaster on his ear. Check on him.'],
  ['house', 'Everyone is home. Tap each house to light it.'],
  ['bell', 'The clock on the tower says 11:59. Tap it.'],
  ['vespa', 'The scooter has a present to deliver.'],
  ['snowman', 'Check what the snowman keeps under his hat.'],
  ['shake', 'Now give the whole globe a shake.'],
];
const REPLY = {
  shake: ['It’s snowing on the whole town.', 'Everyone inside is holding on to something.', 'More snow. Good choice.'],
  cat: ['Panettone, first patient of Dr. Talia. He’s feeling much better.', 'Panettone did that on purpose.', 'Panettone would like some of your dinner.'],
  bell: ['Last minutetalia strikes again.', 'It’s always 11:59 here. Plenty of time.'],
  vespa: ['One present, arriving at the last possible minute.', 'He’s not late. He’s dramatic.'],
  dog: ['He hates the cone. He’s being very brave for you.', 'Best patient of the year.'],
  snowman: ['Nothing under the hat. He just likes doing that.', 'He practises this at night.'],
};
const found = new Set(), said = {}; let hintT, done = false;
function tell(text, next = 4200) {
  say.textContent = text; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); clearTimeout(hintT);
  if (next) hintT = setTimeout(hint, next);
}
function hint() { if (document.body.classList.contains('quiet')) return; const h = HINTS.find(([k]) => !found.has(k)); tell(h ? h[1] : `All of it is yours now, ${TO}.`, 0); }
function count() { $('count').textContent = begun && !done ? `Step ${Math.min(found.size + 1, HINTS.length)} of ${HINTS.length}` : ''; }
let begun = false;
function find(k) {
  if (found.has(k) || !HINTS.some(([h]) => h === k)) return; found.add(k); count();
  if (found.size === HINTS.length && !done) { done = true; count(); setTimeout(() => { scene.party(); audio.sfx('tree'); tell('You found everything.', 0); setTimeout(ending, 6800); }, 1800); }
}
// fireworks are over: everything goes quiet, two lines, then the town comes back
function ending() {
  if (document.querySelector('dialog[open]')) { setTimeout(ending, 1500); return; }
  const b = document.body, last = $('last'); let over = false;
  if (!b.classList.contains('dark')) act({ key: 'tree' });
  last.replaceChildren(...ENDING.map(t => { const s = document.createElement('span'); s.textContent = t; return s; }));
  b.classList.add('quiet'); audio.soften(true);
  const back = () => { if (over) return; over = true; b.classList.remove('quiet'); audio.soften(false); document.body.classList.remove('tour'); tell('There’s a postcard for you.', 0); setTimeout(() => { if (!document.querySelector('dialog[open]')) openCard(); }, 2600); };
  setTimeout(back, 11000); setTimeout(() => last.onclick = back, 5000);
}
/* ---------- the guide: a ring on the next thing, and if she does nothing the town plays by itself ---------- */
let touched = Date.now();
let stepped = 0;
function begin() { begun = true; count(); hint(); }
function nextStep() {
  if (!begun) return { key: 'begin' };
  const h = HINTS.find(([k]) => !found.has(k)); if (!h) return null; if (h[0] !== 'house') return { key: h[0] };
  for (let i = 0; i < scene.houseCount; i++) if (!scene.isLit(i)) return { key: 'house', i };
  return null;
}
const RING = { tree: .6, cat: .15, house: .32, bell: 1.55, vespa: .12, snowman: .24 };
const BUTTON = { begin: 'Start', tree: 'Light the tree', cat: 'Check on the cat', house: 'Light the first house', bell: 'Ring the bell', vespa: 'Send the scooter', snowman: 'Look under his hat', shake: 'Shake the globe' };
function guide() {
  requestAnimationFrame(guide);
  const ring = $('ring'), n = nextStep(), busy = document.querySelector('dialog[open]') || document.body.classList.contains('quiet');
  const show = n && !busy && ready, pointed = show && RING[n.key] != null, read = n?.key === 'house' && lit ? 2600 : lit || found.size ? 4000 : 0;
  ring.classList.toggle('on', !!pointed && Date.now() - touched > read); document.body.classList.toggle('spot', ring.classList.contains('on'));
  const go = $('go'); go.classList.toggle('on', !!show); if (show) { const l = n.key === 'house' && lit ? 'Next house' : BUTTON[n.key]; if (go.textContent !== l) go.textContent = l; }
  if (pointed) { const [x, y] = scene.screenOf(n.key, n.key === 'house' ? scene.tall(n.i) * .75 : RING[n.key], n.i); ring.style.transform = `translate(${x}px,${y}px)`; }
  if (busy || document.hidden) { touched = Date.now(); return; }
  const wait = n && n.key === 'house' && lit ? 4600 : 7000;
  if (show && Date.now() - touched > wait) act(n);
}
let ready = false; setTimeout(() => { ready = true; touched = Date.now(); }, 2600);
let lit = 0;
function act({ key, i }) {
  audio.start(); if (document.body.classList.contains('quiet')) return;
  touched = Date.now();
  if (key === 'next') { if (Date.now() - stepped < 500) return; stepped = Date.now(); const n = nextStep(); act(n || { key: 'shake' }); return; } // any tap on nothing still does something
  if (key === 'begin') { begin(); return; } if (!begun) { begun = true; count(); }
  if (key === 'shake') { scene.shake(); navigator.vibrate?.(60); }
  const r = key === 'shake' ? 0 : scene.play(key, i);
  if (key === 'tree') { document.body.classList.toggle('dark', r); document.querySelector('meta[name=theme-color]').content = r ? '#0f1f36' : '#f3d3bd'; audio.sfx(r ? 'tree' : 'tick'); tell(r ? 'And just like that, it’s Christmas night.' : 'Back to sunset.'); find('tree'); return; }
  if (key === 'house') { audio.sfx('tick'); tell(`House ${r} of ${scene.houseCount}. ${HOUSES[i]}`, 5200); if (r === scene.houseCount && lit < r) setTimeout(() => { tell(ALL_LIT, 5000); audio.sfx('tree'); setTimeout(() => find('house'), 2600); }, 3800); lit = r; return; }
  audio.sfx(key); const l = REPLY[key], n = said[key] = (said[key] ?? -1) + 1; tell(l[n % l.length]); find(key);
}

const scene = createScene(canvas, TO, act);
scene.onBoom = () => audio.sfx('boom');
function layout() {
  const W = innerWidth, H = innerHeight, wide = W >= 900; let cx, cy, rp;
  if (wide) { rp = Math.min(H * .385, W * .225); cx = W * .745; cy = H * .46; }
  else {
    const top = document.querySelector('h1').getBoundingClientRect().bottom - 6, bottom = say.getBoundingClientRect().top - 2;
    rp = Math.min(W * .445, (bottom - top) / 2.3); cx = W / 2; cy = (top + bottom) / 2 - rp * .12;
  }
  scene.place = { cx, cy, rp }; scene.resize(cx, cy, rp);
}
layout(); document.fonts.ready.then(layout); addEventListener('resize', layout);
setTimeout(() => { if (!say.textContent) tell(`Hi ${TO}. This little town is yours. I’ll show you around.`, 0); }, 2600);
$('go').onclick = () => act({ key: 'next' });
requestAnimationFrame(guide);
addEventListener('pointerup', audio.start); addEventListener('keydown', audio.start);
$('sound').onclick = e => { const on = audio.toggle(); e.currentTarget.setAttribute('aria-pressed', on); };

/* ---------- shaking the actual phone ---------- */
let motion = false, lastShake = 0;
function listen() {
  if (motion) return; motion = true; let p = null;
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    if (p) { const d = Math.abs(a.x - p[0]) + Math.abs(a.y - p[1]) + Math.abs(a.z - p[2]); if (d > 26 && Date.now() - lastShake > 700 && !document.querySelector('dialog[open]')) { lastShake = Date.now(); act({ key: 'shake' }); } }
    p = [a.x, a.y, a.z];
  });
}
const DM = window.DeviceMotionEvent;
if (DM && !DM.requestPermission) listen();
$('b-shake').onclick = () => { act({ key: 'shake' }); if (DM?.requestPermission && !motion) DM.requestPermission().then(s => s === 'granted' && listen()).catch(() => {}); };

/* ---------- dialogs ---------- */
const open = id => { audio.start(); audio.sfx('paper'); $(id).showModal(); };
document.querySelectorAll('dialog').forEach(d => {
  d.querySelector('.close').onclick = () => d.close();
  d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (d.id === 'd-letter' || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) d.close(); } });
});

/* tombola */
let bag = [];
const refill = first => { const rest = (first ? TOMBOLA.slice(2) : [...TOMBOLA]).sort(() => Math.random() - .5); bag = first ? [...TOMBOLA.slice(0, 2), ...rest] : rest; };
refill(true);
// after the postcard, point at the two extras, one at a time
const extras = [['b-tombola', 'One more thing: draw your Christmas number.'], ['b-flake', 'And you can cut your own snowflake.']];
const nudge = () => { if (!done) return; const e = extras[0]; if (e) { $(e[0]).classList.add('call'); tell(e[1], 0); } else hint(); };
const used = id => { const k = extras.findIndex(e => e[0] === id); if (k >= 0) extras.splice(k, 1); $(id).classList.remove('call'); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', nudge));
$('b-tombola').onclick = () => { used('b-tombola'); open('d-tombola'); if ($('num').textContent === '?') setTimeout(() => { if ($('num').textContent === '?') $('draw').click(); }, 1400); };
$('draw').onclick = () => {
  if (!bag.length) refill(false);
  const [n, nap, eng, line] = bag.shift(), t = $('tile'); audio.sfx('shake');
  $('num').textContent = n; $('nap').textContent = nap; $('eng').textContent = eng; $('line').textContent = line; t.classList.remove('go'); void t.offsetWidth; t.classList.add('go'); $('draw').textContent = 'Draw another';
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
$('b-flake').onclick = () => { used('b-flake'); open('d-flake'); if (!shown) { shown = true; setTimeout(demo, 1100); } };
// the first time, the scissors make one cut by themselves so she sees how it works
let shown = false;
function demo() {
  if (path || undo.length || !$('d-flake').open) return;
  const pts = Array.from({ length: 30 }, (_, i) => { const a = i / 29 * 6.283; return [138 + Math.cos(a) * 24, 34 + Math.sin(a) * 15]; }); let i = 2;
  const t = setInterval(() => { px.clearRect(0, 0, 640, 640); if (path) { clearInterval(t); return; } px.strokeStyle = '#c8323a'; px.lineWidth = 4; twelve(px, c => { trace(c, pts.slice(0, i)); c.stroke(); }); if (++i > 30) { clearInterval(t); px.clearRect(0, 0, 640, 640); undo.push(cx.getImageData(0, 0, 640, 640)); snip(pts); audio.sfx('snip'); } }, 35);
}
$('snowit').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(cut, 0, 0, 128, 128); scene.setFlake(c); $('d-flake').close(); scene.shake(1.2); audio.sfx('shake'); find('shake'); tell('Those are yours. No two alike, except these ones.', 6000); };

/* postcard */
$('msg').textContent = CARD; $('sign').textContent = FROM;
let turnT;
function openCard() { $('b-letter').classList.remove('call'); const dark = document.body.classList.contains('dark'); $('shot').src = scene.photo(840, 1200, dark ? ['#0f1f36', '#33496b'] : ['#f3d3bd', '#e39c83']); $('card').classList.remove('flip'); $('turn').textContent = 'Tap the card to turn it over'; open('d-letter'); clearTimeout(turnT); turnT = setTimeout(() => { if ($('d-letter').open && !$('card').classList.contains('flip')) $('card').click(); }, 4200); }
$('b-letter').onclick = openCard;
$('card').onclick = () => { const f = $('card').classList.toggle('flip'); $('turn').textContent = f ? 'Tap again for the front' : 'Tap the card to turn it over'; audio.sfx('paper'); };



/* keep the phone awake while the town plays */
const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
awake(); addEventListener('pointerup', awake, { once: true }); document.addEventListener('visibilitychange', awake);
