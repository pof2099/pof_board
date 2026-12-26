/* Boards: unendliche Fläche aus Bildern (wie web/), fünf Boards, Leuchttisch.
   Daten: kp.json, zeichnungen.json, grafiken.json, modelle.json, tagebuch.json.
   Eintrag: {id, t: Titel, d: Datum, q: Quelle, lo: Vorschau, hi: groß, w, h, cut?: freigestellt, modell?: .3dm/.glb-Pfad}
   Vorher/Nachher, auf jedem Board: „vor“ macht aus dem Feld einen Schieber. Beide Bilder brauchen denselben Ausschnitt.
     {id, t, vor: id eines Felds auf demselben Board oder {lo,hi,d}, nach?: id des neuen Bildes (sonst das eigene lo/hi), n?: [links, rechts] statt vorher/nachher, p?: Startstelle 0 bis 1}
   Tagebuch: ein Zeitstrahl statt der endlosen Fläche. Je Tag ein Eintrag, d = JJJJ-MM-TT, t höchstens sechs Wörter, q = Projekt. Die Reihenfolge macht das Datum.
   Adresse: #kp, #zeichnungen, #grafiken, #modelle, #tagebuch; mit Bild: #modelle/7 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const BOARDS=['kp','zeichnungen','grafiken','modelle','tagebuch'];
const NAME={kp:'KP',zeichnungen:'Zeichnungen',grafiken:'Claude-Grafiken',modelle:'3dm-Modelle',tagebuch:'Tagebuch'};
const STRAHL={tagebuch:1};
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const nr=(i,n)=>String(i+1).padStart(String(n).length<2?2:String(n).length,'0');
const DATA={};let board='zeichnungen',L=[];
/* 2026-12-16 → „Mi 16.12.“ (lang: mit Jahr, kurz: „16.12.“); alles andere bleibt, wie es ist */
function tag(d,art){const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||'');if(!m)return d||'';const k=+m[3]+'.'+ +m[2]+'.';
  return art==='kurz'?k:['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(+m[1],m[2]-1,+m[3]).getDay()]+' '+k+(art==='lang'?m[1]:'')}

/* ---------- Laden ---------- */
async function lade(b){
  if(DATA[b])return DATA[b];
  try{const r=await fetch(b+'.json',{cache:'no-cache'});const j=await r.json();DATA[b]=ordne(b,j.bilder||[])}
  catch(e){DATA[b]=[]}
  dazu(b);
  return DATA[b]}
/* Paare auflösen (e.V = das Bild davor), Einträge ohne Bild weglassen, Tagebuch nach Datum ordnen */
function ordne(b,A){A=A.filter(Boolean);const M=new Map(A.map(e=>[e.id,e]));
  const R=A.map(e=>{if(!e.vor)return e;const v=typeof e.vor==='string'?M.get(e.vor):e.vor,n=e.nach&&M.get(e.nach);
    const r=Object.assign({},n?{lo:n.lo,hi:n.hi,w:n.w,h:n.h,d:n.d}:{},e);if(v&&v.hi)r.V={lo:v.lo||v.hi,hi:v.hi,d:v.d||''};return r}).filter(e=>e.hi);
  return STRAHL[b]?R.sort((x,y)=>String(x.d).localeCompare(String(y.d))):R}
/* Neue Bilder ohne Hochladen der App: Doc boards/<board> {bilder:[{id,t,d,q,lo,hi,w,h}], weg:[ids]}, lo/hi = Bild-Kennung aus assets.upload.
   Sie liegen gleich hinter dem ersten Feld (im Tagebuch an ihrem Tag). Gleiche id ersetzt ein altes Feld, weg blendet eins aus. Schieber gehen auch: vor als id oder {lo,hi,d}. Gäste sehen sie nicht. */
async function dazu(b){
  try{const P=window.parent;if(P===window||!P.claude||!P.pofApi)return;
    const s=await (await P.claude.use('db')).doc('boards/'+b).get(),d=s&&s.exists?s.data():null;if(!d)return;
    const N=(d.bilder||[]).filter(e=>e&&(e.hi||e.nach)),weg=new Set([...(d.weg||[]),...N.map(e=>e.id)]);if(!N.length&&!weg.size)return;
    const beide=e=>[e,e.vor].filter(x=>x&&x.hi),ids=[...new Set(N.flatMap(beide).flatMap(x=>[x.lo||x.hi,x.hi]))],u=ids.length?((await P.pofApi('sign',{ids})).urls||{}):{};
    const url=x=>Object.assign({},x,{lo:u[x.lo||x.hi]||u[x.hi],hi:u[x.hi]});
    const neu=N.filter(e=>beide(e).every(x=>u[x.hi])).map(e=>{const r=e.hi?url(e):Object.assign({},e);if(e.vor&&e.vor.hi)r.vor=url(e.vor);return r}),alt=DATA[b].filter(e=>!weg.has(e.id));
    DATA[b]=ordne(b,[...alt.slice(0,1),...neu,...alt.slice(1)]);zaehler();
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
const G=()=>(strahl?SB()*1.035+(klein()?14:32):klein()?Math.min(176,innerWidth*.42):270)*z;
const B0=()=>klein()?Math.min(150,innerWidth*.36)*.8:230*.72;
const colX=(c,r)=>strahl?X[c]||0:c+(mod(r,2)?.5:0);
/* offene Ebene statt Torus: nach rechts laufen die Nummern der Reihe nach weiter, jede Zeile ist um COLS versetzt */
const kAt=(c,r)=>!L.length?-1:strahl?(!r&&c>=0&&c<L.length?c:-1):mod(c+r*COLS,L.length);

/* ---------- Zeitstrahl (Tagebuch): die Bilder stehen auf einer Linie, links früher, rechts heute ----------
   X[k] = Stelle des Bildes auf der Linie (1 = ein Bild weiter). Tage ohne Bild rücken die Nachbarn auseinander und stehen als kleine Zahl auf der Linie. */
let strahl=false,X=[],MARK=[];const marken=new Map(),linie=document.createElement('span');linie.className='zl';
/* Breite eines Querformats am Rand; in der Mitte wächst es auf das 1,75-fache */
const SB=()=>Math.max(72,Math.min(innerWidth*(klein()?.457:.25),(innerHeight-234)/1.4,460));
function zeit(){X=[];MARK=[];let x=0,vor=NaN;L.forEach((e,i)=>{const t=Date.parse(e.d+'T12:00'),leer=i?Math.max(0,Math.round((t-vor)/864e5)-1)||0:0;
    if(leer>6)MARK.push({x:x+.9,t:leer+' Tage',leer:1});else for(let j=0;j<leer;j++)MARK.push({x:x+.65+.3*j,t:String(new Date(vor+(j+1)*864e5).getDate()),leer:1});
    if(i)x+=1+(leer>6?.8:.3*leer);X.push(x);MARK.push({x,t:tag(e.d),kurz:tag(e.d,'kurz').split('.')[0],k:i});vor=t})}
function strich(){const W=innerWidth,b=SB(),g=G(),S=.375*b*z,dpr=devicePixelRatio||1,ab=klein()?12:16,ly=Math.round(Math.min(innerHeight-118,innerHeight/2-16+.583*b*z+ab)),keep=new Set(),eng=g<84;
  const still=ruhe()*((X[L.length-1]||0)/2-camX),sx=d=>W/2+g*(d-still)+S*Math.tanh(1.8*d);
  linie.style.transform=`translateY(${ly}px)`;if(!linie.parentNode)fl.appendChild(linie);
  /* Bild, Tag und Satz stehen beieinander: steht der Strahl, wandert der Satz mit der Vergrößerung */
  const ra=$('rand'),rx=ruhe()*(sx((X[nearest().c]||0)-camX)-W/2),rg=Math.max(0,W/2-(klein()?150:190));
  ra.style.top=ly+(klein()?40:44)+'px';ra.style.transform=rx?`translateX(${Math.round(Math.min(rg,Math.max(-rg,rx)))}px)`:'';
  L.forEach((e,k)=>{const d=X[k]-camX,pop=Math.exp(-d*d*2.4),sc=z*(1+.75*pop),x=sx(d);if(x+b*sc/2<-20||x-b*sc/2>W+20)return;
    const key=k+',0',el=live.get(key)||feld(k,k,0,b);keep.add(key);
    el.style.transform=`translate3d(${(x-el._w/2).toFixed(1)}px,${(ly-ab-el._h*sc/2-el._h/2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    el.style.opacity=(.62+.38*pop).toFixed(3);el.style.zIndex=pop>.5?3:2;scharf(el,e,sc*dpr)});
  MARK.forEach((m,i)=>{const d=m.x-camX,x=sx(d);let el=marken.get(i);if(x<-60||x>W+60||(eng&&m.leer)){if(el){el.remove();marken.delete(i)}return}
    if(!el){el=document.createElement('span');el.className='zm'+(m.leer?' ohne':'');fl.appendChild(el);marken.set(i,el)}
    const t=eng&&m.kurz||m.t;if(el.textContent!==t)el.textContent=t;el.classList.toggle('da',!m.leer&&Math.abs(d)<.5);el.style.transform=`translate3d(${x.toFixed(1)}px,${ly}px,0) translateX(-50%)`});
  for(const [key,el] of live)if(!keep.has(key)){el.remove();live.delete(key)}
  mitte()}
function leeren(){for(const M of [live,marken]){for(const el of M.values())el.remove();M.clear()}linie.remove()}

function aufbauen(roll){
  const n=L.length||1;
  COLS=Math.max(4,Math.round(Math.sqrt(n*1.3)));if(n>COLS&&n%COLS===0)COLS++;
  leeren();if(strahl)zeit();$('rand').classList.toggle('unter',strahl);$('rand').style.top=$('rand').style.transform='';if(!L.length)$('randT').textContent=$('randN').textContent='';
  z=1;vx=vy=0;target=null;centerKey='';
  camY=0;camX=strahl?X[L.length-1]||0:0;   /* Bild 01 liegt in der Mitte, die Nummern laufen nach rechts; im Zeitstrahl der neueste Tag */
  if(roll&&!RM){const x0=camX;camX=strahl?Math.max(0,x0-3.4):x0+6;target={x:x0,y:camY,k:.06}}
  $('leer').hidden=!!L.length;need=true}

function nearest(){if(strahl){let c=0;X.forEach((x,i)=>{if(Math.abs(x-camX)<Math.abs(X[c]-camX))c=i});return {c,r:0}}
  const r=Math.round(camY);let best=null,b2=1e9;
  for(const rr of [r-1,r,r+1])for(let cc=Math.floor(camX-.5)-1;cc<=Math.floor(camX-.5)+2;cc++){
    const dx=colX(cc,rr)-camX,dy=(rr-camY)*RY,d=dx*dx+dy*dy;if(d<b2){b2=d;best={c:cc,r:rr}}}
  return best}

/* Ein Bildfeld: Vorschau, Nummer; mit Vorgänger (e.V) liegt das alte Bild links der Linie darüber */
const GRIFF='<svg viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>',stand=e=>e.pp!=null?e.pp:e.p!=null?e.p:.5;
function feld(k,c,r,b0){const e=L[k],el=document.createElement('button');el.className='tl'+(e.V?' vgl':e.cut?' cut':'');el.dataset.k=k;el.dataset.c=c;el.dataset.r=r;el.tabIndex=-1;
  const ar=(e.w&&e.h)?e.w/e.h:1,w=strahl?Math.min(b0,b0*.8*ar):ar>=1?b0:b0*ar,h=strahl?w/ar:ar>=1?b0/ar:b0;el.style.width=w+'px';el.style.height=h+'px';el._w=w;el._h=h;
  el.setAttribute('aria-label',(e.t||'Bild')+(e.V?', '+ltNamen(e).join(' und '):'')+' öffnen');
  const bild=(q,kl)=>`<img${kl} src="${esc(q.lo||q.hi)}" alt="" decoding="async" draggable="false">`;
  el.innerHTML=bild(e,'')+(e.V?bild(e.V,' class="vo"')+`<b class="gr">${GRIFF}</b>`:'')+(strahl?'':`<i>${nr(k,L.length)}</i>`);
  if(e.V)el.style.setProperty('--p',stand(e)*100+'%');
  for(const im of el.querySelectorAll('img')){const an=()=>im.classList.add('in');if(im.complete&&im.naturalWidth)an();else{im.onload=an;im.onerror=an}}
  fl.appendChild(el);live.set(c+','+r,el);return el}
/* groß genug gezoomt: scharfes Bild nachladen */
function scharf(el,e,f){if(el.dataset.hi||Math.max(el._w,el._h)*f<=(strahl?480:700))return;el.dataset.hi=1;
  el.querySelectorAll('img').forEach((im,i)=>{const q=i?e.V:e;if(!q.lo||q.lo===q.hi)return;const hi=new Image();hi.decoding='async';hi.src=q.hi;hi.onload=()=>{im.src=hi.src}})}

function render(){
  if(strahl){strich();return}
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H/2,g=G(),b0=B0(),R=Math.max(W,H)*.75,dpr=devicePixelRatio||1;
  const kc=Math.ceil(W/g*.9)+2,kr=Math.ceil(H/(g*RY)*.9)+2,keep=new Set();
  if(!L.length){for(const el of live.values())el.remove();live.clear();return}
  for(let r=Math.floor(camY)-kr;r<=Math.floor(camY)+kr;r++)for(let c=Math.floor(camX)-kc;c<=Math.floor(camX)+kc;c++){
    const fx=(colX(c,r)-camX)*g,fy=(r-camY)*g*RY,d=Math.hypot(fx,fy),u=d/g;
    const pop=Math.exp(-u*u*1.1),f=1+.42*Math.exp(-u*u*.45),sx=cx+fx*f,sy=cy+fy*f,t=Math.min(1,d/R);
    if(sx<-g||sx>W+g||sy<-g||sy>H+g)continue;
    const key=c+','+r,k=kAt(c,r);if(k<0)continue;keep.add(key);const e=L[k];
    const el=live.get(key)||feld(k,c,r,b0);
    const sc=z*(1+.75*pop);
    el.style.transform=`translate3d(${(sx-el._w/2).toFixed(1)}px,${(sy-el._h/2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    el.style.opacity=Math.min(1,.5+.5*pop+.2*(1-t)).toFixed(3);el.style.zIndex=pop>.5?3:pop>.05?2:1;
    scharf(el,e,sc*dpr);
  }
  for(const [key,el] of live)if(!keep.has(key)){el.remove();live.delete(key)}
  mitte()}

/* Randzeile: Titel und Nummer · Datum · Quelle des Bildes in der Mitte */
let randTimer=0;
function mitte(){const nb=nearest(),key=nb.c+','+nb.r;if(key===centerKey)return;centerKey=key;const k=kAt(nb.c,nb.r);if(k<0)return;const e=L[k];
  $('randT').textContent=e.t||'';$('randN').textContent=[nr(k,L.length)+' / '+String(L.length).padStart(2,'0'),strahl?'':e.d,e.q].filter(Boolean).join('   ·   ');
  const r=$('rand');r.classList.add('wechsel');clearTimeout(randTimer);randTimer=setTimeout(()=>r.classList.remove('wechsel'),90)}

function frame(){
  if(!ptrs.size&&!ltOffen){
    if(strahl&&L.length){camY=vy=0;const a=X[0]-.3,b=X[L.length-1]+.3;if(camX<a||camX>b){camX=Math.min(b,Math.max(a,camX));vx=0;need=true}}   /* an den Enden ist Schluss */
    const sp=Math.hypot(vx,vy);
    if(sp>.004&&!target){camX+=vx;camY+=vy;vx*=.955;vy*=.955;need=true;if(sp<.006)vx=vy=0}
    else if(performance.now()-lastWheel>350){
      if(!target){const nb=nearest();target={x:colX(nb.c,nb.r),y:nb.r,k:.055}}
      const ex=target.x-camX,ey=target.y-camY;
      if(Math.abs(ex)>.0008||Math.abs(ey)>.0008){camX+=ex*target.k;camY+=ey*target.k;need=true}else{camX=target.x;camY=target.y}}}
  if(need){need=false;render()}
  requestAnimationFrame(frame)}
/* Zeitstrahl: so weit heraus, bis alle Tage nebeneinander passen (ganz). Auf dem Weg dahin rückt der Strahl in die Mitte und steht still,
   dann wandert nur noch die Vergrößerung, wie im Dock (ruhe: 0 = Strahl wandert, 1 = Strahl steht). */
const ganz=()=>innerWidth*.94/((X[L.length-1]+1.8)*G()/z);
const zmin=()=>strahl&&L.length?Math.max(.14,Math.min(ZMIN,ganz())):ZMIN;
const ruhe=()=>{if(!strahl||L.length<2||ganz()<.14)return 0;const u=Math.min(1,Math.max(0,(.9-z)/(.9-Math.min(ZMIN,ganz()))));return u*u*(3-2*u)};
function zoomBy(f){z=Math.min(ZMAX,Math.max(zmin(),z*f));need=true}

/* Zeiger: ziehen = bewegen, zwei Finger = Größe, kurz tippen = Mitte öffnen oder hinfahren.
   Am Griff des Bildes in der Mitte: waagerecht ziehen = Schieber. Senkrecht oder ein zweiter Finger: wieder die Fläche. */
const ptrs=new Map();let moved=0,downTile=null,pinch=null,griff=null;
let ersteRuehrung=true;
function geruehrt(){if(!ersteRuehrung)return;ersteRuehrung=false;$('tipp').classList.add('weg');try{sessionStorage.setItem('pofBoardsTipp','1')}catch(_){}}
try{if(sessionStorage.getItem('pofBoardsTipp')){ersteRuehrung=false;$('tipp').classList.add('weg')}}catch(_){}
function griffLos(){if(!griff)return;ptrs.set(griff.id,{x:griff.x,y:griff.y});griff=null}
fl.addEventListener('pointerdown',e=>{if(e.button>0)return;const gr=e.target.closest('.gr'),t=gr&&gr.closest('.tl');
  if(t&&!ptrs.size&&!griff&&t.dataset.c+','+t.dataset.r===centerKey){griff={id:e.pointerId,el:t,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,p0:stand(L[t.dataset.k]),an:false};moved=0;downTile=t;target=null;vx=vy=0;return}
  griffLos();ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});target=null;
  if(ptrs.size===1){moved=0;downTile=e.target.closest('.tl');vx=vy=0}
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)||1;downTile=null}});
addEventListener('pointermove',e=>{
  if(griff&&e.pointerId===griff.id){const dx=e.clientX-griff.x0,dy=e.clientY-griff.y0;griff.x=e.clientX;griff.y=e.clientY;
    if(!griff.an){if(Math.hypot(dx,dy)<5)return;if(Math.abs(dy)>Math.abs(dx)*1.2){griffLos();moved=9;fl.classList.add('drag');return}griff.an=true;geruehrt()}
    const q=L[griff.el.dataset.k],b=griff.el.getBoundingClientRect().width||1;q.pp=Math.min(1,Math.max(0,griff.p0+dx/b));griff.el.style.setProperty('--p',q.pp*100+'%');return}
  const p=ptrs.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size>=2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;zoomBy(d/pinch);pinch=d;moved+=99;geruehrt();return}
  moved+=Math.abs(dx)+Math.abs(dy);if(moved>6){fl.classList.add('drag');geruehrt()}
  const g=G(),now=performance.now(),dt=Math.max(1,now-lastMove);lastMove=now;
  if(strahl){const s=ruhe();let w=s<.5?-dx/(g*(1-s)):dx/(g*s);if((camX<X[0]&&w<0)||(camX>X[L.length-1]&&w>0))w*=.3;camX+=w;vx=w/dt*16;need=true;return}   /* steht der Strahl, folgt die Vergrößerung dem Finger */
  camX-=dx/g;camY-=dy/(g*RY);vx=-dx/g/dt*16;vy=-dy/(g*RY)/dt*16;need=true});
const up=e=>{if(griff&&e.pointerId===griff.id){const an=griff.an;griff=null;if(!an&&e.type==='pointerup'&&downTile)oeffne(+downTile.dataset.k);downTile=null;return}
  if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(ptrs.size){vx=vy=0;return}
  fl.classList.remove('drag');target=null;if(performance.now()-lastMove>80)vx=vy=0;
  if(moved<=6&&downTile){vx=vy=0;const c=+downTile.dataset.c,r=+downTile.dataset.r;
    if(c+','+r===centerKey)oeffne(+downTile.dataset.k);else target={x:colX(c,r),y:r,k:.14};need=true}
  downTile=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
fl.addEventListener('wheel',e=>{e.preventDefault();target=null;vx=vy=0;geruehrt();
  const f=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1,dx=e.deltaX*f,dy=e.deltaY*f,g=G();
  const trackpadPan=!e.ctrlKey&&e.deltaMode===0&&(Math.abs(dx)>0.5||(Math.abs(dy)<40&&!Number.isInteger(dy)));
  if(trackpadPan){if(strahl)camX+=(Math.abs(dx)>Math.abs(dy)?dx:dy)/g;else{camX+=dx/g;camY+=dy/(g*RY)}need=true;lastWheel=performance.now();return}
  zoomBy(Math.exp(-dy*(e.ctrlKey?.012:.0016)))},{passive:false});
fl.addEventListener('click',e=>e.preventDefault());
$('zp').onclick=()=>{zoomBy(1.25);geruehrt()};$('zm').onclick=()=>{zoomBy(.8);geruehrt()};
addEventListener('resize',()=>{leeren();centerKey='';need=true});

/* ---------- Boards wechseln ---------- */
async function zeige(b,roll){
  if(!BOARDS.includes(b))b='zeichnungen';board=b;
  for(const btn of document.querySelectorAll('#reiter [data-b]'))btn.setAttribute('aria-selected',btn.dataset.b===b);
  document.title=NAME[b]+' · Boards';
  try{sessionStorage.setItem('pofBoard',b)}catch(_){}
  fl.classList.add('weg');
  await Promise.all([lade(b),new Promise(r=>setTimeout(r,RM?0:120))]);if(board!==b)return;
  L=DATA[b];strahl=!!STRAHL[b];zaehler();aufbauen(roll);render();fl.classList.remove('weg')}
$('reiter').addEventListener('click',e=>{const btn=e.target.closest('[data-b]');if(!btn||btn.dataset.b===board)return;
  history.replaceState(null,'','#'+btn.dataset.b);zeige(btn.dataset.b,true)});
$('reiter').addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();e.stopPropagation();
  const i=BOARDS.indexOf(board),n=BOARDS[(i+(e.key==='ArrowRight'?1:BOARDS.length-1))%BOARDS.length];history.replaceState(null,'','#'+n);zeige(n,true).then(()=>document.querySelector(`#reiter [data-b=${n}]`).focus())});

/* ---------- Leuchttisch ---------- */
const lt=$('lt'),ltS=$('ltS'),ltI=$('ltI'),ltImg=$('ltImg'),ltI2=$('ltI2'),ltImg2=$('ltImg2'),ltTeil=$('ltTeil');
let ltOffen=false,ltK=0,lz={s:1,x:0,y:0,fit:1,w:1,h:1},ltPush=false,letzterFokus=null;
function ltLayout(reset){const W=ltS.clientWidth,H=ltS.clientHeight,padX=klein()?12:84,pad=klein()?12:32,e=L[ltK];if(!e)return;
  const w=e.w||1,h=e.h||1;lz.w=w;lz.h=h;lz.fit=Math.min((W-padX*2)/w,(H-pad*2)/h);
  if(reset||lz.s<lz.fit){lz.s=lz.fit;lz.x=(W-w*lz.s)/2;lz.y=(H-h*lz.s)/2}
  for(const el of [ltI,ltI2]){el.style.width=w+'px';el.style.height=h+'px'}ltZeichne()}
function ltZeichne(){const W=ltS.clientWidth,H=ltS.clientHeight,ww=lz.w*lz.s,hh=lz.h*lz.s;
  /* nie aus dem Bild fallen: kleiner als die Bühne = mittig, größer = Ränder halten */
  lz.x=ww<=W?(W-ww)/2:Math.min(0,Math.max(W-ww,lz.x));lz.y=hh<=H?(H-hh)/2:Math.min(0,Math.max(H-hh,lz.y));
  for(const el of [ltI,ltI2]){el.style.transform=`translate3d(${lz.x}px,${lz.y}px,0) scale(${lz.s})`;el.style.borderWidth=(1/lz.s)+'px';el.style.borderRadius=(3/lz.s)+'px'}
  ltS.classList.toggle('gross',lz.s>lz.fit*1.01);teilen()}
/* ---------- Schieber: links der Linie das alte Bild, rechts das neue ----------
   Die Linie klebt am Bild (teil = Stelle im Bild, 0 bis 1) und wandert beim Zoomen und Verschieben mit. Läuft sie aus der Bühne, bleibt sie am Rand stehen, der Griff ist immer erreichbar.
   Das alte Bild steckt in einem Fenster, das nur verschoben wird: kein Neuzeichnen beim Ziehen. */
const ltNamen=e=>(e.n&&e.n.length===2?e.n:['vorher','nachher']).map(String);
let teil=.5,schieb=null,teilX=0;
function teilen(){if(!ltS.classList.contains('vgl'))return;
  const W=ltS.clientWidth,H=ltS.clientHeight,ww=lz.w*lz.s,a=Math.max(0,lz.x),b=Math.min(W,lz.x+ww),o=Math.max(0,lz.y),u=Math.min(H,lz.y+lz.h*lz.s),x=teilX=Math.min(b,Math.max(a,lz.x+teil*ww));
  $('ltVo').style.transform=`translate3d(${x-W}px,0,0)`;$('ltVi').style.transform=`translate3d(${W-x}px,0,0)`;
  /* Griff: Abstand zu den Blätter-Pfeilen, am Handy zum Rand, von dem Zurück gewischt wird */
  const rand=klein()?[56,28]:[88,88];
  ltTeil.style.transform=`translate3d(${x}px,${o}px,0)`;ltTeil.style.height=(u-o)+'px';ltTeil.style.setProperty('--g',Math.min(W-rand[1],Math.max(rand[0],x))-x+'px');
  const p=Math.round(teil*100),n=ltNamen(L[ltK]);ltTeil.setAttribute('aria-valuenow',p);ltTeil.setAttribute('aria-valuetext',p+' Prozent '+n[0]);
  const yy=o>=26?o-22:o+8;for(const [id,xx,frei] of [['ltL',a+(o>=26?0:8),x-a],['ltR',b-(o>=26?0:8),b-x]]){const el=$(id);el.style.transform=`translate3d(${xx}px,${yy}px,0)`+(id==='ltR'?' translateX(-100%)':'');el.style.opacity=Math.min(1,Math.max(0,(frei-6)/44)).toFixed(2)}}
function teilSetz(p){teil=Math.min(1,Math.max(0,p));L[ltK].pp=teil;teilen()}
ltTeil.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;
  const s=(e.shiftKey||e.key.startsWith('Page')?.1:.02)*Math.min(1,ltS.clientWidth/(lz.w*lz.s)),d={ArrowRight:s,ArrowUp:s,PageUp:s,ArrowLeft:-s,ArrowDown:-s,PageDown:-s,Home:-9,End:9}[e.key];
  if(!d)return;e.preventDefault();e.stopPropagation();teilSetz((teilX-lz.x)/(lz.w*lz.s)+d)});
