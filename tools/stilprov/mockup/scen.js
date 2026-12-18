// Stillbilder till skärmskissen av hela spelet i animestil (Carl 18 dec: «visa mig hemskärmen och allt annat»).
// ?scen=portratt|helfigur|grupp|borg|karta|strid  &hjalte=rowan  &u=glad  &klipp=idle  &t=0.4  &omr=ang|skog|krypta|glod  &lage=start|seger
// Sidan sätter window.klar = true när bilden är färdig och window.ankare = { namn: [x, y] } i CSS-punkter (för etiketter ovanpå).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clone as skelClone } from 'three/addons/utils/SkeletonUtils.js';
import { LinjePass } from '../linjer.js';

const q = new URLSearchParams(location.search);
const SCEN = q.get('scen') || 'portratt', BAS = '../modeller/', ANS = '../../blender/ansikten/jpg/';
const GLOD = { rowan: '#5ac8ff', mira: '#ffd870', pell: '#9a8aff', kit: '#ff3a4a', fenna: '#7aff9a', bodo: '#ffa040', aurelia: '#ffe070', brann: '#60e0ff', tornling: '#a8ff50' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let gs = 11; const r = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);

// ---------- rendering (samma ljus och toon som arenan)
const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
ren.setPixelRatio(devicePixelRatio); ren.setSize(innerWidth, innerHeight); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(ren.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 300);
const hemi = new THREE.HemisphereLight('#fff4e0', '#4a6a3a', 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d0', 2.0); sun.position.set(-7, 12, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 }); sun.shadow.bias = -0.0004; scene.add(sun);
const rim = new THREE.DirectionalLight('#a8c8ff', 1.3); rim.position.set(5, 4, -6); scene.add(rim);
const comp = new EffectComposer(ren); comp.addPass(new RenderPass(scene, cam)); comp.addPass(new LinjePass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.45, 2.0); comp.addPass(bloom); comp.addPass(new OutputPass());

const ramp = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const ramp2 = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]), 2, 1); ramp2.minFilter = ramp2.magFilter = THREE.NearestFilter; ramp2.needsUpdate = true;
const rimma = (m, k) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += vec3(1.0, 0.94, 0.86) * smoothstep(0.66, 0.72, rf) * ${k.toFixed(2)}; }\n#include <opaque_fragment>`); }; };
const lineMat = (w) => { const m = new THREE.MeshBasicMaterial({ color: '#1e1424', side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * ${w.toFixed(4)};\n#else\n transformed += normalize(normal) * ${w.toFixed(4)};\n#endif`); }; return m; };
const texLoader = new THREE.TextureLoader(), texCache = {};
const ansikte = (namn, u) => (texCache[namn + u] ||= texLoader.loadAsync(`${ANS}${namn}-${u}.jpg`).then((t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return t; }));
// gör om ett nät till toon med kontur; linje = konturens tjocklek (0 = ingen)
function styla(root, { linje = 0.007 } = {}) {
  const add = [];
  root.traverse((o) => { if (!o.isMesh || o.userData.ingenStil || o.userData.kontur) return; const bak = o.userData.ingenLinje; o.castShadow = !bak; o.receiveShadow = true; if (!bak) o.layers.enable(1); const s = o.material;
    const metal = s.metalness > 0.5, face = s.name === 'ansikte', har = /^har/.test(s.name);
    const m = new THREE.MeshToonMaterial({ color: s.color.clone().multiplyScalar(metal ? 1.06 : 1), gradientMap: har || face ? ramp2 : ramp, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity || 1, map: s.map || null, transparent: s.transparent, opacity: s.opacity });
    if (face) { m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.32; m.emissiveMap = s.map; (root.userData.ansikten ||= []).push(m); }
    if (s.emissive.getHex() === 0 || face) rimma(m, metal ? 0.55 : 0.35);
    m.name = s.name; o.material = m; if (linje && !bak && (s.emissive.getHex() === 0 || face)) add.push(o); });
  for (const o of add) { const l = o.clone(); l.material = lineMat((/^har/.test(o.material.name) ? 0.5 : 1) * linje / Math.max(o.scale.x, 0.3)); l.castShadow = false; l.layers.disable(1); l.userData.kontur = true;
    if (o.isSkinnedMesh) { o.parent.add(l); l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.scale.copy(o.scale); } else { o.add(l); l.position.set(0, 0, 0); l.rotation.set(0, 0, 0); l.scale.set(1, 1, 1); } }
}
const loader = new GLTFLoader(), glb = {};
const last = (n) => (glb[n] ||= loader.loadAsync(`${BAS}h_${n}.glb`));

// en figur i ett läge: klipp vid t (andel av klippet), ansikte u, höjd h (skalas till), placering och vridning
async function figur(namn, { klipp = 'idle', t = 0.3, u = null, pos = V(), rot = 0, h = null } = {}) {
  const g = await last(namn), root = skelClone(g.scene); styla(root);
  const clip = g.animations.find((a) => a.name === klipp) || g.animations.find((a) => a.name === 'idle');
  const mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(clip); act.play(); act.paused = true; act.time = Math.min(t * clip.duration, clip.duration - 1e-4); mixer.update(0);
  root.rotation.y = rot; scene.add(root); root.updateMatrixWorld(true);
  const ben = {}; root.traverse((o) => { if (o.isBone) ben[o.name] = o; });
  const huvud = () => { const w = V(); (ben.head || root).getWorldPosition(w); return w; };
  const H0 = huvud().y + 0.22; if (h) root.scale.setScalar(h / H0); root.position.copy(pos); root.updateMatrixWorld(true);
  const tex = await ansikte(namn, u || (klipp === 'seger' ? 'seger' : 'neutral'));
  for (const m of root.userData.ansikten || []) { m.map = tex; m.emissiveMap = tex; m.needsUpdate = true; }
  return { root, huvud, H: h || H0, ben };
}

// ---------- himmel och mark
function himmel(stopp, moln = 22, molnF = '#ffffffd0') { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stopp.forEach(([a, f]) => gr.addColorStop(a, f)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < moln; i++) { const x = r() * 512, y = 110 + r() * 230, rr = 16 + r() * 40, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, molnF); cg.addColorStop(1, '#ffffff00'); g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, rr * 2.3, rr * 0.65, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
function markTex(bas, flackar, strån, rep = 14) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = bas; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 60, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, flackar[i % flackar.length]); cg.addColorStop(1, '#0000'); g.fillStyle = cg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 8000; i++) { const x = r() * 512, y = r() * 512, l = 3 + r() * 6; g.strokeStyle = strån[i % strån.length]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function mark(tex, storlek = 200) { const m = new THREE.Mesh(new THREE.PlaneGeometry(storlek, storlek), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.ingenStil = true; scene.add(m); return m; }
function gras(n, ytan, fri, farger = ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'], hojd = 0.34) {
  const blade = new THREE.ConeGeometry(0.03, hojd, 3); blade.translate(0, hojd / 2, 0);
  const im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(), P = V(), C = new THREE.Color();
  for (let i = 0; i < n; i++) { const [x0, x1, z0, z1] = ytan, x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (fri(x, z)) { i--; continue; }
    E.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); Q.setFromEuler(E); const s = 0.6 + r() * 0.9; S.set(s, s * (0.7 + r() * 0.8), s); P.set(x, 0, z); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, C.set(farger[i % farger.length])); }
  im.receiveShadow = true; im.userData.ingenStil = true; scene.add(im); }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const glow = (color, k = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k });
function mesh(geo, mat, p = [0, 0, 0], rot = [0, 0, 0], grupp = props) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...rot); grupp.add(m); return m; }
const props = new THREE.Group(); scene.add(props);
function sten(x, y, z, sx, sy, sz, c, g = props, bak = false) { const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.12 + Math.sin(v.z * 7.7 - v.y * 4.1) * 0.08); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = mesh(geo, std(c, { flatShading: !bak }), [x, y, z], [0, 0, 0], g); m.scale.set(sx, sy, sz); m.userData.ingenLinje = bak; return m; }
const berg = (x, y, z, sx, sy, sz, c) => sten(x, y, z, sx, sy, sz, c, props, true);
function trad(x, z, s, f = ['#5ea43e', '#4c8a36'], stam = '#7a5030') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.2, 0.32, 2, 7), std(stam), [0, 1, 0], [0, 0, 0], g);
  [[0, 2.6, 0, 1.3], [0.7, 2.3, 0.3, 0.9], [-0.6, 2.4, -0.2, 1], [0.1, 3.3, 0, 0.85]].forEach(([a, b, c, rr], k) => mesh(new THREE.IcosahedronGeometry(rr, 1), std(f[k % 2], { flatShading: true }), [a, b, c], [0, 0, 0], g));
  g.position.set(x, 0, z); g.scale.setScalar(s); props.add(g); return g; }
