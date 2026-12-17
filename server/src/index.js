// Dawnkeep Heroes – servern (Cloudflare Worker + en SQLite-Durable Object, gratisnivån, ingen cron).
// Kompisar via sexsiffrig kod, dagens hemkomna grupper, låna ut en hjälte till en vän (tackguld), kompispush,
// tackpush och kom tillbaka-push. Inget konto, ingen inloggning. Hela kontraktet står i README.md. Kort:
//   POST /reg        {id, namn, sprak, tz, token?, rang?, streak?}             → {kod}
//   POST /van        {id, kod}                                                → {ok, vanner} | {ok:false, fel:'kod'|'egen'|'full'|'id'}
//   POST /van/bort   {id, kod}                                                → {ok}
//   GET  /vanner?id=&dag=                                                    → {kod, vanner:[{kod, namn, rang, streak, idag, inne, lanad}]}
//   POST /dag        {id, dag, stjarnor, tips, ledtradar, streak, rang}       → {ok}   (+ push till kompisarna)
//   POST /lana       {id, hjalte: {namn, klass, niva} | null}                 → {ok}   (spelarens utlånade hjälte)
//   POST /tack       {id, kod, guld, klass, namn}                             → {ok}   (+ push till långivaren)
//   POST /tack/hamta {id}                                                     → {guld, fran:[{namn, klass, guld, hjalte, t}]}
//   POST /bort       {id}                                                     → {ok}   (tar bort allt om installationen)
//   GET  /v/<kod>    landningssida för en delad kompislänk          GET /   → en rad text
//   GET  /handelse   → {id, start, end}  (spelets händelse; HANDELSE_ID/HANDELSE_START/HANDELSE_END byter datumen)
//   POST /test/skicka {nyckel, token} · /test/tillbaka {nyckel, nu, koder:[]} · /test/nyvarld {nyckel, nu, koder:[]}
//        · /test/texter {nyckel, sprak} · /test/larm {nyckel}  (bara med TEST_NYCKEL)
// Kom tillbaka-pushen körs av hubbens larm (alarm) varje timme – kontots fem gratis cron-triggers är slut. I samma varv
// går «Frostfjällen har öppnat» (nyvarld) en gång till den som inte spelat på 3 dagar, först när App Store visar 1.1.
// Lagras: id, kod, smeknamn, språk, tidszon, pushkod, rang, streak, dagens resultat, utlånad hjälte, tackguld och
// när appen senast hördes av. Hemligheter: APNS_KEY (Apples .p8), TEST_NYCKEL. Variabler: TEAM_ID, APNS_KEY_ID, TOPIC.
import { DurableObject } from 'cloudflare:workers';

const APP_ID = '0000000000'; // App Store-id (Apple ID för Dawnkeep Heroes i ASC)
const APPSTORE = `https://apps.apple.com/app/id${APP_ID}`;
const TILLATNA = new Set(['capacitor://localhost', 'https://dawnkeep.8bitcat.io']);
const LOKALT = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // utveckling i webbläsaren
function cors(req) {
  const o = req.headers.get('origin') || '';
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (TILLATNA.has(o) || LOKALT.test(o)) h['access-control-allow-origin'] = o;
  return h;
}

const ID_RE = /^[0-9A-Za-z-]{16,64}$/;
const KOD_RE = /^[0-9]{6}$/;
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const DAG_RE = /^\d{4}-\d{2}-\d{2}$/;
const MIN = 60e3, H = 3600e3, DAG = 24 * H;
const MAX_VANNER = 30, INNE = 5 * MIN;
const TB = [3 * DAG, 7 * DAG, 14 * DAG], GLOM = 180 * DAG; // kom tillbaka efter 3, 7 och 14 dagar, sedan tyst
const PER_VARV = 40;          // gratisnivån: högst 50 utgående anrop per körning
const TACK_MAX = 500, TACK_PER_DYGN = 10, TACK_PAR = H; // tackguld: kläm, högst 10/långivare/dygn, 1/par/timme

