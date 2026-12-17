// Granskningsfilmen till App Review (engelska, stående iPhone-format 720×1564), inspelad ur spelet med Playwright:
//   node tools/granskningsfilm.mjs [ut.mp4]        → app/store/granskningsfilm.mp4
// Visar: första starten (matchen mot Mudhollow med de tre tipsen), en hel match med sikte, skruv och svepning,
// spelets egen fråga om notiser efter vinsten, ligakartan, stenarna, butiken, dagens is med vänner, inställningarna
// med «How to play» och «More games». Alla kast görs med riktiga drag och tryck på skärmen; vart siktet ska räknas
// fram med spelets egen kastplanerare, så att filmen visar en vunnen match.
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
  { kod: '222333', namn: 'Frosty Toad', rang: 5, streak: 9, inne: true, idag: { stjarnor: 3, tips: 3, ledtradar: 2 } },
  { kod: '555111', namn: 'Mossy Lantern', rang: 3, streak: 4, inne: false, idag: { stjarnor: 2, tips: 11, ledtradar: 3 } },
  { kod: '777444', namn: 'Pip Puddle', rang: 2, streak: 0, inne: false, idag: null },
] };

const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, bypassCSP: true, locale: 'en-US', recordVideo: { dir: DIR, size: { width: W, height: H } } });
await ctx.addInitScript(INIT);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e?.message || e)));
await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('**/8bitcat.github.io/**', (r) => r.fulfill({ status: 404, body: '' }));
await page.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: JSON.stringify(VANNER) }));
// notch: säkra marginaler som på en iPhone. testnotis: spelets egen notisfråga visas (iOS-rutan finns bara i appen).
// testkop: butikens knappar står som i appen; inget köp görs i filmen.
await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&notch&testnotis&testkop`);
await page.waitForFunction(() => window.__pp?.ready);

// ---------- hjälpare (logiska koordinater = spelets 360-bredd) ----------
const P = (lx, ly) => page.evaluate(([x, y]) => { const v = window.__pp.V, r = document.getElementById('game').getBoundingClientRect(); return [r.left + x * r.width / v.W, r.top + y * r.height / v.H]; }, [lx, ly]);
const V = () => page.evaluate(() => ({ ...window.__pp.V }));
const st = () => page.evaluate(() => { const p = window.__pp, m = p.currentMatch(); return { screen: p.G.screen, modal: p.G.modal, phase: m?.phase, turn: m?.turn, kind: m?.kind, score: m?.score, thrown: m?.thrown, spin: m?.spin, q: p.G.queue?.length || 0 }; });
const hits = async () => { await sleep(150); return page.evaluate(() => (window.__pp.hits || []).map((h) => ({ ...h }))); };
async function tap(lx, ly, paus = 700) {
  const [x, y] = await P(lx, ly);
  await page.evaluate(([x, y]) => window.__dot(x, y), [x, y]);
  await sleep(120);
  await page.mouse.move(x, y); await page.mouse.down(); await sleep(90); await page.mouse.up();
  await sleep(paus);
}
const tapHit = (h, paus) => tap(h.x + h.w / 2, h.y + h.h / 2, paus);
async function drag(x0, y0, x1, y1, ms = 900, hold = 500) {
  const [a, b] = await P(x0, y0), [c, d] = await P(x1, y1), n = Math.max(8, Math.round(ms / 30));
  await page.evaluate(([x, y]) => window.__finger(x, y, true), [a, b]);
  await page.mouse.move(a, b); await page.mouse.down();
  for (let i = 1; i <= n; i++) { const t = i / n, x = a + (c - a) * t, y = b + (d - b) * t; await page.mouse.move(x, y); await page.evaluate(([x, y]) => window.__finger(x, y, true), [x, y]); await sleep(ms / n); }
  await sleep(hold);
  await page.mouse.up();
  await page.evaluate(() => window.__finger(0, 0, false));
}
// gnugga fram och tillbaka (svepa) i ms millisekunder
async function rub(ms) {
  const v = await V(), y = v.H * 0.62, [a, b] = await P(v.W * 0.3, y), [c, d] = await P(v.W * 0.7, y + 14);
  await page.mouse.move(a, b); await page.mouse.down();
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < ms) { const [x, yy] = k++ % 2 ? [a, b] : [c, d]; await page.mouse.move(x, yy, { steps: 3 }); await page.evaluate(([x, y]) => window.__finger(x, y, true), [x, yy]); }
  await page.mouse.up();
  await page.evaluate(() => window.__finger(0, 0, false));
}
async function until(f, max = 30000, step = 150) { for (let t = 0; t < max; t += step) { const s = await st(); if (f(s)) return s; await sleep(step); } return st(); }
// ett kast: spelets kastplanerare räknar fram vinkel, kraft och skruv, och kastet görs sedan med ett riktigt drag
async function myThrow({ sweep = 0, slow = false } = {}) {
  const plan = await page.evaluate(async () => {
    const { plan } = await import('./js/ai.js'), M = window.__pp.currentMatch();
    const others = M.stones.filter((s) => s !== M.cur), left = 3 - M.thrown.me;
    const g = plan(others, M.ice, M.cur, 'me', left, 1, () => 0.5); let r; do { r = g.next(); } while (!r.done); return r.value;
  });
  const v = await V(), s = await st();
  // skruven: tryck på bågen längst ner om planen vill åt andra hållet
  if (Math.sign(plan.spin) !== Math.sign(s.spin) || Math.abs(s.spin) < 0.9) {
    const w = Math.min(v.cw - 16, 220), rx = Math.round(v.W / 2 - w / 2), ry = v.H - v.bot - 46 + 4, bw = w - 60;
    await tap(rx + w / 2 + Math.sign(plan.spin) * (bw / 2 + 4), ry + 19, slow ? 1400 : 700);
  }
  const speed = Math.max(92, Math.min(196, plan.speed)), len = 10 + (speed - 92) / 104 * 110;
  const dx = -len * Math.sin(2 * plan.angle), dy = len * Math.cos(2 * plan.angle);
  const x0 = v.W / 2, y0 = v.top + 38 + (v.H - v.bot - 46 - v.top - 38) * 0.32;
  await drag(x0, y0, x0 + dx, y0 + dy, slow ? 1300 : 800, slow ? 900 : 450);
  if (sweep) { await sleep(500); await rub(sweep); }
}
// stänger rutorna i kön: resultat → «League map», notiser → «Yes, remind me», övriga → första knappen eller krysset
// (aldrig en köpknapp: butiken, stenarna, dagens is m.fl. stängs med krysset)
async function clearModals(paus = 2600) {
  for (let i = 0; i < 10; i++) {
    const s = await st(); if (!s.modal) return;
    await sleep(paus);
    const h = (await hits()).filter((b) => !(b.x === 0 && b.y === 0));
    const btn = h.filter((b) => b.w > 60 && b.h <= 32), x = h.find((b) => b.w === 24 && b.h === 24);
    if (s.modal === 'result') await tapHit(btn[btn.length - 1], 1500);
    else if (['notis', 'reward'].includes(s.modal) && btn.length) await tapHit(btn[0], 1500);
    else if (x) await tapHit(x, 1500);
    else throw new Error('filmen: hittar inget kryss i ' + s.modal);
  }
}
// en rad överst i filmen när den går fortare än verkligt
const fart = (f) => page.evaluate((f) => { window.__fart = f; let d = document.getElementById('__fartlapp'); if (!d) { d = document.createElement('div'); d.id = '__fartlapp'; d.style.cssText = 'position:fixed;z-index:9;right:14px;top:150px;padding:6px 12px;border-radius:10px;background:rgba(18,26,42,.75);color:#fff;font:700 22px system-ui'; document.body.appendChild(d); } d.textContent = f + '× speed'; d.style.display = f > 1 ? 'block' : 'none'; }, f);
const home = async () => { await page.evaluate(() => { const p = window.__pp; if (p.G.screen !== 'home') p.G.go('home'); }); await sleep(600); };
const homeHits = async () => (await hits()).filter((b) => !(b.x === 0 && b.y === 0));

try {
  log('1 första starten: matchen mot Mudhollow med tipsen');
  await until((s) => s.phase === 'aim' && s.turn === 'me', 20000);
  await sleep(2500);
  let n = 0;
  for (;;) {
    const s = await until((s) => (s.phase === 'aim' && s.turn === 'me') || s.phase === 'over' || s.screen !== 'match', 60000);
    if (s.phase === 'over' || s.screen !== 'match') break;
    n++;
    if (n === 4) await fart(2);    // omgång 2–4 i dubbel fart, så att filmen inte blir för lång
    await myThrow({ slow: n <= 2, sweep: n === 1 ? 2200 : n === 4 ? 1200 : 0 });
    await sleep(300);
  }
  let s = await until((s) => s.screen === 'home' && s.modal, 15000);
  await fart(1);
  log(`  matchen slut: ${JSON.stringify(s.score)} efter ${n} kast`);
  log('2 resultatet, priset och spelets egen fråga om notiser');
  await clearModals();
  log('3 ligakartan');
  await home(); await sleep(3500);
  let h = await homeHits();
  const tabs = h.filter((b) => b.h === 38).sort((a, b) => a.x - b.x);   // Daily, Stones, Shop, Friends
  log('4 stenarna');
  await tapHit(tabs[1], 3500);
  { const hh = await homeHits(), tabS = hh.filter((b) => b.h === 22 && b.w > 90); if (tabS[1]) { await tapHit(tabS[1], 2500); await tapHit(tabS[0], 1200); } }
  await clearModals(400);
  log('5 butiken');
  await tapHit(tabs[2], 5000);
  await clearModals(200);
  log('6 dagens is med vänner');
  await tapHit(tabs[0], 1500);
  await until((s) => s.phase === 'aim' && s.turn === 'me', 15000);
  await sleep(1500);
  for (let k = 0; k < 3; k++) {
    const s2 = await until((s) => (s.phase === 'aim' && s.turn === 'me') || s.phase === 'over' || s.screen !== 'match', 30000);
    if (s2.phase === 'over' || s2.screen !== 'match') break;
    await myThrow({ sweep: k === 0 ? 900 : 0 });
  }
  await until((s) => s.modal === 'daily', 20000);
  await sleep(5000);
  await clearModals(300);
  log('7 inställningarna: How to play och More games');
  await home(); await sleep(800);
  h = await homeHits();
  const top = h.filter((b) => b.w === 28 && b.h === 28).sort((a, b) => a.x - b.x);   // svit, inställningar, gåva, tabell
  await tapHit(top[1], 3000);
  let sh = (await homeHits()).filter((b) => b.h === 24 && b.w > 100);
  await tapHit(sh[4], 2500);                                  // How to play
  for (let k = 0; k < 5; k++) { const g = (await homeHits()).filter((b) => b.h === 24 && b.w > 60).sort((a, b) => a.x - b.x); await tapHit(g[g.length - 1], 2600); }
  await tapHit(top[1], 1500);
  sh = (await homeHits()).filter((b) => b.h === 24 && b.w > 100);
  await tapHit(sh[0], 5000);                                  // More games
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