/* höchstens 2 Bildschirmpunkte je Bildpixel (kleine Renderings werden sonst Matsch), mindestens 1,5-fach */
function ltZoom(f,px,py){const s2=Math.min(Math.max(lz.fit*1.5,2),Math.max(lz.fit,lz.s*f)),k=s2/lz.s;lz.x=px-(px-lz.x)*k;lz.y=py-(py-lz.y)*k;lz.s=s2;ltZeichne()}
function ltFuell(){const e=L[ltK];if(!e)return;
  ltI.classList.toggle('cut',!!e.cut&&!e.V);
  const zeigBild=(im,q)=>{im.src=q.lo||q.hi;if(q.hi&&q.hi!==q.lo){const hi=new Image(),k=ltK;hi.onload=()=>{if(k===ltK&&ltOffen)im.src=hi.src};hi.src=q.hi}};
  zeigBild(ltImg,e);ltImg.alt=e.t||'';ltS.classList.toggle('vgl',!!e.V);
  if(e.V){const n=ltNamen(e);zeigBild(ltImg2,e.V);ltImg2.alt=(e.t||'')+', '+n[0];ltImg.alt+=', '+n[1];teil=stand(e);
    const mit=e.V.d&&e.d;$('ltL').textContent=n[0]+(mit?' · '+tag(e.V.d,'kurz'):'');$('ltR').textContent=n[1]+(mit?' · '+tag(e.d,'kurz'):'')}
  $('ltV').disabled=strahl&&ltK===0;$('ltN').disabled=strahl&&ltK===L.length-1;
  $('ltB').textContent=NAME[board];
  $('ltNr').textContent=nr(ltK,L.length)+' / '+String(L.length).padStart(2,'0');
  $('ltT').textContent=e.t||'';$('ltQ').textContent=e.q||'';$('ltD').textContent=strahl?tag(e.d,klein()?'':'lang'):e.d||'';
  /* 3D vorbereitet: steht ein Modell im Eintrag, erscheint der Knopf; die Ansicht selbst ist noch nicht gebaut */
  const b3=$('lt3d');b3.classList.toggle('da',!!e.modell);b3.disabled=typeof window.pofBoards3D!=='function';
  b3.textContent=b3.disabled?'3D-Ansicht kommt':'3D ansehen';b3.onclick=()=>window.pofBoards3D&&window.pofBoards3D(e,ltS);
  ltLayout(true)}
