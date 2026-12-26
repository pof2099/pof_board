// Modellbau: schwebende 3D-Vorschau des Umgebungsmodells (Daten aus Rhino), es liegt auf dem Pappformat (Größenvergleich),
// Ausschnitt-Linie, Rhino-Ansicht, Pappen-Galerie und Datei-Erkennung (STL, OBJ, 3DM, Bilder).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {mountDarstellung} from '../maker/kontext.js';
const $=i=>document.getElementById(i);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const box=$('v3');
let R;try{R=new THREE.WebGLRenderer({antialias:true,alpha:false})}catch(e){$('v3load').textContent='3D geht auf diesem Gerät nicht. Die Rhino-Ansicht und die Pappen funktionieren trotzdem.';}
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0e0e0e);
const cam=new THREE.PerspectiveCamera(35,1,1,20000);cam.up.set(0,0,1);
let ctl=null,AUF=true;
if(R){R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;
  box.appendChild(R.domElement);ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.autoRotate=true;ctl.autoRotateSpeed=.5;
  ctl.addEventListener('start',()=>{ctl.autoRotate=false;selbst=true});
  const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture}
scene.add(new THREE.HemisphereLight(0xffffff,0x3a3326,.6));
const sun=new THREE.DirectionalLight(0xfff3e0,1.6);sun.position.set(-500,-700,900);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-900,right:900,top:900,bottom:-900,near:10,far:4000});scene.add(sun);
// Tisch
const tisch=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:.9}));tisch.receiveShadow=true;tisch.position.z=-.5;scene.add(tisch);
const modell=new THREE.Group();scene.add(modell);
if(R)mountDarstellung(THREE,{scene,stage:box,bar:$('v3d'),key:'modellbau'});
const ART={grund:{n:'Grundplatte',c:0xd9c09a,r:.85},pappe:{n:'Gelände',c:0xc8a57a,r:.9},strasse:{n:'Straßen',c:0x2a2826,r:.8},haus:{n:'Häuser',c:0xf2f0ea,r:.6},baum:{n:'Bäume',c:0x5d8a4e,r:.9},eigen:{n:'Deine Datei',c:0xd2462f,r:.5}};
const LAY={};let MID=new THREE.Vector3(),SZ=new THREE.Vector3(456,466,30);
let sichtbar={};try{sichtbar=JSON.parse(localStorage.getItem('pofMbLay')||'{}')}catch(e){}
function chips(){const L=$('v3lay');L.innerHTML=Object.keys(LAY).map(k=>`<button data-k="${k}" class="${LAY[k].visible?'on':''}"><i style="background:#${ART[k].c.toString(16).padStart(6,'0')}"></i>${ART[k].n}</button>`).join('')}
$('v3lay').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const m=LAY[b.dataset.k];m.visible=!m.visible;sichtbar[b.dataset.k]=m.visible;try{localStorage.setItem('pofMbLay',JSON.stringify(sichtbar))}catch(x){}chips()};
// Pappformat (Blatt) als Vergleich unter dem Modell + Ausschnitt-Linie
const blatt=new THREE.Group();scene.add(blatt);
let aus=null;
function blattZeichnen(P){blatt.clear();const [bw,bh]=P.blatt_mm||[1000,700];
  const g=new THREE.EdgesGeometry(new THREE.PlaneGeometry(bw,bh));const l=new THREE.LineSegments(g,new THREE.LineDashedMaterial({color:0x8e8e89,dashSize:12,gapSize:8}));l.computeLineDistances();
  const f=new THREE.Mesh(new THREE.PlaneGeometry(bw,bh),new THREE.MeshBasicMaterial({color:0x2a241c,transparent:true,opacity:.55}));
  const s=modell.scale.x;l.position.z=.4;blatt.position.set(MID.x*s,MID.y*s,-.3);blatt.add(f,l)}
