// Miljöerna i provspelet, byggda i kod som skärmskissen: borggården, kartan (ett område som diorama med stigen och
// de sex uppdragen) och slagfältet. Varje byggare tar en värld från motor.nyVarld() och returnerar sina ankarpunkter.
import { THREE, V, styla } from './motor.js';

let gs = 11; const r = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);
export const OMR = {
  ang: { sky: [[0, '#4a72c0'], [0.6, '#a8c8ea'], [1, '#f0e2c8']], mark: ['#6aa84a', ['#9a8452aa', '#4e8a36aa'], ['#7cb446', '#5e9a3a', '#9cc858']], stig: '#dcc690', dimma: '#c8d8ec', grasF: ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'] },
  skog: { sky: [[0, '#1c2a3a'], [0.6, '#3e5a52'], [1, '#8aa88a']], mark: ['#3e6a3a', ['#2a4a2aaa', '#5a4a3aaa'], ['#3a6a34', '#2e5a2c', '#4a7a3a']], stig: '#7a6248', dimma: '#4a6a5a', grasF: ['#3a6a34', '#2e5a2c', '#4a7a3a', '#2a4a28'] },
  krypta: { sky: [[0, '#140e24'], [0.6, '#3a2c5a'], [1, '#6a5a8a']], mark: ['#4a4660', ['#2a2640aa', '#5a5470aa'], ['#5a5670', '#3e3a54', '#6a6680']], stig: '#8a8498', dimma: '#3a3050', grasF: ['#4a5a48', '#3a4a3a', '#5a6a54', '#323e30'] },
  glod: { sky: [[0, '#2a0e0e'], [0.55, '#7a2a1a'], [1, '#e08a4a']], mark: ['#4a3430', ['#2a1a18aa', '#6a3a2aaa'], ['#5a3a32', '#3e2a24', '#6a4a3a']], stig: '#8a6a5a', dimma: '#6a3a2a', grasF: ['#5a4a30', '#3e3424', '#6a5a3a', '#2e2418'] },
};

function himmel(W, stopp, moln = 22, molnF = '#ffffffd0') { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stopp.forEach(([a, f]) => gr.addColorStop(a, f)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < moln; i++) { const x = r() * 512, y = 110 + r() * 230, rr = 16 + r() * 40, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, molnF); cg.addColorStop(1, '#ffffff00'); g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, rr * 2.3, rr * 0.65, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; W.scene.background = t; }
function markTex(bas, flackar, strån, rep = 14) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = bas; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 60, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, flackar[i % flackar.length]); cg.addColorStop(1, '#0000'); g.fillStyle = cg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 8000; i++) { const x = r() * 512, y = r() * 512, l = 3 + r() * 6; g.strokeStyle = strån[i % strån.length]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function mark(W, tex, storlek = 200) { const m = new THREE.Mesh(new THREE.PlaneGeometry(storlek, storlek), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.ingenStil = true; W.scene.add(m); return m; }
function gras(W, n, ytan, fri, farger = ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'], hojd = 0.34) {
  const blade = new THREE.ConeGeometry(0.03, hojd, 3); blade.translate(0, hojd / 2, 0);
  const im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(), P = V(), C = new THREE.Color();
  for (let i = 0, f = 0; i < n && f < n * 20; i++) { const [x0, x1, z0, z1] = ytan, x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (fri(x, z)) { i--; f++; continue; }
    E.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); Q.setFromEuler(E); const s = 0.6 + r() * 0.9; S.set(s, s * (0.7 + r() * 0.8), s); P.set(x, 0, z); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, C.set(farger[i % farger.length])); }
  im.receiveShadow = true; im.userData.ingenStil = true; W.scene.add(im); }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const glow = (color, k = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k });
