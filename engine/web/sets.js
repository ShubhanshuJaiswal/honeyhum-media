// Sets: each returns {group, anchors, layout, cams, light(), update(t)}.
import { THREE, scene, sun, hemi, M, fabric, glossy, GEO, mesh, sph, grp, rnd, reseed, roundBox, lathe, skyTexture, clamp } from './core.js';

function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const planks = (base, line) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${.03 + (i % 3) * .02})`; g.fillRect(0, i * 64, w, 64); g.fillStyle = line; g.fillRect(0, i * 64, w, 3);
    g.fillRect((i * 173) % w, i * 64, 3, 64); } }, [4, 4]);
const wallpaper = (base, dot) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = dot;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + (y % 2) * 32 + 16, cy = y * 64 + 32; star2d(g, cx, cy, 9, 4); } }, [6, 3]);
function star2d(g, cx, cy, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); }

function starShape(R = .5, r = .22, depth = .1) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * .6, bevelSize: depth * .5, bevelSegments: 3 });
}
function tree(par, x, z, s = 1, kind = 0) {
  const g = grp(par, [x, 0, z]); g.scale.setScalar(s);
  mesh(new THREE.CylinderGeometry(.18, .28, 1.8, 14), M(0x8a5a33, .9), g, [0, .9, 0]);
  const lm = [fabric(0x3fae4a), fabric(0x58c24f), fabric(0x2f9a45)][kind % 3];
  if (kind % 2) { [[0, 2.2, 0, 1.2], [.7, 1.9, .2, .8], [-.7, 2, -.1, .85], [0, 2.9, 0, .8]].forEach(([a, b, c, r]) => sph(lm, g, [a, b, c], r)); }
  else { for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.1 - i * .25, 1.2, 20), lm, g, [0, 1.8 + i * .6, 0]); }
  return g;
}
function cloud(par, p, s = 1, mat) { const g = grp(par, p); g.scale.setScalar(s); const m = mat ?? M(0xffffff, .9, { emissive: 0xffffff, emissiveIntensity: .15 });
  [[0, 0, 0, 1], [1.1, -.15, 0, .75], [-1.1, -.15, 0, .8], [.5, .45, 0, .7], [-.5, .4, .1, .65]].forEach(([x, y, z, r]) => { const m2 = sph(m, g, [x, y, z], r); m2.castShadow = false; });
  return g; }
function flowers(par, n, area, avoid = []) {
  const cols = [0xff6fa8, 0xffd23f, 0xffffff, 0xb07cff, 0xff8a3d];
  cols.forEach(c => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 10, 8), M(c, .5), n); const mt = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { let x, z, ok; do { x = area[0] + rnd() * (area[1] - area[0]); z = area[2] + rnd() * (area[3] - area[2]); ok = avoid.every(([ax, az, r]) => Math.hypot(x - ax, z - az) > r); } while (!ok);
      mt.makeTranslation(x, .06, z); im.setMatrixAt(i, mt); } par.add(im); }); }
function grassGround(par, size = 120, flatR = 14, c1 = 0x7ccf4a, c2 = 0x5db33a) {
  const g = new THREE.PlaneGeometry(size, size, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const col = []; const a = new THREE.Color(c1), b = new THREE.Color(c2), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z + 4);
    p.setY(i, clamp((r - flatR) / 20) * (3 + 2 * Math.sin(x * .08) + 2 * Math.cos(z * .1 + 1)));
    t.copy(a).lerp(b, .5 + .5 * Math.sin(x * .35 + z * .2) * Math.cos(z * .3)); col.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; par.add(m); return m;
}

const LIGHT = {
  day(set) { scene.background = skyTexture('#3d9cf5', '#8fd0ff', '#e3f6ff'); scene.fog = new THREE.Fog(0xd6efff, 30, 110);
    hemi.color.set(0xdff0ff); hemi.groundColor.set(0x8fbf6a); hemi.intensity = .95; sun.color.set(0xfff1dc); sun.intensity = 2.5; sun.position.set(8, 16, 10); scene.environmentIntensity = .4; },
  night(set) { scene.background = skyTexture('#0b1240', '#26307a', '#4a4aa0'); scene.fog = new THREE.Fog(0x2a2f6a, 30, 110);
    hemi.color.set(0x8fa0ff); hemi.groundColor.set(0x3a2f5a); hemi.intensity = .55; sun.color.set(0xaab8ff); sun.intensity = 1.1; sun.position.set(-6, 14, 8); scene.environmentIntensity = .22; },
  indoorNight(set) { scene.background = new THREE.Color(0x1a1840); scene.fog = null;
    hemi.color.set(0xb8b0ff); hemi.groundColor.set(0x6a4a6a); hemi.intensity = .55; sun.color.set(0x9fb0ff); sun.intensity = .9; sun.position.set(-5, 9, 6); scene.environmentIntensity = .3; },
  indoorDay(set) { scene.background = new THREE.Color(0xdff3ff); scene.fog = null;
    hemi.color.set(0xffffff); hemi.groundColor.set(0xc9a882); hemi.intensity = 1.0; sun.color.set(0xfff2dd); sun.intensity = 2.0; sun.position.set(-5, 10, 8); scene.environmentIntensity = .45; },
};

export const SETS = {
  bedroom(time = 'night') {
    reseed(11); const G = grp(scene);
    const W = 13, D = 7, Hh = 6.5;
    mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: planks('#d9a46a', '#b98550'), roughness: .7 }), G, [0, 0, 0], 1, [-Math.PI / 2, 0, 0]);
    const wall = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: wallpaper(time === 'night' ? '#8fb3ff' : '#bfe0ff', time === 'night' ? '#ffe9a8' : '#ffffff'), roughness: .9 });
    mesh(new THREE.PlaneGeometry(W, Hh), wall, G, [0, Hh / 2, -D / 2]);
    mesh(new THREE.PlaneGeometry(D + 10, Hh), wall, G, [-W / 2, Hh / 2, 5 - D / 2 + 1.5], 1, [0, Math.PI / 2, 0]);
    mesh(new THREE.PlaneGeometry(D + 10, Hh), wall, G, [W / 2, Hh / 2, 5 - D / 2 + 1.5], 1, [0, -Math.PI / 2, 0]);
    mesh(GEO.box, M(0xffffff, .6), G, [0, .1, -D / 2 + .03], [W, .2, .06]);
    mesh(new THREE.PlaneGeometry(W, D + 10), M(0xfff6e8, .9), G, [0, Hh, 0], 1, [Math.PI / 2, 0, 0]).castShadow = false;
    mesh(new THREE.PlaneGeometry(W, D + 10), new THREE.MeshStandardMaterial({ map: planks('#d9a46a', '#b98550'), roughness: .7 }), G, [0, -.001, 5], 1, [-Math.PI / 2, 0, 0]);
    // window with night sky + moon
    const win = grp(G, [-1.6, 2.3, -D / 2 + .02]);
    mesh(roundBox(2.2, 1.7, .12, .12), M(0xffffff, .5), win, [0, 0, 0]);
    const skyM = new THREE.MeshBasicMaterial({ map: canvasTex(256, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, time === 'night' ? '#0b1240' : '#59b4ff'); gr.addColorStop(1, time === 'night' ? '#3a3a90' : '#c9ecff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (time === 'night') { g.fillStyle = '#fff6c0'; for (let i = 0; i < 30; i++) { g.globalAlpha = .4 + rnd() * .6; g.fillRect(rnd() * w, rnd() * h * .8, 2, 2); } g.globalAlpha = 1; } }) });
    mesh(new THREE.PlaneGeometry(1.9, 1.4), skyM, win, [0, 0, .07]).castShadow = false;
    mesh(GEO.box, M(0xffffff, .5), win, [0, 0, .1], [.07, 1.45, .05]); mesh(GEO.box, M(0xffffff, .5), win, [0, 0, .1], [1.95, .07, .05]);
    if (time === 'night') { const moon = sph(M(0xfff3b0, .5, { emissive: 0xffe58a, emissiveIntensity: .9 }), win, [.5, .3, .12], .22); moon.castShadow = false; }
    [-1, 1].forEach(s => mesh(GEO.box, fabric(0xff9ec4), win, [s * 1.25, -.05, .2], [.35, 1.9, .08]));
    // bed
    const bed = grp(G, [2.2, 0, -2.2]);
    mesh(roundBox(2.2, .45, 1.4, .12), M(0xffffff, .5), bed, [0, .45, 0]);
    mesh(roundBox(2.1, .25, 1.35, .12), fabric(0x7fb8ff), bed, [0, .78, .02]);
    mesh(roundBox(.6, .2, .9, .1), fabric(0xffffff), bed, [-.65, .95, 0]);
    mesh(roundBox(.25, 1.3, 1.4, .1), M(0xffd27a, .5), bed, [-1.15, .65, 0]); mesh(roundBox(.25, .9, 1.4, .1), M(0xffd27a, .5), bed, [1.15, .45, 0]);
    [[-1, -.6], [1, -.6], [-1, .6], [1, .6]].forEach(([x, z]) => mesh(GEO.cyl, M(0xffd27a, .5), bed, [x, .12, z], [.06, .24, .06]));
    // rug, toys, shelf, lamp
    mesh(new THREE.CircleGeometry(1.8, 48), fabric(0xffb3d1), G, [0, .012, .6], 1, [-Math.PI / 2, 0, 0]);
    mesh(new THREE.RingGeometry(1.3, 1.5, 48), fabric(0xffffff), G, [0, .015, .6], 1, [-Math.PI / 2, 0, 0]);
    [[0xff5a5a, 'A'], [0x3dbb4a, 'B'], [0x2f7cf6, 'C']].forEach(([c], i) => { const b = mesh(roundBox(.3, .3, .3, .05), glossy(c), G, [-2.6 + i * .34, .15, 1.6 - i * .1], 1, [0, i * .4, 0]); });
    const ted = grp(G, [3.4, 0, 0.6]); const tm = fabric(0xc98a4a); sph(tm, ted, [0, .28, 0], .26); sph(tm, ted, [0, .62, 0], .2); [-1, 1].forEach(s => { sph(tm, ted, [s * .14, .78, 0], .07); sph(tm, ted, [s * .24, .3, .1], .09); }); sph(fabric(0xf1d1a8), ted, [0, .58, .17], .08); sph(M(0x1a1416, .2), ted, [-.07, .66, .17], .025); sph(M(0x1a1416, .2), ted, [.07, .66, .17], .025); ted.rotation.y = -.6;
    const shelf = grp(G, [-4.2, 0, -1]); mesh(roundBox(.5, 1.6, 1.6, .05), M(0xffffff, .6), shelf, [0, .8, 0]);
    for (let i = 0; i < 7; i++) mesh(GEO.box, M([0xff5a5a, 0xffd23f, 0x3dbb4a, 0x2f7cf6, 0x9b6bff][i % 5], .6), shelf, [.1, 1.32, -.6 + i * .18], [.3, .38, .12]);
    const lampP = grp(G, [3.6, 0, -2.6]); mesh(GEO.cyl, M(0xffffff, .5), lampP, [0, .45, 0], [.05, .9, .05]);
    const shade = mesh(new THREE.ConeGeometry(.35, .4, 24, 1, true), M(0xfff1c4, .6, { emissive: 0xffd27a, emissiveIntensity: time === 'night' ? 1.2 : .2, side: THREE.DoubleSide }), lampP, [0, 1.0, 0]); shade.castShadow = false;
    const warm = new THREE.PointLight(0xffc27a, time === 'night' ? 6 : 0, 9, 1.5); warm.position.set(3.4, 1.4, -2.2); G.add(warm);
    const stars = []; if (time === 'night') for (let i = 0; i < 10; i++) { const s = mesh(starShape(.12, .055, .02), M(0xfff0a0, .4, { emissive: 0xffe066, emissiveIntensity: 1 }), G, [-3.5 + i * .8, 3.3 + Math.sin(i * 2) * .3, -D / 2 + .06], 1); s.castShadow = false; stars.push(s); }
    return { group: G, light: () => (time === 'night' ? LIGHT.indoorNight : LIGHT.indoorDay)(),
      anchors: { center: [0, .8, 0], bed: [2.2, -1.2, -.3], rug: [0, .6, 0], window: [-1.6, -2.4, 0], left: [-1.6, .6, .3], right: [1.6, .6, -.3] },
      layout: { baby: [0, .7, 0], sis: [1.25, .45, -.25], mom: [-1.3, .2, .3], dad: [-2.5, -.3, .4], pup: [1.7, 1.1, -.5], star: [-1.6, 3.0, -3.0, 0, 'float'] },
      cams: { window: { p0: [1.2, 1.7, 4.2], p1: [.7, 1.8, 3.4], l0: [-1.2, 1.9, -3.4], l1: [-1.5, 2.2, -3.4] }, wide: { p0: [0, 1.6, 6.3], p1: [0, 1.4, 5.4], l0: [0, .9, -.6], l1: [0, .9, -.6] } },
      bounds: 3.2,
      update(t) { stars.forEach((s, i) => s.material.emissiveIntensity = .6 + .5 * Math.sin(t * 3 + i)); },
    };
  },

  sky() {
    reseed(21); const G = grp(scene);
    const cm = M(0xf4f0ff, .9, { emissive: 0xb8b0ff, emissiveIntensity: .25 });
    const plats = [[0, -1.3, 0, 1.8], [-3.2, -1.2, -1.2, 1.5], [3.0, -1.2, -1.0, 1.5], [-1.2, -.8, -6, 1.4], [5.6, .6, -7, 1.6], [-6, 1, -8, 1.3]];
    plats.forEach(([x, y, z, s]) => cloud(G, [x, y, z], s, cm));
    const moon = grp(G, [-6, 6, -16]); sph(M(0xfff3b0, .6, { emissive: 0xffe58a, emissiveIntensity: .7 }), moon, [0, 0, 0], 2.2); sph(M(0x1a1416, .3), moon, [-.6, .3, 2.05], .14); sph(M(0x1a1416, .3), moon, [.6, .3, 2.05], .14);
    mesh(new THREE.TorusGeometry(.5, .07, 8, 20, Math.PI), M(0x8a5a20, .5), moon, [0, -.3, 2.0], 1, [0, 0, Math.PI]);
    const sg = new THREE.SphereGeometry(.05, 8, 6); const N = 400;
    const im = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), N); const mt = new THREE.Matrix4(); const phase = [];
    for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, e = .05 + rnd() * 1.2, r = 30 + rnd() * 20; mt.makeTranslation(Math.cos(a) * r * Math.cos(e), Math.sin(e) * r - 3, Math.sin(a) * r * Math.cos(e) - 10); im.setMatrixAt(i, mt); phase.push(rnd() * 6); }
    G.add(im);
    const bigStars = []; for (let i = 0; i < 14; i++) { const s = mesh(starShape(.35, .15, .06), M(0xffe680, .4, { emissive: 0xffd24a, emissiveIntensity: .9 }), G, [-9 + rnd() * 18, 2 + rnd() * 6, -8 - rnd() * 8], .8 + rnd() * .8); s.castShadow = false; s.userData.ph = rnd() * 6; bigStars.push(s); }
    return { group: G, light: () => { LIGHT.night(); scene.fog = new THREE.Fog(0x2a2f6a, 25, 70); },
      anchors: { center: [0, 0, 0] },
      layout: { baby: [-.6, .42, .3, .15], sis: [.6, .42, .2, -.15], mom: [-3.2, .25, -1.0, .35], dad: [3.0, .25, -.8, -.35], pup: [.9, .42, .9, -.3], star: [0, 2.3, -.9, 0, 'float'] },
      cams: { wide: { p0: [0, 2.2, 8.5], p1: [0, 1.8, 7.2], l0: [0, 1.0, -1], l1: [0, 1.1, -1] }, star: { p0: [.9, 2.3, 2.6], p1: [.6, 2.4, 2.0], l0: [0, 2.3, -.8], l1: [0, 2.4, -.8] },
              fly: { p0: [-4, 2.5, 6], p1: [4, 3.2, 5], l0: [0, 1.2, 0], l1: [0, 1.6, -1] } },
      bounds: 4,
      update(t) { bigStars.forEach(s => { s.rotation.z = Math.sin(t * 1.5 + s.userData.ph) * .3; s.material.emissiveIntensity = .7 + .4 * Math.sin(t * 3 + s.userData.ph); }); },
    };
  },

  park(time = 'day') {
    reseed(31); const G = grp(scene);
    grassGround(G);
    [[-9, -9, 1.3, 1], [-12, -3, 1.4, 0], [9, -10, 1.2, 1], [12, -4, 1.5, 0], [-4, -15, 1.3, 1], [5, -16, 1.4, 0], [-15, -12, 1.2, 1], [16, -13, 1.1, 1]].forEach(a => tree(G, ...a));
    flowers(G, 30, [-12, 12, -10, 6], [[0, 0, 3.5]]);
    // slide
    const sl = grp(G, [-4.5, 0, -3.5]); sl.rotation.y = .5;
    mesh(roundBox(1.2, .12, 1.2, .05), glossy(0xffd23f), sl, [0, 1.8, 0]);
    [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].forEach(([x, z]) => mesh(GEO.cyl, glossy(0x2f7cf6), sl, [x, .9, z], [.07, 1.8, .07]));
    const ramp = mesh(roundBox(.9, .08, 2.6, .04), glossy(0xff5a5a), sl, [0, 1.0, 1.65], 1, [.62, 0, 0]);
    for (let i = 0; i < 5; i++) mesh(GEO.cyl, glossy(0x3dbb4a), sl, [0, .3 + i * .35, -.62], [.04, 1, .04], [0, 0, Math.PI / 2]);
    // swings
    const sw = grp(G, [4.8, 0, -3.8]); sw.rotation.y = -.4; const frame = glossy(0x9b6bff);
    [-1.3, 1.3].forEach(x => { mesh(GEO.cyl, frame, sw, [x, 1.2, -.4], [.07, 2.5, .07], [.17, 0, 0]); mesh(GEO.cyl, frame, sw, [x, 1.2, .4], [.07, 2.5, .07], [-.17, 0, 0]); });
    mesh(GEO.cyl, frame, sw, [0, 2.4, 0], [.07, 2.8, .07], [0, 0, Math.PI / 2]);
    const swings = [-.6, .6].map(x => { const g = grp(sw, [x, 2.4, 0]); [-.22, .22].forEach(dx => mesh(GEO.cyl, M(0x888888, .4), g, [dx, -.8, 0], [.015, 1.6, .015])); mesh(roundBox(.55, .06, .3, .03), glossy(0xff8a3d), g, [0, -1.6, 0]); return g; });
    const clouds = [cloud(G, [-10, 9, -25], 1.6), cloud(G, [6, 11, -30], 2), cloud(G, [16, 8, -22], 1.4)];
    const sunM = sph(new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false }), G, [-30, 30, -70], 4); sunM.castShadow = false;
    return { group: G, playground: [sl, sw], light: () => LIGHT.day(),
      anchors: { center: [0, 0, 0], slide: [-3.6, -2.0, .5], swings: [4.3, -2.6, -.4] },
      layout: { baby: [0, .6, 0], sis: [1.3, .3, -.2], mom: [-1.4, .1, .25], dad: [-2.7, -.4, .35], pup: [.9, 1.4, -.3] },
      cams: { wide: { p0: [0, 1.8, 9], p1: [0, 1.5, 7.6], l0: [0, 1, -1.5], l1: [0, 1, -1.5] } }, bounds: 4,
      update(t) { swings.forEach((s, i) => s.rotation.x = Math.sin(t * 2 + i) * .35); clouds.forEach((c, i) => c.position.x += 0); },
    };
  },

  farm() {
    const S = SETS.park(); const G = S.group; S.playground.forEach(g => g.visible = false);
    const barn = grp(G, [-7, 0, -8]); barn.rotation.y = .4; const red = M(0xd8433a, .7), white = M(0xffffff, .6);
    mesh(GEO.box, red, barn, [0, 1.6, 0], [5, 3.2, 4.4]);
    const sh = new THREE.Shape(); sh.moveTo(-2.9, 0); sh.lineTo(0, 2); sh.lineTo(2.9, 0); sh.closePath();
    mesh(new THREE.ExtrudeGeometry(sh, { depth: 4.9, bevelEnabled: false }), M(0x7a2d26, .7), barn, [0, 3.2, -2.45]);
    mesh(GEO.box, white, barn, [0, 1.1, 2.22], [2, 2.2, .1]); mesh(GEO.box, red, barn, [0, 1.1, 2.24], [1.8, 2, .12]);
    [.78, -.78].forEach(a => mesh(GEO.box, white, barn, [0, 1.1, 2.3], [.16, 2.6, .14], [0, 0, a]));
    const wm = M(0xfffaf0, .6); for (let x = -14; x <= 14; x += 1.4) mesh(GEO.box, wm, G, [x, .55, -12], [.16, 1.1, .16]);
    [.4, .85].forEach(y => mesh(GEO.box, wm, G, [0, y, -12], [28.4, .1, .07]));
    const hay = M(0xf2c94c, .95); [[-3.5, -6], [-2.6, -6.6]].forEach(([x, z]) => mesh(GEO.cyl, hay, G, [x, .55, z], [.55, 1, .55], [Math.PI / 2, 0, .3]));
    S.anchors.barn = [-6.2, -5.6, .4];
    S.cams.barn = { p0: [-2, 1.6, 3], p1: [-2.5, 1.8, 2], l0: [-6, 1.8, -7], l1: [-6.4, 2, -7.5] };
    S.layout.animals = [[-2.2, -1.6], [2.4, -1.8], [-3.8, -.4], [3.8, -.2], [0, -2.6]];
    return S;
  },
};
