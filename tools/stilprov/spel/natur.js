// Naturen i provspelet: kartans fem områden som dioramor (stigen, de sex uppdragen och tät miljö runt om) och slagfälten.
// Miljön är Blender-modeller (m_n_*.glb, byggs av tools/blender/miljo_natur.py) som klonas med prop() och färgas om per
// område via materialens namn. Allt som står still bakas ihop per material, så att en scen blir ett fåtal ritanrop.
// Saknas en modell ger prop() null, och då ritas den gamla enkla ersättaren (trad, gran, sten) i stället.
import { THREE, V, styla, prop, r, seed, OMR, himmel, markTex, mark, gras, std, glow, mesh, sten, berg, trad, gran } from './miljo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// modellerna och hur stor yta de tar på marken (radie i meter vid skala 1)
const FOT = { lov1: 1.7, lov2: 1.3, lov3: 2.2, bjork: 1.0, gran1: 1.7, gran2: 1.9, gran3: 1.4, buske1: 0.8, buske2: 0.7, sten1: 0.55, sten2: 1.1, sten3: 2.1,
  klippa1: 4.6, klippa2: 3.2, blommor: 0.5, vass: 0.45, kvarn: 2.4, stuga: 3.4, gard: 1.6, bro: 2.4, brunn: 1.1, jattetrad: 3.6, svampar: 0.5, stock: 1.9,
  tornsnar: 1.1, rotbage: 1.4, mossa: 1.0, valv: 2.0, kolonn: 0.6, kolonn_bruten: 1.3, grav1: 0.5, grav2: 0.5, grav3: 0.7, kryptingang: 3.0, dodtrad1: 1.0,
  dodtrad2: 1.2, kandelaber: 0.45, basalt: 1.5, lavasten: 1.5, obsidian: 0.6, vulkan: 15, morktorn: 7, ruin: 3.0, kristall: 0.7, staty: 0.9, nod: 0.6, nod_boss: 0.8, ormbunke: 0.6 };
export const NATUR_PROPS = Object.keys(FOT).map((n) => 'm_n_' + n);

// ---------- områdenas färger, ljus och omfärgning av modellerna (materialnamn → färg eller {c, e, k})
const PAL = {
  ang: { sky: OMR.ang.sky, moln: 20, molnF: '#ffffffd0', mark: OMR.ang.mark, stig: '#d8c08a', dimma: '#c8d8ec', kart: [18, 44], strid: [24, 70],
    gras: OMR.ang.grasF, grasH: 0.34, kulle: ['#6aa84a', '#5e9a42'], vatten: '#4aa0e0', ljus: null, nod: {}, f: {} },
  skog: { sky: [[0, '#1c3a3a'], [0.55, '#4e7a62'], [1, '#b8d0a0']], moln: 8, molnF: '#ffffff40', mark: ['#3e6a36', ['#2a4a2aaa', '#6a5a3aaa'], ['#3a6a34', '#2e5a2c', '#4a7a3a']],
    stig: '#8a6a4a', dimma: '#5a7a62', kart: [14, 36], strid: [16, 52], gras: OMR.skog.grasF, grasH: 0.3, kulle: ['#2e5a34', '#284e2e'], vatten: '#3a8a8a',
    ljus: { sol: '#ffe8b0', solI: 1.7, hs: '#d0e8c0', hm: '#2a3a24', hI: 0.85, rim: '#b0f0c0' },
    nod: { nodsten: '#c8bca0', nodsten_mork: '#94886e' },
    f: { lov_ljus: '#5a8a44', lov: '#3e6a38', lov_mork: '#24482a', mossa: '#4e7a3a', ormbunke: '#3e7a3a', ormbunke_ljus: '#5a9a48', sten: '#8e8a7e', klippa: '#7e7a70', barr_ljus: '#34784a', barr: '#245a38' } },
  krypta: { sky: [[0, '#120c22'], [0.55, '#33285a'], [1, '#76609a']], moln: 10, molnF: '#d8c8ff30', mark: ['#4a4a5c', ['#2a2a3caa', '#5e5a6eaa'], ['#4e5a50', '#3e4a42', '#5e6a5e']],
    stig: '#6e6880', dimma: '#3a3058', kart: [13, 34], strid: [15, 50], gras: ['#4a5a4c', '#3a4a40', '#5a6a58', '#2e3a32'], grasH: 0.26, kulle: ['#3a3a4e', '#2e2e42'], vatten: '#4a3a8a',
    ljus: { sol: '#b8b0ff', solI: 1.35, hs: '#8a80c8', hm: '#241e3a', hI: 0.95, rim: '#c080ff', rimI: 1.7 },
    nod: { nodsten: '#aaa2ba', nodsten_mork: '#7a7290' },
    f: { lov_ljus: '#5a6a4a', lov: '#44523c', lov_mork: '#2e3a2c', mossa: '#4e6a4a', sten: '#8a84a0', klippa: '#6e6884', bark: '#4a3e44', barr_ljus: '#2e4a3e', barr: '#22382e', hangmossa: '#6a7a5a' } },
  glod: { sky: [[0, '#1e0808'], [0.5, '#6a1e14'], [0.85, '#d0602a'], [1, '#f0a050']], moln: 12, molnF: '#40202060', mark: ['#3a2c2a', ['#1e1414aa', '#5a3628aa'], ['#4a3430', '#2e2220', '#5a4038']],
    stig: '#7a5a4a', dimma: '#5a2a1e', kart: [14, 38], strid: [20, 100], gras: ['#4a3a2a', '#3a2c20', '#5a4630', '#2a1e16'], grasH: 0.2, kulle: ['#3a2826', '#2e201e'], vatten: '#ff7020',
    ljus: { sol: '#ffb070', solI: 1.7, hs: '#ffa070', hm: '#3a1a10', hI: 0.9, rim: '#ff6a30', rimI: 1.7 },
    nod: { nodsten: '#7a6a64', nodsten_mork: '#4e4240', banner: '#e06a20' },
    f: { sten: '#4e403e', mossa: '#2e2422', klippa: '#4a3c3a', dodbark: '#2e2426', hangmossa: '#3a2a22', lov_ljus: '#5a4a3a', lov: '#3a2e26', lov_mork: '#2a201c' } },
  skymning: { sky: [[0, '#120a26'], [0.45, '#40205e'], [0.8, '#b8507a'], [1, '#f09a6e']], moln: 14, molnF: '#ffb0d040', mark: ['#3e3450', ['#241c34aa', '#5e4e70aa'], ['#4e405e', '#3a2e4a', '#5e4e6e']],
    stig: '#7e6e92', dimma: '#4a2c5e', kart: [14, 38], strid: [18, 70], gras: ['#4e4060', '#3e3050', '#5e5070', '#2e2440'], grasH: 0.26, kulle: ['#3a2e4e', '#2e2442'], vatten: '#8a5ad0',
    ljus: { sol: '#ffb0b0', solI: 1.5, hs: '#b898e0', hm: '#2a1a3a', hI: 0.95, rim: '#e070ff', rimI: 1.7 },
    nod: { nodsten: '#9a90b0', nodsten_mork: '#6a6080', banner: '#8a3ad0' },
    f: { sten: '#6e6680', klippa: '#4e4660', mossa: '#5a4a6e', dodbark: '#4a405a', hangmossa: '#6a5a80', bark: '#4a3e50', lov_ljus: '#6a5a80', lov: '#4e4062', lov_mork: '#342a46' } },
};
PAL.ang.nod = {};

