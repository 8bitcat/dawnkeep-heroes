// Prestationerna (1.1, grundregel E5 + bonus 12): samma id som i Game Center (dawnkeep.ach.<id>), samma lista i
// spelet (rutan Prestationer). En ny prestation ger guld (poängen × 3) en gång och syns som en ruta. Topplistorna
// (dawnkeep.lb.<id>) får gillets rykte, antal klarade uppdrag och antal storartade lyckanden.
import { ACHS, CURIOS, FEST, FROST } from './data.js';
import { S, persist, regionOpen, streakNow } from './state.js';

const DONE = {
  first_quest: () => S.stats.quests >= 1,
  quests_25: () => S.stats.quests >= 25,
  quests_100: () => S.stats.quests >= 100,
  great_10: () => S.stats.great >= 10,
  mistwood: () => regionOpen(1),
  saltcoast: () => regionOpen(2),
  ashpeaks: () => regionOpen(3),
  frostfell: () => regionOpen(FROST),
  frost_10: () => (S.stats.frost | 0) >= 10,
  curios_all: () => CURIOS.every((x) => S.curios[x.id]),
  week_quest: () => S.log.some((e) => e.chainDone) || !!S.seen.weekDone,
  hero_lv10: () => S.heroes.some((h) => h.lvl >= 10),
  full_guild: () => S.heroes.length >= 10,
  streak_7: () => Math.max(S.streak.best | 0, streakNow()) >= 7,
  festival: () => S.fest.n >= FEST.notes,
  daily_all: () => (S.stats.dailyAll | 0) >= 1,
};
export const achDone = (id) => !!DONE[id]?.();
export const achCount = () => ACHS.filter((a) => achDone(a.id)).length;
// nya prestationer sedan förra kollen → [{ id, gold }] (guldet är redan givet)
export function checkAch() {
  const out = [];
  if (S.log.some((e) => e.chainDone)) S.seen.weekDone = 1;
  for (const a of ACHS) {
    if (S.ach.includes(a.id) || !achDone(a.id)) continue;
    S.ach.push(a.id);
    const gold = a.p * 3;
    S.gold += gold;
    out.push({ id: a.id, gold });
  }
  if (out.length) persist();
  return out;
}
export const achUnseen = () => S.ach.filter((id) => !(S.seen.ach || []).includes(id)).length;
export function seeAch() { S.seen.ach = S.ach.slice(); persist(); }

// Game Center (js/gamecenter.js)
export const gcAchievements = () => ACHS.filter((a) => achDone(a.id)).map((a) => 'dawnkeep.ach.' + a.id);
export const gcScores = () => ({
  'dawnkeep.lb.reputation': S.rep | 0,
  'dawnkeep.lb.quests': S.stats.quests | 0,
  'dawnkeep.lb.great': S.stats.great | 0,
});
