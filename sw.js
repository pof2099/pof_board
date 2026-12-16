// pof Board: App-Hülle offline bereithalten; Daten kommen immer frisch vom Server
const C='pof-board-v157',FILES=['./','logos.js','versions.js','index.html','manifest.webmanifest','icon-192-v3.png','icon-512-v3.png','apple-touch-icon-v3.png','autoupdate.js','intro.js','pof.css','theme.js','fettstift.js','fonts/martian-mono-latin-400-normal.woff2','fonts/martian-mono-latin-500-normal.woff2','fonts/geist-latin-400-normal.woff2','fonts/geist-latin-500-normal.woff2','fonts/geist-latin-600-normal.woff2','fonts/geist-mono-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 /* Seiten, Skripte, JSON: immer beim Server nachfragen (GitHub cached sonst 10 Min.); Bilder dürfen aus dem Cache */
 const fresh=e.request.mode==='navigate'||!/\.(jpe?g|png|webp|gif|svg|woff2?)$/i.test(u.pathname);
 e.respondWith((fresh?fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