function ausschnitt(P){if(aus){scene.remove(aus);aus=null}const s=modell.scale.x,f=1000/P.massstab;
  const rx=SZ.x/2*s+P.ausschnitt_puffer_m*f,ry=SZ.y/2*s+P.ausschnitt_puffer_m*f;if(rx<10)return;
  const c=new THREE.EllipseCurve(MID.x*s,MID.y*s,rx,ry,0,2*Math.PI);const pts=c.getPoints(160).map(p=>new THREE.Vector3(p.x,p.y,SZ.z*s+2));
  aus=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:0xd2462f,dashSize:8,gapSize:6}));aus.computeLineDistances();aus.visible=P.ausschnitt_puffer_m<0;scene.add(aus)}
let P0=null;
function anwenden(P){if(!P)return;P0=P;const s=1000/P.massstab;modell.scale.setScalar(s);blattZeichnen(P);ausschnitt(P);fit()}
/* Modell und Blatt immer ganz im Bild, mittig, egal ob Handy hochkant oder Rechner. Der Radius zählt, damit beim Drehen nichts abgeschnitten wird */
let selbst=false;
function fit(){const s=modell.scale.x,[bw,bh]=P0&&P0.blatt_mm||[1000,700],r=.5*Math.max(Math.hypot(SZ.x,SZ.y)*s,Math.hypot(bw,bh)),v=cam.fov*Math.PI/180,h=2*Math.atan(Math.tan(v/2)*cam.aspect);
  const d=r/Math.sin(Math.min(v,h)/2)*(cam.aspect>1.3?.82:.98)/* breit: die Schräge spart Höhe */,ziel=new THREE.Vector3(MID.x*s,MID.y*s,SZ.z*s*.25);ctl&&ctl.target.copy(ziel);cam.position.copy(ziel).addScaledVector(new THREE.Vector3(-.34,-.86,.74).normalize(),d);cam.near=d/200;cam.far=d*20;cam.updateProjectionMatrix();selbst=false}
addEventListener('mbparams',e=>anwenden(e.detail));
// Gelände in Pappschichten zerlegen (je 0,5 mm), damit beim Kleben jede Schicht einzeln leuchten kann
const DICKE=0.5;let SCH=[];
function schichten(pos,idx,A){let zmin=1e9;for(let i=2;i<pos.length;i+=3)zmin=Math.min(zmin,pos[i]);const B={};
  for(let f=0;f<idx.length;f+=3){const a=idx[f],b=idx[f+1],c=idx[f+2];const zc=Math.max(pos[3*a+2],pos[3*b+2],pos[3*c+2]);const k=Math.max(0,Math.round((zc-zmin)/DICKE)-1);(B[k]||(B[k]=[])).push(a,b,c)}
  const grp=new THREE.Group();SCH=[];Object.keys(B).map(Number).sort((x,y)=>x-y).forEach((k,n)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(B[k]);g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:A.c,roughness:A.r,flatShading:true}));m.castShadow=m.receiveShadow=true;m.userData.n=n+1;grp.add(m);SCH.push(m)});return grp}
// Laden
async function laden(){try{const [h,b]=await Promise.all([fetch('daten/modell1000.json').then(r=>r.json()),fetch('daten/modell1000.bin').then(r=>r.arrayBuffer())]);
  const mn=h.min,mx=h.max;
  for(const t of h.teile){const q=new Uint16Array(b,t.o,t.nv*3);const pos=new Float32Array(t.nv*3);for(let i=0;i<t.nv;i++)for(let a=0;a<3;a++)pos[3*i+a]=mn[a]+q[3*i+a]/65535*(mx[a]-mn[a]);
    const idx=t.i32?new Uint32Array(b,t.oi,t.nf*3):new Uint16Array(b,t.oi,t.nf*3);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();
    const A=ART[t.k];let m;
    if(t.k==='pappe'){m=schichten(pos,idx,A);}else{m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:A.c,roughness:A.r,metalness:0}));m.castShadow=t.k!=='grund';m.receiveShadow=true}
    m.visible=sichtbar[t.k]!==false;LAY[t.k]=m;modell.add(m)}
  const bb=new THREE.Box3().setFromObject(modell);bb.getCenter(MID);bb.getSize(SZ);
  $('v3load').remove();chips();anwenden(window.MB_P||{massstab:1000,blatt_mm:[1000,700],ausschnitt_puffer_m:0})
 }catch(e){const l=$('v3load');if(l)l.textContent='Das Modell konnte nicht geladen werden.'}}
