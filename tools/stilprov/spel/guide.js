// Guiden första gången: fem steg som pekar på de riktiga knapparna. Resten av skärmen tonas ner och den utpekade
// knappen lyser. Guiden går vidare först när spelaren trycker på just den knappen (bara steg som enbart förklarar har
// «Nästa», och en utpekad knapp som är grå får också «Nästa»). Den kan hoppas över och startas igen från inställningarna.
// Rapporten 19 dec: guiden följer med när Till kartan öppnar uppdragsrutan direkt (2u3), sista lappen kommer när nästa
// hjälte är på tur (2m2), och två korta tips visas en gång var: superslaget när mätaren blir full (2m3) och borgen efter
// första segern (2m4).
import { T } from './text.js';
const NYCKEL = 'dk3d.guide', TIPSNYCKEL = 'dk3d.tips';
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
// mal: knappen som pekas ut · vanta: steget visas först när detta syns · hoppaOm: syns detta redan, hoppa över steget
const STEG = [
  { mal: '#bCta', text: () => T('This is <b>Dawnkeep</b>. Your heroes wait in the yard. Tap <b>To the map</b> to set out.', 'Det här är <b>Gryningsborgen</b>. Dina hjältar väntar på gården. Tryck på <b>Till kartan</b> för att ge dig ut.') },
  { mal: '#kartEtiketter .etikett.nasta', hoppaOm: '#modal:not([hidden]) #bStrid', text: () => T('The glowing quest is your next one. <b>Tap it.</b>', 'Uppdraget som lyser är ditt nästa. <b>Tryck på det.</b>') },
  { mal: '#bStrid', text: () => T('Here you see the monsters and what they are weak to. Tap <b>Fight!</b>', 'Här ser du monstren och vad de är svaga mot. Tryck på <b>Till strid!</b>') },
  { mal: '#handling:not([hidden]) #bSlag', text: () => T('Your hero is up. Tap <b>Attack</b> to strike.', 'Din hjälte är på tur. Tryck på <b>Slag</b> för att anfalla.') },
  { mal: null, vanta: '#handling:not([hidden])', text: () => T('Well done! <b>Skills</b> cost MP and hit harder. The meter under each hero fills in battle, and then <b>Dawnburst</b> is ready. Good luck!', 'Bra! <b>Förmågor</b> kostar MP och slår hårdare. Mätaren under varje hjälte fylls i striden, och då är <b>Superslag</b> redo. Lycka till!') },
];
const TIPS = {
  superslag: [
    { mal: '#bSuper.redo', text: () => T('The meter is full! <b>Hold Dawnburst</b> to charge it, and let go to strike. The longer you hold, the stronger.', 'Mätaren är full! <b>Håll in Superslag</b> för att ladda, och släpp för att slå. Ju längre du håller, desto starkare.') },
  ],
  borgen: [
    { mal: '#borgEtiketter [data-k="treasury"]', text: () => T('The <b>Treasury</b> earns gold every hour, even while you are away. Tap it.', '<b>Skattkammaren</b> tjänar guld varje timme, även när du är borta. Tryck på den.') },
    { mal: '#bHamta', text: () => T('Tap <b>Collect</b> to take the gold. Upgrade the Treasury for more gold an hour.', 'Tryck på <b>Hämta</b> för att ta guldet. Bygg ut skattkammaren för mer guld i timmen.') },
  ],
};
let flode = null, steg = -1, ov = null, hal = null, bubbla = null, tips = null;
const lagra = (v) => { try { localStorage.setItem(NYCKEL, v); } catch { /* ok */ } };
const sedda = () => { try { return JSON.parse(localStorage.getItem(TIPSNYCKEL) || '[]'); } catch { return []; } };
export const guideKlar = () => { try { return localStorage.getItem(NYCKEL) === 'klar'; } catch { return false; } };
export const guidePagar = () => steg >= 0;
const syns = (sel) => { const el = sel && document.querySelector(sel); if (!el || !el.offsetParent) return null; const m = document.querySelector('#modal:not([hidden])'); return m && !m.contains(el) ? null : el; };