function oeffne(k,ohneVerlauf){if(!L[k])return;ltK=k;letzterFokus=document.activeElement;
  if(!ohneVerlauf){history.pushState({lt:1},'','#'+board+'/'+(k+1));ltPush=true}
  ltOffen=true;lt.classList.add('on');lt.setAttribute('aria-hidden','false');ltFuell();(L[k].V?ltTeil:$('ltZu')).focus({preventScroll:true})}   /* direkt geöffnet: Pfeiltasten schieben; beim Blättern bleibt der Fokus, wo er ist */
function schliesse(vonVerlauf){if(!ltOffen)return;ltOffen=false;lt.classList.remove('on');lt.setAttribute('aria-hidden','true');
  if(!vonVerlauf){if(ltPush&&history.state&&history.state.lt)history.back();else history.replaceState(null,'','#'+board)}ltPush=false;
  for(const el of live.values())if(el.classList.contains('vgl'))el.style.setProperty('--p',stand(L[el.dataset.k])*100+'%');
  /* Fläche auf das zuletzt gesehene Bild stellen */
  if(strahl){camX=X[ltK]||0;target=null;vx=vy=0;centerKey='';need=true}
  else{const nb=nearest(),n=L.length;let d=mod(ltK-kAt(nb.c,nb.r),n);if(d){if(d>n/2)d-=n;camX=colX(nb.c+d,nb.r);camY=nb.r;target=null;vx=vy=0;centerKey='';need=true}}
  if(letzterFokus&&letzterFokus.focus)try{letzterFokus.focus({preventScroll:true})}catch(_){}}
