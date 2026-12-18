// Effektmotorn för stridsarenan. Allt uppdateras med update(dt) i speltid, med seedad slump så att
// samma knapptryck ger samma bild (för filmning). Inget köpt: alla texturer ritas här i canvas.
import * as THREE from 'three';

let seed = 12345;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const nySlump = (s) => { seed = s; };
const rr = (a, b) => a + rnd() * (b - a);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = (c) => new THREE.Color(c);
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
export { V, ease };

// ---------- texturer
function canvasTex(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); draw(g, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function rad(g, n, stops) { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, n, n); }
// atlas 4x2: 0 mjuk, 1 gnista, 2 låga, 3 rök, 4 stjärna, 5 löv, 6 ring, 7 strimma
const ATLAS = canvasTex(512, (g) => {
  const s = 128, cell = (i, f) => { g.save(); g.translate((i % 4) * s, Math.floor(i / 4) * s); f(g, s); g.restore(); };
  cell(0, (g, n) => rad(g, n, [[0, '#ffffffff'], [0.35, '#ffffffaa'], [1, '#ffffff00']]));
  cell(1, (g, n) => { rad(g, n, [[0, '#ffffff'], [0.15, '#ffffffcc'], [0.4, '#ffffff22'], [1, '#ffffff00']]); g.translate(n / 2, n / 2);
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.fillStyle = '#ffffffdd'; g.beginPath(); g.moveTo(-2.5, 0); g.lineTo(0, -n * 0.48); g.lineTo(2.5, 0); g.lineTo(0, n * 0.48); g.fill(); } });
  cell(2, (g, n) => { const r = g.createRadialGradient(n / 2, n * 0.62, 0, n / 2, n * 0.62, n * 0.42); r.addColorStop(0, '#ffffffff'); r.addColorStop(0.5, '#ffffff88'); r.addColorStop(1, '#ffffff00');
    g.fillStyle = r; g.beginPath(); g.moveTo(n / 2, n * 0.05); g.bezierCurveTo(n * 0.9, n * 0.5, n * 0.85, n * 0.95, n / 2, n * 0.95); g.bezierCurveTo(n * 0.15, n * 0.95, n * 0.1, n * 0.5, n / 2, n * 0.05); g.fill(); });
  cell(3, (g, n) => { for (let i = 0; i < 9; i++) { const x = n * (0.3 + Math.sin(i * 2.3) * 0.18 + 0.2), y = n * (0.3 + Math.cos(i * 1.7) * 0.18 + 0.2), r = n * (0.18 + (i % 3) * 0.05);
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, '#ffffff70'); rg.addColorStop(1, '#ffffff00'); g.fillStyle = rg; g.fillRect(0, 0, n, n); } });
  cell(4, (g, n) => { rad(g, n, [[0, '#ffffff'], [0.12, '#ffffffdd'], [0.3, '#ffffff33'], [1, '#ffffff00']]); g.translate(n / 2, n / 2); g.fillStyle = '#ffffff';
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? n * 0.12 : n * 0.42; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill(); });
  cell(5, (g, n) => { g.translate(n / 2, n / 2); g.rotate(0.6); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, n * 0.18, n * 0.4, 0, 0, 7); g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -n * 0.38); g.lineTo(0, n * 0.38); g.stroke(); });
  cell(6, (g, n) => { g.strokeStyle = '#ffffff'; g.lineWidth = n * 0.07; g.beginPath(); g.arc(n / 2, n / 2, n * 0.38, 0, 7); g.stroke(); g.globalCompositeOperation = 'lighter'; rad(g, n, [[0.6, '#ffffff00'], [0.75, '#ffffff55'], [0.9, '#ffffff00']]); });
  cell(7, (g, n) => { const l = g.createLinearGradient(0, 0, 0, n); l.addColorStop(0, '#ffffff00'); l.addColorStop(0.5, '#ffffffff'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(n * 0.44, 0, n * 0.12, n); });
});
const T = {
  glod: canvasTex(128, (g, n) => rad(g, n, [[0, '#ffffff'], [0.2, '#ffffffcc'], [0.5, '#ffffff33'], [1, '#ffffff00']])),
  stjarna: canvasTex(256, (g, n) => { rad(g, n, [[0, '#ffffff'], [0.2, '#fff8e0dd'], [0.55, '#ffffff22'], [1, '#ffffff00']]); g.translate(n / 2, n / 2);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? '#ffffff66' : '#ffffffcc'; g.beginPath(); g.moveTo(0, -3); g.lineTo(n * (i % 2 ? 0.32 : 0.48), 0); g.lineTo(0, 3); g.fill(); } }),
  ring: canvasTex(256, (g, n) => { rad(g, n, [[0, '#ffffff00'], [0.62, '#ffffff00'], [0.8, '#ffffffff'], [0.88, '#ffffff88'], [1, '#ffffff00']]); }),
  runor: canvasTex(512, (g, n) => { g.translate(n / 2, n / 2); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff';
    for (const [r, w] of [[0.47, 6], [0.4, 3], [0.25, 4], [0.19, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, n * r, 0, 7); g.stroke(); }
    g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * 2 / 6 + k / 6) * Math.PI * 2 * 0.5 * 2; const x = Math.sin(a * 1) * n * 0.4, y = -Math.cos(a) * n * 0.4; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.font = `bold ${n * 0.05}px serif`; g.textAlign = 'center'; const R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.fillText(R[i], 0, -n * 0.425); g.restore(); }
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6 + 0.2); g.fillText(R[(i * 5) % 24], 0, -n * 0.205); g.restore(); } }),
  spricka: canvasTex(512, (g, n) => { g.translate(n / 2, n / 2); rad(g, n, [[0, '#00000000']]); g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    const gren = (x, y, a, l, w) => { if (l < 8 || w < 0.6) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      gren(x2, y2, a + rr(-0.5, 0.5), l * rr(0.6, 0.85), w * 0.75); if (rnd() < 0.45) gren(x2, y2, a + rr(-1.2, 1.2), l * 0.5, w * 0.5); };
    for (let i = 0; i < 9; i++) gren(0, 0, i * 0.7 + rr(0, 0.4), rr(40, 70), 7); }),
  hex: canvasTex(256, (g, n) => { g.fillStyle = '#ffffff10'; g.fillRect(0, 0, n, n); g.strokeStyle = '#ffffffcc'; g.lineWidth = 2.5; const r = n / 8;
    for (let y = -1; y < 10; y++) for (let x = -1; x < 6; x++) { const cx = x * r * 3 + (y % 2) * r * 1.5, cy = y * r * 0.866; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); } }),
  pelare: canvasTex(128, (g, n) => { const l = g.createLinearGradient(0, 0, n, 0); l.addColorStop(0, '#ffffff00'); l.addColorStop(0.5, '#ffffffff'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(0, 0, n, n);
    const v = g.createLinearGradient(0, 0, 0, n); v.addColorStop(0, '#000000ff'); v.addColorStop(0.25, '#00000000'); v.addColorStop(1, '#00000000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, n, n); }),
  vindsnitt: canvasTex(256, (g, n) => { g.translate(n / 2, n / 2); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${0.9 - i * 0.25})`; g.lineWidth = 10 - i * 3; g.beginPath(); g.arc(0, 0, n * (0.42 - i * 0.06), -2.4, -0.4); g.stroke(); } }),
  kryss: canvasTex(256, (g, n) => { g.translate(n / 2, n / 2); g.lineCap = 'round'; for (const a of [0.78, -0.78]) { g.save(); g.rotate(a); const l = g.createLinearGradient(-n / 2, 0, n / 2, 0); l.addColorStop(0, '#ffffff00'); l.addColorStop(0.5, '#ffffff'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.beginPath(); g.ellipse(0, 0, n * 0.48, n * 0.035, 0, 0, 7); g.fill(); g.restore(); } }),
};

// ---------- partiklar (två system: ljus som adderas, rök som täcker)
class Partiklar {
  constructor(scene, N, additiv) {
    this.N = N; this.n = 0; this.p = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N); this.cel = new Float32Array(N); this.rot = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('farg', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('storlek', new THREE.BufferAttribute(this.siz, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('cell', new THREE.BufferAttribute(this.cel, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('vrid', new THREE.BufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage));
    this.u = { karta: { value: ATLAS }, skala: { value: 600 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 farg; attribute float storlek, cell, vrid; varying vec4 vF; varying float vC, vR; uniform float skala;
        void main(){ vF=farg; vC=cell; vR=vrid; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=storlek*skala/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D karta; varying vec4 vF; varying float vC, vR;
        void main(){ vec2 p=gl_PointCoord-0.5; float c=cos(vR), s=sin(vR); p=vec2(c*p.x-s*p.y, s*p.x+c*p.y)+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0) discard;
          vec2 uv=(vec2(mod(vC,4.0), floor(vC/4.0))+vec2(p.x,1.0-p.y))*vec2(0.25,0.5); uv.y=1.0-uv.y; vec4 t=texture2D(karta,uv); gl_FragColor=vec4(vF.rgb*t.rgb, vF.a*t.a); if(gl_FragColor.a<0.004) discard; }` });
    this.obj = new THREE.Points(g, m); this.obj.frustumCulled = false; this.obj.renderOrder = additiv ? 5 : 4; scene.add(this.obj); this.g = g;
  }
  add(o) { if (this.p.length >= this.N) this.p.shift(); this.p.push(o); }
  update(dt) {
    const P = this.p; let j = 0;
    for (let i = 0; i < P.length; i++) { const q = P[i]; q.t += dt; if (q.t >= q.liv) continue;
      q.v.y -= (q.grav || 0) * dt; if (q.drag) q.v.multiplyScalar(Math.exp(-q.drag * dt)); if (q.dra) { const d = q.dra.clone().sub(q.x); q.v.addScaledVector(d, q.draK * dt); }
      q.x.addScaledVector(q.v, dt); if (q.golv && q.x.y < 0.02) { q.x.y = 0.02; q.v.y *= -0.3; q.v.x *= 0.6; q.v.z *= 0.6; }
      q.r += (q.vr || 0) * dt; P[j++] = q; }
    P.length = j;
    const n = Math.min(P.length, this.N);
    for (let i = 0; i < n; i++) { const q = P[i], u = q.t / q.liv;
      this.pos[i * 3] = q.x.x; this.pos[i * 3 + 1] = q.x.y; this.pos[i * 3 + 2] = q.x.z;
      const c = q.c1 ? q.c0.clone().lerp(q.c1, u) : q.c0; const a = (q.a ?? 1) * (u < (q.in ?? 0.08) ? u / (q.in ?? 0.08) : 1 - Math.pow(Math.max(0, (u - (q.ut ?? 0.4)) / (1 - (q.ut ?? 0.4))), 1.5));
      this.col[i * 4] = c.r; this.col[i * 4 + 1] = c.g; this.col[i * 4 + 2] = c.b; this.col[i * 4 + 3] = Math.max(a, 0);
      this.siz[i] = q.s0 + (q.s1 - q.s0) * u; this.cel[i] = q.cel; this.rot[i] = q.r; }
    this.g.setDrawRange(0, n);
    for (const k of ['position', 'farg', 'storlek', 'cell', 'vrid']) this.g.attributes[k].needsUpdate = true;
  }
}

// ---------- motorn
export class FX {
  constructor(scene, cam, ren) {
    this.scene = scene; this.cam = cam; this.ren = ren; this.lista = []; this.tid = 0;
    this.ljus = new Partiklar(scene, 5000, true); this.rok = new Partiklar(scene, 1500, false);
    this.lampor = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#fff', 0, 6, 1.6); l.userData.t = 9; scene.add(l); this.lampor.push(l); }
    this.skak = 0; this.blixt = { farg: '#fff', a: 0 }; this.hitstop = 0; this.slowmo = 0; this.slowF = 1;
  }
  resize(h) { const s = h * 0.5 / Math.tan(THREE.MathUtils.degToRad(this.cam.fov) / 2); this.ljus.u.skala.value = s; this.rok.u.skala.value = s; }
  p(o) { o.t = 0; o.r = o.r ?? rnd() * 6.28; o.c0 = col(o.c0 || '#fff'); if (o.c1) o.c1 = col(o.c1); (o.rok ? this.rok : this.ljus).add(o); }
  add(e) { this.lista.push(e); return e; }
  update(dt) {
    this.tid += dt;
    // effekter som skapas under uppdateringen (en projektil som träffar) hamnar i den nya listan och tappas inte bort
    const cur = this.lista; this.lista = [];
    const kvar = cur.filter((e) => { e.t = (e.t || 0) + dt; let ok = false; try { ok = e.update(dt, e.t); } catch (err) { console.error(err); } if (!ok) e.dispose?.(); return ok; });
    this.lista = kvar.concat(this.lista);
    this.ljus.update(dt); this.rok.update(dt);
    for (const l of this.lampor) { l.userData.t += dt; const u = l.userData.t / l.userData.liv; l.intensity = u < 1 ? l.userData.i * (1 - u) * (1 - u) : 0; }
    this.skak *= Math.exp(-dt * 7); this.blixt.a *= Math.exp(-dt * 9);
  }
  // ---- grundbitar
  lampa(pos, farg, i = 30, liv = 0.4, avst = 6) { const l = this.lampor.reduce((a, b) => (a.userData.t / (a.userData.liv || 1) > b.userData.t / (b.userData.liv || 1) ? a : b));
    l.position.copy(pos); l.color.set(farg); l.distance = avst; Object.assign(l.userData, { t: 0, liv, i }); }
  skaka(k) { this.skak = Math.max(this.skak, k); }
  ljusblixt(farg = '#fff', a = 0.7) { a = Math.min(a * 0.6, 0.4); this.blixt = { farg, a: Math.max(a, this.blixt.a) }; }
  stopp(s = 0.07) { this.hitstop = Math.max(this.hitstop, s); }
  slow(s = 0.6, f = 0.3) { this.slowmo = Math.max(this.slowmo, s); this.slowF = f; }

  sprite(pos, { farg = '#fff', tex = T.stjarna, s0 = 0.3, s1 = 2, liv = 0.3, a = 1, folj = null, rot = 0, vr = 0 } = {}) {
    const m = new THREE.SpriteMaterial({ map: tex, color: col(farg), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, rotation: rot });
    const s = new THREE.Sprite(m); s.position.copy(pos); s.renderOrder = 6; this.scene.add(s);
    return this.add({ update: (dt, t) => { const u = t / liv; if (folj) s.position.copy(folj()); s.scale.setScalar(s0 + (s1 - s0) * ease(Math.min(u * 1.6, 1))); m.opacity = a * (1 - u) ** 1.4; m.rotation += vr * dt; return u < 1; },
      dispose: () => { this.scene.remove(s); m.dispose(); } });
  }
  // platt ring på marken eller vänd mot kameran
  ring(pos, { farg = '#fff', r0 = 0.2, r1 = 2.5, liv = 0.45, a = 1, mark = true, tex = T.ring, tjock = 1, normal = null } = {}) {
    const m = new THREE.MeshBasicMaterial({ map: tex, color: col(farg), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.position.copy(pos); me.renderOrder = 5; if (mark) { me.rotation.x = -Math.PI / 2; me.position.y = Math.max(pos.y, 0.03); }
    if (normal) me.lookAt(pos.clone().add(normal)); this.scene.add(me);
    return this.add({ update: (dt, t) => { const u = t / liv; const r = r0 + (r1 - r0) * (1 - (1 - Math.min(u, 1)) ** 2.4); me.scale.set(r, r, tjock); if (!mark && !normal) me.quaternion.copy(this.cam.quaternion); m.opacity = a * (1 - u) ** 1.2; return u < 1; },
      dispose: () => { this.scene.remove(me); me.geometry.dispose(); m.dispose(); } });
  }
  dekal(pos, { tex = T.spricka, farg = '#fff', r = 1.5, liv = 2, a = 1, vr = 0, upp = 0.1, normal = false, s0 = null } = {}) {
    const m = new THREE.MeshBasicMaterial({ map: tex, color: col(farg), blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.rotation.x = -Math.PI / 2; me.position.set(pos.x, 0.025 + rnd() * 0.004, pos.z); me.renderOrder = 3; this.scene.add(me);
    const o = this.add({ r, update: (dt, t) => { const u = t / liv; me.rotation.z += vr * dt; const rs = o.r * (s0 != null ? s0 + (1 - s0) * ease(t / upp) : (t < upp ? ease(t / upp) : 1)); me.scale.set(rs, rs, 1); m.opacity = a * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1); return u < 1; },
      dispose: () => { this.scene.remove(me); me.geometry.dispose(); m.dispose(); } });
    o.me = me; o.m = m; return o;
  }
  pelare(pos, { farg = '#ffe08a', r = 0.5, h = 6, liv = 1, a = 0.6, inre = '#ffffff', upp = 0.12 } = {}) { r = Math.min(r, 0.8);
    const g = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true); g.translate(0, 0.5, 0);
    const mk = (c, al) => new THREE.MeshBasicMaterial({ map: T.pelare, color: col(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, opacity: al });
    const m1 = mk(farg, a), m2 = mk(inre, a), y1 = new THREE.Mesh(g, m1), y2 = new THREE.Mesh(g, m2); y1.position.copy(pos); y2.position.copy(pos); y1.renderOrder = y2.renderOrder = 5; this.scene.add(y1, y2);
    return this.add({ update: (dt, t) => { const u = t / liv, w = t < upp ? ease(t / upp) : 1 - ease((u - 0.6) / 0.4) * 0.8; y1.scale.set(r * w, h, r * w); y2.scale.set(r * 0.4 * w, h, r * 0.4 * w); m1.map.offset.y = -t;
      m1.opacity = a * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1); m2.opacity = m1.opacity * 0.55; return u < 1; }, dispose: () => { this.scene.remove(y1, y2); g.dispose(); m1.dispose(); m2.dispose(); } });
  }
  kupol(folj, { farg = '#ffd870', r = 1.1, liv = 2, a = 0.8, hex = true } = {}) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { f: { value: col(farg) }, a: { value: 0 }, t: { value: 0 }, hx: { value: T.hex }, h: { value: hex ? 1 : 0 } },
      vertexShader: 'varying vec3 vN, vV; varying vec2 vU; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 f; uniform float a,t,h; uniform sampler2D hx; varying vec3 vN, vV; varying vec2 vU; void main(){ float fr=pow(1.0-abs(dot(vN,vV)),2.2); float hh=texture2D(hx, vU*vec2(6.0,3.0)+vec2(0.0,t*0.1)).r*h; float sw=smoothstep(0.03,0.0,abs(fract(vU.y*1.0-t*0.6)-0.5)-0.45); gl_FragColor=vec4(f*(0.25+fr*1.6+hh*0.5+sw*0.6), a*(0.12+fr*0.9+hh*0.35)); }' });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), m); s.renderOrder = 6; this.scene.add(s);
    return this.add({ update: (dt, t) => { const u = t / liv; s.position.copy(folj()); const k = t < 0.18 ? 1.15 * ease(t / 0.18) : 1 + Math.sin(t * 9) * 0.01; s.scale.setScalar(r * k); m.uniforms.t.value = t; m.uniforms.a.value = a * (u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1); return u < 1; },
      dispose: () => { this.scene.remove(s); s.geometry.dispose(); m.dispose(); } });
  }
  // ljusspår mellan två punkter som rör sig (svärd, fot, lans)
  spar(punkter, { c0 = '#ffffff', c1 = '#5ac8ff', liv = 0.6, n = 18, bredd = 1, alfa = 0.85 } = {}) {
    const N = n, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), cl = new Float32Array(N * 2 * 4); const idx = [];
    for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 4)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 7; this.scene.add(me);
    const hist = [], A = col(c0), B = col(c1);
    return this.add({ update: (dt, t) => { const [a, b] = punkter(); const bb = bredd !== 1 ? a.clone().lerp(b, bredd) : b; if (t < liv) hist.unshift([a.clone(), bb.clone()]); else hist.unshift(hist[0] || [a, bb]); if (hist.length > N) hist.length = N;
      const f0 = t < liv ? 1 : Math.max(0, 1 - (t - liv) / 0.18);
      for (let i = 0; i < N; i++) { const h = hist[Math.min(i, hist.length - 1)]; pos.set([h[0].x, h[0].y, h[0].z], i * 6); pos.set([h[1].x, h[1].y, h[1].z], i * 6 + 3); const al = (1 - i / (N - 1)) ** 1.3 * alfa * f0;
        cl.set([B.r, B.g, B.b, al * 0.25], i * 8); cl.set([A.r * 1.4, A.g * 1.4, A.b * 1.4, al], i * 8 + 4); }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; return t < liv + 0.2; }, dispose: () => { this.scene.remove(me); g.dispose(); m.dispose(); } });
  }
  // blixt: hackig linje som byts ut några gånger i sekunden
  blixtstrale(fran, till, { farg = '#9ad8ff', liv = 0.5, bredd = 0.05, grenar = 3, hack = 0.35, byt = 0.05 } = {}) {
    const grp = new THREE.Group(); grp.renderOrder = 7; this.scene.add(grp);
    const mk = (c, w, al) => new THREE.MeshBasicMaterial({ color: col(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: al, side: THREE.DoubleSide });
    const mGlod = mk(farg, bredd * 5, 0.5), mKarna = mk('#ffffff', bredd, 1);
    let nasta = 0;
    const bygg = () => { grp.children.forEach((c) => c.geometry.dispose()); grp.clear(); const A = typeof fran === 'function' ? fran() : fran, B = typeof till === 'function' ? till() : till;
      const linje = (a, b, hk, n) => { const pts = [a.clone()]; const d = b.clone().sub(a), L = d.length(); for (let i = 1; i < n; i++) { const p = a.clone().addScaledVector(d, i / n); p.add(V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(L * hk / n * 1.6)); pts.push(p); } pts.push(b.clone()); return pts; };
      const rita = (pts, w, m) => { const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0); const tg = new THREE.TubeGeometry(cv, pts.length * 3, w, 4, false); grp.add(new THREE.Mesh(tg, m)); };
      const hv = linje(A, B, hack, 12); rita(hv, bredd * 3.5, mGlod); rita(hv, bredd, mKarna);
      for (let i = 0; i < grenar; i++) { const s = hv[2 + Math.floor(rnd() * (hv.length - 4))]; const e = s.clone().add(V(rr(-1, 1), rr(-0.6, 0.4), rr(-1, 1)).multiplyScalar(A.distanceTo(B) * 0.25)); const g2 = linje(s, e, 0.4, 5); rita(g2, bredd * 2, mGlod); rita(g2, bredd * 0.5, mKarna); } };
    return this.add({ update: (dt, t) => { if (t >= nasta) { bygg(); nasta = t + byt; } const u = t / liv; mGlod.opacity = 0.5 * (1 - u); mKarna.opacity = (rnd() < 0.15 ? 0.3 : 1) * (1 - u * 0.6); return u < 1; },
      dispose: () => { grp.children.forEach((c) => c.geometry.dispose()); this.scene.remove(grp); mGlod.dispose(); mKarna.dispose(); } });
  }
  // utsläpp som följer en punkt
  stralar(folj, { liv = 1, takt = 60, ...o } = {}) { let acc = 0; const e = this.add({ slut: false, update: (dt, t) => { if (e.slut) return false; acc += dt * takt; while (acc >= 1) { acc--; const p = folj(t); if (p) this.partikel(p, o, t); } return t < liv; } }); e.stopp = () => { e.slut = true; }; return e; }
  partikel(p, { typ = 'gnista', farg = '#fff', farg2 = null, s = [0.08, 0.02], fart = 1, spr = 1, upp = 0, grav = 0, livP = 0.6, drag = 0, rok = false, cel = null, dra = null, draK = 0, golv = false, a = 1, radie = 0 } = {}, t = 0) {
    const cells = { mjuk: 0, gnista: 1, laga: 2, rok: 3, stjarna: 4, lov: 5, ring: 6, strimma: 7 };
    const dir = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
    const x = p.clone(); if (radie) x.add(V(rr(-1, 1), 0, rr(-1, 1)).normalize().multiplyScalar(radie * Math.sqrt(rnd())));
    this.p({ x, v: dir.multiplyScalar(fart * spr * rr(0.4, 1)).add(V(0, upp, 0)), grav, liv: livP * rr(0.7, 1.2), drag, rok: rok || typ === 'rok', cel: cel ?? cells[typ], c0: farg, c1: farg2,
      s0: s[0] * rr(0.7, 1.3), s1: s[1] * rr(0.7, 1.3), a, dra, draK, golv, vr: rr(-3, 3), in: typ === 'rok' ? 0.15 : 0.05, ut: typ === 'rok' ? 0.3 : 0.45 });
  }
  burst(p, n, o) { for (let i = 0; i < n; i++) this.partikel(p, o); }
  // ---- sammansatta effekter
  traff(p, { farg = '#ffd060', farg2 = '#ff7a30', k: kk = 1 } = {}) {
    const k = Math.min(kk, 1.5); // större slag ger mer gnistor och skak, men ljusklotet växer inte förbi 1.5 (annars blir bilden vit)
    this.sprite(p, { farg: '#fff', s0: 0.2 * k, s1: 1.7 * k, liv: 0.2, a: 0.8 });
    this.sprite(p, { farg, s0: 0.4 * k, s1: 1.2 * k, liv: 0.32, tex: T.glod, a: 0.7 });
    this.ring(p, { farg, r0: 0.15 * k, r1: 1.3 * k, liv: 0.32, mark: false });
    this.burst(p, Math.round(26 * k), { typ: 'gnista', farg: '#fff', farg2: farg2, s: [0.12 * k, 0.02], fart: 5 * k, grav: 6, livP: 0.5, drag: 2 });
    this.burst(p, Math.round(10 * k), { typ: 'mjuk', farg, farg2, s: [0.3 * k, 0.05], fart: 2.5, livP: 0.35, drag: 3 });
    this.lampa(p, farg, 25 * k, 0.3); this.skaka(0.05 * k); this.stopp(0.05 + 0.03 * k);
  }
  explosion(p, { farg = '#ff9a30', farg2 = '#a02010', k = 1, rok = true } = {}) {
    this.sprite(p, { farg: '#fff6d0', s0: 0.5 * k, s1: 3 * Math.min(k, 1.3), liv: 0.3, a: 0.8 });
    this.sprite(p, { farg, s0: 1 * k, s1: 2.6 * Math.min(k, 1.3), liv: 0.6, tex: T.glod, a: 0.6 });
    this.ring(p, { farg, r0: 0.3, r1: 3.2 * k, liv: 0.5 });
    this.burst(p, Math.round(45 * k), { typ: 'laga', farg: '#fff0a0', farg2: farg2, s: [0.5 * Math.min(k, 1.3), 0.12], fart: 4 * k, upp: 1.5, livP: 0.7, drag: 2.5, a: 0.65 });
    this.burst(p, Math.round(40 * k), { typ: 'gnista', farg: '#ffe080', farg2: farg, s: [0.1, 0.02], fart: 8 * k, grav: 7, livP: 0.9, drag: 1.2, golv: true });
    if (rok) this.burst(p.clone().add(V(0, 0.2, 0)), Math.round(18 * k), { typ: 'rok', farg: '#5a4a48', farg2: '#2a2228', s: [0.7 * k, 1.8 * k], fart: 1.5, upp: 0.9, livP: 1.8, drag: 1.5, a: 0.7 });
    this.dekal(p, { tex: T.spricka, farg: '#ff9040', r: 1.6 * k, liv: 2.5, a: 0.9 }); this.dekal(p, { tex: T.glod, farg: '#000000', r: 1.4 * k, liv: 3, a: 0.5, normal: true });
    this.lampa(p.clone().add(V(0, 0.5, 0)), farg, 60 * k, 0.6, 8); this.skaka(0.14 * k); this.ljusblixt(farg, 0.35 * k); this.stopp(0.09);
  }
  chock(p, { farg = '#ffffff', k = 1 } = {}) { this.ring(p, { farg, r0: 0.3, r1: 4 * k, liv: 0.55, a: 0.9 }); this.ring(p, { farg, r0: 0.2, r1: 2.6 * k, liv: 0.4, a: 1, tex: ATLASRING });
    this.burst(p.clone().setY(0.1), Math.round(30 * k), { typ: 'rok', farg: '#c8b898', farg2: '#8a7a68', s: [0.4, 1.0], fart: 3.5 * k, upp: 0.3, livP: 0.9, drag: 3, a: 0.55 }); }
  stenar(p, { n = 14, k = 1 } = {}) { const geo = new THREE.IcosahedronGeometry(0.06, 0), m = new THREE.MeshStandardMaterial({ color: '#8a7a68', flatShading: true, roughness: 1 });
    const st = []; for (let i = 0; i < n; i++) { const me = new THREE.Mesh(geo, m); me.position.copy(p).setY(0.05); me.scale.setScalar(rr(0.6, 1.8) * k); me.castShadow = true; this.scene.add(me);
      st.push({ me, v: V(rr(-1, 1), 0, rr(-1, 1)).normalize().multiplyScalar(rr(1, 3.5) * k).setY(rr(3, 6) * k), w: V(rr(-9, 9), rr(-9, 9), rr(-9, 9)) }); }
    return this.add({ update: (dt, t) => { for (const s of st) { s.v.y -= 12 * dt; s.me.position.addScaledVector(s.v, dt); if (s.me.position.y < 0.04) { s.me.position.y = 0.04; s.v.y *= -0.35; s.v.x *= 0.6; s.v.z *= 0.6; }
      s.me.rotation.x += s.w.x * dt; s.me.rotation.y += s.w.y * dt; if (t > 1.6) s.me.scale.multiplyScalar(0.9); } return t < 2.2; }, dispose: () => { st.forEach((s) => this.scene.remove(s.me)); geo.dispose(); m.dispose(); } });
  }
  // projektil från a till b; huvudet är en glödboll eller en modell (pil, kniv, spjut)
  projektil(fran, till, { tid = 0.4, bage = 0.3, farg = '#ff9a30', farg2 = '#a02010', storlek = 0.5, svans = 'laga', modell = null, vid = null, rotera = false, takt = 120 } = {}) {
    const A = fran.clone(), B = typeof till === 'function' ? till() : till.clone(); const huvud = new THREE.Group(); this.scene.add(huvud);
    const glod = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glod, color: col(farg), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glod.scale.setScalar(storlek * 2); huvud.add(glod);
    const karna = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glod, color: col('#ffffff'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); karna.scale.setScalar(storlek * 0.8); huvud.add(karna);
    if (modell) huvud.add(modell);
    const pos = (u) => A.clone().lerp(B, u).add(V(0, Math.sin(u * Math.PI) * bage, 0)); let acc = 0, klar = false, prev = A.clone();
    return this.add({ update: (dt, t) => { const u = Math.min(t / tid, 1); const p = pos(u); huvud.position.copy(p);
      if (modell) { const d = p.clone().sub(prev); if (d.lengthSq() > 1e-8) modell.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); if (rotera) modell.rotateZ(t * 30); }
      prev.copy(p); acc += dt * takt; while (acc >= 1 && u < 1) { acc--; if (svans === 'laga') { this.partikel(p, { typ: 'laga', farg: '#fff0b0', farg2: farg2, s: [storlek * 0.9, storlek * 0.2], fart: 0.4, livP: 0.35, upp: 0.3 }); if (rnd() < 0.3) this.partikel(p, { typ: 'rok', farg: '#5a4848', farg2: '#2a2228', s: [storlek * 0.6, storlek * 1.4], fart: 0.2, upp: 0.4, livP: 0.9, a: 0.5 }); }
        else if (svans === 'gnista') this.partikel(p, { typ: 'gnista', farg: '#fff', farg2: farg, s: [storlek * 0.35, 0.01], fart: 0.4, livP: 0.35 });
        else if (svans === 'strimma') this.partikel(p, { typ: 'mjuk', farg, s: [storlek * 0.5, 0.01], fart: 0.05, livP: 0.25 }); }
      if (u >= 1 && !klar) { klar = true; vid?.(p); } return !klar; },
      dispose: () => { this.scene.remove(huvud); glod.material.dispose(); karna.material.dispose(); } });
  }
  // aura runt en figur medan den laddar
  aura(folj, { farg = '#5ac8ff', farg2 = '#ffffff', niva = () => 1, liv = 99 } = {}) {
    const disk = this.dekal(folj(0).clone(), { tex: T.runor, farg, r: 1.2, liv, a: 0.9, vr: 0.8, upp: 0.25 });
    const glod = this.dekal(folj(0).clone(), { tex: T.glod, farg, r: 1.5, liv, a: 0.6, upp: 0.2 });
    let acc = 0, slut = false; const o = this.add({ update: (dt, t) => { const n = niva(); const p = folj(t); disk.me.position.x = glod.me.position.x = p.x; disk.me.position.z = glod.me.position.z = p.z;
      disk.r = 1.0 + n * 0.35; glod.r = 1.3 + n * 0.4; disk.m.color.set(n >= 3 ? '#fff4c0' : farg); disk.m.opacity = 0.5 + n * 0.15;
      acc += dt * (28 + n * 24); while (acc >= 1) { acc--; const q = p.clone().add(V(rr(-0.6, 0.6), rr(0, 0.2), rr(-0.6, 0.6)));
        this.partikel(q, { typ: rnd() < 0.5 ? 'laga' : 'mjuk', farg: n >= 3 ? '#fff6c8' : farg2, farg2: farg, s: [0.2 + n * 0.04, 0.04], fart: 0.3, upp: 1.6 + n * 0.5, livP: 0.8, drag: 0.5, a: 0.55 });
        if (rnd() < 0.3) { const r = 1.6; const s = p.clone().add(V(rr(-r, r), rr(0.3, 2), rr(-r, r))); this.partikel(s, { typ: 'gnista', farg: '#fff', farg2: farg, s: [0.07, 0.02], fart: 0, livP: 0.5, dra: p.clone().add(V(0, 1, 0)), draK: 12, drag: 3 }); } }
      if (n >= 2 && rnd() < dt * (n >= 3 ? 14 : 5)) { const c = p.clone().add(V(0, 1.0, 0)); this.blixtstrale(c.clone().add(V(rr(-0.4, 0.4), rr(-0.6, 0.8), rr(-0.4, 0.4))), c.clone().add(V(rr(-0.7, 0.7), rr(-0.8, 1), rr(-0.7, 0.7))), { farg, liv: 0.12, bredd: 0.012, grenar: 1, hack: 0.5 }); }
      if (slut) return false; return true; } });
    o.stopp = () => { slut = true; disk.t = liv; glod.t = liv; }; return o;
  }
  // rankor som växer upp ur marken
  rankor(p, { n = 7, farg = '#3a8a3a', h = 1.4, liv = 2.2 } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: col(farg), roughness: 0.8, emissive: col('#103010') }), mt = new THREE.MeshStandardMaterial({ color: col('#b0e060'), emissive: col('#304010') });
    const delar = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rr(-0.3, 0.3), r0 = rr(0.5, 0.9); const b = p.clone().add(V(Math.cos(a) * r0, 0, Math.sin(a) * r0));
      const pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8; const q = b.clone().lerp(p.clone().add(V(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15)), u * 0.9); q.y = u * h * rr(0.8, 1.2); q.add(V(Math.sin(u * 7 + i) * 0.08, 0, Math.cos(u * 6 + i) * 0.08)); pts.push(q); }
      const cv = new THREE.CatmullRomCurve3(pts); const g = new THREE.TubeGeometry(cv, 32, 0.035, 6, false);
      const me = new THREE.Mesh(g, m); me.castShadow = true; me.geometry.setDrawRange(0, 0); this.scene.add(me); delar.push({ me, cv, tor: [] });
      for (let k = 2; k < 8; k += 2) { const tc = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), mt); const q = cv.getPoint(k / 8); tc.position.copy(q); tc.lookAt(q.clone().add(V(rr(-1, 1), rr(0, 1), rr(-1, 1)))); tc.rotateX(Math.PI / 2); tc.visible = false; this.scene.add(tc); delar[delar.length - 1].tor.push([tc, k / 8]); } }
    this.burst(p.clone().setY(0.1), 30, { typ: 'lov', farg: '#9ad860', farg2: '#3a7a2a', s: [0.14, 0.1], fart: 3, upp: 2.5, grav: 4, livP: 1.4, drag: 1.5, golv: true });
    this.burst(p.clone().setY(0.05), 16, { typ: 'rok', farg: '#8a7050', farg2: '#5a4a38', s: [0.4, 0.9], fart: 2, upp: 0.4, livP: 0.9, drag: 3, a: 0.5 });
    return this.add({ update: (dt, t) => { const u = ease(Math.min(t / 0.35, 1)), fad = t > liv - 0.4 ? (liv - t) / 0.4 : 1;
      for (const d of delar) { const tot = d.me.geometry.index.count; d.me.geometry.setDrawRange(0, Math.floor(tot * u * Math.max(fad, 0)) - (Math.floor(tot * u * Math.max(fad, 0)) % 3)); d.tor.forEach(([tc, k]) => { tc.visible = u * fad > k; }); }
      return t < liv; }, dispose: () => { delar.forEach((d) => { this.scene.remove(d.me); d.me.geometry.dispose(); d.tor.forEach(([tc]) => { this.scene.remove(tc); tc.geometry.dispose(); }); }); m.dispose(); mt.dispose(); } });
  }
  // ekobilder: genomskinliga kopior av figuren i en viss pose
  eko(kopia, { farg = '#ff3a4a', liv = 0.35, a = 0.55 } = {}) {
    const mats = []; kopia.traverse((o) => { if (o.isMesh) { const m = new THREE.MeshBasicMaterial({ color: col(farg), transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false }); o.material = m; o.castShadow = false; mats.push(m); } });
    this.scene.add(kopia);
    return this.add({ update: (dt, t) => { const u = t / liv; mats.forEach((m) => { m.opacity = a * (1 - u); }); return u < 1; }, dispose: () => { this.scene.remove(kopia); mats.forEach((m) => m.dispose()); } });
  }
  snitt(p, { farg = '#ff3a4a', s = 1.6, rot = 0, liv = 0.3, tex = T.vindsnitt } = {}) { return this.sprite(p, { farg, tex, s0: s * 0.6, s1: s, liv, rot }); }
  kryss(p, { farg = '#ff3a4a', s = 2 } = {}) { this.sprite(p, { farg: '#fff', tex: T.kryss, s0: s * 0.3, s1: s, liv: 0.35 }); this.sprite(p, { farg, tex: T.kryss, s0: s * 0.5, s1: s * 1.3, liv: 0.5 }); }
  tex() { return T; }
}
const ATLASRING = T.ring;
export const TEX = T;
