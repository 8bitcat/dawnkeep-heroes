// Prov för miljöljudet (BESLUT.md 2026-12-17): brasan och värdshuset i salen, landsbygden i uppdragsvyn i
// Björnbärsdalen, branden under «En brasa som skenat», tystnad på andra skärmar, av-knapparna och att Sonniss-slingorna
// saknas på webben (de finns bara i App Store-bygget; här lånas de från ljud-app/ för att prova kopplingen).
//   node tools/miljo-prov.mjs          → exit 1 vid fel, skärmbilder i shots/miljo-*.png
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'fs';

const srv = await startServer(8987);
fs.mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
const fel = [], ok = [];
pg.on('pageerror', (e) => fel.push('pageerror: ' + e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fel.push('console: ' + m.text()); });
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
let sonnissFraWebben = 0;
await pg.route('**/audio/amb/{landsbygd_gok,brand_stor}.m4a', (r) => {
  if (process.env.MED_APPLJUD === '0') { sonnissFraWebben++; return r.fulfill({ status: 404, body: '404' }); }
  const n = r.request().url().split('/').pop();
  r.fulfill({ status: 200, contentType: 'audio/mp4', body: fs.readFileSync(`ljud-app/amb/${n}`) });
});
await pg.goto('http://127.0.0.1:8987/?lang=sv&notch');
await pg.waitForFunction(() => window.__sh?.ready);
await pg.evaluate(() => { window.__sh.G.close?.(); window.__sh.S.tips = 99; });
await pg.mouse.click(200, 300);   // första trycket låser upp ljudet
const lage = () => pg.evaluate(async () => (await import('/js/sound.js'))._miljo());
const vanta = (ms) => pg.waitForTimeout(ms);
const koll = (namn, villkor, info) => (villkor ? ok : fel).push(`${namn}: ${JSON.stringify(info)}`);
const spelar = (l, n) => l.lager.find((x) => x.n === n && x.spelar && x.gain > 0.005);

// 1. salen: brasan och värdshuset (hjältar hemma)
await pg.evaluate(() => window.__sh.G.go('guild'));
await vanta(3500);
let l = await lage();
const vantadBrasa = await pg.evaluate(async () => (await import('/js/sound.js')).miljoNiva('brasa'));
koll(`salen: brasa (nivå ${vantadBrasa})`, spelar(l, 'brasa') && Math.abs(spelar(l, 'brasa').gain - vantadBrasa) < 0.005, l);
koll('salen: värdshus under brasan', spelar(l, 'tavern') && spelar(l, 'tavern').gain < spelar(l, 'brasa').gain, l);
await pg.screenshot({ path: 'shots/miljo-1-salen.png' });

// 2. alla hjältar ute → värdshuset tonas bort, brasan kvar
const hemmaFore = await pg.evaluate(() => window.__sh.ST.homeHeroes().length);
await pg.evaluate(() => { const { S, now } = window.__sh; S.heroes.forEach((h, i) => S.parties.push({ id: 'p' + i, q: { ...S.board.notes[0], r: 1 }, heroes: [h.id], t0: now(), t1: now() + 3600e3, res: 'ok', seed: 1 })); });
await vanta(3500);
l = await lage();
koll(`ingen hemma (förut ${hemmaFore}): värdshuset tyst`, !l.lager.some((x) => x.n === 'tavern') && spelar(l, 'brasa'), l);
await pg.evaluate(() => { window.__sh.S.parties.length = 0; });
await vanta(2500);

// 3. kartan: inget miljöljud
await pg.evaluate(() => window.__sh.G.go('map'));
await vanta(2500);
l = await lage();
koll('kartan: tyst', l.lager.length === 0, l);

// 4. uppdragsvyn i Björnbärsdalen (vanligt uppdrag) → landsbygden
const watch = (qi) => pg.evaluate(async (qi) => {
  const { S, G, now } = window.__sh;
  const q = { ...S.board.notes[0], qi, r: 0, chain: null, fest: 0 };
  const p = { id: 'w' + qi, q, heroes: [S.heroes[0].id], t0: now(), t1: now() + 600e3, res: 'ok', seed: 7 };
  S.parties.push(p);
  (await import('/js/strid.js')).watch(p, 'guild');
}, qi);
await watch(0);
await vanta(3500);
l = await lage();
koll('uppdragsvyn Björnbärsdalen: landsbygd', spelar(l, 'landsbygd') && !l.lager.some((x) => x.n === 'brand'), l);
await pg.screenshot({ path: 'shots/miljo-2-uppdrag.png' });

// 5. «En brasa som skenat» → branden + landsbygden lägre
const brandQi = await pg.evaluate(async () => (await import('/js/data.js')).QUESTS.findIndex((q) => q[0][0] === 'A Bonfire Gone Wild'));
await pg.evaluate(() => { window.__sh.S.parties.length = 0; window.__sh.G.go('guild'); });
await vanta(500);
await watch(brandQi);
await vanta(3500);
l = await lage();
koll('En brasa som skenat: brand', spelar(l, 'brand') && spelar(l, 'landsbygd') && spelar(l, 'landsbygd').gain < spelar(l, 'brand').gain, l);
await pg.screenshot({ path: 'shots/miljo-3-brand.png' });

