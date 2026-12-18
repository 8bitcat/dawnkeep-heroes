// Stridsarenan: välj hjälte, slå, håll in superslaget för att ladda det, kasta trollformler. Törnlingen slår tillbaka.
// ?film=1 stänger av klockan: window.tick(dt) stegar fram och window.gor(...) styr (för filmning och granskning).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clone as skelClone } from 'three/addons/utils/SkeletonUtils.js';
import { LinjePass } from '../linjer.js';
import { FX, V, ease, nySlump, rnd } from './fx.js';
import { HJALTAR, MONSTER, ORDNING } from './drag.js';

const q = new URLSearchParams(location.search), FILM = q.get('film') === '1';
const BAS = window.MODELLER || '../modeller/', ANS = window.ANSIKTEN || '../../blender/ansikten/jpg/';
const $ = (s) => document.querySelector(s);
const FPS = 30;
// ---------- rendering
const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: FILM, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, FILM ? 2 : 1.75)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
$('#scen').prepend(ren.domElement);
const scene = new THREE.Scene();
let gs = 7; const grnd = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);
{ const sky = document.createElement('canvas'); sky.width = 512; sky.height = 512; const sg = sky.getContext('2d');
  const gr = sg.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2c4f9e'); gr.addColorStop(0.5, '#7aa8e0'); gr.addColorStop(1, '#f2dcc8'); sg.fillStyle = gr; sg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = grnd() * 512, y = 120 + grnd() * 200, r = 18 + grnd() * 40; const cg = sg.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, '#ffffffd0'); cg.addColorStop(1, '#ffffff00'); sg.fillStyle = cg; sg.beginPath(); sg.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, 7); sg.fill(); }
  const t = new THREE.CanvasTexture(sky); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.fog = new THREE.Fog('#c8d8ec', 16, 55);
const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight('#fff4e0', '#4a6a3a', 0.95));
const sun = new THREE.DirectionalLight('#fff0d0', 2.0); sun.position.set(-7, 12, -3); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 40 }); sun.shadow.bias = -0.0004; scene.add(sun);
const rim = new THREE.DirectionalLight('#a8c8ff', 1.4); rim.position.set(4, 4, 8); scene.add(rim);
{ const tx = document.createElement('canvas'); tx.width = tx.height = 512; const tg = tx.getContext('2d'); tg.fillStyle = '#5e9a3a'; tg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = grnd() * 512, y = grnd() * 512, r = 20 + grnd() * 60; const c = tg.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, grnd() < 0.3 ? '#9a8452aa' : '#467e32aa'); c.addColorStop(1, '#0000'); tg.fillStyle = c; tg.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) { const x = grnd() * 512, y = grnd() * 512, l = 3 + grnd() * 6; tg.strokeStyle = ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c'][i % 5]; tg.beginPath(); tg.moveTo(x, y); tg.lineTo(x + (grnd() - 0.5) * 3, y - l); tg.stroke(); }
  const gT = new THREE.CanvasTexture(tx); gT.wrapS = gT.wrapT = THREE.RepeatWrapping; gT.repeat.set(14, 14); gT.colorSpace = THREE.SRGBColorSpace; gT.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blade = new THREE.ConeGeometry(0.03, 0.34, 3); blade.translate(0, 0.17, 0);
  const N = 3500, im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }), N); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  for (let i = 0; i < N; i++) { const x = (grnd() - 0.5) * 18, z = -9 + grnd() * 14; if (Math.abs(x - 0.3) < 2 && z > -3 && z < 3.6) { i--; continue; } E.set((grnd() - 0.5) * 0.5, grnd() * 6, (grnd() - 0.5) * 0.5); Q.setFromEuler(E); const s = 0.6 + grnd() * 0.9; S.set(s, s * (0.7 + grnd() * 0.8), s); P.set(x, 0, z); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, C.set(['#7cb446', '#5e9a3a', '#9cc858', '#467e32'][i % 4])); }
  im.receiveShadow = true; scene.add(im);
  const rock = (x, y, z, sx, sy, sz, c) => { const geo = new THREE.IcosahedronGeometry(1, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.12 + Math.sin(v.z * 7.7 - v.y * 4.1) * 0.08); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; scene.add(m); };
  rock(-14, 2, -24, 9, 7, 5, '#9a8a78'); rock(-3, 1.5, -30, 8, 8, 5, '#a89480'); rock(10, 2, -26, 10, 6, 5, '#9a8a78'); rock(20, 1, -20, 6, 9, 5, '#8c7c6a'); rock(-16, 1, 4, 5, 4, 4, '#9a8a78');
  for (let i = 0; i < 6; i++) { const s = 0.2 + grnd() * 0.4; rock(-6 + grnd() * 12, 0, -7 + grnd() * 3, s, s * 0.7, s, '#a8a094'); }
  const tree = (x, z, s) => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 2, 7), new THREE.MeshStandardMaterial({ color: '#7a5030' })); t.position.y = 1; g.add(t);
    [[0, 2.6, 0, 1.3], [0.7, 2.3, 0.3, 0.9], [-0.6, 2.4, -0.2, 1], [0.1, 3.3, 0, 0.85]].forEach(([a, b, c, r], k) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: k % 2 ? '#5ea43e' : '#4c8a36', flatShading: true })); m.position.set(a, b, c); m.castShadow = true; g.add(m); });
    g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); };
  [[-9, -10, 1.4], [-6, -15, 1.2], [7, -13, 1.5], [11, -8, 1.3], [14, -14, 1.6], [-12, 6, 1.3], [13, 5, 1.4]].forEach((a) => tree(...a)); }

