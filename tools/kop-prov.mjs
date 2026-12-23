// Köpprov av 3D-spelet i appbygget, med en låtsad App Store (window.Capacitor + NativePurchases):
//   node app/build.mjs --3d && node tools/kop-prov.mjs [utmapp för bilder]
// Köper varje vara i butiken och från varje annat ställe där den säljs (skattkammaren, erbjudandet efter segern,
// förlustrutan, arenan med Aurelia), och provar avbrutet köp, fel, väntande köp, omstart och Återställ köp.
// Köpskyddet (js/kopskydd.js): felrutan med Försök igen, sena köp som bara räknas en gång och priser som hämtas igen.
// Kollar vad spelaren faktiskt fick, inte bara att rutan säger tack. Slutar med INGA FEL eller exit 1.
import { chromium } from 'playwright';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { startServer } from './serve.mjs';
const UT = path.resolve(process.argv[2] || 'shots/kop-prov'); fs.mkdirSync(UT, { recursive: true });
const PORT = await new Promise((r) => { const t = net.createServer().listen(0, '127.0.0.1', () => { const p = t.address().port; t.close(() => r(p)); }); }), srv = await startServer(PORT);   // en ledig port
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const fel = []; let antal = 0;
const koll = (namn, ok, visa = '') => { antal++; console.log(`${ok ? '✓' : '✗'} ${namn}${visa !== '' ? ` (${visa})` : ''}`); if (!ok) fel.push(namn); };

