// Laddas först av allt: provspelet sparar under egna nycklar (dawnkeep3d:…), så att det aldrig rör appens sparläge,
// och fungerar även där webbläsaren stänger av localStorage (då sparas bara i minnet under besöket).
const PRE = 'dawnkeep3d:';
let ls = null;
try { ls = window.localStorage; ls.setItem(PRE + 'prov', '1'); ls.removeItem(PRE + 'prov'); } catch { ls = null; }
const mem = {};
const lager = {
  getItem: (k) => { if (ls) { try { return ls.getItem(PRE + k); } catch { /* minnet */ } } return k in mem ? mem[k] : null; },
  setItem: (k, v) => { mem[k] = String(v); if (ls) { try { ls.setItem(PRE + k, String(v)); } catch { /* fullt */ } } },
  removeItem: (k) => { delete mem[k]; if (ls) { try { ls.removeItem(PRE + k); } catch { /* ok */ } } },
  clear: () => { for (const k of Object.keys(mem)) delete mem[k]; if (ls) { try { for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(PRE)) ls.removeItem(k); } } catch { /* ok */ } } },
};
try { Object.defineProperty(window, 'localStorage', { value: lager, configurable: true, writable: true }); } catch { /* globalThis */ }
if (globalThis.localStorage !== lager) { try { globalThis.localStorage = lager; } catch { /* ok */ } }
export const nollstall = () => lager.clear();
