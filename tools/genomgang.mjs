// Genomgång av spelets flöde som en ny spelare upplever det, i iPhone-storlek: shots/genomgang/NN-namn.jpg + lista.json.
//   node tools/genomgang.mjs
// Första start (tom sparfil) → guiden → första striden → borgen och byggnaderna → hjältarna → kartan (ny och en bit in)
// → ett uppdrag (förberedelse, strid, seger) → boss (ny hjälte) → nederlag → vänner (inget gille finns) → butik och övrigt.
// Ändrar ingen spelkod: allt sker i en egen webbläsare med egen localStorage.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
import { spelare } from './sparfil.mjs';

const W = 390, H = 844, DAG = '2026-12-14', port = 8994;
const OUT = new URL('../shots/genomgang/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const srv = await startServer(port);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] });
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
const errs = [];
pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
for (const host of ['stats.8bitcat.io', 'appar.8bitcat.io', '8bitcat.github.io']) await pg.route(`**/${host}/**`, (r) => r.fulfill({ status: 404, body: '' }));
let vannerSvar = '{"kod":"482915","vanner":[]}';
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: vannerSvar }));
const url = `http://127.0.0.1:${port}/?lang=sv&dag=${DAG}&notch`;

const lista = [];
let n = 0;
const ta = async (namn, rubrik, text, vanta = 350) => {
  await pg.waitForTimeout(vanta);
  const fil = `${String(++n).padStart(2, '0')}-${namn}.jpg`;
  await pg.screenshot({ path: OUT + fil, type: 'jpeg', quality: 85 });
  lista.push({ fil, rubrik, text });
  console.log(fil, '–', rubrik);
};
const ev = (fn, arg) => pg.evaluate(fn, arg);
// tryck på en ruta i G.rects (logiska punkter → CSS-punkter)
async function tryck(namn, vanta = 400) {
  const p = await ev((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const k = window.innerWidth / V.W; return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k }; }, namn);
  if (!p) { errs.push('saknar ruta: ' + namn); return false; }
  await pg.mouse.click(p.x, p.y);
  await pg.waitForTimeout(vanta);
  return true;
}
// dra med fingret (för att rulla en lista)
async function dra(dy) {
  const x = W / 2, y0 = H / 2 + (dy < 0 ? 200 : -200);
  await pg.mouse.move(x, y0); await pg.mouse.down();
  for (let i = 1; i <= 12; i++) { await pg.mouse.move(x, y0 + (dy * i) / 12); await pg.waitForTimeout(16); }
  await pg.mouse.up(); await pg.waitForTimeout(900);
}
const lage = () => ev(() => { const { G, S, BT } = window.__sh; return { screen: G.screen, modal: G.modal, guide: S.seen.guide | 0, phase: BT.phase, menu: BT.menu, actor: BT.actor?.cls, wave: BT.B?.wave, over: BT.B?.over, rects: Object.keys(G.rects) }; });
const stang = () => ev(() => { const { G } = window.__sh; G.queue.length = 0; for (let i = 0; i < 8 && G.modal; i++) G.close(); });
const ladda = async (sparfil) => {
  await pg.goto(url); await pg.waitForFunction(() => window.__sh?.ready);
  if (sparfil) { await ev(sparfil, DAG); await pg.goto(url); await pg.waitForFunction(() => window.__sh?.ready); }
};

// Spelar en strid genom att trycka på knapparna. bilder = { antal handlingar: [namn, rubrik, text] } tas mitt i anfallet.
async function spelaStrid({ bilder = {}, guide = false, vag2, burst, max = 400 } = {}) {
  let handlingar = 0, vag2Tagen = !vag2, burstTagen = !burst;
  for (let i = 0; i < max; i++) {
    const s = await lage();
    if (s.modal === 'result' || s.modal === 'defeat' || s.screen !== 'battle') return s;
    if (!vag2Tagen && s.wave === 1) { vag2Tagen = true; await ta(...vag2, 900); continue; }
    if (s.phase !== 'menu') { await pg.waitForTimeout(150); continue; }
    if (s.menu === 'main') {
      if (guide && s.actor === 'mage' && s.guide === 4) { await ta('guide-5-formagor', 'Guiden: Förmågor', 'När magikern Pell får sin tur pekar guiden på Förmågor, och resten av skärmen är nedtonad.', 200); await tryck('cmd_skills'); continue; }
      if (s.rects.includes('cmd_burst')) { await tryck('cmd_burst', 250); if (!burstTagen) { burstTagen = true; await ta(...burst, 450); } continue; }
      if (guide && handlingar === 0) await ta('guide-3-anfall', 'Guiden: Anfall', 'Striden börjar och guiden pekar på Anfall. Hjältarna står till höger, monstren till vänster.', 300);
      await tryck('cmd_attack', 250);
    } else if (s.menu === 'skills') {
      if (s.rects.includes('skill_fire')) { if (guide && s.guide === 5) await ta('guide-6-eld', 'Guiden: Eld', 'Guiden förklarar att gula förmågor träffar en svag punkt med dubbel skada och pekar på Eld.', 200); await tryck('skill_fire', 250); }
      else await tryck('cmd_back', 250);
    } else if (s.menu === 'target') {
      if (guide && handlingar === 0) await ta('guide-4-monster', 'Guiden: välj monster', 'Efter Anfall ska spelaren trycka på ett monster. Guiden lyser upp slemklumpen.', 200);
      const f = s.rects.find((r) => /^foe\d$/.test(r)) || s.rects.find((r) => /^ally\d$|^hero\d$/.test(r));
      if (!f) { await tryck('cmd_back', 250); continue; }
      await tryck(f, 120); handlingar++;
      if (bilder[handlingar]) await ta(...bilder[handlingar], 330);
    } else await tryck('cmd_back', 250);
  }
  return lage();
}

