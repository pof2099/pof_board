// pof Board: App-Hülle offline bereithalten; Daten kommen immer frisch vom Server
const C='pof-board-v180',FILES=['./','logos.js','versions.js','index.html','manifest.webmanifest','icon-192-v3.png','icon-512-v3.png','apple-touch-icon-v3.png','autoupdate.js','intro.js','pof.css','theme.js','fettstift.js','fonts/martian-mono-latin-400-normal.woff2','fonts/martian-mono-latin-500-normal.woff2','fonts/geist-latin-400-normal.woff2','fonts/geist-latin-500-normal.woff2','fonts/geist-latin-600-normal.woff2','fonts/geist-mono-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* Schlüssel ohne Zeitstempel (v=…, t=…): sonst legt jedes Öffnen eine neue Kopie ab und findet die alte nie wieder */
const key=r=>{const u=new URL(r.url||r,location.href);['v','t'].forEach(k=>{if(/^\d{10,}$/.test(u.searchParams.get(k)||''))u.searchParams.delete(k)});u.hash='';return u.href};
const put=async(r,res)=>{if(res&&res.status===200){const c=await caches.open(C);await c.put(key(r),res)}};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||e.request.cache==='no-store'||e.request.headers.has('range'))return;
 /* Seiten, Skripte, JSON: beim Server nachfragen. Antwortet er nicht binnen 0,7 s (langsames Netz) und es gibt eine Kopie, kommt sofort die Kopie
    und die neue Fassung wird im Hintergrund für das nächste Mal abgelegt. Bilder und Schriften: erst die Kopie. */
 const fresh=e.request.mode==='navigate'||!/\.(jpe?g|png|webp|gif|svg|woff2?)$/i.test(u.pathname);
 const netz=()=>(fresh?fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(r=>{const c=r.clone();put(e.request,c).catch(()=>{});return r});
 const n=fresh?netz():null;if(n)e.waitUntil(n.then(()=>{},()=>{}));
 e.respondWith((async()=>{const a=await caches.match(key(e.request));if(a&&!fresh)return a;
  if(!a)return (n||netz()).catch(async()=>{const h=e.request.mode==='navigate'&&await caches.match('index.html');return h||Response.error()});
  return Promise.race([n.then(r=>r.ok?r:a,()=>a),new Promise(ok=>setTimeout(()=>ok(a),700))])})())});
/* Vorladen: Seite samt ihren eigenen Skripten und Stilen */
self.addEventListener('message',e=>{const L=e.data&&e.data.warm;if(!Array.isArray(L))return;e.waitUntil((async()=>{const c=await caches.open(C);
 for(const p of L.slice(0,10)){try{const u=new URL(p,self.registration.scope);if(u.origin!==location.origin)continue;const r=await fetch(u.href,{cache:'no-cache'});if(!r.ok)continue;const t=await r.clone().text();await c.put(key(u.href),r);
  for(const m of t.matchAll(/(?:src|href)="([^":]+\.(?:js|css))(?:\?[^"]*)?"/g)){const v=new URL(m[1],u.href).href;if(!(await c.match(v))){const x=await fetch(v,{cache:'no-cache'});if(x.ok)await c.put(v,x)}}}catch(x){}}})())});
