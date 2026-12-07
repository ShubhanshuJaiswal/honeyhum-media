// Cast: original recurring family + pup + friendly characters + animals, with a shared pose rig.
import { THREE, M, fabric, skinMat, glossy, GEO, mesh, sph, grp, capsule, lathe, lerp, clamp } from './core.js';

const DARK = 0x1c1a22;
const eyeWhite = M(0xffffff, .2, { physical: true, clearcoat: 1, clearcoatRoughness: .1 });
const pupilM = M(0x0e0b12, .15, { physical: true, clearcoat: 1 });
const shineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
const blushM = new THREE.MeshStandardMaterial({ color: 0xff7f98, roughness: .8, transparent: true, opacity: .55, depthWrite: false });
const eyeCache = new Map();
function eyeMat(iris) {
  if (eyeCache.has(iris)) return eyeCache.get(iris);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 256, col = '#' + iris.toString(16).padStart(6, '0');
  // front of the sphere (+z) sits at u = .5 after the -90deg turn
  const R = 118, gr = g.createRadialGradient(cx, cy - 20, 10, cx, cy, R);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.18, col); gr.addColorStop(.85, col); gr.addColorStop(1, '#1a1020');
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, R, R * 1.0, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#120c16'; g.beginPath(); g.ellipse(cx, cy, R * .55, R * .58, 0, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: .15, clearcoat: 1, clearcoatRoughness: .05 });
  eyeCache.set(iris, m); return m;
}
const mouthIn = M(0x6e1426, .6), tongueM = M(0xff6f87, .5), lipM = M(0x9a2a3a, .5);

// Face: eyes with iris + highlights, brows, blush, nose, mouth rig (open/closed smile).
export function face(head, { r, skin, iris = 0x5a3a22, brow = 0x3a2416, spacing = .36, eyeY = .02, eyeScale = 1, z = .93, nose = true, mouthY = -.36, blush = true }) {
  const f = { eyes: [], brows: [] };
  [-1, 1].forEach(s => {
    const e = grp(head, [s * r * spacing, r * eyeY, r * z]);
    e.rotation.set(-.05, s * Math.asin(Math.min(.9, spacing)) * .8, 0);
    const k = r * .25 * eyeScale;
    mesh(GEO.sph, eyeMat(iris), e, [0, 0, 0], [k, k * 1.15, k * .62]);
    const h1 = mesh(GEO.sph, shineM, e, [k * .3, k * .38, k * .6], k * .17); h1.castShadow = false;
    const h2 = mesh(GEO.sph, shineM, e, [-k * .26, -k * .3, k * .6], k * .08); h2.castShadow = false;
    f.eyes.push(e);
    const b = mesh(capsule(r * .035, r * .16), M(brow, .8), head, [s * r * spacing, r * (eyeY + .34) * eyeScale + r * .04, r * .88], 1, [0, 0, Math.PI / 2 + s * .12]);
    b.castShadow = false; f.brows.push(b);
    if (blush) { const bl = mesh(GEO.sph, blushM, head, [s * r * .55, r * -.2, r * .8], [r * .14, r * .08, r * .05]); bl.castShadow = false; bl.rotation.y = s * .6; }
  });
  if (nose) sph(M(skin, .5), head, [0, r * -.12, r * .98], r * .085, [1.1, .9, .8]);
  const mo = grp(head, [0, r * mouthY, r * .93]); mo.rotation.x = .25;
  const inner = grp(mo); const sc = r;
  sph(mouthIn, inner, [0, 0, 0], sc * .17, [1, .9, .45]);
  sph(tongueM, inner, [0, -sc * .07, sc * .03], sc * .1, [1, .5, .5]);
  const smile = mesh(new THREE.TorusGeometry(sc * .13, sc * .022, 8, 24, Math.PI), lipM, mo, [0, sc * .05, sc * .02], 1, [0, 0, Math.PI]);
  smile.castShadow = false;
  f.mouth = { mo, inner, smile };
  f.setMouth = (o) => { inner.scale.set(.75 + .35 * o, .12 + 1.05 * o, 1); inner.visible = o > .04; smile.visible = o < .3; smile.scale.setScalar(1 - o); };
  f.setBlink = (v) => f.eyes.forEach(e => e.scale.y = v);
  f.setMouth(0);
  return f;
}

