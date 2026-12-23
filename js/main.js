import { createScene } from './scene.js';
import * as audio from './audio.js';
import { TO, FROM, LETTER, TOMBOLA } from './message.js';

const $ = id => document.getElementById(id);
const canvas = $('globe'), say = $('say');

/* ---------- things to find ---------- */
const HINTS = [
  ['tree', 'Tap the tree. It wants to be lit.'], ['shake', 'Drag to turn the globe, or give it a shake.'], ['cat', 'There is an orange cat near the tree.'],
  ['house', 'Everyone is home. Tap the houses to turn their lights on.'], ['vespa', 'The scooter has a present to deliver.'], ['bell', 'The tower at the back has a real bell.'], ['snowman', 'Check what the snowman keeps under his hat.'],
];
const REPLY = {
  shake: ['It’s snowing on the whole town.', 'Everyone inside is holding on to something.', 'More snow. Good choice.'],
  cat: ['His name is Panettone. He says merry Christmas.', 'Panettone did that on purpose.', 'Panettone would like some of your dinner.'],
  bell: ['The whole square heard that.', 'Dinner time, apparently.'],
  vespa: ['One present, on its way. He is not using his mirrors.', 'Still delivering the same present.'],
  snowman: ['Nothing under the hat. He just likes doing that.', 'He practises this at night.'],
};
const found = new Set(), said = {}; let hintT, done = false;
function tell(text, next = 4200) {
  say.textContent = text; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); clearTimeout(hintT);
  if (next) hintT = setTimeout(hint, next);
}
function hint() { const h = HINTS.find(([k]) => !found.has(k)); tell(h ? h[1] : `All of it is yours now, ${TO}.`, 0); }
function count() { $('count').textContent = found.size ? `${found.size} of ${HINTS.length} found` : ''; }
function find(k) {
  if (found.has(k)) return; found.add(k); count();
  if (found.size === HINTS.length && !done) { done = true; setTimeout(() => { scene.party(); audio.sfx('tree'); tell('You found everything. There’s a postcard waiting for you.', 9000); $('b-letter').classList.add('call'); }, 1800); }
}
function act({ key, i }) {
  audio.start();
  if (key === 'shake') { scene.shake(); navigator.vibrate?.(60); }
  const r = key === 'shake' ? 0 : scene.play(key, i);
  if (key === 'tree') { document.body.classList.toggle('dark', r); document.querySelector('meta[name=theme-color]').content = r ? '#0f1f36' : '#f3d3bd'; audio.sfx(r ? 'tree' : 'tick'); tell(r ? 'And just like that, it’s Christmas night.' : 'Back to sunset.'); find('tree'); return; }
  if (key === 'house') { audio.sfx('tick'); const all = r === scene.houseCount; tell(all ? 'The whole town is awake.' : `${r} of ${scene.houseCount} houses lit.`); if (all) find('house'); return; }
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
setTimeout(() => { if (!say.textContent) hint(); }, 2600);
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
$('b-tombola').onclick = () => open('d-tombola');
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
$('b-flake').onclick = () => open('d-flake');
$('snowit').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(cut, 0, 0, 128, 128); scene.setFlake(c); $('d-flake').close(); scene.shake(1.2); audio.sfx('shake'); find('shake'); tell('Those are yours. No two alike, except these ones.', 6000); };

/* postcard */
const post = $('post'); const line = (t, big) => { const s = document.createElement('span'); s.textContent = t; if (big) s.className = 'big'; post.append(s); };
line(`${TO},`, true); LETTER.forEach(t => line(t)); post.lastChild.style.whiteSpace = 'pre-line'; post.lastChild.textContent = `Merry Christmas,\n${FROM}`;
$('b-letter').onclick = () => { $('b-letter').classList.remove('call'); const dark = document.body.classList.contains('dark'); $('shot').src = scene.photo(840, 1200, dark ? ['#0f1f36', '#33496b'] : ['#f3d3bd', '#e39c83']); $('card').classList.remove('flip'); $('turn').textContent = 'Tap the card to turn it over'; open('d-letter'); };
$('card').onclick = () => { const f = $('card').classList.toggle('flip'); $('turn').textContent = f ? `From ${FROM}` : 'Tap the card to turn it over'; audio.sfx('paper'); };