function mesh(geo, mat, p, rot, grupp) { const m = new THREE.Mesh(geo, mat); m.position.set(...(p || [0, 0, 0])); m.rotation.set(...(rot || [0, 0, 0])); grupp.add(m); return m; }
function sten(g, x, y, z, sx, sy, sz, c, bak = false) { const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.12 + Math.sin(v.z * 7.7 - v.y * 4.1) * 0.08); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = mesh(geo, std(c, { flatShading: !bak }), [x, y, z], null, g); m.scale.set(sx, sy, sz); m.userData.ingenLinje = bak; return m; }
const berg = (g, x, y, z, sx, sy, sz, c) => sten(g, x, y, z, sx, sy, sz, c, true);
function trad(g0, x, z, s, f = ['#5ea43e', '#4c8a36'], stam = '#7a5030') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.2, 0.32, 2, 7), std(stam), [0, 1, 0], null, g);
  [[0, 2.6, 0, 1.3], [0.7, 2.3, 0.3, 0.9], [-0.6, 2.4, -0.2, 1], [0.1, 3.3, 0, 0.85]].forEach(([a, b, c, rr], k) => mesh(new THREE.IcosahedronGeometry(rr, 1), std(f[k % 2], { flatShading: true }), [a, b, c], null, g));
  g.position.set(x, 0, z); g.scale.setScalar(s); g0.add(g); return g; }
function gran(g0, x, z, s, f = '#2e5a34') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), std('#4a3424'), [0, 0.5, 0], null, g);
  [[1.1, 1.6, 1.1], [0.85, 1.4, 1.9], [0.6, 1.2, 2.6]].forEach(([rr, h, y], k) => mesh(new THREE.ConeGeometry(rr, h, 7), std(k % 2 ? f : new THREE.Color(f).multiplyScalar(1.18), { flatShading: true }), [0, y, 0], [0, k * 0.4, 0], g));
  g.position.set(x, 0, z); g.scale.setScalar(s); g0.add(g); return g; }
