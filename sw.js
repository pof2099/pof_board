// pof Board: App und Unterseiten liegen auf dem Gerät. Daten kommen vom Server, ohne Netz vom Gerät (index.html, vorrat.js)
const C='pof-board-v202',BILD='pof-bilder-1',FREMD='pof-fremd-1',FEST='pof-fest-1',GESEHEN='pof-gesehen-1',KLEIN='pof-thumbs-v1',FILES=['./','logos.js','versions.js','manifest.webmanifest','icon-192-v3.png','icon-512-v3.png','apple-touch-icon-v3.png','autoupdate.js','intro.js','pof.css','theme.js','fettstift.js','orb.js','zitate.js','fragebogen.js','einrichten.js','install.js','tasten.js','hand.js','vollbild.js','zoomen.js','stelle.js','vorrat.js','vorrat.json','fonts/martian-mono-latin-400-normal.woff2','fonts/martian-mono-latin-500-normal.woff2','fonts/geist-latin-400-normal.woff2','fonts/geist-latin-500-normal.woff2','fonts/geist-latin-600-normal.woff2','fonts/geist-mono-latin-400-normal.woff2'];
/* Fünf Fächer: C = diese Fassung der App. BILD = Bilder der Seiten. FREMD = Bibliotheken mit fester Nummer. FEST = absichtlich behalten (vorrat.js: KP-Board,
   Lernmappen, „Ohne Netz lesen“), GESEHEN = zuletzt gesehene Bilder der App, beide nach Kennung. Abmelden löscht FEST, GESEHEN und die Vorschaubilder. */
const SCOPE=self.registration.scope;
/* Schlüssel: Seiten ohne Anhang (?v=…, ?form=…) und index.html = Ordner, sonst nur ohne Zeitstempel. Sonst legt jedes Öffnen eine neue Kopie ab und findet die alte nie wieder */
const key=r=>{const u=new URL(r.url||r,SCOPE);u.hash='';if(/(\/|\.html)$/.test(u.pathname)){u.search='';u.pathname=u.pathname.replace(/index\.html$/,'')}else ['v','t'].forEach(k=>{if(/^\d{10,}$/.test(u.searchParams.get(k)||''))u.searchParams.delete(k)});return u.href};
const viele=async(L,n,f)=>{let i=0;await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(i<L.length)await f(L[i++])}))};
/* Nur holen, was sich geändert hat: Der Server vergleicht die Marke (etag) und schickt sonst nichts */
async function frisch(u,da){const et=da&&da.headers.get('etag');const x=await fetch(u,et?{cache:'no-store',credentials:'same-origin',headers:{'if-none-match':et}}:{cache:'no-cache',credentials:'same-origin'});if(x.status===304&&da)return da;if(x.ok)return x;if(x.status===404||x.status===410)return null;throw new Error(x.status+' '+u)}
/* Inhalt vergleichen: GitHub gibt nach jedem Veröffentlichen allen Dateien eine neue Marke. Die Prüfsummen stehen in vorrat.json (tools/offline.py) */
const quer=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)).slice(0,5),x=>x.toString(16).padStart(2,'0')).join('');
/* Neue Fassung: Alles, was die alte ohne Netz konnte, holt die neue zuerst, dann übernimmt sie. Unterseiten und Schriften, die gleich geblieben sind, wandern ohne Netz hinüber. Reißt das Netz dabei ab, bleibt die alte vollständig stehen und es geht später von vorn los. */
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(C),n=(await caches.keys()).filter(x=>x.startsWith('pof-board-')&&x!==C).pop(),alt=n&&await caches.open(n),kern=new Set(FILES.map(f=>key(new URL(f,SCOPE).href))),L=new Set(kern),S=new Map();
  if(alt)try{const J=await(await fetch(SCOPE+'vorrat.json',{cache:'no-cache'})).json();J.seiten.forEach((p,i)=>S.set(SCOPE+p,J.summen[i]))}catch(q){}
  if(alt)for(const r of await alt.keys())if(r.url.startsWith(SCOPE))L.add(key(r.url));
  await viele([...L],6,async u=>{const a=alt&&await alt.match(u),s=a&&(!kern.has(u)||RUHT.test(u))&&S.get(u);if(s&&s===await quer(await a.clone().arrayBuffer())){await c.put(u,a);return}
    const x=await frisch(u,a);if(x)await c.put(u,x);else if(kern.has(u))throw new Error('fehlt: '+u)});await self.skipWaiting()})())});
