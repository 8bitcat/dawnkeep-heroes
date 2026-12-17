// Test av alla vägar mot den driftsatta servern (dawnkeep.8bitcat.io) eller en lokal (QM_SERVER=http://127.0.0.1:8787
// med `npx wrangler dev`). Skapar låtsasinstallationer, provar kontraktet och städar bort dem med /bort.
// Kompispushen torrkörs (inget skickas); en riktig push går till en påhittad pushkod, och Apple ska svara
// BadDeviceToken (= nyckeln och JWT:n godtas, koden är okänd).
// Testnyckeln läses ur C:/Users/palss/.secrets/dawnkeep-test.txt (eller QM_TEST_NYCKEL) och skrivs aldrig ut.
//   node server/test.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';

const URL_ = process.env.QM_SERVER || 'https://dawnkeep.8bitcat.io';
const nyckel = process.env.QM_TEST_NYCKEL || fs.readFileSync('C:/Users/palss/.secrets/dawnkeep-test.txt', 'utf8').trim();
const post = async (p, body) => { const r = await fetch(URL_ + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const get = async (p) => { const r = await fetch(URL_ + p); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };

const MIN = 60e3, H = 3600e3, DAG = 24 * H;
const nu = Date.now(), utcH = new Date(nu).getUTCHours(), idag = new Date(nu).toISOString().slice(0, 10);
const TZ_DAG = (utcH - 12) * 60;                       // klockan är 12 hos mottagaren
const TZ_NATT = (utcH - (utcH >= 11 ? 23 : 2)) * 60;    // klockan är 23 eller 02 hos mottagaren
const tok = () => crypto.randomBytes(32).toString('hex');
const alla = [];
const ny = async (namn, sprak, tz, token) => {
  const id = crypto.randomUUID(); alla.push(id);
  const r = await post('/reg', { id, namn, sprak, tz, ...(token ? { token } : {}), rang: 1, streak: 2 });
  return { id, namn, kod: r.kod, token };
};

try {
  // ---- grunden ----
  const rot = await fetch(URL_ + '/');
  check(rot.status === 200 && (await rot.text()).includes('Dawnkeep Heroes'), 'GET / svarar 200 med en rad text');
  const A = await ny('Foggy Owl', 'sv', TZ_DAG, tok());
  const B = await ny('Amber Fox', 'en', TZ_DAG, tok());
  const C = await ny('Quiet Heron', 'en', TZ_NATT, tok());
  const D = await ny('Dusty Badger', 'en', 'Europe/Stockholm');
  const E = await ny('Velvet Moth', 'sv', TZ_DAG, tok());
  check([A, B, C, D, E].every((x) => /^\d{6}$/.test(x.kod)), `/reg ger sexsiffriga koder (${[A, B, C, D, E].map((x) => x.kod).join(', ')})`);
  check(new Set([A, B, C, D, E].map((x) => x.kod)).size === 5, 'koderna är unika');
  check((await post('/reg', { id: A.id, namn: 'Foggy Owl', sprak: 'sv', tz: TZ_DAG })).kod === A.kod, '/reg igen: samma kod för samma id');
  check((await post('/reg', { id: 'x', namn: 'A' })).status === 400, '/reg med trasigt id nekas');
  check((await post('/reg', { id: A.id, token: 'xyz' })).status === 400, '/reg med trasig pushkod nekas');
  check((await post('/reg', { id: A.id, namn: '<b>Foggy</b> Owl!!' })).kod === A.kod, '/reg tvättar smeknamnet');

  // ---- kompisar ----
  const v1 = await post('/van', { id: A.id, kod: B.kod });
  check(v1.ok && v1.vanner.length === 1 && v1.vanner[0].kod === B.kod && v1.vanner[0].namn === 'Amber Fox', '/van: A lägger till B och får listan');
  const bl = await get(`/vanner?id=${B.id}`);
  check(bl.kod === B.kod && bl.vanner.length === 1 && bl.vanner[0].kod === A.kod, 'relationen är ömsesidig (B ser A)');
  check(bl.vanner[0].namn === 'bFoggyb Owl', `smeknamnet är tvättat («${bl.vanner[0].namn}»)`);
  await post('/reg', { id: A.id, namn: 'Foggy Owl' });
  const f1 = await post('/van', { id: A.id, kod: '000000' });
  check(f1.ok === false && f1.fel === 'kod', "/van med fel kod → { ok:false, fel:'kod' }");
  check((await post('/van', { id: A.id, kod: A.kod })).fel === 'egen', "/van med egen kod → fel:'egen'");
  check((await post('/van', { id: crypto.randomUUID(), kod: A.kod })).fel === 'id', "/van från okänt id → fel:'id'");
  check((await post('/van', { id: A.id, kod: C.kod })).ok && (await post('/van', { id: A.id, kod: D.kod })).ok, 'A lägger till C och D');
  check((await post('/van', { id: B.id, kod: E.kod })).ok, 'B lägger till E');
  check((await post('/van', { id: A.id, kod: B.kod })).vanner.length === 3, '/van två gånger ger ingen dubblett');
  const al = await get(`/vanner?id=${A.id}&dag=${idag}`);
  check(al.kod === A.kod && al.vanner.length === 3, 'GET /vanner: A har tre kompisar');
  const b0 = al.vanner.find((x) => x.kod === B.kod);
  check(b0 && b0.inne === true && b0.idag === null && b0.rang === 1 && b0.streak === 2, 'kompisraden: namn, rang, streak, idag = null, inne = true');
  check((await get('/vanner?id=kort')).status === 400, 'GET /vanner med trasigt id nekas');
  const ok0 = await get(`/vanner?id=${crypto.randomUUID()}`);
  check(ok0.kod === null && Array.isArray(ok0.vanner) && ok0.vanner.length === 0, 'GET /vanner med okänt id: tom lista');

  // ---- dagens hemkomna grupper + kompispush (torrkörd) ----
  check((await post('/dag', { id: A.id, dag: '2020-01-01', stjarnor: 3, tips: 0, ledtradar: 4 })).fel === 'dag', "/dag med fel datum → fel:'dag'");
  const d1 = await post('/dag', { id: A.id, dag: idag, stjarnor: 3, tips: 2, ledtradar: 7, streak: 5, rang: 2, nyckel, torr: true });
  const till = (d1.push || []).map((x) => x.kod);
  check(d1.ok && till.includes(B.kod), 'A får hem grupper i dag: B (vaken, har pushkod, ingen grupp hemma än) får push');
  check(!till.includes(C.kod), 'C får ingen push (tysta timmar 22–08 hos C)');
  check(!till.includes(D.kod), 'D får ingen push (ingen pushkod)');
  const tB = (d1.push || []).find((x) => x.kod === B.kod)?.text;
  check(tB === "Foggy Owl's guild brought 3 parties home today. Your quest board is waiting!", `engelsk text till B: «${tB}»`);
  const bl2 = await get(`/vanner?id=${B.id}&dag=${idag}`);
  const a2 = bl2.vanner.find((x) => x.kod === A.kod);
  check(a2 && a2.idag && a2.idag.stjarnor === 3 && a2.idag.tips === 2 && a2.idag.ledtradar === 7 && a2.idag.t > 0 && a2.streak === 5 && a2.rang === 2, 'B ser A:s grupper i dag (stjärnor, tips, ledtrådar, t) + streak och rang');
  const d2 = await post('/dag', { id: A.id, dag: idag, stjarnor: 1, tips: 0, ledtradar: 1, nyckel, torr: true });
  check(d2.ok && d2.push.length === 0, '/dag igen samma dag med lägre tal: ingen push');
  check((await get(`/vanner?id=${B.id}&dag=${idag}`)).vanner.find((x) => x.kod === A.kod).idag.stjarnor === 3, '… och talet sänks inte');
  const d2b = await post('/dag', { id: A.id, dag: idag, stjarnor: 5, tips: 2, ledtradar: 7, nyckel, torr: true });
  check(d2b.ok && d2b.push.length === 0 && (await get(`/vanner?id=${B.id}&dag=${idag}`)).vanner.find((x) => x.kod === A.kod).idag.stjarnor === 5, 'fler grupper hem samma dag: talet höjs till 5, ingen ny push');
  const d3 = await post('/dag', { id: E.id, dag: idag, stjarnor: 2, tips: 1, ledtradar: 3, nyckel, torr: true });
  check(d3.ok && d3.push.length === 0, 'E får också hem grupper: B får ingen andra kompispush samma dag');
  const d4 = await post('/dag', { id: B.id, dag: idag, stjarnor: 3, tips: 0, ledtradar: 5, nyckel, torr: true });
  check(d4.ok && d4.push.length === 0, 'B får hem grupper: A och E har redan grupper hemma i dag → ingen push');
  // svensk text: F (sv) är kompis med G; G rapporterar först 0 grupper (ingen push), sedan 1
  const F = await ny('Misty Wren', 'sv', TZ_DAG, tok());
  const G = await ny('Copper Hare', 'en', TZ_DAG);
  await post('/van', { id: G.id, kod: F.kod });
  const d5a = await post('/dag', { id: G.id, dag: idag, stjarnor: 0, tips: 0, ledtradar: 0, nyckel, torr: true });
  check(d5a.ok && d5a.push.length === 0, '0 grupper hemma: ingen kompispush');
  const d5 = await post('/dag', { id: G.id, dag: idag, stjarnor: 1, tips: 1, ledtradar: 2, nyckel, torr: true });
  check(d5.push?.[0]?.text === 'Copper Hares gille fick hem 1 grupp i dag. Din uppdragstavla väntar!', `svensk text till F: «${d5.push?.[0]?.text}»`);
  check((await post('/dag', { id: G.id, dag: idag, stjarnor: 3, tips: 1, ledtradar: 2 })).ok, '/dag utan testnyckel svarar { ok }');
  // tyska via sprak 'de-DE'
  const X = await ny('Rusty Lark', 'de-DE', TZ_DAG, tok());
  await post('/van', { id: X.id, kod: G.kod });
  const Y = await ny('Mossy Toad', 'en', TZ_DAG);
  await post('/van', { id: Y.id, kod: X.kod });
  const d6 = await post('/dag', { id: Y.id, dag: idag, stjarnor: 2, tips: 0, ledtradar: 0, nyckel, torr: true });
  check(d6.push?.[0]?.text === 'Die Gilde von Mossy Toad hat heute 2 Gruppen heimgebracht. Deine Auftragstafel wartet!', `sprak 'de-DE' → tysk text: «${d6.push?.[0]?.text}»`);

  // ---- låna ut en hjälte: /lana + lanad i /vanner ----
  check((await post('/lana', { id: A.id, hjalte: { namn: 'Sir Bramble', klass: 'knight', niva: 7 } })).ok, '/lana: A lånar ut riddaren Sir Bramble (nivå 7)');
  const la = (await get(`/vanner?id=${B.id}`)).vanner.find((x) => x.kod === A.kod)?.lanad;
  check(la && la.namn === 'Sir Bramble' && la.klass === 'knight' && la.niva === 7, `/vanner: B ser A:s utlånade hjälte (${JSON.stringify(la)})`);
  check((await get(`/vanner?id=${A.id}`)).vanner.find((x) => x.kod === B.kod)?.lanad === null, '/vanner: lanad = null för den som inte lånar ut');
  check((await post('/lana', { id: A.id, hjalte: { namn: 'Zed', klass: 'wizard', niva: 3 } })).fel === 'hjalte', "/lana med okänd klass → fel:'hjalte'");
  check((await post('/lana', { id: A.id, hjalte: { namn: 'Zed', klass: 'witch', niva: 51 } })).fel === 'hjalte', "/lana med nivå 51 → fel:'hjalte'");
  check((await post('/lana', { id: A.id, hjalte: { namn: '', klass: 'witch', niva: 3 } })).fel === 'hjalte', "/lana utan namn → fel:'hjalte'");
  check((await post('/lana', { id: crypto.randomUUID(), hjalte: null })).fel === 'id', "/lana från okänt id → fel:'id'");
  await post('/lana', { id: B.id, hjalte: { namn: 'Wilhelmina the Patient', klass: 'priest', niva: 50 } });
  const lb = (await get(`/vanner?id=${A.id}`)).vanner.find((x) => x.kod === B.kod)?.lanad;
  check(lb && lb.namn.length <= 16 && lb.namn === 'Wilhelmina the P' && lb.klass === 'priest' && lb.niva === 50, `långt hjältenamn kortas till 16 tecken («${lb?.namn}»)`);
  check((await post('/lana', { id: B.id, hjalte: null })).ok && (await get(`/vanner?id=${A.id}`)).vanner.find((x) => x.kod === B.kod)?.lanad === null, '/lana med null tar tillbaka hjälten');

  // ---- tackguld: /tack + /tack/hamta ----
  const t1 = await post('/tack', { id: B.id, kod: A.kod, guld: 120, klass: 'knight', namn: 'Sir Bramble', nyckel, torr: true });
  check(t1.ok && t1.guld === 120 && t1.push?.kod === A.kod, '/tack: B tackar A, A (vaken, pushkod) får push');
  check(t1.push?.text === 'Amber Fox gille lånade din riddare, och du fick 120 guld i tack.', `svensk tacktext till A: «${t1.push?.text}»`);
  check((await post('/tack', { id: B.id, kod: A.kod, guld: 50, klass: 'knight', namn: 'Sir Bramble', nyckel, torr: true })).fel === 'grans', "samma par inom en timme → fel:'grans'");
  check((await post('/tack', { id: G.id, kod: A.kod, guld: 50, klass: 'knight', nyckel, torr: true })).fel === 'van', "tack från någon som inte är vän → fel:'van'");
  check((await post('/tack', { id: A.id, kod: A.kod, guld: 50, klass: 'knight', nyckel, torr: true })).fel === 'egen', "tack till sig själv → fel:'egen'");
  check((await post('/tack', { id: B.id, kod: '000000', guld: 50, klass: 'knight', nyckel, torr: true })).fel === 'kod', "tack till okänd kod → fel:'kod'");
  check((await post('/tack', { id: B.id, kod: A.kod, guld: 50, klass: 'wizard', nyckel, torr: true })).fel === 'klass', "tack med okänd klass → fel:'klass'");
  const t2 = await post('/tack', { id: A.id, kod: C.kod, guld: 80, klass: 'thief', namn: 'Nib', nyckel, torr: true });
  check(t2.ok && t2.push === null, 'tack till C mitt i natten hos C: ingen push, men guldet sparas');
  const h1 = await post('/tack/hamta', { id: A.id });
  check(h1.guld === 120 && h1.fran?.length === 1 && h1.fran[0].namn === 'Amber Fox' && h1.fran[0].klass === 'knight' && h1.fran[0].guld === 120 && h1.fran[0].hjalte === 'Sir Bramble', `/tack/hamta: A får 120 guld från Amber Fox (${JSON.stringify(h1.fran)})`);
  const h2 = await post('/tack/hamta', { id: A.id });
  check(h2.guld === 0 && h2.fran.length === 0, '/tack/hamta igen: nollat');
  check((await post('/tack/hamta', { id: C.id })).guld === 80, 'C hämtar sina 80 guld (tackat under natten)');
  check((await post('/tack/hamta', { id: crypto.randomUUID() })).fel === 'id', "/tack/hamta från okänt id → fel:'id'");
  // långivaren L (en): kläm till 500, högst 10 tack per dygn
  const L = await ny('Gentle Stag', 'en', TZ_DAG, tok());
  const lantagare = await Promise.all(Array.from({ length: 11 }, (_, i) => ny(`Borrower ${i + 1}`, 'en', TZ_DAG)));
  for (const x of lantagare) await post('/van', { id: x.id, kod: L.kod });
  const tsvar = [];
  for (const x of lantagare) tsvar.push(await post('/tack', { id: x.id, kod: L.kod, guld: 999, klass: 'smith', namn: 'Ash', nyckel, torr: true }));
  check(tsvar[0].guld === 500, `guldet kläms till 500 (fick ${tsvar[0].guld})`);
  check(tsvar[0].push?.text === "Borrower 1's guild borrowed your Ember Smith, and you got 500 gold as thanks.", `engelsk tacktext: «${tsvar[0].push?.text}»`);
  check(tsvar.slice(0, 10).every((r) => r.ok) && tsvar[10].fel === 'grans', "tio tack per långivare och dygn, det elfte → fel:'grans'");
  const hL = await post('/tack/hamta', { id: L.id });
  check(hL.guld === 5000 && hL.fran.length === 10 && hL.fran[0].namn === 'Borrower 1', `L hämtar 5000 guld från 10 vänner`);

  // ---- alla 15 språk har texter ----
  const SPRAKEN = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
  const tx = await Promise.all(SPRAKEN.map((s) => post('/test/texter', { nyckel, sprak: s })));
  check(tx.every((r, i) => r.sprak === SPRAKEN[i] && r.van.length === 3 && r.tack.length === 6 && r.tillbaka && Object.keys(r.klass).length === 6 && !/undefined/.test(JSON.stringify(r))), 'pushtexter och klassnamn finns på alla 15 språk');
  check(new Set(tx.map((r) => r.tillbaka)).size === 15, 'kom tillbaka-texten är översatt på alla 15 språk');
  check(new Set(tx.map((r) => r.nyvarld)).size === 15 && tx.every((r) => r.nyvarld && r.nyvarld.length <= 178), 'Frostfjällen-texten är översatt på alla 15 språk (och kort)');
  for (const r of tx) console.log(`     ${r.sprak}: ${r.nyvarld}`);
  check((await post('/test/texter', { nyckel, sprak: 'ja' })).sprak === 'en' && (await post('/test/texter', { nyckel, sprak: 'nn-NO' })).sprak === 'nb', 'okänt språk → en, nn/no → nb');
  const fr = await post('/test/texter', { nyckel, sprak: 'fr' });
  check(fr.tack[0].startsWith("La guilde d'Ella a emprunté"), `franska: «d'Ella» («${fr.tack[0]}»)`);
  const larm = (await post('/test/larm', { nyckel })).larm;
  check(larm > Date.now() - MIN && larm <= Date.now() + H + MIN, `hubbens larm (kom tillbaka-rundan) är satt inom en timme (${larm ? new Date(larm).toISOString() : larm})`);
  for (const r of tx) console.log(`     ${r.sprak}: ${r.tack[0]}`);

  // ---- ta bort en kompis ----
  check((await post('/van/bort', { id: A.id, kod: B.kod })).ok, '/van/bort svarar ok');
  check(!(await get(`/vanner?id=${A.id}`)).vanner.some((x) => x.kod === B.kod) && !(await get(`/vanner?id=${B.id}`)).vanner.some((x) => x.kod === A.kod), '… och relationen är borta åt båda håll');

  // ---- högst 30 kompisar ----
  const M = await ny('Crowded Raven', 'en', TZ_DAG);
  const manga = await Promise.all(Array.from({ length: 31 }, (_, i) => ny('Extra Rook', 'en', TZ_DAG)));
  let sista = null;
  for (const x of manga) sista = await post('/van', { id: x.id, kod: M.kod });
  check(sista.ok === false && sista.fel === 'full' && (await get(`/vanner?id=${M.id}`)).vanner.length === 30, "den 31:a kompisen nekas (fel:'full'), listan har 30");

  // ---- kom tillbaka-push (torrkörning av larmets plan, bara testkoderna) ----
  // F (pushkod, klockan 12 hos F nu) hörs inte av. Planen provas vid 17:30 hos F efter 3, 7 och 14 dagar.
  const kl1730 = (dagar) => { const t = new Date(nu + dagar * DAG); t.setUTCHours(0, 30, 0, 0); return t.getTime() + ((17 + TZ_DAG / 60 + 24) % 24) * H + DAG; };
  const koder = [F.kod, G.kod];
  const plan = async (vid) => (await post('/test/tillbaka', { nyckel, nu: vid, koder })).plan || [];
  check((await plan(nu + H)).length === 0, 'nyss sedd: ingen kom tillbaka-push');
  check((await plan(kl1730(3) + 5 * H)).length === 0, 'efter 3 dagar men 22:30 hos mottagaren: ingen push');
  const p3 = await plan(kl1730(3));
  check(p3.length === 1 && p3[0].kod === F.kod && p3[0].steg === 1 && p3[0].text === 'Nya lappar sitter på uppdragstavlan, och din riddare har somnat i salen. Kom tillbaka!', `efter 3 dagar, 17:30: en push till F på svenska («${p3[0]?.text}»)`);
  check((await plan(kl1730(4))).length === 0, 'dagen efter: ingen ny push');
  const p7 = await plan(kl1730(7));
  check(p7.length === 1 && p7[0].kod === F.kod && p7[0].steg === 2, 'efter 7 dagar: den andra pushen');
  check((await plan(kl1730(11))).length === 0, 'dag 11: ingen push');
  const p14 = await plan(kl1730(14));
  check(p14.length === 1 && p14[0].kod === F.kod && p14[0].steg === 3, 'efter 14 dagar: den tredje (sista) pushen');
  check((await plan(kl1730(18))).length === 0 && (await plan(kl1730(30))).length === 0, 'sedan tyst (dag 18 och dag 30)');
  check((await post('/test/tillbaka', { nyckel: 'fel', nu, koder })).status === 403, 'fel testnyckel nekas');
  await post('/reg', { id: F.id });
  const pN = await plan(kl1730(3));
  check(pN.length === 1 && pN[0].kod === F.kod && pN[0].steg === 1, 'ett besök nollställer räknaren (3-dagarspushen kan gå igen)');

  // ---- «Frostfjällen har öppnat» (1.1): en gång till den som inte spelat på 3 dagar ----
  const nyv = async (vid) => (await post('/test/nyvarld', { nyckel, nu: vid, koder })).plan || [];
  check((await nyv(nu + H)).length === 0, 'Frostfjällen: nyss sedd får ingen push');
  check((await nyv(kl1730(4) + 5 * H)).length === 0, 'Frostfjällen: efter 3 dagar men 22:30 hos mottagaren: ingen push');
  const n3 = await nyv(kl1730(4));
  check(n3.length === 1 && n3[0].kod === F.kod && n3[0].text === 'En ny värld är öppen! Frostfjällen väntar bortom norra passet, och Frostlyktefesten har börjat.', `Frostfjällen: efter 3 dagar en push till F på svenska («${n3[0]?.text}»)`);
  check((await nyv(kl1730(5))).length === 0, 'Frostfjällen: bara en gång');
  await post('/reg', { id: F.id });
  check((await nyv(kl1730(4))).length === 0, 'Frostfjällen: inte heller efter ett nytt besök');
  check((await post('/test/nyvarld', { nyckel: 'fel', nu, koder })).status === 403, 'Frostfjällen: fel testnyckel nekas');

  // ---- händelsen (Frostlyktefesten) ----
  const hr = await fetch(URL_ + '/handelse', { headers: { origin: 'capacitor://localhost' } }), hj = await hr.json().catch(() => ({}));
  check(hr.status === 200 && hj.id === 'lyktfest-2026' && /^\d{4}-\d{2}-\d{2}$/.test(hj.start) && /^\d{4}-\d{2}-\d{2}$/.test(hj.end) && hj.start <= hj.end, `GET /handelse: ${JSON.stringify(hj)}`);
  check(hr.headers.get('access-control-allow-origin') === 'capacitor://localhost', 'GET /handelse: CORS för appen');

  // ---- APNs på riktigt (påhittad pushkod) ----
  const a = (await post('/test/skicka', { nyckel, token: tok() })).apple || {};
  check(a.status === 400 && a.reason === 'BadDeviceToken', `Apple godtar nyckeln och JWT:n (svar ${a.status} ${a.reason})`);

  // ---- landningssidan och CORS ----
  const ls = await fetch(`${URL_}/v/${A.kod}`), html = await ls.text();
  check(ls.status === 200 && html.includes(`dawnkeep://v/${A.kod}`) && html.includes('Open Dawnkeep Heroes') && html.includes('https://apps.apple.com/app/id0000000000'), 'GET /v/<kod>: landningssida med knappen och App Store-länken');
  check((await fetch(`${URL_}/v/abc`)).status === 404, 'GET /v/<trasig kod> → 404');
  const o1 = await fetch(URL_ + '/reg', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost', 'access-control-request-method': 'POST' } });
  check(o1.headers.get('access-control-allow-origin') === 'capacitor://localhost', 'CORS: capacitor://localhost släpps in');
  const o2 = await fetch(`${URL_}/vanner?id=${A.id}`, { headers: { origin: 'https://dawnkeep.8bitcat.io' } });
  check(o2.headers.get('access-control-allow-origin') === 'https://dawnkeep.8bitcat.io', 'CORS: https://dawnkeep.8bitcat.io släpps in');
  const o3 = await fetch(`${URL_}/vanner?id=${A.id}`, { headers: { origin: 'https://exempel.se' } });
  check(!o3.headers.get('access-control-allow-origin'), 'CORS: annan avsändare släpps inte in');
  check((await post('/finnsinte', { id: A.id })).status === 404, 'okänd adress → 404');
} catch (e) { check(false, 'testet kraschade: ' + (e?.stack || e)); }

// ---- städning ----
const st = await Promise.all(alla.map((id) => post('/bort', { id })));
check(st.every((r) => r.ok), `städat: ${alla.length} låtsasinstallationer borttagna`);
const kvar = await Promise.all(alla.slice(0, 5).map((id) => get(`/vanner?id=${id}`)));
check(kvar.every((r) => r.kod === null), '… och de finns inte kvar');
console.log(fel ? `SERVERTEST UNDERKÄNT (${fel})` : 'SERVERTEST GODKÄNT');
process.exit(fel ? 1 : 0);
