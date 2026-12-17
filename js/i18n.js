// Språken. All text i spelet är par [engelska, svenska]; L() väljer. Övriga språk slås upp med den engelska texten som
// nyckel i js/i18n/<id>.js (export default { "English": "Översättning" }), och saknas en text visas engelskan.
// {0}, {1} byts mot argument. Språket väljs före allt annat (top-level await); ett byte laddar om sidan.
//   ?lang=de   tvingar ett språk (tester, skärmbilder)
// 15 språk med latinska bokstäver, så att pixeltypsnittet (js/font.js) kan rita dem (BESLUT.md 2026-12-14).
export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['da', 'Dansk'], ['nb', 'Norsk'], ['fi', 'Suomi'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'],
];
const KEY = 'dawnkeep.sprak';
const IDS = LANGS.map((l) => l[0]);
function pick() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (q && IDS.includes(q)) return q; } catch { /* ok */ }
  try { const s = localStorage.getItem(KEY); if (s && IDS.includes(s)) return s; } catch { /* ok */ }
  for (const l of (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || []) {
    const b = String(l || '').toLowerCase().split('-')[0];
    const id = b === 'no' || b === 'nn' ? 'nb' : b === 'in' ? 'id' : b;
    if (IDS.includes(id)) return id;
  }
  return 'en';
}
export const LANG = typeof window !== 'undefined' ? pick() : 'en';
let D = {};
if (LANG !== 'en' && LANG !== 'sv') { try { D = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', LANG, e?.message); } }
export const langName = (id = LANG) => (LANGS.find((l) => l[0] === id) || LANGS[0])[1];
export function setLang(l) {
  if (!IDS.includes(l) || l === LANG) return;
  try { localStorage.setItem(KEY, l); } catch { /* ok */ }
  try { const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); } catch { location.reload(); }
}
export function L(p, ...a) {
  let s = Array.isArray(p) ? (LANG === 'sv' ? p[1] : LANG === 'en' ? p[0] : D[p[0]] ?? p[0]) : String(p ?? '');
  a.forEach((v, i) => { s = s.split(`{${i}}`).join(String(v)); });
  return s;
}
