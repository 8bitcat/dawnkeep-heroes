// Den målade animestilen (omritningen 22 dec 2026): all färg, allt ljus och all natur i 3D-spelet går genom den här modulen.
// Reglerna: varmt ljus uppifrån vänster, kalla skuggor med egen färg (aldrig svart), tre målade toner per yta med mättad
// kant mellan ljus och skugga, konturer i en mörkare ton av ytans egen färg, och marken syns i foten av allt som står på den.
import * as THREE from 'three';
const C = (c) => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let gs = 7; const r = () => ((gs = (gs * 16807) % 2147483647) / 2147483647); export const stilFro = (n) => { gs = n; };

// ---------- gemensamma uniformer: byts när en annan värld ritas (scene.userData.stil)
const DAG = { skugga: '#8088c8', ljus: '#fff2d6', rim: '#fff4dc', mark: '#5c9a3c', mark2: '#86bd4a', mark3: '#3f7c3a', styrka: 1 };
export const U = { uSkugga: { value: C(DAG.skugga) }, uLjus: { value: C(DAG.ljus) }, uRim: { value: C(DAG.rim) }, uM1: { value: C(DAG.mark) }, uM2: { value: C(DAG.mark2) }, uM3: { value: C(DAG.mark3) },
  uSol: { value: 1 }, uTid: { value: 0 }, uUpp: { value: V(-0.4, 0.8, 0.45) } };
export function satStil(scene, sun, s = {}) { scene.userData.stil = { ...DAG, ...s }; scene.userData.sun = sun; }
let nu = null;
export function anvandStil(scene, vy) { const s = scene.userData.stil || DAG, sun = scene.userData.sun;
  if (nu !== s) { nu = s; U.uSkugga.value.set(s.skugga); U.uLjus.value.set(s.ljus); U.uRim.value.set(s.rim); U.uM1.value.set(s.mark); U.uM2.value.set(s.mark2); U.uM3.value.set(s.mark3); }
  if (sun) { const c = sun.color, l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; U.uSol.value = Math.PI / Math.max(0.05, l * sun.intensity); }
  void vy; U.uTid.value = (performance.now() / 1000) % 1000; }