const gronMark = () => markTex('#5e9a3a', ['#9a8452aa', '#467e32aa'], ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c']);

// ---------- borgen: borggården med fyra byggnader, murar, torn och brunnen. → { ankare: {treasury, forge, chapel, yard}, platser }
export function byggBorg(W) { gs = 11; const P = W.props;
  himmel(W, [[0, '#3a5aa8'], [0.5, '#8ab0e0'], [1, '#f6dcc8']]); W.scene.fog = new THREE.Fog('#c8d8ec', 26, 70);
  mark(W, gronMark());
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8a7c6c'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 512; x += 48) { const l = 150 + r() * 40 | 0; g.fillStyle = `rgb(${l},${l - 14},${l - 30})`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
    const gard = new THREE.Mesh(new THREE.CircleGeometry(6.4, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); gard.rotation.x = -Math.PI / 2; gard.position.y = 0.01; gard.receiveShadow = true; gard.userData.ingenStil = true; W.scene.add(gard); }
  const murM = std('#c8b8a0');
  const mur = (x0, z0, x1, z1, h = 2.6) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group();
    mesh(new THREE.BoxGeometry(L, h, 0.9), murM, [0, h / 2, 0], null, g); for (let s = -L / 2 + 0.3; s < L / 2; s += 0.7) mesh(new THREE.BoxGeometry(0.4, 0.4, 0.95), murM, [s, h + 0.2, 0], null, g);
    g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -a; P.add(g); };
  mur(-8, -7, 8, -7); mur(-8, -7, -8, 3); mur(8, -7, 8, 3);
  const torn = (x, z, tak, h = 4.4, rr = 1.05) => { mesh(new THREE.CylinderGeometry(rr, rr * 1.08, h, 16), murM, [x, h / 2, z], null, P); mesh(new THREE.ConeGeometry(rr * 1.3, 2.2, 16), std(tak), [x, h + 1.1, z], null, P);
    mesh(new THREE.BoxGeometry(0.22, 0.42, 0.1), glow('#ffd080', 1.4), [x, h * 0.7, z + rr * 0.98], null, P); mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), std('#5a4030'), [x, h + 2.6, z], null, P);
    const flagga = mesh(new THREE.PlaneGeometry(0.7, 0.4), std(tak === '#4a6ad0' ? '#d84a3a' : '#3a5ad0', { side: THREE.DoubleSide }), [x + 0.36, h + 2.85, z], null, P); flagga.userData.ingenStil = true; W.flaggor = (W.flaggor || []).concat(flagga); };
  torn(-8, -7, '#4a6ad0'); torn(8, -7, '#c84a40'); torn(-8, 3, '#c84a40', 3.8); torn(8, 3, '#4a6ad0', 3.8);
  mesh(new THREE.BoxGeometry(4, 6.5, 2.8), murM, [0, 3.25, -8.6], null, P); mesh(new THREE.ConeGeometry(2.3, 3, 4), std('#4a6ad0'), [0, 8, -8.6], [0, Math.PI / 4, 0], P);
  torn(-2.3, -8.2, '#c84a40', 7.2, 0.8); torn(2.3, -8.2, '#c84a40', 7.2, 0.8);
  mesh(new THREE.CircleGeometry(0.75, 32), glow('#ffcf70', 1.6), [0, 4.6, -7.18], null, P); for (const sx of [-1, 1]) { const b = mesh(new THREE.PlaneGeometry(0.8, 2.2), std('#b83a34', { side: THREE.DoubleSide }), [sx * 1.3, 4.2, -7.15], null, P); b.userData.ingenStil = true; mesh(new THREE.CircleGeometry(0.22, 20), glow('#ffd060', 1.2), [sx * 1.3, 4.6, -7.13], null, P); }
  const tak = (w, d, h, c) => { const geo = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); geo.rotateY(Math.PI / 4); geo.scale(w * 0.75, h, d * 0.75); return new THREE.Mesh(geo, std(c, { flatShading: true })); };
  const sadel = (w, d, h, c) => { const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.2, 0); s.lineTo(0, h); s.lineTo(d / 2 + 0.2, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false }); geo.translate(0, 0, -(w + 0.3) / 2); geo.rotateY(Math.PI / 2); return new THREE.Mesh(geo, std(c, { flatShading: true })); };
  const ankare = {}, bygg = {};
  const B = (namn, x, z, rot, f) => { const g = new THREE.Group(); f(g); g.position.set(x, 0, z); g.rotation.y = rot; P.add(g); const top = new THREE.Box3().setFromObject(g); ankare[namn] = V(x, top.max.y + 0.35, z); bygg[namn] = g; return g; };
  B('treasury', -4.3, -3.6, 0.35, (g) => { mesh(new THREE.BoxGeometry(2.6, 2.2, 2.2), std('#d8c8a8'), [0, 1.1, 0], null, g); mesh(new THREE.SphereGeometry(1.15, 24, 12, 0, 6.3, 0, Math.PI / 2), std('#e8b040', { metalness: 0.7, roughness: 0.35 }), [0, 2.2, 0], null, g);
    mesh(new THREE.ConeGeometry(0.12, 0.6, 8), std('#ffd060', { metalness: 0.8, roughness: 0.3 }), [0, 3.6, 0], null, g); mesh(new THREE.BoxGeometry(0.8, 1.2, 0.1), std('#6a4020'), [0, 0.6, 1.11], null, g);
    for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 10), std('#efe2c8'), [sx * 1.05, 1.1, 1.15], null, g);
    mesh(new THREE.BoxGeometry(0.55, 0.36, 0.36), std('#8a5a2a'), [0.95, 0.18, 1.6], [0, 0.3, 0], g); for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), glow('#ffc840', 0.8), [0.5 + r() * 0.3, 0.02 + i * 0.04, 1.7 + r() * 0.2], null, g); });
  B('forge', 4.3, -3.6, -0.35, (g) => { mesh(new THREE.BoxGeometry(2.8, 2, 2.2), std('#9a6a44'), [0, 1, 0], null, g); const s = sadel(2.8, 2.2, 1.3, '#a83a30'); s.position.y = 2; g.add(s);
    mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), std('#8a7c70'), [0.8, 2.6, -0.4], null, g); W.essja = mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), glow('#ff7a20', 2.2), [0.8, 3.72, -0.4], null, g);
    mesh(new THREE.BoxGeometry(1.1, 0.9, 0.1), glow('#ff8a30', 1.8), [-0.5, 0.75, 1.11], null, g);
    mesh(new THREE.BoxGeometry(0.6, 0.35, 0.3), std('#5a5a66', { metalness: 0.7, roughness: 0.4 }), [0.7, 0.55, 1.6], null, g); mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.4, 8), std('#4a3a30'), [0.7, 0.2, 1.6], null, g); });
  B('chapel', -4.7, 0.9, 0.55, (g) => { mesh(new THREE.BoxGeometry(2.1, 2.6, 2.6), std('#efe6d6'), [0, 1.3, 0], null, g); const s = sadel(2.6, 2.1, 1.5, '#4a6ad0'); s.rotation.y = Math.PI / 2; s.position.y = 2.6; g.add(s);
    mesh(new THREE.BoxGeometry(0.9, 1.2, 0.9), std('#efe6d6'), [0, 3.7, 0.6], null, g); mesh(new THREE.ConeGeometry(0.75, 2, 4), std('#4a6ad0'), [0, 5.3, 0.6], [0, Math.PI / 4, 0], g);
    mesh(new THREE.CircleGeometry(0.5, 24), glow('#ffb8f0', 1.6), [0, 1.9, 1.31], null, g); mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 24), std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [0, 1.9, 1.32], null, g);
    mesh(new THREE.BoxGeometry(0.7, 1.1, 0.08), std('#6a4020'), [0, 0.55, 1.31], null, g); mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 16), glow('#ffe070', 1.5), [0, 6.55, 0.6], null, g); });
  B('yard', 4.6, 1.1, -0.5, (g) => { const st = std('#8a5a3a'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (i === 0 || i === 3 || k === 0 || k === 3) mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), st, [-1.5 + i, 0.4, -1.2 + k * 0.8], null, g);
    for (const z of [-1.2, 1.2]) for (const y of [0.35, 0.65]) mesh(new THREE.BoxGeometry(3.1, 0.08, 0.06), st, [0, y, z], null, g); for (const x of [-1.5, 1.5]) for (const y of [0.35, 0.65]) mesh(new THREE.BoxGeometry(0.06, 0.08, 2.5), st, [x, y, 0], null, g);
    for (const x of [-0.6, 0.6]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), st, [x, 0.75, 0], null, g); mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), st, [x, 1.15, 0], null, g); mesh(new THREE.CapsuleGeometry(0.24, 0.4, 4, 10), std('#d8b878'), [x, 1.05, 0], null, g); mesh(new THREE.SphereGeometry(0.18, 12, 10), std('#d8b878'), [x, 1.6, 0], null, g); }
    mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 24), std('#e8d8a8'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.11, 24), std('#c84040'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), std('#e8d8a8'), [0, 1, -1.05], [Math.PI / 2, 0, 0], g); });
  { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.75, 20, 1, true), std('#a89884', { side: THREE.DoubleSide }), [0, 0.38, 0], null, g); mesh(new THREE.TorusGeometry(0.86, 0.12, 8, 24), std('#b8a890'), [0, 0.75, 0], [Math.PI / 2, 0, 0], g);
    const vatten = mesh(new THREE.CircleGeometry(0.8, 20), glow('#5aa8e8', 0.5), [0, 0.5, 0], [-Math.PI / 2, 0, 0], g); vatten.userData.ingenStil = true;
    for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), std('#7a5030'), [sx * 0.8, 1.2, 0], null, g); const t = tak(1.9, 1.9, 0.8, '#a83a30'); t.position.y = 2.3; g.add(t);
    g.position.set(0, 0, -2.4); P.add(g); }
  for (const [x, z, s] of [[-12, -4, 1.6], [12, -3, 1.5], [-13, 4, 1.4], [13, 5, 1.7], [-11, -12, 1.8], [11, -12, 1.6]]) trad(P, x, z, s);
  berg(P, -20, 0, -30, 12, 7, 6, '#8aa070'); berg(P, 18, 0, -32, 14, 8, 6, '#7a9a64');
  gras(W, 2500, [-16, 16, -12, 10], (x, z) => Math.hypot(x, z) < 6.6 || (Math.abs(x) < 8.6 && z < 3.4 && z > -7.6));
  styla(P, { linje: 0.02 });
  // platser för hjältarna på gården (upp till sju)
  const platser = [[-1.5, 1.0, 0.35], [0.1, 1.9, 0], [1.6, 0.9, -0.4], [2.6, -1.0, -0.8], [-2.6, -0.8, 0.8], [-0.8, -0.2, 0.2], [0.9, -0.6, -0.2]];
  return { ankare, bygg, platser };
}