// den låtsade butiken: window.__lage styr nästa köp, och köpen ligger kvar i localStorage som hos Apple
function butik() {
  const P = 'io.eightbitcat.dawnkeep.', PRIS = { crown: 249, treasury: 59, sunlancer: 35, starter: 25, feathers: 12 };
  const las = () => JSON.parse(localStorage.getItem('__apple') || '[]');
  window.__lage = 'ok'; window.__anrop = []; let prisfel = +(localStorage.getItem('__prisfel') || 0);
  const lyssnare = []; window.__skicka = (tx) => lyssnare.forEach((f) => f(tx));
  const NativePurchases = {
    // köp som blev klara när appen var stängd skickas direkt till den första som lyssnar och är sedan avslutade hos Apple
    addListener: (namn, f) => { if (namn === 'transactionUpdated') { lyssnare.push(f); const sena = JSON.parse(localStorage.getItem('__sena') || '[]'); localStorage.removeItem('__sena'); sena.forEach((tx) => f(tx)); } return Promise.resolve({ remove() {} }); },
    getProducts: async (o) => { window.__prisanrop = (window.__prisanrop | 0) + 1; if (prisfel-- > 0) return { products: [] }; return { products: o.productIdentifiers.map((id) => ({ identifier: id, price: PRIS[id.slice(P.length)], currencyCode: 'SEK', priceString: PRIS[id.slice(P.length)] + ',00 kr' })) }; },
    purchaseProduct: async (o) => { window.__anrop.push(o); await new Promise((r) => setTimeout(r, 60));
      if (window.__lage === 'avbrutet') throw new Error('User cancelled the purchase'); if (window.__lage === 'fel') throw new Error('Network connection lost'); if (window.__lage === 'vantar') throw new Error('Transaction pending');
      const tx = { productIdentifier: o.productIdentifier, transactionId: 't' + Date.now() + Math.random(), purchaseDate: new Date().toISOString() };
      if (!o.isConsumable) localStorage.setItem('__apple', JSON.stringify([...las(), tx])); return tx; },
    restorePurchases: async () => {}, getPurchases: async () => ({ purchases: las() }),
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases } };
}
function sparfil(extra) {
  if (localStorage.getItem('dawnkeep.save') || localStorage.getItem('__tom')) return;
  const nu = Date.now(), hj = [['knight', 'Rowan', 'sword', 'heavy'], ['cleric', 'Mira', 'mace', 'robe'], ['mage', 'Pell', 'staff', 'robe']];
  localStorage.setItem('dawnkeep.save', JSON.stringify({ v: 1, gold: 100, feathers: 0, nextId: 4, party: [1, 2, 3], inv: [],
    heroes: hj.map(([cls, name, w, a], i) => ({ id: i + 1, cls, name, lvl: 12, xp: 0, gear: { w: w + '2', a: a + '2', c: '' }, skin: 0, hair: 1, seenLvl: 12, isNew: false })),
    prog: [[3, 3, 3, 3, 3, 2], [3, 0], [], [], []], b: { treasury: 2, forge: 2, chapel: 1, yard: 1 }, treasuryT: nu, yardT: nu, firstWin: true, sessions: 6, lastSeen: nu, offer: nu,
    stats: { wins: 12, losses: 1, bursts: 3, kills: 40, bosses: 1, threeStar: 3, bounties: 0, today: { d: '', n: 0 } }, ...extra }));
  localStorage.setItem('dk3d.guide', 'klar'); localStorage.setItem('dk3d.tips', JSON.stringify(['borgen', 'superslag', 'trana']));
}
async function ny(extra = {}) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'en' });
  await ctx.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' })); await ctx.route('**/itunes.apple.com/**', (r) => r.fulfill({ status: 503, body: '' }));
  await ctx.addInitScript(butik); await ctx.addInitScript(sparfil, extra);
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => fel.push('sidfel: ' + e.message)); await starta(pg); return pg;
}
async function starta(pg) {
  await pg.goto(`http://127.0.0.1:${PORT}/app/www/index.html?lang=en&dag=2027-01-12`); await pg.waitForFunction(() => window.klar === true, null, { timeout: 180000 });
  await pg.evaluate(() => document.querySelector('#bSpela').click()); await pg.waitForFunction(() => !document.querySelector('#borg').hidden, null, { timeout: 120000 }); await pg.waitForTimeout(1200); await stang(pg);
}
const stang = (pg) => pg.evaluate(() => { document.querySelector('#modal').hidden = true; });
const js = (pg, s) => pg.evaluate((q) => { const e = document.querySelector(q); if (!e || e.disabled) return false; e.click(); return true; }, s);
const S = (pg) => pg.evaluate(() => ({ guld: window.spel.S.gold, fj: window.spel.S.feathers | 0, hj: window.spel.S.heroes.map((h) => ({ cls: h.cls, lvl: h.lvl, w: h.gear.w, a: h.gear.a })), kop: JSON.parse(localStorage.getItem('dawnkeep.kop') || localStorage.getItem(Object.keys(localStorage).find((k) => /kop$/.test(k)) || '') || '{}'), anrop: window.__anrop.length, toast: document.querySelector('#toast')?.textContent || '' }));
const oppna = async (pg) => { await js(pg, '#meny [data-s="butik"]'); await pg.waitForTimeout(500); };
const tryck = async (pg, k, lage = 'ok') => { await pg.evaluate((l) => { window.__lage = l; }, lage); const r = await js(pg, `#butikLista [data-kop="${k}"]`); await pg.waitForTimeout(500); return r; };
const ruta = (pg) => pg.evaluate(() => document.querySelector('#kopskydd')?.innerText.replace(/\n+/g, ' | ') || '');
const svara = async (pg, vad) => { const r = await js(pg, `#kopskydd [data-kopskydd="${vad}"]`); await pg.waitForTimeout(400); return r; };
const agd = (s, k) => !!s.kop.own?.[k];

// 1. butiken: priserna, avbrutet, fel och väntande ger ingenting, köpet ger varan, och den finns kvar efter omstart
for (const k of ['starter', 'crown', 'treasury', 'sunlancer', 'feathers']) {
  const pg = await ny(); await oppna(pg); const fore = await S(pg);
  const pris = await pg.evaluate((q) => document.querySelector(`#butikLista [data-kop="${q}"]`)?.textContent.trim(), k); koll(`${k}: App Stores pris på knappen`, /kr|SEK/.test(pris || ''), pris);
  if (k === 'starter') await pg.screenshot({ path: path.join(UT, 'butik.png') });
  for (const lage of ['avbrutet', 'fel', 'vantar']) {
    const tryckt = await tryck(pg, k, lage), text = await ruta(pg);
    koll(`${k}: ${lage} köp ${lage === 'fel' ? 'visar rutan med Försök igen' : 'visar ingen felruta'}`, lage === 'fel' ? /Try again/.test(text) && /Close/.test(text) : !text, text);
    if (lage === 'fel') { if (k === 'starter') await pg.screenshot({ path: path.join(UT, 'felruta.png') }); await svara(pg, 'igen'); koll(`${k}: Försök igen frågar App Store på nytt`, /Try again/.test(await ruta(pg))); await svara(pg, 'stang'); }
    const s = await S(pg);
    koll(`${k}: ${lage} köp ger inget och knappen går att trycka igen`, tryckt && s.anrop > 0 && !agd(s, k) && s.fj === fore.fj && s.guld === fore.guld && await pg.evaluate((q) => document.querySelector(`#butikLista [data-kop="${q}"]`)?.disabled === false, k), lage === 'avbrutet' ? '' : s.toast);
  }
  await tryck(pg, k); let s = await S(pg);
  const fick = { starter: () => s.guld >= fore.guld + 1500 && s.fj === fore.fj + 5 && agd(s, k), crown: () => agd(s, k) && s.hj.some((h) => h.cls === 'sunlancer') && s.hj.every((h) => /6$/.test(h.a)), treasury: () => agd(s, k), sunlancer: () => agd(s, k) && s.hj.some((h) => h.cls === 'sunlancer'), feathers: () => s.fj === fore.fj + 5 }[k];
  koll(`${k}: köpet ger varan`, fick(), `guld ${fore.guld}→${s.guld}, fjädrar ${fore.fj}→${s.fj}, hjältar ${s.hj.length}`);
  await pg.screenshot({ path: path.join(UT, `tack-${k}.png`) }); const efter = s;
  await starta(pg); await pg.waitForTimeout(3500); s = await S(pg);
  koll(`${k}: kvar efter omstart och inte dubbelt`, (k === 'feathers' || agd(s, k)) && s.fj === efter.fj && s.hj.length === efter.hj.length && s.guld <= efter.guld + 200, `guld ${s.guld}, fjädrar ${s.fj}`);
  if (k === 'treasury') { await stang(pg); await js(pg, '#meny [data-s="borg"]'); await pg.waitForTimeout(400); await js(pg, '#borgEtiketter [data-k="treasury"]'); await pg.waitForTimeout(400);
    koll('treasury: skattkammaren säljer den inte igen', await pg.evaluate(() => !document.querySelector('#bDubbel'))); }
  // Återställ köp på en ny telefon: spelets sparfil är borta men Apples köp finns kvar
  if (k !== 'feathers') {
    await pg.evaluate(() => { const a = localStorage.getItem('__apple'); localStorage.clear(); localStorage.setItem('__spara', a); });
    const ctx = pg.context(); await ctx.addInitScript(() => { const NP = window.Capacitor.Plugins.NativePurchases, g = NP.getPurchases; window.__tyst = true; NP.getPurchases = () => (window.__tyst ? Promise.resolve({ purchases: [] }) : g()); const s = localStorage.getItem('__spara'); if (s) localStorage.setItem('__apple', s); });
    await starta(pg); await pg.waitForTimeout(3500); await stang(pg); const tom = await S(pg); await pg.evaluate(() => { window.__tyst = false; }); await oppna(pg); await js(pg, '#bAterstall'); await pg.waitForTimeout(600); s = await S(pg);
    koll(`${k}: Återställ köp ger tillbaka den`, !agd(tom, k) && agd(s, k), s.toast);
    await js(pg, '#bAterstall'); await pg.waitForTimeout(500); const igen = await S(pg); koll(`${k}: Återställ igen ger inget dubbelt`, igen.guld === s.guld && igen.fj === s.fj && igen.hj.length === s.hj.length);
  }
  await pg.context().close();
}
// 1b. sena köp: klara när appen var stängd, eller mitt i spelet. De räknas en gång, även om Apple skickar dem igen
for (const k of ['feathers', 'starter']) {
  const pg = await ny(), fore = await S(pg), tx = { productIdentifier: 'io.eightbitcat.dawnkeep.' + k, transactionId: 'sent-' + k, purchaseDate: '2027-01-11T10:00:00Z' };
  await pg.evaluate((t) => localStorage.setItem('__sena', JSON.stringify([t])), tx); await starta(pg); await pg.waitForTimeout(3000); const s = await S(pg);
  koll(`${k}: ett sent köp kommer in vid nästa start`, s.fj === fore.fj + 5 && (k === 'feathers' || (agd(s, k) && s.guld >= fore.guld + 1500)), `fjädrar ${fore.fj}→${s.fj}, guld ${fore.guld}→${s.guld}`);
  await pg.evaluate((t) => window.__skicka(t), tx); await pg.waitForTimeout(500); await pg.evaluate((t) => localStorage.setItem('__sena', JSON.stringify([t])), tx); await starta(pg); await pg.waitForTimeout(3000); const s2 = await S(pg);
  koll(`${k}: samma köp igen räknas inte en gång till`, s2.fj === s.fj && s2.guld === s.guld, `fjädrar ${s2.fj}, guld ${s2.guld}`);
  await oppna(pg); await pg.evaluate((t) => window.__skicka({ ...t, transactionId: 'sent-2' }), { ...tx, productIdentifier: 'io.eightbitcat.dawnkeep.feathers' }); await pg.waitForTimeout(500); const s3 = await S(pg);
  koll(`${k}: ett köp som godkänns mitt i spelet kommer in direkt`, s3.fj === s2.fj + 5); await pg.context().close();
}
// 1c. App Store svarar inte vid starten: inget påhittat pris, och det rätta kommer utan omstart
{ const pg = await ny(); await pg.evaluate(() => localStorage.setItem('__prisfel', '3')); await starta(pg); await oppna(pg); const text = () => pg.evaluate(() => document.querySelector('#butikLista [data-kop="starter"]')?.textContent.trim());
  const forst = await text(); await pg.waitForFunction(() => /kr/.test(document.querySelector('#butikLista [data-kop="starter"]')?.textContent || ''), null, { timeout: 40000 }).catch(() => {});
  const sen = await text(); koll('priserna hämtas igen när App Store svarar', /kr/.test(sen || '') && !/\$/.test(forst || ''), `«${forst}» → «${sen}», ${await pg.evaluate(() => window.__prisanrop)} försök`); await pg.context().close(); }
// 2. de andra ställena
const strid = async (pg, start) => { await start(); await pg.waitForFunction(() => window.spel.lage().strid?.val, null, { timeout: 90000 }); };
const klart = async (pg) => { await pg.evaluate(() => { window.spel.auto(true); window.spel.fart(3); }); await pg.waitForFunction(() => window.spel.lage().strid?.over && window.spel.lage().modal, null, { timeout: 240000 }); await pg.waitForTimeout(1500); };
{ const pg = await ny(); await js(pg, '#borgEtiketter [data-k="treasury"]'); await pg.waitForTimeout(400); await pg.evaluate(() => { window.__lage = 'avbrutet'; }); const t1 = await js(pg, '#bDubbel'); await pg.waitForTimeout(400); const a = await S(pg);
  await pg.evaluate(() => { window.__lage = 'ok'; }); await js(pg, '#bDubbel'); await pg.waitForTimeout(500); const s = await S(pg); koll('skattkammaren: avbrutet ger inget, köpet ger Dubbel skattkammare', t1 && !agd(a, 'treasury') && agd(s, 'treasury')); await pg.context().close(); }
{ const pg = await ny({ offer: 0 }); await strid(pg, () => pg.evaluate(() => window.spel.startaStrid(0, 0))); await klart(pg);
  for (let i = 0; i < 6 && !(await pg.evaluate(() => !!document.querySelector('#bErbj'))); i++) { await pg.evaluate(() => { const m = document.querySelector('#modal'); const b = [...m.querySelectorAll('.knapprad .btn')].pop() || m.querySelector('.stang'); b?.click(); }); await pg.waitForTimeout(1500); }
  await pg.screenshot({ path: path.join(UT, 'erbjudande.png') }); await pg.evaluate(() => { window.__lage = 'avbrutet'; }); const t1 = await js(pg, '#bErbj'); await pg.waitForTimeout(400); const a = await S(pg);
  await pg.evaluate(() => { window.__lage = 'ok'; }); await js(pg, '#bErbj'); await pg.waitForTimeout(500); const s = await S(pg); koll('erbjudandet efter segern: avbrutet ger inget, köpet ger Startpaketet', t1 && !agd(a, 'starter') && agd(s, 'starter') && s.fj === a.fj + 5); await pg.context().close(); }
{ const pg = await ny(); await strid(pg, () => pg.evaluate(() => window.spel.startaStrid(1, 1))); await pg.evaluate(() => { for (const u of window.spel.BT.B.heroes) { u.hp = 1; u.def = 0; } for (const m of window.spel.BT.B.foes) { m.hp = m.mhp = 99999; m.atk = 999; } }); await klart(pg);
  await pg.screenshot({ path: path.join(UT, 'forlust.png') }); await pg.evaluate(() => { window.__lage = 'avbrutet'; }); const t1 = await js(pg, '#bFj'); await pg.waitForTimeout(400); const a = await S(pg);
  await pg.evaluate(() => { window.__lage = 'ok'; }); await js(pg, '#bFj'); await pg.waitForTimeout(900); const s = await S(pg), lever = await pg.evaluate(() => window.spel.BT.B.heroes.every((u) => u.hp > 0) && !window.spel.BT.B.over); koll('förlusten: avbrutet ger inget, köpet ger 5 fjädrar varav en används direkt', t1 && a.fj === 0 && s.fj === 4 && lever, `fjädrar ${s.fj}`); await pg.context().close(); }
{ const pg = await ny(); await js(pg, '#borgEtiketter [data-k="yard"]'); await pg.waitForTimeout(500); await strid(pg, () => js(pg, '#bProvaAur')); await pg.evaluate(() => { for (const m of window.spel.BT.B.foes) m.hp = 1; }); await klart(pg); await pg.screenshot({ path: path.join(UT, 'aurelia.png') });
  await pg.evaluate(() => { window.__lage = 'avbrutet'; }); const t1 = await js(pg, '#bAurKop'); await pg.waitForTimeout(400); const a = await S(pg); await pg.evaluate(() => { window.__lage = 'ok'; }); await js(pg, '#bAurKop'); await pg.waitForTimeout(900); const s = await S(pg);
  koll('arenan: avbrutet ger inget, köpet ger Aurelia', t1 && !agd(a, 'sunlancer') && agd(s, 'sunlancer') && s.hj.some((h) => h.cls === 'sunlancer')); await pg.context().close(); }
await br.close(); srv.close();
console.log(fel.length ? `FEL (${fel.length} av ${antal}):\n${fel.join('\n')}` : `INGA FEL (${antal} kontroller)`);
process.exit(fel.length ? 1 : 0);