if(R)laden();
function resize(){if(!R)return;const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);const alt=cam.aspect;cam.aspect=w/h;cam.updateProjectionMatrix();if(!selbst&&P0&&Math.abs(alt-cam.aspect)>.02)fit()}
new ResizeObserver(resize).observe(box);resize();
let sichtbarIO=true;new IntersectionObserver(es=>{sichtbarIO=es[0].isIntersecting}).observe(box);
(function loop(){requestAnimationFrame(loop);if(!R||document.hidden||!sichtbarIO||!$('v3rh').hidden)return;ctl.update();R.render(scene,cam)})();
// 3D | Rhino-Ansicht
$('v3mode').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;[...$('v3mode').children].forEach(x=>x.classList.toggle('on',x===b));const rh=b.dataset.m==='rh';const img=$('v3rh');
  if(rh&&!img.src)img.src='daten/rhino_ansicht.jpg?'+Date.now();img.hidden=!rh;$('v3lay').style.visibility=rh?'hidden':''};
// Pappen-Galerie
let BL=[];const gal=$('gal');
async function galOpen(){if(!BL.length){try{BL=await fetch('daten/blaetter.json').then(r=>r.json())}catch(e){BL=[]}}
  /* Dieselbe Zählung wie im Laufzettel: Löcher in einem Teil sind keine eigenen Teile */
  const teile=(b,i)=>{const n=BOG[i]&&BOG[i].datei===b.datei?BOG[i].teile:b.teile;return n+' Teil'+(n===1?'':'e')},gleich=BL.every(b=>b.w===BL[0].w&&b.h===BL[0].h);
  $('galG').innerHTML=BL.length?BL.map((b,i)=>`<figure data-i="${i}"><img loading="lazy" src="daten/${esc(b.datei)}" alt="${esc(b.name)}"><figcaption>${esc(b.name)}<small>${gleich?'':b.w+' × '+b.h+' mm<br>'}${teile(b,i)}</small></figcaption></figure>`).join(''):'<p style="color:var(--mute)">Noch keine Pappen. Sie erscheinen, sobald Claude das Modell gebaut hat.</p>';
  $('galT').innerHTML='Pappen'+(BL.length?' <span class="rn">'+BL.length+' Bögen'+(gleich?' · '+BL[0].w+' × '+BL[0].h+' mm':'')+'</span>':'');gal.classList.add('on');history.pushState({gal:1},'')}
function galClose(){gal.classList.remove('on')}
$('galB').onclick=galOpen;$('galX').onclick=()=>{galClose();if(history.state&&history.state.gal)history.back()};
addEventListener('popstate',()=>{galClose();lzZu()});
$('galG').onclick=e=>{const f=e.target.closest('[data-i]');if(f&&window.POF_ZOOM)POF_ZOOM.open(f.querySelector('img').src,BL[+f.dataset.i].name,f.querySelector('img'))};
// Datei hinzufügen: erkennen, zeigen, an Claude geben
const info=$('upInfo');
function zeig(html){info.hidden=false;info.innerHTML='<span class="dot ok"></span><div style="flex:1">'+html+'</div>'}
function eigenZeigen(obj,name){if(LAY.eigen){modell.remove(LAY.eigen)}obj.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshStandardMaterial({color:ART.eigen.c,roughness:.5});o.castShadow=true}});
  const bb=new THREE.Box3().setFromObject(obj),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());
  obj.position.set(MID.x-c.x,MID.y-c.y,SZ.z-bb.min.z+2);obj.visible=true;LAY.eigen=obj;modell.add(obj);chips();return sz}
