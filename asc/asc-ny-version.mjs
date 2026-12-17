// Skapar version 1.1 i App Store Connect när 1.0 är klar hos Apple (kopierad från hollowmere-motel-night-desk 2026-12-15).
//   node asc/asc-ny-version.mjs [1.1]     → «SKAPAD <id>», «FINNS <id>» eller «VANTAR <läge för 1.0>» (exit 2)
// Nyckeln (94H7H2CY53) läses bara för att signera anropen och skrivs aldrig ut.
import fs from 'fs'; import crypto from 'crypto';
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6848601191', V = process.argv[2] || '1.1';
const key = fs.readFileSync(`C:/Users/palss/Downloads/AuthKey_${KID}.p8`, 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1100, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function call(method, p, body) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch('https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 429) { await new Promise((res) => setTimeout(res, 20000 * (i + 1))); continue; }
    const t = await r.text(); if (!r.ok) throw new Error(`${method} ${p} → ${r.status}: ${t.slice(0, 500)}`);
    return t ? JSON.parse(t) : null;
  }
  throw new Error('429 för många gånger');
}
const vers = (await call('GET', `/v1/apps/${APP}/appStoreVersions?limit=10`)).data;
const finns = vers.find((v) => v.attributes.versionString === V);
if (finns) { console.log('FINNS', finns.id, finns.attributes.appStoreState); process.exit(0); }
const forra = vers.find((v) => v.attributes.versionString !== V);
const klar = ['READY_FOR_SALE', 'PENDING_DEVELOPER_RELEASE', 'PROCESSING_FOR_APP_STORE', 'REPLACED_WITH_NEW_VERSION'];
if (forra && !klar.includes(forra.attributes.appStoreState)) { console.log('VANTAR', forra.attributes.versionString, forra.attributes.appStoreState); process.exit(2); }
const r = await call('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: V, releaseType: 'AFTER_APPROVAL' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
console.log('SKAPAD', r.data.id);
