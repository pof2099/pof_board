/* Boards: unendliche Fläche aus Bildern (wie web/), drei Boards, Leuchttisch.
   Daten: zeichnungen.json, grafiken.json, modelle.json (füllen mit skripte/boards_fuellen.py).
   Eintrag: {id, t: Titel, d: Datum, q: Quelle, lo: Vorschau, hi: groß, w, h, cut?: freigestellt, modell?: .3dm/.glb-Pfad}
   Adresse: #zeichnungen, #grafiken, #modelle; mit Bild: #modelle/7 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const BOARDS=['kp','zeichnungen','grafiken','modelle'];
const NAME={kp:'KP',zeichnungen:'Zeichnungen',grafiken:'Claude-Grafiken',modelle:'3dm-Modelle'};
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const nr=(i,n)=>String(i+1).padStart(String(n).length<2?2:String(n).length,'0');
const DATA={};let board='zeichnungen',L=[];

/* ---------- Laden ---------- */
async function lade(b){
  if(DATA[b])return DATA[b];
  try{const r=await fetch(b+'.json',{cache:'no-cache'});const j=await r.json();DATA[b]=(j.bilder||[]).filter(e=>e&&e.hi)}
  catch(e){DATA[b]=[]}
  dazu(b);
  return DATA[b]}
/* Neue Bilder ohne Hochladen der App: Doc boards/<board> {bilder:[{id,t,d,q,lo,hi,w,h}], weg:[ids]}, lo/hi = Bild-Kennung aus assets.upload.
   Sie liegen gleich hinter dem ersten Feld. Gleiche id ersetzt ein altes Feld, weg blendet eins aus. Gäste sehen sie nicht. */
async function dazu(b){
  try{const P=window.parent;if(P===window||!P.claude||!P.pofApi)return;
    const s=await (await P.claude.use('db')).doc('boards/'+b).get(),d=s&&s.exists?s.data():null;if(!d)return;
    const N=(d.bilder||[]).filter(e=>e&&e.hi),weg=new Set([...(d.weg||[]),...N.map(e=>e.id)]);if(!N.length&&!weg.size)return;
    const ids=[...new Set(N.flatMap(e=>[e.lo||e.hi,e.hi]))],u=ids.length?((await P.pofApi('sign',{ids})).urls||{}):{};
    const neu=N.filter(e=>u[e.hi]).map(e=>Object.assign({},e,{lo:u[e.lo||e.hi]||u[e.hi],hi:u[e.hi]})),alt=DATA[b].filter(e=>!weg.has(e.id));
    DATA[b]=[...alt.slice(0,1),...neu,...alt.slice(1)];zaehler();
    if(board===b&&!ltOffen){L=DATA[b];aufbauen(false)}}
  catch(e){}}
function zaehler(){for(const btn of document.querySelectorAll('#reiter [data-b]')){const d=DATA[btn.dataset.b];btn.querySelector('[data-n]').textContent=d?String(d.length).padStart(2,'0'):''}}

/* ---------- Fläche (Rechnung wie web/index.html: versetztes Gitter, Dock-Effekt in der Mitte) ---------- */
const fl=$('fl');
let COLS=4,camX=0,camY=0,z=1,vx=0,vy=0,need=true,target=null,centerKey='',lastMove=0,lastWheel=0;
const live=new Map();
const ZMIN=.55,ZMAX=2.1,RY=.87;
const mod=(a,n)=>((a%n)+n)%n;
const klein=()=>innerWidth<700;
const G=()=>(klein()?Math.min(176,innerWidth*.42):270)*z;
const B0=()=>klein()?Math.min(150,innerWidth*.36)*.8:230*.72;
const colX=(c,r)=>c+(mod(r,2)?.5:0);
/* offene Ebene statt Torus: nach rechts laufen die Nummern der Reihe nach weiter, jede Zeile ist um COLS versetzt */
const kAt=(c,r)=>L.length?mod(c+r*COLS,L.length):-1;

