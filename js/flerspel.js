// «Fler spel från 8bitcat» och delningen. Listan läses från https://appar.8bitcat.io/flerspel med js/flerspel8.js
// (App Store direkt, bara våra spel som är ute, uppdateras av sig själv, Apples ikoner). Listan nedan är bara reserven
// utan nät, med ikonerna i img/more/<id>.jpg. Appen själv står aldrig här. Delning ger alltid App Store-länken.
import { L, LANG } from './i18n.js';
import { APP_STORE_ID, STATS_APP } from './config.js';

const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },
].filter((g) => g.id !== APP_STORE_ID);
export const BUNDLE = 'io.eightbitcat.dawnkeep';
export const storeUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=${STATS_APP}-flerspel&mt=8`;
const reserv = () => MORE.map((g) => ({ id: g.id, bundle: '', namn: g[LANG] || g.en, ikon: `img/more/${g.id}.jpg`, url: storeUrl(g.id) }));
let moreList = null, busy = false;
export const moreGames = () => moreList || reserv();
export function loadMore() {
  if (busy || moreList || !window.flerspel8) return;
  busy = true;
  window.flerspel8.hamta({ app: STATS_APP, bundle: BUNDLE, reserv: reserv() })
    .then((l) => { if (Array.isArray(l) && l.length) moreList = l.filter((a) => a.id !== APP_STORE_ID && a.bundle !== BUNDLE); })
    .catch(() => { /* reserven gäller */ })
    .finally(() => { busy = false; });
}
const ICON_PX = 23, iconCache = {};
export function moreIcon(a) {
  const k = a.id;
  if (iconCache[k] !== undefined) return iconCache[k];
  iconCache[k] = null;
  const srcs = [a.ikon, `img/more/${a.id}.jpg`].filter(Boolean);
  const tryNext = () => {
    const src = srcs.shift();
    if (!src) { iconCache[k] = false; return; }
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = ICON_PX; c.height = ICON_PX; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, ICON_PX, ICON_PX); iconCache[k] = c; };
    img.onerror = tryNext;
    img.src = src;
  };
  tryNext();
  return null;
}
export function openStore(g) { try { window.stats8?.h('flerspel_tryck'); } catch { /* ok */ } try { window.open(storeUrl(g.id), '_blank'); } catch { /* ok */ } }
// «Bjud in»: delar appens riktiga App Store-länk, med borgkoden i texten
export async function shareGame(kod) {
  if (!window.flerspel8) return 'avbruten';
  const text = kod ? L(['Defend a keep with me in Dawnkeep Heroes! Add my keep code {0} and we can follow each other’s adventures.', 'Försvara en borg med mig i Dawnkeep Heroes! Lägg till min borgkod {0}, så kan vi följa varandras äventyr.'], kod.slice(0, 3) + ' ' + kod.slice(3)) : L(['Defend a keep with me in Dawnkeep Heroes!', 'Försvara en borg med mig i Dawnkeep Heroes!']);
  return window.flerspel8.dela({ id: APP_STORE_ID, titel: 'Dawnkeep Heroes', text });
}
