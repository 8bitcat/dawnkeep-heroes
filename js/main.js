// Dawnkeep Heroes – start, huvudloop och spelets flöde: lapp → grupp → resan → kistan → berättelsen → (notisfrågan,
// startgillet, betygsfrågan) i tur och ordning, aldrig mitt i ett val.
import { cv, ctx, resize, V } from './gfx.js';
import { initInput, begin, end } from './ui.js';
import { G, drawToast, say1 } from './app.js';
import { L } from './i18n.js';
import {
  S, isNew, persist, markDay, markSession, touch, bumpStreak, owns, today, ensureStart, refreshBoard, collect, partiesHome,
  partiesOut, useHorse, heroById, streakNow, topRegion, nick, skip, now, pending, setFestDates, festActive,
} from './state.js';
import { CLASSES, BARKS, ACHS, DAILY, FROST, QUESTS } from './data.js';
import { checkAch } from './mal.js';
import { gcStart, gcCheck } from './gamecenter.js';
import { drawScreen, productName } from './screens.js';
import * as ST from './state.js';
import { drawModal, drawTips, tipStep } from './modals.js';
import './strid.js';
import { unlock, music, play, miljo } from './sound.js';
import { startShop } from './shop.js';
import { startNotify, canAsk, tellServer } from './notify.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appupdate.js';
import { shareGame, loadMore } from './flerspel.js';
import { vanner } from './vanner.js';
import { VERSION, STATS_APP, SERVER } from './config.js';

try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
startaAppuppdatering();
const visaInfo = () => appinfo().then((i) => { G.appinfo = [i.app && `app ${i.app}`, i.vantar && `→ ${i.vantar}`].filter(Boolean).join(' '); }).catch(() => {});
visaInfo(); vidAppinfo(visaInfo);