// ---------- toon och kontur
const ramp = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const ramp2 = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]), 2, 1); ramp2.minFilter = ramp2.magFilter = THREE.NearestFilter; ramp2.needsUpdate = true;
const rimma = (m, k) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += vec3(1.0, 0.94, 0.86) * smoothstep(0.66, 0.72, rf) * ${k.toFixed(2)}; }\n#include <opaque_fragment>`); }; };
const lineMat = (w) => { const m = new THREE.MeshBasicMaterial({ color: '#1e1424', side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * ${w.toFixed(4)};\n#else\n transformed += normalize(normal) * ${w.toFixed(4)};\n#endif`); }; return m; };
const texLoader = new THREE.TextureLoader();
// ansiktsuttrycken: en bild per uttryck, byts på huvudets material (Carl 18 dec: «arg, glad … precis som anime»)
const UTTRYCK_H = ['neutral', 'blunk', 'arg', 'skrik', 'glad', 'seger', 'ont', 'fokus'], UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod'];
const UTTRYCK_NAMN = { neutral: 'Vanlig', blunk: 'Blinkar', arg: 'Arg', skrik: 'Skriker', glad: 'Glad', seger: 'Seger', ont: 'Ont', fokus: 'Fokus', dod: 'Död' };
const KLIPP_U = { idle: 'neutral', slag1: 'arg', slag2: 'arg', super: 'skrik', trollA: 'fokus', trollB: 'fokus', hit: 'ont', seger: 'seger', ladda: 'fokus', attack: 'skrik', dod: 'dod' };
const ansCache = {};
function ansiktsBild(namn, u) { const k = namn + '-' + u; if (!ansCache[k]) { const t = texLoader.load(`${ANS}${k}.jpg`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; ansCache[k] = t; } return ansCache[k]; }
function styla(root, namn) {
  const add = [];
  root.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.layers.enable(1); const s = o.material;
    const metal = s.metalness > 0.5, face = s.name === 'ansikte', har = /^har/.test(s.name);
    const m = new THREE.MeshToonMaterial({ color: s.color.clone().multiplyScalar(metal ? 1.06 : 1), gradientMap: har || face ? ramp2 : ramp, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity || 1, map: s.map || null });
    if (face) { m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.32; m.emissiveMap = s.map;
      if (ANS && namn) { const t = ansiktsBild(namn, 'neutral'); m.map = t; m.emissiveMap = t; m.needsUpdate = true; }
      (root.userData.ansikten ||= []).push(m); }
    if (s.emissive.getHex() === 0 || face) rimma(m, metal ? 0.55 : 0.35);
    m.name = s.name; o.material = m; if (s.emissive.getHex() === 0 || face) add.push(o); });
  for (const o of add) { const l = o.clone(); l.material = lineMat((/^har/.test(o.material.name) ? 0.0035 : 0.007) / Math.max(o.scale.x, 0.3)); l.castShadow = false; l.layers.disable(1); l.userData.kontur = true;
    if (o.isSkinnedMesh) { o.parent.add(l); l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.scale.copy(o.scale); } else { o.add(l); l.position.set(0, 0, 0); l.rotation.set(0, 0, 0); l.scale.set(1, 1, 1); } }
}
const comp = new EffectComposer(ren); comp.addPass(new RenderPass(scene, cam)); const linjer = new LinjePass(scene, cam); comp.addPass(linjer);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.45, 2.0); comp.addPass(bloom); comp.addPass(new OutputPass());
const F = new FX(scene, cam, ren);

// ---------- laddning av modeller med framsteg
const loader = new GLTFLoader(), cache = {}, laddar = {};
async function hamta(fil, pa) {
  const B64 = !!window.MODELL_B64; // artefakten serverar inte .glb, så där ligger modellerna som base64-text
  const r = await fetch(`${BAS}${fil}${B64 ? '.txt' : '.glb'}`); if (!r.ok) throw new Error(`${fil}: ${r.status}`);
  const tot = +r.headers.get('content-length') || 0, rd = r.body.getReader(), delar = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; delar.push(value); n += value.length; pa?.(n, tot); }
  let buf = new Uint8Array(n); let o = 0; for (const d of delar) { buf.set(d, o); o += d.length; }
  if (B64) { const bin = atob(new TextDecoder().decode(buf).trim()); buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); }
  return new Promise((ok, fel) => loader.parse(buf.buffer, '', ok, fel));
}
function last(fil, pa) { return laddar[fil] || (laddar[fil] = hamta(fil, pa).then((g) => (cache[fil] = g))); }

