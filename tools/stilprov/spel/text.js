// Språken i 3D-spelet (rapporten 19 dec, 2u1): samma språksystem som 1.0 (js/i18n.js), med 15 språk.
// Texterna skrivs som T('English', 'Svenska', ...argument). Engelskan är nyckeln i js/i18n/<språk>.js, och saknas en
// översättning visas engelskan. Text i index.html märks med data-en="English" (den svenska står i sidan).
import { L, LANG, LANGS, setLang, langName } from '../../../js/i18n.js';
export { L, LANG, LANGS, setLang, langName };
export const T = (en, sv, ...a) => L([en, sv], ...a);
const LOC = { nb: 'nb-NO', ms: 'ms-MY', id: 'id-ID' }[LANG] || LANG;
export const fmt = (n) => { try { return Math.round(n).toLocaleString(LOC); } catch { return String(Math.round(n)); } };
// sidans fasta texter: data-en på elementet byter dess sista textnod; data-en-aria byter aria-label
export function oversattSidan(rot = document) {
  document.documentElement.lang = LANG;
  for (const e of rot.querySelectorAll('[data-en]')) {
    const noder = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    const n = noder[noder.length - 1]; if (!n) continue;
    if (!e.dataset.sv) e.dataset.sv = n.textContent.trim();
    n.textContent = T(e.dataset.en, e.dataset.sv);
  }
  for (const e of rot.querySelectorAll('[data-en-aria]')) { if (!e.dataset.svAria) e.dataset.svAria = e.getAttribute('aria-label') || ''; e.setAttribute('aria-label', T(e.dataset.enAria, e.dataset.svAria)); }
}