function art(sz,tri){const fl=sz.z<Math.min(sz.x,sz.y)*.12;return fl?'flach und breit – sieht aus wie ein Gelände- oder Grundplattenteil':(sz.z>Math.max(sz.x,sz.y)?'hoch und schlank – eher ein Gebäude oder Turm':'kompakter Körper – eher ein Gebäude oder Objekt')}
async function anClaude(text,extra){const db=window.MB_DB;if(!db){zeig(esc(text)+'<br><small>Zum Senden an Claude bitte über die pof-App öffnen.</small>');return false}
  try{if(extra)await db.doc('modell/eingang').set(Object.assign({ts:Date.now(),text:text},extra));
    const d=await db.doc('tasks/allgemein').get();if(d.exists){const nd=d.data(),items=(nd.items||[]).slice();
      items.push({id:'mbu'+Date.now().toString(36),type:'note',text:text,x:2400,y:600+Math.round(Math.random()*200),w:300,h:170,author:'pof',via:'modellbau',ts:Date.now()});
      await db.doc('tasks/allgemein').set(Object.assign({},nd,{items:items}))}return true}catch(e){return false}}
$('upF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const ext=(f.name.split('.').pop()||'').toLowerCase();const mb=(f.size/1048576).toFixed(1);
  zeig('Lese <b>'+esc(f.name)+'</b> …');
  try{let text='',extra=null;
    if(ext==='stl'||ext==='obj'){const buf=ext==='stl'?await f.arrayBuffer():await f.text();let obj,tri=0;
      if(ext==='stl'){const g=new STLLoader().parse(buf);tri=g.attributes.position.count/3;obj=new THREE.Mesh(g)}else{obj=new OBJLoader().parse(buf);obj.traverse(o=>{if(o.isMesh)tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3})}
      const sz=eigenZeigen(obj,f.name);text=`Datei für Modellbau: ${f.name} (${ext.toUpperCase()}, ${mb} MB) · ${Math.round(tri).toLocaleString('de-DE')} Dreiecke · ${sz.x.toFixed(0)} × ${sz.y.toFixed(0)} × ${sz.z.toFixed(0)} (Datei-Einheiten) · ${art(sz,tri)}`;
      zeig('<b>Erkannt:</b> '+esc(text.replace(/^Datei für Modellbau: /,''))+'<br><small>Rot in der 3D-Vorschau, auf das Modell gestellt.</small>')}
    else if(ext==='3dm'){zeig('Lade den Rhino-Leser (einmalig, etwas größer) …');
      if(!window.rhino3dm)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/rhino3dm@8.4.0/rhino3dm.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      const rh=await window.rhino3dm();const doc=rh.File3dm.fromByteArray(new Uint8Array(await f.arrayBuffer()));if(!doc)throw new Error('3dm');
      const lay=doc.layers(),n=lay.count,names=[];for(let i=0;i<Math.min(n,400);i++)names.push(lay.get(i).fullPath||lay.get(i).name);
      const objs=doc.objects(),cnt={};const grp=new THREE.Group();let meshes=0;
      for(let i=0;i<objs.count;i++){const o=objs.get(i),g=o.geometry(),t=g.constructor.name;cnt[t]=(cnt[t]||0)+1;
        if(t==='Mesh'&&meshes<400){try{const j=g.toThreejsJSON();const bg=new THREE.BufferGeometryLoader().parse(j);grp.add(new THREE.Mesh(bg));meshes++}catch(x){}}}
      const units=['','Mikrometer','Millimeter','Zentimeter','Meter','Kilometer'][doc.settings().modelUnitSystem?.value]||'';
      if(meshes)eigenZeigen(grp,f.name);
      text=`Datei für Modellbau: ${f.name} (Rhino, ${mb} MB${units?', '+units:''}) · ${objs.count} Objekte (${Object.entries(cnt).map(([k,v])=>v+' '+k).join(', ')}) · ${n} Ebenen: ${names.slice(0,12).join(', ')}${n>12?' …':''}`;
      zeig('<b>Erkannt:</b> '+esc(text.replace(/^Datei für Modellbau: /,''))+(meshes?'<br><small>Netze sind rot in der 3D-Vorschau.</small>':'<br><small>Nur Flächen und Kurven, die zeige ich hier nicht – Claude öffnet sie in Rhino.</small>'))}
    else if(/png|jpe?g|webp/.test(ext)){const a=window.MB_ASSETS;let id=null;if(a){const r=await a.upload(f);id=r&&r.id}
      text=`Bild für Modellbau: ${f.name}${id?' (liegt auf dem Board)':''} – bitte ansehen und ins Modell übernehmen.`;extra=id?{bild:id,name:f.name}:null;
      zeig('<b>Bild</b> '+esc(f.name)+(id?' ist hochgeladen.':' – zum Hochladen über die pof-App öffnen.'))}
    else{text=`Datei für Modellbau: ${f.name} (${ext.toUpperCase()}, ${mb} MB)`;zeig('<b>'+esc(f.name)+'</b> – diese Art zeige ich nicht an, Claude bekommt sie trotzdem.')}
    if(!extra&&f.size<=2*1048576&&!/png|jpe?g|webp/.test(ext)){const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(',')[1]);fr.readAsDataURL(f)});extra={name:f.name,typ:ext,b64:b64}}
    else if(!extra)text+=' · zu groß zum Mitschicken (über 2 MB): bitte am Mac in den Ordner Rhino_OHLF/eingang legen.';
    const btn=document.createElement('button');btn.className='btn';btn.style.cssText='margin-top:10px;padding:9px 16px;font-size:14px';btn.textContent='An Claude geben';
    btn.onclick=async()=>{btn.disabled=true;btn.textContent='Sende …';const ok=await anClaude(text,extra);btn.textContent=ok?'Claude hat es':'Ging nicht – nochmal';btn.disabled=ok};
    info.querySelector('div').appendChild(btn)
  }catch(err){zeig('Die Datei <b>'+esc(f.name)+'</b> konnte ich nicht lesen. Ist sie beschädigt oder sehr neu (Rhino 9)? Du kannst sie trotzdem an Claude geben.')}};