// ---------- brus och markfärg (samma funktion i marken och i gräset, så att stråna växer ur sin egen mark)
const BRUS = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vb(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p){ return vb(p) * 0.55 + vb(p * 2.1 + 7.3) * 0.3 + vb(p * 4.3 + 1.7) * 0.15; }
uniform vec3 uM1, uM2, uM3;
vec3 markFarg(vec2 p){ float a = fb(p * 0.34), b = fb(p * 0.9 + 31.0);
  vec3 c = mix(uM1, uM2, smoothstep(0.47, 0.56, a + (b - 0.5) * 0.35)); c = mix(c, uM3, smoothstep(0.56, 0.66, b + (0.5 - a) * 0.5) * 0.75); return c; }`;

// ---------- den målade ljussättningen. sort: 'sak' (miljö), 'figur', 'hud' (ansikte och hud), 'har', 'metall', 'lov', 'mark', 'gras'
const LJUS = (sort) => {
  const metall = sort === 'metall', hud = sort === 'hud', lov = sort === 'lov', mark = sort === 'mark' || sort === 'gras', har = sort === 'har';
  return `{
  vec3 bas = diffuseColor.rgb; float bl = max(dot(bas, vec3(0.2126, 0.7152, 0.0722)), 0.0008);
  vec3 dir = reflectedLight.directDiffuse * uSol; float lj = dot(dir, vec3(0.2126, 0.7152, 0.0722)) / bl;
  ${sort === 'sak' || lov ? `float pn = vb(vVarld.xz * 1.7 + vVarld.y * 1.3) * 0.6 + vb(vVarld.xy * 5.0 + vVarld.z * 3.1) * 0.4; bas *= 0.9 + 0.2 * pn; lj += (pn - 0.5) * ${lov ? '0.16' : '0.10'};` : ''}
  float s1 = smoothstep(${hud ? '0.16, 0.24' : har ? '0.24, 0.30' : lov ? '0.22, 0.36' : mark ? '0.25, 0.45' : '0.26, 0.33'}, lj), s2 = smoothstep(${har ? '0.70, 0.74' : lov ? '0.62, 0.80' : '0.66, 0.76'}, lj);
  float upp = inverseTransformDirection(normal, viewMatrix).y * 0.5 + 0.5;
  vec3 sk = bas * mix(uSkugga * ${hud ? '1.25 + 0.12' : '0.82'}, uSkugga * 1.18, upp);
  vec3 ml = bas * mix(vec3(1.0), uLjus, 0.45) * 0.95;
  vec3 lt = bas * uLjus * ${hud ? '1.06' : har ? '1.30' : mark ? '1.04' : '1.13'} + ${har ? 'bas * 0.10 + 0.012' : mark ? '0.0' : '0.012'};
  vec3 fa = mix(sk, ml, s1); fa = mix(fa, lt, s2);
  float gr = s1 * (1.0 - s1) * 4.0; fa = mix(fa, fa * fa / max(max(fa.r, max(fa.g, fa.b)), 0.02) * 1.05, gr * ${mark ? '0.15' : '0.45'});
  ${metall ? `float ny = normal.y + normal.x * -0.25; float h1 = smoothstep(0.30, 0.36, ny) * (1.0 - smoothstep(0.66, 0.72, ny)), h2 = smoothstep(-0.05, -0.10, ny) * (1.0 - smoothstep(-0.30, -0.42, ny));
  fa = mix(fa, fa * 0.62, h2 * 0.8); fa += (bas * 0.55 + 0.10) * h1 * (0.35 + 0.65 * s1);` : ''}
  ${sort === 'sak' ? 'float fot = 1.0 - smoothstep(0.0, 0.85, vVarld.y); fa = mix(fa, fa * 0.72 + markFarg(vVarld.xz) * uSkugga * 0.22, fot * 0.55);' : ''}
  ${mark ? '' : `vec3 vd = normalize(vViewPosition); float fr = 1.0 - clamp(dot(normal, vd), 0.0, 1.0); fa += uRim * (0.25 + bas) * smoothstep(${lov ? '0.90, 0.99' : '0.70, 0.80'}, fr) * smoothstep(0.0, 0.5, dot(normal, normalize(vec3(0.35, 0.8, -0.25)))) * ${metall ? '0.38' : hud ? '0.10' : lov ? '0.05' : sort === 'figur' ? '0.42' : '0.18'};`}
  fa += dir / max(lj, 0.02) * clamp(lj - 1.12, 0.0, 2.5) * 0.45;
  outgoingLight = fa + totalEmissiveRadiance; }