// ---------- kartan: ett område som diorama. → { noder: [V3 ×6] }
export function byggKarta(W, omr = 'ang') { gs = 23; const P = W.props, O = OMR[omr];
  himmel(W, O.sky, omr === 'ang' ? 20 : 8, omr === 'ang' ? '#ffffffd0' : '#ffffff40'); W.scene.fog = new THREE.Fog(O.dimma, 16, 40);
  mark(W, markTex(...O.mark));
  const N = [[-5.4, 2.2], [-3.4, 1.0], [-1.2, 1.9], [0.6, 0.4], [2.6, 1.3], [4.6, -0.2]], kurva = new THREE.CatmullRomCurve3([V(-7.5, 0.03, 3), ...N.map(([x, z]) => V(x, 0.03, z)), V(7, 0.03, -1.5)]);
  const tub = new THREE.TubeGeometry(kurva, 160, 0.32, 8); tub.scale(1, 0.08, 1); const sm = new THREE.Mesh(tub, std(O.stig)); sm.receiveShadow = true; sm.userData.ingenStil = true; W.scene.add(sm);
  const noder = [], ringar = [];
  N.forEach(([x, z], i) => { const boss = i === 5, rr = boss ? 0.62 : 0.46; mesh(new THREE.CylinderGeometry(rr, rr * 1.1, 0.22, 28), std(omr === 'ang' ? '#d8ccb0' : '#8a8498'), [x, 0.11, z], null, P);
    ringar.push(mesh(new THREE.TorusGeometry(rr, 0.055, 8, 40), boss ? glow('#ff5a4a', 1.2) : std('#e8b850', { metalness: 0.8, roughness: 0.35 }), [x, 0.22, z], [Math.PI / 2, 0, 0], P)); noder.push(V(x, 0.22, z)); });
  const naraStig = (x, z, d) => { for (let i = 0; i <= 60; i++) { const p = kurva.getPoint(i / 60); if (Math.hypot(p.x - x, p.z - z) < d) return true; } return false; };
  if (omr === 'ang') {
    const flod = new THREE.CatmullRomCurve3([V(-9, 0.02, -2.5), V(-4, 0.02, -1.4), V(-1, 0.02, -2.8), V(3, 0.02, -2.2), V(9, 0.02, -3.6)]), fg = new THREE.TubeGeometry(flod, 120, 0.55, 8); fg.scale(1, 0.03, 1);
    const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: '#4aa0e0', emissive: '#2a70b0', emissiveIntensity: 0.35, roughness: 0.2 })); fm.userData.ingenStil = true; W.scene.add(fm);
    { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.2, 8), std('#e8dcc4'), [0, 1.1, 0], null, g); mesh(new THREE.ConeGeometry(0.6, 0.8, 8), std('#a83a30'), [0, 2.6, 0], null, g);
      const nav = new THREE.Group(); nav.position.set(0, 2.1, 0.55); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); mesh(new THREE.BoxGeometry(0.22, 1.5, 0.04), std('#f0e8d8'), [0, 0.8, 0], null, a); a.rotation.z = i * Math.PI / 2 + 0.3; nav.add(a); } g.add(nav); W.kvarn = nav;
      g.position.set(-1.0, 0, 0.6); g.rotation.y = 0.2; P.add(g); }
    for (const [x, z, s] of [[-6.5, -0.4, 0.55], [-2.4, -0.3, 0.5], [1.8, -0.8, 0.6], [5.8, 1.6, 0.55], [6.4, -2.6, 0.7], [-4.4, 3.4, 0.5], [3.2, 2.9, 0.5], [-7.2, 1.6, 0.6]]) trad(P, x, z, s);
    for (let i = 0; i < 40; i++) { const x = -7 + r() * 14, z = -1.2 + r() * 4.4; if (naraStig(x, z, 0.6)) continue; mesh(new THREE.SphereGeometry(0.05, 6, 5), std(['#ffe070', '#ff8ab0', '#ffffff', '#b8a0ff'][i % 4], { emissive: '#222' }), [x, 0.1, z], null, P); }
    berg(P, -9, -1, -9, 7, 4, 3, '#7a9a5a'); berg(P, 0, -1, -11, 9, 4, 3, '#6a8a4a'); berg(P, 9, -1, -10, 8, 5, 3, '#7a9a5a');
  } else if (omr === 'skog') {
    for (let i = 0; i < 46; i++) { const x = -8 + r() * 16, z = -3.5 + r() * 6.8; if (naraStig(x, z, 0.9)) continue; gran(P, x, z, 0.45 + r() * 0.35); }
  } else if (omr === 'krypta') {
    for (const [x, z, h] of [[-6, -1.2, 1.6], [-2.6, -1.6, 0.9], [2.2, -2.0, 1.8], [5.6, 1.6, 1.1], [-0.2, 3.0, 0.7]]) { mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 10), std('#9a94a8'), [x, h / 2, z], null, P); mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), std('#9a94a8'), [x, h + 0.07, z], null, P); }
    berg(P, -9, 0, -8, 6, 5, 3, '#3a3450'); berg(P, 8, 0, -9, 7, 6, 3, '#3a3450');
  } else {
    { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(4, 4.5, 14, 1, true), std('#5a3a32', { flatShading: true, side: THREE.DoubleSide }), [0, 2.25, 0], null, g); mesh(new THREE.CircleGeometry(1.1, 14), glow('#ff7a20', 3), [0, 4.0, 0], [-Math.PI / 2, 0, 0], g); g.position.set(1, 0, -7); P.add(g); }
  }
  gras(W, omr === 'ang' ? 1800 : 900, [-9, 9, -4, 4], (x, z) => naraStig(x, z, 0.5), O.grasF, omr === 'ang' ? 0.34 : 0.26);
  styla(P, { linje: 0.012 });
  return { noder, ringar, kurva };
}