// ============================================================ 1. allra första start, tom sparfil
await ladda(null);
await ev(() => localStorage.clear()); await pg.goto(url); await pg.waitForFunction(() => window.__sh?.ready);
await ta('start', 'Allra första start', 'Spelet har ingen laddningsskärm utan öppnar direkt i borgen med tre hjältar. Guiden tonar ner allt utom Strid! och säger att det är monster i brunnen.', 1200);
await tryck('fight', 700);
await ta('guide-2-forberedelse', 'Guiden: förberedelsen', 'Förberedelsen visar uppdraget Slem i brunnen och de tre hjältarna. Guiden pekar på Strid!.');
await tryck('go', 1600);
await spelaStrid({ guide: true, bilder: { 3: ['forsta-striden', 'Första striden', 'Ett anfall pågår. Turordningen syns överst och knapparna Anfall, Förmågor, Försvar och Föremål nederst.'] } });
await pg.waitForTimeout(1200);
await ta('forsta-segern', 'Första segern', 'Segerrutan visar stjärnor, guld och erfarenhet. Härifrån går man hem eller vidare till nästa uppdrag.', 600);
// hem: efter första segern kommer notisfrågan
if ((await lage()).modal === 'result') await tryck('home', 900);
for (let k = 0; k < 3; k++) {
  const s = await lage(); if (!s.modal) break;
  const namn = { notis: ['Notisfrågan', 'Efter första segern frågar spelet om det får skicka en påminnelse.'], reward: ['Belöningsruta', 'En ruta med en belöning efter segern.'] }[s.modal] || [`Ruta: ${s.modal}`, 'En ruta som visas efter segern.'];
  await ta('efter-segern-' + s.modal, namn[0], namn[1]);
  await ev(() => window.__sh.G.close()); await pg.waitForTimeout(300);
}

// ============================================================ 2. borgen och byggnaderna (ny spelare efter första segern)
await ta('borgen', 'Borgen', 'Huvudskärmen: fyra byggnader, hjältarna som strosar, nästa uppdrag med Strid! och dagens jakter som dyker upp efter första segern.', 500);
await ev(() => window.__sh.G.show('howto'));
await ta('sa-spelar-du', 'Så spelar du', 'Guiden i text, som också kan öppnas igen från inställningarna.');
await stang();
for (const [k, rub, t] of [
  ['treasury', 'Skattkammaren', 'Skattkammaren ger guld varje timme medan man är borta och kan byggas ut.'],
  ['forge', 'Smedjan', 'Smedjan säljer utrustning; högre nivå ger bättre vapen och rustning.'],
  ['chapel', 'Kapellet', 'Kapellet ger drycker och etrar i varje strid.'],
  ['yard', 'Övningsgården', 'Övningsgården ger erfarenhet till hjältar som inte är med i gruppen.'],
]) { await tryck('b_' + k, 500); await ta('byggnad-' + k, rub, t); await stang(); }
await tryck('b_forge', 400); await tryck('openforge', 500);
await ta('smedjan-butik', 'Smedjan inifrån', 'Här köper man vapen, rustning och smycken för guld.');
await stang();
await tryck('gift', 500); await ta('daglig-gava', 'Dagens gåva', 'Gåvan i hörnet ger en belöning per dag i en rad av dagar.');
await stang();
await ev(() => window.__sh.G.show('daily')); await ta('dagens-uppgifter', 'Dagens uppgifter', 'Tre små uppgifter om dagen som ger guld.');
await stang();

