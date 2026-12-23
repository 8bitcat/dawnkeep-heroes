// Motorn i provspelet: en renderare för alla skärmar (borgen, kartan, striden), toon-stil med kontur och inre linjer,
// laddning av Blender-modellerna och figurerna med klipp och ansiktsuttryck (samma som stridsarenan).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clone as skelClone } from 'three/addons/utils/SkeletonUtils.js';
import { LinjePass } from '../linjer.js';
import { V, rnd } from '../arena/fx.js';
import { malad, konturMat, satStil, anvandStil, vaxLov } from './stil.js';

export { THREE, V, skelClone };
export const TEST = new URLSearchParams(location.search).get('test') === '1';
const BAS = window.MODELLER || '../modeller/', ANS = window.ANSIKTEN || '../../blender/ansikten/jpg/';

// ---------- renderaren
export const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: TEST, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.toneMapping = THREE.NoToneMapping; ren.toneMappingExposure = 1.0;
export const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
const pass = new RenderPass(new THREE.Scene(), cam), comp = new EffectComposer(ren, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(pass);
const linjer = new LinjePass(pass.scene, cam); comp.addPass(linjer);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.55, 1.35); comp.addPass(bloom); comp.addPass(new OutputPass());
// orkar telefonen inte hålla ~40 bilder i sekunden sänks upplösningen i två steg (1,75 → 1,45 → 1,2); den höjs aldrig igen, så att bilden inte pendlar.
// Bara den inre ytan (comp) ändras. Ändras själva dukens storlek under spel slutar Safaris motor att visa hela 3D-världen (APPLE-FEL.md, 22 dec)
const TAKT = { sist: 0, sum: 0, n: 0, pr: ren.getPixelRatio() };
function anpassa() { const nu = performance.now(), d = nu - TAKT.sist; TAKT.sist = nu; if (TEST || d > 120 || document.hidden) return; TAKT.sum += d; if (++TAKT.n < 90) return; const snitt = TAKT.sum / TAKT.n, pr = TAKT.pr; TAKT.sum = TAKT.n = 0;
  if (snitt > 25 && pr > 1.2) { TAKT.pr = pr > 1.45 ? 1.45 : 1.2; comp.setPixelRatio(TAKT.pr); } }
export function rendera(scene) { anpassa(); anvandStil(scene, cam); pass.scene = scene; linjer.scene = scene; comp.render(); }
// duken får sin storlek en gång; ändras fönstret (iPad) sträcker CSS den, och kameran och den inre ytan följer det nya måttet
let dukSatt = false;
export function storlek(W, H) { if (!W || !H) return; if (!dukSatt) { ren.setSize(W, H, false); dukSatt = true; } comp.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); }

// en värld = en egen scen med himmel, sol och fyllnadsljus
export function nyVarld({ sol = '#fff0d0', solI = 2.0, himmelLjus = '#fff4e0', mark = '#4a6a3a', hemiI = 0.95, solPos = [-7, 12, 5], skugga = 12, stil = {} } = {}) {
  const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(himmelLjus, mark, hemiI); scene.add(hemi);
  const sun = new THREE.DirectionalLight(sol, solI); sun.position.set(...solPos); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -skugga, right: skugga, top: skugga, bottom: -skugga, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.2; satStil(scene, sun, stil); scene.add(sun); scene.add(sun.target);
  const rim = new THREE.DirectionalLight('#a8c8ff', 0.0); rim.position.set(5, 4, -6); scene.add(rim);
  const props = new THREE.Group(); scene.add(props);
  return { scene, hemi, sun, rim, props };
}