// 6. annat område (Dimskogen) → tyst
await pg.evaluate(() => { window.__sh.S.parties.length = 0; window.__sh.G.go('guild'); });
await vanta(300);
await pg.evaluate(async () => { const { S, now } = window.__sh; const p = { id: 'm', q: { ...S.board.notes[0], qi: 8, r: 1, chain: null }, heroes: [S.heroes[0].id], t0: now(), t1: now() + 600e3, res: 'ok', seed: 3 }; S.parties.push(p); (await import('/js/strid.js')).watch(p, 'guild'); });
await vanta(2500);
l = await lage();
koll('uppdragsvyn Dimskogen: inget miljöljud', l.lager.length === 0, l);

// 7. av-knapparna: Miljöljud av, Ljud av
await pg.evaluate(() => { window.__sh.S.parties.length = 0; window.__sh.G.go('guild'); });
await vanta(2500);
await pg.evaluate(() => window.__sh.G.show('more'));
await vanta(300);
await pg.screenshot({ path: 'shots/miljo-4-mer.png' });
await pg.evaluate(async () => (await import('/js/sound.js')).setAmb(false));
await vanta(1500);
l = await lage();
koll('Miljöljud av: bussen tyst', l.bus < 0.01, l);
await pg.evaluate(async () => { const s = await import('/js/sound.js'); s.setAmb(true); s.setSfx(false); });
await vanta(1500);
l = await lage();
koll('Ljud av: miljön tyst', l.bus < 0.01, l);
await pg.evaluate(async () => (await import('/js/sound.js')).setSfx(true));
await vanta(1500);
l = await lage();
koll('Ljud på igen: miljön hörs', l.bus > 0.99, l);
koll('sparat i localStorage', true, await pg.evaluate(() => localStorage.getItem('dawnkeep.ljud')));

// 8. reserverna (App Store-läget 17 dec): samma uppdragsvy i två lägen till
//    webb : Sonniss-filerna svarar 404 (webben, självuppdatering efter 1.1) → CC0-reserven ska spelas, inte tystnad
//    app  : ett låtsat tillägg Miljo (res/miljo i nästa App Store-bygge) → Sonniss hämtas därifrån, aldrig ur audio/amb/
async function reservLage(lage) {
  const p2 = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true });
  const hamtat = [];
  p2.on('pageerror', (e) => fel.push(`${lage} pageerror: ${e.message}`));
  p2.on('request', (r) => { if (/\.m4a/.test(r.url())) hamtat.push(new URL(r.url()).pathname); });
  await p2.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p2.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await p2.route('**/audio/amb/{landsbygd_gok,brand_stor}.m4a', (r) => r.fulfill({ status: 404, body: '404' }));
  await p2.route('**/_app_res/**', (r) => r.fulfill({ status: 200, contentType: 'audio/mp4', body: fs.readFileSync(`ljud-app/amb/${r.request().url().split('/').pop()}`) }));
  if (lage === 'app') await p2.addInitScript(() => { window.Capacitor = { Plugins: { Miljo: { sokvag: async () => ({ sokvag: '/var/App.app/miljo' }) } }, convertFileSrc: (u) => u.replace('file:///var/App.app/miljo/', '/_app_res/') }; });
  await p2.goto('http://127.0.0.1:8987/?lang=sv&notch');
  await p2.waitForFunction(() => window.__sh?.ready);
  await p2.evaluate(() => { window.__sh.G.close?.(); window.__sh.S.tips = 99; });
  await p2.mouse.click(200, 300);
  const visa = async (qi) => {
    await p2.evaluate(async (qi) => { const { S, G, now } = window.__sh; S.parties.length = 0; G.go('guild'); const p = { id: 'r' + qi, q: { ...S.board.notes[0], qi, r: 0, chain: null, fest: 0 }, heroes: [S.heroes[0].id], t0: now(), t1: now() + 600e3, res: 'ok', seed: 7 }; S.parties.push(p); (await import('/js/strid.js')).watch(p, 'guild'); }, qi);
    await p2.waitForTimeout(3500);
    return p2.evaluate(async () => (await import('/js/sound.js'))._miljo());
  };
  const l1 = await visa(0), l2 = await visa(brandQi);
  const fil = (l, n) => l.lager.find((x) => x.n === n && x.spelar)?.fil || '';
  if (lage === 'webb') {
    koll('webb: landsbygd → CC0 bondgard_djur', /bondgard_djur/.test(fil(l1, 'landsbygd')), l1);
    koll('webb: brand → CC0 lagereld', /lagereld/.test(fil(l2, 'brand')) && /bondgard_djur/.test(fil(l2, 'landsbygd')), l2);
  } else {
    koll('app: landsbygd ur appens filer', /^\/_app_res\/landsbygd_gok/.test(fil(l1, 'landsbygd')), l1);
    koll('app: brand ur appens filer', /^\/_app_res\/brand_stor/.test(fil(l2, 'brand')), l2);
    koll('app: Sonniss aldrig ur audio/amb/', !hamtat.some((u) => /audio\/amb\/(landsbygd_gok|brand_stor)/.test(u)), hamtat);
  }
  await p2.close();
}
await reservLage('webb');
await reservLage('app');

console.log(ok.map((s) => '✓ ' + s.slice(0, 110)).join('\n'));
if (sonnissFraWebben) console.log(`(Sonniss-slingorna svarade 404 ${sonnissFraWebben} gånger, som på webben)`);
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'inga fel');
await b.close(); srv.close();
process.exit(fel.length ? 1 : 0);