// ---------- slagfältet: ängen med kvarnen i bakgrunden, fri yta i mitten
export function byggSlagfalt(W) { gs = 37; const P = W.props;
  himmel(W, [[0, '#2c4f9e'], [0.5, '#7aa8e0'], [1, '#f2dcc8']]); W.scene.fog = new THREE.Fog('#c8d8ec', 18, 60);
  mark(W, gronMark());
  gras(W, 3500, [-12, 12, -12, 8], (x, z) => Math.abs(x) < 3.8 && z > -1.6 && z < 4.2);
  berg(P, -22, -2, -46, 16, 6, 5, '#7a9a7a'); berg(P, 20, -2, -48, 18, 7, 5, '#6a8a6a');
  for (const a of [[-8, -9, 1.4], [-5, -14, 1.2], [6, -12, 1.5], [9, -7, 1.3], [12, -13, 1.6], [-12, -16, 1.7], [2, -18, 1.5], [-2, -13, 1.1], [15, -18, 1.8], [-10, 6, 1.3], [11, 7, 1.4]]) trad(P, ...a);
  { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.9, 1.4, 4.4, 8), std('#e8dcc4'), [0, 2.2, 0], null, g); mesh(new THREE.ConeGeometry(1.2, 1.6, 8), std('#a83a30'), [0, 5.2, 0], null, g);
    const nav = new THREE.Group(); nav.position.set(0, 4.3, 1.1); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); mesh(new THREE.BoxGeometry(0.45, 3, 0.06), std('#f0e8d8'), [0, 1.6, 0], null, a); a.rotation.z = i * Math.PI / 2 + 0.5; nav.add(a); } g.add(nav); W.kvarn = nav; g.position.set(-5.5, 0, -8); g.rotation.y = 0.5; P.add(g); }
  for (let i = 0; i < 6; i++) { const s = 0.2 + r() * 0.35; sten(P, -6 + r() * 12, 0, -5 + r() * 2.5, s, s * 0.7, s, '#a8a094'); }
  styla(P);
}