class Figur {
  constructor(g, namn, def) {
    this.def = def; this.namn = namn; this.root = g.scene; styla(this.root, namn.replace(/^h_/, '')); scene.add(this.root);
    this.mixer = new THREE.AnimationMixer(this.root); this.clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
    this.ben = {}; this.root.traverse((o) => { if (o.isBone) this.ben[o.name] = o; });
    this.obj = {}; this.root.traverse((o) => { if (!o.isBone && !this.obj[o.name]) this.obj[o.name] = o; });
    this.akt = null; this.prev = null; this.blend = 0; this.klipp = null; this.t = 0; this.loop = null;
    this.spets = {}; for (const v of def.vapen || []) this.spets[v] = this.matVapen(v);
    this.kort = namn.replace(/^h_/, ''); this.uttryckLista = def.hp ? UTTRYCK_M : UTTRYCK_H; this.basU = 'neutral'; this.tillf = null; this.blink = 2 + rnd() * 2; this.visadU = 'neutral';
    if (ANS) for (const u of this.uttryckLista) ansiktsBild(this.kort, u);
    this.pos = new THREE.Vector3(); this.hem = new THREE.Vector3(); this.spela('idle', { loop: [0, 1] });
  }
  // visar ett uttryck en stund, sedan tillbaka till det som hör till rörelsen
  uttryck(u, sek = 0.8) { if (this.uttryckLista.includes(u)) this.tillf = { u, t: sek }; }
  stegAnsikte(dt) { if (!ANS) return; let u = this.basU;
    if (this.tillf) { this.tillf.t -= dt; if (this.tillf.t <= 0) this.tillf = null; else u = this.tillf.u; }
    if (!this.tillf && u === 'neutral') { this.blink -= dt; if (this.blink < 0) { u = 'blunk'; if (this.blink < -0.13) this.blink = 2.2 + rnd() * 2.5; } }
    if (u !== this.visadU) { this.visadU = u; const t = ansiktsBild(this.kort, u); for (const m of this.root.userData.ansikten || []) { m.map = t; m.emissiveMap = t; } } }
  matVapen(n) { const o = this.obj[n]; if (!o) return null; const bb = new THREE.Box3(), inv = new THREE.Matrix4(); this.root.updateMatrixWorld(true); inv.copy(o.matrixWorld).invert();
    o.traverse((m) => { if (m.isMesh && !m.userData.kontur) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv); bb.union(b); } });
    const d = bb.max.clone().sub(bb.min), ax = d.x > d.y ? (d.x > d.z ? 'x' : 'z') : (d.y > d.z ? 'y' : 'z');
    const a = new THREE.Vector3(), b = new THREE.Vector3(); a[ax] = Math.abs(bb.max[ax]) > Math.abs(bb.min[ax]) ? bb.max[ax] : bb.min[ax]; b[ax] = a[ax] * 0.3; return { o, a, b }; }
  spela(namn, { loop = null, fart = 1 } = {}) { const c = this.clips[namn]; if (!c) return;
    if (this.akt) { if (this.prev) this.prev.stop(); this.prev = this.akt; this.blend = 0.12; }
    this.akt = this.mixer.clipAction(c); this.akt.reset(); this.akt.play(); this.akt.paused = true; this.akt.setEffectiveWeight(1); this.klipp = c; this.t = 0; this.loop = loop; this.fart = fart; this.namnKlipp = namn; this.basU = KLIPP_U[namn] || 'neutral'; }
  klar() { return !this.loop && this.t >= this.klipp.duration; }
  update(dt) { this.t += dt * this.fart; const d = this.klipp.duration; let tc = this.t;
    if (this.loop) { const [a, b] = this.loop.map((x) => x * d); if (tc > b) tc = a + ((tc - a) % Math.max(b - a, 1e-3)); } else tc = Math.min(tc, d - 1e-4);
    this.akt.time = tc;
    if (this.prev) { this.blend -= dt; const w = Math.max(this.blend / 0.12, 0); this.prev.setEffectiveWeight(w); this.akt.setEffectiveWeight(1 - w); if (w <= 0) { this.prev.stop(); this.prev = null; this.akt.setEffectiveWeight(1); } }
    this.mixer.update(0); this.root.position.copy(this.pos); this.stegAnsikte(dt); }
  punkt(n) { const w = new THREE.Vector3();
    if (this.spets[n]) { const s = this.spets[n]; return s.o.localToWorld(s.a.clone()); }
    if (n === 'hand_l' || n === 'hand_r' || n === 'fot_r' || n === 'fot_l') { const b = this.ben[n.replace('fot', 'foot')]; if (!b) return this.punkt('brost'); b.getWorldPosition(w); const p = new THREE.Vector3(); b.parent.getWorldPosition(p); return w.clone().add(w.clone().sub(p).normalize().multiplyScalar(n.startsWith('fot') ? 0.12 : 0.09)); }
    if (n === 'brost') { (this.ben.chest || this.root).getWorldPosition(w); return w.add(V(0, 0.05, 0)); }
    if (n === 'huvud') { (this.ben.head || this.root).getWorldPosition(w); return w.add(V(0, 0.15, 0)); }
    if (n === 'mark') return this.pos.clone().setY(0.02);
    if (this.obj[n]) { this.obj[n].getWorldPosition(w); return w; }
    return this.pos.clone().add(V(0, 1, 0)); }
  sparPunkter(n) { if (this.spets[n]) { const s = this.spets[n]; return () => [s.o.localToWorld(s.b.clone()), s.o.localToWorld(s.a.clone())]; }
    const b = this.ben[n.replace('fot', 'foot')]; return () => { const p = new THREE.Vector3(), w = new THREE.Vector3(); b.parent.getWorldPosition(p); b.getWorldPosition(w); const d = w.clone().sub(p).normalize(); return [w.clone(), w.clone().add(d.multiplyScalar(n.startsWith('fot') ? 0.2 : 0.14))]; }; }
  visa(b) { this.root.visible = b; }
  ta_bort() { scene.remove(this.root); }
}

