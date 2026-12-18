// Borggården i provspelet (byggs av byggBorg i spel.js).
import { THREE, V, styla, prop, r, seed, OMR, himmel, markTex, mark, gras, std, glow, mesh, sten, berg, trad, gran, gronMark } from './miljo.js';

export const BORG_PROPS = [];

// ---------- borgen: borggården med fyra byggnader, murar, torn och brunnen. → { ankare: {treasury, forge, chapel, yard}, platser }
export function byggBorg(W) { seed(11); const P = W.props;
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

