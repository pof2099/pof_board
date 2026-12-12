// pof Roboter: STL-Slicer + 3D-Ansicht (Simulation und Live-Position vom Roboter über die Bridge)
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
const $=i=>document.getElementById(i);
const S=()=>{try{return Object.assign({lh:5,sp:40,sys:'ITE-UR10',rot:0},JSON.parse(localStorage.getItem('pofRobot')||'{}'))}catch(e){return {lh:5,sp:40,sys:'ITE-UR10',rot:0}}};
const REACH={'ITE-UR10':1300,'ITE-UR5':850,'ITE-UR16e':900,'ITE-Staubli':1000,'ITE-Mill':1000,'Fraese':1000};
// --- Szene
const box=$('view');const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));box.appendChild(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0b0b);
const cam=new THREE.PerspectiveCamera(40,1,1,10000);cam.up.set(0,0,1);cam.position.set(700,-900,700);
const ctl=new OrbitControls(cam,R.domElement);ctl.target.set(0,0,100);
scene.add(new THREE.HemisphereLight(0xffffff,0x222222,1.1));const dl=new THREE.DirectionalLight(0xffffff,1.2);dl.position.set(300,-400,800);scene.add(dl);
const grid=new THREE.GridHelper(1000,20,0x333333,0x1c1c1c);grid.rotation.x=Math.PI/2;scene.add(grid);
let reach=null;function drawReach(){if(reach)scene.remove(reach);const r=REACH[S().sys]||1000;const g=new THREE.RingGeometry(r-2,r,128);reach=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x3f2a1a,side:2}));scene.add(reach)}
drawReach();
// Roboter schematisch: Sockel + Arm zur Düse
const base=new THREE.Mesh(new THREE.CylinderGeometry(60,70,80,32),new THREE.MeshStandardMaterial({color:0x666666}));base.rotation.x=Math.PI/2;base.position.set(0,-450,40);scene.add(base);
const armM=new THREE.LineBasicMaterial({color:0xaaaaaa});const arm=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-450,80),new THREE.Vector3(0,-200,400),new THREE.Vector3(0,0,200)]),armM);scene.add(arm);
const nozzle=new THREE.Mesh(new THREE.ConeGeometry(12,40,16),new THREE.MeshStandardMaterial({color:0xd2462f}));nozzle.rotation.x=-Math.PI/2;scene.add(nozzle);
let model=null,pathLine=null,donePath=null,PTS=[],play=false,idx=0,live=false,trail=[];
function resize(){const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(box);resize();
function setNozzle(p){nozzle.position.set(p.x,p.y,p.z+20);const a=arm.geometry.attributes.position;a.setXYZ(2,p.x,p.y,p.z+40);const mx=(p.x)/2,my=(-450+p.y)/2;a.setXYZ(1,mx,my,Math.max(350,p.z+250));a.needsUpdate=true}
setNozzle({x:0,y:0,z:200});
// --- STL laden
const loader=new STLLoader();let GEO=null;
$('stl').onchange=e=>{const f=e.target.files[0];if(!f)return;$('slInfo').textContent='Lade '+f.name+' …';const rd=new FileReader();rd.onload=()=>{try{GEO=loader.parse(rd.result);GEO.computeBoundingBox();const b=GEO.boundingBox;GEO.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,-b.min.z);GEO.computeBoundingBox();showModel();slice()}catch(err){$('slInfo').textContent='Die Datei konnte nicht gelesen werden: '+err.message}};rd.readAsArrayBuffer(f)};
function showModel(){if(model)scene.remove(model);model=new THREE.Mesh(GEO,new THREE.MeshStandardMaterial({color:0x8a6a4a,transparent:true,opacity:.25}));scene.add(model);const s=GEO.boundingBox.getSize(new THREE.Vector3());ctl.target.set(0,0,s.z/2);$('dim').textContent=`${s.x.toFixed(0)} × ${s.y.toFixed(0)} × ${s.z.toFixed(0)} mm`}
// --- Schneiden: Schnitt je Schicht, längste Kontur = Außenwand (Tondruck druckt eine Wand)
function sliceAt(pos,z){const segs=[];const n=pos.count/3;for(let t=0;t<n;t++){const P=[0,1,2].map(k=>[pos.getX(3*t+k),pos.getY(3*t+k),pos.getZ(3*t+k)]);const pts=[];for(let k=0;k<3;k++){const a=P[k],b=P[(k+1)%3];if((a[2]-z)*(b[2]-z)<0){const u=(z-a[2])/(b[2]-a[2]);pts.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])])}}if(pts.length===2)segs.push(pts)}
 const key=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100);const adj=new Map();segs.forEach((s,i)=>{for(const p of s){const k=key(p);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(i)}});
 const used=new Uint8Array(segs.length);const loops=[];
 for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const loop=[segs[i][0],segs[i][1]];let cur=segs[i][1];for(let g=0;g<segs.length;g++){const c=(adj.get(key(cur))||[]).find(j=>!used[j]);if(c===undefined)break;used[c]=1;const s=segs[c];const nx=key(s[0])===key(cur)?s[1]:s[0];loop.push(nx);cur=nx}loops.push(loop)}
 const len=l=>l.reduce((a,p,i)=>i?a+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0);return loops.sort((a,b)=>len(b)-len(a))}
