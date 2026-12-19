// Borggården i provspelet (byggs av byggBorg i spel.js). Byggnaderna, muren, tornen och smådelarna är Blender-modeller
// (tools/blender/miljo_borg.py → modeller/m_borg_*.glb). Allt som står still slås ihop per material efter placeringen,
// så att telefonen ritar några tiotal nät i stället för tusentals. Saknas en modell hoppas den delen över.
import { THREE, V, styla, prop, r, seed, himmel, mark, gras, berg, trad, gronMark } from './miljo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DELAR = ['port', 'mur', 'mur_b', 'mur_c', 'torn', 'torn_bla', 'treasury', 'forge', 'chapel', 'yard', 'brunn',
  'tunna', 'lada', 'hobal', 'vagn', 'stand', 'lykta', 'fana', 'fana_bla', 'blomlada', 'gang', 'kant'];
const TRAD = ['m_n_lov1', 'm_n_lov2', 'm_n_lov3', 'm_n_gran1', 'm_n_buske1'];
export const BORG_PROPS = [...DELAR.map((n) => 'm_borg_' + n), ...TRAD];
const TEST = new URLSearchParams(location.search).get('test') === '1';

// en Blender-del utan toon (den läggs på efter sammanslagningen), på (x, z), vriden rot runt Y, skala s (tal eller [x, y, z])
function del(g, namn, x, z, rot = 0, s = 1) {
  const o = prop('m_borg_' + namn, { stil: false }); if (!o) return null;
  o.position.set(x, 0, z); o.rotation.y = rot; if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s); g.add(o); return o;
}

// slår ihop alla nät under g (som inte är placerad själv) med samma material till ett nät och lägger på toon och kontur.
// behall = namn på nät som ska leva kvar för sig (ässjans eld, som spel.js låter pulsera).
function slaIhop(g, linje, behall = []) {
  g.updateMatrixWorld(true); const per = new Map(), kvar = [];
  g.traverse((o) => { if (!o.isMesh) return; if (behall.includes(o.name)) { kvar.push(o); return; }
    const geo = o.geometry.clone(); if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(o.matrixWorld); const k = o.material.name || o.material.uuid;
    if (!per.has(k)) per.set(k, { mat: o.material, geos: [] }); per.get(k).geos.push(geo); });
  const ut = new THREE.Group();
  for (const { mat, geos } of per.values()) { const geo = mergeGeometries(geos, false); if (!geo) continue; const m = new THREE.Mesh(geo, mat); m.name = mat.name; ut.add(m); }
  for (const o of kvar) { const m = o.matrixWorld.clone(); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); ut.add(o); }
  styla(ut, { linje }); return ut;
}

