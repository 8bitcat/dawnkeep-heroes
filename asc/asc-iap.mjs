// Dawnkeep Heroess köp i App Store Connect via App Store Connect API (nyckeln "Codemagic", App Manager) – kopierad från
// quillmoor-cases/app/tools/asc-iap.mjs 2026-12-13 (via Pebblepond, Sudsbury House), köpen ändrade för Dawnkeep Heroes 2026-12-15. Priser i USD med USA som basland (Apple räknar om övriga länder):
// exakt dollarpriset i BESLUT.md. En förbrukningsvara (CONSUMABLE, Snabba hästar) och fyra engångsköp. Alla länder utom Kina.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar aldrig in något
// (köpen följer med 1.0 i samma reviewSubmission: node asc/asc-app.mjs skicka).
//   node asc/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node asc/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node asc/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG 1242×2208)
//   node asc/asc-iap.mjs not "<text>"     Review Notes på alla köp (ersätter)
//   node asc/asc-iap.mjs versioner        köpens versioner och läge
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'app', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6848601191';   // Dawnkeep Heroes
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // butiken i spelet, iPhone 1242×2208 (spelsessionen tar den)
const REVIEW = 'The shop opens with the SHOP tab in the tab bar at the bottom of the screen. Swift Horses (consumable): every party that is out on a quest comes home now. Starter Guild (non-consumable): the Archer hero, one extra party slot and 500 gold. Third Table (non-consumable): one more party out at the same time, forever. Ashpeaks Map (non-consumable): opens the Ashpeaks region and the Ember Smith hero now instead of at reputation 220. Guild Golden Key (non-consumable, best value): all regions and hero classes and double gold from quests. Frostfell Expedition (non-consumable, new in 1.1): opens the Frostfell region (the snowy map page reached by the sign at the top of the MAP tab) and the Rune Skald hero now instead of at reputation 400. Lantern Pack (non-consumable, new in 1.1): the Starry Night banner and the Snow Owl pet for the guild hall (see the banner button in the bar under the hall) and 300 gold. Everything can also be unlocked by playing; there are no random draws. Restore purchases is at the bottom of the SHOP tab and under More (the gear icon at the top right).';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (för många anrop): vänta och försök igen
async function call(method, p, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if (r.status === 429 && n < 8) { const w = 60 + 30 * n; console.log(`(429, väntar ${w} s)`); await new Promise((res) => setTimeout(res, w * 1000)); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (1.0, betalplanen i BESLUT.md). Namn ≤ 30, beskrivning ≤ 45 tecken. usd = pris i USA (basland). ----------
const PFX = 'io.eightbitcat.dawnkeep.';
const PRODUKTER = [
  { sku: PFX + 'hastar', typ: 'CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['Swift Horses', 'Every party out comes home now'], sv: ['Snabba hästar', 'Alla grupper som är ute kommer hem direkt'] } },
  { sku: PFX + 'startgille', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Starter Guild', 'Archer, extra party slot and 500 gold'], sv: ['Startgille', 'Bågskytt, extra gruppplats och 500 guld'] } },
  { sku: PFX + 'bord3', typ: 'NON_CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['Third Table', 'One more party out at once, forever'], sv: ['Tredje bordet', 'En grupp till ute samtidigt, för alltid'] } },
  { sku: PFX + 'askkarta', typ: 'NON_CONSUMABLE', usd: 9.99, loc: {
    'en-US': ['Ashpeaks Map', 'Opens Ashpeaks and the Ember Smith now'], sv: ['Askbergens karta', 'Öppnar Askbergen och Glödsmeden direkt'] } },
  { sku: PFX + 'guldnyckel', typ: 'NON_CONSUMABLE', usd: 19.99, loc: {
    'en-US': ['Guild Golden Key', 'All regions & classes, double gold'], sv: ['Gillets guldnyckel', 'Alla områden och klasser, dubbelt guld'] } },
  // 1.1 (2026-12-15): Frostfjällen. Samma prisnivåer som butiken redan har ($4.99 och $1.99).
  { sku: PFX + 'frostkarta', typ: 'NON_CONSUMABLE', usd: 4.99, bild: 'granskning-1.1.jpg', loc: {
    'en-US': ['Frostfell Expedition', 'Opens Frostfell now, with a Rune Skald'], sv: ['Frostfjällsexpeditionen', 'Öppnar Frostfjällen direkt, med runskald'] } },
  { sku: PFX + 'lyktpaket', typ: 'NON_CONSUMABLE', usd: 1.99, bild: 'granskning-1.1.jpg', loc: {
    'en-US': ['Lantern Pack', 'Starry banner, Snow Owl and 300 gold'], sv: ['Lyktpaketet', 'Stjärnfanan, snöuggla och 300 guld'] } },
];
// övriga språk: app/iap-<ASC-språk>.json { "<nyckel>": [namn, beskrivning] } (skrivs av spelsessionen med översättningarna)
const IAPDIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
for (const f of fs.readdirSync(IAPDIR).filter((f) => /^iap-.+\.json$/.test(f))) {
  const loc = f.slice(4, -5), J = JSON.parse(fs.readFileSync(path.join(IAPDIR, f), 'utf8'));
  for (const P of PRODUKTER) { const k = P.sku.slice(PFX.length); if (J[k]) P.loc[loc] = J[k]; }
}
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}
// Dawnkeep Heroes (2026-12-14): USA är basland och dollarpriset sätts exakt. Övriga länder räknas om av Apple;
// det svenska kronpriset visas för loggen.
async function prispunkt(id, usd) {
  const usa = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
  let bast = null;
  for (const p of usa) { const d = Math.abs(+p.attributes.customerPrice - usd); if (!bast || d < bast.d) bast = { p, d, usd: +p.attributes.customerPrice }; }
  if (!bast) throw new Error(`hittar ingen prisnivå i USA nära $${usd}`);
  if (bast.d > 0.001) throw new Error(`$${usd} finns inte som prisnivå i USA (närmast $${bast.usd})`);
  const eq = await call('GET', `/v1/inAppPurchasePricePoints/${bast.p.id}/equalizations?filter[territory]=SWE&limit=5`);
  bast.sek = +(eq.data?.[0]?.attributes?.customerPrice ?? NaN);
  return bast;
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node asc/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
if (cmd === 'not') {
  const text = process.argv[3];
  if (!text) throw new Error('ange texten: node asc/asc-iap.mjs not "…"');
  for (const iap of await befintliga()) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...(REVIEW ? { reviewNote: REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: USA som basland, exakt dollarpris
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const { p: pt, sek, usd } = await prispunkt(id, P.usd);
      console.log(`  pris: $${usd} i USA = ${sek} kr i Sverige`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    const PB = P.bild ? path.join(STORE, 'iap', P.bild) : BILD;
    if (fs.existsSync(PB)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, PB));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