function blaettern(d){if(!L.length)return;if(strahl&&!L[ltK+d])return;ltK=mod(ltK+d,L.length);history.replaceState(history.state,'','#'+board+'/'+(ltK+1));ltFuell()}
$('ltZu').onclick=()=>schliesse();$('ltV').onclick=()=>blaettern(-1);$('ltN').onclick=()=>blaettern(1);
/* Bühne: Rad/Klemmen = zoomen, Doppeltippen = 2,5-fach oder zurück, ziehen = verschieben (gezoomt) oder wischen (blättern), an der Linie = Schieber.
   Kommt ein zweiter Finger dazu, wird aus dem Schieben wieder Zoomen. */
const lp=new Map();let lpinch=null,lmove=0,lstart=null,ltap=0;
ltS.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;lp.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{ltS.setPointerCapture(e.pointerId)}catch(_){}   /* sonst bleibt der Zeiger hängen, wenn man außerhalb loslässt */
  if(lp.size===1){lmove=0;lstart={x:e.clientX,y:e.clientY,t:performance.now()};
    schieb=e.target.closest('#ltTeil')?{ab:e.clientX-teilX}:null;ltS.classList.toggle('schiebt',!!schieb)}
  if(lp.size===2){schieb=null;ltS.classList.remove('schiebt');const [a,b]=[...lp.values()];lpinch=Math.hypot(a.x-b.x,a.y-b.y)||1}});