#include <opaque_fragment>`; };
const JAMN = new THREE.DataTexture(new Uint8Array(Array.from({ length: 64 }, (_, i) => { const v = Math.round(i / 63 * 255); return [v, v, v, 255]; }).flat()), 64, 1); JAMN.minFilter = JAMN.magFilter = THREE.LinearFilter; JAMN.needsUpdate = true;
export function malad(o, sort = 'sak', extra = null) {
  const m = new THREE.MeshToonMaterial({ gradientMap: JAMN, ...o }); m.userData.sort = sort;
  m.onBeforeCompile = (s) => { for (const k in U) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVarld; uniform float uTid;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 vw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        vw = instanceMatrix * vw;
      #endif
      vVarld = (modelMatrix * vw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vVarld; uniform vec3 uSkugga, uLjus, uRim; uniform float uSol, uTid;\n${BRUS}`).replace('#include <opaque_fragment>', LJUS(sort));
    extra?.(s); };
  m.customProgramCacheKey = () => 'malad-' + sort + (extra ? extra.nyckel || extra.toString().length : ''); return m; }

// konturen: ytans egen färg, mörkare och lite mot violett. Bredden följer avståndet, så att linjen är lika fin nära och långt bort.
export function konturFarg(c) { const f = c.clone(), h = {}; f.getHSL(h); f.setHSL(h.h, Math.min(1, h.s * 1.05), h.l * 0.30); return f.lerp(C('#2c1a3a'), 0.42); }
export function konturMat(w, farg) { const m = new THREE.MeshBasicMaterial({ color: konturFarg(farg), side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.uniforms.uBredd = { value: w }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBredd;').replace('#include <skinning_vertex>', `#include <skinning_vertex>
    { float av = distance(cameraPosition, (modelMatrix * vec4(transformed, 1.0)).xyz), wb = uBredd * clamp(av / 11.0, 0.42, 1.5);
    #ifdef USE_SKINNING
      transformed += normalize(objectNormal) * wb;
    #else
      transformed += normalize(normal) * wb;
    #endif
    }`); }; m.customProgramCacheKey = () => 'kontur'; return m; }

// ---------- himlen: ett målat panorama (moln, berg i lager, sol eller måne) på en stor kupol runt scenen
export function malaHimmel(W, { topp, mitt, botten, moln = null, molnSkugga = null, antal = 9, berg = [], sno = null, sol = null, mane = null, stjarnor = 0, strimmor = null }) {
  const B = 2048, H = 1024, c = document.createElement('canvas'); c.width = B; c.height = H; const g = c.getContext('2d'), horis = H * 0.80;
  const gr = g.createLinearGradient(0, 0, 0, horis); gr.addColorStop(0, topp); gr.addColorStop(0.55, mitt); gr.addColorStop(1, botten); g.fillStyle = gr; g.fillRect(0, 0, B, H);
  const varv = (fn) => { for (const dx of [-B, 0, B]) { g.save(); g.translate(dx, 0); fn(); g.restore(); } };
  for (let i = 0; i < stjarnor; i++) { const x = r() * B, y = r() * horis * 0.8, s = 0.6 + r() * 1.8; g.globalAlpha = 0.35 + r() * 0.65; g.fillStyle = '#fff8ec'; g.beginPath(); if (r() < 0.12) { const k = s * 3; g.moveTo(x, y - k); g.lineTo(x + s * 0.5, y - s * 0.5); g.lineTo(x + k, y); g.lineTo(x + s * 0.5, y + s * 0.5); g.lineTo(x, y + k); g.lineTo(x - s * 0.5, y + s * 0.5); g.lineTo(x - k, y); g.lineTo(x - s * 0.5, y - s * 0.5); } else g.arc(x, y, s, 0, 7); g.fill(); } g.globalAlpha = 1;
  // solen eller månen: [u, v, storlek, färg]
  for (const [L, ar] of [[sol, 0], [mane, 1]]) if (L) { const [u, v, rr, f] = L, x = u * B, y = v * horis; const gg = g.createRadialGradient(x, y, 0, x, y, rr * 7); gg.addColorStop(0, f + 'cc'); gg.addColorStop(0.25, f + '55'); gg.addColorStop(1, f + '00'); g.fillStyle = gg; g.fillRect(x - rr * 7, y - rr * 7, rr * 14, rr * 14);
    g.fillStyle = ar ? '#fff4e0' : '#fffbe8'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); if (ar) { g.fillStyle = f + '66'; for (const [a, b, q] of [[-0.3, -0.2, 0.24], [0.28, 0.2, 0.3], [0.1, -0.5, 0.14], [-0.35, 0.42, 0.16]]) { g.beginPath(); g.arc(x + a * rr, y + b * rr, q * rr, 0, 7); g.fill(); } } }
  if (strimmor) { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = r() * B, y = horis * (0.25 + r() * 0.6), l = 120 + r() * 420, w = 3 + r() * 12; varv(() => { g.globalAlpha = 0.18 + r() * 0.22; g.fillStyle = strimmor; g.beginPath(); g.ellipse(x, y, l, w, 0, 0, 7); g.fill(); }); } g.globalAlpha = 1; }
  // stackmoln: en skuggsida, en mellanton och en ljus topp, alla av samma bollar förskjutna mot ljuset uppe till vänster
  if (moln) for (let i = 0; i < antal; i++) { const cx = (i + r() * 0.8) / antal * B, by = horis * (0.40 + r() * 0.46), sk = 0.55 + r() * 0.9, n = 9 + (r() * 7 | 0), bb = [];
    for (let k = 0; k < n; k++) { const u = k / (n - 1) * 2 - 1, h = (1 - u * u); bb.push([u * 150 * sk + (r() - 0.5) * 24 * sk, -h * 62 * sk * (0.55 + r() * 0.7), (20 + h * 40 * (0.7 + r() * 0.6)) * sk]); }
    varv(() => { g.save(); g.beginPath(); g.rect(cx - 400, 0, 800, by + 6 * sk); g.clip();
      for (const [f, dx, dy, q] of [[molnSkugga, 0, 0, 1], [mix2(molnSkugga, moln, 0.55), -5, -8, 0.90], [moln, -10, -15, 0.74]]) { g.fillStyle = f; for (const [x, y, rr] of bb) { g.beginPath(); g.arc(cx + x + dx * sk, by + y + dy * sk, rr * q, 0, 7); g.fill(); } }
      g.restore(); const dm = g.createLinearGradient(0, by - 26 * sk, 0, by + 8 * sk); dm.addColorStop(0, botten + '00'); dm.addColorStop(1, botten + 'aa'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = dm; g.fillRect(cx - 190 * sk, by - 26 * sk, 380 * sk, 34 * sk); g.restore(); }); }
  // bergskedjor bakifrån och fram; varje lager är mörkare och mer mättat. [höjd, färg, taggighet]
  berg.forEach(([hojd, f, tagg = 1], li) => { const N = 128, p = []; const f1 = 2 + li, f2 = 5 + li * 2, a0 = r() * 6, a1 = r() * 6, a2 = r() * 6;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const j = i === N ? p[0][2] : r(); p.push([i / N * B, horis - H * hojd * (0.50 + 0.26 * Math.sin(a * f1 + a0) + 0.16 * Math.sin(a * f2 + a1) + 0.10 * Math.sin(a * 13 + a2) * tagg) - j * H * 0.022 * tagg, j]); }
    p[N][1] = p[0][1]; const gg = g.createLinearGradient(0, horis - H * hojd, 0, horis + 10); gg.addColorStop(0, f); gg.addColorStop(1, mix2(f, botten, 0.55)); g.fillStyle = gg; g.beginPath(); g.moveTo(0, H); for (const [x, y] of p) g.lineTo(x, y); g.lineTo(B, H); g.fill();
    // ljusa sidor mot vänster och snö på topparna, målade inom bergets form
    g.save(); g.beginPath(); g.moveTo(0, H); for (const [x, y] of p) g.lineTo(x, y); g.lineTo(B, H); g.clip(); let sist = -99;
    for (let i = 2; i < N - 1; i++) { const [x, y] = p[i]; if (!(y < p[i - 1][1] && y < p[i + 1][1]) || i - sist < 4) continue; sist = i; const d = horis - y, w = d * 0.62;
      g.fillStyle = mix2(f, '#fff0d8', 0.20); g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x - w, y + d); g.lineTo(x - w * 0.55, y + d); g.lineTo(x - w * 0.22, y + d * 0.52); g.lineTo(x - w * 0.26, y + d * 0.34); g.lineTo(x + w * 0.05, y + d * 0.16); g.fill(); g.globalAlpha = 1;
      if (sno && li === 0 && d > H * hojd * 0.6) { const k = d * 0.16, gs = g.createLinearGradient(0, y, 0, y + k * 1.5); gs.addColorStop(0, sno); gs.addColorStop(1, mix2(sno, f, 0.35)); g.globalAlpha = 0.85; g.fillStyle = gs; g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + k * 1.5, y + k * 0.75); g.lineTo(x + k * 0.8, y + k * 0.75); g.lineTo(x + k * 0.35, y + k * 1.35); g.lineTo(x - k * 0.2, y + k * 0.8); g.lineTo(x - k * 0.8, y + k * 1.45); g.lineTo(x - k * 1.5, y + k * 0.75); g.fill(); g.globalAlpha = 1; } }
    g.restore(); });
  const hz = g.createLinearGradient(0, horis - 60, 0, horis + 20); hz.addColorStop(0, botten + '00'); hz.addColorStop(1, botten); g.fillStyle = hz; g.fillRect(0, horis - 60, B, 80); g.fillStyle = botten; g.fillRect(0, horis + 19, B, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  // kupolen: v = 0,20 av bilden ligger vid horisonten, toppen 62 grader upp
  const geo = new THREE.SphereGeometry(150, 64, 32), ps = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < ps.count; i++) { const e = Math.asin(ps.getY(i) / 150) / (62 * Math.PI / 180); uv.setY(i, Math.max(0.001, Math.min(0.999, 0.2 + e * 0.8))); }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -20; m.frustumCulled = false; m.userData.ingenStil = true; m.onBeforeRender = (a, b, cam) => { m.position.x = cam.position.x; m.position.z = cam.position.z; m.updateMatrixWorld(); m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld); };
  W.scene.background = C(botten); W.scene.add(m); return m; }
function mix2(a, b, t) { return '#' + C(a).lerpColors(C(a), C(b), t).getHexString(); }
export { mix2 };

// ---------- marken: målade fläckar i tre toner, små tuvor och en stig ur en mask (canvas) med ojämn kant
export function malaMark(W, { stig = null, mask = null, rut = [-1, -1, 1, 1], glod = 0, storlek = 240 } = {}) {
  const extra = (s) => { s.uniforms.uMask = { value: mask }; s.uniforms.uRut = { value: new THREE.Vector4(...rut) }; s.uniforms.uStig = { value: C(stig || '#d8c08a') }; s.uniforms.uGlod = { value: glod };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uMask; uniform vec4 uRut; uniform vec3 uStig; uniform float uGlod;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vVarld.xz; vec3 mk = markFarg(p); float sm = vb(p * 9.0), st = vb(vec2(p.x * 26.0, p.y * 7.0)); mk *= 0.94 + 0.10 * step(0.62, sm) + 0.05 * step(0.7, st);
      ${mask ? `vec2 q = (p - uRut.xy) / (uRut.zw - uRut.xy); if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { float d = texture2D(uMask, vec2(q.x, 1.0 - q.y)).r + (fb(p * 3.4) - 0.5) * 0.36;
        vec3 sc = uStig * (0.90 + 0.18 * step(0.55, vb(p * 5.0)) - 0.12 * step(0.74, vb(p * 11.0 + 3.0))); mk = mix(mk, uStig * 0.62, smoothstep(0.40, 0.44, d)); mk = mix(mk, sc, smoothstep(0.50, 0.55, d)); }` : ''}
      diffuseColor.rgb = mk; }`);
    if (glod) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `{ vec2 p = vVarld.xz * 0.55; vec2 w = vec2(fb(p * 1.3), fb(p * 1.3 + 19.0)) * 1.1; vec2 g0 = floor(p + w), f0 = fract(p + w); float d1 = 9.0, d2 = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 c = o + vec2(h21(g0 + o), h21(g0 + o + 77.0)) - f0; float d = dot(c, c); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        float e = sqrt(d2) - sqrt(d1), var = smoothstep(0.46, 0.62, fb(vVarld.xz * 0.16 + 5.0)), pu = 0.8 + 0.2 * sin(uTid * 1.4 + vVarld.x); float w1 = 0.10 * var, k1 = 1.0 - smoothstep(w1 * 0.3, w1 + 0.001, e);
        totalEmissiveRadiance += (vec3(1.0, 0.20, 0.02) * k1 + vec3(1.2, 0.75, 0.15) * (1.0 - smoothstep(0.0, w1 * 0.35 + 0.001, e)) * step(0.05, var)) * uGlod * pu * step(0.02, w1); }`); };
  extra.nyckel = 'm' + (mask ? 1 : 0) + (glod ? 1 : 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(storlek, storlek), malad({ color: '#ffffff' }, 'mark', extra)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.ingenStil = true; W.scene.add(m); return m; }