// ---------- spelet
const HEM_H = V(0.9, 0, 2.2), HEM_M = V(-0.3, 0, -1.3);
const FRAM = HEM_M.clone().sub(HEM_H).setY(0).normalize(), SIDA = new THREE.Vector3().crossVectors(FRAM, V(0, 1, 0)).normalize();
const vinkel = (fran, till) => Math.atan2(till.x - fran.x, till.z - fran.z);
let hj = null, mo = null, valdNamn = q.get('hjalte') || 'rowan';
const S = { tid: 0, hand: null, mhand: null, later: [], ladd: null, monHP: 420, monMax: 420, hjHP: 260, hjMax: 260, kombo: 0, kombT: 0, raknare: 0, dod: false, demo: null, fart: 1 };

function ctx(fig, mal, extra = {}) {
  const c = { F, k: 1, niva: 0,
    p: (n) => { if (n === 'mal') return mal.punkt('brost'); if (n === 'malmark') return mal.punkt('mark'); if (n === 'malhuvud') return mal.punkt('huvud');
      if (n === 'spets') return fig.punkt((fig.def.vapen || [])[0] || 'hand_r'); if (n === 'greppvapen') { const v = (fig.def.vapen || [])[0]; return v ? fig.punkt(v + '§grepp') : fig.punkt('hand_l'); }
      if (n === 'handmitt') return fig.punkt('hand_l').lerp(fig.punkt('hand_r'), 0.5).add(FRAM.clone().multiplyScalar(0.1));
      if (n === 'hjaltebrost') return mal.punkt('brost'); if (n === 'hjaltemark') return mal.punkt('mark'); return fig.punkt(n); },
    traff: (skada, o = {}) => traffMonster(Math.round(skada), o), skadaHjalte: (s) => traffHjalte(s),
    lak: (n) => { hj.uttryck('glad', 1.0); S.hjHP = Math.min(S.hjMax, S.hjHP + n); siffra(`+${n}`, 'lak', hj.punkt('huvud')); hud(); },
    text: (t, f, vem) => siffra(t, 'text', (vem === 'mal' ? mo : vem === 'hjalte' ? hj : fig).punkt('huvud').add(V(0, 0.25, 0)), f),
    ekon: () => eko(fig), dolj: (b) => fig.visa(!b), fram: () => FRAM.clone().multiplyScalar(fig === hj ? 1 : -1),
    later: (f, fn) => S.later.push({ t: S.tid + f / FPS, fn }), ...extra };
  return c;
}
// greppet på vapnet (för bågen: där pilen sitter)
const origPunkt = Figur.prototype.punkt;
Figur.prototype.punkt = function (n) { if (n.endsWith('§grepp')) { const o = this.obj[n.split('§')[0]]; const w = new THREE.Vector3(); if (o) o.getWorldPosition(w); return w; } return origPunkt.call(this, n); };

function eko(fig) { const k = skelClone(fig.root); k.traverse((o) => { o.layers.disable(1); if (o.userData.kontur) o.visible = false; }); k.position.copy(fig.root.position); k.quaternion.copy(fig.root.quaternion); k.scale.copy(fig.root.scale);
  const bn = {}; k.traverse((o) => { if (o.isBone) bn[o.name] = o; }); for (const n in fig.ben) if (bn[n]) { bn[n].position.copy(fig.ben[n].position); bn[n].quaternion.copy(fig.ben[n].quaternion); bn[n].scale.copy(fig.ben[n].scale); }
  F.eko(k, { farg: fig.def.glod, liv: 0.35, a: 0.5 }); }

// en handling: ett drag som spelas av en figur
function starta(fig, mal, namn, d, { k = 1, niva = 0, klipp = namn } = {}) {
  const c = ctx(fig, mal, { k, niva }); const h = { fig, mal, namn, d, c, t: 0, f: -1, klar: false, klipp };
  fig.spela(klipp); const dur = fig.klipp.duration;
  h.dur = dur; h.fran = fig.pos.clone(); h.dit = d.narstrid ? mal.pos.clone().add(fig.pos.clone().sub(mal.pos).setY(0).normalize().multiplyScalar(d.avst || 1.15)) : fig.pos.clone();
  for (const s of d.spar || []) S.later.push({ t: S.tid + s[0] / FPS, fn: () => F.spar(fig.sparPunkter(s[2]), { c0: s[3], c1: s[4], liv: (s[1] - s[0]) / FPS, bredd: s[5] || 1 }) });
  return h;
}
function stegHandling(h, dt) {
  h.t += dt; const fr = Math.floor(h.t * FPS + 1e-6);
  for (let f = h.f + 1; f <= fr; f++) { const fn = h.d.fx?.[f]; if (fn) try { fn(h.c); } catch (e) { console.error(e); } }
  h.f = Math.max(h.f, fr);
  const ut = Math.min(h.t / 0.2, 1), hem = h.t > h.dur ? Math.min((h.t - h.dur) / 0.3, 1) : 0;
  if (h.d.narstrid) h.fig.pos.lerpVectors(h.fran, h.dit, ease(ut) * (1 - ease(hem)));
  if (h.t > h.dur && !h.ute) { h.ute = true; h.fig.spela('idle', { loop: [0, 1] }); }
  if (h.t > h.dur + (h.d.narstrid ? 0.3 : 0.05)) { h.fig.pos.copy(h.fran); h.klar = true; }
}

