// Miljöerna i provspelet, byggda i kod som skärmskissen: borggården, kartan (ett område som diorama med stigen och
// de sex uppdragen) och slagfältet. Varje byggare tar en värld från motor.nyVarld() och returnerar sina ankarpunkter.
import { THREE, V, styla, prop } from './motor.js';
export { THREE, V, styla, prop };

let gs = 11; export const r = () => ((gs = (gs * 16807) % 2147483647) / 2147483647);
export const seed = (n) => { gs = n; };
export const OMR = {
  ang: { sky: [[0, '#4a72c0'], [0.6, '#a8c8ea'], [1, '#f0e2c8']], mark: ['#6aa84a', ['#9a8452aa', '#4e8a36aa'], ['#7cb446', '#5e9a3a', '#9cc858']], stig: '#dcc690', dimma: '#c8d8ec', grasF: ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'] },
  skog: { sky: [[0, '#1c2a3a'], [0.6, '#3e5a52'], [1, '#8aa88a']], mark: ['#3e6a3a', ['#2a4a2aaa', '#5a4a3aaa'], ['#3a6a34', '#2e5a2c', '#4a7a3a']], stig: '#7a6248', dimma: '#4a6a5a', grasF: ['#3a6a34', '#2e5a2c', '#4a7a3a', '#2a4a28'] },
  krypta: { sky: [[0, '#140e24'], [0.6, '#3a2c5a'], [1, '#6a5a8a']], mark: ['#4a4660', ['#2a2640aa', '#5a5470aa'], ['#5a5670', '#3e3a54', '#6a6680']], stig: '#8a8498', dimma: '#3a3050', grasF: ['#4a5a48', '#3a4a3a', '#5a6a54', '#323e30'] },
  glod: { sky: [[0, '#2a0e0e'], [0.55, '#7a2a1a'], [1, '#e08a4a']], mark: ['#4a3430', ['#2a1a18aa', '#6a3a2aaa'], ['#5a3a32', '#3e2a24', '#6a4a3a']], stig: '#8a6a5a', dimma: '#6a3a2a', grasF: ['#5a4a30', '#3e3424', '#6a5a3a', '#2e2418'] },
};

export function himmel(W, stopp, moln = 22, molnF = '#ffffffd0') { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stopp.forEach(([a, f]) => gr.addColorStop(a, f)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < moln; i++) { const x = r() * 512, y = 110 + r() * 230, rr = 16 + r() * 40, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, molnF); cg.addColorStop(1, '#ffffff00'); g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, rr * 2.3, rr * 0.65, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; W.scene.background = t; }
export function markTex(bas, flackar, strån, rep = 14) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = bas; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 60, cg = g.createRadialGradient(x, y, 0, x, y, rr); cg.addColorStop(0, flackar[i % flackar.length]); cg.addColorStop(1, '#0000'); g.fillStyle = cg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 8000; i++) { const x = r() * 512, y = r() * 512, l = 3 + r() * 6; g.strokeStyle = strån[i % strån.length]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function mark(W, tex, storlek = 200) { const m = new THREE.Mesh(new THREE.PlaneGeometry(storlek, storlek), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.ingenStil = true; W.scene.add(m); return m; }
export function gras(W, n, ytan, fri, farger = ['#7cb446', '#5e9a3a', '#9cc858', '#467e32'], hojd = 0.34) {
  const blade = new THREE.ConeGeometry(0.03, hojd, 3); blade.translate(0, hojd / 2, 0);
  const im = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(), P = V(), C = new THREE.Color();
  for (let i = 0, f = 0; i < n && f < n * 20; i++) { const [x0, x1, z0, z1] = ytan, x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (fri(x, z)) { i--; f++; continue; }
    E.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); Q.setFromEuler(E); const s = 0.6 + r() * 0.9; S.set(s, s * (0.7 + r() * 0.8), s); P.set(x, 0, z); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, C.set(farger[i % farger.length])); }
  im.receiveShadow = true; im.userData.ingenStil = true; W.scene.add(im); }
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
export const glow = (color, k = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k });
export function mesh(geo, mat, p, rot, grupp) { const m = new THREE.Mesh(geo, mat); m.position.set(...(p || [0, 0, 0])); m.rotation.set(...(rot || [0, 0, 0])); grupp.add(m); return m; }
export function sten(g, x, y, z, sx, sy, sz, c, bak = false) { const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.12 + Math.sin(v.z * 7.7 - v.y * 4.1) * 0.08); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = mesh(geo, std(c, { flatShading: !bak }), [x, y, z], null, g); m.scale.set(sx, sy, sz); m.userData.ingenLinje = bak; return m; }
export const berg = (g, x, y, z, sx, sy, sz, c) => sten(g, x, y, z, sx, sy, sz, c, true);
export function trad(g0, x, z, s, f = ['#5ea43e', '#4c8a36'], stam = '#7a5030') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.2, 0.32, 2, 7), std(stam), [0, 1, 0], null, g);
  [[0, 2.6, 0, 1.3], [0.7, 2.3, 0.3, 0.9], [-0.6, 2.4, -0.2, 1], [0.1, 3.3, 0, 0.85]].forEach(([a, b, c, rr], k) => mesh(new THREE.IcosahedronGeometry(rr, 1), std(f[k % 2], { flatShading: true }), [a, b, c], null, g));
  g.position.set(x, 0, z); g.scale.setScalar(s); g0.add(g); return g; }
export function gran(g0, x, z, s, f = '#2e5a34') { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), std('#4a3424'), [0, 0.5, 0], null, g);
  [[1.1, 1.6, 1.1], [0.85, 1.4, 1.9], [0.6, 1.2, 2.6]].forEach(([rr, h, y], k) => mesh(new THREE.ConeGeometry(rr, h, 7), std(k % 2 ? f : new THREE.Color(f).multiplyScalar(1.18), { flatShading: true }), [0, y, 0], [0, k * 0.4, 0], g));
  g.position.set(x, 0, z); g.scale.setScalar(s); g0.add(g); return g; }
export const gronMark = () => markTex('#5e9a3a', ['#9a8452aa', '#467e32aa'], ['#7cb446', '#467e32', '#9cc858', '#56903a', '#34642c']);