// ---------- den målade stilen och konturen (allt ljus och all färg räknas i stil.js)
export const FARGER = [null, '#8a9cff', '#ff9a7a', '#9ae0a0'], FARGBAR = /^(rustning|rustning_mork|tyg|tyg_mork|underdrakt)$/;
const LOVMAT = /^(lov|lov_ljus|lov_mork|barr|barr_ljus)$/, HUD = /^(hud|ansikte|tunga)$/;
// gör om allt under root till den målade stilen med kontur. linje = konturens tjocklek, ton = färg som multipliceras in
// (monster i annan färg), figur = hjälte eller monster (annars miljö, som får markens färg i foten)
export function styla(root, { linje = 0.007, ton = null, figur = false } = {}) {
  const add = [], tonF = ton ? new THREE.Color(ton) : null;
  root.traverse((o) => { if (!o.isMesh || o.userData.ingenStil || o.userData.kontur || o.userData.stylad) return; o.userData.stylad = true; const s = o.material, bak = o.userData.ingenLinje, lov = LOVMAT.test(s.name), lyser = s.emissive && s.emissive.getHex() !== 0;
    o.castShadow = !bak; o.receiveShadow = true; if (lov) o.layers.enable(2); else if (!bak) o.layers.enable(1);
    const metal = s.metalness > 0.5, face = s.name === 'ansikte', har = figur && /^har/.test(s.name), c = s.color.clone(); if (tonF && !face) c.multiply(tonF);
    // helsvarta ytor (underdräkt, mörk metall) lyfts till en mörk ton med färg, så att formerna syns
    if (!face && !lyser) { const h = {}; c.getHSL(h); if (h.l < 0.07) { c.lerp(new THREE.Color(figur ? '#4c4a7a' : '#5a4658'), 0.50 * (1 - h.l / 0.07) + 0.12); } }
    const m = malad({ color: c, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity || 1, map: s.map || null, transparent: s.transparent, opacity: s.opacity, side: s.side }, lov ? 'lov' : HUD.test(s.name) && figur ? 'hud' : har ? 'har' : metal ? 'metall' : figur ? 'figur' : 'sak');
    if (face) { m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.10; m.emissiveMap = s.map; (root.userData.ansikten ||= []).push(m); }
    m.name = s.name; o.material = m; if (linje && !bak && !lov && (!lyser || face)) add.push(o); });
  for (const o of add) { const l = o.clone(false); l.material = konturMat((/^har/.test(o.material.name) ? 0.6 : 1) * linje * (figur ? 1.25 : 1) / Math.max(o.scale.x, 0.3), o.material.name === 'ansikte' ? new THREE.Color('#c88a6a') : o.material.color); l.castShadow = false; l.receiveShadow = false; l.layers.disable(1); l.layers.disable(2); l.userData.kontur = true;
    if (o.isSkinnedMesh) { o.parent.add(l); l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.scale.copy(o.scale); } else { o.add(l); l.position.set(0, 0, 0); l.rotation.set(0, 0, 0); l.scale.set(1, 1, 1); } }
}

// ---------- ansiktsuttrycken (en bild per uttryck)
const texLoader = new THREE.TextureLoader(), ansCache = {}, saknas = new Set();
export function ansiktsBild(namn, u) { const k = namn + '-' + u; if (saknas.has(k)) return null;
  if (!ansCache[k]) { const t = texLoader.load(`${ANS}${k}.jpg`, undefined, undefined, () => saknas.add(k)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; ansCache[k] = t; } return ansCache[k]; }

// ---------- modellerna (base64-text i artefakten, .glb annars), med framsteg
const loader = new GLTFLoader(), laddar = {};
async function hamta(fil, pa) {
  const B64 = !!window.MODELL_B64;
  const r = await fetch(`${BAS}${fil}${B64 ? '.txt' : '.glb'}`); if (!r.ok) throw new Error(`${fil}: ${r.status}`);
  const tot = +r.headers.get('content-length') || 0, rd = r.body.getReader(), delar = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; delar.push(value); n += value.length; pa?.(n, tot); }
  let buf = new Uint8Array(n); let o = 0; for (const d of delar) { buf.set(d, o); o += d.length; }
  if (B64) { const bin = atob(new TextDecoder().decode(buf).trim()); buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); }
  const g = await new Promise((ok, fel) => loader.parse(buf.buffer, '', ok, fel));
  g.scene.traverse((o) => { if (o.isMesh) o.userData.delad = true; }); // geometrin delas av alla kopior: släpps aldrig
  return g;
}
// släpper det en värld skapat själv (mark, gräs, himmel) när den byts ut; modellernas delade geometri ligger kvar
export function slappVarld(W) { if (!W) return; W.scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && !o.userData.delad) { o.geometry?.dispose(); const m = o.material; if (m?.map?.isCanvasTexture) m.map.dispose(); } });
  if (W.scene.background?.isTexture) W.scene.background.dispose(); W.sun?.shadow?.map?.dispose(); }