// ---------- skador och siffror
function traffMonster(s, o = {}) {
  if (!mo || S.dod) return; S.monHP = Math.max(0, S.monHP - s); siffra(`${s}`, o.krit ? 'krit' : o.liten ? 'liten' : 'vanlig', mo.punkt('huvud').add(V(rnd() * 0.4 - 0.2, 0, 0)));
  if (!o.tyst && !(S.mhand && !S.mhand.klar)) mo.spela('hit'); else mo.uttryck('ont', 0.3);
  S.knuff = Math.max(S.knuff || 0, o.kraft ?? 0.25); hud();
  if (S.monHP <= 0) { S.dod = true; S.mhand = null; mo.spela('dod'); S.dodT = 0; }
}
function traffHjalte(s) { S.hjHP = Math.max(20, S.hjHP - s); siffra(`${s}`, 'ont', hj.punkt('huvud')); if (!S.hand && !S.ladd) hj.spela('hit'); hud(); }
const siffror = [];
function siffra(text, typ, pos, farg) { const el = document.createElement('div'); el.className = 'tal ' + typ; el.textContent = text; if (farg) el.style.color = farg; $('#tal').append(el); siffror.push({ el, pos: pos.clone(), t: 0, typ }); }
function stegSiffror(dt) { const W = ren.domElement.clientWidth, H = ren.domElement.clientHeight;
  for (let i = siffror.length - 1; i >= 0; i--) { const s = siffror[i]; s.t += dt; const liv = s.typ === 'text' ? 1.4 : 1.1; if (s.t > liv) { s.el.remove(); siffror.splice(i, 1); continue; }
    const p = s.pos.clone().add(V(0, s.t * 0.5, 0)).project(cam); const sc = s.t < 0.1 ? 0.4 + s.t / 0.1 * 1.0 : s.t < 0.22 ? 1.4 - (s.t - 0.1) / 0.12 * 0.4 : 1;
    s.el.style.transform = `translate(${((p.x + 1) / 2 * W).toFixed(1)}px,${((1 - p.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%) scale(${(sc * (s.typ === 'krit' ? 1.35 : 1)).toFixed(3)})`; s.el.style.opacity = s.t > liv - 0.3 ? (liv - s.t) / 0.3 : 1; } }
function hud() { $('#mhp i').style.width = (100 * S.monHP / S.monMax) + '%'; $('#mhpt').textContent = `${S.monHP} / ${S.monMax}`; $('#hhp i').style.width = (100 * S.hjHP / S.hjMax) + '%'; $('#hhpt').textContent = `${S.hjHP} / ${S.hjMax}`; if (hj) $('#hhpn').textContent = hj.def.namn; }
function banner(t, sub, f) { const b = $('#banner'); b.querySelector('b').textContent = t; b.querySelector('small').textContent = sub; b.style.setProperty('--f', f || '#ffd060'); b.classList.remove('syns'); void b.offsetWidth; b.classList.add('syns'); }

// ---------- kameran
const kam = { pos: V(), look: V(), fov: 45, lage: 'bas', k: 3 };
function kamMal() { const portr = innerWidth < innerHeight, z = portr ? 1.4 : 1, P = hj ? hj.pos.clone() : HEM_H.clone(), up = V(0, 1, 0);
  const L = (pos, look, fov) => ({ pos, look, fov: portr ? fov + 10 : fov });
  switch (kam.lage) {
    case 'narstrid': { const c = P.clone().addScaledVector(FRAM, 0.55); return L(c.clone().addScaledVector(SIDA, 3.3 * z).addScaledVector(FRAM, 0.3).addScaledVector(up, 1.35), c.clone().addScaledVector(up, 1.0), 40); }
    case 'laddning': return L(P.clone().addScaledVector(FRAM, 2.5 * z).addScaledVector(SIDA, 1.3 * z).addScaledVector(up, 0.75), P.clone().addScaledVector(up, 1.0), 40);
    case 'troll': { const mid = P.clone().lerp(HEM_M, 0.5); return L(P.clone().addScaledVector(FRAM, -2.6 * z).addScaledVector(SIDA, 2.6 * z).addScaledVector(up, 2.2 * z), mid.addScaledVector(up, 0.9), 44); }
    case 'monster': { const c = P.clone().addScaledVector(FRAM, -0.6); return L(c.clone().addScaledVector(SIDA, 3.4 * z).addScaledVector(up, 1.4), c.clone().addScaledVector(FRAM, 0.6).addScaledVector(up, 1.0), 40); }
    case 'ansikte': { const f = kam.fig || hj, ann = f === hj ? mo : hj, h = f.punkt('huvud').add(V(0, f === mo ? -0.12 : -0.1, 0)), dir = ann.pos.clone().sub(f.pos).setY(0).normalize();
      return { pos: h.clone().addScaledVector(dir, f === mo ? 1.35 : 1.05).add(V(0, -0.02, 0)), look: h, fov: 32 }; }
    case 'seger': return L(P.clone().addScaledVector(FRAM, 0.9 * z).addScaledVector(SIDA, 2.4 * z).addScaledVector(up, 1.0), P.clone().addScaledVector(up, 1.05), 40);
    default: return L(P.clone().addScaledVector(FRAM, -3.6 * z).addScaledVector(SIDA, 2.0 * z).addScaledVector(up, 2.1 * z), P.clone().addScaledVector(FRAM, 1.8).addScaledVector(up, 0.85), 42);
  } }
