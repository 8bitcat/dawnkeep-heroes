// Räknar fram monstrens xp och guld ur uppdragens nivåer och skriver in dem i data.js.
import fs from 'fs';
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};
const P=new URL('../js/data.js', import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
const D=await import('file:///'+P);
const xpNeed=(l)=>Math.round(18*Math.pow(l,1.65)), goldT=(l)=>Math.round(22*Math.pow(1.175,l));
const acc={};const add=(m,x,g)=>{(acc[m]??={x:[],g:[]});acc[m].x.push(x);acc[m].g.push(g);};
const quests=D.REGIONS.flatMap((R,r)=>R.quests.map(q=>({...q,r})));
for(const q of quests){ if(q.boss) continue; const ks=q.waves.flat(); for(const m of ks) add(m,0.45*xpNeed(q.lvl)/ks.length,1.0*goldT(q.lvl)/ks.length); }
const out={};const avg=(a)=>a.reduce((s,v)=>s+v,0)/a.length;
for(const [m,v] of Object.entries(acc)) out[m]={xp:Math.round(avg(v.x)),gold:Math.round(avg(v.g))};
// monster som bara finns i jakter: snittet av områdets andra monster
D.BOUNTY_POOL.forEach((pool,r)=>{const known=pool.filter(m=>out[m]);for(const m of pool) if(!out[m]) out[m]={xp:Math.round(avg(known.map(k=>out[k].xp))),gold:Math.round(avg(known.map(k=>out[k].gold)))};});
for(const q of quests){ if(!q.boss) continue; const ks=q.waves.flat(); const b=ks.find(m=>D.MONSTERS[m].boss); let sx=0,sg=0; for(const m of ks) if(m!==b){sx+=out[m].xp;sg+=out[m].gold;}
  out[b]={xp:Math.round(0.9*xpNeed(q.lvl)-sx),gold:Math.round(2.0*goldT(q.lvl)-sg)}; }
let s=fs.readFileSync(P,'utf8');
for(const [m,v] of Object.entries(out)){ const re=new RegExp("(\\n  "+m+": \\{[^\\n]*?)xp: \\d+, gold: \\d+"); const n=s.match(re); if(!n) throw m; s=s.replace(re,`$1xp: ${v.xp}, gold: ${v.gold}`); }
fs.writeFileSync(P,s);
console.log(JSON.stringify(out));
