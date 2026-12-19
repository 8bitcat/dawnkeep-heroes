// Guiden första gången: fem steg som pekar på de riktiga knapparna. Resten av skärmen tonas ner och den utpekade
// knappen lyser. Guiden går vidare först när spelaren trycker på just den knappen (bara sista steget, som enbart
// förklarar, har «Nästa»). Den kan hoppas över och startas igen med ? uppe i borgen.
import { T } from './text.js';
const NYCKEL = 'dk3d.guide';
const STEG = [
  { mal: '#bCta', text: () => T('This is <b>Dawnkeep</b>. Your heroes wait in the yard. Tap <b>To the map</b> to set out.', 'Det här är <b>Gryningsborgen</b>. Dina hjältar väntar på gården. Tryck på <b>Till kartan</b> för att ge dig ut.') },
  { mal: '#kartEtiketter .etikett.nasta', text: () => T('The glowing quest is your next one. <b>Tap it.</b>', 'Uppdraget som lyser är ditt nästa. <b>Tryck på det.</b>') },
  { mal: '#bStrid', text: () => T('Here you see the monsters and what they are weak to. Tap <b>Fight!</b>', 'Här ser du monstren och vad de är svaga mot. Tryck på <b>Till strid!</b>') },
  { mal: '#handling:not([hidden]) #bSlag', text: () => T('Your hero is up. Tap <b>Attack</b> to strike.', 'Din hjälte är på tur. Tryck på <b>Slag</b> för att anfalla.') },
  { mal: null, text: () => T('<b>Skills</b> cost MP. When the meter is full, hold <b>Dawnburst</b> for a charged strike. Good luck!', '<b>Förmågor</b> kostar MP. När mätaren är full håller du in <b>Superslag</b> för ett laddat slag. Lycka till!') },
];
let steg = -1, ov = null, hal = null, bubbla = null;
const lagra = (v) => { try { localStorage.setItem(NYCKEL, v); } catch { /* ok */ } };
export const guideKlar = () => { try { return localStorage.getItem(NYCKEL) === 'klar'; } catch { return false; } };
export const guidePagar = () => steg >= 0;

function bygg() {
  ov = document.createElement('div'); ov.id = 'guide';
  ov.innerHTML = `<div class="hal"></div><div class="bubbla panel"><p></p><div class="rad2"><button class="btn sek liten" data-g="hoppa">${T('Skip guide', 'Hoppa över')}</button><button class="btn liten" data-g="nasta">${T('Next', 'Nästa')}</button></div></div>`;
  document.body.append(ov); hal = ov.querySelector('.hal'); bubbla = ov.querySelector('.bubbla');
  ov.addEventListener('click', (e) => { const g = e.target.closest('[data-g]')?.dataset.g; if (g === 'hoppa') sluta(); if (g === 'nasta') vidare(); });
  // ett tryck på den utpekade knappen för guiden vidare (klicket går fram till knappen som vanligt)
  document.addEventListener('click', (e) => { if (steg < 0) return; const m = STEG[steg].mal; if (!m) return; const el = document.querySelector(m); if (el && el.contains(e.target)) setTimeout(vidare, 0); }, true);
}
export function startaGuide() { if (!ov) bygg(); steg = 0; lagra('pagar'); ov.hidden = false; }
function sluta() { steg = -1; lagra('klar'); if (ov) ov.hidden = true; }
function vidare() { steg++; if (steg >= STEG.length) sluta(); }

// varje bildruta: lägg glorian över knappen (eller dölj guiden tills knappen syns)
export function stegGuide() {
  if (steg < 0 || !ov) return;
  const S = STEG[steg], el = S.mal ? document.querySelector(S.mal) : null;
  const modal = document.querySelector('#modal:not([hidden])');
  if (S.mal && (!el || !el.offsetParent || (modal && !modal.contains(el)))) { ov.style.visibility = 'hidden'; return; }
  ov.style.visibility = 'visible';
  const p = bubbla.querySelector('p'); if (p.dataset.s !== String(steg)) { p.innerHTML = S.text(); p.dataset.s = steg; }
  bubbla.querySelector('[data-g="nasta"]').hidden = !!S.mal;
  const H = innerHeight;
  if (!el) { hal.style.cssText = 'left:50%;top:50%;width:0;height:0'; bubbla.style.top = `${H * 0.38}px`; return; }
  const r = el.getBoundingClientRect(), pad = 6;
  hal.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  const bh = bubbla.offsetHeight || 120;
  bubbla.style.top = `${r.top > H / 2 ? Math.max(12, r.top - bh - 22) : Math.min(H - bh - 12, r.bottom + 22)}px`;
}