// en mask för stigar: linjer (listor av [x, z]) och skivor [x, z, radie] i världsmått
export function stigMask(rut, linjer, bredd, skivor = []) { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  const [x0, z0, x1, z1] = rut, sx = N / (x1 - x0), sz = N / (z1 - z0), P = ([x, z]) => [(x - x0) * sx, (z - z0) * sz]; g.lineCap = g.lineJoin = 'round'; g.filter = `blur(${(0.09 * sx).toFixed(1)}px)`; g.strokeStyle = g.fillStyle = '#fff';
  for (const l of linjer) { g.lineWidth = bredd * sx; g.beginPath(); l.forEach((p, i) => { const [a, b] = P(p); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); } for (const [x, z, rr] of skivor) { const [a, b] = P([x, z]); g.beginPath(); g.ellipse(a, b, rr * sx, rr * sz, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }

// ---------- gräset: tuvor av böjda strån. Roten har markens färg och toppen är ljusare, så att gräset växer ihop med marken.
const TUVA = (() => { const pos = [], uv = [], n = 6; let q = 3; const rr = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr(), d = 0.02 + rr() * 0.10, lut = 0.10 + rr() * 0.26, h = 0.62 + rr() * 0.38, w = 0.020 + rr() * 0.014, dx = Math.cos(a), dz = Math.sin(a), bx = dx * d, bz = dz * d, tx = -dz * w, tz = dx * w;
    const P = (t, s) => [bx + dx * lut * t * t + tx * s * (1 - t * 0.65), h * t, bz + dz * lut * t * t + tz * s * (1 - t * 0.65)], A = P(0, -1), B = P(0, 1), Cc = P(0.55, -1), D = P(0.55, 1), E = P(1, 0);
    for (const [t3, u3] of [[[A, B, D], [0, 0, 0.55]], [[A, D, Cc], [0, 0.55, 0.55]], [[Cc, D, E], [0.55, 0.55, 1]]]) for (let k = 0; k < 3; k++) { pos.push(...t3[k]); uv.push(0, u3[k]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; })();
const grasExtra = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH; varying vec2 vRot;').replace('#include <begin_vertex>', `vec3 transformed = position; vH = uv.y;
    { vec4 rot = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vRot = rot.xz; float v = sin(uTid * 1.7 + rot.x * 0.7 + rot.z * 0.5) * 0.6 + sin(uTid * 3.1 + rot.x * 1.9) * 0.4; transformed.x += v * 0.09 * vH * vH; transformed.z += v * 0.04 * vH * vH; }`)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);');
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vH; varying vec2 vRot;\nvoid main() {').replace('#include <color_fragment>', `{ vec3 mk = markFarg(vRot); float q = h21(floor(vRot * 40.0)); diffuseColor.rgb = mix(mk * 0.80, mix(mk, uM2, 0.45) * (1.12 + q * 0.28), smoothstep(0.0, 0.95, vH)); }`)
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
grasExtra.nyckel = 'gras';
export function malaGras(W, n, [x0, x1, z0, z1], fri, hojd = 0.34) { const im = new THREE.InstancedMesh(TUVA, malad({ color: '#ffffff', side: THREE.DoubleSide }, 'gras', grasExtra), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(), P = V(); let i = 0;
  for (let f = 0; i < n && f < n * 8; f++) { let x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); const tat = Math.sin(x * 1.1 + Math.sin(z * 0.7) * 2) * Math.cos(z * 0.9 + x * 0.3); if (tat < -0.25 && r() < 0.75) continue; if (fri(x, z)) continue;
    E.set(0, r() * 6.28, 0); Q.setFromEuler(E); const s = (0.62 + r() * 0.6 + Math.max(0, tat) * 0.35) * hojd * 1.25; S.set(s * 1.2, s, s * 1.2); P.set(x, 0, z); M.compose(P, Q, S); im.setMatrixAt(i++, M); }
  im.count = i; im.receiveShadow = true; im.frustumCulled = false; im.userData.ingenStil = true; im.userData.delad = false; W.scene.add(im); return im; }

// ---------- vatten och lava: ett band längs en kurva med djup, skum vid kanten och rörliga ljusstråk
export function malaFlod(W, kurva, bredd, { farg = '#4aa0e0', ljus = '#c8f0ff', kant = '#c8b080', lava = false, y = 0.03 } = {}) { const N = 160, pos = [], uv = [], ix = [], L = kurva.getLength();
  const band = (b, yy) => { pos.length = uv.length = ix.length = 0; for (let i = 0; i <= N; i++) { const p = kurva.getPointAt(i / N), t = kurva.getTangentAt(i / N), l = Math.hypot(t.x, t.z) || 1, nx = -t.z / l, nz = t.x / l; for (const s of [-1, 1]) { pos.push(p.x + nx * s * b, yy, p.z + nz * s * b); uv.push(s, i / N * L); } if (i < N) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const mk = (geo, frag, un) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...un, uTid: U.uTid, uSkugga: U.uSkugga, uM1: U.uM1, uM2: U.uM2, uM3: U.uM3 },
    vertexShader: '#include <fog_pars_vertex>\nvarying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>\n }'.replace('; #include', ';\n#include'),
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nvarying vec2 vU; varying vec3 vP; uniform float uTid; uniform vec3 uSkugga, cA, cB, cK;\n${BRUS}\nvoid main(){ ${frag}\n#include <fog_fragment>\n }` })); m.userData.ingenStil = true; m.renderOrder = 1; W.scene.add(m); return m; };
  const un = { cA: { value: C(farg) }, cB: { value: C(ljus) }, cK: { value: C(kant) } };
  mk(band(bredd * 1.34, y - 0.012), 'float a = abs(vU.x) + (fb(vP.xz * 2.6) - 0.5) * 0.5; if (a > 0.92) discard; gl_FragColor = vec4(mix(cK, cK * 0.7, smoothstep(0.80, 0.86, a)), 1.0);', un).renderOrder = 0;
  mk(band(bredd, y), lava ? `float a = abs(vU.x) + (fb(vP.xz * 1.8) - 0.5) * 0.35; if (a > 0.98) discard; float f = fb(vec2(vU.x * 1.6, vU.y * 0.8 - uTid * 0.12)), g = fb(vec2(vU.x * 3.0 + 9.0, vU.y * 1.7 - uTid * 0.2)); vec3 c = mix(cA, cB, smoothstep(0.42, 0.62, f)); c = mix(c, vec3(1.6, 1.25, 0.6), smoothstep(0.60, 0.66, g)); c = mix(c, vec3(0.16, 0.05, 0.04), smoothstep(0.55, 0.60, fb(vec2(vU.x * 2.2 + 4.0, vU.y * 1.1 - uTid * 0.08))) * 0.85); c *= mix(1.7, 0.75, smoothstep(0.72, 0.95, a)); gl_FragColor = vec4(c, 1.0);`
    : `float a = abs(vU.x) + (fb(vP.xz * 2.2) - 0.5) * 0.30; if (a > 0.97) discard; vec3 c = mix(cA * 0.72, cA * 1.08, smoothstep(0.25, 0.75, a)); float w = vb(vec2(vU.x * 3.0 + sin(vU.y * 1.3) * 0.5, vU.y * 1.5 - uTid * 0.55)), w2 = vb(vec2(vU.x * 7.0, vU.y * 2.6 - uTid * 0.9)); c = mix(c, cB, smoothstep(0.70, 0.74, w) * 0.45); c = mix(c, vec3(1.0), smoothstep(0.86, 0.89, w2 * 0.6 + w * 0.45) * 0.8);
      float sk = a + sin(vU.y * 2.4 - uTid * 1.2) * 0.03; c = mix(c, cB * 1.05, smoothstep(0.80, 0.83, sk) * (1.0 - smoothstep(0.86, 0.88, sk)) * 0.8 + smoothstep(0.91, 0.93, sk)); gl_FragColor = vec4(c, 1.0);`, un);
}