function gran(x, z, s, f = '#2e5a34') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), std('#4a3424'), [0, 0.5, 0], [0, 0, 0], g);
  [[1.1, 1.6, 1.1], [0.85, 1.4, 1.9], [0.6, 1.2, 2.6]].forEach(([rr, h, y], k) => mesh(new THREE.ConeGeometry(rr, h, 7), std(k % 2 ? f : new THREE.Color(f).multiplyScalar(1.18), { flatShading: true }), [0, y, 0], [0, k * 0.4, 0], g));
  g.position.set(x, 0, z); g.scale.setScalar(s); props.add(g); return g; }
function skarm(p) { const v = p.clone().project(cam); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }

// ---------- scenerna
const ankare = {};
async function portratt() { const namn = q.get('hjalte') || 'rowan', f = GLOD[namn];
  himmel([[0, '#120c1c'], [0.55, new THREE.Color(f).multiplyScalar(0.45).getStyle()], [1, '#1a1026']], 0); hemi.intensity = 1.1;
  const fig = await figur(namn, { klipp: q.get('klipp') || 'idle', t: +(q.get('t') || 0.3), u: q.get('u') || 'neutral' });
  const hd = fig.huvud(), H = fig.H, monster = namn === 'tornling';
  const mal = hd.clone().add(V(0, H * (monster ? 0.12 : 0.06), 0)); cam.fov = 26; cam.position.copy(mal).add(V(H * 0.15, H * 0.03, H * (monster ? 0.85 : 0.68))); cam.lookAt(mal);
  sun.position.copy(hd).add(V(-4, 6, 6)); sun.target.position.copy(hd); scene.add(sun.target); rim.position.copy(hd).add(V(4, 3, -5)); }