function kamera(lage, k = 3, klipp = false) { kam.lage = lage; kam.k = k; if (klipp) { const m = kamMal(); kam.pos.copy(m.pos); kam.look.copy(m.look); kam.fov = m.fov; } }
// kameran glider runt hjälten (vinkel och avstånd för sig), så att den aldrig åker rakt igenom figuren när den byter sida
const sfA = new THREE.Spherical(), sfB = new THREE.Spherical();
function stegKamera(dt) { const m = kamMal(), a = 1 - Math.exp(-dt * kam.k);
  sfA.setFromVector3(kam.pos.clone().sub(kam.look)); sfB.setFromVector3(m.pos.clone().sub(m.look));
  let dT = sfB.theta - sfA.theta; dT = Math.atan2(Math.sin(dT), Math.cos(dT));
  sfA.radius += (sfB.radius - sfA.radius) * a; sfA.phi += (sfB.phi - sfA.phi) * a; sfA.theta += dT * a;
  kam.look.lerp(m.look, a); kam.pos.setFromSpherical(sfA).add(kam.look); kam.fov += (m.fov - kam.fov) * a;
  const s = F.skak, t = S.tid; cam.position.copy(kam.pos).add(V(Math.sin(t * 91) * s, Math.cos(t * 77) * s, Math.sin(t * 63) * s * 0.5)); cam.lookAt(kam.look); if (Math.abs(cam.fov - kam.fov) > 0.01) { cam.fov = kam.fov; cam.updateProjectionMatrix(); F.resize(ren.domElement.clientHeight); } }

// ---------- styrning
const def = () => HJALTAR[valdNamn];
function upptagen() { return (S.hand && !S.hand.klar) || S.ladd || (S.mhand && !S.mhand.klar) || S.dod || S.ans; }
// knappen Ansikten: kameran går nära hjältens ansikte och visar alla uttryck, sedan törnlingens
function ansikten() { if (S.ans) { slutAns(); return; } if (upptagen()) return; S.ans = { lista: [...hj.uttryckLista.map((u) => [hj, u]), ...mo.uttryckLista.map((u) => [mo, u])], i: -1, t: 0 }; $('#bAns').setAttribute('aria-pressed', 'true'); $('#banner').style.top = '74%'; }
function slutAns() { S.ans = null; hj.tillf = mo.tillf = null; kam.fig = null; kamera('bas', 2.5); $('#bAns').setAttribute('aria-pressed', 'false'); $('#banner').style.top = ''; }
function stegAns(dt) { const A = S.ans; if (!A) return; A.t -= dt; if (A.t > 0) return; A.i++; if (A.i >= A.lista.length) { slutAns(); return; }
  const [fig, u] = A.lista[A.i]; const ny = kam.fig !== fig; kam.fig = fig; kamera('ansikte', ny ? 4 : 8); fig.uttryck(u, 99); (fig === hj ? mo : hj).tillf = null;
  banner(UTTRYCK_NAMN[u], fig === hj ? hj.def.namn : 'Törnling', fig === hj ? def().glod : '#a8ff60'); A.t = ny ? 1.6 : 1.15; }
function gorDrag(namn, o = {}) { if (!hj || !mo) return false; if (upptagen() && !o.tvinga) return false; const d = def().drag[namn]; if (!d) return false;
  S.hand = starta(hj, mo, namn, d, o); banner(d.namn, namn === 'super' ? `Nivå ${o.niva || 1}` : def().namn, def().glod);
  kamera(namn === 'seger' ? 'seger' : d.narstrid ? 'narstrid' : d.sjalv ? 'laddning' : 'troll', namn === 'super' ? 6 : 5); S.raknare++; return true; }
function slag() { if (upptagen()) return; const n = S.tid - S.kombT < 1.6 && S.kombo === 1 ? 'slag2' : 'slag1'; S.kombo = n === 'slag1' ? 1 : 0; S.kombT = S.tid; gorDrag(n); }
function laddaStart() { if (upptagen()) return; S.ladd = { t: 0, niva: 0 }; hj.spela('ladda', { loop: [10 / 30, 1] }); kamera('laddning', 2.2);
  S.ladd.aura = F.aura(() => hj.pos, { farg: def().glod, niva: () => S.ladd ? S.ladd.niva : 3 }); banner('Laddar …', 'Håll inne', def().glod); }
function laddaSlut() { const L = S.ladd; if (!L) return; S.ladd = null; L.aura.stopp(); $('#vinj').style.opacity = 0; $('#bS').style.setProperty('--p', 0); $('#bS').dataset.n = '';
  if (L.niva === 0) { hj.spela('idle', { loop: [0, 1] }); kamera('bas', 3); slag(); return; }
  gorDrag('super', { k: 1 + (L.niva - 1) * 0.3, niva: L.niva }); }
function stegLadd(dt) { const L = S.ladd; if (!L) return; L.t += dt; const n = L.t < 0.45 ? 0 : L.t < 1.1 ? 1 : L.t < 1.9 ? 2 : 3;
  if (n > L.niva) { L.niva = n; if (n >= 3) hj.basU = 'skrik'; F.ring(hj.punkt('mark'), { farg: def().glod, r1: 2.2 + n * 0.5, liv: 0.5 }); F.burst(hj.punkt('brost'), 20 + n * 10, { typ: 'stjarna', farg: '#fff', farg2: def().glod, s: [0.14, 0.02], fart: 3, livP: 0.6 });
    F.skaka(0.03 * n); F.lampa(hj.punkt('brost'), def().glod, 20 + n * 10, 0.4); siffra(`NIVÅ ${n}`, 'niva', hj.punkt('huvud').add(V(0, 0.3, 0)), n >= 3 ? '#fff4c0' : def().glod); }
  F.skaka(L.niva >= 3 ? 0.012 : 0); $('#vinj').style.opacity = Math.min(L.t / 2, 1) * 0.75; $('#vinj').style.setProperty('--f', def().glod);
  $('#bS').style.setProperty('--p', Math.min(L.t / 1.9, 1)); $('#bS').dataset.n = L.niva ? `Nivå ${L.niva}` : ''; }
