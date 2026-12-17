// Spelar igenom början som en ny spelare i iPhone-storlek och tar skärmbilder i shots/spela/:
// borgen → guiden → förberedelse → striden (guiden: Anfall, monster, Förmågor, Eld) → seger → nästa.
//   node tools/spela.mjs [lang] [bredd] [höjd]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
const OUT = new URL(`../shots/spela-${lang}-${W}-${Date.now() % 100000}/`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
console.log('bilder:', OUT);
fs.mkdirSync(OUT, { recursive: true });
const port = 8990 + Math.floor(Math.random() * 9);
const srv = await startServer(port);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('console: ' + m.text()); });
page.on('response', (r) => { if (r.status() === 404) miss.add(r.url().replace(/^.*?\/\/[^/]+\//, '')); });
const miss = new Set();
await page.goto(`http://127.0.0.1:${port}/index.html?lang=${lang}&testkop=1`);
await page.waitForFunction(() => window.__sh?.ready, null, { timeout: 15000 }).catch(() => errs.push('inte redo'));
await page.waitForTimeout(800);
let n = 0;
const shot = async (name) => { await page.screenshot({ path: `${OUT}${String(++n).padStart(2, '0')}-${name}.png` }); };
// tryck på en ruta i G.rects (logiska punkter → CSS-punkter)
async function tap(name, { wait = 400 } = {}) {
  const p = await page.evaluate((nm) => { const { G, V } = window.__sh; const r = G.rects[nm]; if (!r) return null; const k = window.innerWidth / V.W; return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k }; }, name);
  if (!p) { errs.push('saknar ruta: ' + name); return false; }
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(wait);
  return true;
}
const state = () => page.evaluate(() => { const { G, S, BT } = window.__sh; return { screen: G.screen, modal: G.modal, guide: S.seen.guide | 0, phase: BT.phase, menu: BT.menu, actor: BT.actor?.cls, over: BT.B?.over, rects: Object.keys(G.rects) }; });

await shot('borgen');
await tap('fight', { wait: 600 });
await shot('forberedelse');
await tap('go', { wait: 1500 });
await shot('strid-start');
// spela striden: följ guiden, annars anfall
for (let i = 0; i < 200; i++) {
  const s = await state();
  if (s.modal === 'result' || s.modal === 'defeat') break;
  if (s.screen !== 'battle') break;
  if (s.phase === 'menu') {
    if (s.menu === 'main') { if (s.actor === 'mage' && s.guide === 4) { await tap('cmd_skills'); await shot('guide-formagor'); } else { if (i < 3) await shot('guide-anfall'); await tap('cmd_attack'); } }
    else if (s.menu === 'skills') { if (s.rects.includes('skill_fire')) { await shot('guide-eld'); await tap('skill_fire'); } else await tap('cmd_attack'); }
    else if (s.menu === 'target') { if (i < 6) await shot('guide-monster'); const f = s.rects.find((r) => /^foe\d$/.test(r)); await tap(f); }
  } else await page.waitForTimeout(300);
}
await page.waitForTimeout(900);
await shot('seger');
const s1 = await state();
console.log('efter striden:', JSON.stringify({ ...s1, rects: undefined }));
if (s1.modal === 'result') { await tap('home', { wait: 900 }); console.log('efter hem:', JSON.stringify({ ...(await state()), rects: undefined })); }
await page.waitForTimeout(500);
for (let k = 0; k < 4; k++) { const s = await state(); if (!s.modal) break; await shot('ruta-' + s.modal); await page.evaluate(() => window.__sh.G.close()); await page.waitForTimeout(300); }
await shot('borgen-efter');
for (const t of ['heroes', 'map', 'shop', 'friends']) { await tap('tab_' + t, { wait: 700 }); await shot('flik-' + t); }
await tap('tab_heroes'); await tap('hero_row0', { wait: 600 }); await shot('hjalte');
await page.evaluate(() => window.__sh.G.close());
await tap('tab_keep'); await tap('b_forge', { wait: 500 }); await shot('smedja-byggnad'); await tap('openforge', { wait: 500 }); await shot('smedja');
await page.evaluate(() => window.__sh.G.close());
await tap('gift', { wait: 500 }); await shot('gava');
await page.evaluate(() => { window.__sh.G.close(); window.__sh.G.show('more'); }); await page.waitForTimeout(400); await shot('installningar');
console.log(errs.length ? errs.join('\n') : 'INGA FEL'); if (miss.size) console.log('saknas:', [...miss].slice(0, 40).join(' '));
await browser.close(); srv.close();