/* Nur alte App-Hüllen löschen. Bilder, fremde Skripte und die Daumenbilder der Boards (pof-thumbs-v1) bleiben: Sonst lädt nach jeder neuen Version alles neu. */
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pof-board-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const hat=(wo,k,o)=>caches.match(k,Object.assign({cacheName:wo},o));
/* Kopie suchen: erst diese Fassung, dann Festes und Bilder; ohne Netz genügt dieselbe Datei mit anderem Anhang (druck.js?r=2) */
const such=async(k,egal)=>await hat(C,k)||await hat(FEST,k)||await hat(BILD,k)||(egal&&k.includes('?')?await hat(C,k,{ignoreSearch:true})||await hat(FEST,k,{ignoreSearch:true}):undefined);
const lege=async(wo,k,x)=>{try{if(await hat(FEST,k))wo=FEST;else if(+x.headers.get('content-length')>3e6)return;const c=await caches.open(wo);await c.put(k,x);if(wo===BILD){const L=await c.keys();if(L.length>600)await Promise.all(L.slice(0,L.length-500).map(q=>c.delete(q)))}}catch(e){}};
const vomNetz=r=>fetch(r.url,{cache:'no-cache',credentials:'same-origin'});
const RUHT=/\.(jpe?g|png|webp|gif|svg|woff2?)$/i;
/* Diese Ordner bekommen neue Bilder unter altem Namen (kp_board.py, fuer_app.py, verlauf.py): dort wie bei Seiten immer erst den Server fragen */
const WECHSELT=/\/(boards|posten|verlauf|claude_bilder)\//;
/* Fremde Skripte mit fester Versionsnummer (three.js, Leaflet, pdf.js …) ändern sich nie */
const NUMMER=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+\/|cdnjs\.cloudflare\.com\/ajax\/libs\/[\w.-]+\/\d+\.\d+)/;
const fremdHolen=u=>fetch(u,{mode:'cors',credentials:'omit'});
/* Bilder aus dem Speicher der App. Der Link wechselt täglich, die Kennung nie: einmal geladen, kommt jedes Bild vom Gerät */
const SPEICHER=/^https:\/\/bvsjsqdebwnfdqietxbd\.supabase\.co\/storage\/v1\/object\/sign\/(blobs|snaps)\/([\w.-]+)\?/;
/* Ein Bild, das ohne Netz nicht da ist: ein stilles leeres Feld statt des kaputten Zeichens */
const LEER=r=>r.destination==='image'?new Response('<svg xmlns="http://www.w3.org/2000/svg" width="121" height="91" viewBox="0 0 120 90"><path d="M52 52l7-8 5 5 3-3 5 6zM50 36h20v18H50z" fill="none" stroke="#8e8e89" stroke-opacity=".55" stroke-linejoin="round"/></svg>',{headers:{'content-type':'image/svg+xml','cache-control':'no-store'}}):Response.error();
const alsBild=(b,typ)=>new Response(b,{headers:{'content-type':typ||b.type||'image/jpeg','content-length':String(b.size),'x-am':String(Date.now())}});/* ohne den Link, darin steckt ein Schlüssel */
async function speicherBild(e,r,m){const k='https://pof-bild/'+(m[1]==='blobs'?'':m[1]+'/')+m[2],f=await hat(FEST,k);if(f)return f;const a=await hat(GESEHEN,k);
  if(a){if(Date.now()-(+a.headers.get('x-am')||0)>864e5){const x=a.clone();e.waitUntil(x.blob().then(async b=>(await caches.open(GESEHEN)).put(k,alsBild(b))).catch(()=>{}))}return a}/* einmal am Tag nach hinten rücken: Was benutzt wird, bleibt */
  try{if(/token=ohne-netz$/.test(r.url))throw 0;const x=await fetch(r.url,{mode:'cors',credentials:'omit'});
    if(x.ok){const y=x.clone();e.waitUntil((async()=>{const b=await y.blob();if(b.size>4e6)return;const c=await caches.open(GESEHEN);await c.put(k,alsBild(b));const L=await c.keys();if(L.length>600)await Promise.all(L.slice(0,L.length-500).map(q=>c.delete(q)))})().catch(()=>{}))}return x}
  catch(q){return await hat(KLEIN,'https://pof-thumb/'+m[2])||LEER(r)}}