function aufbauen(roll){
  const n=L.length||1;
  COLS=Math.max(4,Math.round(Math.sqrt(n*1.3)));if(n>COLS&&n%COLS===0)COLS++;
  for(const el of live.values())el.remove();live.clear();
  z=1;vx=vy=0;target=null;centerKey='';
  camY=0;camX=0;   /* Bild 01 liegt in der Mitte, die Nummern laufen nach rechts */
  if(roll&&!RM){const x0=colX(camX,camY);camX=x0+6;target={x:x0,y:camY,k:.06}}
  $('leer').hidden=!!L.length;need=true}

function nearest(){const r=Math.round(camY);let best=null,b2=1e9;
  for(const rr of [r-1,r,r+1])for(let cc=Math.floor(camX-.5)-1;cc<=Math.floor(camX-.5)+2;cc++){
    const dx=colX(cc,rr)-camX,dy=(rr-camY)*RY,d=dx*dx+dy*dy;if(d<b2){b2=d;best={c:cc,r:rr}}}
  return best}

function render(){
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H/2,g=G(),b0=B0(),R=Math.max(W,H)*.75,dpr=devicePixelRatio||1;
  const kc=Math.ceil(W/g*.9)+2,kr=Math.ceil(H/(g*RY)*.9)+2,keep=new Set();
  if(!L.length){for(const el of live.values())el.remove();live.clear();return}
  for(let r=Math.floor(camY)-kr;r<=Math.floor(camY)+kr;r++)for(let c=Math.floor(camX)-kc;c<=Math.floor(camX)+kc;c++){
    const fx=(colX(c,r)-camX)*g,fy=(r-camY)*g*RY,d=Math.hypot(fx,fy),u=d/g;
    const pop=Math.exp(-u*u*1.1),f=1+.42*Math.exp(-u*u*.45),sx=cx+fx*f,sy=cy+fy*f,t=Math.min(1,d/R);
    if(sx<-g||sx>W+g||sy<-g||sy>H+g)continue;
    const key=c+','+r,k=kAt(c,r);if(k<0)continue;keep.add(key);const e=L[k];
    let el=live.get(key);
    if(!el){el=document.createElement('button');el.className='tl'+(e.cut?' cut':'');el.dataset.k=k;el.dataset.c=c;el.dataset.r=r;el.tabIndex=-1;
      const ar=(e.w&&e.h)?e.w/e.h:1,w=ar>=1?b0:b0*ar,h=ar>=1?b0/ar:b0;el.style.width=w+'px';el.style.height=h+'px';el._w=w;el._h=h;
      el.setAttribute('aria-label',e.t+' öffnen');
      el.innerHTML=`<img src="${esc(e.lo||e.hi)}" alt="" decoding="async" draggable="false"><i>${nr(k,L.length)}</i>`;
      const im=el.firstChild,an=()=>im.classList.add('in');if(im.complete&&im.naturalWidth)an();else{im.onload=an;im.onerror=an}
      fl.appendChild(el);live.set(key,el)}
    const sc=z*(1+.75*pop);
    el.style.transform=`translate3d(${(sx-el._w/2).toFixed(1)}px,${(sy-el._h/2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    el.style.opacity=Math.min(1,.5+.5*pop+.2*(1-t)).toFixed(3);el.style.zIndex=pop>.5?3:pop>.05?2:1;
    /* groß genug gezoomt: scharfes Bild nachladen */
    if(!el.dataset.hi&&e.lo&&e.lo!==e.hi&&el._w*sc*dpr>700){el.dataset.hi=1;const hi=new Image();hi.decoding='async';hi.src=e.hi;hi.onload=()=>{el.firstChild.src=hi.src}}
  }
  for(const [key,el] of live)if(!keep.has(key)){el.remove();live.delete(key)}
  mitte()}

/* Randzeile: Titel und Nummer · Datum · Quelle des Bildes in der Mitte */
let randTimer=0;
function mitte(){const nb=nearest(),key=nb.c+','+nb.r;if(key===centerKey)return;centerKey=key;const k=kAt(nb.c,nb.r);if(k<0)return;const e=L[k];
  $('randT').textContent=e.t||'';$('randN').textContent=[nr(k,L.length)+' / '+String(L.length).padStart(2,'0'),e.d,e.q].filter(Boolean).join('   ·   ');
  const r=$('rand');r.classList.add('wechsel');clearTimeout(randTimer);randTimer=setTimeout(()=>r.classList.remove('wechsel'),90)}

function frame(){
  if(!ptrs.size&&!ltOffen){
    const sp=Math.hypot(vx,vy);
    if(sp>.004&&!target){camX+=vx;camY+=vy;vx*=.955;vy*=.955;need=true;if(sp<.006)vx=vy=0}
    else if(performance.now()-lastWheel>350){
      if(!target){const nb=nearest();target={x:colX(nb.c,nb.r),y:nb.r,k:.055}}
      const ex=target.x-camX,ey=target.y-camY;
      if(Math.abs(ex)>.0008||Math.abs(ey)>.0008){camX+=ex*target.k;camY+=ey*target.k;need=true}else{camX=target.x;camY=target.y}}}
  if(need){need=false;render()}
  requestAnimationFrame(frame)}
function zoomBy(f){z=Math.min(ZMAX,Math.max(ZMIN,z*f));need=true}

/* Zeiger: ziehen = bewegen, zwei Finger = Größe, kurz tippen = Mitte öffnen oder hinfahren */
const ptrs=new Map();let moved=0,downTile=null,pinch=null;
let ersteRuehrung=true;
function geruehrt(){if(!ersteRuehrung)return;ersteRuehrung=false;$('tipp').classList.add('weg');try{sessionStorage.setItem('pofBoardsTipp','1')}catch(_){}}
try{if(sessionStorage.getItem('pofBoardsTipp')){ersteRuehrung=false;$('tipp').classList.add('weg')}}catch(_){}
fl.addEventListener('pointerdown',e=>{if(e.button>0)return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});target=null;
  if(ptrs.size===1){moved=0;downTile=e.target.closest('.tl');vx=vy=0}
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)||1;downTile=null}});
addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size>=2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;zoomBy(d/pinch);pinch=d;moved+=99;geruehrt();return}
  moved+=Math.abs(dx)+Math.abs(dy);if(moved>6){fl.classList.add('drag');geruehrt()}
  const g=G(),now=performance.now(),dt=Math.max(1,now-lastMove);lastMove=now;
  camX-=dx/g;camY-=dy/(g*RY);vx=-dx/g/dt*16;vy=-dy/(g*RY)/dt*16;need=true});
const up=e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(ptrs.size){vx=vy=0;return}
  fl.classList.remove('drag');target=null;if(performance.now()-lastMove>80)vx=vy=0;
  if(moved<=6&&downTile){vx=vy=0;const c=+downTile.dataset.c,r=+downTile.dataset.r;
    if(c+','+r===centerKey)oeffne(+downTile.dataset.k);else target={x:colX(c,r),y:r,k:.14};need=true}
  downTile=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
fl.addEventListener('wheel',e=>{e.preventDefault();target=null;vx=vy=0;geruehrt();
  const f=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1,dx=e.deltaX*f,dy=e.deltaY*f,g=G();
  const trackpadPan=!e.ctrlKey&&e.deltaMode===0&&(Math.abs(dx)>0.5||(Math.abs(dy)<40&&!Number.isInteger(dy)));
  if(trackpadPan){camX+=dx/g;camY+=dy/(g*RY);need=true;lastWheel=performance.now();return}
  zoomBy(Math.exp(-dy*(e.ctrlKey?.012:.0016)))},{passive:false});
fl.addEventListener('click',e=>e.preventDefault());
$('zp').onclick=()=>{zoomBy(1.25);geruehrt()};$('zm').onclick=()=>{zoomBy(.8);geruehrt()};
addEventListener('resize',()=>{for(const el of live.values())el.remove();live.clear();centerKey='';need=true});

/* ---------- Boards wechseln ---------- */
async function zeige(b,roll){
  if(!BOARDS.includes(b))b='zeichnungen';board=b;
  for(const btn of document.querySelectorAll('#reiter [data-b]'))btn.setAttribute('aria-selected',btn.dataset.b===b);
  document.title=NAME[b]+' · Boards';
  try{sessionStorage.setItem('pofBoard',b)}catch(_){}
  fl.classList.add('weg');
  const [d]=await Promise.all([lade(b),new Promise(r=>setTimeout(r,RM?0:120))]);
  L=d;zaehler();aufbauen(roll);render();fl.classList.remove('weg')}
$('reiter').addEventListener('click',e=>{const btn=e.target.closest('[data-b]');if(!btn||btn.dataset.b===board)return;
  history.replaceState(null,'','#'+btn.dataset.b);zeige(btn.dataset.b,true)});
$('reiter').addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();e.stopPropagation();
  const i=BOARDS.indexOf(board),n=BOARDS[(i+(e.key==='ArrowRight'?1:BOARDS.length-1))%BOARDS.length];history.replaceState(null,'','#'+n);zeige(n,true).then(()=>document.querySelector(`#reiter [data-b=${n}]`).focus())});

/* ---------- Leuchttisch ---------- */
const lt=$('lt'),ltS=$('ltS'),ltI=$('ltI'),ltImg=$('ltImg');
let ltOffen=false,ltK=0,lz={s:1,x:0,y:0,fit:1,w:1,h:1},ltPush=false,letzterFokus=null;
function ltLayout(reset){const W=ltS.clientWidth,H=ltS.clientHeight,padX=klein()?12:84,pad=klein()?12:32,e=L[ltK];if(!e)return;
  const w=e.w||1,h=e.h||1;lz.w=w;lz.h=h;lz.fit=Math.min((W-padX*2)/w,(H-pad*2)/h);
  if(reset||lz.s<lz.fit){lz.s=lz.fit;lz.x=(W-w*lz.s)/2;lz.y=(H-h*lz.s)/2}
  ltI.style.width=w+'px';ltI.style.height=h+'px';ltZeichne()}
function ltZeichne(){const W=ltS.clientWidth,H=ltS.clientHeight,ww=lz.w*lz.s,hh=lz.h*lz.s;
  /* nie aus dem Bild fallen: kleiner als die Bühne = mittig, größer = Ränder halten */
  lz.x=ww<=W?(W-ww)/2:Math.min(0,Math.max(W-ww,lz.x));lz.y=hh<=H?(H-hh)/2:Math.min(0,Math.max(H-hh,lz.y));
  ltI.style.transform=`translate3d(${lz.x}px,${lz.y}px,0) scale(${lz.s})`;
  ltI.style.borderWidth=(1/lz.s)+'px';ltI.style.borderRadius=(3/lz.s)+'px';
  ltS.classList.toggle('gross',lz.s>lz.fit*1.01)}
/* höchstens 2 Bildschirmpunkte je Bildpixel (kleine Renderings werden sonst Matsch), mindestens 1,5-fach */
function ltZoom(f,px,py){const s2=Math.min(Math.max(lz.fit*1.5,2),Math.max(lz.fit,lz.s*f)),k=s2/lz.s;lz.x=px-(px-lz.x)*k;lz.y=py-(py-lz.y)*k;lz.s=s2;ltZeichne()}
function ltFuell(){const e=L[ltK];if(!e)return;
  ltI.classList.toggle('cut',!!e.cut);
  ltImg.src=e.lo||e.hi;if(e.hi&&e.hi!==e.lo){const hi=new Image();const k=ltK;hi.onload=()=>{if(k===ltK&&ltOffen)ltImg.src=hi.src};hi.src=e.hi}
  ltImg.alt=e.t||'';
  $('ltB').textContent=NAME[board];
  $('ltNr').textContent=nr(ltK,L.length)+' / '+String(L.length).padStart(2,'0');
  $('ltT').textContent=e.t||'';$('ltQ').textContent=e.q||'';$('ltD').textContent=e.d||'';
  /* 3D vorbereitet: steht ein Modell im Eintrag, erscheint der Knopf; die Ansicht selbst ist noch nicht gebaut */
  const b3=$('lt3d');b3.classList.toggle('da',!!e.modell);b3.disabled=typeof window.pofBoards3D!=='function';
  b3.textContent=b3.disabled?'3D-Ansicht kommt':'3D ansehen';b3.onclick=()=>window.pofBoards3D&&window.pofBoards3D(e,ltS);
  ltLayout(true)}
function oeffne(k,ohneVerlauf){if(!L[k])return;ltK=k;letzterFokus=document.activeElement;
  if(!ohneVerlauf){history.pushState({lt:1},'','#'+board+'/'+(k+1));ltPush=true}
  ltOffen=true;lt.classList.add('on');lt.setAttribute('aria-hidden','false');ltFuell();$('ltZu').focus({preventScroll:true})}
function schliesse(vonVerlauf){if(!ltOffen)return;ltOffen=false;lt.classList.remove('on');lt.setAttribute('aria-hidden','true');
  if(!vonVerlauf){if(ltPush&&history.state&&history.state.lt)history.back();else history.replaceState(null,'','#'+board)}ltPush=false;
  /* Fläche auf das zuletzt gesehene Bild stellen */
  const nb=nearest(),n=L.length;let d=mod(ltK-kAt(nb.c,nb.r),n);if(d){if(d>n/2)d-=n;camX=colX(nb.c+d,nb.r);camY=nb.r;target=null;vx=vy=0;centerKey='';need=true}
  if(letzterFokus&&letzterFokus.focus)try{letzterFokus.focus({preventScroll:true})}catch(_){}}
function blaettern(d){if(!L.length)return;ltK=mod(ltK+d,L.length);history.replaceState(history.state,'','#'+board+'/'+(ltK+1));ltFuell()}
$('ltZu').onclick=()=>schliesse();$('ltV').onclick=()=>blaettern(-1);$('ltN').onclick=()=>blaettern(1);
/* Bühne: Rad/Klemmen = zoomen, Doppeltippen = 2,5-fach oder zurück, ziehen = verschieben (gezoomt) oder wischen (blättern) */
const lp=new Map();let lpinch=null,lmove=0,lstart=null,ltap=0;
ltS.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;lp.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(lp.size===1){lmove=0;lstart={x:e.clientX,y:e.clientY,t:performance.now()}}
  if(lp.size===2){const [a,b]=[...lp.values()];lpinch=Math.hypot(a.x-b.x,a.y-b.y)||1}});
