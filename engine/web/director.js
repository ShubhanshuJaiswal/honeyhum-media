// Director: timeline -> sets, actors, actions, camera shots, karaoke overlay. window.renderFrame(t).
import { THREE, scene, camera, composer, grade, clamp, lerp, ease, pop, V3, VERT } from './core.js';
import { makeFamily, starChar, animal, applyPose } from './cast.js';
import { SETS } from './sets.js';
import { ACTIONS } from './actions.js';

const qs = new URLSearchParams(location.search);
const T = await (await fetch(qs.get('t'))).json();
const CFG = await (await fetch(qs.get('cfg') || 'config.json')).json();
const BEAT = T.beat;

// ---------- actors ----------
const A = makeFamily(CFG);
for (const k of T.cast) if (!A[k]) A[k] = k === 'star' ? starChar() : animal(k.replace(/\d+$/, ''));
Object.values(A).forEach(c => { scene.add(c.root); c.root.visible = false; });
const HUMAN = c => c.kind === 'person';

// ---------- sets ----------
const setCache = {};
function getSet(name, time) { const key = name + ':' + time; if (!setCache[key]) { const [n, arg] = name.split(':'); setCache[key] = SETS[n](arg || time); setCache[key].group.visible = false; } return setCache[key]; }
const sections = T.sections.map(s => ({ ...s, S: getSet(s.set, s.time) }));
let activeSet = null;
function useSet(S) { if (activeSet === S) return; if (activeSet) activeSet.group.visible = false; S.group.visible = true; S.light(); activeSet = S; }

// placement per section: [x,z,yaw] | [x,y,z,yaw] | [x,y,z,yaw,'float']
function placeOf(entry) { if (!entry) return null; if (entry.length === 3) return { x: entry[0], y: 0, z: entry[1], yaw: entry[2] };
  return { x: entry[0], y: entry[1], z: entry[2], yaw: entry[3] || 0, float: entry[4] === 'float' }; }
function sectionPlacement(si) {
  const sec = sections[si], S = sec.S, P = {};
  const castHere = sec.cast || Object.keys(A);
  let ai = 0;
  for (const k of castHere) { if (!A[k]) continue;
    let e = (sec.place && sec.place[k]) || S.layout[k];
    if (!e && A[k].kind === 'animal' && S.layout.animals) { const a = S.layout.animals[ai++ % S.layout.animals.length]; e = [a[0], a[1], 0]; }
    if (e) P[k] = placeOf(e); }
  return P;
}
const placements = sections.map((_, i) => sectionPlacement(i));

// ---------- timeline lookups ----------
const lines = T.lines;
function sectionAt(t) { let i = 0; for (let k = 0; k < sections.length; k++) if (t >= sections[k].start - 1e-6) i = k; return i; }
function lineAt(t) { for (let k = 0; k < lines.length; k++) if (t >= lines[k].start && t < lines[k].end) return k; return -1; }
function lastLineBefore(t) { let r = -1; for (let k = 0; k < lines.length; k++) if (lines[k].start <= t) r = k; return r; }
const singersOf = L => { const s = L.singer || 'baby'; if (s === 'all') return Object.keys(A).filter(k => HUMAN(A[k]) || A[k].kind === 'star'); return s.split('+'); };
function singAmt(who, t) { const k = lineAt(t); if (k < 0) return 0; const L = lines[k]; if (!singersOf(L).includes(who)) return 0;
  for (const s of L.syl) if (t >= s.t && t < s.t + s.d * .88) return .3 + .7 * Math.exp(-(t - s.t) * 4.5) * .9 + .1; return 0; }