function bygg() {
  ov = document.createElement('div'); ov.id = 'guide'; ov.hidden = true;
  ov.innerHTML = `<div class="hal"></div><div class="bubbla panel"><p></p><div class="rad2"><button class="btn sek liten" data-g="hoppa">${T('Skip guide', 'Hoppa över')}</button><button class="btn liten" data-g="nasta">${T('Next', 'Nästa')}</button></div></div>`;
  document.body.append(ov); hal = ov.querySelector('.hal'); bubbla = ov.querySelector('.bubbla');
  ov.addEventListener('click', (e) => { const g = e.target.closest('[data-g]')?.dataset.g; if (g === 'hoppa') { st8('guide_hoppad'); sluta(); } if (g === 'nasta') vidare(); });
  // ett tryck på den utpekade knappen för guiden vidare (trycket går fram till knappen som vanligt). pointerup räknas
  // också, eftersom superslaget hålls in och släpps.
  const tryck = (e) => { if (steg < 0) return; const m = flode[steg].mal; if (!m) return; const el = document.querySelector(m); if (el && el.contains(e.target)) { const s = steg; setTimeout(() => { if (steg === s) vidare(); }, 0); } };
  document.addEventListener('click', tryck, true); document.addEventListener('pointerup', tryck, true);
}
function borja(f, t) { if (!ov) bygg(); flode = f; tips = t; steg = 0; ov.hidden = false; bubbla.querySelector('p').dataset.s = ''; bubbla.querySelector('[data-g="hoppa"]').hidden = !!t; }
export function startaGuide() { borja(STEG, null); lagra('pagar'); }
// ett tips visas en gång, och aldrig mitt i guiden
export function visaTips(id) { if (steg >= 0 || !TIPS[id] || !guideKlar()) return false; const s = sedda(); if (s.includes(id)) return false;
  try { localStorage.setItem(TIPSNYCKEL, JSON.stringify([...s, id])); } catch { /* ok */ } borja(TIPS[id], id); st8('tips_' + id); return true; }
function sluta() { if (!tips) { lagra('klar'); if (steg >= flode.length) st8('guide_klar'); } steg = -1; flode = null; tips = null; if (ov) ov.hidden = true; }
function vidare() { steg++; if (!tips) st8('guide_steg' + steg); if (steg >= flode.length) sluta(); }

// varje bildruta: lägg glorian över knappen (eller dölj guiden tills knappen syns)
export function stegGuide() {
  if (steg < 0 || !ov) return;
  let S = flode[steg];
  if (S.hoppaOm && syns(S.hoppaOm)) { vidare(); if (steg < 0) return; S = flode[steg]; }
  const el = S.mal ? syns(S.mal) : null;
  if ((S.mal && !el) || (S.vanta && !syns(S.vanta))) { ov.style.visibility = 'hidden'; return; }
  ov.style.visibility = 'visible';
  const p = bubbla.querySelector('p'), nyckel = `${tips || 'g'}${steg}`; if (p.dataset.s !== nyckel) { p.innerHTML = S.text(); p.dataset.s = nyckel; }
  bubbla.querySelector('[data-g="nasta"]').hidden = !!(el && !el.disabled);
  const H = innerHeight;
  if (!el) { hal.style.cssText = 'left:50%;top:50%;width:0;height:0'; bubbla.style.top = `${H * 0.34}px`; return; }
  const r = el.getBoundingClientRect(), pad = 6;
  hal.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  const bh = bubbla.offsetHeight || 120;
  bubbla.style.top = `${r.top > H / 2 ? Math.max(12, r.top - bh - 22) : Math.min(H - bh - 12, r.bottom + 22)}px`;
}