// ============================================================ 3. hjältarna (ny spelare)
await tryck('tab_heroes', 700);
await ta('hjaltar', 'Hjältarna', 'Gruppen på tre överst och alla hjältar under. En ny spelare har bara Rowan, Mira och Pell.');
await tryck('hero_row0', 600);
await ta('hjalte', 'En hjälte', 'Hjältens ruta visar värden, förmågor och tre platser för utrustning.');
await stang();

// ============================================================ 4. kartan, ny spelare
await tryck('tab_map', 800);
await ta('karta-ny', 'Kartan, ny spelare', 'Fem områden med sex uppdrag var på en stig. Bara Gröndalsängarna är öppet; nästa uppdrag pulserar och de andra har lås.');
await dra(-500);
await ta('karta-ny-last', 'Kartan, låsta områden', 'Längre ner är områdena mörka med ett lås och texten om vilken boss som öppnar dem.');

// ============================================================ spelare en bit in
await ladda(spelare);
await pg.waitForTimeout(500); await stang();
await ta('borgen-en-bit-in', 'Borgen en bit in', 'Byggnaderna på högre nivå, guld i skattkammaren och sex hjältar på borggården. Nästa uppdrag ligger i Den sjunkna kryptan.', 600);
await tryck('tab_heroes', 700);
await ta('hjaltar-en-bit-in', 'Hjältarna en bit in', 'Sex hjältar. Nya hjältar värvas inte i en egen ruta – de flyttar in när man besegrar en boss.');
await ev(() => { const { G } = window.__sh; G.show('pick', { slot: 2 }); });
await ta('byt-hjalte', 'Byt hjälte i gruppen', 'Rutan där man väljer vilken hjälte som ska stå på en plats i gruppen.');
await stang();
await ev(() => { const { G, S } = window.__sh; S.inv.push('staff4', 'robe2', 'ring3'); G.show('hero', { id: 3 }); });
await ta('hjalte-en-bit-in', 'Magikern en bit in', 'Pell på nivå 13 med värden, förmågor och utrustning.');
await ev(() => window.__sh.G.close()); await ev(() => window.__sh.G.show('gear', { id: 3, slot: 'w' }));
await ta('utrustning', 'Välj utrustning', 'Vapen ur packningen jämförs med det hjälten bär.');
await stang();
await tryck('tab_map', 800);
await ta('karta-en-bit-in', 'Kartan en bit in', 'Två områden klara med stjärnor under varje uppdrag. I kryptan är tre uppdrag vunna och nästa pulserar.');
await dra(-170);
await ta('karta-krypta', 'Kartan: kryptan och framåt', 'Kryptan har låsta uppdrag efter det nästa. Glödtopparna och Skymningstornet är fortfarande låsta.');
await dra(-500);
await ta('karta-sist', 'Kartan: sista området', 'Skymningstornet med Skymningskungen längst ner på kartan, låst.');

// ============================================================ 5. ett uppdrag
await dra(800);
await tryck('node_2_0', 700);   // nästa uppdrag (nivå 16) förlorades med bara Anfall – ta kryptans första

await ta('uppdrag-forberedelse', 'Förberedelse', 'Man trycker på ett uppdrag på kartan (här Skramlande ben i kryptan). Rutan visar rekommenderad nivå, monstren och gruppen, och Strid! startar.');
await tryck('go', 1800);
await ta('strid-start', 'Striden börjar', 'Gruppen springer in. Hjältarna med hälsa och magi syns nederst, monstren till vänster.', 200);
await ev(() => { window.__fart = 1.5; });
await spelaStrid({
  bilder: { 2: ['strid-anfall', 'Striden: ett anfall', 'En hjälte anfaller och skadan visas som siffror över monstret.'] },
  vag2: ['strid-vag2', 'Striden: andra vågen', 'Första vågen är besegrad och nästa grupp monster har kommit in.'],
  burst: ['strid-dawnburst', 'Striden: Dawnburst', 'När mätaren är full kan hjälten göra sitt superslag, Dawnburst.'],
});
await ev(() => { window.__fart = 1; });
await pg.waitForTimeout(1200);
if ((await lage()).modal !== 'result') errs.push('uppdraget vanns inte: ' + (await lage()).modal);
await ta('seger-resultat', 'Seger och belöning', 'Segerrutan med stjärnor, guld, erfarenhet, nivåhöjningar och föremål. Knapparna Hem och Nästa uppdrag.', 600);
await stang(); await ev(() => { window.__sh.BT.on = false; window.__sh.G.go('keep'); });