function actionFor(k, t) {
  const c = A[k]; const si = sectionAt(t); const sec = sections[si];
  let li = lineAt(t); if (li < 0 && t >= sec.start) li = -1;
  const L = li >= 0 ? lines[li] : null; const d = (L ? L.do : sec.do) || {};
  let name = d[k] || d['*'] || (t >= T.outro_start ? 'cheer' : (L && singersOf(L).includes(k) ? 'sway' : 'idle'));
  if (t < T.intro_end) name = d[k] || 'wave';
  if (c.kind === 'star') name = { spin: 'spin_star', glow: 'glow', sparkle: 'sparkle' }[name] || 'twinkle';
  else if (!HUMAN(c) && !['jump', 'spin', 'fly', 'sleep', 'sway', 'dance', 'wag'].includes(name)) name = 'wag';
  const start = L ? L.start : sec.start;
  return { name, start };
}
const prevAct = {};
function poseFor(k, t) {
  const c = A[k], gb = t / BEAT;
  const cur = actionFor(k, t); const lb = (t - cur.start) / BEAT;
  let p = (ACTIONS[cur.name] || ACTIONS.idle)(gb, lb, c);
  // blend from previous line's action over 0.3 s
  const blendT = (t - cur.start) / .3;
  if (blendT < 1 && cur.start > 0.01) { const prev = actionFor(k, cur.start - .02); if (prev.name !== cur.name) {
      const q = (ACTIONS[prev.name] || ACTIONS.idle)(gb, (t - prev.start) / BEAT, c); const u = ease(blendT); const out = {};
      for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) { const a = q[key] ?? 0, b = p[key] ?? 0; out[key] = typeof b === 'number' ? lerp(typeof a === 'number' ? a : 0, b, u) : b; } p = out; } }
  const s = singAmt(k, t); p.mouth = p.mouthClosed ? 0 : s; if (s > 0) p.brow = (p.brow || 0) + .5;
  const bl = ((t + c.seed * .9) % 3.7) < .13 ? .1 : 1; p.blink = Math.min(p.blink ?? 1, bl);
  return p;
}

// ---------- camera ----------
const restHead = {};
function headPos(k) { const c = A[k]; const P = cur.place[k]; if (!P) return new THREE.Vector3(0, 1, 0);
  const h = restHead[k] ?? (c.H * .82); return new THREE.Vector3(P.x, P.y + h, P.z); }
