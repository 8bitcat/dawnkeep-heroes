// Notiserna (grundreglerna: lokala påminnelser + push från vår egen server dawnkeep.8bitcat.io).
// - Lokalt, schemalagt när appen går i bakgrunden: skattkammaren är full, dagens gåva väntar nästa dag vid den tid man
//   brukar spela (texterna roterar), en räddning för sviten på kvällen och en sista efter 3 och 7 dagar.
//   Högst 2 per dag, aldrig 21–08, och ingenting efter 14 dagar utan appen.
// - Frågan ställs efter första segern: först spelets egen ruta (modals.js «notis»), sedan Apples.
// - Pushkoden går till servern via vanner.reg({ token }).
import { L, LANG } from './i18n.js';
import { S, streakNow, today, nick, nextStory, treasuryCap, totalStars, bLvl } from './state.js';
import { REGIONS } from './data.js';
import { vanner } from './vanner.js';

const KEY = 'dawnkeep.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const DAY = 864e5;
const IDS = { knock: 401, streak: 402, back3: 403, back7: 404, home: 410 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function read() { try { return { asked: false, token: '', hour: 18, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', hour: 18 }; } }
const N = read();
const persistN = () => { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ok */ } };

export const KNOCKS = [
  ['Your daily gift is waiting in the keep. Day {0} of 7!', 'Dagens gåva väntar i borgen. Dag {0} av 7!'],
  ['New bounties are pinned up in the keep. The townsfolk need heroes!', 'Nya jakter sitter uppe i borgen. Stadsborna behöver hjältar!'],
  ['The Forge has new wares today. Maybe a better sword for Rowan?', 'Smedjan har nya varor i dag. Kanske ett bättre svärd åt Rowan?'],
  ['Three new daily tasks are waiting in the keep.', 'Tre nya uppgifter väntar i borgen i dag.'],
  ['Pell has practised a new spell all night. Time for a quest!', 'Pell har övat på en ny trollformel hela natten. Dags för ett uppdrag!'],
];
function allowed(ms) { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0); return d.getTime(); }
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(t = Date.now()) {
  const out = [], played = S.streak.last === today(), sn = streakNow(), h = Math.min(20, Math.max(9, N.hour | 0));
  const dayNo = Math.floor(t / DAY);
  // skattkammaren blir full
  const full = (S.treasuryT || t) + treasuryCap();
  if (full > t + 30 * 60e3) out.push({ id: IDS.home, prio: 0, t: full, body: L(['The Treasury is full of gold. Come and collect it!', 'Skattkammaren är full av guld. Kom och hämta det!']) });
  if (sn >= 2) out.push({ id: IDS.streak, prio: 0, t: at(played ? 1 : 0, 20, 15), body: L(['You have played {0} days in a row. Win a quest tonight to keep your streak.', 'Du har spelat {0} dagar i rad. Vinn ett uppdrag i kväll så håller sviten.'], sn) });
  const k = KNOCKS[(dayNo + 1) % KNOCKS.length];
  out.push({ id: IDS.knock, prio: 1, t: at(1, h, 5), body: L(k, (S.gift.i % 7) + 1) });
  const ns = nextStory();
  out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: ns ? L(['{0} waits in {1}. Your heroes are getting restless.', '{0} väntar i {1}. Hjältarna blir rastlösa.'], L(REGIONS[ns.r].quests[ns.i].n), L(REGIONS[ns.r].name)) : L(['The heroes miss you. New bounties are waiting.', 'Hjältarna saknar dig. Nya jakter väntar.']) });
  out.push({ id: IDS.back7, prio: 2, t: at(7, h, 5), body: L(['The banners in Dawnkeep are waiting for their heroes. Come back for a quest!', 'Fanorna i Dawnkeep väntar på sina hjältar. Kom tillbaka för ett uppdrag!']) });
  for (const n of out) { n.t = allowed(n.t); n.title = 'Dawnkeep Heroes'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), c = perDay.get(d) || 0; if (c < 2) { perDay.set(d, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > t && n.t < t + 14 * DAY).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function clearLocal() { const ln = LN(); if (!ln?.cancel) return; try { await ln.cancel({ notifications: [...Object.values(IDS), IDS.home + 1, IDS.home + 2, IDS.home + 3].map((id) => ({ id })) }); } catch { /* ok */ } }
async function schedule() {
  const ln = LN(); if (!ln?.schedule || N.on === false || !(await granted())) return;
  try {
    await clearLocal();
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { djup: 'borgen' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
// servern får veta att vi finns (och pushkoden om lov getts); anropas vid start och när appen kommer fram
export function tellServer() {
  try { vanner.reg({ namn: nick(), sprak: LANG, rang: totalStars(), streak: streakNow(), ...(N.token ? { token: N.on === false ? null : N.token } : {}) }); } catch { /* inget nät */ }
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try { const p = await pn.checkPermissions(); if (p?.receive === 'prompt') await pn.requestPermissions(); if ((await pn.checkPermissions())?.receive === 'granted') await pn.register(); } catch { /* ok */ }
}
// Apples ruta, en gång (efter spelets egen ruta)
export async function askOnce() {
  const ln = LN(); if (N.asked) return;
  N.asked = true; persistN();
  if (!ln) return;
  try { if ((await ln.checkPermissions())?.display === 'prompt') { const r = await ln.requestPermissions(); st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej'); } } catch { /* ok */ }
  registerPush();
}
export const canAsk = () => !N.asked && !!LN();
export function declineAsk() { N.asked = true; N.on = false; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
export function startNotify(onOpen) {
  const ln = LN(), pn = PN();
  N.hour = new Date().getHours(); persistN();
  if (ln?.addListener) ln.addListener('localNotificationActionPerformed', () => { st8('notis_oppnad'); onOpen?.('borgen'); });
  if (pn?.addListener) {
    pn.addListener('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.data?.djup || 'borgen'); });
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); tellServer(); } });
  clearLocal(); tellServer();
}
export const _notis = { N, plan };

void bLvl;
