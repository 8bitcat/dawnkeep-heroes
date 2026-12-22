// Porträtten i spelets rutor och tidslinje, tagna med spelets egen motor (samma ljus och linjer som i striden):
//   node tools/portratt.mjs [namn,namn] [port]   → tools/stilprov/spel/bilder/{p,pg,f}-<hjälte>.jpg, m-<monster>.jpg
// p = ansikte, pg = glad, f = helfigur (och -seger). Delas upp på flera körningar med olika portar för att gå fort.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './serve.mjs';
const [VAL = '', P = '8990'] = process.argv.slice(2), UT = path.resolve('tools/stilprov/spel/bilder'); fs.mkdirSync(UT, { recursive: true });
const HJ = { rowan: ['#ffb45a', '#d8442e'], mira: ['#fff0b4', '#e0a03a'], pell: ['#b0a0ff', '#4a3ab4'], kit: ['#ffa0b8', '#8a2c5c'], fenna: ['#d2f08a', '#3a8a4a'], bodo: ['#ffc88a', '#b4561e'], aurelia: ['#fff2a0', '#f0962a'], brann: ['#a8d8ff', '#35609c'] };
const MO = { glob: 'ang', tornling: 'ang', wolf: 'ang', boar: 'ang', mossglob: 'skog', shroom: 'skog', treant: 'skog', bat: 'krypta', skeleton: 'krypta', wraith: 'krypta', warden: 'krypta', imp: 'glod', salamander: 'glod', golem: 'glod', wyvern: 'glod', shade: 'skymning', gloomglob: 'skymning', gloomwolf: 'skymning', duskknight: 'skymning', dusking: 'skymning' };
const BG = { ang: ['#d8f09a', '#4a9a58'], skog: ['#c0e88a', '#2c7048'], krypta: ['#b8b4f4', '#4a4a94'], glod: ['#ffc070', '#a83c2c'], skymning: ['#f4b0d8', '#7a3c94'] };
const srv = await startServer(+P), br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 400, height: 460 }, deviceScaleFactor: 2 }), fel = [];
pg.on('pageerror', (e) => fel.push(e.message)); await pg.route('**/stats.8bitcat.io/**', (r) => r.abort()); await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.abort());
await pg.goto(`http://127.0.0.1:${P}/tools/stilprov/spel/index.html?test=1`); await pg.waitForFunction(() => window.klar, null, { timeout: 60000 }); await pg.evaluate(() => { window.requestAnimationFrame = () => 0; });
const ta = async (fil, n, o) => { const [w, h] = o.matt; const d = await pg.evaluate(async ([n, o]) => { const M = await import('/tools/stilprov/spel/motor.js'), D = await import('/tools/stilprov/arena/drag.js'), S = await import('/tools/stilprov/spel/stil.js'), T = M.THREE, [w, h] = o.matt;
    const W = window.__pw || (window.__pw = M.nyVarld({ skugga: 6, solPos: [-6, 9, 9] })); W.scene.fog = null; S.satStil(W.scene, W.sun, { skugga: '#8a84cc', ljus: '#fff2d6', rim: '#fff6e0' }); window.__pf?.ta_bort();
    // bakgrunden: klassens färg med målade solstrålar
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), cx = w * 0.42, cy = h * 0.36, gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.72); gr.addColorStop(0, o.bg[0]); gr.addColorStop(1, o.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = o.bg[0]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.12, b = i % 2 ? 0.07 : 0.12, R = w + h; g.globalAlpha = 0.20; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - b) * R, cy + Math.sin(a - b) * R); g.lineTo(cx + Math.cos(a + b) * R, cy + Math.sin(a + b) * R); g.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; W.scene.background = t;
    const H = D.HJALTAR[n], gl = await M.laddaModell('h_' + n), f = new M.Figur(W, gl, n, H || {}, H ? { h: 1.75 } : { monster: true, skala: 1.15 }); window.__pf = f; f.pos.set(0, 0, 0); f.rot = o.rot ?? 0.32; if (o.klipp) f.spela(o.klipp); f.update(o.t ?? 0.6); f.update(0);
    await new Promise((k) => setTimeout(k, 350)); f.visadU = ''; f.blink = 9; f.tillf = { u: o.u || 'neutral', t: 9 }; f.update(0); W.scene.updateMatrixWorld(true);
    let mal, hojd; if (H && o.hel) { mal = f.punkt('huvud'); mal.y -= 0.34; mal.x += (f.punkt('brost').x - mal.x) * 0.6; hojd = 1.42; } else if (H) { mal = f.punkt('huvud'); mal.y -= 0.035; hojd = 0.66; }
    else { const b = new T.Box3(); f.root.traverse((m) => { if (m.isMesh && m.material.name === 'ansikte' && !m.userData.kontur) b.union(new T.Box3().setFromObject(m, true)); }); const hel = new T.Box3().setFromObject(f.root); if (b.isEmpty()) b.copy(hel); mal = b.getCenter(M.V()); const s = b.getSize(M.V()); hojd = Math.min(Math.max(s.y, s.x * 0.9) * 1.75, (hel.max.y - hel.min.y) * 1.25); }
    M.ren.setPixelRatio(1); M.storlek(w, h); const fov = 20, d = hojd / 2 / Math.tan(fov * Math.PI / 360); M.cam.fov = fov; M.cam.position.set(mal.x + d * 0.03, mal.y + d * 0.05, mal.z + d); M.cam.lookAt(mal); M.cam.updateProjectionMatrix(); M.cam.updateMatrixWorld(); M.rendera(W.scene); M.rendera(W.scene);
    return M.ren.domElement.toDataURL('image/jpeg', 0.9); }, [n, o]); fs.writeFileSync(path.join(UT, fil + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log(fil); };
const vill = (n) => !VAL || VAL.split(',').includes(n);
for (const [n, bg] of Object.entries(HJ)) if (vill(n)) { await ta('p-' + n, n, { bg, matt: [360, 360] }); await ta('pg-' + n, n, { bg, matt: [360, 360], u: 'glad' }); await ta('f-' + n, n, { bg, matt: [720, 840], hel: 1 }); await ta(`f-${n}-seger`, n, { bg, matt: [720, 840], hel: 1, u: 'seger' }); }
for (const [n, o] of Object.entries(MO)) if (vill(n)) await ta('m-' + n, n, { bg: BG[o], matt: [240, 240], rot: n === 'tornling' ? -0.75 : undefined });
console.log(fel.length ? 'FEL ' + [...new Set(fel)].join('\n') : 'INGA FEL'); await br.close(); srv.close();
