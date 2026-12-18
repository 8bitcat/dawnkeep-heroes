// Kartans områden och slagfälten i provspelet.
import { THREE, V, styla, prop, r, seed, OMR, himmel, markTex, mark, gras, std, glow, mesh, sten, berg, trad, gran, gronMark } from './miljo.js';

export const NATUR_PROPS = [];

// ---------- kartan: ett område som diorama. → { noder: [V3 ×6] }
export function byggKarta(W, omr = 'ang') { seed(23); const P = W.props, O = OMR[omr];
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
export function byggSlagfalt(W) { seed(37); const P = W.props;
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