export function laddaModell(fil, pa) { return laddar[fil] || (laddar[fil] = hamta(fil, pa)); }
export const finnsModell = (fil) => !window.MODELL_LISTA || window.MODELL_LISTA.includes(fil);

// ---------- miljön: Blender-modeller (m_*.glb) som laddas en gång före borgen och klonas med prop(namn).
// Saknas en modell ger prop() null, så att byggaren kan rita en enkel ersättare i stället.
const PROPS = {};
export async function laddaProps(lista, pa) { const nya = [...new Set(lista)].filter((n) => !PROPS[n] && finnsModell(n)); let k = 0;
  await Promise.all(nya.map((n) => laddaModell(n).then((g) => { if (/^m_n_/.test(n)) vaxLov(g, n); PROPS[n] = g; }, () => { PROPS[n] = null; }).finally(() => pa?.(++k / nya.length)))); }
// en kopia av hela scenen i modellen (eller ett namngivet delobjekt), med toon och kontur om stil != false
export function prop(namn, { del = null, stil = true, linje = 0.012 } = {}) { const g = PROPS[namn]; if (!g) return null;
  const src = del ? g.scene.getObjectByName(del) : g.scene; if (!src) return null; const o = src.clone(true);
  o.traverse((m) => { if (m.isMesh) m.material = m.material.clone(); }); if (stil) styla(o, { linje }); o.userData.gltf = g; return o; }
export const harProp = (namn) => !!PROPS[namn];

// ---------- figurerna
const UTTRYCK_H = ['neutral', 'blunk', 'arg', 'skrik', 'glad', 'seger', 'ont', 'fokus'], UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod'];
const KLIPP_U = { idle: 'neutral', slag1: 'arg', slag2: 'arg', super: 'skrik', trollA: 'fokus', trollB: 'fokus', hit: 'ont', seger: 'seger', ladda: 'fokus', attack: 'skrik', dod: 'dod' };
const vinkel = (fran, till) => Math.atan2(till.x - fran.x, till.z - fran.z);
export { vinkel };