ltS.addEventListener('pointermove',e=>{const p=lp.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;lmove+=Math.abs(dx)+Math.abs(dy);
  const r=ltS.getBoundingClientRect();
  if(lp.size>=2&&lpinch){const [a,b]=[...lp.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;ltZoom(d/lpinch,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);lpinch=d;return}
  if(lz.s>lz.fit*1.01){lz.x+=dx;lz.y+=dy;ltZeichne()}});
const lup=e=>{if(!lp.has(e.pointerId))return;lp.delete(e.pointerId);if(lp.size<2)lpinch=null;if(lp.size||!lstart)return;
  const dx=e.clientX-lstart.x,dy=e.clientY-lstart.y,dt=performance.now()-lstart.t,r=ltS.getBoundingClientRect();
  if(lz.s<=lz.fit*1.01&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&dt<600){blaettern(dx<0?1:-1)}
  else if(lz.s<=lz.fit*1.01&&dy>90&&Math.abs(dy)>Math.abs(dx)*1.5&&dt<600){schliesse()}
  else if(lmove<8){const now=performance.now();if(now-ltap<300){ltap=0;if(lz.s>lz.fit*1.01){lz.s=lz.fit;ltZeichne()}else ltZoom(2.5,e.clientX-r.left,e.clientY-r.top)}else ltap=now}
  lstart=null};
ltS.addEventListener('pointerup',lup);ltS.addEventListener('pointercancel',lup);
ltS.addEventListener('wheel',e=>{e.preventDefault();const r=ltS.getBoundingClientRect();
  if(!e.ctrlKey&&e.deltaMode===0&&lz.s>lz.fit*1.01&&(Math.abs(e.deltaX)>0.5||!Number.isInteger(e.deltaY))){lz.x-=e.deltaX;lz.y-=e.deltaY;ltZeichne();return}
  ltZoom(Math.exp(-e.deltaY*(e.ctrlKey?.012:.0025)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
addEventListener('resize',()=>{if(ltOffen)ltLayout(true)});

/* ---------- Tastatur ---------- */
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(ltOffen){if(e.key==='Escape')schliesse();else if(e.key==='ArrowRight')blaettern(1);else if(e.key==='ArrowLeft')blaettern(-1);
    else if(e.key==='Tab'){const f=[...lt.querySelectorAll('button:not([disabled])')].filter(b=>b.offsetParent);if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
    return}
  if(e.target.closest&&e.target.closest('#reiter'))return;
  const nb=nearest();let c=nb.c,r=nb.r;
  if(e.key==='ArrowRight')c++;else if(e.key==='ArrowLeft')c--;else if(e.key==='ArrowDown')r++;else if(e.key==='ArrowUp')r--;
  else if(e.key==='Enter'||e.key===' '){if(e.target.closest&&e.target.closest('a,button:not(.tl)'))return;e.preventDefault();const k=kAt(c,r);if(k>=0)oeffne(k);return}
  else if(e.key==='+'||e.key==='='){zoomBy(1.25);return}else if(e.key==='-'){zoomBy(.8);return}
  else if(e.key>='1'&&e.key<=String(BOARDS.length)&&e.key.length===1){const n=BOARDS[+e.key-1];if(n!==board){history.replaceState(null,'','#'+n);zeige(n,true)}return}
  else return;
  e.preventDefault();geruehrt();target={x:colX(c,r),y:r,k:.14};need=true});

/* ---------- Adresse ---------- */
function ausAdresse(){const m=location.hash.slice(1).split('/');return {b:BOARDS.includes(m[0])?m[0]:null,k:m[1]?(+m[1]-1):-1}}
addEventListener('popstate',async()=>{const a=ausAdresse();
  if(a.b&&a.b!==board){schliesse(true);await zeige(a.b,false)}
  if(a.k>=0&&L[a.k]){if(!ltOffen)oeffne(a.k,true);else{ltK=a.k;ltFuell()}}else schliesse(true)});

/* Eingebettet im pof Board (iframe): dort gibt es eigenes Schließen, also kein Zurück-Link */
if(window.top!==window)$('zur').hidden=true;

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

(async()=>{const a=ausAdresse();let b=a.b;if(!b)try{b=sessionStorage.getItem('pofBoard')}catch(_){}
  await zeige(b||'zeichnungen',true);if(!location.hash)history.replaceState(null,'','#'+board);
  if(a.k>=0&&L[a.k])oeffne(a.k,true);
  /* Zähler der anderen Boards still nachladen */
  Promise.all(BOARDS.map(lade)).then(zaehler);
  requestAnimationFrame(frame)})();

/* 3D vorbereitet (nicht aktiv): später hier rhino3dm.js + three.js laden und
   window.pofBoards3D=(eintrag,buehne)=>{ ... eintrag.modell in die Bühne zeichnen ... } setzen.
   Bis dahin zeigt der Leuchttisch das Vorschaubild. */
})();