// ---------- språk och texter (15 språk; okänt → en) ----------
const SPRAK = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
function sprakRen(v) {
  const s = String(v ?? '').toLowerCase().replace('_', '-').split('-')[0];
  if (s === 'no' || s === 'nn') return 'nb';
  if (s === 'in') return 'id';
  return SPRAK.includes(s) ? s : 'en';
}
const KLASSER = ['knight', 'witch', 'thief', 'archer', 'priest', 'smith'];
// klassnamnen, som de står mitt i en mening
const KLASS = {
  en: { knight: 'Knight', witch: 'Witch', thief: 'Thief', archer: 'Archer', priest: 'Tide Priest', smith: 'Ember Smith' },
  sv: { knight: 'riddare', witch: 'häxa', thief: 'tjuv', archer: 'bågskytt', priest: 'tidvattenspräst', smith: 'glödsmed' },
  de: { knight: 'Ritter', witch: 'Hexe', thief: 'Dieb', archer: 'Bogenschütze', priest: 'Gezeitenpriester', smith: 'Glutschmied' },
  fr: { knight: 'chevalier', witch: 'sorcière', thief: 'voleur', archer: 'archer', priest: 'prêtre des marées', smith: 'forgeron des braises' },
  es: { knight: 'caballero', witch: 'bruja', thief: 'ladrón', archer: 'arquero', priest: 'sacerdote de las mareas', smith: 'herrero de brasas' },
  it: { knight: 'cavaliere', witch: 'strega', thief: 'ladro', archer: 'arciere', priest: 'sacerdote delle maree', smith: 'fabbro delle braci' },
  pt: { knight: 'cavaleiro', witch: 'bruxa', thief: 'ladrão', archer: 'arqueiro', priest: 'sacerdote das marés', smith: 'ferreiro das brasas' },
  nl: { knight: 'ridder', witch: 'heks', thief: 'dief', archer: 'boogschutter', priest: 'getijdenpriester', smith: 'gloedsmid' },
  da: { knight: 'ridder', witch: 'heks', thief: 'tyv', archer: 'bueskytte', priest: 'tidevandspræst', smith: 'glødsmed' },
  nb: { knight: 'ridder', witch: 'heks', thief: 'tyv', archer: 'bueskytter', priest: 'tidevannsprest', smith: 'glødsmed' },
  fi: { knight: 'ritari', witch: 'noita', thief: 'varas', archer: 'jousiampuja', priest: 'vuorovesipappi', smith: 'hiillosseppä' },
  pl: { knight: 'rycerz', witch: 'wiedźma', thief: 'złodziej', archer: 'łucznik', priest: 'kapłan pływów', smith: 'kowal żaru' },
  tr: { knight: 'şövalye', witch: 'cadı', thief: 'hırsız', archer: 'okçu', priest: 'gelgit rahibi', smith: 'kor demircisi' },
  id: { knight: 'ksatria', witch: 'penyihir', thief: 'pencuri', archer: 'pemanah', priest: 'pendeta pasang surut', smith: 'pandai besi bara' },
  ms: { knight: 'kesatria', witch: 'ahli sihir', thief: 'pencuri', archer: 'pemanah', priest: 'paderi pasang surut', smith: 'tukang besi bara' },
};
// «din <klass>» som objekt, där grammatiken kräver egen böjning (övriga språk använder KLASS rakt in)
const DIN = {
  de: { knight: 'deinen Ritter', witch: 'deine Hexe', thief: 'deinen Dieb', archer: 'deinen Bogenschützen', priest: 'deinen Gezeitenpriester', smith: 'deinen Glutschmied' },
  fr: { knight: 'ton chevalier', witch: 'ta sorcière', thief: 'ton voleur', archer: 'ton archer', priest: 'ton prêtre des marées', smith: 'ton forgeron des braises' },
  it: { knight: 'il tuo cavaliere', witch: 'la tua strega', thief: 'il tuo ladro', archer: 'il tuo arciere', priest: 'il tuo sacerdote delle maree', smith: 'il tuo fabbro delle braci' },
  pt: { knight: 'seu cavaleiro', witch: 'sua bruxa', thief: 'seu ladrão', archer: 'seu arqueiro', priest: 'seu sacerdote das marés', smith: 'seu ferreiro das brasas' },
  nb: { knight: 'ridderen din', witch: 'heksa di', thief: 'tyven din', archer: 'bueskytteren din', priest: 'tidevannspresten din', smith: 'glødsmeden din' },
  fi: { knight: 'ritarisi', witch: 'noitasi', thief: 'varkaasi', archer: 'jousiampujasi', priest: 'vuorovesipappisi', smith: 'hiillosseppäsi' },
  pl: { knight: 'twojego rycerza', witch: 'twoją wiedźmę', thief: 'twojego złodzieja', archer: 'twojego łucznika', priest: 'twojego kapłana pływów', smith: 'twojego kowala żaru' },
  tr: { knight: 'şövalyeni', witch: 'cadını', thief: 'hırsızını', archer: 'okçunu', priest: 'gelgit rahibini', smith: 'kor demircini' },
};
// genitiv i svenska och danska: «Ellas», «Mats» / «Mats'»
const gen = (n, apo) => (/[sxz]$/i.test(n) ? n + apo : n + 's');
// franska: «de Mia» men «d'Ella»
const deFr = (n) => (/^[aeiouyhàâéèêëîïôûü]/i.test(n) ? `d'${n}` : `de ${n}`);
const plPl = (k, a, b, c) => (k === 1 ? a : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 12 || k % 100 > 14) ? b : c);