function facing(k) { const P = cur.place[k]; return new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); }
const cur = { place: {} };
function shotFrames(spec, k, t0, t1) {
  const S = sections[k].S; const [kind, arg] = (spec || 'wide').split(':');
  if (S.cams[kind]) return S.cams[kind];
  const present = Object.keys(cur.place);
  if (kind === 'medium' || kind === 'close' || kind === 'low') {
    const who = arg && cur.place[arg] ? arg : present[0]; const hp = headPos(who), f = facing(who); const H = A[who].H;
    const d = kind === 'close' ? .9 + H * .55 : 1.6 + H * 1.0; const side = new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(d * .18);
    const look = hp.clone().add(new THREE.Vector3(0, kind === 'close' ? -.05 : -H * .18, 0));
    const camY = kind === 'low' ? Math.max(.35, hp.y - .55) : hp.y - (kind === 'close' ? .05 : .15);
    const p0 = hp.clone().add(f.clone().multiplyScalar(d * 1.12)).add(side).setY(camY), p1 = hp.clone().add(f.clone().multiplyScalar(d)).add(side.multiplyScalar(.6)).setY(camY);
    return { p0: p0.toArray(), p1: p1.toArray(), l0: look.toArray(), l1: look.toArray() };
  }
  if (kind === 'two') { const [a, b] = arg.split(',').filter(x => cur.place[x]); if (!b) return shotFrames('medium:' + a, k);
    const ha = headPos(a), hb = headPos(b), mid = ha.clone().add(hb).multiplyScalar(.5); const f = facing(a).add(facing(b)).normalize(); const span = ha.distanceTo(hb);
    const d = 2.0 + span * 1.2; const look = mid.clone().add(new THREE.Vector3(0, -.2, 0));
    return { p0: mid.clone().add(f.clone().multiplyScalar(d * 1.1)).setY(mid.y - .1).toArray(), p1: mid.clone().add(f.clone().multiplyScalar(d)).setY(mid.y - .05).toArray(), l0: look.toArray(), l1: look.toArray() }; }
  if (kind === 'orbit') return { orbit: true };
  // auto wide over everyone present
  const box = new THREE.Box3(); present.forEach(p => box.expandByPoint(headPos(p)).expandByPoint(new THREE.Vector3(cur.place[p].x, cur.place[p].y, cur.place[p].z)));
  const c = box.getCenter(new THREE.Vector3()); const w = box.getSize(new THREE.Vector3()).x; const d = 2.2 + w * 1.25;
  return { p0: [c.x, c.y + .4, c.z + d * 1.1], p1: [c.x, c.y + .3, c.z + d], l0: [c.x, c.y, c.z - 1], l1: [c.x, c.y, c.z - 1] };
}
function setCamera(t) {
  // shot boundaries: intro, each line, instrumental sections, outro
  const si = sectionAt(t); const sec = sections[si]; let spec, t0, t1;
  if (t < T.intro_end) { spec = 'wide'; t0 = 0; t1 = T.intro_end; }
  else if (t >= T.outro_start) { spec = 'wide'; t0 = T.outro_start; t1 = T.total; }
  else if (sec.kind === 'instrumental') { spec = sec.shot || 'orbit'; t0 = sec.start; t1 = sec.end; }
  else { const li = Math.max(0, lineAt(t) >= 0 ? lineAt(t) : lastLineBefore(t)); const L = lines[li]; spec = L.shot; t0 = L.start; t1 = L.end; }
  const kindNow = (spec || 'wide').split(':')[0]; const tight = ['medium', 'close', 'low', 'two'].includes(kindNow) || ['window', 'star'].includes(kindNow);
  const fr = shotFrames(spec, si, t0, t1); const u = ease((t - t0) / Math.max(.1, t1 - t0));
  if (fr.orbit) { const present = Object.values(cur.place); const cx = present.reduce((a, p) => a + p.x, 0) / present.length, cz = present.reduce((a, p) => a + p.z, 0) / present.length;
    Object.keys(cur.place).forEach(k => A[k].root.visible = true);
    const a = lerp(-.6, .6, u), r = VERT ? 8.5 : 5.2, cy = present.reduce((a, p) => a + p.y, 0) / present.length;
    camera.position.set(cx + Math.sin(a) * r, cy + 1.2, cz + Math.cos(a) * r); camera.lookAt(cx, cy + .8, cz); return; }
  camera.position.lerpVectors(V3(fr.p0), V3(fr.p1), u); const look = new THREE.Vector3().lerpVectors(V3(fr.l0), V3(fr.l1), u);
  if (VERT) { const k = { close: 1.15, medium: 1.25, low: 1.2, two: 1.45 }[kindNow] || 1.3; camera.position.sub(look).multiplyScalar(k).add(look); camera.position.y = Math.max(camera.position.y, .5); look.y -= .12; }
  camera.lookAt(look);
  // hide anyone standing between the camera and the subject
  const dir = look.clone().sub(camera.position); const dl = dir.length(); dir.normalize();
  Object.keys(cur.place).forEach(k => { const P = cur.place[k]; const hp = new THREE.Vector3(P.x, P.y + (restHead[k] || 1) * .6, P.z);
    const v = hp.clone().sub(camera.position); const along = v.dot(dir); const lat = v.clone().sub(dir.clone().multiplyScalar(along)).length();
    A[k].root.visible = !tight || !(along > 0 && along < dl - .45 && lat < .55 + A[k].H * .25); });
}

// ---------- overlay ----------
const $ = id => document.getElementById(id);
const pill = $('pill'), ball = $('ball'), title = $('title'), brand = $('brand'), outro = $('outro'), secname = $('secname');
brand.textContent = CFG.brand; title.innerHTML = T.title.split(' ').map((w, i) => `<span style="color:${CFG.palette[i % CFG.palette.length]}">${w}</span>`).join(' ');
const tSpans = [...title.querySelectorAll('span')]; outro.textContent = T.tail;
let curLine = -2, spans = [];
function buildLine(k) { pill.innerHTML = ''; const L = lines[k]; spans = L.syl.map((s, i) => { const sp = document.createElement('span');
  const nx = L.syl[i + 1]; sp.textContent = s.text + (s.word_end && nx ? ' ' : ''); pill.appendChild(sp); return sp; }); }
