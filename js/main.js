// Dawnkeep Heroes – start, huvudloop och spelets flöde: borgen → förberedelse → striden → segern → (notisfrågan,
// startpaketet, betygsfrågan) i tur och ordning, aldrig mitt i ett val.
import { cv, ctx, resize, frameSetup, V } from './gfx.js';
import { initInput, begin, end } from './ui.js';
import { G, drawToast, say1 } from './app.js';
import { L } from './i18n.js';
import {
  S, isNew, persist, markDay, markSession, touch, bumpStreak, owns, today, ensureStart, refreshBoard, applyYard, heroById,
  streakNow, topRegion, totalStars, skip, now, pending,
} from './state.js';
import * as ST from './state.js';
import { REGIONS, DAILY } from './data.js';
import { drawScreen, productName } from './screens.js';
import { drawModal, drawTips, tipStep } from './modals.js';
import { BT } from './battle.js';
import { unlock, music, play } from './sound.js';
import { startShop } from './shop.js';
import { startNotify, canAsk, tellServer } from './notify.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appupdate.js';
import { shareGame, loadMore } from './flerspel.js';
import { vanner } from './vanner.js';
import { VERSION, STATS_APP } from './config.js';

try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
startaAppuppdatering();
const visaInfo = () => appinfo().then((i) => { G.appinfo = [i.app && `app ${i.app}`, i.vantar && `→ ${i.vantar}`].filter(Boolean).join(' '); }).catch(() => {});
visaInfo(); vidAppinfo(visaInfo);

G.screen = 'keep';
G.tellServer = () => tellServer();
G.invite = async () => {
  const k = vanner.kod();
  if (!k) { say1(L(['No connection to the server right now.', 'Ingen kontakt med servern just nu.']), 'bad'); return; }
  G.st8('bjud_in');
  await shareGame(k);
};
const report = () => vanner.rapportera({ dag: today(), stjarnor: Math.min(99, S.stats.today.d === today() ? S.stats.today.n : 0), tips: 0, ledtradar: S.stats.wins, streak: streakNow(), rang: totalStars() });

// ---------- striden ----------
G.onAct = (a, u) => { if (a.kind === 'skill' && a.id === 'attack') tipStep(4); if (a.kind === 'burst') G.st8('dawnburst'); void u; };
G.onSkillsOpen = () => { if (BT.actor?.cls === 'mage') tipStep(5); };
G.onSkill = () => tipStep(6);
G.onWin = (res) => {
  const first = !S.firstWinSeen;
  play('coins', 0.7);
  if (res.r.ups.length) setTimeout(() => play('levelup'), 700);
  G.show('result', {});
  if (first) { S.firstWinSeen = true; persist(); G.st8('forsta_vinst'); }
  G.st8(res.q.kind === 'bounty' ? 'jakt_vunnen' : 'strid_vunnen');
  if (res.q.kind === 'story') { G.st8(`uppdrag_${res.q.r + 1}_${res.q.i + 1}`); if (res.q.boss && res.r.first) G.st8('boss_' + (res.q.r + 1)); }
  if (res.stars === 3) G.st8('tre_stjarnor');
  if (res.r.newHero) G.st8('ny_hjalte');
  const st = bumpStreak(); markDay(); G.lastStreak = st;
  tipStep(6);
  report();
};
// efter segerrutan: notisfrågan, startpaketet, betygsfrågan, sviten
G.afterWin = (res) => {
  const st = G.lastStreak || {}; G.lastStreak = null;
  if (st.milestone) { play('levelup'); G.show('reward', { icon: 'star', title: L(['{0} days in a row!', '{0} dagar i rad!'], st.milestone), body: L(['You have won a quest {0} days running. The whole town sings about Dawnkeep!', 'Du har vunnit ett uppdrag {0} dagar i rad. Hela staden sjunger om Dawnkeep!'], st.milestone) }); G.st8('svit_' + st.milestone); }
  if (S.stats.wins === 1 && canAsk()) { G.show('notis'); return; }
  // startpaketet: en gång, från tredje sessionen, efter en seger, i 72 timmar
  if (S.sessions >= 3 && !owns('starter') && !owns('crown') && !S.offer) { S.offer = now(); persist(); G.show('offer'); G.st8('startpaket_visat'); G.st8('erbjudande_visat'); return; }
  if (res?.q?.boss && res.r.first) happyMoment('boss', S.days.length);
  else if (res?.stars === 3 && S.stats.threeStar >= 5) happyMoment('tre', S.days.length);
};
G.onBought = (k) => {
  const extra = {
    crown: ['Aurelia has joined, the Starter Pack is yours, gold is doubled and every hero wears Dawn armor.', 'Aurelia har flyttat in, startpaketet är ditt, guldet är dubblat och alla hjältar bär gryningsrustning.'],
    treasury: ['Every battle and the Treasury now give double gold.', 'Varje strid och skattkammaren ger nu dubbelt guld.'],
    sunlancer: ['Aurelia the Sunlancer has moved into the keep. Put her in your party!', 'Sollansiären Aurelia har flyttat in i borgen. Ta med henne i gruppen!'],
    starter: ['1,500 gold, 5 Dawn Feathers and Sunsteel weapons are yours.', '1 500 guld, 5 gryningsfjädrar och solstålsvapen är dina.'],
    feathers: ['5 Dawn Feathers are in your pack.', '5 gryningsfjädrar ligger i packningen.'],
  }[k];
  const icon = { crown: 'crown', treasury: 'chest', sunlancer: 'sun', starter: 'gift', feathers: 'feather' }[k] || 'star';
  if (G.modal === 'defeat') return;   // fjädern används direkt i nederlagsrutan
  G.show('reward', { icon, title: productName(k), body: L(['Thank you! Your purchase is ready.', 'Tack! Ditt köp är klart.']) + (extra ? ' ' + L(extra) : '') });
};