function monsterAnfall() { if (!mo || upptagen()) return; const d = MONSTER.h_tornling.drag.attack; S.mhand = starta(mo, hj, 'attack', d); banner(d.namn, 'Törnling', '#a8ff60'); kamera('monster', 6); }

// ---------- välja hjälte
async function valj(namn) {
  valdNamn = namn; S.hand = null; S.ladd = null; document.querySelectorAll('#val button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === namn));
  ritaKnappar(); visaLaddning(true);
  const tot = {}, vis = () => { const t = Object.values(tot).reduce((a, b) => a + b[0], 0), m = Object.values(tot).reduce((a, b) => a + (b[1] || 2e6), 0); $('#laddtext').textContent = `Laddar ${def().namn} … ${(t / 1e6).toFixed(1)} av ${(m / 1e6).toFixed(1)} MB`; $('#laddbar i').style.width = (100 * t / m) + '%'; };
  const [g, gm] = await Promise.all([last('h_' + namn, (a, b) => { tot.h = [a, b]; vis(); }), last('h_tornling', (a, b) => { tot.m = [a, b]; vis(); })]);
  if (valdNamn !== namn) return;
  if (hj) hj.ta_bort(); hj = new Figur({ scene: skelClone(g.scene), animations: g.animations }, 'h_' + namn, HJALTAR[namn]);
  if (!mo) { mo = new Figur({ scene: skelClone(gm.scene), animations: gm.animations }, 'h_tornling', MONSTER.h_tornling); mo.root.scale.setScalar(1.15); mo.pos.copy(HEM_M); mo.root.rotation.y = vinkel(HEM_M, HEM_H); }
  hj.pos.copy(HEM_H); hj.root.rotation.y = vinkel(HEM_H, HEM_M); S.hjHP = S.hjMax; hud(); kamera('bas', 3, !kam.init); kam.init = true; visaLaddning(false);
  if (!FILM) setTimeout(forladda, 1500);
}
function forladda() { for (const n of ORDNING) last('h_' + n).catch(() => {}); }
function visaLaddning(b) { $('#laddning').hidden = !b; }
function ritaKnappar() { const d = def(); $('#bA').querySelector('b').textContent = d.drag.trollA.namn; $('#bB').querySelector('b').textContent = d.drag.trollB.namn;
  $('#bS').querySelector('small').textContent = d.drag.super.namn + ' · håll in'; $('#bSlag').querySelector('small').textContent = `${d.drag.slag1.namn} · ${d.drag.slag2.namn}`;
  $('#lista').innerHTML = ['slag1', 'slag2', 'ladda', 'super', 'trollA', 'trollB', 'hit', 'seger'].map((k) => `<li><b>${{ slag1: 'Slag 1', slag2: 'Slag 2', ladda: 'Laddning', super: 'Superslag', trollA: 'Förmåga 1', trollB: 'Förmåga 2', hit: 'Träff', seger: 'Seger' }[k]}</b> ${k === 'ladda' ? 'Håll in superslaget' : k === 'hit' ? 'När törnlingen slår' : (d.drag[k]?.namn || '')}</li>`).join('');
  document.documentElement.style.setProperty('--hj', d.glod); }
function ritaVal() { $('#val').innerHTML = ORDNING.map((n) => `<button data-n="${n}" aria-pressed="${n === valdNamn}" style="--c:${HJALTAR[n].glod}"><i></i>${HJALTAR[n].namn}<small>${HJALTAR[n].klass}</small></button>`).join('');
  $('#val').onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.n !== valdNamn) valj(b.dataset.n); }; }

// ---------- visa alla: spelar hjältens drag i ordning
const DEMO = [['slag1', 1.2], ['slag2', 1.3], ['ladda', 2.4], ['trollA', 1.8], ['trollB', 2.0], ['monster', 2.0], ['dodSeger', 0]];
function demo() { if (S.demo) { S.demo = null; $('#bDemo').setAttribute('aria-pressed', 'false'); return; } S.demo = { i: 0, vanta: 0.3 }; $('#bDemo').setAttribute('aria-pressed', 'true'); }
function stegDemo(dt) { const D = S.demo; if (!D || upptagen()) return; D.vanta -= dt; if (D.vanta > 0) return; const [n, v] = DEMO[D.i] || [];
  if (!n) { S.demo = null; $('#bDemo').setAttribute('aria-pressed', 'false'); return; }
  if (n === 'ladda') { laddaStart(); S.later.push({ t: S.tid + v, fn: () => laddaSlut() }); D.i++; D.vanta = 0.8; return; }
  if (n === 'monster') { monsterAnfall(); D.i++; D.vanta = 1; return; }
  if (n === 'dodSeger') { S.monHP = Math.min(S.monHP, 1); traffMonster(1, { tyst: true }); D.i++; D.vanta = 3.5; return; }
  gorDrag(n); D.i++; D.vanta = 0.5; }