G.screen = 'guild';
G.tellServer = () => tellServer();
G.invite = async () => {
  const k = vanner.kod();
  if (!k) { say1(L(['No connection to the server right now.', 'Ingen kontakt med servern just nu.']), 'bad'); return; }
  G.st8('bjud_in');
  await shareGame(k);
};
// låna ut en hjälte till kompisarna (en åt gången)
G.setLend = (id) => {
  S.lend = id || 0; persist();
  const h = id ? heroById(id) : null;
  vanner.lana(h ? { namn: h.name, klass: h.cls, niva: h.lvl } : null);
  if (h) { say1(L(['{0} is now on loan to your friends.', '{0} är nu utlånad till dina vänner.'], h.name)); G.st8('lana_ut'); }
};
G.onSent = () => { tipStep(2); G.st8(S.stats.quests ? 'skickad' : 'forsta_skickad'); play('depart'); };
// snabba hästar: en sparad häst används direkt, annars visas köpet
G.hurry = () => {
  if (!partiesOut().length) return;
  if (S.horses > 0) { if (useHorse()) { play('return'); say1(L(['The swift horses bring everyone home!', 'De snabba hästarna tar hem alla!'])); G.st8('hast_anvand'); } return; }
  G.show('horses');
};
// en grupp har kommit hem: kistan öppnas och berättelsen visas
G.openHome = (p) => {
  p = p || partiesHome()[0];
  if (!p) return;
  const first = !S.stats.quests;
  const e = collect(p);
  if (!e) return;
  if (G.modal === 'party') G.close();
  play('chest'); setTimeout(() => play(e.res === 'fail' ? 'fail' : 'success', 0.8), 350);
  if (e.ups.length) setTimeout(() => play('levelup'), 900);
  G.show('result', { e });
  if (first) { G.st8('intro_klar'); G.st8('forsta_vinst'); }
  G.st8(e.res === 'great' ? 'uppdrag_storartat' : e.res === 'ok' ? 'uppdrag_klart' : 'uppdrag_misslyckat');
  if (e.chainDone) G.st8('veckouppdrag_klart');
  if (e.curio) G.st8(e.curiosDone ? 'kuriosa_alla' : 'kuriosa');
  if (e.festN) G.st8('festlapp_' + Math.min(e.festN, 5));
  if (e.r === FROST) G.st8('frost_uppdrag');
  // en hjälte säger något i salen
  const h = heroById(e.heroes[0]);
  if (h && e.res !== 'fail') { const b = BARKS[h.cls]; G.nextBark = { id: h.id, cls: h.cls, msg: L(b[Math.floor(Math.random() * b.length)]) }; }
  // kompisens hjälte var med: tack till långivaren (10 % av guldet)
  if (p.guest && e.res !== 'fail') vanner.tack({ kod: p.guest.kod, guld: Math.round(e.gold * 0.1), klass: p.guest.klass, namn: nick() });
  const st = bumpStreak(); markDay();
  G.lastStreak = st;
  vanner.rapportera({ dag: today(), stjarnor: Math.min(9, S.stats.today.n), tips: 0, ledtradar: S.stats.quests, streak: st.n, rang: Math.min(99, Math.floor(S.rep / 10)) });
  tipStep(4);
};
G.onWatch = () => tipStep(3);
// efter berättelsen: notisfrågan, startgillet, betygsfrågan, svitens belöning
G.afterResult = (e) => {
  const st = G.lastStreak || {}; G.lastStreak = null;
  if (G.nextBark) { G.bark = { ...G.nextBark, t: G.t + 0.4 }; const cls = G.nextBark.cls; G.nextBark = null; setTimeout(() => play('bark_' + cls, 0.7), 400); }
  if (st.milestone) { play('gift'); G.show('reward', { icon: 'star', title: L(['{0} days in a row!', '{0} dagar i rad!'], st.milestone), body: L(['The guild has sent out a party {0} days running. The town is talking about you!', 'Gillet har skickat ut en grupp {0} dagar i rad. Hela staden pratar om er!'], st.milestone) }); G.st8('svit_' + st.milestone); }
  if (S.stats.quests === 1 && canAsk()) { G.show('notis'); return; }
  if (S.sessions >= 3 && S.hardWin && !owns('startgille') && !owns('guldnyckel') && !S.offer) { S.offer = now(); persist(); G.show('offer'); G.st8('startgille_visad'); G.st8('erbjudande_visat'); return; }
  if (e?.res === 'great' && S.stats.great >= 3) happyMoment('storartat', S.days.length);
  else if (e?.chainDone) happyMoment('vecka', S.days.length);
  else if (e?.curiosDone) happyMoment('kuriosa', S.days.length);
};
G.onBought = (k) => {
  const icon = { guldnyckel: 'key', askkarta: 'map', bord3: 'guild', startgille: 'gift', hastar: 'horse', frostkarta: 'snow', lyktpaket: 'lantern' }[k] || 'star';
  const extra = {
    guldnyckel: ['Every region is open and every chest gives double gold.', 'Alla områden är öppna och varje kista ger dubbelt guld.'],
    askkarta: ['The Ashpeaks are open, and Brannoc the smith has joined the guild.', 'Askbergen är öppna, och smeden Brannoc har gått med i gillet.'],
    bord3: ['A new table stands by the fire. One more party can go out at once.', 'Ett nytt bord står vid brasan. En grupp till kan vara ute samtidigt.'],
    startgille: ['500 gold, an archer and an extra table are yours.', '500 guld, en bågskytt och ett extra bord är dina.'],
    hastar: ['Tap the horse on a party that is out to bring everyone home.', 'Tryck på hästen vid en grupp som är ute så kommer alla hem.'],
    frostkarta: ['Frostfell is open, and Sigrun the Rune Skald has joined the guild.', 'Frostfjällen är öppna, och runskalden Sigrun har gått med i gillet.'],
    lyktpaket: ['The Starry Night banner hangs over the fire and a Snow Owl has moved in.', 'Fanan Stjärnnatten hänger över brasan och en snöuggla har flyttat in.'],
  }[k];
  G.show('reward', { icon, title: productName(k), body: L(['Thank you! Your purchase is ready.', 'Tack! Ditt köp är klart.']) + (extra ? ' ' + L(extra) : '') });
};
const REG_MUSIC = ['vale', 'mistwood', 'saltcoast', 'ashpeaks', 'frostfell'];
const musicFor = (s) => (s === 'map' ? REG_MUSIC[G.mapPage === 'frost' ? 4 : Math.max(0, Math.min(3, topRegion()))] : s === 'watch' ? REG_MUSIC[S.parties.find((p) => p.id === G.data?.id)?.q.r | 0] : 'hall');
// miljöljudet (BESLUT.md 2026-12-17): brasan i salen hela tiden, värdshuset under den när hjältar är hemma (fler
// hemma = högre), landsbygden i uppdragsvyn i Björnbärsdalen och branden under «En brasa som skenat».
const BRAND_QI = QUESTS.findIndex((q) => q[0][0] === 'A Bonfire Gone Wild');
function miljoFor(s) {
  if (s === 'guild') {
    const hemma = ST.homeHeroes().length;
    return { brasa: 1, tavern: hemma ? +(0.4 + 0.6 * Math.min(hemma, 6) / 6).toFixed(2) : 0 };
  }
  if (s === 'watch') {
    const q = S.parties.find((p) => p.id === G.data?.id)?.q;
    if (!q || (q.r | 0) !== 0) return {};
    return !q.chain && q.qi === BRAND_QI ? { brand: 1, landsbygd: 0.5 } : { landsbygd: 1 };
  }
  return {};
}
let miljoNu = '';
function miljoTick() { const m = miljoFor(G.screen), k = JSON.stringify(m); if (k !== miljoNu) { miljoNu = k; miljo(m); } }
G.onScreen = (s) => {
  music(musicFor(s));
  miljoTick();
  if (G.lastScreen === 'shop' && s !== 'shop' && !S.seen.shop11) { S.seen.shop11 = 1; persist(); }
  G.lastScreen = s;
  if (s === 'shop') G.st8('butik_oppnad');
  if (s === 'heroes') tipStep(5);
  if (s === 'map') { tipStep(6); G.st8('karta_oppnad'); }
  if (s === 'friends') G.st8('vanner_oppnad');
};
// tipset om lappen följer med när rutan öppnas
const show0 = G.show;
G.show = (m, d) => { show0(m, d); if (m === 'quest') tipStep(1); if (m === 'more') loadMore(); if (['daily', 'curios', 'decor', 'ach', 'fest', 'news'].includes(m)) G.st8('ruta_' + m); };
G.onMapPage = (pg) => { if (pg === 'frost') { if (!S.seen.frost) { S.seen.frost = 1; persist(); } G.st8('frost_kartsida'); music(REG_MUSIC[4]); } };

