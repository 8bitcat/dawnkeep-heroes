// Före- och efterbilder till omritningen: node tools/omritning.mjs <fore|efter> <del> [rot]
// del = varld | karta | strid | strid2 | hjaltar | monster | uiny | ui1 | ui2. rot = mappen spelet körs från (C:/tmp/dk6 för bygge 6).
// → tools/out/omritning/<scen>-<fore|efter>.png i 390×844 (2x). Delarna är oberoende och kan köras samtidigt.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [NAR = 'efter', DEL = 'varld', ROT = '.', FILTER = ''] = process.argv.slice(2), OUT = path.resolve('tools/out/omritning'); fs.mkdirSync(OUT, { recursive: true });
const DELAR = ['varld', 'karta', 'strid', 'strid2', 'hjaltar', 'monster', 'uiny', 'ui1', 'ui2'], PORT = 8900 + DELAR.indexOf(DEL) * 2 + (NAR === 'fore' ? 1 : 0);
const { startServer } = await import(pathToFileURL(path.resolve(ROT, 'tools/serve.mjs')).href), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'sv-SE' }), pg = await ctx.newPage();
await ctx.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' })); await ctx.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
const fel = []; pg.on('pageerror', (e) => fel.push('pageerror: ' + e.message)); pg.on('console', (c) => { if (c.type() === 'error' && !/Failed to load|503|net::/.test(c.text())) fel.push(c.text()); });
const HJ = [['knight', 'Rowan', 'sword', 'heavy'], ['cleric', 'Mira', 'mace', 'robe'], ['mage', 'Pell', 'staff', 'robe'], ['rogue', 'Kit', 'daggers', 'light'], ['ranger', 'Fenna', 'bow', 'light'], ['monk', 'Bodo', 'fists', 'light'], ['bastion', 'Brann', 'hammer', 'heavy']];
if (DEL !== 'uiny') await ctx.addInitScript((hj) => { if (localStorage.getItem('dawnkeep.save') || localStorage.getItem('dk3d.save')) return; const nu = Date.now(), t = [3, 3, 3, 3, 3, 3];
  const s = JSON.stringify({ v: 1, gold: 48000, feathers: 3, nextId: 9, party: [1, 2, 3], inv: ['sword4', 'staff4', 'ring3', 'heavy4'],
    heroes: hj.map(([cls, name, w, a], i) => ({ id: i + 1, cls, name, lvl: 24 + i, xp: 30, gear: { w: w === 'hammer' ? '' : w + '3', a: a + '3', c: i < 3 ? 'ring2' : '' }, skin: 0, hair: 1, seenLvl: 30, isNew: false })),
    prog: [t, t, t, t, [3, 2, 1, 0]], b: { treasury: 3, forge: 3, chapel: 2, yard: 2 }, treasuryT: nu - 5 * 3600e3, yardT: nu, firstWin: true, sessions: 6, lastSeen: nu - 3600e3, days: ['2026-12-17', '2026-12-18'], streak: { n: 2, last: '2026-12-18', best: 2 }, gift: { i: 2, last: '2026-12-18' }, mardSedd: [0, 1, 2, 3, 4], pratTryckt: 1,
    stats: { wins: 50, losses: 1, bursts: 3, kills: 40, bosses: 4, threeStar: 20, bounties: 0, today: { d: '', n: 0 } } });
  localStorage.setItem('dawnkeep.save', s); for (const k of ['dk3d.save', 'dk3d.dawnkeep.save']) localStorage.setItem(k, s);
  for (const p of ['', 'dk3d.']) { localStorage.setItem(p + 'dk3d.guide', 'klar'); localStorage.setItem(p + 'guide', 'klar'); localStorage.setItem(p + 'tips', JSON.stringify(['borgen', 'superslag', 'trana'])); } }, HJ);