ltS.addEventListener('pointermove',e=>{const p=lp.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;lmove+=Math.abs(dx)+Math.abs(dy);
  const r=ltS.getBoundingClientRect();
  if(lp.size>=2&&lpinch){const [a,b]=[...lp.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;ltZoom(d/lpinch,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);lpinch=d;return}
  if(schieb){teilSetz((e.clientX-schieb.ab-lz.x)/(lz.w*lz.s));return}
  if(lz.s>lz.fit*1.01){lz.x+=dx;lz.y+=dy;ltZeichne()}});
const lup=e=>{if(!lp.has(e.pointerId))return;lp.delete(e.pointerId);if(schieb){schieb=null;ltS.classList.remove('schiebt');lstart=null;return}if(lp.size<2)lpinch=null;if(lp.size||!lstart)return;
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
    else if(e.key==='Tab'){const f=[...lt.querySelectorAll('button:not([disabled]),[role=slider]')].filter(b=>b.offsetParent);if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
    return}
  if(e.target.closest&&e.target.closest('#reiter'))return;
  const nb=nearest();let c=nb.c,r=nb.r;
  if(e.key==='ArrowRight')c++;else if(e.key==='ArrowLeft')c--;else if(e.key==='ArrowDown')r++;else if(e.key==='ArrowUp')r--;
  else if(strahl&&e.key==='Home')c=0;else if(strahl&&e.key==='End')c=L.length-1;
  else if(e.key==='Enter'||e.key===' '){if(e.target.closest&&e.target.closest('a,button:not(.tl)'))return;e.preventDefault();const k=kAt(c,r);if(k>=0)oeffne(k);return}
  else if(e.key==='+'||e.key==='='){zoomBy(1.25);return}else if(e.key==='-'){zoomBy(.8);return}
  else if(e.key>='1'&&e.key<=String(BOARDS.length)&&e.key.length===1){const n=BOARDS[+e.key-1];if(n!==board){history.replaceState(null,'','#'+n);zeige(n,true)}return}
  else return;
  if(strahl){r=0;c=Math.min(L.length-1,Math.max(0,c))}
  e.preventDefault();geruehrt();target={x:colX(c,r),y:r,k:.14};need=true});

/* ---------- Adresse ---------- */
function ausAdresse(){const m=location.hash.slice(1).split('/');return {b:BOARDS.includes(m[0])?m[0]:null,k:m[1]?(+m[1]-1):-1}}
addEventListener('popstate',async()=>{const a=ausAdresse();
  if(a.b&&a.b!==board){schliesse(true);await zeige(a.b,false)}
  if(a.k>=0&&L[a.k]){if(!ltOffen)oeffne(a.k,true);else{ltK=a.k;ltFuell()}}else schliesse(true)});

/* Eingebettet im pof Board (iframe): dort gibt es eigenes Schließen, also kein Zurück-Link.
   „zul“ = der Zurück-Knopf der App liegt oben links (Handy), sonst unten links. Das weiß nur die App: neben der Leiste und bei großer Schrift ist der Rahmen auch am Rechner schmal */
if(window.top!==window){$('zur').hidden=true;document.body.classList.add('drin');
  try{const q=window.parent.matchMedia('(max-width:760px)'),z=()=>document.body.classList.toggle('zul',q.matches);z();q.addEventListener('change',z)}catch(_){}}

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
