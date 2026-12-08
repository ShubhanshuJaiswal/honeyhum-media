// Core: renderer, lighting, post-processing, shared helpers.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export { THREE };

export const VERT = new URLSearchParams(location.search).get('v') === '1';
export const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080;
document.body.style.width = W + 'px'; document.body.style.height = H + 'px'; if (VERT) document.body.classList.add('vert');
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
document.body.prepend(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(VERT ? 52 : 38, W / H, 0.05, 500);
const pmrem = new THREE.PMREMGenerator(renderer);
export const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex; scene.environmentIntensity = 0.4;

export const hemi = new THREE.HemisphereLight(0xdff0ff, 0x8fbf6a, 0.9); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
sun.position.set(8, 16, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun, sun.target);

// post: gentle bloom + vignette/grade
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.12, 0.4, 0.97);
composer.addPass(bloom);
composer.addPass(new OutputPass());
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.22 }, sat: { value: 1.12 }, warm: { value: 0.0 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, warm; varying vec2 vUv;
   void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.299,.587,.114));
   c.rgb=mix(vec3(l),c.rgb,sat); c.rgb+=vec3(.04,.01,-.03)*warm;
   vec2 d=vUv-.5; c.rgb*=1.-vig*smoothstep(.35,.85,length(d*vec2(1.2,1.))); gl_FragColor=c; }`
});
composer.addPass(grade);

// ---------- helpers ----------
let _seed = 7;
export const rnd = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);
export const reseed = s => { _seed = s; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = u => { u = clamp(u); return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
export const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const pop = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-7 * u) * Math.cos(11 * u);
export const V3 = a => new THREE.Vector3(...a);

const matCache = new Map();
export function M(color, rough = .55, o = {}) {
  const key = color + '|' + rough + '|' + JSON.stringify(o);
  if (!matCache.has(key)) {
    const P = o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const { physical, ...rest } = o;
    matCache.set(key, new P({ color, roughness: rough, ...rest }));
  }
  return matCache.get(key);
}
export const fabric = (c) => M(c, .85, { physical: true, sheen: 1, sheenRoughness: .6, sheenColor: new THREE.Color(0xffffff) });
export const skinMat = (c) => M(c, .5, { physical: true, sheen: .4, sheenRoughness: .5, sheenColor: new THREE.Color(0xff9a8a) });
export const glossy = (c) => M(c, .25, { physical: true, clearcoat: 1, clearcoatRoughness: .2 });

export const GEO = {
  sph: new THREE.SphereGeometry(1, 40, 28), sphLo: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28), box: new THREE.BoxGeometry(1, 1, 1),
};
export function mesh(geo, mat, par, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p);
  if (typeof s === 'number') s = [s, s, s]; m.scale.set(...s); m.rotation.set(...r);
  m.castShadow = shadow; m.receiveShadow = true; if (par) par.add(m); return m;
}
export const sph = (mat, par, p, r, s) => mesh(GEO.sph, mat, par, p, s ? s.map(x => x * r) : [r, r, r]);
export const grp = (par, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); if (par) par.add(g); return g; };
export const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 20);
export function lathe(points, segs = 40) { return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs); }
export function roundBox(w, h, d, r = .1) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r * .6, bevelEnabled: true, bevelThickness: r * .6, bevelSize: r * .6, bevelSegments: 4, curveSegments: 8 });
  g.translate(0, 0, -(d - 2 * r * .6) / 2); return g;
}
export function skyTexture(top, mid, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