const popS = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + Math.exp(-6 * u) * Math.sin(10 * u) * .6;
function overlay(t) {
  const tin = clamp((T.intro_end - .2 - t) / .5);
  brand.style.opacity = tin; brand.style.transform = `scale(${popS((t - .2) / .5)})`;
  tSpans.forEach((sp, i) => { sp.style.transform = `scale(${popS((t - .5 - i * .12) / .55) * tin}) translateY(${-10 * Math.abs(Math.sin(Math.PI * t / BEAT + i * .5))}px)`; });
  const ou = t - (T.outro_start + .1); outro.style.opacity = ou > 0 ? 1 : 0; outro.style.transform = `scale(${popS(ou / .6)}) translateY(${-10 * Math.abs(Math.sin(Math.PI * t / BEAT))}px)`;
  let k = lineAt(t); if (k < 0) for (let j = 0; j < lines.length; j++) if (t >= lines[j].start - .5 && t < lines[j].start) { k = j; break; }
  if (k < 0) { pill.style.opacity = 0; ball.style.opacity = 0; return; }
  if (k !== curLine) { buildLine(k); curLine = k; }
  const L = lines[k]; pill.style.opacity = clamp((t - (L.start - .5)) / .25);
  const pr = pill.getBoundingClientRect();
  L.syl.forEach((s, i) => { const on = t >= s.t; spans[i].className = on ? 'on' : ''; const u = (t - s.t) / .3; spans[i].style.transform = on && u < 1 ? `translateY(${-9 * Math.sin(Math.PI * u)}px) scale(${1 + .1 * Math.sin(Math.PI * u)})` : ''; });
  const cx = i => { const r = spans[i].getBoundingClientRect(); const w = spans[i].textContent.endsWith(' ') ? r.width - 16 : r.width; return r.left + w / 2; };
  let bx, by;
  if (t < L.syl[0].t) { bx = cx(0); by = pr.top - 36 - 26 * Math.abs(Math.sin(Math.PI * t / BEAT)); }
  else { let i = L.syl.findIndex(s => t >= s.t && t < s.t + s.d); if (i < 0) i = L.syl.length - 1; const s = L.syl[i]; const u = clamp((t - s.t) / s.d);
    const x0 = cx(i), x1 = i + 1 < L.syl.length ? cx(i + 1) : x0; bx = lerp(x0, x1, u); by = pr.top - 20 - Math.sin(Math.PI * u) * (i + 1 < L.syl.length ? 46 : 0); }
  ball.style.opacity = pill.style.opacity; ball.style.left = (bx - 15) + 'px'; ball.style.top = (by - 15) + 'px';
}

// ---------- frame ----------
let lastSi = -1;
window.renderFrame = (t) => {
  const si = sectionAt(t); const sec = sections[si];
  if (si !== lastSi) { useSet(sec.S); cur.place = placements[si];
    Object.entries(A).forEach(([k, c]) => { const P = cur.place[k]; c.root.visible = !!P; if (P) { c.root.position.set(P.x, P.y, P.z); c.root.rotation.y = P.yaw; } });
    Object.keys(cur.place).forEach(k => { applyPose(A[k], {}, 0); A[k].root.updateMatrixWorld(true); const hp = new THREE.Vector3(); A[k].head.getWorldPosition(hp); restHead[k] = hp.y - cur.place[k].y; });
    lastSi = si; }
  Object.keys(cur.place).forEach(k => { const P = cur.place[k]; const p = poseFor(k, t); if (P.float) p.lift = (p.lift || 0) + .12 * Math.sin(t * 1.6); applyPose(A[k], p, t); });
  sec.S.update(t);
  setCamera(t); overlay(t);
  grade.uniforms.warm.value = sec.time === 'night' ? 0 : .5;
  composer.render(); return true;
};
window.renderThumb = (t, dy) => { window.renderFrame(t); const f = new THREE.Vector3(); camera.getWorldDirection(f); camera.position.y += dy; camera.position.addScaledVector(f, -dy * 1.2); camera.updateMatrixWorld(); composer.render(); return true; };
await document.fonts.ready;
window.TOTAL = T.total; window.READY = true;
