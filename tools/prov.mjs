// Snabbprov: startar spelet i en iPhone-stor webbläsare, fångar konsolfel och tar skärmbilder i shots/prov-*.png.
//   node tools/prov.mjs [lang] [query]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'fs';
const lang = process.argv[2] || 'sv', extra = process.argv[3] || '';
const srv = await startServer(8984);
fs.mkdirSync('shots', { recursive: true });
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, hasTouch: true });
const fel = [];
pg.on('pageerror', (e) => fel.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 4).join(' | ')));
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fel.push('console: ' + m.text()); });
await pg.route('**/dawnkeep.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[{"kod":"222333","namn":"Frosty Toad","rang":3,"streak":4,"inne":true,"idag":{"stjarnor":2,"tips":12}}]}' }));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.goto(`http://127.0.0.1:8984/?lang=${lang}&notch${extra}`);
await pg.waitForTimeout(1500);
const shot = async (n) => { await pg.screenshot({ path: `shots/prov-${n}.png` }); console.log('shot', n); };
await shot('01-start');
fs.writeFileSync('shots/prov-fel.txt', fel.join('\n'));
console.log(fel.length ? fel.join('\n') : 'inga fel');
await b.close(); srv.close();