const HUVUD = 1.24;
export class Figur {
  // g = laddad gltf, ansNamn = namnet på ansiktsbilderna, def = drag-definitionen (vapen, glöd), o.h = höjd att skala till, o.ton = färg
  // rustningens färg (rapporten 4s8): rustning, tyg och kanter färgas om; 0 = som modellen
  farga(v) { const F = FARGER[v | 0]; this.root.traverse((o) => { if (!o.isMesh || o.userData.kontur) return; const m = o.material; if (!m?.color || !FARGBAR.test(m.name || '')) return;
    if (!m.userData.orig) m.userData.orig = m.color.clone(); m.color.copy(m.userData.orig); if (F) m.color.multiply(new THREE.Color(F)); }); }
  constructor(varld, g, ansNamn, def, { h = null, skala = null, ton = null, monster = false } = {}) {
    this.varld = varld; this.def = def || {}; this.kort = ansNamn; this.monster = monster;
    this.root = skelClone(g.scene); this.forma(); styla(this.root, { ton, figur: true }); varld.scene.add(this.root);
    this.mixer = new THREE.AnimationMixer(this.root); this.clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
    this.ben = {}; this.obj = {}; this.root.traverse((o) => { if (o.isBone) this.ben[o.name] = o; else if (!this.obj[o.name]) this.obj[o.name] = o; });
    this.akt = null; this.prev = null; this.blend = 0; this.klipp = null; this.t = 0; this.loop = null; this.fart = 1;
    this.uttryckLista = monster ? UTTRYCK_M : UTTRYCK_H; this.basU = 'neutral'; this.tillf = null; this.blink = 1 + rnd() * 3; this.visadU = '';
    for (const u of this.uttryckLista) ansiktsBild(this.kort, u);
    this.pos = new THREE.Vector3(); this.hem = new THREE.Vector3(); this.rot = 0; this.fall = 0; this.fallMal = 0; this.skala = 1;
    this.spela('idle', { loop: [0, 1] }); this.akt.time = rnd() * this.klipp.duration; this.t = this.akt.time; this.mixer.update(0); this.storHuvud(); this.root.updateMatrixWorld(true);
    if (h || skala) { const w = V(); (this.ben.head || this.root).getWorldPosition(w); this.skala = skala || h / Math.max(0.3, w.y + 0.22); this.root.scale.setScalar(this.skala); }
    this.root.updateMatrixWorld(true);
    this.spets = {}; for (const v of this.def.vapen || []) this.spets[v] = this.matVapen(v);
    this.stegAnsikte(0);
  }
  // hjältarnas proportioner (omritningen): större huvud, så att ansiktet syns i striden, och nättare axelskydd
  forma() { if (this.monster) return; this.root.traverse((o) => { if (/kedja/.test(o.name)) o.visible = false; else if (/^(axelskydd|axeldetalj|axelsigill)_/.test(o.name)) o.scale.multiplyScalar(0.80); else if (/^(ryggsack|ryggdetalj)/.test(o.name)) o.scale.multiplyScalar(0.92); }); }
  storHuvud() { const h = this.ben.head; if (h && !this.monster) h.scale.setScalar(HUVUD); }
  uttryck(u, sek = 0.8) { if (this.uttryckLista.includes(u)) this.tillf = { u, t: sek }; }
  stegAnsikte(dt) { let u = this.basU;
    if (this.tillf) { this.tillf.t -= dt; if (this.tillf.t <= 0) this.tillf = null; else u = this.tillf.u; }
    if (!this.tillf && u === 'neutral') { this.blink -= dt; if (this.blink < 0) { u = 'blunk'; if (this.blink < -0.13) this.blink = 2.2 + rnd() * 2.5; } }
    // ett uttryck som figuren saknar (t.ex. «seger» på ett monster) blir skrik eller neutral i stället för en tom bild (rapporten 4a5)
    if (!this.uttryckLista.includes(u)) u = this.uttryckLista.includes('skrik') && (u === 'seger' || u === 'glad' || u === 'arg') ? 'skrik' : 'neutral';
    if (u !== this.visadU) { const t = ansiktsBild(this.kort, u) || ansiktsBild(this.kort, 'skrik') || ansiktsBild(this.kort, 'neutral'); if (!t) return; this.visadU = u; for (const m of this.root.userData.ansikten || []) { m.map = t; m.emissiveMap = t; m.needsUpdate = true; } } }
  matVapen(n) { const o = this.obj[n]; if (!o) return null; const bb = new THREE.Box3(), inv = new THREE.Matrix4(); this.root.updateMatrixWorld(true); inv.copy(o.matrixWorld).invert();
    o.traverse((m) => { if (m.isMesh && !m.userData.kontur) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv); bb.union(b); } });
    const d = bb.max.clone().sub(bb.min), ax = d.x > d.y ? (d.x > d.z ? 'x' : 'z') : (d.y > d.z ? 'y' : 'z');
    const a = new THREE.Vector3(), b = new THREE.Vector3(); a[ax] = Math.abs(bb.max[ax]) > Math.abs(bb.min[ax]) ? bb.max[ax] : bb.min[ax]; b[ax] = a[ax] * 0.3; return { o, a, b }; }
  har(namn) { return !!this.clips[namn]; }
  spela(namn, { loop = null, fart = 1 } = {}) { const c = this.clips[namn] || this.clips.idle; if (!c) return;
    if (this.akt) { if (this.prev) this.prev.stop(); this.prev = this.akt; this.blend = 0.12; }
    this.akt = this.mixer.clipAction(c); this.akt.reset(); this.akt.play(); this.akt.paused = true; this.akt.setEffectiveWeight(1); this.klipp = c; this.t = 0; this.loop = loop; this.fart = fart; this.namnKlipp = namn; this.basU = KLIPP_U[namn] || 'neutral'; }
  idle() { this.spela('idle', { loop: [0, 1] }); }
  klar() { return !this.loop && this.t >= this.klipp.duration; }
  update(dt) { this.t += dt * this.fart; const d = this.klipp.duration; let tc = this.t;
    if (this.loop) { const [a, b] = this.loop.map((x) => x * d); if (tc > b) tc = a + ((tc - a) % Math.max(b - a, 1e-3)); } else tc = Math.min(tc, d - 1e-4);
    this.akt.time = tc;
    if (this.prev) { this.blend -= dt; const w = Math.max(this.blend / 0.12, 0); this.prev.setEffectiveWeight(w); this.akt.setEffectiveWeight(1 - w); if (w <= 0) { this.prev.stop(); this.prev = null; this.akt.setEffectiveWeight(1); } }
    this.mixer.update(0); this.storHuvud();
    this.fall += (this.fallMal - this.fall) * (1 - Math.exp(-dt * 7));
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.rot, 0); if (this.fall > 0.001) this.root.rotateX(-this.fall * 1.35);
    this.stegAnsikte(dt); }
  punkt(n) { const w = new THREE.Vector3();
    if (n.endsWith('§grepp')) { const o = this.obj[n.split('§')[0]]; if (o) { o.getWorldPosition(w); return w; } return this.punkt('hand_l'); }
    if (this.spets[n]) { const s = this.spets[n]; return s.o.localToWorld(s.a.clone()); }
    if (n === 'hand_l' || n === 'hand_r' || n === 'fot_r' || n === 'fot_l') { const b = this.ben[n.replace('fot', 'foot')]; if (!b) return this.punkt('brost'); b.getWorldPosition(w); const p = new THREE.Vector3(); b.parent.getWorldPosition(p); return w.clone().add(w.clone().sub(p).normalize().multiplyScalar(n.startsWith('fot') ? 0.12 : 0.09)); }
    if (n === 'brost') { if (this.ben.chest) { this.ben.chest.getWorldPosition(w); return w.add(V(0, 0.05, 0)); } return this.pos.clone().add(V(0, this.hojd() * 0.55, 0)); }
    if (n === 'huvud') { if (this.ben.head) { this.ben.head.getWorldPosition(w); return w.add(V(0, 0.15 * this.skala, 0)); } return this.pos.clone().add(V(0, this.hojd(), 0)); }
    if (n === 'mark') return this.pos.clone().setY(0.02);
    if (this.obj[n]) { this.obj[n].getWorldPosition(w); return w; }
    return this.pos.clone().add(V(0, 1, 0)); }
  hojd() { if (this._h) return this._h; const b = new THREE.Box3().setFromObject(this.root); this._h = Math.max(0.5, b.max.y - b.min.y); return this._h; }
  sparPunkter(n) { if (this.spets[n]) { const s = this.spets[n]; return () => [s.o.localToWorld(s.b.clone()), s.o.localToWorld(s.a.clone())]; }
    const b = this.ben[n.replace('fot', 'foot')]; if (!b) return () => { const p = this.punkt('hand_r'); return [p, p.clone().add(V(0, 0.1, 0))]; };
    return () => { const p = new THREE.Vector3(), w = new THREE.Vector3(); b.parent.getWorldPosition(p); b.getWorldPosition(w); const d = w.clone().sub(p).normalize(); return [w.clone(), w.clone().add(d.multiplyScalar(n.startsWith('fot') ? 0.2 : 0.14))]; }; }
  visa(b) { this.root.visible = b; }
  ta_bort() { this.varld.scene.remove(this.root); }
}