// ---------- humans ----------
const HAIR = {
  tuft(h, r, m) { sph(m, h, [0, r * .35, -r * .1], r * .93, [1, .78, .95]); const c = mesh(new THREE.TorusGeometry(r * .16, r * .06, 10, 24, Math.PI * 1.4), m, h, [0, r * 1.02, r * .05], 1, [0, Math.PI / 2, .3]); },
  pigtails(h, r, m, acc) {
    sph(m, h, [0, r * .3, -r * .12], r * 1.0, [1.02, .82, 1]); sph(m, h, [0, r * .62, r * .42], r * .45, [1.4, .4, .6]);
    [-1, 1].forEach(s => { sph(m, h, [s * r * 1.02, r * .05, -r * .25], r * .3, [.9, 1.1, .9]); sph(m, h, [s * r * 1.12, -r * .32, -r * .3], r * .24, [.9, 1.2, .9]);
      sph(M(acc, .4), h, [s * r * .9, r * .28, -r * .2], r * .12); });
  },
  bob(h, r, m) { sph(m, h, [0, r * .2, -r * .15], r * 1.06, [1.04, .95, 1]); sph(m, h, [0, r * .58, r * .45], r * .5, [1.5, .45, .6]); },
  bun(h, r, m, acc) { sph(m, h, [0, r * .28, -r * .1], r * 1.0, [1.02, .85, 1]); sph(m, h, [0, r * .95, -r * .45], r * .38); sph(M(acc, .4), h, [0, r * .82, -r * .2], r * .1, [2.2, .5, .6]); },
  short(h, r, m) { sph(m, h, [0, r * .32, -r * .1], r * .98, [1.02, .8, 1]); sph(m, h, [0, r * .7, r * .38], r * .42, [1.6, .5, .6]); },
  curly(h, r, m) { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .25 + .6 * ((i * 7) % 10) / 10; const rr = r * (1.0 - .15 * y);
    sph(m, h, [Math.cos(a) * rr * .75, r * y, Math.sin(a) * rr * .7 - r * .15], r * .3); } sph(m, h, [0, r * .3, -r * .1], r * .95, [1, .85, 1]); },
  cap(h, r, m, acc) { sph(M(acc, .6), h, [0, r * .32, -r * .05], r * 1.0, [1.03, .82, 1.03]); mesh(GEO.cyl, M(acc, .6), h, [0, r * .32, r * .85], [r * .55, r * .04, r * .45]); },
};