/* PDF, das für unterwegs behalten wird: pdf.js holt es in Stücken */
async function pdf(r,k){const a=await hat(FEST,k);if(!a)return fetch(r);const m=/^bytes=(\d+)-(\d*)$/.exec(r.headers.get('range')||'');if(!m)return a;const b=await a.blob(),x=+m[1],z=m[2]?Math.min(+m[2],b.size-1):b.size-1;
  return new Response(b.slice(x,z+1),{status:206,headers:{'content-type':'application/pdf','content-range':`bytes ${x}-${z}/${b.size}`,'content-length':String(z-x+1),'accept-ranges':'bytes'}})}
/* Seiten und Skripte nie aus dem Kurzzeitgedächtnis des Browsers: GitHub erlaubt ihm 10 Minuten, nach einem Update liefe dann eine neue Seite mit alten Skripten. So fragt er jedes Mal hier */
const jedesMal=x=>{if(!x||!x.ok)return x;const h=new Headers(x.headers);h.set('cache-control','no-cache');return new Response(x.body,{status:x.status,statusText:x.statusText,headers:h})};
/* Woher eine Seite kam (Netz oder Kopie). Ihre Skripte und Stile kommen dann von derselben Stelle: nie eine neue Seite mit alten Skripten, und eine Kopie öffnet ganz ohne Warten. */
const ART=new Map(),SATZ=new Map(),EBEN=new Map(),merkIn=(M,k,v)=>{M.set(k,v);if(M.size>60)M.delete(M.keys().next().value)};
const teile=(t,k)=>new Set([...t.matchAll(/(?:src|href)="([^":]+\.(?:js|css)(?:\?[^"]*)?)"|from\s*['"](\.{1,2}\/[^'":]+\.js)['"]/g)].map(m=>key(new URL(m[1]||m[2],k).href)).filter(u=>u.startsWith(SCOPE)));
/* Eine Seite wird erst abgelegt, wenn auch ihre eigenen Skripte da sind. Reißt das Netz mittendrin ab, bleibt der alte, passende Satz liegen.
   Erst kommt die Seite dran: Ihre Skripte lädt sie selbst, hier werden sie mitgenommen (EBEN), nur was dann noch fehlt, wird geholt */
async function satz(k,t,x,T){try{for(let i=0;i<10&&[...T].some(u=>!EBEN.has(u));i++)await new Promise(r=>setTimeout(r,400));const R=await Promise.all([...T].map(async u=>{const a=await (EBEN.get(u)||Promise.resolve()).catch(()=>null)||await fetch(u,{cache:'no-cache',credentials:'same-origin'});if(a.status===404)return null;if(!a.ok)throw 0;return[u,a.clone()]}));const c=await caches.open(C);for(const q of R)if(q)await c.put(q[0],q[1]);await c.put(k,x)}catch(e){}}
/* Ohne Netz eine Seite, die noch nicht auf dem Gerät liegt: ein Satz statt der ganzen App noch einmal (App in der App). Kommt das Netz, lädt sie von selbst. */
const OHNE=()=>new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ohne Netz</title><link rel="stylesheet" href="'+SCOPE+'pof.css" data-pof-css><script src="'+SCOPE+'theme.js"></script><body style="min-height:90vh;display:grid;place-content:center;text-align:center;padding:0 32px"><p style="margin:0;font-weight:500">Ohne Netz</p><p class="sub" style="margin:6px 0 0">Diese Seite liegt noch nicht auf dem Gerät.<br>Sie kommt von selbst, sobald wieder Netz da ist.</p><script>(function(){var P=window.parent,f=function(){try{if(P.pofNetz&&P.pofNetz().ohne)return}catch(e){}location.reload()};addEventListener("online",f);try{P.addEventListener("pofnetz",f)}catch(e){}})()</script></body></html>',{headers:{'content-type':'text/html; charset=utf-8'}});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.cache==='no-store')return;const u=new URL(r.url),bild=SPEICHER.exec(r.url);
 if(bild){e.respondWith(speicherBild(e,r,bild));return}
 if(u.origin!==location.origin){if(NUMMER.test(r.url))e.respondWith((async()=>{const a=await hat(FREMD,r.url);if(a)return a;try{const x=await fremdHolen(r.url);if(x.ok)e.waitUntil(lege(FREMD,r.url,x.clone()));return x}catch(q){return fetch(r)}})());return}
 const nav=r.mode==='navigate',ruht=!nav&&RUHT.test(u.pathname),k=key(r);
 if(/\.pdf$/i.test(u.pathname)&&!nav){e.respondWith(pdf(r,k));return}
 if(r.headers.has('range'))return;
 /* Bilder und Schriften: sofort die Kopie. Ist sie älter als ein Tag, wird sie im Hintergrund erneuert, das nächste Mal ist das neue Bild da. */
 if(ruht&&!WECHSELT.test(u.pathname)){e.respondWith((async()=>{const a=await such(k);const alt=!a||Date.now()-(Date.parse(a.headers.get('date'))||0)>864e5;
   if(alt){const n=vomNetz(r).then(x=>{if(x.status===200)e.waitUntil(lege(BILD,k,x.clone()));return x});if(!a)return n;e.waitUntil(n.then(()=>{},()=>{}))}return a})().catch(async()=>await hat(FEST,k.replace('/web/img/','/web/t/'),{ignoreSearch:true})||LEER(r)));return}/* großes Foto fehlt: das kleine zeigen */
 /* Seiten, Skripte, JSON: beim Server nachfragen. Antwortet er nicht schnell genug und es gibt eine Kopie, kommt die Kopie; die neue Fassung liegt dann fürs nächste Mal bereit.
    Eine Seite zählt erst, wenn sie ganz da ist: Auf gedrosseltem Netz (64 kbit/s) kommt der Anfang sofort und der Rest nach einer halben Minute */
 let ablage,klon,ganz;const skript=!nav&&/\.(js|css)$/.test(u.pathname),n=vomNetz(r).then(x=>{if(skript)klon=x.clone();if(x.status===200){
   if(nav&&/html/.test(x.headers.get('content-type')||'')){const y=x.clone(),t=x.clone().text(),T=t.then(q=>teile(q,k));ganz=t;if(e.resultingClientId)merkIn(SATZ,e.resultingClientId,T.catch(()=>new Set()));ablage=T.then(async S=>satz(k,await t,y,S)).catch(()=>{})}
   else{const y=x.clone();ablage=(async()=>{const S=SATZ.get(e.clientId);if(S&&(await S).has(k)&&await hat(C,k))return;await lege(ruht?BILD:C,k,y)})()}}return x});if(skript){merkIn(EBEN,k,n.then(()=>klon));EBEN.get(k).catch(()=>{});setTimeout(()=>EBEN.delete(k),20000)}e.waitUntil(n.then(()=>ablage,()=>{}));
 e.respondWith((async()=>jedesMal(await (async()=>{const a=await such(k,true),art=ART.get(e.clientId),merk=w=>{if(nav&&e.resultingClientId&&!ART.has(e.resultingClientId))merkIn(ART,e.resultingClientId,w)};/* die erste Antwort zählt */
  if(!a)return n.then(x=>{merk('netz');return x}).catch(async()=>nav?(r.destination==='iframe'?OHNE():await such(SCOPE)||Response.error()):LEER(r));
  if(art==='kopie'&&!ruht&&r.destination!=='document')return a;/* die App selbst fragt bei jedem Start den Server, auch nach einem Start ohne Netz */
  const warte=nav?600:art==='netz'?4000:600;
  return Promise.race([n.then(async x=>{if(nav)await ganz;merk(x.ok?'netz':'kopie');return x.ok?x:a}).catch(()=>{merk('kopie');return a}),new Promise(ok=>setTimeout(()=>{merk('kopie');ok(a)},warte))])})()))())});
