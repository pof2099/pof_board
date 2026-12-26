/* Reise (v135, 26.12.2026): die Fotoorte als Weg, in der echten Reihenfolge.
   Daten: Doc karte/reise {st:[{o,n,v,b,f,basis,kette,ll}]}. Sie stehen nur in der Datenbank, nie in dieser Datei: ohne Anmeldung gibt es den Knopf nicht.
     o Ort wie auf der Website · n Anzeigename · v erster Tag · b letzter Tag · f Film (v ist dann das Scan-Datum) · ll Lage, falls sie nicht in ORTE steht
     basis Wohnort: Jede Reise ist eine Schleife von dort hin und zurück, nie ein erfundener Direktweg · kette geht von der vorigen Station weiter statt von der Basis
   Hängt sich an karte/index.html an, ohne dort etwas umzubauen: karteMal, fotos, zu und fotoOrt bekommen je eine Zeile davor. */
(()=>{
if(!window.L||typeof karteMal!=='function')return;
let RS=null,rI=null,laeuft=false,rT=0,rG=0;const rL=L.layerGroup(),rM=L.layerGroup();
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const tg=s=>{const a=String(s).split('-').map(Number);return{j:a[0],m:a[1]-1,t:a[2]}};
const zahl=n=>n.toLocaleString('de-DE'),rund=(n,s)=>Math.round(n/s)*s;
const name=s=>s.n||s.o;

/* ---------- Texte ---------- */
function wann(s){const a=tg(s.v),b=s.b&&tg(s.b),mj=x=>MON[x.m]+' '+x.j;
  if(s.basis)return b?mj(a)+' bis '+mj(b):'seit '+mj(a);
  if(s.f)return 'Film, gescannt am '+a.t+'. '+mj(a);
  if(!b||s.b===s.v)return a.t+'. '+mj(a);
  return a.t+'. '+(a.m===b.m?'':MON[a.m]+' ')+'bis '+b.t+'. '+mj(b)}
const saison=s=>{const m=tg(s.v).m;return m===11||m<2?'Winter':m<5?'Frühling':m<8?'Sommer':'Herbst'};
/* Serien der Website zu dieser Station: Film zu Film, Digital zu Digital, sonst alles vom Ort. Die größte steht vorn und auf der Karte */
function serien(s){const A=WEB.filter(p=>p.p===s.o&&(p.k==='Digital'||p.k==='Analog')&&p.i&&p.i[0]);if(s.basis)return A.sort((a,b)=>b.i.length-a.i.length);const B=A.filter(p=>(p.k==='Analog')===!!s.f);return (B.length?B:A).sort((a,b)=>b.i.length-a.i.length)}

/* ---------- Wege ---------- */
const km=(a,b)=>map.distance(a,b)/1000;
/* Bogen als echte Kurve: Leaflet rundet jede Ecke auf ganze Punkte, ein Vieleck wird bei kurzen Wegen eckig.
   Die Mitte liegt im Kartenbild links vom Weg. Hin und zurück ergeben so ein Blatt. nord: immer nach oben */
const C=L.CRS.EPSG3857;
function bogen(a,b,k,nord){const p=C.latLngToPoint(L.latLng(a),10),q=C.latLngToPoint(L.latLng(b),10),dx=q.x-p.x,dy=q.y-p.y;let nx=dy*k,ny=-dx*k;if(nord&&ny>0){nx=-nx;ny=-ny}
  return [L.latLng(a),C.pointToLatLng(L.point((p.x+q.x)/2+nx,(p.y+q.y)/2+ny),10),L.latLng(b)]}
const Kurve=L.Polyline.extend({_updatePath(){const o=map.getPixelOrigin(),f=l=>{const q=map.project(l).subtract(o);return q.x.toFixed(1)+' '+q.y.toFixed(1)},B=this.bogen;this._renderer._setPath(this,'M'+f(B[0])+'Q'+f(B[1])+' '+f(B[2]))}});
/* höchster Punkt der Kurve je Achse, damit der Blick sie ganz fasst */
const huelle=B=>[.25,.5,.75].map(t=>{const u=1-t,[p,m,q]=B.map(l=>C.latLngToPoint(l,10));return C.pointToLatLng(L.point(u*u*p.x+2*u*t*m.x+t*t*q.x,u*u*p.y+2*u*t*m.y+t*t*q.y),10)}).concat([B[0],B[2]]);
function bauen(d){const S=((d&&d.st)||[]).map(s=>Object.assign({},s,{ll:s.ll||ORTE[s.o]})).filter(s=>s.ll&&/^\d{4}-\d\d-\d\d$/.test(s.v||''));if(S.length<3)return null;
  let basis=null;S.forEach((s,i)=>{const kette=x=>x&&x.kette&&!x.basis;
    s.von=s.basis?basis:kette(s)&&S[i-1]?S[i-1]:basis;if(s.basis)basis=s;
    s.heim=!s.basis&&basis&&!kette(S[i+1])?basis:null;
    s.hin=s.von?bogen(s.von.ll,s.ll,s.basis?.16:.2,s.basis):null;s.her=s.heim?bogen(s.ll,s.heim.ll,.2):null;
    s.km=s.von?km(s.von.ll,s.ll):0;s.kmH=s.heim?km(s.ll,s.heim.ll):0});
  return S}
const linie=(B,o)=>{const l=new Kurve(huelle(B),Object.assign({renderer:glas,color:tok('ink'),weight:1.2,opacity:.5,fill:false,interactive:false},o));l.bogen=B;return l.addTo(rL)};
/* i = Station, −1 = alles */
function malen(i,ziehen){rL.clearLayers();rM.clearLayers();const ink=tok('ink'),da=new Map();
  RS.forEach((s,k)=>{if(i>=0&&k>i)return;const jetzt=k===i;
    if(s.hin&&!jetzt)linie(s.hin,i<0?{weight:1.4,opacity:.75}:{});
    if(s.her&&!jetzt)linie(s.her,i<0?{weight:1.4,opacity:.75}:{});
    if(!jetzt)da.set(name(s),k)});
  da.forEach((k,n)=>{const s=RS[k];if(i>=0&&name(RS[i])===n)return;
    L.circleMarker(s.ll,{renderer:glas,radius:s.basis?4.5:3.2,color:tok('bg'),weight:1.5,fillColor:ink,fillOpacity:1,interactive:false}).addTo(rM);
    /* Der Punkt ist klein, die Tippfläche nicht */
    L.marker(s.ll,{title:n,alt:n,icon:L.divIcon({className:'',iconSize:[34,34]})}).on('click',()=>{halt();station(k)}).addTo(rM)});
  if(i<0)return;const s=RS[i],B=serien(s)[0];
  if(s.hin){const l=linie(s.hin,{weight:2.6,opacity:1}),e=l.getElement();
    if(ziehen&&e&&!ruhig.matches){const n=e.getTotalLength();e.style.strokeDasharray=n;e.style.strokeDashoffset=n;e.getBoundingClientRect();e.style.transition='stroke-dashoffset 700ms cubic-bezier(.77,0,.175,1)';e.style.strokeDashoffset=0;
      /* nach dem Ziehen wieder eine gewöhnliche Linie: beim Zoomen ändert sich die Länge */
      setTimeout(()=>{e.style.transition=e.style.strokeDasharray=e.style.strokeDashoffset=''},760)}}
  const m=L.marker(s.ll,{title:name(s),alt:name(s),zIndexOffset:900,interactive:false,keyboard:false,icon:B?zeichen('<img alt="" src="../web/t/'+esc(B.i[0][0])+'.jpg">',64,64,'fpin'):zeichen('<span>'+esc(name(s))+'</span>',160,24,'nr an')}).addTo(rM);
  if(ziehen&&s.hin&&!ruhig.matches){const x=m.getElement();x.style.opacity=0;setTimeout(()=>{x.style.transition='opacity 200ms ease';x.style.opacity=1},560)}}

/* ---------- Blick: der ganze Weg dieser Station, frei von Suche und Karte unten ---------- */
function blick(i,sofort){const P=[];(i<0?RS:[RS[i]]).forEach(s=>{P.push(s.ll);if(s.hin)P.push(...huelle(s.hin));if(i<0&&s.her)P.push(...huelle(s.her))});const b=L.latLngBounds(P),f=frei(),g=map.getSize();
  const w=Math.max(60,f.w-(i<0?44:88)),h=Math.max(44,f.h-(i<0?44:100));let z=map.getBoundsZoom(b,false,L.point(g.x-w,g.y-h));
  z=Math.max(1,Math.min(i>=0&&!RS[i].hin?8:9,z||1));
  hin(map.unproject(map.project(b.getNorthWest(),z).add(map.project(b.getSouthEast(),z)).divideBy(2),z),z,f.x+f.w/2,f.y+f.h/2,sofort)}
function sichtbar(gang,f){const t0=Date.now();(function p(){if(gang!==rG)return;if((Date.now()-t0<200||$('map').classList.contains('weg'))&&Date.now()-t0<1700){setTimeout(p,50);return}f()})()}

/* ---------- Karte unten ---------- */
const PF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.500"/></svg>';
/* der ganze Film passt ins Bild; das Jahr steht nur am Anfang, sonst sagt es der Text darüber */
function film(){const G=[];RS.forEach((s,k)=>{const n=saison(s);let g=G[G.length-1];if(!g||g.n!==n)G.push(g={n,l:[]});g.l.push(k)});G.forEach((g,i)=>{g.t=g.n+(i?'':' '+String(tg(RS[0].v).j%100))});
  return '<div class="zs rz" role="group" aria-label="Stationen nach Jahreszeit">'+G.map(g=>'<section style="flex:'+g.l.length+' 1 '+Math.max(g.t.length*7.1+1,g.l.length*10.5)+'px"><div>'+g.l.map(k=>'<i role="button" tabindex="0" data-st="'+k+'" title="'+esc(name(RS[k]))+'" aria-label="'+esc(name(RS[k]))+'"'+(k===rI?' class="an" aria-current="true"':'')+'></i>').join('')+'</div><span class="rn" data-kurz="'+g.t.replace(/^(.)\S*/,'$1')+'">'+esc(g.t)+'</span></section>').join('')+'</div>'}
function karte(){const k=$('pk'),i=rI;k.hidden=false;let h='';
  if(i<0){const g=RS.reduce((a,s)=>a+s.km+s.kmH,0),a=tg(RS[0].v),b=tg(RS[RS.length-1].b||RS[RS.length-1].v);
    h=kopf('Deine Reisen',MON[a.m]+' '+a.j+' bis '+MON[b.m]+' '+b.j,RS.length+' Stationen','rund '+zahl(rund(g,1000))+' km Luftlinie')+film()+'<div class="kn"><button class="z" data-r="spiel">Abspielen</button><button data-r="orte">Alle Orte</button></div>'}
  else{const s=RS[i],F=serien(s);
    h=(F.length?'<div class="fst rf">'+F.map(f=>'<a href="../web/#'+esc(f.id)+'" title="'+esc(f.t)+'"><img loading="lazy" src="../web/t/'+esc(f.i[0][0])+'.jpg" width="'+Math.round(92*f.i[0][1]/f.i[0][2])+'" height="92" alt="'+esc(f.t)+'"></a>').join('')+'</div>':'')+
      kopf(name(s),wann(s)+(F.length?'':'. Noch kein Bild auf der Website.'),s.von?zahl(rund(s.km,s.km<200?1:10))+' km ab '+name(s.von):'Hier beginnt es',(i+1)+' / '+RS.length)+film()+
      '<div class="kn rk"><button data-r="vor" aria-label="Vorige Station"'+(i?'':' disabled')+'>'+PF+'</button>'+(laeuft?'<button class="z" data-r="halt">Anhalten</button>':'<button class="z" data-r="weiter">'+(i<RS.length-1?'Weiter':'Alle Reisen')+'</button><button data-r="spiel">Abspielen</button>')+'</div>'}
  k.innerHTML='<div class="in">'+h+'</div>';
  /* passt ein Name nicht (kleines Handy, große Schrift), reicht überall der Anfangsbuchstabe */
  const N=[...k.querySelectorAll('.rz .rn')];if(N.some(e=>e.scrollWidth>e.clientWidth+1))N.forEach(e=>{e.textContent=e.dataset.kurz})}

/* ---------- Ablauf ---------- */
function station(i,sofort){if(!RS)return;const neu=rI==null,g=++rG;clearTimeout(rT);
  if(neu){if(!fOn){fOn=true;$('fotoB').setAttribute('aria-pressed',true)}listeZu(true);map.removeLayer(FL);kreisL.clearLayers();pinL.clearLayers();rL.addTo(map);rM.addTo(map);map.options.zoomSnap=.25/* Viertelstufen: der Weg füllt das Bild */}
  rI=i;akt={id:'r:'+i,reise:i};karte();
  /* Neue Linie erst zeichnen, wenn die Karte an ihrem Platz steht */
  setTimeout(()=>{if(g===rG){rL.clearLayers();rM.clearLayers()}},sofort||ruhig.matches?0:145);blick(i,sofort);
  sichtbar(g,()=>{malen(i,!sofort);if(laeuft)rT=setTimeout(()=>{if(laeuft&&g===rG)i>=0&&i<RS.length-1?station(i+1):(halt(),station(-1))},i<0?600:2300)})}
function halt(){laeuft=false;clearTimeout(rT)}
function ende(){if(rI==null)return;halt();rG++;rI=null;map.options.zoomSnap=1;map.removeLayer(rL);map.removeLayer(rM);rL.clearLayers();rM.clearLayers()}
function tipp(w){if(w==='auf')station(-1);
  else if(w==='spiel'){laeuft=true;station(rI==null||rI<0||rI>=RS.length-1?0:rI+1)}
  else if(w==='halt'){halt();karte()}
  else if(w==='vor'){halt();station(Math.max(0,rI-1))}
  else if(w==='weiter'){halt();station(rI<RS.length-1?rI+1:-1)}
  else if(w==='orte')fotos(true)}
$('pk').addEventListener('click',e=>{const s=e.target.closest('[data-st]');if(s){halt();station(+s.dataset.st);return}const b=e.target.closest('[data-r]');if(b&&!b.disabled)tipp(b.dataset.r)});
$('pk').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-st]')){e.preventDefault();e.target.click()}});
addEventListener('keydown',e=>{if(rI==null||/INPUT|TEXTAREA/.test(e.target.tagName||'')||e.target.closest&&e.target.closest('#map'))return;if(e.key==='ArrowRight')tipp('weiter');if(e.key==='ArrowLeft'&&rI>0)tipp('vor')});
map.on('dragstart',()=>{if(laeuft){halt();if(rI!=null)karte()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&laeuft){halt();if(rI!=null)karte()}});
/* Zurück-Knopf unten links (Tablet hochkant): Die Karte unten rückt darüber, sonst verdeckt er ihren ersten Knopf */
function unten(){let h=0;try{const b=parent!==window&&parent.document.getElementById('wovBack');if(b&&b.offsetParent!==null&&!breit.matches){const w=parent.document.getElementById('wovF').getBoundingClientRect(),q=b.getBoundingClientRect();if(q.top-w.top>w.height*.7&&q.left-w.left<140)h=Math.round(w.bottom-q.top)+8}}catch(e){}
  if(h!==unten.h){unten.h=h;$('ui').style.setProperty('--zuu',h+'px');if(rI!=null)station(rI,true);else if(akt&&!akt.foto&&!akt.welt)einpassen()}}
[80,520,1520].forEach(t=>setTimeout(unten,t));
let rr=0;addEventListener('resize',()=>setTimeout(unten,180));addEventListener('resize',()=>{clearTimeout(rr);rr=setTimeout(()=>{if(rI!=null){halt();station(rI,true)}},260)});
new MutationObserver(()=>{if(rI!=null)setTimeout(()=>{if(rI!=null)malen(rI,false)},30)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---------- Anschluss an die Karte ---------- */
/* Beim Wechsel von Tag und Nacht nimmt Leaflet die krumme Zoomstufe (4,5) und fragt Kacheln ab, die es nicht gibt: Die Karte wurde leer, auch in der Foto-Übersicht.
   Neu zeichnen heißt darum hier: Kacheln weg und den Blick neu setzen, der rundet richtig. */
plan.redraw=function(){if(this._map){this._removeAllTiles();this._tileZoom=undefined;this._resetView()}return this};
const _karteMal=karteMal,_fotos=fotos,_zu=zu,_fotoOrt=fotoOrt;
karteMal=function(){if(rI!=null&&!drawing){karte();return}_karteMal();
  if(RS&&akt&&akt.welt&&!drawing){const k=$('pk').querySelector('.kn');if(k&&!k.querySelector('[data-r]'))k.insertAdjacentHTML('beforeend','<button data-r="auf">Reisen</button>')}};
fotos=function(an){ende();_fotos(an)};
zu=function(p,s){ende();_zu(p,s)};
fotoOrt=function(o){if(rI!=null)fotos(true);_fotoOrt(o)};
const st=document.createElement('style');st.textContent=`
.kn.rk [data-r=vor]{flex:0 0 46px;padding:0}.kn button:disabled{opacity:.35;cursor:default}
.fst.rf{margin-bottom:12px}
.zs.rz{gap:8px;overflow:hidden}.zs.rz section{min-width:0}.zs.rz i{min-width:5px}.zs.rz .rn{display:block;padding:2px 0 8px;white-space:nowrap;overflow:hidden}
/* große Schrift: Die Knopfreihe lässt sich schieben, statt „Eintragen“ abzuschneiden */
@media(max-width:760px){.chips{right:0;padding-right:12px;overflow-x:auto;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}.chips button{flex:none}
 .pk{bottom:max(24px,calc(env(safe-area-inset-bottom) + 8px),var(--zuu,0px))}}
/* Handy quer: Das Foto steht schon auf der Karte */
@media(max-width:1000px) and (max-height:520px){.fst.rf{display:none}}`;document.head.appendChild(st);
window.pofReise={setzen(d){RS=bauen(d);if(akt&&akt.welt)karteMal();return RS&&RS.length},station,stand:()=>({i:rI,laeuft,n:RS&&RS.length})};
(async()=>{try{const P=window.parent;if(!P||P===window||!P.claude)return;const db=await P.claude.use('db');db.doc('karte/reise').onSnapshot(d=>{if(rI==null)window.pofReise.setzen(d.exists?d.data():null)})}catch(e){}})();
})();