// Kleben Schritt für Schritt: Schicht n leuchtet, darüber ausgeblendet, Häkchen bleibt gespeichert
const KB=$('kleben');let kN=1,kOn=false,GE={};try{GE=JSON.parse(localStorage.getItem('pofMbGeklebt')||'{}')}catch(e){}
function kZeig(){if(!SCH.length)return;kN=Math.max(1,Math.min(SCH.length,kN));SCH.forEach(m=>{const n=m.userData.n;m.visible=!kOn||n<=kN;m.material.emissive=new THREE.Color(kOn&&n===kN?0xd2462f:0x000000);m.material.emissiveIntensity=kOn&&n===kN?.55:0;m.material.opacity=kOn&&n<kN?.92:1});
  ['strasse','haus','baum'].forEach(k=>{if(LAY[k])LAY[k].visible=!kOn&&sichtbar[k]!==false});
  const fertig=Object.keys(GE).filter(k=>GE[k]).length;$('kT').innerHTML=`Schicht <b>${kN}</b> von ${SCH.length}<small>${fertig} geklebt</small>`;$('kOk').textContent=GE[kN]?'✓ Geklebt':'Geklebt';$('kOk').classList.toggle('on',!!GE[kN])}
$('klebenB').onclick=()=>{kOn=!kOn;KB.hidden=!kOn;$('klebenB').classList.toggle('on',kOn);if(kOn){const offen=SCH.findIndex(m=>!GE[m.userData.n]);kN=offen<0?SCH.length:offen+1;if(ctl)ctl.autoRotate=false}kZeig()};
$('kP').onclick=()=>{kN--;kZeig()};$('kN').onclick=()=>{kN++;kZeig()};
$('kOk').onclick=()=>{GE[kN]=!GE[kN];try{localStorage.setItem('pofMbGeklebt',JSON.stringify(GE))}catch(e){}if(GE[kN]&&kN<SCH.length)kN++;kZeig();
  try{window.MB_DB&&window.MB_DB.doc('modell/kleben').set({ts:Date.now(),geklebt:GE,gesamt:SCH.length})}catch(e){}};