const TITEL = 'Dawnkeep Heroes';
const TEXT = {
  // kompispush: {namn}s gille fick hem {k} grupper i dag
  van: {
    en: (n, k) => `${n}'s guild brought ${k} ${k === 1 ? 'party' : 'parties'} home today. Your quest board is waiting!`,
    sv: (n, k) => `${gen(n, '')} gille fick hem ${k} ${k === 1 ? 'grupp' : 'grupper'} i dag. Din uppdragstavla väntar!`,
    de: (n, k) => `Die Gilde von ${n} hat heute ${k} ${k === 1 ? 'Gruppe' : 'Gruppen'} heimgebracht. Deine Auftragstafel wartet!`,
    fr: (n, k) => `La guilde ${deFr(n)} a ramené ${k} ${k === 1 ? 'groupe' : 'groupes'} aujourd'hui. Ton tableau des quêtes t'attend !`,
    es: (n, k) => `El gremio de ${n} trajo hoy ${k} ${k === 1 ? 'grupo' : 'grupos'} a casa. ¡Tu tablón de misiones te espera!`,
    it: (n, k) => `La gilda di ${n} ha riportato a casa ${k} ${k === 1 ? 'squadra' : 'squadre'} oggi. La tua bacheca delle missioni ti aspetta!`,
    pt: (n, k) => `A guilda de ${n} trouxe ${k} ${k === 1 ? 'grupo' : 'grupos'} para casa hoje. Seu quadro de missões está esperando!`,
    nl: (n, k) => `Het gilde van ${n} bracht vandaag ${k} ${k === 1 ? 'groep' : 'groepen'} thuis. Je opdrachtenbord wacht!`,
    da: (n, k) => `${gen(n, "'")} laug fik ${k} ${k === 1 ? 'gruppe' : 'grupper'} hjem i dag. Din opgavetavle venter!`,
    nb: (n, k) => `Lauget til ${n} fikk hjem ${k} ${k === 1 ? 'gruppe' : 'grupper'} i dag. Oppdragstavla di venter!`,
    fi: (n, k) => `Pelaajan ${n} kilta toi tänään kotiin ${k} ${k === 1 ? 'seurueen' : 'seuruetta'}. Tehtävätaulusi odottaa!`,
    pl: (n, k) => `Gildia gracza ${n} sprowadziła dziś do domu ${k} ${plPl(k, 'drużynę', 'drużyny', 'drużyn')}. Twoja tablica zleceń czeka!`,
    tr: (n, k) => `${n} adlı oyuncunun loncası bugün ${k} grubu eve getirdi. Görev panon seni bekliyor!`,
    id: (n, k) => `Serikat ${n} membawa pulang ${k} kelompok hari ini. Papan misimu menunggu!`,
    ms: (n, k) => `Persatuan ${n} membawa pulang ${k} kumpulan hari ini. Papan misi anda sedang menanti!`,
  },
  // tackpush till långivaren: {låntagare}s gille lånade din {klass}, och du fick {guld} guld i tack
  tack: {
    en: (n, k, g) => `${n}'s guild borrowed your ${KLASS.en[k]}, and you got ${g} gold as thanks.`,
    sv: (n, k, g) => `${gen(n, '')} gille lånade din ${KLASS.sv[k]}, och du fick ${g} guld i tack.`,
    de: (n, k, g) => `Die Gilde von ${n} hat ${DIN.de[k]} ausgeliehen, und du bekommst ${g} Gold als Dank.`,
    fr: (n, k, g) => `La guilde ${deFr(n)} a emprunté ${DIN.fr[k]}, et tu as reçu ${g} pièces d'or en remerciement.`,
    es: (n, k, g) => `El gremio de ${n} tomó prestado a tu ${KLASS.es[k]} y recibiste ${g} monedas de oro como agradecimiento.`,
    it: (n, k, g) => `La gilda di ${n} ha preso in prestito ${DIN.it[k]} e hai ricevuto ${g} monete d'oro come ringraziamento.`,
    pt: (n, k, g) => `A guilda de ${n} pegou emprestado ${DIN.pt[k]} e você recebeu ${g} moedas de ouro como agradecimento.`,
    nl: (n, k, g) => `Het gilde van ${n} leende je ${KLASS.nl[k]}, en je kreeg ${g} goud als dank.`,
    da: (n, k, g) => `${gen(n, "'")} laug lånte din ${KLASS.da[k]}, og du fik ${g} guld som tak.`,
    nb: (n, k, g) => `Lauget til ${n} lånte ${DIN.nb[k]}, og du fikk ${g} gull som takk.`,
    fi: (n, k, g) => `Pelaajan ${n} kilta lainasi ${DIN.fi[k]}, ja sait ${g} kultaa kiitokseksi.`,
    pl: (n, k, g) => `Gildia gracza ${n} pożyczyła ${DIN.pl[k]}, a ty dostajesz ${g} ${plPl(g, 'sztukę', 'sztuki', 'sztuk')} złota w podziękowaniu.`,
    tr: (n, k, g) => `${n} adlı oyuncunun loncası ${DIN.tr[k]} ödünç aldı ve teşekkür olarak ${g} altın kazandın.`,
    id: (n, k, g) => `Serikat ${n} meminjam ${KLASS.id[k]}mu, dan kamu mendapat ${g} emas sebagai tanda terima kasih.`,
    ms: (n, k, g) => `Persatuan ${n} meminjam ${KLASS.ms[k]} anda, dan anda menerima ${g} emas sebagai tanda terima kasih.`,
  },
  // kom tillbaka (efter 3, 7 och 14 dagar utan spel)
  tillbaka: {
    en: () => 'New notes are pinned to the quest board, and your knight is asleep in the hall. Come back!',
    sv: () => 'Nya lappar sitter på uppdragstavlan, och din riddare har somnat i salen. Kom tillbaka!',
    de: () => 'Neue Zettel hängen an der Auftragstafel, und dein Ritter schläft in der Halle. Komm zurück!',
    fr: () => 'De nouvelles notes sont épinglées au tableau des quêtes, et ton chevalier dort dans la grande salle. Reviens vite !',
    es: () => 'Hay notas nuevas en el tablón de misiones y tu caballero se ha dormido en el salón. ¡Vuelve!',
    it: () => 'Ci sono nuovi biglietti sulla bacheca delle missioni e il tuo cavaliere dorme nella sala. Torna da noi!',
    pt: () => 'Há novos bilhetes no quadro de missões, e seu cavaleiro adormeceu no salão. Volte logo!',
    nl: () => 'Er hangen nieuwe briefjes op het opdrachtenbord, en je ridder slaapt in de zaal. Kom terug!',
    da: () => 'Der hænger nye sedler på opgavetavlen, og din ridder sover i hallen. Kom tilbage!',
    nb: () => 'Det henger nye lapper på oppdragstavla, og ridderen din sover i hallen. Kom tilbake!',
    fi: () => 'Tehtävätaululla on uusia lappuja, ja ritarisi nukkuu salissa. Tule takaisin!',
    pl: () => 'Na tablicy zleceń wiszą nowe kartki, a twój rycerz zasnął w sali. Wróć do nas!',
    tr: () => 'Görev panosuna yeni notlar asıldı ve şövalyen salonda uyuyor. Geri dön!',
    id: () => 'Ada catatan baru di papan misi, dan ksatriamu tertidur di aula. Ayo kembali!',
    ms: () => 'Ada nota baharu di papan misi, dan kesatria anda tertidur di dewan. Kembalilah!',
  },
  // utbyggnaden 1.1 (Frostfjällen + Frostlyktefesten): en gång till spelare som slutat, när 1.1 ligger i App Store.
  // Ortnamnen som i asc/asc-gamecenter.mjs.
  nyvarld: {
    en: () => 'A new world is open! Frostfell waits beyond the northern pass, and the Frost Lantern Festival has begun.',
    sv: () => 'En ny värld är öppen! Frostfjällen väntar bortom norra passet, och Frostlyktefesten har börjat.',
    de: () => 'Eine neue Welt ist offen! Die Frostberge warten hinter dem Nordpass, und das Frostlaternenfest hat begonnen.',
    fr: () => 'Un nouveau monde est ouvert ! Les Monts Givrés t\'attendent au-delà du col du nord, et la Fête des lanternes de givre a commencé.',
    es: () => '¡Un nuevo mundo está abierto! Los Montes Helados te esperan más allá del paso del norte, y ha empezado el Festival de los Faroles de Escarcha.',
    it: () => 'Un nuovo mondo è aperto! Montebrina ti aspetta oltre il passo del nord, ed è iniziata la Festa delle Lanterne di Brina.',
    pt: () => 'Um novo mundo está aberto! Os Montes Gelados esperam por você além do passo do norte, e o Festival das Lanternas de Gelo começou.',
    nl: () => 'Een nieuwe wereld is open! De Vorstbergen wachten achter de noordelijke pas, en het Vorstlantaarnfeest is begonnen.',
    da: () => 'En ny verden er åben! Frostfjeldene venter bag det nordlige pas, og Frostlygtefesten er begyndt.',
    nb: () => 'En ny verden er åpen! Frostfjellene venter bortenfor nordpasset, og Frostlyktefesten har begynt.',
    fi: () => 'Uusi maailma on auki! Hallatunturit odottavat pohjoisen solan takana, ja Hallalyhtyjuhla on alkanut.',
    pl: () => 'Nowy świat jest otwarty! Mroźne Szczyty czekają za północną przełęczą, a Festiwal Mroźnych Latarni już się zaczął.',
    tr: () => 'Yeni bir dünya açıldı! Ayaz Dağları kuzey geçidinin ötesinde seni bekliyor ve Ayaz Fenerleri Şenliği başladı.',
    id: () => 'Dunia baru telah terbuka! Pegunungan Beku menanti di balik celah utara, dan Festival Lentera Beku telah dimulai.',
    ms: () => 'Dunia baharu telah dibuka! Banjaran Beku menanti di sebalik laluan utara, dan Pesta Tanglung Beku telah bermula.',
  },
};
// «Ny värld öppen»-pushen går ut först när App Store visar version NY_VARLD eller senare (kollas högst var 6:e timme)
const NY_VARLD = '1.1';
let butik = { t: 0, ute: false };
const verNr = (v) => String(v || '0').split('.').map((x) => +x || 0);
const minst = (v, m) => { const a = verNr(v), b = verNr(m); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return true; };
async function nyVarldUte(nu, env) {
  if (env?.NY_VARLD_NU === '1') return true;   // bara för proven (wrangler dev)
  if (butik.ute || nu - butik.t < 6 * H) return butik.ute;
  butik.t = nu;
  try { const j = await (await fetch(`https://itunes.apple.com/lookup?id=${APP_ID}&country=us`)).json(); butik.ute = minst(j?.results?.[0]?.version, NY_VARLD); } catch { /* försök igen senare */ }
  return butik.ute;
}
// spelets händelse (Frostlyktefesten): datumen kan bytas utan appbygge med HANDELSE_ID/HANDELSE_START/HANDELSE_END
const HANDELSE = { id: 'lyktfest-2026', start: '2026-12-20', end: '2027-01-10' };
const datumOk = (s) => DAG_RE.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
function handelse(env) {
  const id = String(env?.HANDELSE_ID || ''), start = String(env?.HANDELSE_START || ''), end = String(env?.HANDELSE_END || '');
  const h = {
    id: /^[0-9A-Za-z-]{1,40}$/.test(id) ? id : HANDELSE.id,
    start: datumOk(start) ? start : HANDELSE.start,
    end: datumOk(end) ? end : HANDELSE.end,
  };
  return h.start <= h.end ? h : { ...HANDELSE };
}
const text =(typ, sprak, ...a) => (TEXT[typ][sprak] || TEXT[typ].en)(...a);

