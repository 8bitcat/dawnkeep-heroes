// Alla drag: namn, vilket klipp i Blender-modellen, träffar och effekter på bildnummer (30 fps).
// c = sammanhanget arenan ger: c.F (effekter), c.p(namn) (punkter i världen), c.traff(skada, o), c.lak(n), c.text(t),
// c.ekon(), c.dolj(b), c.k (kraft: 1 för vanliga drag, 1–1.7 för superslaget efter laddning), c.niva.
import * as THREE from 'three';
import { V, rnd } from './fx.js';

const rr = (a, b) => a + rnd() * (b - a);
// små modeller till projektilerna
function pil(f = '#b0ffc0', skala = 1) { const g = new THREE.Group(); g.scale.setScalar(skala); const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 5), new THREE.MeshBasicMaterial({ color: '#6a4a2a' })); sk.rotation.x = Math.PI / 2; g.add(sk);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 4), new THREE.MeshBasicMaterial({ color: f })); sp.rotation.x = Math.PI / 2; sp.position.z = 0.3; g.add(sp); return g; }
function kniv() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.22, 4), new THREE.MeshBasicMaterial({ color: '#ffb0b8' })); b.rotation.x = Math.PI / 2; b.position.z = 0.06; g.add(b); return g; }
function ljusspjut() { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), m); s.rotation.x = Math.PI / 2; g.add(s); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), m); sp.rotation.x = Math.PI / 2; sp.position.z = 0.82; g.add(sp); return g; }

// hjälp: vanligt närstridsslag
const slag = (c, p, farg, farg2, skada, o = {}) => { c.F.traff(p, { farg, farg2, k: o.k || 1 }); c.traff(skada, o); };