// 1.1: rutor och toast för det state.js och prestationerna har att säga (dagens uppgifter, nya prestationer)
let achT = 0;
function drainNews() {
  while (pending.length) {
    const n = pending.shift();
    if (n.t === 'daily') { play('coins'); say1(L(['Daily task done: {0} (+{1} gold)', 'Dagens uppgift klar: {0} (+{1} guld)'], L(DAILY[n.k].t), n.gold)); G.st8('daglig'); }
    if (n.t === 'dailyAll') { play('gift'); say1(L(['All three daily tasks done! +{0} gold and a potion', 'Alla tre dagens uppgifter klara! +{0} guld och en dryck'], n.gold)); G.st8('daglig_alla'); }
  }
  if (G.t - achT > 2) {
    achT = G.t;
    const got = checkAch();
    if (got.length === 1) { const a = ACHS.find((x) => x.id === got[0].id); play('levelup', 0.7); say1(L(['Achievement: {0} (+{1} gold)', 'Prestation: {0} (+{1} guld)'], L(a.n), got[0].gold)); }
    else if (got.length > 1) { play('levelup', 0.7); say1(L(['{0} achievements! +{1} gold', '{0} prestationer! +{1} guld'], got.length, got.reduce((t, g) => t + g.gold, 0))); }
    if (got.length) { got.forEach((g) => G.st8('prestation_' + g.id)); gcCheck(); }
  }
}
G.drainNews = drainNews;