// gårdsplanen: hällar i rader med fogar, lite ljusare överkant och mörkare nederkant
function gardsplan(W) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#6c5e50'; g.fillRect(0, 0, N, N);
  const rad = 8, rh = N / rad;
  for (let k = 0; k < rad; k++) { const y = k * rh; let x = -r() * 90;
    while (x < N) { const w = 90 + r() * 90, l = 158 + r() * 34 | 0, tint = r() * 10 | 0;
      for (const dx of [0, -N]) { const sx = x + dx; if (sx + w < 0 || sx > N) continue;
        g.fillStyle = `rgb(${l + tint},${l - 10},${l - 28})`; g.beginPath(); g.roundRect(sx + 5, y + 5, w - 10, rh - 10, 14); g.fill();
        g.fillStyle = `rgba(255,246,226,0.22)`; g.beginPath(); g.roundRect(sx + 9, y + 8, w - 20, 9, 5); g.fill();
        g.fillStyle = `rgba(70,50,36,0.22)`; g.beginPath(); g.roundRect(sx + 9, y + rh - 18, w - 18, 9, 5); g.fill();
        if (r() < 0.35) { g.strokeStyle = 'rgba(80,62,48,0.35)'; g.lineWidth = 2; g.beginPath(); const a = sx + 20 + r() * (w - 40); g.moveTo(a, y + 12); g.lineTo(a + (r() - 0.5) * 30, y + rh * 0.6); g.stroke(); } }
      x += w; } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2, 3.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const gard = new THREE.Mesh(new THREE.CircleGeometry(6.5, 72), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  gard.rotation.x = -Math.PI / 2; gard.position.y = 0.01; gard.receiveShadow = true; gard.userData.ingenStil = true; W.scene.add(gard);
}

// ---------- borgen: borggården med fyra byggnader, porthus, murar, torn, brunnen och smådelar. → { ankare, bygg, platser }
export function byggBorg(W) { seed(11); const P = W.props;
  himmel(W, [[0, '#3a5aa8'], [0.5, '#8ab0e0'], [1, '#f6dcc8']]); W.scene.fog = new THREE.Fog('#c8d8ec', 26, 70);
  mark(W, gronMark());
  gardsplan(W);

  // de fyra byggnaderna som går att bygga ut (etiketten sitter över varje)
  const ankare = {}, bygg = {};
  const B = (namn, x, z, rot) => { const g = new THREE.Group(); bygg[namn] = g;
    if (!del(g, namn, x, z, rot)) { ankare[namn] = V(x, 3, z); return; }
    const ut = slaIhop(g, 0.014, ['essja']); P.add(ut); bygg[namn] = ut;
    const top = new THREE.Box3().setFromObject(ut); ankare[namn] = V(x, top.max.y + 0.35, z);
    const e = ut.getObjectByName('essja'); if (e) W.essja = e; };
  B('treasury', -4.3, -3.6, 0.35);
  B('forge', 4.3, -3.6, -0.35);
  B('chapel', -4.7, 0.9, 0.55);
  B('yard', 4.6, 1.1, -0.5);

  // porthuset, muren och tornen, brunnen och smådelarna: en enda sammanslagen grupp
  const R = new THREE.Group();
  del(R, 'port', 0, -8.0, 0);
  const mur = (x0, z0, x1, z1, typer) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), s = L / (n * 2), a = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; del(R, typer[i % typer.length], x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, -a, [s, 1, 1]); } };
  mur(-6.85, -7, -4.15, -7, ['mur_c']); mur(4.15, -7, 6.85, -7, ['mur_c']);
  mur(-8, 1.85, -8, -5.85, ['mur', 'mur_b', 'mur_c', 'mur']); mur(8, -5.85, 8, 1.85, ['mur', 'mur_c', 'mur_b', 'mur']);
  for (const [x, z, typ, s] of [[-8, -7, 'torn', 1], [8, -7, 'torn_bla', 1], [-8, 3, 'torn_bla', 0.9], [8, 3, 'torn', 0.9]]) del(R, typ, x, z, Math.atan2(-x, -z), s);
  del(R, 'brunn', 0, -2.4, 0);
  // kantsten runt gården (öppen framtill där gången går ut) och den stenlagda gången
  const nk = 64; for (let i = 0; i < nk; i++) { const a = (i + 0.5) / nk * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.11) continue;
    del(R, 'kant', Math.sin(a) * 6.56, Math.cos(a) * 6.56, a + (r() - 0.5) * 0.06); }
  for (let k = 0; k < 4; k++) del(R, 'gang', (r() - 0.5) * 0.12, 7.55 + k * 1.98, (r() - 0.5) * 0.06);
  // liv på gården: marknadsstånd och vagn vid porten, lyktor, fanor, tunnor, lådor, höbalar och blommor
  del(R, 'stand', -1.95, -5.05, 0.22); del(R, 'vagn', 2.15, -5.0, -0.65);
  for (const [x, z] of [[-1.15, -5.75], [1.15, -5.75], [-5.7, 4.3], [5.7, 4.3]]) del(R, 'lykta', x, z, 0);
  del(R, 'fana', -6.35, 3.2, 0.6); del(R, 'fana_bla', 6.35, 3.2, -0.6);
  for (const [x, z, s] of [[6.55, -1.75, 1], [7.0, -2.15, 0.9], [6.7, -1.25, 0.85], [-6.6, -1.6, 1]]) del(R, 'tunna', x, z, r() * 6, s);
  for (const [x, z, y] of [[-6.35, -2.25, 0], [-6.9, -1.95, 0]]) del(R, 'lada', x, z, r() * 0.6);
  for (const [x, z, rot] of [[6.95, 2.25, 0.3], [6.55, 2.9, -0.2]]) del(R, 'hobal', x, z, rot);
  for (const [x, z, rot] of [[-1.25, -3.75, 0.25], [1.25, -3.75, -0.25]]) del(R, 'blomlada', x, z, rot);
  P.add(slaIhop(R, 0.016));

  // träden utanför muren: naturens Blender-träd (tools/blender/miljo_natur.py), skalade till höjden h; annars de enkla
  const tradH = (namn, x, z, h) => { const o = prop(namn, { stil: false }); if (!o) return false; const b = new THREE.Box3().setFromObject(o), k = h / Math.max(0.5, b.max.y - b.min.y);
    o.scale.setScalar(k); o.position.set(x, 0, z); o.rotation.y = r() * 6.3; P.add(o); return true; };
  [[-12, -4, 1.6], [12, -3, 1.5], [-13, 4, 1.4], [13, 5, 1.7], [-11, -12, 1.8], [11, -12, 1.6], [-15, -8, 1.5], [15, -8, 1.6], [-16, 1, 1.3], [16, 0, 1.4]].forEach(([x, z, s], i) => {
    if (!tradH(TRAD[i % 3], x, z, 3.6 * s)) trad(P, x, z, s); });
  for (const [x, z] of [[-9.6, 5.2], [9.8, 5.6], [-10.5, -1], [10.4, -0.5], [-3.2, 8.5], [3.4, 8.8]]) tradH('m_n_buske1', x, z, 0.9 + r() * 0.4);
  for (const [x, z] of [[-17, -14], [17, -15], [-19, -4]]) tradH('m_n_gran1', x, z, 6 + r() * 2);
  berg(P, -20, 0, -30, 12, 7, 6, '#8aa070'); berg(P, 18, 0, -32, 14, 8, 6, '#7a9a64');
  gras(W, 2500, [-16, 16, -12, 10], (x, z) => Math.hypot(x, z) < 6.75 || (Math.abs(x) < 8.6 && z < 3.4 && z > -7.6) || (Math.abs(x) < 0.85 && z > 6));
  styla(P, { linje: 0.02 });

  // testläget: window.borgKam = { pos: [x, y, z], mal: [x, y, z], fov } styr kameran (närbilder vid granskning)
  if (TEST) W.scene.onBeforeRender = (ren, sc, kam) => { const k = window.borgKam; if (!k) return;
    kam.position.set(...k.pos); kam.lookAt(...k.mal); kam.updateMatrixWorld(); if (k.fov && kam.fov !== k.fov) { kam.fov = k.fov; kam.updateProjectionMatrix(); } };

  // platser för hjältarna på gården (upp till sju)
  const platser = [[-1.5, 1.0, 0.35], [0.1, 1.9, 0], [1.6, 0.9, -0.4], [2.6, -1.0, -0.8], [-2.6, -0.8, 0.8], [-0.8, -0.2, 0.2], [0.9, -0.6, -0.2]];
  return { ankare, bygg, platser };
}