export const HJALTAR = {
  rowan: { namn: 'Rowan', klass: 'Riddare', glod: '#5ac8ff', vapen: ['svard'], ikon: '⚔',
    drag: {
      slag1: { namn: 'Snabbhugg', narstrid: true, spar: [[5, 17, 'svard', '#ffffff', '#5ac8ff']],
        fx: { 12: (c) => { slag(c, c.p('mal'), '#bfe8ff', '#5ac8ff', 24); c.F.snitt(c.p('mal'), { farg: '#9ad8ff', rot: -0.7 }); } } },
      slag2: { namn: 'Bakåthugg', narstrid: true, spar: [[7, 17, 'svard', '#ffffff', '#5ac8ff']],
        fx: { 12: (c) => { slag(c, c.p('mal'), '#bfe8ff', '#5ac8ff', 28); c.F.snitt(c.p('mal'), { farg: '#9ad8ff', rot: 2.6 }); } } },
      super: { namn: 'Gryningshugget', narstrid: true, avst: 1.0, spar: [[3, 20, 'svard', '#fff8d0', '#ffb040', 1.4]],
        fx: { 5: (c) => c.F.sprite(c.p('spets'), { farg: '#fff4c0', s0: 0.2, s1: 1.6, liv: 0.4 }),
          8: (c) => { c.F.stralar(() => c.p('spets'), { liv: 0.2, takt: 200, typ: 'gnista', farg: '#fff', farg2: '#ffc040', s: [0.12, 0.02], fart: 0.6, livP: 0.4 }); },
          12: (c) => { const m = c.p('malmark'), k = c.k; slag(c, c.p('mal'), '#ffe080', '#ff9a30', Math.round(62 * k), { k: 1.5 * k, krit: true, kraft: 0.6 });
            c.F.pelare(m, { farg: '#ffd870', r: 0.8 * k, h: 9, liv: 1.1 }); c.F.chock(m, { farg: '#ffe8a0', k }); c.F.stenar(m, { k }); c.F.dekal(m, { farg: '#ffc040', r: 2.2 * k, liv: 2.6 });
            c.F.slow(0.45, 0.25); c.F.ljusblixt('#fff4d0', 0.65); c.F.skaka(0.2 * k); },
          16: (c) => c.F.burst(c.p('mal'), 40, { typ: 'stjarna', farg: '#fff8d0', farg2: '#ffb040', s: [0.18, 0.03], fart: 3, upp: 2, livP: 1, drag: 1.5 }) } },
      trollA: { namn: 'Sköldslag', narstrid: true, avst: 1.05, spar: [[7, 17, 'hand_l', '#ffffff', '#5ac8ff', 1.4]],
        fx: { 11: (c) => c.F.kupol(() => c.p('skold'), { farg: '#9ad8ff', r: 0.55, liv: 0.5, a: 1 }),
          12: (c) => { slag(c, c.p('mal'), '#ffffff', '#5ac8ff', 18, { kraft: 0.8 }); c.F.chock(c.p('malmark'), { farg: '#9ad8ff', k: 0.6 }); c.text('BEDÖVAD', '#9ad8ff', 'mal'); } } },
      trollB: { namn: 'Stridsrop', sjalv: true,
        fx: { 10: (c) => { const m = c.p('mark'); c.F.ring(m, { farg: '#ff7040', r1: 3.2, liv: 0.7 }); c.F.ring(m, { farg: '#ffd060', r1: 2.2, liv: 0.5 }); c.F.pelare(m, { farg: '#ff6a30', r: 0.5, h: 2.6, liv: 1.1, a: 0.3 });
            c.F.stralar(() => c.p('mark'), { liv: 1.3, takt: 40, typ: 'laga', farg: '#ffe0a0', farg2: '#ff4a20', s: [0.2, 0.04], fart: 0.4, upp: 2.2, livP: 0.8, radie: 0.8, a: 0.7 });
            c.F.lampa(c.p('brost'), '#ff7040', 40, 1.2); c.F.skaka(0.08); c.text('STYRKA +30%', '#ffb070'); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.sprite(c.p('spets'), { farg: '#fff4c0', s0: 0.2, s1: 1.4, liv: 0.6 }); c.F.burst(c.p('spets'), 30, { typ: 'stjarna', farg: '#fff', farg2: '#ffd060', s: [0.12, 0.02], fart: 2, livP: 1.2, grav: 1 }); } } },
    } },

  mira: { namn: 'Mira', klass: 'Präst', glod: '#ffd870', vapen: ['klubba'], ikon: '✚',
    drag: {
      slag1: { namn: 'Klubbslag', narstrid: true, spar: [[5, 17, 'klubba', '#fff6d0', '#ffd060']],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#fff0b0', '#ffb040', 22); c.F.burst(c.p('mal'), 16, { typ: 'stjarna', farg: '#fff8d0', farg2: '#ffd060', s: [0.14, 0.02], fart: 2.5, livP: 0.7 }); } } },
      slag2: { namn: 'Svepslag', narstrid: true, spar: [[7, 17, 'klubba', '#fff6d0', '#ffd060']],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#fff0b0', '#ffb040', 25); c.F.snitt(c.p('mal'), { farg: '#ffe090', rot: 1.4 }); } } },
      super: { namn: 'Solens dom',
        fx: { 8: (c) => { c.F.sprite(c.p('hand_l'), { farg: '#fff4c0', s0: 0.3, s1: 2, liv: 0.6 }); c.F.lampa(c.p('hand_l'), '#ffd870', 30, 0.8); },
          10: (c) => { const m = c.p('malmark'); c.F.dekal(m, { tex: c.F.tex().runor, farg: '#ffd870', r: 1.7 * c.k, liv: 1.8, vr: -1.2, upp: 0.2 }); c.F.ring(m, { farg: '#ffe8a0', r0: 3, r1: 0.4, liv: 0.5 }); },
          15: (c) => c.F.pelare(c.p('malmark'), { farg: '#ffe8a0', r: 0.85 * c.k, h: 14, liv: 1.1, upp: 0.08 }),
          17: (c) => { const k = c.k; c.F.explosion(c.p('mal'), { farg: '#ffe070', farg2: '#ff9a30', k: 0.9 * k, rok: false }); c.traff(Math.round(56 * k), { krit: true, kraft: 0.4 });
            c.F.burst(c.p('mal'), 50, { typ: 'stjarna', farg: '#fff', farg2: '#ffd060', s: [0.2, 0.03], fart: 3.5, upp: 3, livP: 1.2, drag: 1.2 }); c.F.slow(0.4, 0.3); c.F.ljusblixt('#fff8d8', 0.7); } } },
      trollA: { namn: 'Helande ljus', sjalv: true,
        fx: { 8: (c) => { const m = c.p('mark'); c.F.pelare(m, { farg: '#b8ffa0', r: 0.7, h: 4.5, liv: 1.5, inre: '#fffbe0' }); c.F.ring(m, { farg: '#c8ffb0', r1: 2.4, liv: 0.8 }); c.F.dekal(m, { tex: c.F.tex().runor, farg: '#c8ffb0', r: 1.1, liv: 1.6, vr: 1 });
            c.F.stralar(() => c.p('mark'), { liv: 1.3, takt: 70, typ: 'stjarna', farg: '#ffffff', farg2: '#9aff8a', s: [0.14, 0.03], fart: 0.2, upp: 1.4, livP: 1.2, radie: 0.7 }); },
          13: (c) => c.lak(45) } },
      trollB: { namn: 'Heligt skydd', sjalv: true,
        fx: { 10: (c) => { c.F.kupol(() => c.p('mark'), { farg: '#ffd870', r: 1.15, liv: 1.7 }); c.F.ring(c.p('mark'), { farg: '#ffe8a0', r1: 2.2, liv: 0.6 }); c.F.lampa(c.p('brost'), '#ffd870', 25, 1.4); c.text('SKYDD +50%', '#ffe08a'); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.sprite(c.p('hand_l'), { farg: '#fff4c0', s0: 0.3, s1: 1.8, liv: 0.7 }); c.F.burst(c.p('hand_l'), 40, { typ: 'stjarna', farg: '#fff', farg2: '#ffd060', s: [0.14, 0.02], fart: 2.2, livP: 1.4, upp: 1 }); } } },
    } },

  pell: { namn: 'Pell', klass: 'Magiker', glod: '#9a8aff', vapen: ['stav'], ikon: '✦',
    drag: {
      slag1: { namn: 'Arkan stöt', narstrid: true, avst: 1.25, spar: [[6, 15, 'stav', '#e0d8ff', '#9a8aff', 1.2]],
        fx: { 6: (c) => c.F.sprite(c.p('spets'), { farg: '#c8b8ff', s0: 0.1, s1: 0.7, liv: 0.25, folj: () => c.p('spets') }),
          11: (c) => { const s = c.p('spets'); slag(c, c.p('mal'), '#c8b8ff', '#6a4aff', 20); c.F.sprite(s, { farg: '#d8ccff', s0: 0.2, s1: 1.1, liv: 0.25 });
            c.F.ring(s, { farg: '#b89aff', r1: 1.0, mark: false, tex: c.F.tex().runor, liv: 0.35 }); c.F.burst(s, 22, { typ: 'gnista', farg: '#fff', farg2: '#9a8aff', s: [0.1, 0.02], fart: 3.5, livP: 0.45 }); } } },
      slag2: { namn: 'Stavslag', narstrid: true, avst: 1.25, spar: [[7, 17, 'stav', '#e0d8ff', '#9a8aff']],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#d8ccff', '#8a6aff', 18); c.F.ring(c.p('mal'), { farg: '#b89aff', r1: 1.6, mark: false, tex: c.F.tex().runor, liv: 0.4 }); } } },
      super: { namn: 'Meteor',
        fx: { 6: (c) => c.F.sprite(c.p('spets'), { farg: '#ffb070', s0: 0.2, s1: 1.4, liv: 0.6 }),
          8: (c) => { const m = c.p('malmark'); c.F.dekal(m, { tex: c.F.tex().runor, farg: '#ff8a40', r: 1.8 * c.k, liv: 2.2, vr: 1.4, upp: 0.3 }); c.F.lampa(m.clone().setY(0.4), '#ff8a40', 20, 1.2); },
          16: (c) => { const k = c.k, m = c.p('malmark'); const fran = m.clone().add(V(-3, 10, -2.5));
            c.F.projektil(fran, m.clone().setY(0.25), { tid: 0.5, bage: 0, farg: '#ffb040', farg2: '#c02010', storlek: 1.0 * k, svans: 'laga', takt: 260,
              vid: (p) => { c.F.explosion(p, { k: 1.45 * k }); c.F.stenar(p, { k }); c.F.chock(p, { farg: '#ffb070', k }); c.traff(Math.round(72 * k), { krit: true, kraft: 0.6 }); c.F.slow(0.4, 0.3); } });
            if (c.niva >= 2) for (let i = 0; i < 3; i++) { const o = V(rr(-1.6, 1.6), 0, rr(-1.6, 1.6)); c.later(4 + i * 3, () => c.F.projektil(fran.clone().add(o), m.clone().add(o).setY(0.2), { tid: 0.42, bage: 0, farg: '#ffb040', farg2: '#c02010', storlek: 0.5, svans: 'laga', takt: 120, vid: (p) => { c.F.explosion(p, { k: 0.6 }); c.traff(Math.round(9 * k), { liten: true }); } })); } } } },
      trollA: { namn: 'Eldklot',
        fx: { 4: (c) => c.F.stralar(() => c.p('hand_l'), { liv: 0.33, takt: 120, typ: 'laga', farg: '#fff0b0', farg2: '#ff4010', s: [0.3, 0.05], fart: 0.3, upp: 0.8, livP: 0.35 }),
          14: (c) => c.F.projektil(c.p('hand_l'), () => c.p('mal'), { tid: 0.33, bage: 0.25, farg: '#ff9a30', farg2: '#c02010', storlek: 0.55, svans: 'laga',
            vid: (p) => { c.F.explosion(p, { k: 0.7 }); c.traff(34, { kraft: 0.5 }); c.text('BRÄNNS', '#ff9a50', 'mal'); } }) } },
      trollB: { namn: 'Blixtpil',
        fx: { 9: (c) => c.F.sprite(c.p('spets'), { farg: '#e0d8ff', s0: 0.2, s1: 1.4, liv: 0.6 }),
          10: (c) => { c.F.blixtstrale(() => c.p('spets'), () => c.p('mal'), { farg: '#c8b8ff', liv: 0.55, bredd: 0.035, grenar: 4 }); c.F.ljusblixt('#c8b8ff', 0.35); },
          11: (c) => { slag(c, c.p('mal'), '#e0d8ff', '#8a6aff', 30); c.F.burst(c.p('mal'), 30, { typ: 'gnista', farg: '#fff', farg2: '#9a8aff', s: [0.12, 0.02], fart: 4, livP: 0.5 }); },
          18: (c) => { c.F.blixtstrale(() => c.p('spets'), () => c.p('mal'), { farg: '#c8b8ff', liv: 0.3, bredd: 0.025, grenar: 2 }); c.traff(10, { liten: true }); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.sprite(c.p('spets'), { farg: '#d8ccff', s0: 0.3, s1: 1.8, liv: 0.6 }); c.F.ring(c.p('mark'), { farg: '#b89aff', r1: 2, tex: c.F.tex().runor, liv: 1 }); c.F.burst(c.p('spets'), 40, { typ: 'stjarna', farg: '#fff', farg2: '#9a8aff', s: [0.12, 0.02], fart: 2, livP: 1.3 }); } } },
    } },

  kit: { namn: 'Kit', klass: 'Tjuv', glod: '#ff3a4a', vapen: ['dolk_r', 'dolk_l'], ikon: '✖',
    drag: {
      slag1: { namn: 'Korshugg', narstrid: true, avst: 0.9, spar: [[5, 14, 'dolk_r', '#ffe0e0', '#ff3a4a'], [5, 14, 'dolk_l', '#ffe0e0', '#ff3a4a']],
        fx: { 8: (c) => { slag(c, c.p('mal'), '#ffc0c8', '#ff3a4a', 22); c.F.kryss(c.p('mal'), { farg: '#ff3a4a', s: 1.5 }); } } },
      slag2: { namn: 'Snurrhugg', narstrid: true, avst: 0.9, spar: [[6, 19, 'dolk_r', '#ffe0e0', '#ff3a4a'], [6, 19, 'dolk_l', '#ffe0e0', '#ff3a4a']],
        fx: { 8: (c) => c.ekon(), 11: (c) => c.ekon(), 15: (c) => { slag(c, c.p('mal'), '#ffc0c8', '#ff3a4a', 26); c.F.ring(c.p('mal'), { farg: '#ff5a6a', r1: 1.8, mark: false, liv: 0.3 }); } } },
      super: { namn: 'Skuggdans', narstrid: true, avst: 0.85, spar: [[2, 26, 'dolk_r', '#ffe0e0', '#ff2a3a'], [2, 26, 'dolk_l', '#ffe0e0', '#ff2a3a']],
        fx: { 0: (c) => { c.F.burst(c.p('mark').add(V(0, 0.6, 0)), 30, { typ: 'rok', farg: '#4a2a4a', farg2: '#1a0a1a', s: [0.6, 1.4], fart: 1.4, livP: 1, a: 0.8 }); },
          2: (c) => c.ekon(), 4: (c) => c.ekon(), 8: (c) => c.ekon(), 13: (c) => c.ekon(), 18: (c) => c.ekon(), 21: (c) => c.ekon(),
          6: (c) => { slag(c, c.p('mal'), '#ffc0c8', '#ff2a3a', Math.round(14 * c.k)); c.F.snitt(c.p('mal'), { farg: '#ff3a4a', rot: rr(0, 6) }); },
          10: (c) => { slag(c, c.p('mal'), '#ffc0c8', '#ff2a3a', Math.round(14 * c.k)); c.F.snitt(c.p('mal'), { farg: '#ff3a4a', rot: rr(0, 6) }); },
          23: (c) => { slag(c, c.p('mal'), '#ffffff', '#ff2a3a', Math.round(40 * c.k), { krit: true, k: 1.4 * c.k, kraft: 0.5 }); c.F.kryss(c.p('mal'), { farg: '#ff2a3a', s: 2.6 * c.k }); c.F.slow(0.4, 0.25); c.F.ljusblixt('#ff3a4a', 0.4);
            c.F.burst(c.p('mal'), 40, { typ: 'strimma', farg: '#fff', farg2: '#ff2a3a', s: [0.4, 0.05], fart: 6, livP: 0.4 }); } } },
      trollA: { namn: 'Kastknivar',
        fx: { 11: (c) => { for (let i = -1; i <= 1; i++) { const off = V(i * 0.35, i === 0 ? 0.1 : -0.05, 0);
          c.F.projektil(c.p('hand_r'), () => c.p('mal').add(off), { tid: 0.2 + Math.abs(i) * 0.03, bage: 0.05, farg: '#ff6a7a', storlek: 0.2, svans: 'strimma', modell: kniv(), rotera: false, vid: (p) => { c.F.traff(p, { farg: '#ffc0c8', farg2: '#ff3a4a', k: 0.6 }); c.traff(11, { liten: i !== 0 }); } }); } } } },
      trollB: { namn: 'Rökbomb', sjalv: true,
        fx: { 10: (c) => { const m = c.p('mark'); c.F.burst(m.clone().setY(0.3), 50, { typ: 'rok', farg: '#6a5a72', farg2: '#2a2232', s: [0.8, 2.0], fart: 2.2, upp: 0.6, livP: 1.6, drag: 2, a: 0.85 }); c.F.ring(m, { farg: '#c8a8d8', r1: 2.2, liv: 0.5 }); c.F.sprite(m.clone().setY(0.5), { farg: '#ffffff', s0: 0.5, s1: 2.4, liv: 0.2 }); },
          12: (c) => c.dolj(true), 30: (c) => { c.dolj(false); c.F.burst(c.p('mark').setY(0.6), 20, { typ: 'rok', farg: '#4a3a52', farg2: '#1a1222', s: [0.5, 1.2], fart: 1.2, livP: 0.8, a: 0.7 }); c.text('UNDVIKER', '#ff8a9a'); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.sprite(c.p('spets'), { farg: '#ffd0d8', s0: 0.2, s1: 1.2, liv: 0.5 }); c.F.burst(c.p('spets'), 20, { typ: 'gnista', farg: '#fff', farg2: '#ff3a4a', s: [0.1, 0.02], fart: 2, livP: 0.8 }); } } },
    } },

  fenna: { namn: 'Fenna', klass: 'Jägare', glod: '#7aff9a', vapen: ['bage'], ikon: '➶',
    drag: {
      slag1: { namn: 'Bågslag', narstrid: true, avst: 0.9, spar: [[6, 16, 'bage', '#e0ffe0', '#7aff9a', 1.3]],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#d0ffd8', '#5ad87a', 22); c.F.snitt(c.p('mal'), { farg: '#9aff9a', rot: 3.0 });
          c.F.burst(c.p('mal'), 14, { typ: 'gnista', farg: '#fff', farg2: '#7aff9a', s: [0.1, 0.02], fart: 3, livP: 0.4 }); c.F.burst(c.p('mal'), 10, { typ: 'lov', farg: '#c8ff90', farg2: '#3a8a3a', s: [0.12, 0.08], fart: 2, upp: 1, grav: 1.5, livP: 1 }); } } },
      slag2: { namn: 'Dubbelskott',
        fx: { 8: (c) => c.F.projektil(c.p('greppvapen'), () => c.p('mal').add(V(0.15, 0.1, 0)), { tid: 0.17, bage: 0.04, farg: '#b0ffc0', storlek: 0.22, svans: 'strimma', modell: pil(), vid: (p) => slag(c, p, '#d0ffd8', '#5ad87a', 14, { k: 0.7 }) }),
          15: (c) => c.F.projektil(c.p('greppvapen'), () => c.p('mal').add(V(-0.15, -0.1, 0)), { tid: 0.17, bage: 0.04, farg: '#b0ffc0', storlek: 0.22, svans: 'strimma', modell: pil(), vid: (p) => slag(c, p, '#d0ffd8', '#5ad87a', 16, { k: 0.8 }) }) } },
      super: { namn: 'Pilregn',
        fx: { 10: (c) => { c.F.projektil(c.p('greppvapen'), c.p('greppvapen').add(V(0, 9, 0)), { tid: 0.35, bage: 0, farg: '#b0ffc0', storlek: 0.5, svans: 'gnista', modell: pil('#ffffff') }); c.F.sprite(c.p('greppvapen'), { farg: '#c8ffd0', s0: 0.3, s1: 1.6, liv: 0.4 }); },
          14: (c) => { const m = c.p('malmark'); c.F.dekal(m, { tex: c.F.tex().runor, farg: '#7aff9a', r: 1.9 * c.k, liv: 2.2, vr: 0.8, upp: 0.25 }); c.F.ring(m, { farg: '#b0ffc0', r0: 3, r1: 1.8, liv: 0.5 }); },
          20: (c) => { const n = Math.round(14 + 8 * c.niva); for (let i = 0; i < n; i++) { const o = V(rr(-1.5, 1.5) * c.k, 0, rr(-1.5, 1.5) * c.k); const m = c.p('malmark');
            c.later(i * 0.9, () => c.F.projektil(m.clone().add(o).add(V(-0.6, 8, -0.4)), m.clone().add(o).setY(0.05), { tid: 0.25, bage: 0, farg: '#c8ffd0', storlek: 0.4, svans: 'gnista', modell: pil('#ffffff', 2),
              vid: (p) => { c.F.sprite(p.clone().setY(0.15), { farg: '#b0ffc0', s0: 0.1, s1: 0.8, liv: 0.25 }); c.F.burst(p, 6, { typ: 'gnista', farg: '#fff', farg2: '#7aff9a', s: [0.08, 0.01], fart: 2.5, grav: 5, livP: 0.4 }); } })); } },
          27: (c) => c.traff(Math.round(20 * c.k), { liten: true }), 33: (c) => c.traff(Math.round(20 * c.k), { liten: true }),
          40: (c) => { slag(c, c.p('mal'), '#ffffff', '#5ad87a', Math.round(34 * c.k), { krit: true, k: 1.2 }); c.F.chock(c.p('malmark'), { farg: '#b0ffc0', k: 0.8 * c.k }); } } },
      trollA: { namn: 'Snärjrötter',
        fx: { 8: (c) => { c.F.burst(c.p('hand_r'), 20, { typ: 'lov', farg: '#b0ff90', farg2: '#3a8a3a', s: [0.12, 0.08], fart: 1.5, livP: 0.8 }); c.F.ring(c.p('mark'), { farg: '#7aff9a', r1: 1.6, liv: 0.5 }); },
          10: (c) => c.F.rankor(c.p('malmark'), { n: 8, h: 1.5 }), 13: (c) => { c.traff(18, { kraft: 0 }); c.text('FAST', '#9aff9a', 'mal'); } } },
      trollB: { namn: 'Trippelskott',
        fx: { 11: (c) => { for (let i = -1; i <= 1; i++) c.F.projektil(c.p('greppvapen'), () => c.p('mal').add(V(i * 0.45, 0, 0)), { tid: 0.18 + Math.abs(i) * 0.02, bage: 0.04, farg: '#b0ffc0', storlek: 0.22, svans: 'strimma', modell: pil(), vid: (p) => slag(c, p, '#d0ffd8', '#5ad87a', 12, { k: 0.6, liten: i !== 0 }) }); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => c.F.burst(c.p('greppvapen'), 40, { typ: 'lov', farg: '#c8ff90', farg2: '#3a8a3a', s: [0.14, 0.1], fart: 2.4, upp: 1, grav: 1.5, livP: 1.6 }) } },
    } },

  bodo: { namn: 'Bodo', klass: 'Munk', glod: '#ffa040', vapen: [], ikon: '✊',
    drag: {
      slag1: { namn: 'Snabba nävar', narstrid: true, avst: 0.85, spar: [[2, 6, 'hand_l', '#fff0c0', '#ffa040'], [6, 10, 'hand_r', '#fff0c0', '#ffa040']],
        fx: { 4: (c) => slag(c, c.p('hand_l'), '#ffe0a0', '#ff8a30', 10, { k: 0.6, liten: true }), 8: (c) => { slag(c, c.p('hand_r'), '#ffe0a0', '#ff8a30', 16); c.F.ring(c.p('hand_r'), { farg: '#ffc070', r1: 1.2, mark: false, liv: 0.25 }); } } },
      slag2: { namn: 'Rundspark', narstrid: true, avst: 0.95, spar: [[5, 16, 'fot_r', '#fff0c0', '#ffa040']],
        fx: { 10: (c) => { slag(c, c.p('fot_r'), '#ffe0a0', '#ff8a30', 26, { kraft: 0.6 }); c.F.snitt(c.p('mal'), { farg: '#ffb060', rot: 0.4, s: 2 }); } } },
      super: { namn: 'Tusen nävar', narstrid: true, avst: 0.85, spar: [[1, 20, 'hand_l', '#fff0c0', '#ff8a30'], [1, 20, 'hand_r', '#fff0c0', '#ff8a30']],
        fx: Object.assign(Object.fromEntries([3, 6, 9, 12, 15, 18].map((f, i) => [f, (c) => { const h = c.p(i % 2 ? 'hand_r' : 'hand_l'); c.F.sprite(h, { farg: '#ffd080', s0: 0.2, s1: 1, liv: 0.15 }); c.F.ring(h, { farg: '#ffc070', r1: 0.8, mark: false, liv: 0.18 }); c.traff(Math.round(7 * c.k), { liten: true, tyst: true }); c.ekon(); c.F.skaka(0.04); }])),
          { 22: (c) => c.F.stralar(() => c.p('brost').add(V(0, 0, 0)), { liv: 0.15, takt: 300, typ: 'laga', farg: '#fff0c0', farg2: '#ff6010', s: [0.3, 0.05], fart: 0.2, livP: 0.3, dra: null }),
            26: (c) => { const k = c.k; c.F.explosion(c.p('mal'), { farg: '#ffb050', farg2: '#ff5010', k: 1.0 * k, rok: false }); c.F.chock(c.p('malmark'), { farg: '#ffc070', k }); c.traff(Math.round(52 * k), { krit: true, kraft: 0.8 }); c.F.slow(0.45, 0.25);
              c.F.projektil(c.p('mal'), c.p('mal').add(c.fram().multiplyScalar(4)), { tid: 0.35, bage: 0, farg: '#ffc070', storlek: 1.2 * k, svans: 'laga', takt: 200 }); } }) },
      trollA: { namn: 'Chi-klot',
        fx: { 4: (c) => { c.F.stralar(() => c.p('handmitt'), { liv: 0.45, takt: 160, typ: 'mjuk', farg: '#fff0c0', farg2: '#ff8a30', s: [0.14, 0.04], fart: 0, livP: 0.35, dra: null }); c.F.sprite(c.p('handmitt'), { farg: '#ffb050', s0: 0.1, s1: 0.9, liv: 0.5, folj: () => c.p('handmitt') }); },
          18: (c) => c.F.projektil(c.p('handmitt'), () => c.p('mal'), { tid: 0.3, bage: 0.05, farg: '#ffb050', farg2: '#ff5010', storlek: 0.75, svans: 'laga', vid: (p) => { c.F.explosion(p, { farg: '#ffb050', farg2: '#ff5010', k: 0.8, rok: false }); c.traff(38, { kraft: 0.6 }); } }) } },
      trollB: { namn: 'Järnkropp', sjalv: true,
        fx: { 12: (c) => { c.F.kupol(() => c.p('mark'), { farg: '#ffb040', r: 1.0, liv: 1.5, hex: false }); c.F.ring(c.p('mark'), { farg: '#ffd080', r1: 2.4, liv: 0.6 }); c.F.lampa(c.p('brost'), '#ffa040', 30, 1.4);
            c.F.stralar(() => c.p('mark'), { liv: 1.2, takt: 80, typ: 'laga', farg: '#fff0c0', farg2: '#ff6010', s: [0.3, 0.05], fart: 0.3, upp: 2, livP: 0.8, radie: 0.5 }); c.text('JÄRNKROPP', '#ffc070'); },
          20: (c) => c.lak(30) } },
      seger: { namn: 'Seger', sjalv: true, fx: { 10: (c) => { c.F.sprite(c.p('hand_r'), { farg: '#ffd080', s0: 0.3, s1: 1.6, liv: 0.5 }); c.F.burst(c.p('hand_r'), 40, { typ: 'laga', farg: '#fff0c0', farg2: '#ff6010', s: [0.25, 0.04], fart: 1.5, upp: 1.5, livP: 0.8 }); } } },
    } },

  aurelia: { namn: 'Aurelia', klass: 'Sollansiär', glod: '#ffe070', vapen: ['lans'], ikon: '☀',
    drag: {
      slag1: { namn: 'Lansstöt', narstrid: true, avst: 1.35, spar: [[6, 15, 'lans', '#fffbe0', '#ffd040']],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#fff4c0', '#ffb040', 26); c.F.ring(c.p('mal'), { farg: '#ffe070', r1: 1.4, mark: false, liv: 0.3 }); } } },
      slag2: { namn: 'Uppåtsvep', narstrid: true, avst: 1.3, spar: [[7, 17, 'lans', '#fffbe0', '#ffd040']],
        fx: { 11: (c) => { slag(c, c.p('mal'), '#fff4c0', '#ffb040', 24); c.F.snitt(c.p('mal'), { farg: '#ffe070', rot: -1.6, s: 2 }); } } },
      super: { namn: 'Solstörtning', narstrid: true, avst: 1.2, spar: [[8, 16, 'lans', '#ffffff', '#ffb020', 1]],
        fx: { 0: (c) => c.F.stralar(() => c.p('brost').add(V(0, 0, 0.1)), { liv: 0.5, takt: 60, typ: 'lov', farg: '#ffffff', farg2: '#ffe8a0', s: [0.16, 0.1], fart: 1.2, grav: -0.5, livP: 1 }),
          8: (c) => { c.F.sprite(c.p('brost'), { farg: '#ffd860', s0: 0.5, s1: 2.2, liv: 0.45, a: 0.6 }); c.F.lampa(c.p('brost'), '#ffe070', 25, 0.6); },
          13: (c) => { const k = c.k, m = c.p('malmark'); c.F.explosion(c.p('mal'), { farg: '#ffe070', farg2: '#ff8a20', k: 1.15 * k }); c.F.pelare(m, { farg: '#ffe8a0', r: 0.9 * k, h: 10, liv: 1 }); c.F.chock(m, { farg: '#fff0b0', k });
            c.traff(Math.round(66 * k), { krit: true, kraft: 0.7 }); c.F.burst(c.p('mal'), 40, { typ: 'lov', farg: '#ffffff', farg2: '#ffe8a0', s: [0.18, 0.12], fart: 4, upp: 2, grav: 2, livP: 1.5, drag: 1 }); c.F.slow(0.45, 0.25); } } },
      trollA: { namn: 'Ljusspjut',
        fx: { 8: (c) => c.F.sprite(c.p('hand_l'), { farg: '#fff4c0', s0: 0.2, s1: 1.2, liv: 0.4, folj: () => c.p('hand_l') }),
          14: (c) => c.F.projektil(c.p('hand_l'), () => c.p('mal'), { tid: 0.2, bage: 0.03, farg: '#fff0a0', storlek: 0.4, svans: 'gnista', modell: ljusspjut(), vid: (p) => { slag(c, p, '#ffffff', '#ffd040', 32, { kraft: 0.5 }); c.F.pelare(c.p('malmark'), { farg: '#ffe8a0', r: 0.45, h: 5, liv: 0.6 }); } }) } },
      trollB: { namn: 'Solstrålning', sjalv: true,
        fx: { 10: (c) => { const b = c.p('brost'); c.F.sprite(b, { farg: '#ffd860', s0: 0.6, s1: 2.8, liv: 0.8, a: 0.55 }); c.F.ring(c.p('mark'), { farg: '#ffe070', r1: 4, liv: 0.7 }); c.F.ljusblixt('#fff4c0', 0.3); c.F.lampa(b, '#ffe070', 30, 1);
            c.F.burst(b, 36, { typ: 'strimma', farg: '#fff', farg2: '#ffd040', s: [0.5, 0.1], fart: 7, livP: 0.5 }); },
          12: (c) => { slag(c, c.p('mal'), '#fff4c0', '#ffb040', 22, { k: 0.8 }); c.lak(20); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.sprite(c.p('spets'), { farg: '#fff4c0', s0: 0.3, s1: 1.8, liv: 0.6 }); c.F.burst(c.p('brost'), 40, { typ: 'lov', farg: '#ffffff', farg2: '#ffe8a0', s: [0.16, 0.1], fart: 2, upp: 1, grav: 0.8, livP: 1.8 }); } } },
    } },

  brann: { namn: 'Brann', klass: 'Bastion (ny)', glod: '#60e0ff', vapen: ['hammare'], ikon: 'ϟ',
    drag: {
      slag1: { namn: 'Hammarslag', narstrid: true, avst: 1.05, spar: [[7, 16, 'hammare', '#e0f8ff', '#60e0ff']],
        fx: { 12: (c) => { slag(c, c.p('mal'), '#e0f8ff', '#40a0ff', 30, { k: 1.1, kraft: 0.5 }); const m = c.p('malmark'); c.F.chock(m, { farg: '#9ae8ff', k: 0.6 });
          for (let i = 0; i < 2; i++) c.F.blixtstrale(c.p('spets'), m.clone().add(V(rr(-0.8, 0.8), 0, rr(-0.8, 0.8))), { farg: '#9ae8ff', liv: 0.25, bredd: 0.02, grenar: 1 }); } } },
      slag2: { namn: 'Sköldstöt', narstrid: true, avst: 1.1, spar: [[7, 17, 'hand_l', '#ffffff', '#60e0ff', 1.4]],
        fx: { 12: (c) => { slag(c, c.p('mal'), '#ffffff', '#60e0ff', 18, { kraft: 0.9 }); c.F.ring(c.p('skold'), { farg: '#9ae8ff', r1: 1.4, mark: false, tex: c.F.tex().hex, liv: 0.35 }); } } },
      super: { namn: 'Åskslaget', narstrid: true, avst: 1.05, spar: [[4, 16, 'hammare', '#ffffff', '#60e0ff', 1]],
        fx: { 5: (c) => { c.F.blixtstrale(c.p('spets').add(V(-1, 8, -1)), () => c.p('spets'), { farg: '#9ae8ff', liv: 0.35, bredd: 0.05, grenar: 3 }); c.F.ljusblixt('#c8f0ff', 0.5); c.F.lampa(c.p('spets'), '#60e0ff', 50, 0.4); },
          12: (c) => { const k = c.k, m = c.p('malmark'); c.F.explosion(c.p('mal'), { farg: '#9ae8ff', farg2: '#2060ff', k: 1.1 * k }); c.F.stenar(m, { k, n: 18 }); c.F.chock(m, { farg: '#c8f0ff', k: 1.2 * k });
            c.F.dekal(m, { farg: '#60e0ff', r: 2.4 * k, liv: 2.5 }); c.traff(Math.round(72 * k), { krit: true, kraft: 0.7 }); c.F.slow(0.45, 0.25); c.F.ljusblixt('#e0f8ff', 0.8);
            for (let i = 0; i < 3 + c.niva; i++) { const o = V(rr(-1.6, 1.6), 0, rr(-1.6, 1.6)); c.later(i * 2, () => { const g = m.clone().add(o); c.F.blixtstrale(g.clone().add(V(rr(-1, 1), 9, rr(-1, 1))), g, { farg: '#9ae8ff', liv: 0.3, bredd: 0.045, grenar: 3 }); c.F.ring(g, { farg: '#9ae8ff', r1: 1.2, liv: 0.3 }); c.F.lampa(g.clone().setY(0.5), '#60e0ff', 30, 0.3); }); } } } },
      trollA: { namn: 'Kedjeblixt',
        fx: { 9: (c) => { c.F.blixtstrale(() => c.p('spets'), () => c.p('mal'), { farg: '#9ae8ff', liv: 0.6, bredd: 0.035, grenar: 3 }); c.F.ljusblixt('#c8f0ff', 0.3); },
          10: (c) => slag(c, c.p('mal'), '#e0f8ff', '#40a0ff', 26),
          14: (c) => { const a = c.p('mal'), b = a.clone().add(V(2.2, -0.3, -1.6)); c.F.blixtstrale(a, b, { farg: '#9ae8ff', liv: 0.35, bredd: 0.03, grenar: 2 }); c.F.traff(b, { farg: '#9ae8ff', farg2: '#2060ff', k: 0.7 }); },
          17: (c) => c.traff(12, { liten: true }) } },
      trollB: { namn: 'Tornmur', sjalv: true,
        fx: { 8: (c) => { c.F.kupol(() => c.p('mark'), { farg: '#60e0ff', r: 1.3, liv: 1.8 }); c.F.ring(c.p('mark'), { farg: '#9ae8ff', r1: 2.6, liv: 0.6 }); c.text('HÅNAR', '#9ae8ff'); },
          11: (c) => { c.F.ring(c.p('skold'), { farg: '#9ae8ff', r1: 1.2, mark: false, tex: c.F.tex().hex, liv: 0.3 }); c.F.burst(c.p('skold'), 14, { typ: 'gnista', farg: '#fff', farg2: '#60e0ff', s: [0.1, 0.02], fart: 2.5, livP: 0.4 }); },
          17: (c) => { c.F.ring(c.p('skold'), { farg: '#9ae8ff', r1: 1.2, mark: false, tex: c.F.tex().hex, liv: 0.3 }); c.F.burst(c.p('skold'), 14, { typ: 'gnista', farg: '#fff', farg2: '#60e0ff', s: [0.1, 0.02], fart: 2.5, livP: 0.4 }); c.text('ARG PÅ BRANN', '#ff8a7a', 'mal'); } } },
      seger: { namn: 'Seger', sjalv: true, fx: { 14: (c) => { c.F.blixtstrale(c.p('spets').add(V(0.5, 8, -0.5)), () => c.p('spets'), { farg: '#9ae8ff', liv: 0.4, bredd: 0.04, grenar: 3 }); c.F.ljusblixt('#c8f0ff', 0.4); c.F.sprite(c.p('spets'), { farg: '#c8f0ff', s0: 0.3, s1: 2, liv: 0.5 }); } } },
    } },
};

export const MONSTER = {
  h_tornling: { namn: 'Törnling', hp: 420, vapen: ['tornsvard'], glod: '#a8ff50',
    drag: { attack: { namn: 'Törnhugg', narstrid: true, avst: 1.15, spar: [[9, 19, 'tornsvard', '#f0ffc0', '#80ff40']],
      fx: { 13: (c) => { const h = c.p('hjaltebrost'); c.F.traff(h, { farg: '#c8ff80', farg2: '#40a020', k: 1 }); c.F.burst(h, 24, { typ: 'rok', farg: '#7ac040', farg2: '#2a5a1a', s: [0.3, 0.9], fart: 1.5, livP: 1, a: 0.6 });
        c.F.rankor(c.p('hjaltemark'), { n: 5, h: 0.6, liv: 0.9, farg: '#5a3a26' }); c.skadaHjalte(18); c.text('GIFT', '#a8ff60', 'hjalte'); } } } } },
};
export const ORDNING = ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann'];