// ---------- kameran glider mjukt (vinkel och avstånd för sig)
export class Kamera {
  constructor() { this.pos = V(0, 3, 10); this.look = V(0, 1, 0); this.fov = 42; this.mal = null; this.k = 3; this.skak = 0; }
  satt(pos, look, fov = 42, k = 3, direkt = false) { this.mal = { pos, look, fov }; this.k = k; if (direkt) { this.pos.copy(pos); this.look.copy(look); this.fov = fov; } }
  steg(dt, tid = 0) { const m = this.mal; if (m) { const a = 1 - Math.exp(-dt * this.k), A = new THREE.Spherical().setFromVector3(this.pos.clone().sub(this.look)), B = new THREE.Spherical().setFromVector3(m.pos.clone().sub(m.look));
      let dT = B.theta - A.theta; dT = Math.atan2(Math.sin(dT), Math.cos(dT)); A.radius += (B.radius - A.radius) * a; A.phi += (B.phi - A.phi) * a; A.theta += dT * a;
      this.look.lerp(m.look, a); this.pos.setFromSpherical(A).add(this.look); this.fov += (m.fov - this.fov) * a; }
    const s = this.skak; cam.position.copy(this.pos).add(V(Math.sin(tid * 91) * s, Math.cos(tid * 77) * s, Math.sin(tid * 63) * s * 0.5)); cam.lookAt(this.look);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); } }
}
// punkt i världen → CSS-punkter i elementet
export function skarm(p, el) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight, v.z < 1]; }
