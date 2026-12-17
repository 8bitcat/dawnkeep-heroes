// Snabbtest: knappar i rutor som öppnar en ny ruta (vapenraden, gruppens platser, Språk). node tools/knapptest.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const port = 8983, srv = await startServer(port), br = await chromium.launch();
const page = await br.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForFunction(() => window.__sh?.ready, null, { timeout: 15000 });
const st = () => page.evaluate(() => ({ modal: window.__sh.G.modal, q: window.__sh.G.queue.length, d: window.__sh.G.mdata }));
async function tap(nm) {
  await page.waitForTimeout(300);
  const p = await page.evaluate((n) => { const { G, V } = window.__sh; const r = G.rects[n]; if (!r) return null; const k = window.innerWidth / V.W; return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k }; }, nm);
  if (!p) throw new Error('saknar ruta ' + nm);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(300);
}
const ut = [];
const kolla = async (namn, vant) => { const s = await st(); const ok = s.modal === vant && s.q === 0; ut.push(`${ok ? '✓' : '✗'} ${namn}: modal=${s.modal} kö=${s.q}`); return ok; };
await page.evaluate(() => { const { G, S } = window.__sh; S.seen.guide = 99; G.go('guild'); G.show('hero', { id: S.heroes[0].id }); });
await tap('slot_w'); await kolla('Vapen i hjälterutan', 'gear'); await tap('modal_x'); await kolla('Tillbaka till hjälterutan', 'hero');
await page.evaluate(() => window.__sh.G.close());
await page.evaluate(() => { const { G } = window.__sh; G.modal = null; G.queue.length = 0; G.show('more'); });
await tap('row_globe'); await kolla('Språk i inställningarna', 'lang');
await page.evaluate(() => { const { G } = window.__sh; G.modal = null; G.queue.length = 0; });
await page.evaluate(() => { const { G } = window.__sh; G.go('keep'); });
await page.waitForTimeout(300);
await tap('fight'); const s0 = await st();
if (s0.modal === 'prep') { await tap('party_0'); await kolla('Plats i gruppen (förberedelsen)', 'pick'); const d = await st(); ut.push(`  back=${!!d.d?.back}`); await tap('modal_x'); await kolla('Tillbaka till förberedelsen', 'prep'); } else ut.push('✗ Strid! öppnade ' + s0.modal);
console.log(ut.join('\n')); if (errs.length) console.log('FEL:', errs.join(' | '));
await br.close(); srv.close();
