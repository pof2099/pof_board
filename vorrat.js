/* vorrat.js: was für „ohne Netz“ auf dem Gerät liegt (26.12.2026). Die Dokumente selbst hält index.html (pofLager), die Dateien verteilt sw.js. Hier:
   1  der kleine Hinweis „ohne Netz, Stand 18:52“
   2  die ganze App: alle Seiten, Skripte und Bibliotheken aus vorrat.json, im Hintergrund, nicht nur die schon besuchten
   3  Großes für unterwegs, im WLAN und nach einem Ja auch über mobile Daten (Schalter in Einstellungen › Speicher): KP-Board, Lernmappen, Lernkarten, Bilder der Boards, kleine Fotos von Website, Shop, Posten und Verlauf
   4  „Ohne Netz lesen“ je Buch (Infoblatt in der Bibliothek)
   5  Auskunft und Leeren für Einstellungen › Speicher
   Neue Datei in der App? python3 tools/offline.py schreibt vorrat.json neu. */
(function(){'use strict';
if(window.top!==window||!window.pofNetz)return;
const D=document,FEST='pof-fest-1',GESEHEN='pof-gesehen-1',KLEIN='pof-thumbs-v1',BASIS=new URL('./',location.href).href,BILD='https://pof-bild/';
const pause=ms=>new Promise(r=>setTimeout(r,ms)),ruhe=()=>Promise.race([new Promise(r=>window.requestIdleCallback?requestIdleCallback(()=>r(),{timeout:4000}):setTimeout(r,60)),pause(4500)]);/* im Hintergrund meldet sich der Leerlauf nie */
const zeig=()=>{try{dispatchEvent(new Event('pofvorrat'))}catch(e){}},pof=()=>(window.pofWho&&pofWho().role)!=='gast',wert=(n,k)=>pofLager.lies(n,k);

/* ---------- 1 Hinweis: eine Randzeile oben, wie die Schrift am Filmrand. Weg, sobald wieder Kontakt da ist ---------- */
const H=D.createElement('div');H.id='pofNetz';H.setAttribute('role','status');H.hidden=true;D.body.appendChild(H);
D.head.insertAdjacentHTML('beforeend','<style id="pofnetz-css">#pofNetz{position:fixed;z-index:9990;left:50%;top:max(0px,calc(var(--sat,0px) - 12px));transform:translateX(-50%);max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;padding:0 8px;border-radius:0 0 3px 3px;background:var(--bg);color:var(--edge);font:400 9.5px/10px var(--rand);letter-spacing:.02em;font-variant-numeric:tabular-nums;animation:pofNetz .2s var(--ease,ease)}#pofNetz[hidden]{display:none}#pofNetz.acht{color:var(--amber)}@keyframes pofNetz{from{opacity:0}}@media(prefers-reduced-motion:reduce){#pofNetz{animation:none}}</style>');
const seitStart=Date.now();let warOhne=false,schon=0,dankT=0,streit=0;
const uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
function stand(t){if(!t)return'';const d=new Date(t),h=new Date(),g=new Date(h);g.setDate(h.getDate()-1);return d.toDateString()===h.toDateString()?uhr(t):d.toDateString()===g.toDateString()?'gestern '+uhr(t):d.toLocaleDateString('de-DE',{day:'numeric',month:'numeric'})+' '+uhr(t)}
function hinweis(){const n=pofNetz();let t='',a=false;const w=n.wartet?' · '+n.wartet+(n.wartet===1?' wartet':' warten'):'';
  if(!n.an)t='';else if(n.voll){t='Speicher voll, App offen lassen'+w;a=true}
  else if(n.ohne){t=(n.krank?'Server antwortet nicht':'ohne Netz')+(n.leer?', noch nichts auf diesem Gerät':n.stand?', Stand '+stand(n.stand):'')+w;if(!warOhne)schon=n.geschickt;warOhne=true}
  else if(!n.frisch&&!n.leer&&Date.now()-seitStart>4500)t='schwaches Netz, Stand '+stand(n.stand)+w;
  else if(warOhne&&n.frisch&&!n.wartet){warOhne=false;if(n.geschickt>schon){t='alles gesendet';clearTimeout(dankT);dankT=setTimeout(hinweis,2600)}}
  else if(warOhne&&n.wartet)t='sendet · '+n.wartet;
  if(H.textContent!==t)H.textContent=t;H.hidden=!t;H.classList.toggle('acht',a);
  if(n.streit>streit){streit=n.streit;if(window.pofToast)pofLager.kopien().then(K=>pofToast(K[0]&&K[0].grund?'Eine Änderung ging nicht: '+K[0].grund+' Deine Fassung liegt in Einstellungen › Speicher.':'Eine Stelle wurde auf zwei Geräten geändert. Deine Fassung liegt in Einstellungen › Speicher.'))}}
addEventListener('pofnetz',hinweis);setInterval(hinweis,20000);setTimeout(hinweis,4800);

/* ---------- 2 Die ganze App ---------- */
let nurSehen=false;/* ein anderes Fenster lädt schon: hier nur nachsehen */
let listeP=null;const Z={app:null,gross:null,laeuft:false,voll:false};
const liste=()=>listeP||(listeP=fetch('vorrat.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{listeP=null;throw e}));
const geht=()=>!pofNetz().ohne&&pofNetz().frisch,sparen=()=>{const n=navigator.connection;return !!(n&&n.saveData)};
const da=u=>caches.match(u,{ignoreVary:true});
async function viele(L,n,f){let i=0,aus=null;await Promise.all(Array.from({length:n},async()=>{while(i<L.length&&!aus){const x=L[i++];try{await f(x)}catch(e){aus=e}}}));if(aus)throw aus}
/* Bibliotheken für 3D nur, wo es 3D gibt: Gäste ohne Maker Space, Roboter und Modellbau brauchen sie nicht */
const mit3D=()=>pof()||['maker','robot','modellbau'].some(k=>D.querySelector('#home [data-k="'+k+'"][data-g="frei"]'));
const quer=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)).slice(0,5),x=>x.toString(16).padStart(2,'0')).join('');
let appT=0;
async function app(){if(Z.app&&Z.app.da>=Z.app.von&&Date.now()-appT<18e5)return true;
  /* Erst die Skripte, dann die Seiten: Was da ist, ist dann auch ganz da. Bei einer neuen Liste einmal nachrechnen, ob der Inhalt noch stimmt */
  const J=await liste(),dreiD=mit3D()&&!sparen(),html=/(\/|\.html)$/,W=J.seiten.map((p,i)=>[BASIS+p,J.summen[i]]),S=new Map(W),L=W.map(x=>x[0]).sort((a,b)=>html.test(a)-html.test(b)).concat(J.fremd.filter(u=>dreiD||!/three@|manifold/.test(u))),neu=(await wert('meta','appNr'))!==J.nr,alt=[];let fehlt=[];
  for(let i=0;i<L.length;i++){const u=L[i],a=await da(u);if(!a)fehlt.push(u);else if(neu&&S.has(u)&&await quer(await a.arrayBuffer())!==S.get(u))alt.push(u);if(i%40===39)await pause(0)}
  if(alt.length&&!nurSehen)await tausche(alt);const fertig=()=>{appT=Date.now();if(neu)pofLager.setze('meta','appNr',J.nr);return true};
  const stand=()=>{Z.app={von:L.length,da:L.length-fehlt.length};zeig()};stand();if(!fehlt.length)return fertig();if(nurSehen)return false;
  const offen=fehlt.slice();fehlt=new Set(fehlt);const st=()=>{Z.app={von:L.length,da:L.length-fehlt.size};zeig()};
  await viele(offen,3,async function hol(u){if(!geht())throw new Error('Netz');const x=await fetch(u,u.startsWith(BASIS)?{priority:'low'}:{priority:'low',mode:'cors',credentials:'omit'});
    if(x.ok&&/\/examples\/jsm\//.test(u))for(const m of (await x.text()).matchAll(/from\s*['"](\.{1,2}\/[\w./-]+\.js)['"]/g)){const v=new URL(m[1],u).href;if(!(await da(v)))await hol(v)}
    else if(x.ok)await x.arrayBuffer();fehlt.delete(u);if(fehlt.size%10===0)st();await ruhe()});st();return fertig()}
/* Geänderte Seiten: alle laden, dann alle auf einmal austauschen, nie halb neu und halb alt */
async function tausche(L){const N=[];await viele(L,3,async u=>{if(!geht())throw new Error('Netz');const x=await fetch(u,{cache:'no-store',priority:'low'});if(x.status===404)return;if(!x.ok)throw new Error(x.status);const b=await x.blob(),h={};for(const n of ['content-type','etag','date','last-modified'])if(x.headers.get(n))h[n]=x.headers.get(n);N.push([u,new Response(b,{headers:h})]);await ruhe()});
  const n=(await caches.keys()).filter(k=>/^pof-board-/.test(k)).pop();if(!n)return;const c=await caches.open(n);for(const[u,r]of N)await c.put(u,r)}

/* ---------- 3 Großes für unterwegs ----------
   Buch der festen Sachen (meta „fest“): was {Schlüssel: [Bytes, Prüfsumme, Gruppe]}, wahl {Buch: true/false}, ja: darf es von selbst laden? */
let B=null;const buch=async()=>B||(B=Object.assign({was:{},wahl:{},ja:null},await wert('meta','fest')));
let merkT=0;const merke=()=>{clearTimeout(merkT);merkT=setTimeout(()=>{if(B)pofLager.setze('meta','fest',JSON.parse(JSON.stringify(B)))},400)};
window.pofFest=new Set();
const handy=/iPhone|iPad|iPod|Android/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
/* Im WLAN? Android sagt es, die iPhone-App auch (pofNative.netz), Safari auf dem iPhone nicht: dann einmal fragen. Der Mac verrät es auch nicht: Er hängt oft am Hotspot, 100 MB kommen darum nie ungefragt */
function wlan(){const n=navigator.connection,p=window.pofNative&&pofNative.netz;if(sparen())return false;if(p)return p==='wlan';if(n&&n.type&&!/unknown|other/.test(n.type))return /wifi|ethernet/.test(n.type);return null}
/* Lernmappen (Kurs Bauphysik, Gebäudetechnik, Geschichte) bleiben von selbst da, andere Bücher nur auf Wunsch */
const MAPPE=/^(Bauphysik|Gebäudetechnik|Geschichte)$/,mappe=b=>/^lern_/.test(b.id)&&MAPPE.test(b.kurs||'');
const anB=b=>{const w=B&&B.wahl[b.id];return w===undefined?pof()&&mappe(b):w};
const seitenB=b=>b.pdf?[]:(b.pages||[]).filter(x=>/^[0-9a-f]{32}$/.test(x));
const buecher=()=>pofLager.docs().filter(([p])=>/^bib\//.test(p)&&p!=='bib/zitate').map(([p,d])=>Object.assign({},d,{id:p.slice(4)}));
async function plan(){const J=await liste(),N=pofLager.docs(),S=new Map(),dat=(L,g)=>L.forEach(([p,n,h])=>S.set(BASIS+p,{p,g,n,h})),bild=(L,g)=>L.forEach(id=>{if(!S.has(BILD+id))S.set(BILD+id,{id,g})});
  const brett=(d,alle)=>((d&&d.bilder)||[]).flatMap(e=>[e,e&&e.vor]).filter(x=>x&&typeof x==='object').flatMap(x=>alle?[x.lo,x.hi]:[x.lo||x.hi]).filter(x=>/^[0-9a-f]{32}$/.test(x||'')),doc=p=>(N.find(x=>x[0]===p)||[])[1];
  await buch();
  if(pof()){dat(J.gross.karten,'karten');for(const b of buecher())if(anB(b)&&mappe(b))bild(seitenB(b),'buch:'+b.id);
    dat(J.gross.kp,'kp');bild(brett(doc('boards/kp'),true),'kp');dat(J.gross.boards,'boards');for(const[p,d]of N)if(/^boards\//.test(p)&&p!=='boards/kp')bild(brett(d),'boards');dat(J.gross.modell,'modell');dat(J.gross.fotos||[],'fotos');
    bild(buecher().map(b=>b.pdf?'':b.cover||(b.pages||[])[0]).filter(x=>/^[0-9a-f]{32}$/.test(x||'')),'cover')}
  for(const b of buecher())if(anB(b)&&!mappe(b)){if(b.pdf)S.set(new URL(b.pdf,BASIS).href,{p:b.pdf,g:'buch:'+b.id});else bild(seitenB(b),'buch:'+b.id)}
  return S}
const keys=async n=>new Set((await caches.has(n))?(await (await caches.open(n)).keys()).map(r=>r.url):[]);
const nurIds=K=>new Set([...K].filter(u=>u.startsWith(BILD)).map(u=>u.slice(BILD.length)));
async function lege(k,b,x,s){const h={'content-type':(x&&x.headers.get('content-type'))||b.type||'image/jpeg','content-length':String(b.size),'accept-ranges':'bytes'};for(const n of ['etag','date'])if(x&&x.headers.get(n))h[n]=x.headers.get(n);
  await (await caches.open(FEST)).put(k,new Response(b,{headers:h}));B.was[k]=[b.size,s.h||'',s.g];if(s.id)pofFest.add(s.id);merke()}
let laufP=null,nochmal=false;
/* Lädt, was im Plan steht und fehlt; wirft weg, was nicht mehr drinsteht. eil = Gruppen, um die gerade gebeten wurde (gehen auch ohne WLAN und zuerst) */
const grosses=eil=>{if(laufP){if(eil)nochmal=eil;return laufP}return laufP=(async()=>{if(!swDa())return;const S=await plan(),K=await keys(FEST);window.pofFest=nurIds(K);
    const alt=[...K].filter(k=>!S.has(k)&&(!eil||(B.was[k]||[])[2]===eil));if(alt.length&&pofNetz().frisch&&!pofNetz().leer){const c=await caches.open(FEST);for(const k of alt){await c.delete(k);delete B.was[k];if(k.startsWith(BILD))pofFest.delete(k.slice(BILD.length))}merke()}
    {const c=await caches.open(FEST);let n=0;for(const[k,s]of S)if(!s.h&&K.has(k)&&!B.was[k]){const r=await c.match(k);if(r){B.was[k]=[+r.headers.get('content-length')||19e4,'',s.g];n++}}if(n)merke()}/* zwei Fenster: nachtragen, was das andere geholt hat */
    let L=[...S].filter(([k,s])=>!K.has(k)||(s.h&&(B.was[k]||[])[1]!==s.h));const offen=L.length;let fertig=0,fehltB=L.reduce((n,x)=>n+(x[1].n||19e4),0);const rest=()=>{Z.gross={von:S.size,da:S.size-offen+fertig,mb:Math.max(0,fehltB)/1e6}};rest();zeig();
    if(eil)L=L.filter(([,s])=>s.g===eil);else if(!darf()||nurSehen)L=[];if(!L.length||!geht())return;
    Z.laeuft=true;Z.voll=false;Z.eil=eil||'';zeig();const links=new Map(),ids=L.filter(([,s])=>s.id).map(([,s])=>s.id);let n=0,wann=0;
    const link=async id=>{if(!links.has(id)){const i=ids.indexOf(id),T=ids.slice(i,i+100),p=pofApi('sign',{ids:T});T.forEach(x=>links.has(x)||links.set(x,p.then(j=>j.urls[x])))}return links.get(id)};
    const total=L.length;Z.lauf={da:0,von:total,mb:0};
    await viele(L,3,async([k,s])=>{if(!geht()||(D.hidden&&handy))throw new Error('Netz');let b,x=null;
      if(s.id){const g=await caches.match(k,{cacheName:GESEHEN});if(g)b=await g.blob();else{const u=await link(s.id);if(!u){n++;return}x=await fetch(u,{cache:'no-store'});if(!x.ok){if(x.status===404||x.status===400){n++;return}throw new Error(x.status)}b=await x.blob();x=null}}
      else{x=await fetch(k,{cache:'no-store',priority:'low'});if(x.status===404){n++;return}if(!x.ok)throw new Error(x.status);b=await x.blob()}
      try{await lege(k,b,x,s)}catch(e){Z.voll=true;throw e}
      fertig++;fehltB-=s.n||19e4;Z.lauf={da:++n,von:total,mb:Z.lauf.mb+b.size/1e6};if(Date.now()-wann>500){wann=Date.now();rest();zeig()}await pause(0)});
    rest();if(!eil&&pof())await kleine()})().catch(()=>{}).finally(()=>{laufP=null;Z.laeuft=false;Z.eil='';hinB();zeig();if(nochmal){const e=nochmal;nochmal=false;grosses(e)}})};
const swDa=()=>{try{return !!navigator.serviceWorker.controller}catch(e){return false}};
/* Mobil lädt es erst nach einem Ja. mobil:false = nur im WLAN; der Datensparmodus des Geräts gilt immer */
const darf=()=>!!B&&B.ja!==false&&!sparen()&&(wlan()===true||B.ja===true&&(B.mobil!==false||wlan()===null));
/* Bilder, die auf Boards liegen: die kleine Fassung, die das Board selbst benutzt */
async function kleine(){const K=await keys(KLEIN),L=[];for(const[p,d]of pofLager.docs())if(/^g?tasks\//.test(p)&&!d.archived)for(const i of d.items||[])if(i&&i.type==='image'&&/^[0-9a-f]{32}$/.test(i.asset||'')&&!K.has('https://pof-thumb/'+i.asset))L.push(i);
  if(!L.length)return;L.sort((a,b)=>(b.at||0)-(a.at||0));L.length=Math.min(L.length,80);const U=(await pofApi('sign',{ids:L.map(i=>i.asset)})).urls;
  for(const i of L.filter(i=>U[i.asset])){if(!geht())return;await new Promise(ok=>{const im=new Image();im.onload=im.onerror=ok;setTimeout(ok,20000);pofThumb(i.asset,im)});await ruhe()}}

/* Einmal fragen, wenn das Gerät nicht verrät, ob es im WLAN ist. Eine Zeile auf dem Start, nichts lädt ungefragt */
const mb=n=>(n<9.5?n.toLocaleString('de-DE',{maximumFractionDigits:1}):Math.round(n))+' MB';
async function angebot(){await buch();if(!pof()||B.ja!==null||wlan()===true||sparen()||B.mobil===false||!Z.gross||Z.gross.mb<10||D.getElementById('hVor'))return;const g=D.getElementById('hGroups');if(!g)return;
  const k=D.createElement('div');k.id='hVor';k.className='f';k.style.cursor='default';k.innerHTML='<span class="k" style="font-weight:500">Für unterwegs laden?</span><span style="color:var(--mute);font-size:13.5px;margin-top:3px">KP-Board, Lernmappen und Lernkarten, etwa '+mb(Z.gross.mb)+'. Geht auch über mobile Daten.</span><span class="acts" style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn" data-v="ja">Laden</button><button type="button" class="btn" data-v="nein">Nicht jetzt</button></span>';
  g.before(k);k.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-v]');if(!b)return;B.ja=b.dataset.v==='ja';merke();if(!B.ja){k.remove();return}k.querySelector('.acts').remove();const t=k.children[1];k.firstChild.textContent='Für unterwegs';
    const m=()=>{if(!k.isConnected)return removeEventListener('pofvorrat',m);const l=Z.lauf;t.textContent=Z.laeuft&&l?'Lädt im Hintergrund, '+l.da+' von '+l.von+'.':Z.voll?'Auf dem Gerät ist kein Platz mehr.':Z.gross&&Z.gross.mb<.5?'Liegt auf dem Gerät.':'Geht weiter, sobald Netz da ist.';if(!Z.laeuft&&Z.gross&&Z.gross.mb<.5)setTimeout(()=>k.remove(),4000)};addEventListener('pofvorrat',m);t.textContent='Lädt im Hintergrund.';grosses()})}

/* ---------- 4 „Ohne Netz lesen“ je Buch ---------- */
function standB(b){const g='buch:'+b.id,an=!!anB(b);let da=0,by=0;if(b.pdf){const w=B&&B.was[new URL(b.pdf,BASIS).href];if(w){da=1;by=w[0]}return{an,da,von:1,by,pdf:true}}
  const S=seitenB(b);for(const id of S){const w=B&&B.was[BILD+id];if(w&&pofFest.has(id)){da++;by+=w[0]}}return{an,da,von:S.length,by}}
let blatt=null;/* {b, el}: das offene Infoblatt */
function hinB(){if(!blatt||!blatt.el.isConnected)return;const{b,el}=blatt,s=standB(b),laeuft=Z.laeuft&&s.an&&s.da<s.von;let t;
  if(!s.an)t=s.pdf?'eine PDF-Datei':s.von+' Seiten, etwa '+mb(s.von*.19);else if(s.da>=s.von)t=(s.pdf?'':s.von+' Seiten, ')+mb(s.by/1e6)+(mappe(b)?', bleibt von selbst da':'');
  else if(Z.voll)t='kein Platz mehr auf dem Gerät';else t=(s.pdf?'lädt':s.da+' von '+s.von+(laeuft?', lädt':''))+(laeuft||geht()?'':', wartet auf Netz');
  const i=el.querySelector('input');i.checked=s.an;el.querySelector('small').textContent=t}
window.pofBuchNetz=(b,el)=>{if(!el)return;const S=seitenB(b);if(!swDa()||(!b.pdf&&!S.length)||(b.pdf&&!/^bib_pdf\//.test(b.pdf))){el.hidden=true;blatt=null;return}el.hidden=false;
  el.innerHTML='<label class="bi-n"><span><b>Ohne Netz lesen</b><small class="rn"></small></span><input type="checkbox" role="switch" aria-label="Ohne Netz lesen"><i aria-hidden="true"></i></label>';blatt={b,el};
  el.querySelector('input').onchange=async e=>{await buch();B.wahl[b.id]=e.target.checked;merke();hinB();const g='buch:'+b.id;if(e.target.checked)bleiben();await grosses(g);hinB()};buch().then(hinB)};
addEventListener('pofvorrat',hinB);
/* Für Listen: Liegt das ganze Buch hier? */
window.pofBuchDa=b=>{if(!B)return false;const s=standB(b);return s.an&&s.von>0&&s.da>=s.von};

/* ---------- 5 Auskunft und Leeren (Einstellungen › Speicher) ---------- */
async function summe(n){let z=0,by=0,ohne=0;try{if(await caches.has(n))for(const r of await (await caches.open(n)).matchAll()){z++;const l=+r.headers.get('content-length');if(l&&!r.headers.get('content-encoding'))by+=l;else ohne++}}catch(e){}return{n:z,by,ohne}}
const bleiben=async()=>{try{return navigator.storage&&navigator.storage.persist?(await navigator.storage.persisted())||(await navigator.storage.persist()):false}catch(e){return false}};
window.pofVorrat={
  async stand(){await buch();const docs=pofLager.docs();let gesamt=0,frei=0,bleibt=false;try{const e=await navigator.storage.estimate();gesamt=e.usage||0;frei=Math.max(0,(e.quota||0)-gesamt);bleibt=await navigator.storage.persisted()}catch(e){}
    const G={};for(const k in B.was){const[by,,g]=B.was[k],q=/^buch:/.test(g)?'buecher':g;(G[q]||(G[q]={n:0,by:0,b:new Set()})).n++;G[q].by+=by;if(q==='buecher')G[q].b.add(g.slice(5))}
    const[ges,klein,bild]=await Promise.all([summe(GESEHEN),summe(KLEIN),summe('pof-bilder-1')]);
    return{netz:pofNetz(),docs:docs.length,docsBy:docs.reduce((n,[,d])=>n+JSON.stringify(d).length,0),gruppen:G,buecher:buecher().filter(b=>anB(b)).map(b=>Object.assign({id:b.id,t:b.title||'Buch',mappe:mappe(b)},standB(b))),gesehen:{n:ges.n+klein.n+bild.n,by:ges.by+klein.by+klein.ohne*2e5+bild.by+bild.ohne*8e4},app:Z.app,gross:Z.gross,laeuft:Z.laeuft,lauf:Z.lauf,voll:Z.voll,ja:B.ja,mobil:B.mobil!==false,wlan:wlan(),gesamt,frei,bleibt,wartet:pofLager.wartet(),kopien:await pofLager.kopien(),pof:pof(),sw:swDa()}},
  async laden(){await buch();B.ja=true;nurSehen=false;merke();bleiben();await grosses();if(!Z.laeuft)await app().catch(()=>{})},
  async buchWeg(id){await buch();B.wahl[id]=false;merke();await grosses('buch:'+id)},
  /* Alle Kopien weg. Die App selbst bleibt (sonst startet sie nicht ohne Netz), nicht Gesendetes auch */
  async mobil(v){await buch();B.mobil=!!v;merke();zeig();if(v)grosses()},
  async leeren(){await buch();B={was:{},wahl:{},ja:false,mobil:B.mobil};window.pofFest=new Set();for(const n of [FEST,GESEHEN,KLEIN,'pof-bilder-1'])try{await caches.delete(n)}catch(e){}try{indexedDB.deleteDatabase('pofBib')}catch(e){}await pofLager.leeren();await pofLager.setze('meta','fest',B);Z.gross=null;zeig()}};
/* Bilder, die in keinem Dokument mehr vorkommen (gelöscht, oder für einen Gast nicht mehr geteilt), verschwinden auch vom Gerät. Läuft nach jedem vollen Abgleich */
window.pofAufraeumen=async()=>{await ruhe();const S=new Set();for(const[,d]of pofLager.docs())for(const m of JSON.stringify(d).matchAll(/"([0-9a-f]{32})"/g))S.add(m[1]);
  for(const n of [GESEHEN,KLEIN])try{if(!(await caches.has(n)))continue;const c=await caches.open(n);for(const r of await c.keys()){const m=/^https:\/\/pof-(?:bild|thumb)\/([0-9a-f]{32})$/.exec(r.url);if(m&&!S.has(m[1]))await c.delete(r)}}catch(e){}};

/* Listen, die nur der Server kennt: einmal am Tag mitnehmen, damit sie auch ungeöffnet da sind (pofApi merkt sich die Antwort) */
async function listen(){if(!pof()||Date.now()-(+(await wert('meta','listenT'))||0)<72e6)return;for(const op of ['leute','members_list','rhino_list','snap_list'])try{await pofApi(op,{});await ruhe()}catch(e){return}pofLager.setze('meta','listenT',Date.now())}

/* ---------- Ablauf: erst wenn die App steht und Ruhe ist. Reißt das Netz ab, geht es beim nächsten Mal dort weiter ---------- */
let an=false,letzt=0;
async function los(){if(an||!geht()||!swDa()||Date.now()-letzt<15000)return;an=true;letzt=Date.now();
  try{await buch();window.pofFest=nurIds(await keys(FEST));await ruhe();const tu=async()=>{await listen();await app();await ruhe();await grosses()};
    if(navigator.locks)await navigator.locks.request('pof-vorrat',{ifAvailable:true},l=>{nurSehen=!l;return tu()});else await tu();await angebot();if(!/Firefox/.test(navigator.userAgent)&&(matchMedia('(display-mode: standalone)').matches||navigator.standalone||window.chrome))bleiben()}catch(e){}an=false}
if(!pofNetz().an)return;
buch().then(()=>keys(FEST)).then(K=>{window.pofFest=nurIds(K)}).catch(()=>{});
addEventListener('pofnetz',()=>setTimeout(los,3000));setTimeout(los,7000);setInterval(los,300000);
try{navigator.serviceWorker.addEventListener('controllerchange',()=>{appT=0;setTimeout(los,2500)})}catch(e){}
window.pofVorratLos=los;
})();
