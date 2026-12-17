// Prov för ljudfelet på iPhone (APPLE-FEL.md, Beacon Beat 5c97e93): Capacitors filserver svarar ljudfiler med
// status 0 (ok = false) fast filen kom. Provet låtsas vara den filservern: fetch() på audio/ ger en kort WAV med
// status 0 och ok = false. Ljudladdningen (js/sound.js loadBuf) ska då ändå avkoda filen. Motprov: status 404 ska
// INTE avkodas (då spelas syntljudet i stället).
//   node tools/ljud-status0-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const srv = await startServer(8985);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function kor(status) {
  const pg = await b.newPage();
  await pg.addInitScript((st) => {
    // 0,05 s tyst 16-bitars mono-WAV, 8 kHz
    const wav = () => {
      const n = 400, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
      return buf;
    };
    const orig = window.fetch.bind(window);
    window.__ljud = { hamtade: 0, avkodade: 0 };
    window.fetch = (u, o) => {
      if (/audio\//.test(String(u))) {
        window.__ljud.hamtade++;
        return Promise.resolve({ ok: st >= 200 && st < 300, status: st, arrayBuffer: async () => (st === 404 ? new ArrayBuffer(0) : wav()) });
      }
      return orig(u, o);
    };
    const AC = window.AudioContext;
    const dec = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (...a) { return dec.apply(this, a).then((x) => { window.__ljud.avkodade++; return x; }); };
  }, status);
  await pg.goto('http://127.0.0.1:8985/');
  const r = await pg.evaluate(async () => {
    const m = await import('/js/sound.js');
    m.preload();
    await new Promise((ok) => setTimeout(ok, 1500));
    return window.__ljud;
  });
  await pg.close();
  return r;
}

const noll = await kor(0), fyra = await kor(404);
console.log('status 0  :', noll);
console.log('status 404:', fyra);
let fel = 0;
if (!(noll.hamtade > 0 && noll.avkodade === noll.hamtade)) { console.log('FEL: status 0 kastades bort – ljudet blir tyst på iPhone'); fel++; }
if (fyra.avkodade !== 0) { console.log('FEL: 404 avkodades'); fel++; }
console.log(fel ? `${fel} fel` : 'inga fel: status 0 godtas, 404 ger syntljud');
await b.close(); srv.close();
process.exit(fel ? 1 : 0);
