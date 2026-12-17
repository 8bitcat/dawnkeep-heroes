import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1280, height: 1300 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://127.0.0.1:${PORT}/tools/heroprov.html`); await pg.waitForFunction(() => window.klar, null, { timeout: 8000 }).catch(() => {});
await pg.screenshot({ path: 'shots/heroprov.png' }); console.log(errs.join('\n') || 'ok'); await br.close(); srv.close();