function resample(l,step){const out=[l[0]];let acc=0;for(let i=1;i<l.length;i++){const d=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);acc+=d;if(acc>=step){out.push(l[i]);acc=0}}return out}
function slice(){if(!GEO)return;const st=S();const lh=Number($('lhS').value)||st.lh;const all=$('alle').checked,spiral=$('spir').checked,rot=(st.rot||0)*Math.PI/180;
 const pos=GEO.attributes.position;const H=GEO.boundingBox.max.z;PTS=[];let layers=0,len=0;const t0=performance.now();
 for(let z=lh/2;z<H;z+=lh){let loops=sliceAt(pos,z).filter(l=>l.length>3);if(!loops.length)continue;if(!all)loops=[loops[0]];layers++;
  for(const l0 of loops){let l=resample(l0,2);
   // Start nahe am letzten Punkt
   if(PTS.length){const q=PTS[PTS.length-1];let bi=0,bd=1e18;l.forEach((p,i)=>{const d=(p[0]-q.x)**2+(p[1]-q.y)**2;if(d<bd){bd=d;bi=i}});l=l.slice(bi).concat(l.slice(0,bi))}
   l.push(l[0]);
   l.forEach((p,i)=>{const x=p[0]*Math.cos(rot)-p[1]*Math.sin(rot),y=p[0]*Math.sin(rot)+p[1]*Math.cos(rot);const zz=spiral&&!all?z-lh/2+lh*i/(l.length-1):z;const P={x,y,z:zz};if(PTS.length){const q=PTS[PTS.length-1];len+=Math.hypot(P.x-q.x,P.y-q.y,P.z-q.z)}PTS.push(P)})}}
 drawPath();const sp=Number(st.sp)||40;const min=len/sp/60;const vol=len*lh*Number(($('bw').value)||8)/1000;
 $('slInfo').innerHTML=`${layers} Schichten · ${PTS.length.toLocaleString('de-DE')} Punkte · Weg ${(len/1000).toFixed(1)} m · Druckzeit ca. ${Math.floor(min/60)} h ${Math.round(min%60)} min bei ${sp} mm/s · Ton ca. ${(vol/1000).toFixed(2)} l${PTS.length>1800?' · <b style="color:#f3b544">über 1800 Punkte: in Teilen senden (Teil Nr.)</b>':''} <small style="color:#666">(${Math.round(performance.now()-t0)} ms)</small>`;
 const r=REACH[st.sys]||1000;const far=Math.max(...PTS.map(p=>Math.hypot(p.x,p.y+450)));$('reachW').hidden=!(far>r);$('reachW').textContent=`Achtung: Teile des Drucks liegen ${Math.round(far)} mm vom Roboter-Sockel entfernt, Reichweite ${st.sys} ca. ${r} mm.`;
 idx=0;$('exp').disabled=!PTS.length;$('playB').disabled=!PTS.length}
