// Notiserna (grundreglerna: lokala påminnelser + push från vår egen server dawnkeep.8bitcat.io).
// - Lokalt, schemalagt när appen går i bakgrunden: «gruppen är hemma» när varje grupp kommer tillbaka, nya lappar på
//   tavlan nästa dag vid den tid man brukar spela (texterna roterar), en räddning för sviten på kvällen och en sista
//   efter 3 och 7 dagar. Högst 2 per dag utöver hemkomsterna, aldrig 21–08, och ingenting efter 14 dagar utan appen.
// - Frågan ställs efter första uppdraget: först spelets egen ruta (modals.js «notis»), sedan Apples.
// - Pushkoden går till servern via vanner.reg({ token }) – servern skickar tack när en kompis lånat din hjälte.
import { L, LANG } from './i18n.js';
import { S, streakNow, today, nick, nextUnlock } from './state.js';
import { REGIONS } from './data.js';
import { vanner } from './vanner.js';
import { QUESTS, CHAINS } from './data.js';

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
  ['New notes are pinned to the quest board. The town needs heroes!', 'Nya lappar sitter på uppdragstavlan. Staden behöver hjältar!'],
  ['Sir Bramwell polished his helmet. Twice. He is ready for a quest.', 'Sir Bramwell har putsat hjälmen. Två gånger. Han är redo för ett uppdrag.'],
  ['Mopsy woke up from her nap and asks what is for supper.', 'Mopsy har vaknat ur sin tupplur och undrar vad det blir till kvällsmat.'],
  ['Your daily gift is waiting by the guild fire.', 'Dagens gåva väntar vid gillets brasa.'],
  ['Two new recruits are knocking on the guild door.', 'Två nya rekryter knackar på gillets dörr.'],
  ['A golden note has appeared on the board. Someone pays well!', 'En gyllene lapp har dykt upp på tavlan. Någon betalar bra!'],
  ['Three new daily tasks are waiting in the guild.', 'Tre nya uppgifter väntar i gillet i dag.'],
  ['Something odd glimmers on the road. Maybe a curio for the shelf?', 'Något konstigt glimmar vid vägen. Kanske en kuriosa till hyllan?'],
];
function allowed(ms) { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0); return d.getTime(); }
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
const qName = (q) => (q.chain ? L(CHAINS[q.chain.c].parts[q.chain.p]) : L(QUESTS[q.qi][0]));
export function plan(t = Date.now()) {
  const out = [], solved = S.streak.last === today(), sn = streakNow(), h = Math.min(20, Math.max(9, N.hour | 0));
  const dayNo = Math.floor(t / DAY);
  // varje grupp som är ute: en notis när den är hemma (de räknas inte mot taket på två per dag)
  const home = S.parties.filter((p) => p.t1 > t + 30e3).sort((a, b) => a.t1 - b.t1).slice(0, 4);
  home.forEach((p, i) => out.push({ id: IDS.home + i, prio: -1, free: true, t: p.t1, body: L(['Your party is home from «{0}». Open the chest!', 'Gruppen är hemma från «{0}». Öppna kistan!'], qName(p.q)) }));
  if (sn >= 2) out.push({ id: IDS.streak, prio: 0, t: at(solved ? 1 : 0, 20, 15), body: L(['Your guild has sent out a party {0} days in a row. Send one tonight to keep your streak.', 'Gillet har skickat ut en grupp {0} dagar i rad. Skicka en i kväll så håller sviten.'], sn) });
  out.push({ id: IDS.knock, prio: 1, t: at(1, h, 5), body: L(KNOCKS[(dayNo + 1) % KNOCKS.length]) });
  const nu = nextUnlock();
  // 1.1 (E6): den som inte sett den nya världen får höra om den
  if (!S.seen?.frost) out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: L(['A new world is open! Frostfell waits beyond the northern pass.', 'En ny värld är öppen! Frostfjällen väntar bortom norra passet.']) });
  else out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: nu ? L(['The road to {0} is waiting. Your heroes are getting restless by the fire.', 'Vägen till {0} väntar. Hjältarna blir rastlösa vid brasan.'], L(REGIONS[nu.r].name)) : L(['The heroes miss you. The quest board is full.', 'Hjältarna saknar dig. Uppdragstavlan är full.']) });
  out.push({ id: IDS.back7, prio: 2, t: at(7, h, 5), body: L(['The fire in Dawnkeep Heroes is burning low. Come back and send out a party!', 'Brasan i Dawnkeep Heroes brinner lågt. Kom tillbaka och skicka ut en grupp!']) });
  for (const n of out) { if (!n.free) n.t = allowed(n.t); n.title = 'Dawnkeep Heroes'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { if (n.free) { keep.push(n); continue; } const d = new Date(n.t).toDateString(), k = perDay.get(d) || 0; if (k < 2) { perDay.set(d, k + 1); keep.push(n); } }
  return keep.filter((n) => n.t > t && n.t < t + 14 * DAY).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function clearLocal() { const ln = LN(); if (!ln?.cancel) return; try { await ln.cancel({ notifications: [...Object.values(IDS), IDS.home + 1, IDS.home + 2, IDS.home + 3].map((id) => ({ id })) }); } catch { /* ok */ } }
async function schedule() {
  const ln = LN(); if (!ln?.schedule || N.on === false || !(await granted())) return;
  try {
    await clearLocal();
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { djup: n.id >= IDS.home ? 'kista' : 'gillet' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
// servern får veta att vi finns (och pushkoden om lov getts); anropas vid start och när appen kommer fram
export function tellServer() {
  try { vanner.reg({ namn: nick(), sprak: LANG, rang: Math.min(99, Math.floor(S.rep / 10)), streak: streakNow(), ...(N.token ? { token: N.on === false ? null : N.token } : {}) }); } catch { /* inget nät */ }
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
  if (ln?.addListener) ln.addListener('localNotificationActionPerformed', () => { st8('notis_oppnad'); onOpen?.('gillet'); });
  if (pn?.addListener) {
    pn.addListener('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.data?.djup || 'gillet'); });
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); tellServer(); } });
  clearLocal(); tellServer();
}
export const _notis = { N, plan };