async function helfigur() { const namn = q.get('hjalte') || 'rowan', f = GLOD[namn], c = new THREE.Color(f);
  himmel([[0, '#0e0918'], [0.6, c.clone().multiplyScalar(0.35).getStyle()], [1, '#22162e']], 0);
  // podium med guldkant och en ring i hjältens färg
  mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.3, 40), std('#3a2c48'), [0, 0.15, 0]); mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 60), std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [0, 0.3, 0], [Math.PI / 2, 0, 0]);
  const ring = mesh(new THREE.RingGeometry(0.95, 1.05, 60), glow(f, 2.5), [0, 0.31, 0], [-Math.PI / 2, 0, 0]); ring.userData.ingenStil = true;
  const fig = await figur(namn, { klipp: q.get('klipp') || 'idle', t: +(q.get('t') || 0.3), u: q.get('u'), pos: V(0, 0.3, 0), rot: +(q.get('rot') || 0.35) });
  styla(props); const H = fig.H;
  cam.fov = 30; cam.position.set(0, H * 0.66, H * 2.55); cam.lookAt(0, H * 0.54, 0); hemi.intensity = 1.0; }
async function grupp() { himmel([[0, '#1c1440'], [0.45, '#7a4a8a'], [0.72, '#f0a070'], [1, '#ffd8a0']], 18, '#ffd8c0a0');
  scene.fog = new THREE.Fog('#d89a90', 20, 95); hemi.color.set('#ffe0c8'); sun.color.set('#ffd0a0'); sun.position.set(-6, 7, 6);
  mark(markTex('#5e8a3a', ['#9a8452aa', '#467e32aa'], ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c']));
  gras(2500, [-12, 12, -14, 4], (x, z) => Math.abs(x) < 4 && z > -2.5);
  berg(-16, 0, -40, 14, 9, 6, '#3a2a50'); berg(15, 0, -42, 15, 11, 6, '#33244a'); berg(0, 0, -50, 14, 14, 6, '#3a2a50'); trad(-7, -8, 1.4); trad(8, -9, 1.6);
  const rad = [['rowan', 0, 1.1, 0], ['aurelia', -1.05, 0.55, 0.25], ['brann', 1.1, 0.5, -0.25], ['mira', -2.0, -0.1, 0.4], ['pell', 2.0, -0.15, -0.4], ['bodo', -0.5, -0.5, 0.1], ['kit', -2.85, -0.75, 0.5], ['fenna', 2.85, -0.8, -0.5]];
  await Promise.all(rad.map(([n, x, z, rr]) => figur(n, { t: 0.2 + r() * 0.5, pos: V(x, 0, z), rot: rr, u: n === 'rowan' ? 'fokus' : 'neutral' })));
  styla(props); cam.fov = 32; cam.position.set(0, 1.0, 11.6); cam.lookAt(0, 1.8, 0); }

// borgen: borggården med fyra byggnader, murar, torn och hjältarna
async function borg() { const enBit = q.get('lage') === 'enbit';
  himmel([[0, '#3a5aa8'], [0.5, '#8ab0e0'], [1, '#f6dcc8']]); scene.fog = new THREE.Fog('#c8d8ec', 26, 70);
  mark(markTex('#5e9a3a', ['#9a8452aa', '#467e32aa'], ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c']));
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8a7c6c'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 512; x += 48) { const l = 150 + r() * 40 | 0; g.fillStyle = `rgb(${l},${l - 14},${l - 30})`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
    const gard = new THREE.Mesh(new THREE.CircleGeometry(6.4, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); gard.rotation.x = -Math.PI / 2; gard.position.y = 0.01; gard.receiveShadow = true; gard.userData.ingenStil = true; scene.add(gard); }
  const stenF = '#c8b8a0', murM = std(stenF);
  // murar med tinnar
  const mur = (x0, z0, x1, z1, h = 2.6) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
    mesh(new THREE.BoxGeometry(L, h, 0.9), murM, [0, h / 2, 0], [0, 0, 0], g); for (let s = -L / 2 + 0.3; s < L / 2; s += 0.7) mesh(new THREE.BoxGeometry(0.4, 0.4, 0.95), murM, [s, h + 0.2, 0], [0, 0, 0], g);
    g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -a; props.add(g); };
  mur(-8, -7, 8, -7); mur(-8, -7, -8, 3); mur(8, -7, 8, 3);
  const torn = (x, z, tak, h = 4.4, rr = 1.05) => { mesh(new THREE.CylinderGeometry(rr, rr * 1.08, h, 16), murM, [x, h / 2, z]); mesh(new THREE.ConeGeometry(rr * 1.3, 2.2, 16), std(tak), [x, h + 1.1, z]);
    mesh(new THREE.BoxGeometry(0.22, 0.42, 0.1), glow('#ffd080', 1.4), [x, h * 0.7, z + rr * 0.98]); mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), std('#5a4030'), [x, h + 2.6, z]);
    const flagga = mesh(new THREE.PlaneGeometry(0.7, 0.4), std(tak === '#4a6ad0' ? '#d84a3a' : '#3a5ad0', { side: THREE.DoubleSide }), [x + 0.36, h + 2.85, z]); flagga.userData.ingenStil = true; };
  torn(-8, -7, '#4a6ad0'); torn(8, -7, '#c84a40'); torn(-8, 3, '#c84a40', 3.8); torn(8, 3, '#4a6ad0', 3.8);
  // borgtornet bakom
  mesh(new THREE.BoxGeometry(4, 6.5, 2.8), murM, [0, 3.25, -8.6]); mesh(new THREE.ConeGeometry(2.3, 3, 4), std('#4a6ad0'), [0, 8, -8.6], [0, Math.PI / 4, 0]);
  torn(-2.3, -8.2, '#c84a40', 7.2, 0.8); torn(2.3, -8.2, '#c84a40', 7.2, 0.8);
  mesh(new THREE.CircleGeometry(0.75, 32), glow('#ffcf70', 1.6), [0, 4.6, -7.18]); for (const sx of [-1, 1]) { const b = mesh(new THREE.PlaneGeometry(0.8, 2.2), std('#b83a34', { side: THREE.DoubleSide }), [sx * 1.3, 4.2, -7.15]); b.userData.ingenStil = true; mesh(new THREE.CircleGeometry(0.22, 20), glow('#ffd060', 1.2), [sx * 1.3, 4.6, -7.13]); }
  // byggnaderna
  const tak = (w, d, h, c) => { const geo = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); geo.rotateY(Math.PI / 4); geo.scale(w * 0.75, h, d * 0.75); return new THREE.Mesh(geo, std(c, { flatShading: true })); };
  const sadel = (w, d, h, c) => { const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.2, 0); s.lineTo(0, h); s.lineTo(d / 2 + 0.2, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false }); geo.translate(0, 0, -(w + 0.3) / 2); geo.rotateY(Math.PI / 2); return new THREE.Mesh(geo, std(c, { flatShading: true })); };
  const B = (namn, x, z, rot, bygg) => { const g = new THREE.Group(); bygg(g); g.position.set(x, 0, z); g.rotation.y = rot; props.add(g); const top = new THREE.Box3().setFromObject(g); ankare[namn] = V(x, top.max.y + 0.35, z); return g; };
  B('skatt', -4.3, -3.6, 0.35, (g) => { mesh(new THREE.BoxGeometry(2.6, 2.2, 2.2), std('#d8c8a8'), [0, 1.1, 0], [0, 0, 0], g); mesh(new THREE.SphereGeometry(1.15, 24, 12, 0, 6.3, 0, Math.PI / 2), std('#e8b040', { metalness: 0.7, roughness: 0.35 }), [0, 2.2, 0], [0, 0, 0], g);
    mesh(new THREE.ConeGeometry(0.12, 0.6, 8), std('#ffd060', { metalness: 0.8, roughness: 0.3 }), [0, 3.6, 0], [0, 0, 0], g); mesh(new THREE.BoxGeometry(0.8, 1.2, 0.1), std('#6a4020'), [0, 0.6, 1.11], [0, 0, 0], g);
    for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 10), std('#efe2c8'), [sx * 1.05, 1.1, 1.15], [0, 0, 0], g);
    mesh(new THREE.BoxGeometry(0.55, 0.36, 0.36), std('#8a5a2a'), [0.95, 0.18, 1.6], [0, 0.3, 0], g); for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), glow('#ffc840', 0.8), [0.5 + r() * 0.3, 0.02 + i * 0.04, 1.7 + r() * 0.2], [0, 0, 0], g); });
  B('smedja', 4.3, -3.6, -0.35, (g) => { mesh(new THREE.BoxGeometry(2.8, 2, 2.2), std('#9a6a44'), [0, 1, 0], [0, 0, 0], g); const s = sadel(2.8, 2.2, 1.3, '#a83a30'); s.position.y = 2; g.add(s);
    mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), std('#8a7c70'), [0.8, 2.6, -0.4], [0, 0, 0], g); mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), glow('#ff7a20', 2.2), [0.8, 3.72, -0.4], [0, 0, 0], g);
    mesh(new THREE.BoxGeometry(1.1, 0.9, 0.1), glow('#ff8a30', 1.8), [-0.5, 0.75, 1.11], [0, 0, 0], g);
    mesh(new THREE.BoxGeometry(0.6, 0.35, 0.3), std('#5a5a66', { metalness: 0.7, roughness: 0.4 }), [0.7, 0.55, 1.6], [0, 0, 0], g); mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.4, 8), std('#4a3a30'), [0.7, 0.2, 1.6], [0, 0, 0], g); });
  B('kapell', -4.7, 0.9, 0.55, (g) => { mesh(new THREE.BoxGeometry(2.1, 2.6, 2.6), std('#efe6d6'), [0, 1.3, 0], [0, 0, 0], g); const s = sadel(2.6, 2.1, 1.5, '#4a6ad0'); s.rotation.y = Math.PI / 2; s.position.y = 2.6; g.add(s);
    mesh(new THREE.BoxGeometry(0.9, 1.2, 0.9), std('#efe6d6'), [0, 3.7, 0.6], [0, 0, 0], g); mesh(new THREE.ConeGeometry(0.75, 2, 4), std('#4a6ad0'), [0, 5.3, 0.6], [0, Math.PI / 4, 0], g);
    mesh(new THREE.CircleGeometry(0.5, 24), glow('#ffb8f0', 1.6), [0, 1.9, 1.31], [0, 0, 0], g); mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 24), std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [0, 1.9, 1.32], [0, 0, 0], g);
    mesh(new THREE.BoxGeometry(0.7, 1.1, 0.08), std('#6a4020'), [0, 0.55, 1.31], [0, 0, 0], g); mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 16), glow('#ffe070', 1.5), [0, 6.55, 0.6], [0, 0, 0], g); });
  B('gard', 4.6, 1.1, -0.5, (g) => { const st = std('#8a5a3a'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (i === 0 || i === 3 || k === 0 || k === 3) mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), st, [-1.5 + i, 0.4, -1.2 + k * 0.8], [0, 0, 0], g);
    for (const z of [-1.2, 1.2]) for (const y of [0.35, 0.65]) mesh(new THREE.BoxGeometry(3.1, 0.08, 0.06), st, [0, y, z], [0, 0, 0], g); for (const x of [-1.5, 1.5]) for (const y of [0.35, 0.65]) mesh(new THREE.BoxGeometry(0.06, 0.08, 2.5), st, [x, y, 0], [0, 0, 0], g);
    for (const x of [-0.6, 0.6]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), st, [x, 0.75, 0], [0, 0, 0], g); mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), st, [x, 1.15, 0], [0, 0, 0], g); mesh(new THREE.CapsuleGeometry(0.24, 0.4, 4, 10), std('#d8b878'), [x, 1.05, 0], [0, 0, 0], g); mesh(new THREE.SphereGeometry(0.18, 12, 10), std('#d8b878'), [x, 1.6, 0], [0, 0, 0], g); }
    mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 24), std('#e8d8a8'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.11, 24), std('#c84040'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), std('#e8d8a8'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); });
  // brunnen mitt på gården
  { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.75, 20, 1, true), std('#a89884', { side: THREE.DoubleSide }), [0, 0.38, 0], [0, 0, 0], g); mesh(new THREE.TorusGeometry(0.86, 0.12, 8, 24), std('#b8a890'), [0, 0.75, 0], [Math.PI / 2, 0, 0], g);
    const vatten = mesh(new THREE.CircleGeometry(0.8, 20), glow('#5aa8e8', 0.5), [0, 0.5, 0], [-Math.PI / 2, 0, 0], g); vatten.userData.ingenStil = true;
    for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), std('#7a5030'), [sx * 0.8, 1.2, 0], [0, 0, 0], g); const t = tak(1.9, 1.9, 0.8, '#a83a30'); t.position.y = 2.3; g.add(t);
    g.position.set(0, 0, -2.4); props.add(g); }
  for (const [x, z, s] of [[-12, -4, 1.6], [12, -3, 1.5], [-13, 4, 1.4], [13, 5, 1.7], [-11, -12, 1.8], [11, -12, 1.6]]) trad(x, z, s);
  berg(-20, 0, -30, 12, 7, 6, '#8aa070'); berg(18, 0, -32, 14, 8, 6, '#7a9a64');
  gras(2500, [-16, 16, -12, 10], (x, z) => Math.hypot(x, z) < 6.6 || (Math.abs(x) < 8.6 && z < 3.4 && z > -7.6));
  styla(props, { linje: 0.02 });
  const hjaltar = enBit ? [['rowan', -1.5, 0.9, 0.35], ['mira', 0.1, 1.9, 0], ['pell', 1.6, 0.8, -0.4], ['kit', 2.6, -1.0, -0.8], ['fenna', -2.6, -0.8, 0.8], ['bodo', -0.8, -0.2, 0.2]] : [['rowan', -1.5, 1, 0.35], ['mira', 0.1, 1.9, 0], ['pell', 1.6, 0.9, -0.4]];
  await Promise.all(hjaltar.map(([n, x, z, rr]) => figur(n, { t: 0.15 + r() * 0.6, pos: V(x, 0, z), rot: rr, h: 1.75 })));
  cam.fov = 44; cam.position.set(0, 7.4, 11.0); cam.lookAt(0, 1.0, -1.9); cam.updateMatrixWorld(); }