// ---------- huvudslingan
function steg(dtReal) {
  let dt = dtReal; if (F.hitstop > 0) { F.hitstop -= dtReal; dt = 0; } else if (F.slowmo > 0) { F.slowmo -= dtReal; dt *= F.slowF; }
  dt *= S.fart; S.tid += dt;
  for (let i = S.later.length - 1; i >= 0; i--) if (S.later[i].t <= S.tid) { const l = S.later[i]; S.later.splice(i, 1); try { l.fn(); } catch (e) { console.error(e); } }
  if (hj && mo) {
    if (S.hand) { stegHandling(S.hand, dt); if (S.hand.klar) { S.hand = null; if (!S.ladd && !S.dod) kamera('bas', 2.2); } }
    if (S.mhand) { stegHandling(S.mhand, dt); if (S.mhand.klar) { S.mhand = null; kamera('bas', 2.2); } }
    stegLadd(dt);
    if (!S.hand && !S.ladd && hj.namnKlipp !== 'idle' && hj.klar()) hj.spela('idle', { loop: [0, 1] });
    if (!S.mhand && !S.dod && mo.namnKlipp !== 'idle' && mo.klar()) mo.spela('idle', { loop: [0, 1] });
    // knuff bakåt för monstret
    S.knuff = (S.knuff || 0) * Math.exp(-dt * 5); if (!S.mhand) mo.pos.copy(HEM_M).addScaledVector(FRAM, S.knuff * 0.8);
    if (S.dod) { S.dodT += dt; if (S.dodT > 0.6 && !S.segrat) { S.segrat = true; gorDrag('seger', { tvinga: true }); }
      if (S.dodT > 1.0 && S.dodT < 1.5) F.burst(mo.punkt('mark').add(V(0, 0.3, 0)), 2, { typ: 'lov', farg: '#9ad860', farg2: '#3a6a2a', s: [0.14, 0.1], fart: 1, upp: 1.4, livP: 1.4, radie: 0.6 });
      if (S.dodT > 1.5) mo.root.scale.setScalar(1.15 * Math.max(0, 1 - (S.dodT - 1.5) / 0.4));
      if (S.dodT > 3.2) { S.dod = false; S.segrat = false; S.monHP = S.monMax; mo.spela('idle', { loop: [0, 1] }); mo.root.scale.setScalar(1.15); F.ring(mo.punkt('mark'), { farg: '#a8ff60', r1: 2, liv: 0.6 }); F.burst(mo.punkt('mark').add(V(0, 0.5, 0)), 30, { typ: 'lov', farg: '#c8ff90', farg2: '#3a8a3a', s: [0.14, 0.1], fart: 2, upp: 2, livP: 1 }); hud(); } }
    hj.update(dt); mo.update(dt); hj.root.rotation.y = vinkel(hj.pos, mo.pos); if (!S.dod) mo.root.rotation.y = vinkel(mo.pos, hj.pos);
    stegDemo(dtReal); stegAns(dtReal);
  }
  F.update(dt); stegSiffror(dtReal); stegKamera(dtReal);
  $('#flash').style.background = F.blixt.farg; $('#flash').style.opacity = F.blixt.a.toFixed(3);
  comp.render();
}
function storlek() { const el = $('#scen'), W = el.clientWidth, H = el.clientHeight; ren.setSize(W, H); comp.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); F.resize(H); }
addEventListener('resize', storlek);

// ---------- knappar
function knappar() {
  $('#bSlag').onclick = slag; $('#bA').onclick = () => gorDrag('trollA'); $('#bB').onclick = () => gorDrag('trollB'); $('#bM').onclick = monsterAnfall; $('#bDemo').onclick = demo; $('#bAns').onclick = ansikten;
  const s = $('#bS'); let ned = false;
  s.addEventListener('pointerdown', (e) => { e.preventDefault(); s.setPointerCapture?.(e.pointerId); ned = true; laddaStart(); });
  const upp = () => { if (!ned) return; ned = false; laddaSlut(); }; s.addEventListener('pointerup', upp); s.addEventListener('pointercancel', upp); s.addEventListener('lostpointercapture', upp);
  s.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { if (e.repeat) return; if (e.key === ' ' && !ned) { ned = true; laddaStart(); e.preventDefault(); } if (e.key === 'a') slag(); if (e.key === '1') gorDrag('trollA'); if (e.key === '2') gorDrag('trollB'); if (e.key === 'm') monsterAnfall(); });
  addEventListener('keyup', (e) => { if (e.key === ' ') upp(); });
}

// ---------- start
ritaVal(); knappar(); storlek(); nySlump(4242);
await valj(valdNamn);
let last0 = performance.now();
if (!FILM) { const loop = (t) => { const dt = Math.min((t - last0) / 1000, 0.05); last0 = t; steg(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
// styrning för filmning: gor('slag1') | gor('super', {niva}) | gor('ladda', sek) | gor('monster')
window.tick = (dt = 1 / 30) => steg(dt);
window.gor = async (n, o = {}) => { if (n === 'ansikten') { ansikten(); return true; } if (n === 'valj') { await valj(o.hjalte); return true; } if (n === 'monster') return monsterAnfall(); if (n === 'ladda') { laddaStart(); return true; } if (n === 'slapp') { laddaSlut(); return true; }
  if (n === 'doda') { S.monHP = 1; traffMonster(1, { tyst: true }); return true; } if (n === 'super') { S.ladd = null; return gorDrag('super', { k: 1 + ((o.niva || 3) - 1) * 0.3, niva: o.niva || 3 }); } return gorDrag(n); };
window.lage = () => ({ ans: !!S.ans, hand: S.hand && !S.hand.klar ? S.hand.namn : null, mhand: !!(S.mhand && !S.mhand.klar), dod: S.dod, ladd: !!S.ladd, hp: S.monHP });
window.F = F; window.S = S;
window.klar = true; $('#start').hidden = true;