// ---------- musik ----------
const REG_MUSIC = ['meadow', 'forest', 'crypt', 'ember', 'dusk'];
const musicFor = (s) => (s === 'battle' ? (BT.q?.boss ? 'boss' : 'battle') : s === 'map' ? REG_MUSIC[Math.min(4, topRegion())] : 'keep');
G.onScreen = (s) => {
  music(musicFor(s));
  if (s === 'battle') tipStep(2);
  if (s === 'shop') G.st8('butik_oppnad');
  if (s === 'map') G.st8('karta_oppnad');
  if (s === 'friends') G.st8('vanner_oppnad');
  if (s === 'heroes') G.st8('hjaltar_oppnad');
};
const show0 = G.show;
G.show = (m, d) => { show0(m, d); if (m === 'prep') tipStep(1); if (m === 'more') loadMore(); if (['gift', 'daily', 'forge', 'building', 'hero', 'feathers', 'offer'].includes(m)) G.st8('ruta_' + m); };

// dagens uppgifter: en rad när en blir klar
function drainNews() {
  while (pending.length) {
    const n = pending.shift();
    if (n.t === 'daily') { say1(L(['Daily task done: {0} (+{1} gold)', 'Dagens uppgift klar: {0} (+{1} guld)'], L(DAILY[n.k].t), n.gold)); G.st8('daglig'); }
    if (n.t === 'dailyAll') { say1(L(['All three daily tasks done! +{0} gold', 'Alla tre dagens uppgifter klara! +{0} guld'], n.gold)); G.st8('daglig_alla'); }
  }
}
// övningsgården: de som tränat får sin erfarenhet när man kommer tillbaka
function yard() { const ups = applyYard(); if (ups.length) say1(L(['{0} trained in the yard and reached a new level!', '{0} tränade på övningsgården och nådde en ny nivå!'], ups.map((id) => heroById(id)?.name).filter(Boolean).join(', '))); }

// ---------- start ----------
let ready = false;
resize(); initInput(cv);
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
const firstTouch = () => { unlock(); if (ready) music(musicFor(G.screen)); window.removeEventListener('pointerdown', firstTouch); };
window.addEventListener('pointerdown', firstTouch);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { markSession(); markDay(); refreshBoard(); yard(); } else { touch(); persist(); } });

function boot() {
  ready = true;
  ensureStart(); refreshBoard(); yard();
  markSession(); markDay();
  startShop((k) => { if (k) G.onBought(k); else say1(L(['Purchases restored.', 'Köpen är återställda.'])); });
  startNotify(() => { if (!BT.on && !G.modal) G.go('keep'); });
  if (isNew) G.st8('intro_start');
  G.st8('session');
  loadMore();
  report();
  // djuplänk dawnkeep://v/<kod> lägger till en vän
  try {
    const App = window.Capacitor?.Plugins?.App;
    App?.addListener?.('appUrlOpen', async (e) => { const k = vanner.kodUrLank?.(e?.url || ''); if (!k) return; const res = await vanner.laggTill(k); if (res?.ok) { say1(L(['Friend added!', 'Vän tillagd!'])); if (!BT.on) G.go('friends'); } });
  } catch { /* ok */ }
}
boot();

let last = performance.now(), boardT = 0;
const FART = (() => { try { const f = Number(new URLSearchParams(location.search).get('fart')); return f > 0 && f <= 10 ? f : 1; } catch { return 1; } })();
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000) * (window.__fart || FART); last = t; G.t += dt;
  if (G.t - boardT > 5) { boardT = G.t; refreshBoard(); }
  frameSetup();
  ctx.clearRect(0, 0, V.W, V.H);
  begin();
  drainNews();
  drawScreen(ctx, G.modal && G.screen !== 'battle' ? 0 : G.modal ? dt * 0.0 : dt);
  if (G.modal) drawModal(ctx);
  drawTips(ctx);
  drawToast(ctx);
  end();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// för proven (tools/*.mjs)
window.__sh = { G, S, V, ST, BT, persist, skip, now, refreshBoard, get ready() { return ready; } };
void [REGIONS];