// Laufzettel (v137): am Laser ohne Laptop. Je Bogen Bild, Reihenfolge, Zeit und ein großes Häkchen, dazu dasselbe als PDF
let BOG=[],LZ={};const lz=$('lz');try{LZ=JSON.parse(localStorage.getItem('pofMbLauf')||'{}')}catch(e){}
const zahl=x=>Math.max(1,Math.round(x));
const lzOrt=()=>{const P=window.MB_P||{};return [window.MB_ORT||'OHLF Wolfsburg','1 : '+(P.massstab||1000),'Pappe '+String(P.pappe_mm||.5).replace('.',',')+' mm'].join(' · ')};
function lzMal(){const n=BOG.filter(b=>LZ[b.datei]).length,rest=BOG.filter(b=>!LZ[b.datei]).reduce((s,b)=>s+b.min,0);
  $('lzI').innerHTML=`<div class="film-fr" aria-hidden="true">${BOG.map(b=>`<i class="${LZ[b.datei]?'x':''}"></i>`).join('')}</div><div class="cap"><span class="rn">${n} von ${BOG.length} geschnitten</span><span class="rn">${n===BOG.length?'fertig':'noch ca. '+zahl(rest)+' min'}</span></div>`+
    BOG.map((b,i)=>`<div class="lzr${LZ[b.datei]?' ok':''}"><img src="daten/${esc(b.datei)}" alt="${esc(b.name)}"><div><b>${esc(b.name)}</b><span class="rn">${b.teile} Teil${b.teile===1?'':'e'} · ${zahl(b.min)} min</span><small>${b.folge.map((f,k)=>(k+1)+' '+f).join('<br>')}</small></div><button type="button" data-ok="${i}" aria-pressed="${!!LZ[b.datei]}" aria-label="${esc(b.name)} geschnitten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`).join('')+
    '<p class="lzt">Reihenfolge je Bogen: erst gravieren, dann innen, die Außenkanten zuletzt. Sonst verrutschen die Teile.</p>'}
function lzZu(){lz.hidden=true;document.body.style.overflow=''}
$('lzB').onclick=()=>{lzMal();lz.hidden=false;document.body.style.overflow='hidden';history.pushState({lz:1},'')};
$('lzX').onclick=()=>{lzZu();if(history.state&&history.state.lz)history.back()};
$('lzI').onclick=e=>{const b=e.target.closest('[data-ok]');if(!b)return;const d=BOG[+b.dataset.ok].datei;LZ[d]?delete LZ[d]:LZ[d]=Date.now();try{localStorage.setItem('pofMbLauf',JSON.stringify(LZ))}catch(x){}
  try{window.parent.pofNative&&window.parent.pofNative.haptic('light')}catch(x){}lzMal();try{window.MB_DB&&window.MB_DB.doc('modell/laufzettel').set({ts:Date.now(),ok:LZ})}catch(x){}};
