// pof Board: App-Hülle offline bereithalten; Daten kommen immer frisch vom Server
const C='pof-board-v181',BILD='pof-bilder-1',FREMD='pof-fremd-1',FILES=['./','logos.js','versions.js','index.html','manifest.webmanifest','icon-192-v3.png','icon-512-v3.png','apple-touch-icon-v3.png','autoupdate.js','intro.js','pof.css','theme.js','fettstift.js','orb.js','zitate.js','fragebogen.js','einrichten.js','install.js','tasten.js','hand.js','vollbild.js','zoomen.js','stelle.js','fonts/martian-mono-latin-400-normal.woff2','fonts/martian-mono-latin-500-normal.woff2','fonts/geist-latin-400-normal.woff2','fonts/geist-latin-500-normal.woff2','fonts/geist-latin-600-normal.woff2','fonts/geist-mono-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))));self.skipWaiting()});
/* Nur alte App-Hüllen löschen. Bilder, fremde Skripte und die Daumenbilder der Boards (pof-thumbs-v1) bleiben: Sonst lädt nach jeder neuen Version alles neu. */
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pof-board-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* Schlüssel ohne Zeitstempel (v=…, t=…): sonst legt jedes Öffnen eine neue Kopie ab und findet die alte nie wieder */
const key=r=>{const u=new URL(r.url||r,location.href);['v','t'].forEach(k=>{if(/^\d{10,}$/.test(u.searchParams.get(k)||''))u.searchParams.delete(k)});u.hash='';return u.href};
const lege=async(wo,k,x)=>{try{if(+x.headers.get('content-length')>3e6)return;const c=await caches.open(wo);await c.put(k,x);if(wo===BILD){const L=await c.keys();if(L.length>600)await Promise.all(L.slice(0,L.length-500).map(q=>c.delete(q)))}}catch(e){}};
const vomNetz=r=>fetch(r.url,{cache:'no-cache',credentials:'same-origin'});
const RUHT=/\.(jpe?g|png|webp|gif|svg|woff2?)$/i;
/* Diese Ordner bekommen neue Bilder unter altem Namen (kp_board.py, fuer_app.py, verlauf.py): dort wie bei Seiten immer erst den Server fragen */
const WECHSELT=/\/(boards|posten|verlauf|claude_bilder)\//;
/* Fremde Skripte mit fester Versionsnummer (three.js, Leaflet, pdf.js …) ändern sich nie */
const FEST=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+\/|cdnjs\.cloudflare\.com\/ajax\/libs\/[\w.-]+\/\d+\.\d+)/;
const fremdHolen=u=>fetch(u,{mode:'cors',credentials:'omit'});
/* Woher eine Seite kam (Netz oder Kopie). Ihre Skripte und Stile kommen dann von derselben Stelle: nie eine neue Seite mit alten Skripten, und eine Kopie öffnet ganz ohne Warten. */
const ART=new Map();
/* Ohne Netz eine Seite, die noch nie offen war: im Fenster der App ein Satz statt der ganzen App noch einmal (App in der App) */
const OHNE=()=>new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kein Netz</title><link rel="stylesheet" href="'+self.registration.scope+'pof.css" data-pof-css><script src="'+self.registration.scope+'theme.js"></script><body style="min-height:90vh;display:grid;place-content:center;text-align:center;padding:0 32px"><p style="margin:0;font-weight:500">Kein Netz</p><p class="sub" style="margin:6px 0 0">Diese Seite war hier noch nie offen. Mit Netz einmal öffnen, dann geht sie auch ohne.</p></body></html>',{headers:{'content-type':'text/html; charset=utf-8'}});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.cache==='no-store'||r.headers.has('range'))return;const u=new URL(r.url);
 if(u.origin!==location.origin){if(FEST.test(r.url))e.respondWith((async()=>{const a=await caches.match(r.url,{cacheName:FREMD});if(a)return a;try{const x=await fremdHolen(r.url);if(x.ok)e.waitUntil(lege(FREMD,r.url,x.clone()));return x}catch(q){return fetch(r)}})());return}
 const nav=r.mode==='navigate',ruht=!nav&&RUHT.test(u.pathname),k=key(r);
 /* Bilder und Schriften: sofort die Kopie. Ist sie älter als ein Tag, wird sie im Hintergrund erneuert, das nächste Mal ist das neue Bild da. */
 if(ruht&&!WECHSELT.test(u.pathname)){e.respondWith((async()=>{const a=await caches.match(k);const alt=!a||Date.now()-(Date.parse(a.headers.get('date'))||0)>864e5;
   if(alt){const n=vomNetz(r).then(x=>{if(x.status===200)e.waitUntil(lege(BILD,k,x.clone()));return x});if(!a)return n;e.waitUntil(n.then(()=>{},()=>{}))}return a})().catch(()=>Response.error()));return}
 /* Seiten, Skripte, JSON: beim Server nachfragen. Antwortet er nicht schnell genug und es gibt eine Kopie, kommt die Kopie; die neue Fassung liegt dann fürs nächste Mal bereit. */
 const wo=ruht?BILD:C;let ablage;const n=vomNetz(r).then(x=>{if(x.status===200)ablage=lege(wo,k,x.clone());return x});e.waitUntil(n.then(()=>ablage,()=>{}));
 e.respondWith((async()=>{const a=await caches.match(k),art=ART.get(e.clientId),merk=w=>{if(nav&&e.resultingClientId&&!ART.has(e.resultingClientId)){ART.set(e.resultingClientId,w);if(ART.size>60)ART.delete(ART.keys().next().value)}};/* die erste Antwort zählt */
  if(!a)return n.then(x=>{merk('netz');return x}).catch(async()=>nav&&r.destination==='iframe'?OHNE():nav&&await caches.match('index.html')||Response.error());
  if(art==='kopie'&&!ruht)return a;
  const warte=nav?600:art==='netz'?4000:600;
  return Promise.race([n.then(x=>{merk(x.ok?'netz':'kopie');return x.ok?x:a},()=>{merk('kopie');return a}),new Promise(ok=>setTimeout(()=>{merk('kopie');ok(a)},warte))])})())});
/* Vorladen: Seite samt ihren eigenen Skripten und Stilen, bei 3D-Seiten auch three.js und die benutzten Zusätze */
self.addEventListener('message',e=>{const L=e.data&&e.data.warm;if(!Array.isArray(L))return;e.waitUntil((async()=>{const c=await caches.open(C),f=await caches.open(FREMD);
 const hole=async(u,wo,holen)=>{if(await wo.match(u))return;const x=await holen(u);if(x.ok)await wo.put(u,x)};
 for(const p of L.slice(0,10)){try{const u=new URL(p,self.registration.scope);if(u.origin!==location.origin)continue;const r=await fetch(u.href,{cache:'no-cache'});if(!r.ok)continue;const t=await r.clone().text();await c.put(key(u.href),r);
  for(const m of t.matchAll(/(?:src|href)="([^":]+\.(?:js|css))(?:\?[^"]*)?"/g))await hole(new URL(m[1],u.href).href,c,q=>fetch(q,{cache:'no-cache'}));
  const drei=(t.match(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\/three\.module\.js/)||[])[0];if(drei){await hole(drei,f,fremdHolen);for(const m of t.matchAll(/['"]three\/addons\/([\w./-]+\.js)['"]/g))await hole(drei.replace(/build\/.*$/,'examples/jsm/')+m[1],f,fremdHolen)}}catch(x){}}})())});