export function person(o) {
  const H = o.height, hr = o.headR, legL = H * o.legFrac;
  const root = grp(null), body = grp(root), hips = grp(body, [0, legL, 0]);
  const torsoH = H - legL - hr * 1.75, tw = o.width ?? hr * .95;
  const top = fabric(o.top), bottom = fabric(o.bottom ?? o.top), skin = skinMat(o.skin), shoe = glossy(o.shoes ?? 0xffffff);
  // legs
  const legs = [-1, 1].map(s => {
    const g = grp(hips, [s * tw * .42, 0, 0]);
    const lm = o.outfit === 'dress' ? skin : bottom;
    mesh(capsule(tw * .3, legL * .72), lm, g, [0, -legL * .48, 0]);
    if (o.outfit === 'shorts') mesh(capsule(tw * .25, legL * .3), skin, g, [0, -legL * .72, 0]);
    sph(shoe, g, [0, -legL + tw * .14, tw * .12], tw * .3, [1, .62, 1.35]);
    return g;
  });
  if (o.outfit !== 'dress') mesh(lathe([[0, -legL * .3], [tw * .82, -legL * .3], [tw * .98, -legL * .05], [tw * .92, .05], [0, .05]]), bottom, hips, [0, 0, 0], [1, 1, .82]);
  // torso (pear-shaped lathe) + skirt
  const torso = grp(hips);
  const prof = [[0, -.02], [tw * .92, 0], [tw * 1.0, torsoH * .25], [tw * .9, torsoH * .7], [tw * .62, torsoH * .95], [tw * .28, torsoH * 1.04], [0, torsoH * 1.05]];
  mesh(lathe(prof), top, torso, [0, 0, 0], [1, 1, .82]);
  if (o.outfit === 'dress') mesh(lathe([[tw * .7, torsoH * .35], [tw * 1.05, 0], [tw * 1.45, -legL * .42], [0, -legL * .42]].reverse().map(([x, y]) => [x, y])), top, torso, [0, 0, 0], [1, 1, .85]);
  if (o.outfit === 'overalls') mesh(lathe([[0, -.02], [tw * .96, 0], [tw * 1.03, torsoH * .5], [0, torsoH * .5]]), bottom, torso, [0, 0, 0], [1.01, 1, .84]);
  if (o.collar) mesh(new THREE.TorusGeometry(tw * .33, tw * .07, 8, 24), M(o.collar, .7), torso, [0, torsoH * 1.0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  // arms: shoulder -> elbow -> hand
  const armLen = torsoH * .55 + hr * .2;
  const arms = [1, -1].map(s => {
    const sh = grp(torso, [s * tw * .92, torsoH * .86, 0]);
    mesh(capsule(tw * .2, armLen * .4), top, sh, [0, -armLen * .27, 0]);
    const el = grp(sh, [0, -armLen * .5, 0]);
    mesh(capsule(tw * .18, armLen * .38), o.sleeves === 'long' ? top : skin, el, [0, -armLen * .22, 0]);
    sph(skin, el, [0, -armLen * .5, 0], tw * .22, [1, 1.05, .85]);
    sph(skin, el, [-s * tw * .14, -armLen * .43, tw * .08], tw * .09);
    return { sh, el };
  });
  // head
  const neck = grp(torso, [0, torsoH * 1.02, 0]);
  const head = grp(neck, [0, hr * .88, 0]);
  sph(skin, head, [0, 0, 0], hr, [1, .96, .95]);
  sph(skin, head, [0, -hr * .32, hr * .12], hr * .78, [1.05, .7, .95]);  // chubby cheeks/jaw
  [-1, 1].forEach(s => sph(skin, head, [s * hr * .97, -hr * .02, 0], hr * .17, [.6, 1, .8]));
  HAIR[o.hair](head, hr, fabric(o.hairColor), o.acc ?? 0xff5c8a);
  const f = face(head, { r: hr, skin: o.skinDark ?? o.skin, iris: o.iris, brow: o.hairColor, eyeScale: o.eyeScale ?? 1 });
  root.traverse(m => { if (m.isMesh) { m.castShadow = m.castShadow !== false; } });
  const C = { kind: 'person', name: o.name, root, body, hips, torso, head, neck, legs, arms, face: f, H, hr, legL, armLen, base: legL, seed: o.seed ?? 1 };
  return C;
}

// ---------- pup ----------
export function pup(o = {}) {
  const c1 = fabric(o.coat ?? 0xd9a066), c2 = fabric(o.patch ?? 0xfff3e0), ear = fabric(o.ear ?? 0x8a5a33);
  const root = grp(null), body = grp(root);
  const hips = grp(body, [0, .32, 0]);
  mesh(capsule(.2, .32), c1, hips, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
  sph(c2, hips, [0, -.06, .12], .16, [1, .9, 1.3]);
  const legs = [[.12, .18], [-.12, .18], [.12, -.18], [-.12, -.18]].map(([x, z]) => { const g = grp(hips, [x, -.05, z]);
    mesh(capsule(.06, .16), c1, g, [0, -.12, 0]); sph(c2, g, [0, -.24, .03], .075, [1, .7, 1.3]); return g; });
  const tail = grp(hips, [0, .08, -.34]); mesh(capsule(.04, .18), c1, tail, [0, .1, -.04], 1, [-.6, 0, 0]);
  const neck = grp(hips, [0, .12, .28]); const head = grp(neck, [0, .14, .05]);
  sph(c1, head, [0, 0, 0], .22); sph(c2, head, [0, -.07, .16], .13, [1.15, .85, 1]);
  sph(M(0x1a1416, .2, { physical: true, clearcoat: 1 }), head, [0, -.02, .3], .045, [1.2, .9, 1]);
  const ears = [-1, 1].map(s => { const g = grp(head, [s * .17, .1, -.02]); mesh(GEO.sph, ear, g, [s * .05, -.12, 0], [.07, .16, .1], [0, 0, s * .2]); return g; });
  const f = face(head, { r: .22, skin: 0xd9a066, iris: 0x3a2a1a, brow: 0x5a3a22, spacing: .4, eyeY: .18, z: .86, mouthY: -.5, eyeScale: 1.05, nose: false });
  return { kind: 'pup', name: 'pup', root, body, hips, head, neck, legs, tail, ears, face: f, H: .7, hr: .22, base: .32, seed: 5 };
}

// ---------- friendly star / sun / moon characters ----------
export function starChar(o = {}) {
  const root = grp(null), body = grp(root), core = grp(body, [0, 0, 0]);
  const s = new THREE.Shape(); const R = .55, r = .26;
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelThickness: .1, bevelSize: .08, bevelSegments: 6, curveSegments: 6 });
  g.translate(0, 0, -.06);
  const mat = M(o.color ?? 0xffd23f, .3, { physical: true, clearcoat: 1, emissive: o.color ?? 0xffc21f, emissiveIntensity: .35 });
  mesh(g, mat, core);
  const head = grp(core, [0, 0, .02]);
  const f = face(head, { r: .3, skin: 0xffd23f, iris: 0x2a5bd7, brow: 0x9a6a00, spacing: .38, eyeY: .2, z: .62, mouthY: -.2, blush: true, nose: false });
  const glow = new THREE.PointLight(0xffe08a, 0, 6, 1.6); core.add(glow);
  return { kind: 'star', name: 'star', root, body, core, head, face: f, glow, H: 1.1, hr: .3, base: 0, seed: 9, mat };
}

// ---------- animals (generic quadruped with a face) ----------
const ANIMAL = {
  sheep: { coat: 0xf6f2ea, face: 0x3b3340, wool: true, ears: 'side' }, blacksheep: { coat: 0x3a3a4a, face: 0xf1d9c4, wool: true, ears: 'side' },
  cow: { coat: 0xffffff, face: 0xffffff, spots: 0x2a2226, snout: 0xffb3b8, ears: 'side', horns: true },
  pig: { coat: 0xffb3c4, face: 0xffb3c4, snout: 0xff8fa8, ears: 'up' }, duck: { bird: true, coat: 0xfff0a0, bill: 0xff9a1f },
  chick: { bird: true, coat: 0xffe14d, bill: 0xff9a1f, small: true }, cat: { coat: 0xffa94d, face: 0xffa94d, ears: 'cat' },
  bunny: { coat: 0xf3ecf3, face: 0xf3ecf3, ears: 'long' }, frog: { coat: 0x5ccf4a, face: 0x5ccf4a, frog: true },
  horse: { coat: 0xb07a4a, face: 0xb07a4a, snout: 0xd9b08a, ears: 'up', mane: 0x5a3a22 },
};
export function animal(type) {
  const A = ANIMAL[type]; const root = grp(null), body = grp(root);
  const coat = fabric(A.coat);
  if (A.bird) {
    const s = A.small ? .55 : 1; const hips = grp(body, [0, .32 * s, 0]);
    sph(coat, hips, [0, 0, 0], .3 * s, [1, .95, 1.15]); sph(coat, hips, [0, .08 * s, -.32 * s], .1 * s, [1, .6, 1.4]);
    [-1, 1].forEach(k => sph(coat, hips, [k * .28 * s, 0, -.03], .16 * s, [.4, .7, 1]));
    const legs = [-1, 1].map(k => { const g = grp(hips, [k * .1 * s, -.22 * s, 0]); mesh(GEO.cyl, M(A.bill, .5), g, [0, -.04 * s, 0], [.025 * s, .12 * s, .025 * s]); sph(M(A.bill, .5), g, [0, -.1 * s, .05 * s], .07 * s, [1, .3, 1.4]); return g; });
    const head = grp(hips, [0, .3 * s, .12 * s]); sph(coat, head, [0, 0, 0], .22 * s);
    sph(glossy(A.bill), head, [0, -.05 * s, .2 * s], .1 * s, [1.3, .45, 1.1]);
    const f = face(head, { r: .22 * s, skin: A.coat, iris: 0x2a1a10, brow: 0xc9a000, spacing: .42, eyeY: .2, z: .8, mouthY: -.6, blush: true, nose: false });
    f.mouth.mo.visible = false;
    return { kind: 'animal', type, root, body, hips, head, legs, face: f, H: .8 * s, hr: .22 * s, base: .32 * s, seed: 3 };
  }
  const hips = grp(body, [0, .55, 0]);
  if (A.wool) { sph(coat, hips, [0, 0, 0], .5, [1, .85, 1.2]); for (let i = 0; i < 22; i++) { const a = i * 2.39, y = Math.cos(i * 1.7) * .32, rr = Math.sqrt(1 - (y / .45) ** 2);
      sph(coat, hips, [Math.cos(a) * .42 * rr, y, Math.sin(a) * .55 * rr], .2); } }
  else { mesh(capsule(.36, .42), coat, hips, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
    if (A.spots) [[.2, .15, .1], [-.25, .05, -.2], [.1, .2, -.3]].forEach(p => sph(M(A.spots, .7), hips, p.map(x => x * 1.3), .16, [1, .8, .3])); }
  const legC = fabric(A.wool ? 0x2e2a33 : A.coat);
  const legs = [[.22, .3], [-.22, .3], [.22, -.3], [-.22, -.3]].map(([x, z]) => { const g = grp(hips, [x, -.2, z]); mesh(capsule(.09, .28), legC, g, [0, -.2, 0]); sph(M(0x2b2326, .5), g, [0, -.36, .02], .1, [1, .55, 1.2]); return g; });
  const tail = grp(hips, [0, .1, -.6]); sph(coat, tail, [0, 0, 0], .09);
  const neck = grp(hips, [0, .25, .48]); const head = grp(neck, [0, .2, .1]);
  const fm = fabric(A.face);
  sph(fm, head, [0, 0, 0], .32, [1, .95, .95]);
  if (A.snout) sph(M(A.snout, .5), head, [0, -.1, .27], .16, [1.2, .8, .7]);
  if (A.wool) [[0, .3, -.05], [.12, .27, .05], [-.12, .27, .05]].forEach(p => sph(coat, head, p, .13));
  if (A.horns) [-1, 1].forEach(s => mesh(new THREE.ConeGeometry(.05, .16, 12), M(0xf5e6c8, .5), head, [s * .2, .3, -.05], 1, [0, 0, -s * .5]));
  if (A.mane) for (let i = 0; i < 5; i++) sph(fabric(A.mane), neck, [0, .1 + i * .06, -.12 + i * .03], .09);
  const ears = [-1, 1].map(s => { const g = grp(head, [s * .27, .15, -.05]);
    if (A.ears === 'long') mesh(GEO.sph, fm, g, [0, .25, 0], [.07, .25, .05]);
    else if (A.ears === 'up' || A.ears === 'cat') mesh(new THREE.ConeGeometry(.09, .18, 12), fm, g, [0, .08, 0], 1, [0, 0, -s * .3]);
    else mesh(GEO.sph, A.wool ? M(A.face, .6) : fm, g, [s * .08, 0, 0], [.14, .06, .08], [0, 0, s * .3]);
    return g; });
  const f = face(head, { r: .32, skin: A.face, iris: 0x2a1a10, brow: 0x3a2a20, spacing: .36, eyeY: .12, z: .85, mouthY: A.snout ? -.6 : -.42, nose: !A.snout });
  return { kind: 'animal', type, root, body, hips, head, neck, legs, tail, ears, face: f, H: 1.3, hr: .32, base: .55, seed: 4 };
}

// ---------- the family (original characters) ----------
export function makeFamily(cfg) {
  const C = cfg.cast;
  return {
    baby: person({ name: C.baby.name, height: .92, headR: .25, legFrac: .27, width: .24, skin: 0xffd7b5, skinDark: 0xf2bf9a, top: 0x6ec6ff, bottom: 0xffffff, outfit: 'shorts', hair: 'tuft', hairColor: 0xb8743a, iris: 0x5b8fd6, shoes: 0xff7a59, collar: 0xffffff, seed: 1 }),
    sis: person({ name: C.sis.name, height: 1.22, headR: .25, legFrac: .33, width: .22, skin: 0xc68e62, skinDark: 0xb07a52, top: 0xff8ab8, bottom: 0xffffff, outfit: 'dress', hair: 'pigtails', hairColor: 0x2a1a12, acc: 0xffd23f, iris: 0x4a2c18, shoes: 0xffd23f, seed: 2 }),
    mom: person({ name: C.mom.name, height: 1.72, headR: .26, legFrac: .42, width: .3, skin: 0xffd7b5, skinDark: 0xf2bf9a, top: 0xffc94d, bottom: 0x4f7fe0, outfit: 'pants', hair: 'bob', hairColor: 0xb8743a, iris: 0x3a7a4a, shoes: 0xffffff, sleeves: 'short', seed: 3 }),
    dad: person({ name: C.dad.name, height: 1.86, headR: .26, legFrac: .43, width: .34, skin: 0xc68e62, skinDark: 0xb07a52, top: 0x4fc08d, bottom: 0x3a4a6a, outfit: 'pants', hair: 'short', hairColor: 0x2a1a12, iris: 0x4a2c18, shoes: 0x3a2a22, seed: 4 }),
    pup: pup(),
  };
}

// ---------- pose rig ----------
export function applyPose(c, p, t) {
  c.body.rotation.set(p.lean || 0, p.yaw || 0, p.sway || 0);
  c.body.position.y = (p.bounce || 0) + (p.lift || 0);
  if (c.kind === 'person') {
    c.arms[0].sh.rotation.set(-(p.lfwd || 0), 0, (p.lraise ?? .12));
    c.arms[1].sh.rotation.set(-(p.rfwd || 0), 0, -(p.rraise ?? .12));
    c.arms[0].el.rotation.set(-(p.lbend || .15), 0, 0); c.arms[1].el.rotation.set(-(p.rbend || .15), 0, 0);
    c.legs[0].rotation.x = -(p.lleg || 0); c.legs[1].rotation.x = -(p.rleg || 0);
    c.torso.rotation.set(p.tlean || 0, p.twist || 0, p.tsway || 0);
    c.head.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
    c.face.brows.forEach((b, i) => { b.position.y = c.hr * (.36 + (p.brow || 0) * .08); });
  } else if (c.kind === 'pup' || c.kind === 'animal') {
    if (c.head) c.head.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
    if (c.tail) c.tail.rotation.y = Math.sin(t * 14) * .6 * (p.wag ?? 1);
    if (c.legs) c.legs.forEach((l, i) => l.rotation.x = (p.step || 0) * (i % 2 ? 1 : -1) * (i < 2 ? 1 : -1));
    if (c.ears) c.ears.forEach((e, i) => e.rotation.z = (p.ear || 0) * (i ? 1 : -1));
  } else if (c.kind === 'star') {
    c.core.rotation.set(0, p.yaw2 || 0, p.sway || 0);
    c.core.scale.setScalar(1 + (p.pulse || 0));
    c.glow.intensity = p.glow ?? 1.5;
    c.mat.emissiveIntensity = .3 + .5 * (p.glowAmt ?? 0);
  }
  c.face.setMouth(clamp(p.mouth || 0));
  c.face.setBlink(p.blink ?? 1);
}
