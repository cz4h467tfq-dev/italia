import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = -0.75;               // ground height inside the globe
const R = 2;                   // globe radius
const rnd = (a, b) => a + Math.random() * (b - a);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
const SNOW = mat('#fbf6f1', { roughness: .95 });
const BRASS = mat('#d8a650', { metalness: .55, roughness: .32 });
const lerp = (a, b, t) => a + (b - a) * t;

function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o;
}
function prism(w, h, d) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).translate(0, 0, -d / 2);
}
function dot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createScene(canvas, name, onTap) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .1, 60);
  const DOT = dot();
  THREE.Sprite.prototype.raycast = THREE.Points.prototype.raycast = () => {}; // glows never catch taps

  const hemi = new THREE.HemisphereLight('#fff1e2', '#c98d78', 1.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe0bd', 2.6); sun.position.set(-3.5, 5, 4.5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 14 }); sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  scene.add(sun);
  const glow = new THREE.PointLight('#ffb45e', 0, 5, 1.4); glow.position.set(0, .1, .75); scene.add(glow);
  const front = new THREE.DirectionalLight('#ffc58a', 0); front.position.set(1.5, 1.5, 6); scene.add(front);

  const globe = new THREE.Group(), town = new THREE.Group(); scene.add(globe); globe.add(town);
  const hits = [];
  const tag = (o, key, r, y = 0) => {
    o.userData.key = key; hits.push(o);
    if (r) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })); h.position.y = y; o.add(h); }
    return o;
  };

  /* ---------- base ---------- */
  const lacquer = mat('#7b1e26', { roughness: .3, metalness: .05 });
  const prof = [[0, -1.0], [1.68, -1.0], [1.76, -1.03], [1.78, -1.1], [1.76, -1.16], [1.74, -1.2], [1.8, -1.32], [1.92, -1.62], [1.98, -1.7], [2.04, -1.74], [2.06, -1.84], [2.02, -1.92], [0, -1.92]].reverse().map(p => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(prof, 96), lacquer, 0, 0, 0, globe);
  const ring = (r, t, y) => { const m = mesh(new THREE.TorusGeometry(r, t, 12, 96), BRASS, 0, y, 0, globe); m.rotation.x = Math.PI / 2; };
  ring(1.77, .035, -1.04); ring(2.05, .03, -1.79);
  const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 192;
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
  const drawPlaque = () => {
    const x = pc.getContext('2d'); x.fillStyle = '#e2b765'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#7b1e26'; x.lineWidth = 5; x.strokeRect(16, 16, 992, 160);
    x.fillStyle = '#5c141b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 98px Bodoni'; x.fillText(`Buon Natale, ${name}`, 512, 100, 940); ptex.needsUpdate = true;
  };
  drawPlaque(); document.fonts.load('italic 600 98px Bodoni').then(drawPlaque);
  const plaque = mesh(new THREE.CylinderGeometry(1.835, 1.925, .29, 40, 1, true, -.5, 1), new THREE.MeshStandardMaterial({ map: ptex, metalness: .15, roughness: .45 }), 0, -1.46, 0, scene);
  plaque.castShadow = false;

  /* ---------- ground ---------- */
  const th = Math.acos(G / 1.95);
  mesh(new THREE.SphereGeometry(1.95, 64, 20, 0, Math.PI * 2, th, Math.PI - th), SNOW, 0, 0, 0, town);
  const gr = Math.sqrt(1.95 ** 2 - G * G), gg = new THREE.CircleGeometry(gr, 80, 0, Math.PI * 2);
  mesh(gg, SNOW, 0, G, 0, town).rotation.x = -Math.PI / 2;
  const road = mesh(new THREE.RingGeometry(.68, .92, 80), mat('#dcc3b0'), 0, G + .006, 0, town); road.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .2, r = 1.72; const b = mesh(new THREE.SphereGeometry(rnd(.1, .22), 14, 10), SNOW, Math.cos(a) * r, G - .03, Math.sin(a) * r, town); b.scale.y = .5; }

  /* ---------- houses ---------- */
  const houses = [];
  const glass = '#5b4a4a';
  const spec = [ // angle from the back, width, height, wall, shutters
    [-119, .4, .34, '#e8a35c', '#3f6b57'], [-85, .42, .6, '#d9705a', '#f3e3cf'], [-51, .44, .76, '#f0cf8e', '#7b1e26'], [-27, .42, .56, '#a9c4c0', '#7b1e26'],
    [30, .46, .8, '#e7a79b', '#3f6b57'], [57, .44, .68, '#a9b98a', '#7b1e26'], [97, .42, .4, '#f0c27a', '#35566e'],
  ];
  const winGeo = new THREE.PlaneGeometry(.075, .115), shGeo = new THREE.BoxGeometry(.036, .125, .012), TERRA = mat('#b8553a');
  spec.forEach(([deg, w, h, wall, sh], i) => {
    const a = deg * Math.PI / 180, r = 1.32, g = new THREE.Group(); g.position.set(Math.sin(a) * r, G, -Math.cos(a) * r); g.rotation.y = -a; town.add(g);
    mesh(new RoundedBoxGeometry(w, h, .36, 2, .015), mat(wall), 0, h / 2, 0, g);
    mesh(prism(w + .1, .17, .42), TERRA, 0, h - .005, 0, g);
    mesh(prism(w + .02, .165, .39), SNOW, 0, h + .035, 0, g);
    const ch = mesh(new THREE.BoxGeometry(.07, .16, .07), mat(wall), w * .26, h + .14, -.05, g); mesh(new RoundedBoxGeometry(.09, .035, .09, 2, .012), SNOW, 0, .09, 0, ch);
    const wm = new THREE.MeshStandardMaterial({ color: glass, emissive: '#ffb54d', emissiveIntensity: 0, roughness: .4 }), sm = mat(sh);
    const halos = [];
    const rows = h > .65 ? [.3, .56] : [h - .19];
    for (const side of [1, -1]) for (const y of rows) for (const x of [-.115, .115]) {
      const m = mesh(winGeo, wm, x, y, side * .183, g); m.castShadow = false; if (side < 0) m.rotation.y = Math.PI;
      for (const s of [-1, 1]) mesh(shGeo, sm, x + s * .057, y, side * .184, g);
      const sill = mesh(new RoundedBoxGeometry(.13, .022, .04, 1, .008), SNOW, x, y - .07, side * .19, g); sill.castShadow = false;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: '#ff9d3c', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.34); s.position.set(x, y, side * .21); g.add(s); halos.push(s);
    }
    mesh(new RoundedBoxGeometry(.105, .18, .02, 2, .01), sm, 0, .09, .182, g);
    const wr = mesh(new THREE.TorusGeometry(.028, .011, 8, 18), mat('#2f5a43'), 0, .13, .197, g); wr.castShadow = false;
    if (i === 4 || i === 2) { // the clinic, and the museum that closed
      const c = document.createElement('canvas'); c.width = 512; c.height = 150; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      x.fillStyle = i === 4 ? '#fffaf0' : '#4a1218'; x.fillRect(0, 0, 512, 150); x.fillStyle = i === 4 ? '#2f6b4f' : '#fff3e4'; x.textBaseline = 'middle';
      if (i === 4) { x.beginPath(); for (const [a, b, r, q] of [[82, 96, 31, 25], [40, 62, 13, 17], [66, 36, 13, 18], [99, 36, 13, 18], [125, 62, 13, 17]]) { x.moveTo(a + r, b); x.ellipse(a, b, r, q, 0, 0, 7); } x.fill(); x.font = '800 92px Figtree, sans-serif'; x.fillText('Dr. Talia', 150, 80, 345); }
      else { x.textAlign = 'center'; x.font = '800 84px Figtree, sans-serif'; x.fillText('HISTORY', 256, 80, 470); x.strokeStyle = '#ff7a6b'; x.lineWidth = 16; x.beginPath(); x.moveTo(30, 122); x.lineTo(482, 30); x.stroke(); }
      const b = mesh(new RoundedBoxGeometry(w + .04, .15, .03, 2, .01), mat(i === 4 ? '#2f6b4f' : '#4a1218'), 0, .43, .2, g); const f = mesh(new THREE.PlaneGeometry(w + .015, .13), new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25, roughness: .8 }), 0, 0, .0165, b); f.castShadow = false;
    }
    tag(g, 'house'); g.userData.i = i; houses.push({ g, wm, halos, lit: false, v: 0 });
  });

  /* ---------- bell tower ---------- */
  const tower = new THREE.Group(); tower.position.set(0, G, -1.42); town.add(tower); tag(tower, 'bell');
  const stone = mat('#f1dfc6');
  mesh(new RoundedBoxGeometry(.38, 1.3, .38, 2, .015), stone, 0, .65, 0, tower); mesh(new RoundedBoxGeometry(.46, .06, .46, 2, .015), stone, 0, 1.31, 0, tower);
  for (const x of [-.16, .16]) for (const z of [-.16, .16]) mesh(new THREE.BoxGeometry(.075, .34, .075), stone, x, 1.5, z, tower);
  mesh(new RoundedBoxGeometry(.46, .05, .46, 2, .015), stone, 0, 1.68, 0, tower);
  const tr = mesh(new THREE.ConeGeometry(.33, .28, 4), TERRA, 0, 1.84, 0, tower); tr.rotation.y = Math.PI / 4;
  const ts = mesh(new THREE.ConeGeometry(.27, .25, 4), SNOW, 0, 1.885, 0, tower); ts.rotation.y = Math.PI / 4;
  const clock = mesh(new THREE.CylinderGeometry(.115, .115, .02, 32), mat('#fffaf0'), 0, 1.08, .195, tower); clock.rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(.115, .014, 8, 32), BRASS, 0, 1.08, .205, tower); rim.castShadow = false;
  const hand = (l, a) => { const p = new THREE.Group(); p.position.set(0, 1.08, .212); p.rotation.z = a; mesh(new THREE.BoxGeometry(.012, l, .006), mat('#4a1a1e'), 0, l / 2, 0, p); tower.add(p); }; hand(.09, .105); hand(.055, .01); // 11:59, always
  const bell = new THREE.Group(); bell.position.set(0, 1.64, 0); tower.add(bell);
  mesh(new THREE.LatheGeometry([[0, 0], [.045, -.01], [.06, -.06], [.075, -.14], [.105, -.19]].reverse().map(p => new THREE.Vector2(...p)), 24), mat('#d8a650', { metalness: .5, roughness: .3, side: THREE.DoubleSide }), 0, 0, 0, bell);
  mesh(new THREE.SphereGeometry(.028, 10, 8), BRASS, 0, -.2, 0, bell);

  /* ---------- tree ---------- */
  const tree = new THREE.Group(); tree.position.set(0, G, 0); town.add(tree); tag(tree, 'tree');
  mesh(new THREE.CylinderGeometry(.06, .08, .2, 10), mat('#6d4630'), 0, .1, 0, tree);
  const fir = [mat('#2f6b4f', { flatShading: true }), mat('#37775a', { flatShading: true })];
  const tiers = [[.5, .5, .36], [.41, .46, .6], [.32, .42, .84], [.215, .36, 1.06]];
  tiers.forEach(([r, h, y], i) => {
    const c = new THREE.ConeGeometry(r, h, 14, 2), p = c.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < -h * .49) { const an = Math.atan2(p.getZ(k), p.getX(k)), n = Math.round(an / 6.283 * 14), s = Math.hypot(p.getX(k), p.getZ(k)) > .01 ? (n % 2 ? 1.08 : .9) : 1; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, p.getY(k) - (n % 2 ? .035 : 0)); }
    c.computeVertexNormals(); mesh(c, fir[i % 2], 0, y, 0, tree).rotation.y = i * .7;
  });
  const starS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .055 : .125; starS[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } starS.closePath();
  const starM = mat('#f2c14e', { emissive: '#ffb52e', emissiveIntensity: 0, roughness: .35 });
  const star = mesh(new THREE.ExtrudeGeometry(starS, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .015, bevelSegments: 2 }).translate(0, 0, -.015), starM, 0, 1.34, 0, tree);
  // surface radius of the tree at height y
  const rad = y => { let b = .03; for (const [r, h, c] of tiers) { const t = (c + h / 2 - y) / h; if (t > 0 && t < 1.02) b = Math.max(b, r * t); } return b; };
  const balls = ['#c8323a', '#e2b765', '#fff4e6', '#d9705a'];
  for (let i = 0; i < 26; i++) { const y = .2 + (i / 26) * .85, a = i * 2.4, r = rad(y) + .015; mesh(new THREE.SphereGeometry(.036, 14, 10), mat(balls[i % 4], { roughness: .25 }), Math.cos(a) * r, y, Math.sin(a) * r, tree); }
  const NB = 90, bulbPos = new Float32Array(NB * 3), bulbCol = new Float32Array(NB * 3), cols = ['#ffd48a', '#ffefcf', '#ff9f6b'].map(c => new THREE.Color(c));
  for (let i = 0; i < NB; i++) { const t = i / NB, y = .17 + t * 1.02, a = t * 6.283 * 6, r = rad(y) + .02; bulbPos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bulbPos, 3)); bg.setAttribute('color', new THREE.BufferAttribute(bulbCol, 3));
  const bulbs = new THREE.Points(bg, new THREE.PointsMaterial({ size: .13, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); tree.add(bulbs);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: '#ff9a3d', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(2.4, 2.7, 1); halo.position.y = .7; tree.add(halo);
  [['#c8323a', '#fff4e6', -.36, .42, .16], ['#fff4e6', '#c8323a', .4, .4, .13], ['#35566e', '#e2b765', .16, .53, .11]].forEach(([c, r, x, z, s]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = x * 2; tree.add(g); mesh(new RoundedBoxGeometry(s, s, s, 2, .01), mat(c), 0, s / 2, 0, g);
    mesh(new THREE.BoxGeometry(s * 1.03, s * 1.02, s * .2), mat(r), 0, s / 2, 0, g); mesh(new THREE.BoxGeometry(s * .2, s * 1.02, s * 1.03), mat(r), 0, s / 2, 0, g);
    for (const k of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(s * .16, s * .05, 8, 16), mat(r), k * s * .14, s * 1.12, 0, g); b.rotation.z = k * .6; }
  });

  /* ---------- cypresses, lemon tree ---------- */
  const cyp = mat('#456b4c');
  [[-67, 1.58, .8], [-41, 1.6, .85], [-14, 1.62, .95], [20, 1.62, .9], [52, 1.5, .85]].forEach(([d, r, h]) => {
    const a = d * Math.PI / 180, g = new THREE.Group(); g.position.set(Math.sin(a) * r, G, -Math.cos(a) * r); town.add(g);
    const c = mesh(new THREE.SphereGeometry(.1, 14, 14), cyp, 0, h / 2 + .03, 0, g); c.scale.y = h * 5; const s = mesh(new THREE.SphereGeometry(.07, 12, 10), SNOW, 0, h * .87, 0, g); s.scale.y = h * 2;
  });

  /* ---------- cat ---------- */
  const cat = new THREE.Group(); cat.position.set(-.62, G, 1.12); cat.rotation.y = .35; town.add(cat); tag(cat, 'cat', .2, .15);
  const fur = mat('#e58b3e'), dark = mat('#2a1a18', { roughness: .3 }), cream = mat('#ffe9cf');
  const body = mesh(new THREE.SphereGeometry(.1, 18, 14), fur, 0, .095, 0, cat); body.scale.set(.95, 1.1, 1);
  mesh(new THREE.SphereGeometry(.06, 14, 12), cream, 0, .085, .055, cat);
  const head = new THREE.Group(); head.position.set(0, .235, .03); cat.add(head); mesh(new THREE.SphereGeometry(.088, 20, 16), fur, 0, 0, 0, head).scale.set(1.12, .95, 1);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.034, .062, 4), fur, s * .056, .083, 0, head); e.rotation.set(0, .7, -s * .25); mesh(new THREE.SphereGeometry(.0135, 10, 8), dark, s * .036, .008, .083, head); mesh(new THREE.SphereGeometry(.026, 10, 8), cream, s * .018, -.026, .073, head); mesh(new THREE.SphereGeometry(.03, 10, 8), cream, s * .045, .015, .1, cat); }
  mesh(new THREE.SphereGeometry(.011, 8, 6), mat('#b8443f'), 0, -.011, .1, head);
  const sc = mesh(new THREE.TorusGeometry(.066, .022, 10, 24), mat('#7b1e26'), 0, .165, .012, cat); sc.rotation.x = Math.PI / 2; mesh(new RoundedBoxGeometry(.036, .09, .018, 2, .006), mat('#7b1e26'), .04, .12, .09, cat);
  const tail = new THREE.Group(); tail.position.set(.06, .04, -.07); cat.add(tail);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.09, .01, -.02], [.14, .08, 0], [.11, .15, .01]].map(p => new THREE.Vector3(...p))), 20, .022, 8), fur, 0, 0, 0, tail); mesh(new THREE.SphereGeometry(.023, 10, 8), cream, .11, .15, .01, tail);

  const plaster = mat('#fffaf3'); for (const r of [.6, -.6]) { const b = mesh(new RoundedBoxGeometry(.058, .017, .012, 2, .005), plaster, -.045, .062, .066, head); b.rotation.set(-.75, 0, r); }

  /* ---------- the puppy, being brave in his cone ---------- */
  const dog = new THREE.Group(); dog.position.set(1, G, -.2); dog.rotation.y = -.5; dog.scale.setScalar(1.12); town.add(dog); tag(dog, 'dog', .19, .14);
  const coat = mat('#f4e2c8'), ear = mat('#8a5636');
  mesh(new THREE.SphereGeometry(.09, 18, 14), coat, 0, .088, 0, dog).scale.set(.95, 1.1, 1); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.028, 10, 8), coat, s * .045, .018, .085, dog);
  const dh = new THREE.Group(); dh.position.set(0, .215, .03); dog.add(dh); mesh(new THREE.SphereGeometry(.076, 18, 14), coat, 0, 0, 0, dh); mesh(new THREE.SphereGeometry(.036, 12, 10), coat, 0, -.018, .062, dh); mesh(new THREE.SphereGeometry(.014, 10, 8), dark, 0, -.006, .097, dh);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(.012, 8, 8), dark, s * .03, .018, .069, dh); const e = mesh(new THREE.SphereGeometry(.032, 12, 10), ear, s * .068, .015, .0, dh); e.scale.set(.5, 1.35, .8); e.rotation.z = s * .3; }
  const cone = mesh(new THREE.CylinderGeometry(.155, .062, .12, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#dff0f4', transparent: true, opacity: .5, side: THREE.DoubleSide, roughness: .3, depthWrite: false }), 0, -.005, .025, dh); cone.rotation.x = 1.25; cone.castShadow = false;
  const dt2 = new THREE.Group(); dt2.position.set(0, .06, -.08); dog.add(dt2); mesh(new THREE.CapsuleGeometry(.014, .06, 4, 8), coat, 0, .035, -.015, dt2).rotation.x = -.5;

  /* ---------- snowman ---------- */
  const man = new THREE.Group(); man.position.set(.68, G, 1.16); man.rotation.y = -.35; town.add(man); tag(man, 'snowman', .24, .25);
  mesh(new THREE.SphereGeometry(.155, 22, 16), SNOW, 0, .13, 0, man); mesh(new THREE.SphereGeometry(.108, 20, 14), SNOW, 0, .33, 0, man);
  const nose = mesh(new THREE.ConeGeometry(.018, .09, 10), mat('#e07a35'), 0, .33, .14, man); nose.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(.0135, 8, 8), dark, s * .038, .362, .095, man); const arm = mesh(new THREE.CylinderGeometry(.008, .01, .18, 6), mat('#6d4630'), s * .2, .22, 0, man); arm.rotation.z = -s * 1; }
  for (const y of [.1, .17]) mesh(new THREE.SphereGeometry(.013, 8, 8), dark, 0, y, .152, man);
  const sc2 = mesh(new THREE.TorusGeometry(.085, .025, 10, 24), mat('#3f6b57'), 0, .25, 0, man); sc2.rotation.x = Math.PI / 2;
  const hat = new THREE.Group(); hat.position.set(0, .415, 0); hat.rotation.z = -.14; man.add(hat);
  mesh(new THREE.CylinderGeometry(.12, .12, .014, 24), dark, 0, 0, 0, hat); mesh(new THREE.CylinderGeometry(.078, .072, .12, 24), dark, 0, .065, 0, hat); mesh(new THREE.CylinderGeometry(.077, .076, .03, 24), mat('#c8323a'), 0, .025, 0, hat);

  /* ---------- scooter (made up, no brand) ---------- */
  const moto = new THREE.Group(); town.add(moto); tag(moto, 'vespa', .2, .12);
  const mint = mat('#7fc0ae', { roughness: .3 }), tyre = mat('#2b2422');
  for (const x of [-.115, .115]) { const w = mesh(new THREE.TorusGeometry(.036, .017, 10, 20), tyre, x, .053, 0, moto); mesh(new THREE.CylinderGeometry(.024, .024, .02, 12), cream, 0, 0, 0, w).rotation.x = Math.PI / 2; }
  const rear = mesh(new THREE.SphereGeometry(.068, 18, 14), mint, -.1, .105, 0, moto); rear.scale.set(1.2, .85, .8);
  mesh(new RoundedBoxGeometry(.16, .022, .08, 2, .01), mint, .02, .062, 0, moto);
  const shield = mesh(new RoundedBoxGeometry(.024, .16, .105, 2, .011), mint, .098, .135, 0, moto); shield.rotation.z = .2;
  mesh(new RoundedBoxGeometry(.13, .026, .066, 2, .012), mat('#7b4a32'), -.075, .172, 0, moto);
  const bar = mesh(new THREE.CylinderGeometry(.008, .008, .15, 8), tyre, .075, .228, 0, moto); bar.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(.022, 12, 10), cream, .095, .215, 0, moto);
  const pk = new THREE.Group(); pk.position.set(-.14, .235, 0); moto.add(pk); mesh(new RoundedBoxGeometry(.1, .09, .1, 2, .008), mat('#c8323a'), 0, 0, 0, pk); mesh(new THREE.BoxGeometry(.022, .093, .103), cream, 0, 0, 0, pk); mesh(new THREE.BoxGeometry(.103, .093, .022), cream, 0, 0, 0, pk); mesh(new THREE.TorusGeometry(.018, .006, 8, 14), cream, 0, .056, 0, pk);
  let motoA = 2.05, motoV = 0;

  /* ---------- garland from the tower over the square ---------- */
  const gp = []; const line = (a, b, n, sag) => { for (let i = 0; i <= n; i++) { const t = i / n; gp.push(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)); } };
  line([-.15, G + 1.3, -1.2], [-1.08, G + .84, -.35], 12, .13); line([.15, G + 1.3, -1.2], [1.08, G + .88, -.35], 12, .13); line([-1.08, G + .84, -.35], [-1.15, G + .62, .35], 8, .08); line([1.08, G + .88, -.35], [1.15, G + .78, .35], 8, .08);
  const garG = new THREE.BufferGeometry(); garG.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const garM = new THREE.PointsMaterial({ size: .1, map: DOT, color: '#ffd79a', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }); town.add(new THREE.Points(garG, garM));

  /* ---------- glass ---------- */
  const glassM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color('#fff') } },
    vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,v;uniform vec3 tint;void main(){vec3 N=normalize(n);float f=1.-max(dot(N,v),0.);float a=pow(f,3.2)*.6+.02;
      vec2 q=N.xy-vec2(-.56,.5);q=mat2(.75,.66,-.66,.75)*q;float w=smoothstep(.2,.17,abs(q.x))*smoothstep(.075,.055,abs(q.y+q.x*q.x*.9));
      float s=smoothstep(.045,.03,length(N.xy-vec2(-.72,.2)));float lo=smoothstep(.35,1.,dot(N.xy,normalize(vec2(.6,-.8))))*pow(f,1.5)*.35;
      gl_FragColor=vec4(tint,clamp(a+w*.42+s*.35+lo,0.,.9));}`,
  });
  const gl = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48, 0, Math.PI * 2, 0, 2.12), glassM); gl.renderOrder = 10; scene.add(gl);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.4), new THREE.MeshBasicMaterial({ map: DOT, color: '#3a1518', transparent: true, opacity: .42, depthWrite: false })); sh.position.y = -1.93; sh.rotation.x = -Math.PI / 2; sh.renderOrder = -1; scene.add(sh);

  /* ---------- snow ---------- */
  const N = 620, P = new Float32Array(N * 3), V = new Float32Array(N * 3);
  const M = 46, FP = new Float32Array(M * 3);
  const spawn = (i, top) => { let x, y, z; do { x = rnd(-1.85, 1.85); y = top ? rnd(.9, 1.85) : rnd(G, 1.85); z = rnd(-1.85, 1.85); } while (x * x + y * y + z * z > 3.35); P.set([x, y, z], i * 3); V.set([0, 0, 0], i * 3); };
  for (let i = 0; i < N; i++) spawn(i);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: .075, map: DOT, color: '#fff', transparent: true, depthWrite: false })); snow.frustumCulled = false; snow.renderOrder = 5; scene.add(snow);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(FP, 3));
  const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ size: .27, transparent: true, depthWrite: false, alphaTest: .05 })); flakes.visible = false; flakes.frustumCulled = false; flakes.renderOrder = 6; scene.add(flakes);
  let energy = 0;

  /* ---------- fireworks ---------- */
  const FN = 420, XP = new Float32Array(FN * 3).fill(99), XV = new Float32Array(FN * 3), XC = new Float32Array(FN * 3), XB = new Float32Array(FN * 3), XL = new Float32Array(FN); let xi = 0;
  const xg = new THREE.BufferGeometry(); xg.setAttribute('position', new THREE.BufferAttribute(XP, 3)); xg.setAttribute('color', new THREE.BufferAttribute(XC, 3));
  const fw = new THREE.Points(xg, new THREE.PointsMaterial({ size: .15, map: DOT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fw.frustumCulled = false; fw.renderOrder = 7; scene.add(fw);
  function burst(x, y, z, n, sp, cs) {
    for (let k = 0; k < n; k++) { const i = xi++ % FN, u = rnd(-1, 1), a = rnd(0, 6.283), s = Math.sqrt(1 - u * u), v = sp * rnd(.7, 1), c = new THREE.Color(cs[Math.random() * cs.length | 0]); XP.set([x, y, z], i * 3); XV.set([Math.cos(a) * s * v, u * v, Math.sin(a) * s * v], i * 3); XB.set([c.r, c.g, c.b], i * 3); XL[i] = 1; }
  }

  // glows add light without adding opacity, so they never leave dark specks on the see-through canvas
  scene.traverse(o => { const m = o.material; if (m?.blending === THREE.AdditiveBlending) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); });

  /* ---------- state & animation ---------- */
  const anim = {}; // key -> time left (1..0)
  let night = 0, nightT = 0, treeOn = false, yaw = 0, vyaw = 0, wob = 0, T = 0, dragging = false, party = 0;

  function step(dt) {
    T += dt;
    night += (nightT - night) * Math.min(1, dt * 2.2);
    hemi.intensity = lerp(1.7, .75, night); hemi.color.set('#fff1e2').lerp(new THREE.Color('#8fa8dc'), night); hemi.groundColor.set('#c98d78').lerp(new THREE.Color('#3a3557'), night);
    sun.intensity = lerp(2.6, .8, night); front.intensity = night * 1.15; sun.color.set('#ffe0bd').lerp(new THREE.Color('#9db7f0'), night);
    glow.intensity = night * 5.5 * (treeOn ? 1 : .5); garM.opacity = lerp(.35, 1, night); halo.material.opacity = treeOn ? night * .26 : 0; starM.emissiveIntensity = treeOn ? 1.1 + Math.sin(T * 3) * .15 : 0;
    sh.material.opacity = lerp(.42, .75, night); sh.material.color.set('#3a1518').lerp(new THREE.Color('#050a14'), night);
    for (let i = 0; i < NB; i++) { const c = cols[i % 3], b = treeOn ? .55 + .45 * Math.sin(T * 2.4 + i * 1.9) : .0; bulbCol[i * 3] = c.r * b; bulbCol[i * 3 + 1] = c.g * b; bulbCol[i * 3 + 2] = c.b * b; } bg.attributes.color.needsUpdate = true;
    for (const h of houses) { h.v += ((h.lit ? 1 : 0) - h.v) * Math.min(1, dt * 7); h.wm.emissiveIntensity = h.v * 1.5; for (const s of h.halos) s.material.opacity = h.v * lerp(.22, .5, night); }
    for (const k in anim) if ((anim[k] -= dt) <= 0) delete anim[k];

    if (!dragging) { if (turn != null) { yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yaw += (turn - yaw) * (1 - Math.exp(-dt * 3)); vyaw = 0; } else { yaw += vyaw * dt; vyaw *= Math.exp(-dt * 1.8); } }
    globe.rotation.y = yaw + (calm ? 0 : Math.sin(T * .35) * (turn != null ? .03 : .12));
    wob *= Math.exp(-dt * 3.2); const w = Math.sin(T * 24) * wob; scene.rotation.z = w * .09; scene.position.x = w * .08;

    const b = anim.bell || 0; bell.rotation.x = Math.sin(b * 8.4) * .7 * Math.min(1, b / 2);
    const t = anim.tree ? 1 - anim.tree / .7 : 1; tree.scale.set(1 - Math.sin(t * 9.42) * .06 * (1 - t), 1 + Math.sin(t * 9.42) * .1 * (1 - t), 1 - Math.sin(t * 9.42) * .06 * (1 - t));
    const c = anim.cat ? 1 - anim.cat / .75 : 1; cat.position.y = G + Math.sin(c * Math.PI) * .42; body.rotation.y = 0; cat.rotation.y = .35 + c * 6.283; tail.rotation.z = Math.sin(T * 2.2) * .18; head.rotation.z = Math.sin(T * .8) * .1;
    const dg = anim.dog ? 1 - anim.dog / .9 : 1; dog.position.y = G + Math.abs(Math.sin(dg * Math.PI * 2)) * .13; dt2.rotation.z = Math.sin(T * (anim.dog ? 30 : 7)) * .5; dh.rotation.z = Math.sin(T * 1.1) * .12;
    const s = anim.snowman ? 1 - anim.snowman / 1 : 1; hat.position.y = .415 + Math.sin(s * Math.PI) * .5; hat.rotation.x = s * 6.283; man.scale.y = 1 - Math.sin(Math.min(1, s * 4) * Math.PI) * .12;
    motoV += ((anim.vespa ? 2.7 : 0) - motoV) * Math.min(1, dt * 3); motoA -= motoV * dt; moto.position.set(Math.cos(motoA) * .8, G + .008 + Math.abs(Math.sin(T * 26)) * .006 * motoV, Math.sin(motoA) * .8); moto.rotation.y = -motoA + Math.PI / 2; moto.rotation.x = motoV * .1;

    aim(dt);

    // snow
    energy *= Math.exp(-dt * .75); const damp = Math.exp(-dt * 1.7), spin = dragging ? 0 : vyaw * .25;
    for (let i = 0; i < N; i++) {
      const j = i * 3; let x = P[j], y = P[j + 1], z = P[j + 2];
      const e = energy, fall = .13 + (i % 7) * .017;
      V[j] = V[j] * damp + (Math.sin(y * 3 + T * 1.3 + i) * (.12 + e * 2.2) - z * (e * 1.6 + spin)) * dt;
      V[j + 1] = V[j + 1] * damp + (Math.sin(x * 2.5 - T * 2 + i * .7) * e * 3.2 + e * .9 - fall * 1.7) * dt;
      V[j + 2] = V[j + 2] * damp + (Math.cos(x * 3 + T + i) * (.12 + e * 2.2) + x * (e * 1.6 + spin)) * dt;
      x += V[j] * dt; y += V[j + 1] * dt; z += V[j + 2] * dt;
      const d = Math.hypot(x, y, z); if (d > 1.9) { const k = 1.9 / d; x *= k; y *= k; z *= k; V[j] *= -.3; V[j + 1] *= .4; V[j + 2] *= -.3; }
      if (y < G + .02) { if (e > .25) { y = G + .03; V[j + 1] = rnd(.4, 2.4) * Math.min(1, e); } else { spawn(i, true); continue; } }
      P[j] = x; P[j + 1] = y; P[j + 2] = z;
    }
    sg.attributes.position.needsUpdate = true;
    if (flakes.visible) { FP.set(P.subarray(0, M * 3)); fg.attributes.position.needsUpdate = true; }

    // fireworks
    if (party > 0) { const before = Math.floor(party / .55); party -= dt; if (Math.floor(party / .55) !== before) { burst(rnd(-1.1, 1.1), rnd(.7, 1.3), rnd(-.8, .4), 60, .95, [['#ffd48a', '#fff'], ['#ff6b5e', '#ffd48a'], ['#8fe0c0', '#fff']][Math.random() * 3 | 0]); api.onBoom?.(); } }
    for (let i = 0; i < FN; i++) if (XL[i] > 0) { XL[i] -= dt * .75; const j = i * 3, k = Math.exp(-dt * 1.6), l = Math.max(0, XL[i]); for (let q = 0; q < 3; q++) { XV[j + q] *= k; XP[j + q] += XV[j + q] * dt; XC[j + q] = XB[j + q] * Math.min(1, l * 2.2); } XV[j + 1] -= dt * .35; if (l === 0) XP[j] = 99; }
    xg.attributes.position.needsUpdate = xg.attributes.color.needsUpdate = true;
  }

  function resize(cx, cy, rp) {
    const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H;
    const d = H * R / (2 * Math.tan(camera.fov * Math.PI / 360) * rp); camera.position.set(0, d * .17, d); camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(); view = { W, H, cx, cy, f: H / 2 / Math.tan(camera.fov * Math.PI / 360) }; aim(0, true);
  }

  /* ---------- the camera flies to whatever she should press ---------- */
  const ZOOM = { tree: 1.35, cat: 2.7, house: 2, bell: 1.9, vespa: 2.7, snowman: 2.2 }, UP = { tree: .62, cat: .15, bell: 1.5, vespa: .13, snowman: .24 };
  const sized = [snow, flakes, fw, bulbs].map(o => [o.material, o.material.size]).concat([[garM, garM.size]]);
  let view = null, target = null, turn = null; const cam = { k: 1, x: 0, y: 0 }, tv = new THREE.Vector3();
  function spot(t) { const o = hits.find(h => h.userData.key === t.key && (t.i == null || h.userData.i === t.i)); o.getWorldPosition(tv); tv.y += t.key === 'house' ? spec[t.i][2] * .62 : UP[t.key]; return tv; }
  function aim(dt, snap) {
    if (!view) return; const { W, H, cx, cy, f } = view; let k = 1, x = W / 2, y = H / 2;
    if (target) { const v = spot(target).applyMatrix4(camera.matrixWorldInverse); k = ZOOM[target.key]; x = W / 2 + v.x / -v.z * f; y = H / 2 - v.y / -v.z * f; }
    const e = snap ? 1 : 1 - Math.exp(-dt * 3.4); cam.k += (k - cam.k) * e; cam.x += (x - cam.x) * e; cam.y += (y - cam.y) * e;
    camera.setViewOffset(W * cam.k, H * cam.k, cam.x * cam.k - cx, cam.y * cam.k - cy, W, H);
    for (const [m, s] of sized) m.size = s * cam.k;
  }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let px = 0, py = 0, moved = 0, lt = 0, flips = 0, lastDir = 0, lastFlip = 0;
  function pick(x, y) {
    v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, camera); const h = ray.intersectObjects(hits, true)[0]; if (!h) return null;
    let o = h.object; while (o && !o.userData.key) o = o.parent; return o && { key: o.userData.key, i: o.userData.i };
  }
  canvas.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; moved = 0; vyaw = 0; lt = e.timeStamp; flips = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) { if (e.pointerType === 'mouse') canvas.style.cursor = pick(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(8, e.timeStamp - lt) / 1000; px = e.clientX; py = e.clientY; lt = e.timeStamp; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8) { yaw += dx * .008; vyaw = Math.max(-9, Math.min(9, dx * .008 / dt)); const dir = Math.sign(dx); if (Math.abs(dx) > 5 && dir !== lastDir) { flips = e.timeStamp - lastFlip < 350 ? flips + 1 : 0; lastFlip = e.timeStamp; lastDir = dir; if (flips >= 3) { flips = 0; onTap({ key: 'shake' }); } } }
  });
  const up = e => { if (!dragging) return; dragging = false; if (e.timeStamp - lt > 90) vyaw = 0; if (e.type === 'pointerup') { if (moved <= 12) onTap({ ...(pick(e.clientX, e.clientY) || { key: 'next' }), x: e.clientX, y: e.clientY }); else if (moved > 60) onTap({ key: 'drag' }); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  /* ---------- loop ---------- */
  let last = 0, paused = false;
  const frame = t => { requestAnimationFrame(frame); if (paused || document.hidden) { last = t; return; } step(Math.min(.05, (t - last) / 1000)); last = t; renderer.render(scene, camera); };
  requestAnimationFrame(frame);

  const api = {
    resize, step, render: () => renderer.render(scene, camera), pause: v => { paused = v; },
    play(key, i) {
      if (key === 'tree') { treeOn = !treeOn; nightT = treeOn ? 1 : 0; anim.tree = .7; if (treeOn) burst(0, G + 1.34, 0, 40, .8, ['#ffd48a', '#fff']); return treeOn; }
      if (key === 'house') { const h = houses[i]; h.lit = true; return houses.filter(h => h.lit).length; }
      if (key === 'bell') anim.bell = 3; if (key === 'dog') anim.dog = .9; if (key === 'cat') anim.cat = .75; if (key === 'snowman') anim.snowman = 1; if (key === 'vespa') anim.vespa = 2.4;
    },
    shake(p = 1) { energy = Math.min(1.8, energy + 1.3 * p); wob = calm ? 0 : 1; for (let i = 0; i < N * 3; i += 3) { V[i] += rnd(-1, 1) * p; V[i + 1] += rnd(0, 2.2) * p; V[i + 2] += rnd(-1, 1) * p; } },
    party() { party = 6; },
    houseCount: houses.length,
    setFlake(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; flakes.material.map?.dispose(); flakes.material.map = t; flakes.material.needsUpdate = true; flakes.visible = true; },
    photo(w, h, bg) { // a square-on picture of the globe for the postcard
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); target = null; aim(0, true); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
      renderer.render(scene, camera); const k = renderer.domElement.width / innerWidth, { cx, cy, rp } = api.place, sw = rp * 2.36, shh = sw * h / w; x.drawImage(renderer.domElement, (cx - sw / 2) * k, (cy - rp * .06 - shh / 2) * k, sw * k, shh * k, 0, 0, w, h); return c.toDataURL('image/jpeg', .9);
    },
    // turn the town and fly the camera to one thing; null flies back out
    focus(t) { target = t; turn = null; if (t) { turn = 0; if (t.key === 'house') { const a = spec[t.i][0]; turn = (a - Math.sign(a) * 46) * Math.PI / 180; } } },
    point() { if (!target) return null; const v = spot(target).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
    isLit: i => houses[i].lit,
    screenOf(key, up = .15, i) { const o = hits.find(h => h.userData.key === key && (i == null || h.userData.i === i)), v = new THREE.Vector3(); o.getWorldPosition(v); v.y += up; v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
  };
  return api;
}
