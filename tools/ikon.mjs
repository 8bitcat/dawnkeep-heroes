// Ritar appikonen (assets/ui/appicon.png, 1024×1024) och startbilden (assets/ui/splash.png, 2732×2732) ur tools/ikon.html.
// app/build.mjs kopierar dem till app/ios/App/App/Assets.xcassets (utan alfakanal).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'fs';
const PORT = 9500 + Math.floor(Math.random() * 300); const srv = await startServer(PORT);
const b = await chromium.launch(); const pg = await b.newPage();
await pg.goto(`http://127.0.0.1:${PORT}/tools/ikon.html`); await pg.waitForFunction(() => window.__ut);
for (const [n, f] of [['appicon', 'ikon'], ['splash', 'splash']]) { const d = await pg.evaluate((f) => window.__ut[f](), f); fs.writeFileSync(`assets/ui/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('✓ assets/ui/' + n + '.png'); }
await b.close(); srv.close();
// Apple vill ha ikonen utan alfakanal: spara om som RGB
import { execFileSync } from 'child_process';
execFileSync('python', ['-c', "from PIL import Image\nfor f in ['assets/ui/appicon.png','assets/ui/splash.png']: Image.open(f).convert('RGB').save(f)"]);
console.log('✓ RGB utan alfa');