// ============================================================ 6. boss (Gamle Bete, utan Kit så att en ny hjälte flyttar in)
await ev(() => { const { S, ST } = window.__sh; S.heroes = S.heroes.filter((h) => h.cls !== 'rogue'); S.prog[0][5] = 0; ST.persist(); });
await ev(() => { const { G, ST } = window.__sh; G.go('keep'); G.show('prep', { q: ST.storyQuest(0, 5) }); });
await ta('boss-forberedelse', 'Boss: förberedelse', 'Varje område slutar med en boss. Förberedelsen för Gamle Bete visar BOSS-märket.', 600);
await tryck('go', 1800);
await ev(() => { window.__fart = 2; });
await spelaStrid({ vag2: ['boss-strid', 'Boss: striden', 'Bossen Gamle Bete, ett stort vildsvin, kommer i andra vågen.'] });
await ev(() => { window.__fart = 1; });
await pg.waitForTimeout(1200);
await ta('boss-seger', 'Boss besegrad – ny hjälte', 'Efter en boss flyttar en ny hjälte in i borgen. Det är spelets sätt att värva hjältar.', 600);
await stang(); await ev(() => { window.__sh.BT.on = false; window.__sh.G.go('keep'); });

// ============================================================ nederlag (Skymningstornet med nivå 13)
await ev(() => { const { G, ST } = window.__sh; window.__sh.BT.B = null; G.go('keep'); G.show('prep', { q: ST.storyQuest(4, 0) }); });
await pg.waitForTimeout(600);
await tryck('go', 1800);
await ev(() => { window.__fart = 3; });
const nd = await spelaStrid({ max: 300 });
await ev(() => { window.__fart = 1; });
await pg.waitForTimeout(800);
if (nd.modal === 'defeat' || (await lage()).modal === 'defeat') await ta('nederlag', 'Nederlag', 'Gruppen föll. En gryningsfjäder väcker alla och striden fortsätter, annars går man hem med halva erfarenheten.', 400);
else errs.push('nederlaget kom inte');
await stang(); await ev(() => { window.__sh.BT.on = false; window.__sh.BT.B = null; window.__sh.G.go('keep'); });

// ============================================================ 7. gille: finns inte – vänner är det som finns
vannerSvar = '{"kod":"482915","vanner":[{"kod":"222333","namn":"Frosty Toad","rang":41,"streak":4,"inne":true,"idag":{"stjarnor":2,"tips":0}},{"kod":"555111","namn":"Mossy Lantern","rang":18,"streak":0,"inne":false,"idag":null}]}';
await ev(() => { const { G } = window.__sh; G.go('friends'); });
await pg.waitForTimeout(1500);
await ta('vanner', 'Vänner (inget gille)', 'Det finns inget gille. Fliken Vänner visar borgkoden, Bjud in och vännernas stjärnor och dagar i rad.', 300);
await tryck('tab_keep', 300); await tryck('tab_friends', 600);
// knappen «Lägg till vän med kod» saknar rektangel i G.rects – tryck på dess läge under borgkoden
{ const p = await ev(() => { const { V } = window.__sh; const k = window.innerWidth / V.W; return { x: (V.W / 2) * k, y: (V.top + 28 + 8 + 64 + 12) * k }; }); await pg.mouse.click(p.x, p.y); }
await ta('vanner-kod', 'Lägg till vän med kod', 'En sifferruta där man skriver en väns sexsiffriga kod.', 500);

// ============================================================ 8. butik och övrigt
await tryck('tab_shop', 700);
await ta('butik', 'Butiken', 'Fem köp: Gryningskronan, Kungliga skattkammaren, Sollansiären Aurelia, Startpaket och gryningsfjädrar. Ingen reklam.');
await ev(() => { const { G, S } = window.__sh; S.offer = Date.now(); G.show('offer'); });
await ta('startpaket', 'Startpaketet', 'Erbjudandet som visas en gång efter en seger från tredje sessionen, i 72 timmar.');
await stang();
await tryck('tab_keep', 500);
await ev(() => window.__sh.G.show('more'));
await ta('installningar', 'Inställningar', 'Ljud, språk, Så spelar du, Fler spel från 8bitcat och återställ köp.');
await ev(() => { window.__sh.G.close(); window.__sh.G.show('flerspel'); });
await ta('fler-spel', 'Fler spel från 8bitcat', 'Listan med andra spel från samma utvecklare.');
await stang();

fs.writeFileSync(OUT + 'lista.json', JSON.stringify(lista, null, 1) + '\n');
console.log(`${lista.length} bilder i ${OUT}`);
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'INGA FEL');
await br.close(); srv.close();