// tackguld från kompisar som lånat min hjälte
async function thanks() {
  const t = await vanner.hamtaTack();
  if (!t || !(t.guld > 0)) return;
  S.gold += t.guld; persist();
  const who = (t.fran || []).map((f) => f.namn).filter(Boolean).slice(0, 2).join(', ');
  play('coins');
  say1(who ? L(['{0} sent {1} gold to thank you for your hero.', '{0} skickade {1} guld som tack för din hjälte.'], who, t.guld) : L(['Your friends sent {0} gold to thank you for your hero.', 'Dina vänner skickade {0} guld som tack för din hjälte.'], t.guld));
  G.st8('tack_mottaget');
}

// ---------- start ----------
let ready = false;
resize(); initInput(cv);
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
const firstTouch = () => { miljoNu = ''; miljoTick(); unlock(); if (ready) music(musicFor(G.screen)); window.removeEventListener('pointerdown', firstTouch); };
window.addEventListener('pointerdown', firstTouch);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { markSession(); markDay(); refreshBoard(); thanks(); } else { touch(); persist(); } });

function boot() {
  ready = true;
  ensureStart(); refreshBoard();
  markSession(); markDay();
  startShop((k) => { if (k) G.onBought(k); });
  startNotify((djup) => { if (G.modal !== 'result') G.go(djup === 'vanner' || djup === 'tack' ? 'friends' : 'guild'); if (djup === 'tack') thanks(); });
  if (isNew) G.st8('intro_start');
  // 1.1: «Nytt i Dawnkeep» en gång för den som spelat förut; nya spelare får guiden i stället
  if (S.news !== '1.1') { const old = S.stats.quests > 0; S.news = '1.1'; persist(); if (old) setTimeout(() => { if (!G.modal) G.show('news'); }, 900); }
  gcStart();
  // händelsens datum kan styras från servern (grundregel G4)
  fetch(SERVER + '/handelse', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setFestDates(j); }).catch(() => {});
  if (festActive()) G.st8('fest_aktiv');
  thanks();
  loadMore();
  // djuplänk dawnkeep://v/<kod> lägger till en kompis
  try {
    const App = window.Capacitor?.Plugins?.App;
    App?.addListener?.('appUrlOpen', async (e) => { const k = vanner.kodUrLank?.(e?.url || ''); if (!k) return; const res = await vanner.laggTill(k); if (res?.ok) { say1(L(['Friend added!', 'Kompis tillagd!'])); G.go('friends'); } });
  } catch { /* ok */ }
  void streakNow; void CLASSES;
}
boot();

let last = performance.now(), boardT = 0, miljoT = 0;
const FART = (() => { try { const f = Number(new URLSearchParams(location.search).get('fart')); return f > 0 && f <= 10 ? f : 1; } catch { return 1; } })();
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000) * (window.__fart || FART); last = t; G.t += dt;
  if (G.t - boardT > 5) { boardT = G.t; refreshBoard(); }
  if (G.t - miljoT > 1) { miljoT = G.t; miljoTick(); }
  ctx.imageSmoothingEnabled = false;
  begin();
  drainNews();
  drawScreen(ctx, G.modal ? 0 : dt);
  if (G.modal) drawModal(ctx);
  drawTips(ctx);
  drawToast(ctx);
  end();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// för proven (tools/*.mjs)
window.__sh = { G, S, V, ST, persist, skip, now, refreshBoard, get ready() { return ready; } };