// ---------- tvätt av indata ----------
const heltal = (v, min, max) => Math.max(min, Math.min(max, Math.round(+v || 0)));
const namnRen = (v, max = 24) => String(v ?? '').replace(/[^\p{L}\p{N} '.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
function rangRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return heltal(v, 0, 9999);
  if (typeof v === 'string') return namnRen(v) || null;
  return null;
}
// hjälten som lånas ut: {namn ≤ 16, klass ur KLASSER, niva 1–50} – annars null
function hjalteRen(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
  const namn = namnRen(h.namn, 16), klass = String(h.klass || ''), niva = Math.round(+h.niva);
  if (!namn || !KLASSER.includes(klass) || !Number.isFinite(niva) || niva < 1 || niva > 50) return null;
  return { namn, klass, niva };
}
// tz: IANA-namn («Europe/Stockholm») eller Date.getTimezoneOffset() i minuter (UTC − lokal)
function tzRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return String(heltal(v, -840, 720));
  const s = String(v ?? '');
  if (s.length <= 40 && /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(s)) {
    try { new Intl.DateTimeFormat('en-CA', { timeZone: s }); return s; } catch { /* okänd zon */ }
  }
  return '0';
}
// mottagarens lokala timme och datum
function lokal(nu, tz) {
  if (!/^-?\d+$/.test(tz || '')) {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(nu));
      const g = (t) => p.find((x) => x.type === t).value;
      return { h: +g('hour') % 24, dag: `${g('year')}-${g('month')}-${g('day')}` };
    } catch { tz = '0'; }
  }
  const d = new Date(nu - +tz * 60000);
  return { h: d.getUTCHours(), dag: d.toISOString().slice(0, 10) };
}
const tyst = (nu, tz) => { const h = lokal(nu, tz).h; return h < 8 || h >= 22; }; // tysta timmar 22–08 hos mottagaren
// dagen följer spelarens kalenderdag: godta UTC-dagen ± 1
const dagOk = (dag, nu) => DAG_RE.test(dag) && [-1, 0, 1].some((k) => new Date(nu + k * DAG).toISOString().slice(0, 10) === dag);

// ---------- APNs (samma upplägg som School Tycoon och Earn Your Time) ----------
let jwt = null, jwtT = 0;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function apnsJwt(env) {
  const s = Math.floor(Date.now() / 1000);
  if (jwt && s - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), k = enc({ iss: env.TEAM_ID, iat: s });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${h}.${k}`));
  jwt = `${h}.${k}.${b64u(sig)}`; jwtT = s;
  return jwt;
}
const DJUP = { van: 'dagens', tillbaka: 'dagens', tack: 'tack', nyvarld: 'dagens' }; // appen öppnar gillet för allt utom tack/vanner
async function skickaPush(env, token, body, typ) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen APNS_KEY' };
  try {
    const r = await fetch(`https://api.push.apple.com/3/device/${token}`, {
      method: 'POST',
      headers: {
        authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC, 'apns-push-type': 'alert', 'apns-priority': '5',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 6 * 3600), 'apns-collapse-id': typ, 'content-type': 'application/json',
      },
      body: JSON.stringify({ aps: { alert: { title: TITEL, body }, sound: 'default' }, djup: DJUP[typ] || 'dagens', typ }),
    });
    if (r.status === 200) return { status: 200 };
    const f = await r.json().catch(() => ({}));
    return { status: r.status, reason: f.reason || '' };
  } catch (e) { return { status: 0, reason: String(e) }; }
}
const borta = (r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '');

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'));