const vanta = (ms) => pg.waitForTimeout(ms), lage = () => pg.evaluate(() => window.spel.lage()), js = (s) => pg.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, s);
const bild = async (n) => { await pg.screenshot({ path: path.join(OUT, `${n}-${NAR}.png`) }); console.log(n); };
const vill = (n) => !FILTER || FILTER.split(',').some((f) => n.includes(f));
const steg = async (n, fn) => { try { await fn(); } catch (e) { fel.push(`${n}: ${e.message.split('\n')[0]}`); } };
const stang = async () => { await js('#modal .stang'); await vanta(350); };
const tillSkarm = (s) => pg.waitForFunction((k) => window.spel.lage().skarm === k, s, { timeout: 60000 });
const tillVal = () => pg.waitForFunction(() => { const l = window.spel.lage(); return l.strid?.val || l.modal || l.strid?.over; }, null, { timeout: 40000 });
await pg.goto(`http://127.0.0.1:${PORT}/tools/stilprov/spel/index.html?test=1`); await pg.waitForFunction(() => window.klar, null, { timeout: 90000 });
const borg = async () => { await js('#bSpela'); await tillSkarm('borg'); await vanta(2600); await stang(); };
const OMR = ['ang', 'skog', 'krypta', 'glod', 'skymning'];
if (DEL === 'varld') { await vanta(1500); await bild('titel'); await borg(); await bild('borg');
  for (const [n, pos, mal, fov] of [['borg-port', [0, 4.2, 6], [0, 4.4, -8], 50], ['borg-skattkammaren', [-1.2, 3.6, 2.6], [-4.6, 1.7, -3.6], 46], ['borg-smedjan', [1.2, 3.4, 2.6], [4.6, 1.5, -3.6], 46], ['borg-kapellet', [-1.6, 3.2, 6.6], [-4.8, 2.0, 0.9], 46], ['borg-gard', [1.6, 3.2, 6.4], [4.6, 0.9, 1.1], 46], ['borg-hjaltar', [0.3, 2.1, 6.4], [0.1, 0.85, 0], 40]])
    if (vill(n)) { await pg.evaluate((k) => { window.borgKam = k; for (const e of document.querySelectorAll('.lager,#meny,#toast')) e.style.visibility = 'hidden'; }, { pos, mal, fov }); await vanta(500); await bild(n); }
} else if (DEL === 'karta') { await borg(); await js('#meny [data-s="karta"]'); await tillSkarm('karta'); await vanta(3200);
  for (let r = 0; r < 5; r++) if (vill(OMR[r])) await steg('karta', async () => { await js(`#omraden [data-r="${r}"]`); await vanta(4200); await bild('karta-' + OMR[r]); });
} else if (DEL === 'strid' || DEL === 'strid2') { await borg();
  for (const [r, i] of DEL === 'strid' ? [[0, 0], [1, 2], [2, 1]] : [[3, 1], [4, 2], [4, 5]]) { const n = 'strid-' + OMR[r] + (i === 5 ? '-boss' : ''); if (vill(n)) await steg(n, async () => {
    await pg.evaluate(([a, b]) => { window.spel.startaStrid(a, b); }, [r, i]); await tillSkarm('strid'); await tillVal(); await vanta(900); await bild(n);
    if (r === 0) { await js('#bForm'); await vanta(400); await bild('strid-formagor'); await js('#bForm'); await js('#bSlag'); await vanta(520); await bild('strid-slag'); await tillVal(); }
    await js('#bFly'); await vanta(300); await js('#bJa'); await vanta(1800); await stang(); }); }
} else if (DEL === 'hjaltar' || DEL === 'monster') { // figurerna i närbild, i samma ljus som slagfältet: spelets egen motor, men slingan stoppad
  const lista = DEL === 'hjaltar' ? ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann'] : ['tornling', 'glob', 'wolf', 'boar', 'mossglob', 'shroom', 'treant', 'bat', 'skeleton', 'wraith', 'warden', 'imp', 'salamander', 'golem', 'wyvern', 'shade', 'gloomglob', 'gloomwolf', 'duskknight', 'dusking'];
  await pg.evaluate(() => { window.requestAnimationFrame = () => 0; for (const e of document.querySelectorAll('.lager,#meny,#toast,#laddar')) e.style.display = 'none'; });
  for (const n of lista) if (vill(n)) await steg(n, async () => {
    await pg.evaluate(async (n) => { const M = await import('/tools/stilprov/spel/motor.js'), N = await import('/tools/stilprov/spel/natur.js'), D = await import('/tools/stilprov/arena/drag.js');
      const OMR = { mossglob: 'skog', shroom: 'skog', treant: 'skog', bat: 'krypta', skeleton: 'krypta', wraith: 'krypta', warden: 'krypta', imp: 'glod', salamander: 'glod', golem: 'glod', wyvern: 'glod', shade: 'skymning', gloomglob: 'skymning', gloomwolf: 'skymning', duskknight: 'skymning', dusking: 'skymning' }, o = OMR[n] || 'ang';
      if (window.__omr !== o) { window.__omr = o; window.__W = M.nyVarld({ skugga: 9 }); N.byggSlagfalt(window.__W, o); } const W = window.__W; window.__f?.ta_bort();
      const g = await M.laddaModell('h_' + n), H = D.HJALTAR[n], f = new M.Figur(W, g, n, H || {}, H ? { h: 1.75 } : { monster: true, skala: 1.15 }); window.__f = f; f.pos.set(0, 0, 1); f.rot = 0.35;
      await new Promise((k) => setTimeout(k, 900)); f.visadU = ''; for (let i = 0; i < 12; i++) f.update(1 / 30);
      const b = new M.THREE.Box3().setFromObject(f.root), h = Math.max(b.max.y, (b.max.x - b.min.x) * 0.9, 1), c = b.getCenter(M.V()); M.cam.fov = 30; M.cam.position.set(c.x + h * 0.25, c.y + h * 0.22, 1 + h * 2.75 + (b.max.z - 1) * 0.5); M.cam.lookAt(c.x, c.y, 1); M.cam.updateProjectionMatrix(); M.cam.updateMatrixWorld(); W.scene.updateMatrixWorld(true); M.rendera(W.scene); M.rendera(W.scene); }, n);
    await bild((DEL === 'hjaltar' ? 'hjalte-' : 'monster-') + n); });
} else if (DEL === 'uiny') { await js('#bSpela'); await tillSkarm('borg'); await vanta(2600); await bild('guide-borg'); await js('#bCta'); await vanta(3500); await bild('guide-karta'); await stang(); await vanta(500); await js('#kartEtiketter .etikett.nasta'); await vanta(800); await bild('guide-forbered');
  await js('#bStrid'); await tillSkarm('strid'); await tillVal(); await vanta(500); await bild('guide-strid'); await pg.evaluate(() => { window.spel.auto(true); window.spel.fart(2); }); await pg.waitForFunction(() => window.spel.lage().modal, null, { timeout: 90000 }); await vanta(2200); await bild('seger');
} else if (DEL === 'ui1') { await borg();
  for (const k of ['treasury', 'forge', 'chapel', 'yard']) { await js(`#borgEtiketter [data-k="${k}"]`); await vanta(600); await bild('ruta-' + k); await stang(); }
  for (const [k, n] of [['#bGava', 'ruta-gava'], ['#bUppg', 'ruta-uppgifter'], ['#bJakt', 'ruta-jakter'], ['#bInst', 'ruta-installningar']]) { await js(k); await vanta(600); await bild(n); await stang(); }
} else if (DEL === 'ui2') { await borg(); for (const s of ['hjaltar', 'butik', 'vanner']) { await js(`#meny [data-s="${s}"]`); await vanta(1000); await bild('sida-' + s); }
  await js('#meny [data-s="hjaltar"]'); await vanta(500); await js('.hkort'); await vanta(700); await bild('ruta-hjalte'); await js('#modal [data-plats="w"]'); await vanta(500); await bild('ruta-utrustning'); await stang();
  await js('#meny [data-s="karta"]'); await tillSkarm('karta'); await vanta(2500); await js('#kartEtiketter .etikett.nasta'); await vanta(700); await bild('ruta-forbered'); }
console.log(DEL, fel.length ? 'FEL:\n' + [...new Set(fel)].join('\n') : 'INGA FEL'); await br.close(); srv.close();