// ---------- lövverket: kronornas klot blir en mörk kärna och får hundratals blad i tre toner. Körs en gång per modell när den laddas.
const LOVMAT = /^(lov|lov_ljus|lov_mork|barr|barr_ljus)$/;
export function vaxLov(g, namn) { const kallor = []; g.scene.traverse((o) => { if (o.isMesh && LOVMAT.test(o.material.name)) kallor.push(o); }); if (!kallor.length) return; stilFro(namn.length * 977 + namn.charCodeAt(namn.length - 1) * 31);
  g.scene.updateMatrixWorld(true); const barr = kallor.some((o) => /^barr/.test(o.material.name)), buske = /buske/.test(namn), MAT = {}; for (const o of kallor) MAT[o.material.name] = o.material;
  const mal = barr ? ['barr', 'barr', 'barr_ljus'] : ['lov_mork', 'lov', 'lov_ljus'], bas = kallor[0].material, mat = (n) => MAT[n] || (MAT[n] = Object.assign(bas.clone(), { name: n, color: C(n === 'lov_mork' ? '#1f5a2a' : n === 'lov' ? '#5da534' : n === 'lov_ljus' ? '#8fcc52' : n === 'barr' ? '#2c6038' : '#418a4a') }));
  const tri = [], A = V(), B = V(), Cc = V(), box = new THREE.Box3(); let tot = 0;
  for (const o of kallor) { const p = o.geometry.attributes.position, nn = o.geometry.attributes.normal, ix = o.geometry.index, n = ix ? ix.count : p.count, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i += 3) { const id = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)), v = id.map((k) => V().fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld)), no = id.map((k) => V().fromBufferAttribute(nn, k).applyMatrix3(nm).normalize()); A.subVectors(v[1], v[0]); B.subVectors(v[2], v[0]); const yta = Cc.crossVectors(A, B).length() / 2; if (yta < 1e-6) continue; tot += yta; tri.push({ v, no, t: tot }); v.forEach((q) => box.expandByPoint(q)); } }
  const stl = barr ? 0.34 : buske ? 0.17 : /jatte/.test(namn) ? 0.40 : 0.27, n = Math.min(barr ? 900 : /jatte/.test(namn) ? 3600 : 1700, Math.round(tot / (stl * stl) * (barr ? 1.0 : 1.55))), ut = [[], [], []], un = [[], [], []], h = Math.max(0.01, box.max.y - box.min.y);
  for (let i = 0; i < n; i++) { const m = r() * tot; let lo = 0, hi = tri.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (tri[k].t < m) lo = k + 1; else hi = k; } const T = tri[lo]; let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const p = T.v[0].clone().multiplyScalar(1 - a - b).addScaledVector(T.v[1], a).addScaledVector(T.v[2], b), N = T.no[0].clone().multiplyScalar(1 - a - b).addScaledVector(T.no[1], a).addScaledVector(T.no[2], b).normalize(); if (N.y < -0.55 && r() < 0.6) continue;
    const s = stl * (0.65 + r() * 0.7); p.addScaledVector(N, (r() - 0.2) * s * 0.55); let u, w;
    if (barr) { u = V(N.x, -0.55 - r() * 0.35, N.z).normalize(); w = V().crossVectors(u, N).normalize(); if (w.lengthSq() < 0.1) w.set(1, 0, 0); }
    else { u = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); w = V().crossVectors(N, u).normalize(); u.addScaledVector(N, (r() - 0.35) * 0.9).normalize(); w.addScaledVector(N, (r() - 0.5) * 0.7).normalize(); }
    const L = barr ? s * 1.15 : s * 0.62, Bb = barr ? s * 0.26 : s * 0.40, h1 = (p.y - box.min.y) / h, ton = 0.5 * (N.y * 0.5 + 0.5) + 0.32 * h1 - 0.10 * N.x + r() * 0.30, k = ton > 0.74 ? 2 : ton > 0.45 ? 1 : 0;
    const q = [p.clone().addScaledVector(u, -L * 0.8), p.clone().addScaledVector(w, Bb).addScaledVector(u, -L * 0.1), p.clone().addScaledVector(u, L), p.clone().addScaledVector(w, -Bb).addScaledVector(u, -L * 0.1)]; const vand = V().subVectors(q[1], q[0]).cross(V().subVectors(q[2], q[0])).dot(N) < 0;
    for (const j of vand ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { ut[k].push(q[j].x, q[j].y, q[j].z); un[k].push(N.x, N.y, N.z); } }
  for (const o of kallor) { o.material = mat(mal[0]); o.userData.lovkarna = true; }
  ut.forEach((p, k) => { if (!p.length) return; const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(un[k], 3)); const me = new THREE.Mesh(ge, mat(mal[k])); me.userData.delad = true; me.name = 'blad' + k; me.applyMatrix4(g.scene.matrixWorld.clone().invert()); g.scene.add(me); }); }