// kompispush: listan kommer från hubben (som redan bokfört «en per mottagare och dag»)
async function kompisPush(env, namn, antal, lista) {
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('van', p.sprak, namn, antal), 'van')));
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hubOf(env).glomToken(bort);
}
async function tackPush(env, p) {
  const r = await skickaPush(env, p.token, text('tack', p.sprak, p.namn, p.klass, p.guld), 'tack');
  if (borta(r)) await hubOf(env).glomToken([p.token]);
}
// kom tillbaka-push (hubbens larm, varje timme): efter 3, 7 och 14 dagar utan besök, sedan tyst
async function tillbaka(env, nu, hub = hubOf(env)) {
  await hub.rensa(nu);
  const lista = await hub.plan(nu, null);
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('tillbaka', p.sprak), 'tillbaka')));
  await hub.tbKlart(lista.filter((p, i) => res[i].status === 200).map((p) => ({ kod: p.kod, steg: p.steg })), nu);
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  // Frostfjällen har öppnat (1.1): en push till dem som inte spelat på 3 dagar (högst en gång per spelare, inom gratisnivåns anrop)
  const plats = PER_VARV - lista.length - 1;
  if (plats > 0 && await nyVarldUte(nu, env)) {
    const ny = (await hub.planNy(nu)).filter((p) => !lista.some((q) => q.kod === p.kod)).slice(0, plats);
    const r2 = await Promise.all(ny.map((p) => skickaPush(env, p.token, text('nyvarld', p.sprak), 'nyvarld')));
    await hub.nvKlart(ny.filter((p, i) => r2[i].status === 200 || borta(r2[i])).map((p) => p.kod));
    bort.push(...ny.filter((p, i) => borta(r2[i])).map((p) => p.token));
  }
  if (bort.length) await hub.glomToken(bort);
}

