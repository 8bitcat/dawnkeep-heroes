// Granskningsfilmen till App Review (engelska, stående iPhone-format 720×1564), inspelad ur spelet med Playwright:
//   node tools/granskningsfilm.mjs [ut.mp4]        → app/store/granskningsfilm.mp4
// Visar: första starten med guiden (Fight! → förberedelsen → Attack → monstret → Skills → Fire), hela första striden,
// segern, spelets egen fråga om notiser, borgen och en byggnad, hjältarna och en hjältes utrustning, kartan, butiken
// (inget köp), dagens gåva, vännerna och inställningarna med «How to play» och «More games». Allt görs med riktiga
// tryck på skärmen (ringen visar var).
// Spelet körs i webbläsaren med samma kod som ligger i appen. Inga köp görs i filmen (i appen går de via StoreKit).
// Servrarna (statistik, vänner) är låtsade, så inget skickas någonstans.
// Ladda upp: node asc/asc-app.mjs film
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.resolve(process.argv[2] || path.join(ROOT, 'app', 'store', 'granskningsfilm.mp4'));
const PORT = 8988, W = 720, H = 1564;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ppfilm-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(s);

// en ring som visar var «fingret» trycker (en kort puls vid tryck, en ring som följer med vid drag)
const INIT = `(() => {
  window.__prov = true;
  window.open = () => null;
  try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch {}
  const ring = 'position:fixed;z-index:9;pointer-events:none;width:56px;height:56px;border-radius:50%;border:5px solid rgba(255,255,255,.95);background:rgba(217,79,61,.40);box-shadow:0 0 0 2px rgba(18,26,42,.6);';
  window.__dot = (x, y) => { const d = document.createElement('div'); d.style.cssText = ring + 'left:' + (x - 33) + 'px;top:' + (y - 33) + 'px;transition:opacity .45s, transform .45s'; document.body.appendChild(d); setTimeout(() => { d.style.opacity = '0'; d.style.transform = 'scale(1.5)'; }, 180); setTimeout(() => d.remove(), 700); };
  window.__finger = (x, y, on) => { let d = document.getElementById('__f'); if (!d) { d = document.createElement('div'); d.id = '__f'; d.style.cssText = ring; document.body.appendChild(d); } d.style.display = on ? 'block' : 'none'; d.style.left = (x - 33) + 'px'; d.style.top = (y - 33) + 'px'; };
})();`;

const VANNER = { ok: true, kod: '482915', vanner: [
  { kod: '222333', namn: 'Frosty Toad', rang: 14, streak: 9, inne: true, idag: { stjarnor: 3 } },
  { kod: '555111', namn: 'Mossy Lantern', rang: 8, streak: 4, inne: false, idag: { stjarnor: 1 } },
] };

const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, bypassCSP: true, locale: 'en-US', recordVideo: { dir: DIR, size: { width: W, height: H } } });
await ctx.addInitScript(INIT);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e?.message || e)));
await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
await page.route('**/8bitcat.github.io/**', (r) => r.fulfill({ status: 404, body: '' }));
await page.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: JSON.stringify(VANNER) }));
// notch: säkra marginaler som på en iPhone. testnotis: spelets egen notisfråga visas (iOS-rutan finns bara i appen).
// testkop: butikens knappar står som i appen; inget köp görs i filmen.
await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&notch&testnotis&testkop`);
await page.waitForFunction(() => window.__sh?.ready);

// ---------- hjälpare: tryck på en ruta i G.rects (logiska punkter → CSS-punkter) ----------
const st = () => page.evaluate(() => { const { G, S, BT } = window.__sh; return { screen: G.screen, modal: G.modal, guide: S.seen.guide | 0, phase: BT.phase, menu: BT.menu, actor: BT.actor?.cls, over: BT.B?.over, rects: Object.keys(G.rects) }; });
async function tap(name, paus = 900) {
  const p = await page.evaluate((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const k = window.innerWidth / V.W; return [(r.x + r.w / 2) * k, (r.y + r.h / 2) * k]; }, name);
  if (!p) throw new Error('saknar ruta ' + name);
  await page.evaluate(([x, y]) => window.__dot(x, y), p);
  await sleep(140);
  await page.mouse.move(p[0], p[1]); await page.mouse.down(); await sleep(90); await page.mouse.up();
  await sleep(paus);
}
// krysset uppe till höger i en ruta (alla rutor har det)
const close = (paus = 900) => tap('modal_x', paus).catch(async () => { await page.evaluate(() => window.__sh.G.close()); await sleep(paus); });
async function until(f, max = 30000, step = 150) { for (let t = 0; t < max; t += step) { const s = await st(); if (f(s)) return s; await sleep(step); } return st(); }

try {
  log('1 första starten: borgen och guiden');
  await sleep(2500);
  await tap('fight', 1800);
  log('2 förberedelsen');
  await tap('go', 2500);
  log('3 första striden med guiden');
  for (let i = 0; i < 200; i++) {
    const s = await st();
    if (s.modal === 'result' || s.modal === 'defeat' || s.screen !== 'battle') break;
    if (s.phase === 'menu') {
      if (s.menu === 'main') { if (s.actor === 'mage' && s.guide === 4) await tap('cmd_skills', 1200); else await tap('cmd_attack', 900); }
      else if (s.menu === 'skills') { if (s.rects.includes('skill_fire')) await tap('skill_fire', 900); else await tap('cmd_attack', 900); }
      else if (s.menu === 'target') { const f = s.rects.find((r) => /^foe\d$/.test(r)); await tap(f, 900); }
    } else await sleep(250);
  }
  log('4 segern');
  await until((s) => s.modal === 'result', 15000);
  await sleep(3500);
  await tap('home', 2500);
  log('5 spelets egen fråga om notiser');
  for (let k = 0; k < 4; k++) {
    const s = await st();
    if (!s.modal) break;
    if (s.modal === 'notis') { await sleep(2500); if (s.rects.includes('notis_ja')) await tap('notis_ja', 2000); else await close(); }
    else { await sleep(1800); await close(); }
  }
  log('6 borgen och smedjan');
  await sleep(1500);
  await tap('b_forge', 2500);
  await tap('openforge', 3000);
  await close(1200);
  log('7 hjältarna och utrustningen');
  await tap('tab_heroes', 2000);
  await tap('hero_row0', 3500);
  await close(1200);
  log('8 kartan');
  await tap('tab_map', 3500);
  log('9 butiken (inget köp)');
  await tap('tab_shop', 4500);
  log('10 vännerna');
  await tap('tab_friends', 3500);
  log('11 dagens gåva');
  await tap('tab_keep', 1500);
  await tap('gift', 3000);
  await close(1200);
  log('12 inställningarna: How to play och More games');
  await tap('more', 2500);
  if ((await st()).rects.includes('row_book')) { await tap('row_book', 4000); await close(1200); await tap('more', 1800); }
  if ((await st()).rects.includes('row_star')) { await tap('row_star', 4000); await close(1200); }
  await sleep(1000);
  if (errors.length) throw new Error('filmen: fel i spelet: ' + errors.join(' | '));
} finally {
  const video = page.video();
  await ctx.close(); await browser.close(); srv.close?.();
  const webm = video ? await video.path() : null;
  if (webm && fs.existsSync(webm)) {
    fs.mkdirSync(path.dirname(UT), { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-r', '30', '-movflags', '+faststart', UT]);
    const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', UT]).toString().trim();
    log(`Filmen: ${UT} (${(fs.statSync(UT).size / 1e6).toFixed(1)} MB, ${Math.round(+dur)} s)`);
  }
}