// kartan: ett område som diorama med stigen och de sex uppdragen
const OMR = {
  ang: { sky: [[0, '#4a72c0'], [0.6, '#a8c8ea'], [1, '#f0e2c8']], mark: ['#6aa84a', ['#9a8452aa', '#4e8a36aa'], ['#7cb446', '#5e9a3a', '#9cc858']], stig: '#dcc690', dimma: '#c8d8ec', grasF: ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'] },
  skog: { sky: [[0, '#1c2a3a'], [0.6, '#3e5a52'], [1, '#8aa88a']], mark: ['#3e6a3a', ['#2a4a2aaa', '#5a4a3aaa'], ['#3a6a34', '#2e5a2c', '#4a7a3a']], stig: '#7a6248', dimma: '#4a6a5a', grasF: ['#3a6a34', '#2e5a2c', '#4a7a3a', '#2a4a28'] },
  krypta: { sky: [[0, '#140e24'], [0.6, '#3a2c5a'], [1, '#6a5a8a']], mark: ['#4a4660', ['#2a2640aa', '#5a5470aa'], ['#5a5670', '#3e3a54', '#6a6680']], stig: '#8a8498', dimma: '#3a3050', grasF: ['#4a5a48', '#3a4a3a', '#5a6a54', '#323e30'] },
  glod: { sky: [[0, '#2a0e0e'], [0.55, '#7a2a1a'], [1, '#e08a4a']], mark: ['#4a3430', ['#2a1a18aa', '#6a3a2aaa'], ['#5a3a32', '#3e2a24', '#6a4a3a']], stig: '#8a6a5a', dimma: '#6a3a2a', grasF: ['#5a4a30', '#3e3424', '#6a5a3a', '#2e2418'] },
};
async function karta() { const omr = q.get('omr') || 'ang', O = OMR[omr];
  himmel(O.sky, omr === 'ang' ? 20 : 8, omr === 'ang' ? '#ffffffd0' : '#ffffff40'); scene.fog = new THREE.Fog(O.dimma, 16, 40);
  if (omr !== 'ang') { hemi.intensity = 0.7; sun.intensity = omr === 'krypta' ? 1.0 : 1.5; sun.color.set(omr === 'glod' ? '#ffb080' : omr === 'krypta' ? '#c8b8ff' : '#e0f0d0'); hemi.color.set(omr === 'krypta' ? '#b8a8e8' : omr === 'glod' ? '#ffb090' : '#d8e8d0'); }
  mark(markTex(...O.mark));
  const P = [[-5.4, 2.2], [-3.4, 1.0], [-1.2, 1.9], [0.6, 0.4], [2.6, 1.3], [4.6, -0.2]], kurva = new THREE.CatmullRomCurve3([V(-7.5, 0.03, 3), ...P.map(([x, z]) => V(x, 0.03, z)), V(7, 0.03, -1.5)]);
  const tub = new THREE.TubeGeometry(kurva, 160, 0.32, 8); tub.scale(1, 0.08, 1); const sm = new THREE.Mesh(tub, std(O.stig)); sm.receiveShadow = true; sm.userData.ingenStil = true; scene.add(sm);
  P.forEach(([x, z], i) => { const boss = i === 5, rr = boss ? 0.62 : 0.46; mesh(new THREE.CylinderGeometry(rr, rr * 1.1, 0.22, 28), std(omr === 'ang' ? '#d8ccb0' : '#8a8498'), [x, 0.11, z]);
    mesh(new THREE.TorusGeometry(rr, 0.055, 8, 40), boss ? glow('#ff5a4a', 1.2) : std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [x, 0.22, z], [Math.PI / 2, 0, 0]); ankare['n' + (i + 1)] = V(x, 0.25, z); });
  const fri = (x, z) => { for (const [a, b] of P) if (Math.hypot(x - a, z - b) < 0.8) return true; const t = kurva.getUtoTmapping(0, 0); return false; };
  const naraStig = (x, z, d) => { for (let i = 0; i <= 60; i++) { const p = kurva.getPoint(i / 60); if (Math.hypot(p.x - x, p.z - z) < d) return true; } return false; };
  if (omr === 'ang') {
    const flod = new THREE.CatmullRomCurve3([V(-9, 0.02, -2.5), V(-4, 0.02, -1.4), V(-1, 0.02, -2.8), V(3, 0.02, -2.2), V(9, 0.02, -3.6)]), fg = new THREE.TubeGeometry(flod, 120, 0.55, 8); fg.scale(1, 0.03, 1);
    const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: '#4aa0e0', emissive: '#2a70b0', emissiveIntensity: 0.35, roughness: 0.2 })); fm.userData.ingenStil = true; scene.add(fm);
    // väderkvarnen vid uppdrag 3 (Törnlingar vid kvarnen)
    { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.2, 8), std('#e8dcc4'), [0, 1.1, 0], [0, 0, 0], g); mesh(new THREE.ConeGeometry(0.6, 0.8, 8), std('#a83a30'), [0, 2.6, 0], [0, 0, 0], g);
      const nav = new THREE.Group(); nav.position.set(0, 2.1, 0.55); for (let i = 0; i < 4; i++) { const v = mesh(new THREE.BoxGeometry(0.22, 1.5, 0.04), std('#f0e8d8'), [0, 0.8, 0], [0, 0, 0], new THREE.Group()); const a = new THREE.Group(); a.add(v); a.rotation.z = i * Math.PI / 2 + 0.3; nav.add(a); } g.add(nav);
      g.position.set(-1.0, 0, 0.6); g.rotation.y = 0.2; props.add(g); }
    for (const [x, z, s] of [[-6.5, -0.4, 0.55], [-2.4, -0.3, 0.5], [1.8, -0.8, 0.6], [5.8, 1.6, 0.55], [6.4, -2.6, 0.7], [-4.4, 3.4, 0.5], [3.2, 2.9, 0.5], [-7.2, 1.6, 0.6]]) trad(x, z, s);
    for (let i = 0; i < 40; i++) { const x = -7 + r() * 14, z = -1.2 + r() * 4.4; if (naraStig(x, z, 0.6)) continue; mesh(new THREE.SphereGeometry(0.05, 6, 5), std(['#ffe070', '#ff8ab0', '#ffffff', '#b8a0ff'][i % 4], { emissive: '#222' }), [x, 0.1, z]); }
    for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), std('#8a5a3a'), [-6 + i * 0.45, 0.2, 3.3]);
    berg(-9, -1, -9, 7, 4, 3, '#7a9a5a'); berg(0, -1, -11, 9, 4, 3, '#6a8a4a'); berg(9, -1, -10, 8, 5, 3, '#7a9a5a');
  } else if (omr === 'skog') {
    for (let i = 0; i < 46; i++) { const x = -8 + r() * 16, z = -3.5 + r() * 6.8; if (naraStig(x, z, 0.9)) continue; gran(x, z, 0.45 + r() * 0.35); }
    for (let i = 0; i < 14; i++) { const x = -6 + r() * 12, z = -1 + r() * 3.4; if (naraStig(x, z, 0.55)) continue; for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(0.05, 0.5 + r() * 0.4, 5), std('#7a3a8a'), [x + (r() - 0.5) * 0.4, 0.2, z + (r() - 0.5) * 0.4], [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9]); }
    for (let i = 0; i < 10; i++) { const x = -6 + r() * 12, z = -1 + r() * 3.6; if (naraStig(x, z, 0.5)) continue; mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.16, 6), std('#efe2c8'), [x, 0.08, z]); mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, 6.3, 0, 1.6), glow('#e84a4a', 0.4), [x, 0.16, z]); }
  } else if (omr === 'krypta') {
    for (let i = 0; i < 18; i++) { const x = -7 + r() * 14, z = -2.5 + r() * 5.5; if (naraStig(x, z, 0.7)) continue; const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.4, 0.5, 0.1), std('#8a8498'), [0, 0.25, 0], [0, 0, 0], g); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12, 1, false, 0, Math.PI), std('#8a8498'), [0, 0.5, 0], [Math.PI / 2, 0, Math.PI / 2], g); g.position.set(x, 0, z); g.rotation.set(0, (r() - 0.5) * 0.6, (r() - 0.5) * 0.3); props.add(g); }
    for (const [x, z, h] of [[-6, -1.2, 1.6], [-2.6, -1.6, 0.9], [2.2, -2.0, 1.8], [5.6, 1.6, 1.1], [-0.2, 3.0, 0.7]]) { mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 10), std('#9a94a8'), [x, h / 2, z]); mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), std('#9a94a8'), [x, h + 0.07, z]); }
    { const g = new THREE.Group(); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.4, 2.2, 0.4), std('#7a7488'), [sx * 0.9, 1.1, 0], [0, 0, 0], g); mesh(new THREE.TorusGeometry(0.9, 0.2, 6, 16, Math.PI), std('#7a7488'), [0, 2.2, 0], [0, 0, 0], g); g.position.set(4.6, 0, -1.2); props.add(g); }
    for (let i = 0; i < 12; i++) { const x = -7 + r() * 14, z = -2.5 + r() * 5; if (naraStig(x, z, 0.6)) continue; mesh(new THREE.OctahedronGeometry(0.16 + r() * 0.12, 0), glow('#b070ff', 1.8), [x, 0.2, z], [r(), r(), r()]); }
    berg(-9, 0, -8, 6, 5, 3, '#3a3450'); berg(8, 0, -9, 7, 6, 3, '#3a3450');
  } else {
    { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(4, 4.5, 14, 1, true), std('#5a3a32', { flatShading: true, side: THREE.DoubleSide }), [0, 2.25, 0], [0, 0, 0], g); mesh(new THREE.CircleGeometry(1.1, 14), glow('#ff7a20', 3), [0, 4.0, 0], [-Math.PI / 2, 0, 0], g); g.position.set(1, 0, -7); props.add(g); }
    const lava = new THREE.CatmullRomCurve3([V(-9, 0.02, -1.8), V(-3, 0.02, -2.6), V(1, 0.02, -1.4), V(9, 0.02, -2.6)]), lg = new THREE.TubeGeometry(lava, 100, 0.4, 8); lg.scale(1, 0.03, 1); const lm = new THREE.Mesh(lg, glow('#ff6a1a', 2.2)); lm.userData.ingenStil = true; scene.add(lm);
    for (let i = 0; i < 24; i++) { const x = -7.5 + r() * 15, z = -3 + r() * 6; if (naraStig(x, z, 0.75)) continue; sten(x, 0.15, z, 0.3 + r() * 0.5, 0.3 + r() * 0.7, 0.3 + r() * 0.5, '#5a4038'); }
  }
  gras(omr === 'ang' ? 1800 : 900, [-9, 9, -4, 4], (x, z) => naraStig(x, z, 0.5), O.grasF, omr === 'ang' ? 0.34 : 0.26);
  styla(props, { linje: 0.012 });
  if (q.get('figurer') !== '0') { const [x, z] = P[q.get('nasta') ? +q.get('nasta') - 1 : 1];
    await Promise.all([figur('rowan', { pos: V(x - 0.18, 0.22, z + 0.12), rot: 0.6, h: 0.75 }), figur('mira', { pos: V(x + 0.2, 0.22, z + 0.15), rot: 0.2, h: 0.72, t: 0.6 }), figur('pell', { pos: V(x, 0.22, z - 0.2), rot: 0.4, h: 0.72, t: 0.4 })]);
    if (omr === 'ang') await figur('tornling', { pos: V(P[2][0], 0.22, P[2][1]), rot: -0.8, h: 0.9 }); }
  cam.fov = 36; cam.position.set(0, 8.2, 8.0); cam.lookAt(0, 0, 0.6); cam.updateMatrixWorld(); }