function landning(kod) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="apple-itunes-app" content="app-id=${APP_ID}"><meta name="robots" content="noindex"><title>Dawnkeep Heroes</title>
<style>html,body{height:100%;margin:0}body{background:#2a1d2e;color:#efd9a7;font:17px/1.5 Georgia,'Times New Roman',serif;display:flex;align-items:center;justify-content:center;text-align:center}
main{padding:32px 24px;max-width:360px}h1{font-size:28px;margin:0 0 8px;letter-spacing:.5px}p{margin:0 0 20px;color:#d8c49a}
.kod{font:700 34px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;color:#d9532b;margin:0 0 28px}
a.knapp{display:block;background:#d9532b;color:#fff8ec;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;margin:0 0 18px}
a.lank{color:#4f9d9a;font-size:15px}</style></head><body><main>
<h1>Dawnkeep Heroes</h1><p>A friend wants you at the adventurers' guild in Dawnkeep. Lend each other heroes and share the loot!</p>
<div class="kod">${kod}</div>
<a class="knapp" href="dawnkeep://v/${kod}">Open Dawnkeep Heroes</a>
<a class="lank" href="${APPSTORE}">Don't have the game? Get it on the App Store</a>
</main></body></html>`;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), C = cors(req), sok = url.pathname.replace(/\/+$/, '') || '/';
    const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...C } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: C });
    const hub = hubOf(env), nu = Date.now();

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (sok === '/') return new Response('Dawnkeep Heroes – the quest board is open.\n', { headers: { 'content-type': 'text/plain; charset=utf-8', ...C } });
      if (sok.startsWith('/v/')) {
        const kod = sok.slice(3);
        if (!KOD_RE.test(kod)) return new Response('Not found\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        return new Response(landning(kod), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
      }
      if (sok === '/handelse') return svar(handelse(env));
      if (sok === '/vanner') {
        const id = url.searchParams.get('id') || '', dag = url.searchParams.get('dag') || '';
        if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id', kod: null, vanner: [] }, 400);
        return svar(await hub.vanner(id, dagOk(dag, nu) ? dag : null, nu));
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }
    if (req.method !== 'POST') return svar({ ok: false, fel: 'metod' }, 405);

    let d;
    try { const t = await req.text(); if (t.length > 4000) return svar({ ok: false, fel: 'för stort' }, 413); d = JSON.parse(t); } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'trasig JSON' }, 400);
    const test = !!env.TEST_NYCKEL && typeof d.nyckel === 'string' && d.nyckel === env.TEST_NYCKEL;

    if (sok.startsWith('/test/')) {
      if (!test) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      if (sok === '/test/skicka') {
        const tok = String(d.token || '');
        if (!TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        return svar({ ok: true, apple: await skickaPush(env, tok, text('tillbaka', sprakRen(d.sprak)), 'tillbaka') });
      }
      // torrkörning av larmets plan vid tiden `nu`, bara för de uppräknade testkoderna (skickar inget, men bokför)
      if (sok === '/test/tillbaka') {
        const koder = (Array.isArray(d.koder) ? d.koder : []).map(String).filter((k) => KOD_RE.test(k));
        const vid = +d.nu || nu, lista = koder.length ? await hub.plan(vid, koder) : [];
        await hub.tbKlart(lista.map((p) => ({ kod: p.kod, steg: p.steg })), vid);
        return svar({ ok: true, plan: lista.map((p) => ({ kod: p.kod, steg: p.steg, text: text('tillbaka', p.sprak) })) });
      }
      // torrkörning av «Frostfjällen har öppnat» för testkoderna (skickar inget, men bokför)
      if (sok === '/test/nyvarld') {
        const koder = (Array.isArray(d.koder) ? d.koder : []).map(String).filter((k) => KOD_RE.test(k));
        const vid = +d.nu || nu, lista = koder.length ? await hub.planNy(vid, koder) : [];
        await hub.nvKlart(lista.map((p) => p.kod));
        return svar({ ok: true, plan: lista.map((p) => ({ kod: p.kod, text: text('nyvarld', p.sprak) })) });
      }
      // när hubbens larm (kom tillbaka-rundan) går nästa gång (ms, eller null)
      if (sok === '/test/larm') return svar({ ok: true, larm: await hub.larm() });
      // alla pushtexter och klassnamn på ett språk (för att granska översättningarna)
      if (sok === '/test/texter') {
        const s = sprakRen(d.sprak);
        return svar({ ok: true, sprak: s, van: [1, 2, 5].map((k) => text('van', s, 'Ella', k)), tack: KLASSER.map((k) => text('tack', s, 'Ella', k, 120)), tillbaka: text('tillbaka', s), nyvarld: text('nyvarld', s), klass: KLASS[s] });
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }

    const id = String(d.id || '');
    if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id' }, 400);

    if (sok === '/reg') {
      const p = {
        namn: d.namn == null ? null : namnRen(d.namn) || null,
        sprak: d.sprak == null ? null : sprakRen(d.sprak),
        tz: d.tz == null ? null : tzRen(d.tz),
        rang: d.rang == null ? null : rangRen(d.rang),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999),
      };
      // token: utelämnad = oförändrad, null/'' = notiserna avstängda, annars APNs-koden
      if ('token' in d) {
        const tok = String(d.token || '');
        if (tok && !TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        p.token = tok ? tok.toLowerCase() : '';
      }
      return svar(await hub.reg(id, p, nu));
    }
    if (sok === '/van' || sok === '/van/bort') {
      const kod = String(d.kod ?? '').replace(/\D/g, '');
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      return svar(sok === '/van' ? await hub.van(id, kod, nu) : await hub.vanBort(id, kod, nu));
    }
    if (sok === '/dag') {
      const dag = String(d.dag || '');
      if (!dagOk(dag, nu)) return svar({ ok: false, fel: 'dag' });
      const p = {
        dag, stjarnor: heltal(d.stjarnor, 0, 9), tips: heltal(d.tips, 0, 99), ledtradar: heltal(d.ledtradar, 0, 99),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999), rang: d.rang == null ? null : rangRen(d.rang),
      };
      const r = await hub.dag(id, p, nu);
      if (!r.ok) return svar(r);
      if (test && d.torr) return svar({ ok: true, push: r.push.map((x) => ({ kod: x.kod, text: text('van', x.sprak, r.namn, r.stjarnor) })) });
      if (r.push.length) ctx.waitUntil(kompisPush(env, r.namn, r.stjarnor, r.push));
      return svar({ ok: true });
    }
    if (sok === '/lana') {
      const h = d.hjalte == null ? null : hjalteRen(d.hjalte);
      if (d.hjalte != null && !h) return svar({ ok: false, fel: 'hjalte' });
      return svar(await hub.lana(id, h, nu));
    }
    if (sok === '/tack') {
      const kod = String(d.kod ?? '').replace(/\D/g, '');
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      const klass = String(d.klass || '');
      if (!KLASSER.includes(klass)) return svar({ ok: false, fel: 'klass' });
      const p = { kod, klass, guld: heltal(d.guld, 0, TACK_MAX), hjalte: namnRen(d.namn, 16) || null };
      const r = await hub.tack(id, p, nu);
      if (!r.ok) return svar(r);
      if (test && d.torr) return svar({ ok: true, guld: p.guld, push: r.push ? { kod, text: text('tack', r.push.sprak, r.push.namn, klass, p.guld) } : null });
      if (r.push) ctx.waitUntil(tackPush(env, { ...r.push, klass, guld: p.guld }));
      return svar({ ok: true });
    }
    if (sok === '/tack/hamta') return svar(await hub.tackHamta(id, nu));
    if (sok === '/bort') return svar(await hub.bort(id));
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
};

// ---------- Hubben: allt i en SQLite-Durable Object ----------
// spelare  id (installationens uuid), kod (sex siffror), namn, sprak, tz, token, rang, streak,
//          sedd (ms, senast hörd), dag + stjarnor/tips/ledtradar/dag_t (dagens resultat),
//          vpush (lokalt datum för senaste kompispush), tb (0–3 = skickade kom tillbaka-push), tb_t,
//          lan_namn/lan_klass/lan_niva (hjälten som är utlånad till vännerna)
// vanner   (a, b) = två koder, en rad åt varje håll
// tack     till (långivarens kod), fran (låntagarens kod), namn (låntagarens smeknamn), klass, hjalte, guld, t, hamtad
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spelare (id TEXT PRIMARY KEY, kod TEXT NOT NULL UNIQUE, namn TEXT NOT NULL, sprak TEXT NOT NULL, tz TEXT NOT NULL,
        token TEXT, rang, streak INTEGER NOT NULL DEFAULT 0, sedd INTEGER NOT NULL, dag TEXT, stjarnor INTEGER, tips INTEGER, ledtradar INTEGER, dag_t INTEGER,
        vpush TEXT, tb INTEGER NOT NULL DEFAULT 0, tb_t INTEGER, lan_namn TEXT, lan_klass TEXT, lan_niva INTEGER);
      CREATE INDEX IF NOT EXISTS spelare_sedd ON spelare (sedd);
      CREATE INDEX IF NOT EXISTS spelare_token ON spelare (token);
      CREATE TABLE IF NOT EXISTS vanner (a TEXT NOT NULL, b TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS tack (nr INTEGER PRIMARY KEY AUTOINCREMENT, till TEXT NOT NULL, fran TEXT NOT NULL, namn TEXT NOT NULL,
        klass TEXT NOT NULL, hjalte TEXT, guld INTEGER NOT NULL, t INTEGER NOT NULL, hamtad INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS tack_till ON tack (till, t);`);
    // nv = 1 när «Frostfjällen har öppnat» skickats (1.1)
    try { this.sql.exec('ALTER TABLE spelare ADD COLUMN nv INTEGER NOT NULL DEFAULT 0'); } catch { /* finns redan */ }
  }
  rader(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  rad(q, ...a) { return this.rader(q, ...a)[0] || null; }
  // larmet ersätter cron: väcks varje timme så länge det finns spelare (sätts av /reg)
  async vacka() { if ((await this.ctx.storage.getAlarm()) == null) await this.ctx.storage.setAlarm(Date.now() + H); }
  async larm() { return await this.ctx.storage.getAlarm(); }
  async alarm() {
    const nu = Date.now();
    try { await tillbaka(this.env, nu, this); } finally {
      if (this.rad('SELECT COUNT(*) AS n FROM spelare').n > 0) await this.ctx.storage.setAlarm(nu + H);
    }
  }
  // den som anropar: slår upp raden och noterar besöket (nollställer kom tillbaka-räknaren)
  jag(id, nu) {
    const r = this.rad('SELECT * FROM spelare WHERE id = ?', id);
    if (r && (nu - r.sedd > MIN || r.tb)) this.sql.exec('UPDATE spelare SET sedd = ?, tb = 0, tb_t = NULL WHERE id = ?', nu, id);
    return r;
  }
  nyKod() {
    const b = new Uint32Array(1);
    for (let i = 0; i < 200; i++) {
      crypto.getRandomValues(b);
      const k = String(100000 + (b[0] % 900000));
      if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', k)) return k;
    }
    throw new Error('inga lediga koder');
  }
  async reg(id, p, nu) {
    let r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (!r) {
      r = { kod: this.nyKod() };
      this.sql.exec('INSERT INTO spelare (id, kod, namn, sprak, tz, rang, streak, sedd) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        id, r.kod, p.namn || 'Scribe', p.sprak || 'en', p.tz || '0', p.rang, p.streak || 0, nu);
    } else {
      this.sql.exec(`UPDATE spelare SET namn = COALESCE(?, namn), sprak = COALESCE(?, sprak), tz = COALESCE(?, tz), rang = COALESCE(?, rang),
        streak = COALESCE(?, streak), sedd = ?, tb = 0, tb_t = NULL WHERE id = ?`, p.namn, p.sprak, p.tz, p.rang, p.streak, nu, id);
    }
    if (p.token !== undefined) {
      if (p.token) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ? AND id <> ?', p.token, id); // en telefon = en spelare
      this.sql.exec('UPDATE spelare SET token = ? WHERE id = ?', p.token || null, id);
    }
    await this.vacka();
    return { kod: r.kod };
  }
  antal(kod) { return this.rad('SELECT COUNT(*) AS n FROM vanner WHERE a = ?', kod).n; }
  lista(kod, dag, nu) {
    return this.rader(`SELECT s.kod, s.namn, s.rang, s.streak, s.dag, s.stjarnor, s.tips, s.ledtradar, s.dag_t, s.sedd, s.lan_namn, s.lan_klass, s.lan_niva
      FROM vanner v JOIN spelare s ON s.kod = v.b WHERE v.a = ? ORDER BY v.t`, kod).map((s) => ({
      kod: s.kod, namn: s.namn, rang: s.rang ?? null, streak: s.streak,
      idag: s.dag && s.dag === dag ? { stjarnor: s.stjarnor, tips: s.tips, ledtradar: s.ledtradar, t: s.dag_t } : null,
      inne: nu - s.sedd < INNE,
      lanad: s.lan_klass ? { namn: s.lan_namn, klass: s.lan_klass, niva: s.lan_niva } : null,
    }));
  }
  vanner(id, dag, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', kod: null, vanner: [] };
    return { kod: jag.kod, vanner: this.lista(jag.kod, dag || lokal(nu, jag.tz).dag, nu) };
  }
  van(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (kod === jag.kod) return { ok: false, fel: 'egen' };
    if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', kod)) return { ok: false, fel: 'kod' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, kod)) {
      if (this.antal(jag.kod) >= MAX_VANNER || this.antal(kod) >= MAX_VANNER) return { ok: false, fel: 'full' };
      this.sql.exec('INSERT OR IGNORE INTO vanner (a, b, t) VALUES (?, ?, ?), (?, ?, ?)', jag.kod, kod, nu, kod, jag.kod, nu);
    }
    return { ok: true, vanner: this.lista(jag.kod, lokal(nu, jag.tz).dag, nu) };
  }
  vanBort(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('DELETE FROM vanner WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', jag.kod, kod, kod, jag.kod);
    return { ok: true };
  }
  // dagens resultat: antalet hemkomna grupper växer under dagen, så värdena höjs men sänks aldrig samma dag.
  // Kompispush går första gången i dag som minst en grupp har kommit hem.
  dag(id, p, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET streak = COALESCE(?, streak), rang = COALESCE(?, rang) WHERE id = ?', p.streak, p.rang, id);
    const inget = (s) => ({ ok: true, namn: jag.namn, stjarnor: s, push: [] });
    if (jag.dag && p.dag < jag.dag) return inget(p.stjarnor);           // gammal dag: bara streak och rang
    const sammaDag = jag.dag === p.dag, fore = sammaDag ? jag.stjarnor || 0 : 0;
    const s = Math.max(fore, p.stjarnor);
    if (sammaDag) {
      if (s === fore && p.tips <= (jag.tips || 0) && p.ledtradar <= (jag.ledtradar || 0)) return inget(s);
      this.sql.exec('UPDATE spelare SET stjarnor = ?, tips = MAX(tips, ?), ledtradar = MAX(ledtradar, ?), dag_t = ? WHERE id = ?', s, p.tips, p.ledtradar, nu, id);
    } else {
      this.sql.exec('UPDATE spelare SET dag = ?, stjarnor = ?, tips = ?, ledtradar = ?, dag_t = ? WHERE id = ?', p.dag, s, p.tips, p.ledtradar, nu, id);
    }
    if (fore > 0 || s < 1) return inget(s);
    const push = [];
    for (const f of this.rader(`SELECT s.id, s.kod, s.token, s.sprak, s.tz, s.dag, s.stjarnor, s.vpush FROM vanner v JOIN spelare s ON s.kod = v.b
      WHERE v.a = ? AND s.token IS NOT NULL`, jag.kod)) {
      if (f.dag && f.dag >= p.dag && f.stjarnor > 0) continue; // har redan fått hem en grupp i dag
      const l = lokal(nu, f.tz);
      if (l.h < 8 || l.h >= 22) continue;             // tysta timmar 22–08 hos mottagaren
      if (f.vpush === l.dag) continue;                // högst en kompispush per mottagare och dag
      this.sql.exec('UPDATE spelare SET vpush = ? WHERE id = ?', l.dag, f.id);
      push.push({ kod: f.kod, token: f.token, sprak: f.sprak });
    }
    return { ok: true, namn: jag.namn, stjarnor: s, push };
  }
  // hjälten som spelaren lånar ut till vännerna (null = ingen)
  lana(id, h, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET lan_namn = ?, lan_klass = ?, lan_niva = ? WHERE id = ?', h?.namn ?? null, h?.klass ?? null, h?.niva ?? null, id);
    return { ok: true };
  }
  // låntagaren (id) tackar vännen med `kod`: tackguldet väntar hos långivaren tills /tack/hamta
  tack(id, p, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (p.kod === jag.kod) return { ok: false, fel: 'egen' };
    const till = this.rad('SELECT id, kod, token, sprak, tz FROM spelare WHERE kod = ?', p.kod);
    if (!till) return { ok: false, fel: 'kod' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, p.kod)) return { ok: false, fel: 'van' };
    if (this.rad('SELECT 1 AS x FROM tack WHERE till = ? AND fran = ? AND t > ?', p.kod, jag.kod, nu - TACK_PAR)) return { ok: false, fel: 'grans' };
    if (this.rad('SELECT COUNT(*) AS n FROM tack WHERE till = ? AND t > ?', p.kod, nu - DAG).n >= TACK_PER_DYGN) return { ok: false, fel: 'grans' };
    this.sql.exec('INSERT INTO tack (till, fran, namn, klass, hjalte, guld, t) VALUES (?, ?, ?, ?, ?, ?, ?)', p.kod, jag.kod, jag.namn, p.klass, p.hjalte, p.guld, nu);
    const push = till.token && !tyst(nu, till.tz) ? { token: till.token, sprak: till.sprak, namn: jag.namn } : null;
    return { ok: true, push };
  }
  tackHamta(id, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', guld: 0, fran: [] };
    const fran = this.rader('SELECT nr, namn, klass, hjalte, guld, t FROM tack WHERE till = ? AND hamtad = 0 ORDER BY nr', jag.kod);
    if (fran.length) this.sql.exec('UPDATE tack SET hamtad = 1 WHERE till = ? AND hamtad = 0 AND nr <= ?', jag.kod, fran[fran.length - 1].nr);
    return { guld: fran.reduce((a, r) => a + r.guld, 0), fran: fran.map((r) => ({ namn: r.namn, klass: r.klass, guld: r.guld, hjalte: r.hjalte, t: r.t })) };
  }
  bort(id) {
    const r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (r) {
      this.sql.exec('DELETE FROM vanner WHERE a = ? OR b = ?', r.kod, r.kod);
      this.sql.exec('DELETE FROM tack WHERE till = ? OR fran = ?', r.kod, r.kod);
      this.sql.exec('DELETE FROM spelare WHERE id = ?', id);
    }
    return { ok: true };
  }
  glomToken(tokens) { for (const t of tokens) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ?', t); }
  // installationer som varit tysta i ett halvår glöms helt; hämtat tack äldre än två dygn behövs inte för gränserna
  rensa(nu) {
    this.sql.exec('DELETE FROM vanner WHERE a IN (SELECT kod FROM spelare WHERE sedd < ?) OR b IN (SELECT kod FROM spelare WHERE sedd < ?)', nu - GLOM, nu - GLOM);
    this.sql.exec('DELETE FROM tack WHERE till IN (SELECT kod FROM spelare WHERE sedd < ?) OR fran IN (SELECT kod FROM spelare WHERE sedd < ?)', nu - GLOM, nu - GLOM);
    this.sql.exec('DELETE FROM spelare WHERE sedd < ?', nu - GLOM);
    this.sql.exec('DELETE FROM tack WHERE hamtad = 1 AND t < ?', nu - 2 * DAG);
  }
  // kom tillbaka: steg 1 efter 3 dagar utan besök, steg 2 efter 7, steg 3 efter 14, sedan tyst.
  // Bara 17–20 i mottagarens egen tid och minst 3 dagar mellan två.
  plan(nu, bara) {
    return this.rader(`SELECT kod, token, sprak, tz, sedd, tb FROM spelare WHERE token IS NOT NULL AND tb < 3 AND sedd < ?
      AND (tb_t IS NULL OR tb_t < ?) ORDER BY sedd LIMIT 2000`, nu - TB[0], nu - TB[0])
      .filter((r) => !bara || bara.includes(r.kod))
      .map((r) => { const ald = nu - r.sedd; return { kod: r.kod, token: r.token, sprak: r.sprak, tz: r.tz, steg: ald >= TB[2] ? 3 : ald >= TB[1] ? 2 : 1, tb: r.tb }; })
      .filter((r) => r.steg > r.tb)
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  // «Frostfjällen har öppnat»: spelare som inte varit inne på 3 dagar (men inom 60), en gång, 17–20 i egen tid
  planNy(nu, bara) {
    return this.rader('SELECT kod, token, sprak, tz FROM spelare WHERE token IS NOT NULL AND nv = 0 AND sedd < ? AND sedd > ? ORDER BY sedd DESC LIMIT 2000', nu - TB[0], nu - 60 * DAG)
      .filter((r) => !bara || bara.includes(r.kod))
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  nvKlart(koder) { for (const k of koder) this.sql.exec('UPDATE spelare SET nv = 1 WHERE kod = ?', k); }
  tbKlart(lista, nu) { for (const p of lista) this.sql.exec('UPDATE spelare SET tb = ?, tb_t = ? WHERE kod = ?', p.steg, nu, p.kod); }
}