function ljus(W, O) { const L = O.ljus; if (!L) return;
  W.sun.color.set(L.sol); W.sun.intensity = L.solI; W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hm); W.hemi.intensity = L.hI; W.rim.color.set(L.rim); if (L.rimI) W.rim.intensity = L.rimI; }

// ---------- utplacering och bakning
function farga(o, f) { if (!f) return; o.traverse((m) => { if (!m.isMesh) return; const v = f[m.material.name]; if (!v) return;
  if (typeof v === 'string') m.material.color.set(v); else { if (v.c) m.material.color.set(v.c); if (v.e) { m.material.emissive.set(v.e); m.material.emissiveIntensity = v.k ?? 1; } } }); }

// en scen: G = nära (skuggor och kontur), F = fjärran (ingen skugga), upptaget = [x, z, radie] för att saker inte ska krocka
function scen(W, O, fri) {
  const G = new THREE.Group(), F = new THREE.Group(), upptaget = [];
  const S = { W, O, G, F, upptaget, fri, ersatt: 0 };
  // lägger en modell. Returnerar objektet eller null (saknad modell → enkel ersättare där det går)
  S.lagg = (namn, x, z, { s = 1, ry = null, y = 0, f = null, fjarr = false, tilt = null } = {}) => {
    const o = prop('m_n_' + namn, { stil: false });
    if (!o) { S.ersatt++; const g = fjarr ? F : G; if (/^lov|bjork|jatte/.test(namn)) trad(g, x, z, s * 0.9); else if (/^gran/.test(namn)) gran(g, x, z, s * 1.6); else if (/^sten|klippa|lavasten|basalt/.test(namn)) sten(g, x, 0, z, s * 0.6, s * 0.45, s * 0.6, '#a8a094'); return null; }
    farga(o, O.f); farga(o, f); o.position.set(x, y, z); o.rotation.y = ry ?? r() * 6.283; o.scale.setScalar(s); if (tilt) { o.rotation.x = tilt[0]; o.rotation.z = tilt[1]; }
    (fjarr ? F : G).add(o); upptaget.push([x, z, (FOT[namn] || 1) * s]); return o; };
  S.ledigt = (x, z, rad, glapp = 0.85) => !fri(x, z, rad) && upptaget.every(([a, b, c]) => Math.hypot(x - a, z - b) > (c + rad) * glapp);
  // strör n saker inom yta [x0, x1, z0, z1]; namn kan vara en lista (slumpas)
  S.stro = (namn, n, yta, { s = [0.8, 1.2], f = null, fjarr = false, glapp = 0.85, villkor = null } = {}) => { const lista = [].concat(namn); let k = 0;
    for (let t = 0; t < n * 40 && k < n; t++) { const nm = lista[Math.floor(r() * lista.length)], sk = s[0] + r() * (s[1] - s[0]), rad = (FOT[nm] || 1) * sk;
      const x = yta[0] + r() * (yta[1] - yta[0]), z = yta[2] + r() * (yta[3] - yta[2]); if (villkor && !villkor(x, z)) continue;
      if (!S.ledigt(x, z, rad, glapp)) continue; S.lagg(nm, x, z, { s: sk, f, fjarr }); k++; } return k; };
  return S;
}
// strån, vass och blommor är så smala att en kontur gör dem svarta: de får ingen. Smala trädelar får en tunnare.
const UTAN_LINJE = /^(gras|vass|kolv|blomma|tornlov)/, TUNN_LINJE = /^(grastra|torngren|torn$|hangmossa|jarn|rep|dodbark|bjorkbark|tra_mork|stigsten)/;
// löven har mjuka normaler ut från kronans mitt; motorns kantljus blir då för brett, så löven får ett smalt och svagt
const LOV = /^(lov|barr|ormbunke)/, HARD = /^(sten|klippa|basalt|lavasten|obsidian|vulkan|dodbark|bark|kryptsten|skymningsten|statysten)/;
function smalRim(m, k = 0.12) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
  `{ float rf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += vec3(1.0, 0.96, 0.85) * smoothstep(0.88, 0.93, rf) * ${k.toFixed(2)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'natur-smalRim-' + k; m.needsUpdate = true; }
function normalisera(g) { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals(); if (!g.index) { const n = g.attributes.position.count, ix = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
  g.morphAttributes = {}; return g; }
// slår ihop alla nät i gruppen per material till ett nät per material och ger dem toon och kontur
function baka(W, grupp, { linje = 0.012, skugga = true, ingenLinje = false, fjarr = false } = {}) {
  grupp.updateMatrixWorld(true); const per = new Map();
  grupp.traverse((o) => { if (!o.isMesh || o.userData.ingenStil) return; const m = o.material;
    const k = [m.name, m.color.getHexString(), m.emissive.getHexString(), (m.emissiveIntensity || 0).toFixed(2), (m.metalness || 0).toFixed(2), m.flatShading ? 1 : 0].join('|');
    let p = per.get(k); if (!p) per.set(k, p = { m, geos: [] }); p.geos.push(normalisera(o.geometry.clone().applyMatrix4(o.matrixWorld))); });
  const ut = new THREE.Group();
  for (const { m, geos } of per.values()) { const g = mergeGeometries(geos, false); if (!g) continue; g.computeBoundingSphere(); const me = new THREE.Mesh(g, m.clone());
    const utan = ingenLinje || UTAN_LINJE.test(m.name); if (utan) me.userData.ingenLinje = true; ut.add(me); styla(me, { linje: linje * (TUNN_LINJE.test(m.name) ? 0.45 : 1) });
    // fjärran: inget kantljus alls (vita band i dimman); löv: smalt; sten och bark: smalt och svagt
    if (me.material.emissiveIntensity > 0 && me.material.emissive.getHex() !== 0) continue;
    if (fjarr) smalRim(me.material, 0); else if (LOV.test(m.name)) smalRim(me.material); else if (HARD.test(m.name)) smalRim(me.material, 0.1); }
  if (!skugga) ut.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  W.props.add(ut); return ut;
}

// ---------- mark, kullar, vatten och stigar
// Glödtopparnas mark får glödande sprickor (en egen bild som emissiveMap, upprepad som färgbilden)
function sprickTex(rep) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.lineCap = 'round'; for (let i = 0; i < 16; i++) { let x = r() * 512, y = r() * 512, a = r() * 6.3; const n = 6 + Math.floor(r() * 10), w = 1.2 + r() * 2.4;
    for (let k = 0; k < n; k++) { const l = 10 + r() * 22; a += (r() - 0.5) * 1.3; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
      for (const [b, f] of [[w * 3.2, '#5a1404'], [w * 1.6, '#e0480c'], [w * 0.6, '#ffc060']]) { g.strokeStyle = f; g.lineWidth = b * (1 - k / n * 0.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
      if (r() < 0.2) { const b2 = a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6); g.strokeStyle = '#c03a0a'; g.lineWidth = w * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b2) * l * 0.7, y + Math.sin(b2) * l * 0.7); g.stroke(); }
      x = x2; y = y2; } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t; }
function markOmr(W, omr, O, rep) { const m = mark(W, markTex(...O.mark));
  if (omr === 'glod') { m.material.emissive.set('#ff7030'); m.material.emissiveMap = sprickTex(rep); m.material.emissiveIntensity = 1.4; m.material.emissiveMap.repeat.copy(m.material.map.repeat); m.material.needsUpdate = true; }
  return m; }
function kullar(S, lista, farg) { for (const [x, z, sx, sy, sz] of lista) { const g = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(g, std(farg[Math.floor(r() * farg.length)])); m.position.set(x, -0.05, z); m.scale.set(sx, sy, sz); m.userData.ingenLinje = true; S.F.add(m); } }
function flod(W, punkter, bredd, farg, { glodK = 0.35, y = 0.025 } = {}) {
  const k = new THREE.CatmullRomCurve3(punkter.map(([x, z]) => V(x, y, z))), g = new THREE.TubeGeometry(k, 160, bredd, 8); g.scale(1, 0.03, 1); g.translate(0, y * 0.97, 0);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: farg, emissive: farg, emissiveIntensity: glodK, roughness: 0.2 })); m.userData.ingenStil = true; m.receiveShadow = true; W.scene.add(m);
  const kg = new THREE.TubeGeometry(k, 160, bredd * 1.18, 8); kg.scale(1, 0.02, 1); const km = new THREE.Mesh(kg, std(new THREE.Color(farg).lerp(new THREE.Color('#3a3020'), 0.55))); km.userData.ingenStil = true; km.receiveShadow = true; W.scene.add(km);
  return k; }
// stigen: platt band + kantstenar eller stenplattor längs kurvan (bakas med resten)
function stigDekor(S, kurva, typ, farg) {
  const L = kurva.getLength(), n = Math.floor(L / (typ === 'plattor' ? 0.3 : 0.42)), ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); ico.computeVertexNormals();
  const box = new THREE.BoxGeometry(1, 1, 1), mk = std(farg, { flatShading: true }); mk.name = 'stigsten';
  for (let i = 1; i < n; i++) { const u = i / n, p = kurva.getPointAt(u), t = kurva.getTangentAt(u), nx = -t.z, nz = t.x, a = Math.atan2(t.x, t.z);
    if (typ === 'plattor') { for (const off of [-0.17, 0.17]) { if (r() < 0.12) continue; const m = new THREE.Mesh(box, mk); m.position.set(p.x + nx * (off + (r() - 0.5) * 0.05), 0.04, p.z + nz * (off + (r() - 0.5) * 0.05));
        m.scale.set(0.3 + r() * 0.04, 0.05 + r() * 0.02, 0.24 + r() * 0.04); m.rotation.y = a + (r() - 0.5) * 0.25; S.G.add(m); } }
    for (const sd of [-1, 1]) { if (r() < 0.35) continue; const m = new THREE.Mesh(ico, mk); const o = 0.36 + r() * 0.08; m.position.set(p.x + nx * o * sd, 0.02, p.z + nz * o * sd);
      const s = 0.05 + r() * 0.06; m.scale.set(s * 1.3, s * 0.8, s); m.rotation.set(r(), r() * 6, r()); S.G.add(m); } } }

// ================================================================ kartan
const NODER = [[-5.4, 2.2], [-3.4, 1.0], [-1.2, 1.9], [0.6, 0.4], [2.6, 1.3], [4.6, -0.2]];
const KART_OMR = {
  ang(S, kurva) {
    // floden kommer bakifrån, går under stenbron mellan uppdrag 5 och 6 och vidare mot kameran
    const fp = [[1.4, -14], [2.2, -8], [2.6, -4.2], [3.1, -1.6], [3.6, 0.55], [4.3, 2.8], [5.6, 5.2], [6.4, 8]];
    const fk = flod(S.W, fp, 0.46, S.O.vatten);
    const nara = (x, z, d) => { for (let i = 0; i <= 80; i++) { const p = fk.getPoint(i / 80); if (Math.hypot(p.x - x, p.z - z) < d) return true; } return false; };
    S.upptaget.push(...Array.from({ length: 40 }, (_, i) => { const p = fk.getPoint(i / 39); return [p.x, p.z, 0.55]; })); S.utanGras = (x, z) => nara(x, z, 0.58);
    { const a = kurva.getTangentAt(0.79); S.lagg('bro', 3.6, 0.55, { s: 0.42, ry: -Math.atan2(a.z, a.x) }); }
    for (let i = 0; i < 9; i++) { const p = fk.getPoint(0.18 + i * 0.09), sd = i % 2 ? 1 : -1; S.lagg(i % 3 === 0 ? 'vass' : 'sten1', p.x + sd * (0.62 + r() * 0.2), p.z + (r() - 0.5) * 0.3, { s: i % 3 === 0 ? 0.42 : 0.38 }); }
    { const o = S.lagg('kvarn', -2.1, -0.9, { s: 0.36, ry: 0.15 }); if (o) { S.G.remove(o); styla(o, { linje: 0.03 }); S.W.props.add(o); S.W.kvarn = o.getObjectByName('nav'); } }
    S.lagg('stuga', 0.9, -2.0, { s: 0.38, ry: 0.25 });
    S.lagg('brunn', -0.2, -0.75, { s: 0.36 });
    for (let i = 0; i < 4; i++) S.lagg('gard', -0.9 + i * 1.12, -3.1 + i * 0.12, { s: 0.38, ry: -0.1 });
    for (let i = 0; i < 3; i++) S.lagg('gard', 2.0, -2.9 + i * 1.12, { s: 0.38, ry: Math.PI / 2 + 0.05 });
    S.lagg('lov3', -6.6, -0.6, { s: 0.55 }); S.lagg('lov1', -4.4, -1.6, { s: 0.5 }); S.lagg('bjork', 4.2, -2.4, { s: 0.5 }); S.lagg('bjork', 5.0, -1.4, { s: 0.45 });
    S.lagg('lov2', 6.0, 1.7, { s: 0.5 }); S.lagg('lov1', -7.4, 3.9, { s: 0.45 }); S.lagg('lov3', 7.6, -2.4, { s: 0.55 });
    S.stro(['lov1', 'lov2', 'lov3', 'bjork', 'gran3'], 14, [-10, 10, -7.5, -3.2], { s: [0.45, 0.6] });
    S.stro(['gran1', 'gran2', 'gran3', 'gran2', 'lov3'], 26, [-13, 13, -13, -7.5], { s: [0.5, 0.75], glapp: 0.7, fjarr: true });
    S.stro(['buske1', 'buske2'], 18, [-9, 9, -3.5, 3.6], { s: [0.4, 0.6] });
    S.stro(['ormbunke'], 8, [-10, -5, -3.5, 3.6], { s: [0.35, 0.5] }); S.stro(['ormbunke'], 6, [5.5, 10, -3.5, 3.6], { s: [0.35, 0.5] });
    S.stro(['blommor'], 28, [-9, 9, -3.5, 5.5], { s: [0.45, 0.7], glapp: 0.6, villkor: (x, z) => !nara(x, z, 0.6) });
    S.stro(['sten1', 'sten2'], 12, [-9, 9, -3, 5], { s: [0.35, 0.5] });
    S.stro(['lov1', 'lov2', 'buske1'], 8, [-11, 11, 4.6, 7.5], { s: [0.4, 0.5] });
    S.lagg('klippa1', -8.5, -12.5, { s: 0.75, fjarr: true }); S.lagg('klippa2', 7.2, -13, { s: 0.8, fjarr: true }); S.lagg('klippa1', 13, -9, { s: 0.6, fjarr: true }); S.lagg('klippa2', -13.5, -8, { s: 0.6, fjarr: true });
    kullar(S, [[-6, -17, 9, 2.6, 4], [5, -18, 10, 3.2, 4], [-16, -12, 7, 2.4, 5], [16, -13, 7, 2.6, 5]], S.O.kulle);
  },
  skog(S, kurva) {
    S.lagg('jattetrad', -2.4, -2.6, { s: 0.36, ry: 0.4 }); S.lagg('jattetrad', 3.4, -3.8, { s: 0.33, ry: 2.1 }); S.lagg('jattetrad', -8.0, -1.2, { s: 0.3 }); S.lagg('jattetrad', 8.2, 0.6, { s: 0.3 });
    S.lagg('stock', 1.0, -0.9, { s: 0.38, ry: 0.3 }); S.lagg('stock', -6.0, 0.3, { s: 0.34, ry: -0.6 });
    S.stro(['rotbage'], 8, [-8, 8, -2.5, 3.5], { s: [0.35, 0.45] });
    S.stro(['tornsnar'], 12, [-9, 9, -3, 4.5], { s: [0.4, 0.55] });
    S.stro(['svampar'], 7, [-8, 8, -3, 4], { s: [0.28, 0.38], glapp: 0.6 });
    S.stro(['ormbunke'], 26, [-9, 9, -3, 4.6], { s: [0.4, 0.6], glapp: 0.6 });
    S.stro(['gran1', 'gran2', 'gran3'], 20, [-10, 10, -6, -1.5], { s: [0.4, 0.6], glapp: 0.75 });
    S.stro(['gran1', 'gran2', 'gran3', 'lov2', 'gran2'], 40, [-13, 13, -13, -5.5], { s: [0.5, 0.75], glapp: 0.65, fjarr: true });
    S.stro(['buske1', 'gran3', 'sten2', 'sten1'], 16, [-9, 9, -2, 4.4], { s: [0.35, 0.5] });
    S.stro(['gran3', 'buske1', 'tornsnar'], 10, [-11, 11, 4.6, 7.5], { s: [0.4, 0.5] });
    S.stro(['gran1', 'gran2'], 8, [-12, -7.2, -2, 4.5], { s: [0.45, 0.6] }); S.stro(['gran1', 'gran2'], 8, [7.2, 12, -2, 4.5], { s: [0.45, 0.6] });
    S.lagg('klippa2', -9, -12, { s: 0.7, fjarr: true }); S.lagg('klippa1', 8, -13, { s: 0.7, fjarr: true });
    kullar(S, [[-6, -17, 10, 3, 4], [6, -18, 10, 3.4, 4]], S.O.kulle);
  },
  krypta(S, kurva) {
    S.lagg('kryptingang', 5.4, -2.3, { s: 0.42, ry: -0.35 });
    S.lagg('valv', -3.8, -1.2, { s: 0.42, ry: 0.15 }); S.lagg('valv', 1.4, -2.2, { s: 0.4, ry: -0.2 });
    for (const [x, z] of [[-4.6, 1.5], [-2.3, 1.8], [-0.2, 1.3], [1.6, 1.1], [3.6, 0.2]]) S.lagg('kandelaber', x, z - 0.75, { s: 0.42 });
    S.stro(['kolonn', 'kolonn_bruten'], 9, [-9, 9, -4, -0.6], { s: [0.38, 0.45] });
    S.stro(['grav1', 'grav2', 'grav3'], 36, [-9, 9, -4.5, 4.5], { s: [0.38, 0.5], glapp: 0.8 });
    S.stro(['dodtrad1', 'dodtrad2'], 9, [-10, 10, -5, 3.8], { s: [0.4, 0.55] });
    S.stro(['tornsnar', 'rotbage', 'sten1'], 12, [-9, 9, -3, 4.5], { s: [0.35, 0.45] });
    S.stro(['dodtrad1', 'dodtrad2', 'gran2', 'gran1'], 28, [-13, 13, -13, -5], { s: [0.5, 0.75], glapp: 0.7, fjarr: true });
    S.stro(['grav1', 'grav2', 'sten1'], 8, [-11, 11, 4.6, 7.5], { s: [0.4, 0.5] });
    S.lagg('klippa1', -8, -12, { s: 0.75, fjarr: true }); S.lagg('klippa2', 7, -13, { s: 0.8, fjarr: true });
    kullar(S, [[-6, -17, 10, 3, 4], [6, -18, 10, 3.4, 4]], S.O.kulle);
  },
  glod(S, kurva) {
    flod(S.W, [[-14, -6.5], [-8, -5.2], [-3, -6.4], [2, -5.0], [7, -6.2], [14, -5.4]], 0.62, '#ff7a20', { glodK: 2.2 }); S.utanGras = (x, z) => Math.abs(z + 5.8) < 1.6;
    S.upptaget.push(...Array.from({ length: 30 }, (_, i) => [-14 + i, -5.8, 0.75]));
    S.lagg('vulkan', 1.5, -17, { s: 0.75, fjarr: true });
    S.stro(['basalt'], 12, [-10, 10, -4.6, 3.5], { s: [0.38, 0.55] });
    S.stro(['lavasten'], 12, [-9, 9, -4, 4.5], { s: [0.35, 0.5] });
    S.stro(['obsidian'], 14, [-9, 9, -4, 4.5], { s: [0.4, 0.6] });
    S.stro(['dodtrad1', 'dodtrad2'], 7, [-9, 9, -4, 3], { s: [0.4, 0.5] });
    S.stro(['sten1', 'sten2'], 12, [-9, 9, -4, 5], { s: [0.35, 0.5] });
    S.stro(['basalt', 'basalt', 'obsidian', 'lavasten', 'dodtrad2'], 22, [-13, 13, -13, -6.6], { s: [0.5, 0.8], glapp: 0.7, fjarr: true });
    S.stro(['lavasten', 'obsidian', 'sten1'], 8, [-11, 11, 4.6, 7.5], { s: [0.4, 0.5] });
    kullar(S, [[-10, -15, 7, 2.4, 4], [12, -15, 7, 2.6, 4]], S.O.kulle);
  },
  skymning(S, kurva) {
    S.lagg('morktorn', 1.2, -12.5, { s: 0.34, ry: 0.3, fjarr: true });
    S.lagg('ruin', -3.4, -1.6, { s: 0.42, ry: 0.1 }); S.lagg('ruin', 2.6, -2.2, { s: 0.4, ry: -0.25 }); S.lagg('ruin', -7.2, 0.0, { s: 0.38, ry: 0.6 });
    for (const [x, z, ry] of [[-4.4, 3.0, 0.4], [-0.1, 2.9, 0.1], [3.4, 2.4, -0.3], [5.6, 0.9, -0.6]]) S.lagg('staty', x, z, { s: 0.32, ry });
    S.stro(['kristall'], 16, [-9, 9, -4, 4.4], { s: [0.4, 0.65] });
    S.stro(['dodtrad1', 'dodtrad2'], 9, [-10, 10, -5, 3.8], { s: [0.4, 0.55] });
    S.stro(['grav1', 'grav3', 'kolonn_bruten', 'sten1', 'sten2'], 18, [-9, 9, -4.5, 4.5], { s: [0.35, 0.45] });
    S.stro(['dodtrad1', 'dodtrad2', 'kristall', 'klippa2', 'kolonn_bruten'], 26, [-13, 13, -12, -5], { s: [0.45, 0.7], glapp: 0.7, fjarr: true });
    S.stro(['kristall', 'sten1', 'dodtrad1'], 8, [-11, 11, 4.6, 7.5], { s: [0.4, 0.5] });
    kullar(S, [[-8, -16, 9, 3, 4], [9, -17, 9, 3.4, 4]], S.O.kulle);
  },
};

// kartan: ett område som diorama. → { noder: [V3 ×6], ringar: [mesh ×6], kurva }
export function byggKarta(W, omr = 'ang') { seed(23); const O = PAL[omr] || PAL.ang; omr = PAL[omr] ? omr : 'ang'; W.kvarn = null;
  ljus(W, O); himmel(W, O.sky, O.moln, O.molnF); W.scene.fog = new THREE.Fog(O.dimma, O.kart[0], O.kart[1]);
  markOmr(W, omr, O, 14);
  const kurva = new THREE.CatmullRomCurve3([V(-7.5, 0.03, 3), ...NODER.map(([x, z]) => V(x, 0.03, z)), V(7, 0.03, -1.5)]);
  const tub = new THREE.TubeGeometry(kurva, 200, 0.34, 8); tub.scale(1, 0.06, 1); const sm = new THREE.Mesh(tub, std(O.stig)); sm.receiveShadow = true; sm.userData.ingenStil = true; W.scene.add(sm);
  const prov = []; for (let i = 0; i <= 160; i++) prov.push(kurva.getPoint(i / 160));
  const fri = (x, z, rad) => prov.some((p) => Math.hypot(p.x - x, p.z - z) < 0.52 + rad) || NODER.some(([a, b]) => Math.hypot(a - x, b - z) < 0.75 + rad);
  const S = scen(W, O, fri);
  stigDekor(S, kurva, omr === 'krypta' || omr === 'skymning' ? 'plattor' : 'kant', new THREE.Color(O.stig).multiplyScalar(omr === 'glod' ? 0.7 : 0.82));
  const noder = [], ringar = [];
  NODER.forEach(([x, z], i) => { const boss = i === 5, rr = boss ? 0.62 : 0.46;
    if (!S.lagg(boss ? 'nod_boss' : 'nod', x, z, { s: 1, ry: 0, f: O.nod })) mesh(new THREE.CylinderGeometry(rr, rr * 1.1, 0.22, 28), std('#d8ccb0'), [x, 0.11, z], null, W.props);
    ringar.push(mesh(new THREE.TorusGeometry(rr, 0.055, 8, 40), boss ? glow('#ff5a4a', 1.2) : std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [x, 0.235, z], [Math.PI / 2, 0, 0], W.props)); noder.push(V(x, 0.22, z)); });
  styla(W.props, { linje: 0.012 });
  KART_OMR[omr](S, kurva);
  gras(W, omr === 'ang' ? 2200 : 1400, [-11, 11, -7, 6.5], (x, z) => fri(x, z, -0.05) || (S.utanGras && S.utanGras(x, z)), O.gras, O.grasH);
  baka(W, S.G, { linje: 0.014 }); baka(W, S.F, { linje: 0.012, skugga: false, fjarr: true });
  return { noder, ringar, kurva };
}

// ================================================================ slagfälten
// mitten (x −3.8…3.8, z −1.6…4.2) är fri; framför (z > 4.2) står bara lågt, så att kameran ser striden
const STRID_OMR = {
  ang(S) {
    // kvarnen står långt bak, så att vingen aldrig hamnar framför närbilderna (rapporten 2a5)
    { const o = S.lagg('kvarn', -14.5, -17, { s: 0.85, ry: 0.45 }); if (o) { S.G.remove(o); styla(o, { linje: 0.04 }); S.W.props.add(o); S.W.kvarn = o.getObjectByName('nav'); } }
    S.lagg('stuga', 9.8, -12.5, { s: 0.9, ry: -0.55 }); S.lagg('brunn', 6.2, -5.2, { s: 0.95, ry: -0.3 });
    for (let i = 0; i < 3; i++) { S.lagg('gard', -5.6 - i * 2.9, -3.4 - i * 0.25, { s: 1, ry: 0.08 }); S.lagg('gard', 5.6 + i * 2.9, -3.6 - i * 0.2, { s: 1, ry: -0.07 }); }
    const fk = flod(S.W, [[-40, -17], [-18, -15.5], [-6, -17], [4, -15.2], [16, -17], [40, -15.5]], 1.1, S.O.vatten);
    S.upptaget.push(...Array.from({ length: 60 }, (_, i) => { const p = fk.getPoint(i / 59); return [p.x, p.z, 1.3]; }));
    const fpk = fk.getPoints(120); S.utanGras = (x, z) => z < -12 && fpk.some((p) => Math.hypot(p.x - x, p.z - z) < 1.35);
    S.lagg('bro', -1.0, -16.4, { s: 1.1, ry: Math.PI / 2 - 0.08 });
    for (const [x, z, n, s] of [[-11, -5.5, 'lov1', 1.0], [-6.2, -6.6, 'bjork', 0.95], [5.2, -8.4, 'bjork', 0.9], [12.5, -6.2, 'lov3', 1.0], [-15, -11, 'lov3', 1.2], [3.5, -20.5, 'lov1', 1.2], [-4, -22, 'lov2', 1.3], [14.5, -19, 'lov1', 1.3], [-20, -20, 'lov2', 1.3]]) S.lagg(n, x, z, { s });
    S.stro(['vass', 'sten1'], 18, [-30, 30, -19, -13], { s: [0.8, 1.1], villkor: (x, z) => fk.getPoints(60).some((p) => Math.abs(Math.hypot(p.x - x, p.z - z) - 1.6) < 0.4) });
    S.stro(['gran1', 'gran2', 'gran1', 'lov2'], 30, [-40, 40, -38, -20], { s: [1.1, 1.7], glapp: 0.7, fjarr: true });
    S.stro(['buske1', 'buske2'], 14, [-16, 16, -12, 2], { s: [0.8, 1.1] });
    S.stro(['blommor'], 40, [-16, 16, -14, 8], { s: [0.8, 1.2], glapp: 0.6 });
    S.stro(['sten1', 'sten2'], 10, [-16, 16, -12, 6], { s: [0.6, 0.9] });
    S.lagg('klippa1', -26, -44, { s: 2.4, fjarr: true }); S.lagg('klippa2', 24, -48, { s: 2.8, fjarr: true }); S.lagg('klippa1', 2, -58, { s: 3.0, fjarr: true });
    kullar(S, [[-22, -46, 26, 6, 10], [22, -52, 30, 8, 10], [0, -62, 34, 7, 10]], S.O.kulle);
  },
  skog(S) {
    S.lagg('jattetrad', -9.5, -9, { s: 0.95, ry: 0.5 }); S.lagg('jattetrad', 10.5, -11, { s: 0.85, ry: 2.4 }); S.lagg('jattetrad', -1, -24, { s: 1.0 });
    S.lagg('stock', -6.2, -3.8, { s: 1.0, ry: 0.2 }); S.lagg('stock', 7.5, -6.5, { s: 0.9, ry: 2.6 });
    S.stro(['rotbage', 'tornsnar'], 14, [-16, 16, -12, 3], { s: [0.9, 1.2] });
    S.stro(['svampar'], 9, [-14, 14, -10, 6], { s: [0.7, 1.0], glapp: 0.6 });
    S.stro(['ormbunke'], 30, [-16, 16, -12, 6], { s: [0.9, 1.3], glapp: 0.6 });
    S.stro(['gran1', 'gran2', 'gran3'], 20, [-20, 20, -16, -4], { s: [0.9, 1.3], glapp: 0.8 });
    S.stro(['gran1', 'gran2', 'gran3', 'gran2', 'lov2'], 32, [-40, 40, -40, -16], { s: [1.1, 1.6], glapp: 0.7, fjarr: true });
    S.stro(['buske1', 'sten2', 'sten1', 'mossa'], 14, [-16, 16, -12, 6], { s: [0.8, 1.1] });
    S.stro(['gran2', 'gran1'], 10, [-22, -6.5, -4, 10], { s: [1.0, 1.3] }); S.stro(['gran2', 'gran1'], 10, [8, 22, -4, 10], { s: [1.0, 1.3] });
    kullar(S, [[-22, -46, 26, 8, 10], [22, -52, 30, 9, 10]], S.O.kulle);
  },
  krypta(S) {
    S.lagg('kryptingang', 0.5, -11, { s: 1.15, ry: 0.05 });
    S.lagg('valv', -7.8, -6.5, { s: 1.0, ry: 0.3 }); S.lagg('valv', 8.4, -7.5, { s: 1.0, ry: -0.35 });
    for (const [x, z] of [[-5, -2.6], [5.2, -2.8], [-3.4, -8.2], [4.6, -8.6]]) S.lagg('kandelaber', x, z, { s: 1.0 });
    for (let i = 0; i < 4; i++) { S.lagg(i === 2 ? 'kolonn_bruten' : 'kolonn', -5.4 - i * 0.6, -12 + i * 2.6, { s: 1.0 }); S.lagg(i === 1 ? 'kolonn_bruten' : 'kolonn', 6.4 + i * 0.6, -12.6 + i * 2.6, { s: 1.0 }); }
    S.stro(['grav1', 'grav2', 'grav3'], 34, [-18, 18, -16, 4], { s: [0.9, 1.15], glapp: 0.8 });
    S.stro(['dodtrad1', 'dodtrad2'], 10, [-22, 22, -20, -3], { s: [1.0, 1.4] });
    S.stro(['tornsnar', 'rotbage', 'sten1', 'sten2'], 12, [-16, 16, -14, 4], { s: [0.8, 1.1] });
    S.stro(['dodtrad1', 'dodtrad2', 'gran1', 'gran2', 'kolonn_bruten'], 24, [-40, 40, -40, -18], { s: [1.2, 1.8], glapp: 0.7, fjarr: true });
    S.lagg('klippa1', -26, -44, { s: 2.4, fjarr: true }); S.lagg('klippa2', 24, -48, { s: 2.8, fjarr: true });
    kullar(S, [[-22, -46, 26, 6, 10], [22, -52, 30, 8, 10], [0, -60, 30, 6, 10]], S.O.kulle);
  },
  glod(S) {
    S.lagg('vulkan', 9, -70, { s: 0.85, fjarr: true, ry: 0.4 });
    flod(S.W, [[-40, -13], [-20, -11.5], [-8, -13.5], [3, -12], [14, -13.8], [40, -12]], 1.3, '#ff7a20', { glodK: 2.2 }); S.utanGras = (x, z) => Math.abs(z + 12.6) < 2.8;
    S.upptaget.push(...Array.from({ length: 60 }, (_, i) => [-40 + i * 1.4, -12.6, 1.8]));
    S.lagg('basalt', -7.6, -5.2, { s: 1.2 }); S.lagg('basalt', 8.2, -6.8, { s: 1.3 }); S.lagg('basalt', -12, -9, { s: 1.5 });
    S.stro(['lavasten', 'obsidian'], 20, [-16, 16, -10, 4], { s: [0.8, 1.2] });
    S.stro(['basalt', 'sten2', 'dodtrad1', 'dodtrad2'], 14, [-18, 18, -11, 3], { s: [0.9, 1.3] });
    S.stro(['basalt', 'basalt', 'obsidian', 'lavasten', 'dodtrad2'], 26, [-40, 40, -42, -15], { s: [1.1, 1.8], glapp: 0.7, fjarr: true });
    S.stro(['sten1', 'lavasten'], 12, [-16, 16, -6, 8], { s: [0.6, 0.9] });
    kullar(S, [[-26, -48, 22, 6, 10], [30, -52, 24, 7, 10]], S.O.kulle);
  },
  skymning(S) {
    S.lagg('morktorn', -4, -62, { s: 0.42, ry: 0.4, fjarr: true });
    S.lagg('ruin', -8.2, -7.5, { s: 1.0, ry: 0.35 }); S.lagg('ruin', 8.8, -8.5, { s: 1.0, ry: -0.4 }); S.lagg('ruin', 1.5, -15, { s: 1.1, ry: 0.05 });
    for (const [x, z, ry] of [[-5.6, -3.4, 0.5], [6.2, -3.8, -0.5]]) S.lagg('staty', x, z, { s: 1.0, ry });
    S.stro(['kristall'], 16, [-16, 16, -12, 4], { s: [0.9, 1.5] });
    S.stro(['dodtrad1', 'dodtrad2'], 10, [-20, 20, -18, -3], { s: [1.0, 1.4] });
    S.stro(['grav1', 'grav3', 'kolonn_bruten', 'sten1', 'sten2'], 18, [-16, 16, -14, 4], { s: [0.8, 1.1] });
    S.stro(['dodtrad1', 'dodtrad2', 'kristall', 'klippa2', 'kolonn', 'ruin'], 24, [-40, 40, -40, -18], { s: [1.2, 1.8], glapp: 0.7, fjarr: true });
    S.lagg('klippa1', -28, -46, { s: 2.4, fjarr: true }); S.lagg('klippa2', 26, -48, { s: 2.8, fjarr: true });
    kullar(S, [[-22, -50, 26, 6, 10], [22, -54, 30, 8, 10]], S.O.kulle);
  },
};

// slagfältet i områdets stil. Anropas på en ny tom värld (nyVarld) och sätter själv himmel, dimma och mark.
export function byggSlagfalt(W, omr = 'ang') { seed(37); const O = PAL[omr] || PAL.ang; omr = PAL[omr] ? omr : 'ang'; W.kvarn = null;
  ljus(W, O); himmel(W, O.sky, O.moln, O.molnF); W.scene.fog = new THREE.Fog(O.dimma, O.strid[0], O.strid[1]);
 markOmr(W, omr, O, 30);
  const i = (x, z, rad) => x > -3.8 - rad && x < 3.8 + rad && z > -1.6 - rad && z < 4.2 + rad;
  const fri = (x, z, rad) => i(x, z, rad) || (z > 4.2 - rad && x > -8 - rad && x < 10 + rad && z < 20);
  const S = scen(W, O, fri);
  STRID_OMR[omr](S);
  // lågt gräs i mitten, vanligt runt om
  gras(W, 900, [-3.8, 3.8, -1.6, 4.2], () => false, O.gras, O.grasH * 0.5);
  const stort = (x, z) => S.upptaget.some(([a, b, c]) => c > 0.8 && Math.hypot(a - x, b - z) < c * 0.5);
  gras(W, 2600, [-16, 16, -16, 4.2], (x, z) => i(x, z, 0) || stort(x, z) || (S.utanGras && S.utanGras(x, z)), O.gras, O.grasH);
  gras(W, 900, [-12, 14, 4.2, 10], stort, O.gras, O.grasH * 0.55);
  baka(W, S.G, { linje: 0.022 }); baka(W, S.F, { ingenLinje: true, skugga: false, fjarr: true });
}