/* Häkchen vom anderen Gerät übernehmen (Mac ↔ Handy) */
(function warte(n){const db=window.MB_DB;if(!db){if(n<20)setTimeout(()=>warte(n+1),500);return}db.doc('modell/laufzettel').onSnapshot(d=>{if(!d.exists||!d.data().ok)return;LZ=d.data().ok;try{localStorage.setItem('pofMbLauf',JSON.stringify(LZ))}catch(e){}if(!lz.hidden)lzMal()})})(0);
$('lzP').onclick=async()=>{const b=$('lzP');b.disabled=true;b.textContent='Baue …';try{
  if(!window.jspdf)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),M=16,Z=28,B=8,txt=s=>String(s).replace(/[–—]/g,'-');const kopf=()=>{pdf.setTextColor(18);pdf.setFont('helvetica','bold');pdf.setFontSize(24);pdf.text('laufzettel',M,M+7);pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(108);pdf.text(txt(lzOrt()+' · '+BOG.length+' Bögen · ca. '+zahl(BOG.reduce((s,b)=>s+b.min,0))+' min'),M,M+14);pdf.text(new Date().toLocaleDateString('de-DE'),210-M,M+14,{align:'right'})};
  for(let i=0;i<BOG.length;i++){const q=BOG[i],y=M+22+(i%B)*Z;if(i%B===0){if(i)pdf.addPage();kopf()}
    pdf.setDrawColor(222,220,214);pdf.setLineWidth(.2);pdf.line(M,y,210-M,y);
    const im=await new Promise(ok=>{const x=new Image();x.onload=()=>ok(x);x.onerror=()=>ok(null);x.src='daten/'+q.datei});if(im){const c=document.createElement('canvas');c.width=840;c.height=Math.round(840*(q.h||700)/(q.w||1000));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const w=31,h=w*c.height/c.width;pdf.addImage(c.toDataURL('image/jpeg',.86),'JPEG',M,y+(Z-h)/2,w,h);pdf.rect(M,y+(Z-h)/2,w,h)}
    pdf.setTextColor(18);pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.text(txt(q.name),M+37,y+9);pdf.setFont('helvetica','normal');pdf.setFontSize(9.5);pdf.setTextColor(58);pdf.text(q.folge.map((f,k)=>(k+1)+' '+f).join('   '),M+37,y+15.5);pdf.setTextColor(108);pdf.text(q.teile+(q.teile===1?' Teil':' Teile')+(q.innen?', '+q.innen+' innen':'')+' · '+zahl(q.min)+' min · '+q.w+' × '+q.h+' mm',M+37,y+21.5);
    pdf.setDrawColor(18);pdf.setLineWidth(.4);pdf.rect(210-M-9,y+(Z-9)/2,9,9);if(LZ[q.datei]){pdf.setLineWidth(.9);pdf.line(210-M-7.2,y+Z/2,210-M-5,y+Z/2+2.4);pdf.line(210-M-5,y+Z/2+2.4,210-M-1.6,y+Z/2-2.6)}}
  const blob=pdf.output('blob'),name='Laufzettel_'+new Date().toISOString().slice(0,10)+'.pdf',file=new File([blob],name,{type:'application/pdf'});window.__lzPdf=blob.size;
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Laufzettel'})}catch(e){}}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}b.textContent='Als PDF'}catch(e){b.textContent='Ging nicht, nochmal'}b.disabled=false};

// Laserzeit und Pappkosten aus den echten Schnittlinien der Pappen (rot = schneiden, sonst gravieren)
(async function(){let BL=[];try{BL=await fetch('daten/blaetter.json').then(r=>r.json())}catch(e){return}
  let schnitt=0,grav=0;const JE=[];const TX=await Promise.all(BL.map(b=>fetch('daten/'+b.datei).then(r=>r.text()).catch(()=>'')));for(const t of TX){const J={s:0,g:0,teile:0,innen:0};JE.push(J);try{const d=new DOMParser().parseFromString(t,'image/svg+xml');
    const rote=[];d.querySelectorAll('path').forEach(p=>{const pts=(p.getAttribute('d')||'').match(/-?\d+(\.\d+)?/g)||[];let L=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<pts.length;i+=2){const x=+pts[i],y=+pts[i+1];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);if(i>=2)L+=Math.hypot(pts[i]-pts[i-2],pts[i+1]-pts[i-1])}const c=p.getAttribute('stroke');if(c==='#d2462f'){schnitt+=L;J.s+=L;rote.push([x0,y0,x1,y1])}else if(c!=='#999'){grav+=L;J.g+=L}});
    // Teile = rote Umrisse, die in keinem anderen liegen; der Rest sind Innenschnitte (Löcher, Fenster)
    rote.forEach((a,i)=>{const drin=rote.some((b,j)=>j!==i&&b[0]<=a[0]&&b[1]<=a[1]&&b[2]>=a[2]&&b[3]>=a[3]&&(b[2]-b[0])*(b[3]-b[1])>(a[2]-a[0])*(a[3]-a[1]));drin?J.innen++:J.teile++})}catch(e){}}
  let preis=3.5,vs=20,vg=120;try{preis=+(localStorage.getItem('pofPappPreis')||3.5)}catch(e){}
  BOG=BL.map((b,i)=>({datei:b.datei,name:String(b.name||'Bogen '+(i+1)),w:b.w,h:b.h,teile:JE[i].teile,innen:JE[i].innen,min:(JE[i].s/vs+JE[i].g/vg)/60*1.25+2,folge:[JE[i].g>0?'gravieren':'',JE[i].innen?'innen schneiden':'','außen schneiden'].filter(Boolean)}));$('lzB').hidden=!BOG.length;
  function zeig(){const min=(schnitt/vs+grav/vg)/60*1.25+BL.length*2;   // + 25 % Fahrwege, + 2 min je Blatt einlegen
    $('laser').innerHTML=`<b>Laser ca. ${Math.round(min)} min</b> · ${BL.length} Bögen · ${(schnitt/1000).toFixed(1).replace('.',',')} m schneiden, ${(grav/1000).toFixed(1).replace('.',',')} m gravieren<small>Pappe: ${BL.length} × <input id="lPr" type="number" step="0.5" value="${preis}"> € = <b>${(BL.length*preis).toFixed(2).replace('.',',')} €</b> · Laser-Tempo grob für 0,5-mm-Graupappe, an der Uni-Maschine kann es abweichen.</small>`;
    $('lPr').onchange=e=>{preis=+e.target.value||0;try{localStorage.setItem('pofPappPreis',preis)}catch(x){}zeig()}}
  zeig()})();