// striden: tre hjältar mot törnlingar på ängen
async function strid() { const lage = q.get('lage') || 'start';
  himmel([[0, '#2c4f9e'], [0.5, '#7aa8e0'], [1, '#f2dcc8']]); scene.fog = new THREE.Fog('#c8d8ec', 16, 55);
  mark(markTex('#5e9a3a', ['#9a8452aa', '#467e32aa'], ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c']));
  gras(3500, [-12, 12, -12, 7], (x, z) => Math.abs(x) < 3.4 && z > -2.2 && z < 3.4);
  berg(-22, -2, -46, 16, 6, 5, '#7a9a7a'); berg(20, -2, -48, 18, 7, 5, '#6a8a6a');
  for (const a of [[-8, -9, 1.4], [-5, -14, 1.2], [6, -12, 1.5], [9, -7, 1.3], [12, -13, 1.6], [-12, -16, 1.7], [2, -18, 1.5], [-2, -13, 1.1], [15, -18, 1.8]]) trad(...a);
  { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.9, 1.4, 4.4, 8), std('#e8dcc4'), [0, 2.2, 0], [0, 0, 0], g); mesh(new THREE.ConeGeometry(1.2, 1.6, 8), std('#a83a30'), [0, 5.2, 0], [0, 0, 0], g);
    const nav = new THREE.Group(); nav.position.set(0, 4.3, 1.1); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); mesh(new THREE.BoxGeometry(0.45, 3, 0.06), std('#f0e8d8'), [0, 1.6, 0], [0, 0, 0], a); a.rotation.z = i * Math.PI / 2 + 0.5; nav.add(a); } g.add(nav); g.position.set(-5.5, 0, -8); g.rotation.y = 0.5; props.add(g); }
  styla(props);
  const seger = lage === 'seger';
  const H = [['rowan', 1.05, 1.5, -1.1], ['mira', 1.8, 0.2, -1.15], ['pell', 1.9, 2.7, -1.2]];
  await Promise.all(H.map(([n, x, z, rr], i) => figur(n, seger ? { klipp: 'seger', t: 0.9, u: i === 1 ? 'glad' : 'seger', pos: V(x, 0, z), rot: rr + 1.0 } : { t: 0.2 + i * 0.25, pos: V(x, 0, z), rot: rr, u: 'fokus' })));
  if (!seger) await Promise.all([[-1.15, 0.5, 1.15], [-1.85, 2.1, 1.15]].map(([x, z, rr], i) => figur('tornling', { t: 0.3 + i * 0.3, pos: V(x, 0, z), rot: rr, h: 1.75, u: i ? 'skrik' : 'neutral' })));
  cam.fov = 44; cam.position.set(0, 3.0, 12.2); cam.lookAt(0, 1.15, 1.2); if (seger) { cam.fov = 34; cam.position.set(1.0, 2.2, 8.5); cam.lookAt(1.5, 1.0, 1.4); } cam.updateMatrixWorld(); }

const SC = { portratt, helfigur, grupp, borg, karta, strid };
await SC[SCEN]();
for (let i = 0; i < 3; i++) comp.render();
for (const [k, p] of Object.entries(ankare)) ankare[k] = skarm(p);
window.ankare = ankare; window.klar = true;