function drawPath(){if(pathLine)scene.remove(pathLine);if(donePath)scene.remove(donePath);const g=new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z)));const c=new Float32Array(PTS.length*3);const H=Math.max(1,...PTS.map(p=>p.z));PTS.forEach((p,i)=>{const t=p.z/H;c[3*i]=.35+.5*t;c[3*i+1]=.3+.25*t;c[3*i+2]=.25});g.setAttribute('color',new THREE.BufferAttribute(c,3));pathLine=new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.35}));scene.add(pathLine);
 donePath=new THREE.Line(new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z))),new THREE.LineBasicMaterial({color:0xffb27a}));donePath.geometry.setDrawRange(0,0);scene.add(donePath)}
['lhS','alle','spir','bw'].forEach(id=>$(id).addEventListener('change',slice));
$('lhS').value=S().lh;
// --- Simulation abspielen
$('playB').onclick=()=>{play=!play;live=false;$('playB').textContent=play?'Pause':'Abspielen';$('mode').textContent=play?'Simulation':'Bereit'};
$('speed').oninput=()=>{$('vSpeed').textContent=$('speed').value+'×'};
$('exp').onclick=()=>{const st=S();const lines=['x;y;z  (mm, Druckmitte = 0;0, Schichthöhe '+($('lhS').value)+' mm, Drehung '+(st.rot||0)+'°)'].concat(PTS.map(p=>p.x.toFixed(2)+';'+p.y.toFixed(2)+';'+p.z.toFixed(2)));const b=new Blob([lines.join('\n')],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(($('stl').files[0]||{}).name||'druck').replace(/\.stl$/i,'')+'_pfad.csv';a.click()};
// --- Live: Position vom Roboter (Bridge liest nur)
let lastLive=0;async function poll(){if(document.hidden)return;try{const ip=S().ip||'192.168.1.201';const c=new AbortController();setTimeout(()=>c.abort(),2500);const r=await fetch('http://127.0.0.1:8787/pose?ip='+encodeURIComponent(ip),{signal:c.signal});const j=await r.json();if(j.ok){live=true;play=false;$('playB').textContent='Abspielen';const p={x:j.x,y:j.y-450,z:j.z};setNozzle(p);trail.push(new THREE.Vector3(p.x,p.y,p.z));if(trail.length>4000)trail.shift();drawTrail();$('mode').textContent='Live vom Roboter';$('liveI').textContent=`Düse x ${p.x.toFixed(0)} · y ${p.y.toFixed(0)} · z ${p.z.toFixed(0)} mm · ${j.state||''}`;lastLive=Date.now()}else throw 0}catch(e){if(live&&Date.now()-lastLive>5000){live=false;$('mode').textContent='Bereit';$('liveI').textContent='Kein Live-Signal: Bridge aus oder Roboter nicht verbunden.'}}}
let trailL=null;function drawTrail(){if(trailL)scene.remove(trailL);trailL=new THREE.Line(new THREE.BufferGeometry().setFromPoints(trail),new THREE.LineBasicMaterial({color:0x3fd68a}));scene.add(trailL)}
setInterval(poll,500);
function loop(){requestAnimationFrame(loop);if(play&&PTS.length){idx=Math.min(PTS.length-1,idx+Number($('speed').value));setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1);$('prog').value=idx/(PTS.length-1)*100;$('liveI').textContent=`Punkt ${idx+1} von ${PTS.length} · Höhe ${PTS[idx].z.toFixed(1)} mm`;if(idx>=PTS.length-1){play=false;$('playB').textContent='Nochmal';idx=0}}ctl.update();R.render(scene,cam)}
$('prog').oninput=()=>{if(!PTS.length)return;idx=Math.round($('prog').value/100*(PTS.length-1));setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1)};
loop();window.addEventListener('storage',()=>{drawReach()});