// Foto je Schicht beim Kleben (für Fortschritt, Portfolio und Website)
let FOT={};try{FOT=JSON.parse(localStorage.getItem('pofKlebeFotos')||'{}')}catch(e){}
function fotosZeig(){const k=Object.keys(FOT).map(Number).sort((a,b)=>a-b);$('kBilder').innerHTML=k.map(n=>`<figure><img src="${FOT[n].u}" alt="Schicht ${n}"><figcaption>Schicht ${n}</figcaption></figure>`).join('');$('kBilder').hidden=!k.length}
$('kFoto').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const bm=await createImageBitmap(f),c=document.createElement('canvas'),sc=Math.min(1,480/Math.max(bm.width,bm.height));c.width=bm.width*sc;c.height=bm.height*sc;c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
  FOT[kN]={u:c.toDataURL('image/jpeg',.75),ts:Date.now()};try{localStorage.setItem('pofKlebeFotos',JSON.stringify(FOT))}catch(x){}fotosZeig();
  try{if(window.MB_ASSETS){const r=await window.MB_ASSETS.upload(f);if(r&&r.id&&window.MB_DB){const d=await window.MB_DB.doc('modell/fotos').get(),D=d.exists?d.data():{list:[]};D.list.push({schicht:kN,bild:r.id,ts:Date.now()});await window.MB_DB.doc('modell/fotos').set(D)}}}catch(x){}};
fotosZeig();
