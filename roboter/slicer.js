// pof Roboter: STL-Slicer + 3D-Ansicht (Simulation und Live-Position vom Roboter über die Bridge)
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
const $=i=>document.getElementById(i);
const S=()=>{try{return Object.assign({lh:5,sp:40,sys:'ITE-UR5',rot:0},JSON.parse(localStorage.getItem('pofRobot')||'{}'))}catch(e){return {lh:5,sp:40,sys:'ITE-UR5',rot:0}}};
const REACH={'ITE-UR10':1300,'ITE-UR5':850,'ITE-UR16e':900,'ITE-Staubli':1000,'ITE-Mill':1000,'Fraese':1000};
// --- Szene
const box=$('view');const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));box.appendChild(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0b0b);
const cam=new THREE.PerspectiveCamera(40,1,1,10000);cam.up.set(0,0,1);cam.position.set(700,-900,700);
const ctl=new OrbitControls(cam,R.domElement);ctl.target.set(0,0,100);
scene.add(new THREE.HemisphereLight(0xffffff,0x222222,1.4));const dl=new THREE.DirectionalLight(0xffffff,1.2);dl.position.set(300,-400,800);scene.add(dl);
const grid=new THREE.GridHelper(1000,20,0x333333,0x1c1c1c);grid.rotation.x=Math.PI/2;scene.add(grid);
let reach=null;function drawReach(){if(reach)scene.remove(reach);const r=REACH[S().sys]||1000;const g=new THREE.RingGeometry(r-2,r,128);reach=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x3f2a1a,side:2}));scene.add(reach)}
drawReach();
// Roboter: UR-Arm (Maße nach Universal Robots), Gelenke folgen der Düse (einfache Rückrechnung)
const DIMS={'ITE-UR5':{d1:89.2,a2:425,a3:392,r:42},'ITE-UR10':{d1:127.3,a2:612,a3:572,r:55},'ITE-UR16e':{d1:181,a2:478,a3:360,r:58}};
const BASE=new THREE.Vector3(0,-450,0),TOOL=170; // Düse → Flansch (Ton-Extruder)
const mG=new THREE.MeshStandardMaterial({color:0xd9dcde,roughness:.45,metalness:.15}),mB=new THREE.MeshStandardMaterial({color:0x2f5d8a,roughness:.5}),mD=new THREE.MeshStandardMaterial({color:0x3a3a3c,roughness:.6});
const rob=new THREE.Group();scene.add(rob);
const cyl=(r,l,m)=>{const g=new THREE.CylinderGeometry(r,r,l,40);return new THREE.Mesh(g,m)};
const P_base=new THREE.Group(),P_sh=new THREE.Group(),P_up=new THREE.Group(),P_el=new THREE.Group(),P_fo=new THREE.Group(),P_wr=new THREE.Group();
rob.add(P_base);rob.position.copy(BASE);
let parts=[];function buildRobot(){parts.forEach(o=>o.parent&&o.parent.remove(o));parts=[];const D=DIMS[S().sys]||DIMS['ITE-UR5'],r=D.r;
  const add=(par,o)=>{par.add(o);parts.push(o);return o};
  const ped=add(P_base,cyl(r*1.25,D.d1,mD));ped.rotation.x=Math.PI/2;ped.position.z=D.d1/2;
  const ring=add(P_base,cyl(r*1.3,10,mB));ring.rotation.x=Math.PI/2;ring.position.z=D.d1-5;
  P_base.add(P_sh);P_sh.position.z=D.d1;
  const j1=add(P_sh,cyl(r,r*2.6,mG));j1.position.z=r*0.6; // Schultergelenk (quer)
  const cap1=add(P_sh,cyl(r*1.02,12,mB));cap1.position.set(0,r*1.3,r*0.6);
  P_sh.add(P_up);P_up.position.z=r*0.6;
  const up=add(P_up,cyl(r*0.78,D.a2,mG));up.rotation.z=Math.PI/2;up.position.x=D.a2/2;up.rotation.set(0,0,Math.PI/2);
  P_up.add(P_el);P_el.position.x=D.a2;
  const j3=add(P_el,cyl(r*0.85,r*2.2,mG));const cap3=add(P_el,cyl(r*0.87,10,mB));cap3.position.y=r*1.1;
  P_el.add(P_fo);
  const fo=add(P_fo,cyl(r*0.62,D.a3,mG));fo.rotation.set(0,0,Math.PI/2);fo.position.x=D.a3/2;
  P_fo.add(P_wr);P_wr.position.x=D.a3;
  const w1=add(P_wr,cyl(r*0.62,r*1.8,mG));const cw=add(P_wr,cyl(r*0.64,8,mB));cw.position.y=r*0.9;
  /* Werkzeug: senkrecht nach unten (Welt), wird in update() ausgerichtet */
  rob.userData.D=D}
const toolG=new THREE.Group();scene.add(toolG);
{const ext=cyl(38,120,new THREE.MeshStandardMaterial({color:0xb8bcc0,metalness:.4,roughness:.35}));ext.rotation.x=Math.PI/2;ext.position.z=95;toolG.add(ext);
 const tank=cyl(30,60,new THREE.MeshStandardMaterial({color:0x8a6a4a,roughness:.8}));tank.rotation.x=Math.PI/2;tank.position.z=150;toolG.add(tank);
 const noz=new THREE.Mesh(new THREE.ConeGeometry(14,36,24),new THREE.MeshStandardMaterial({color:0xd2462f}));noz.rotation.x=-Math.PI/2;noz.position.z=18;toolG.add(noz)}
const nozzle=toolG; // Kompatibilität
function setNozzle(p){toolG.position.set(p.x,p.y,p.z);const D=rob.userData.D;if(!D)return;
  const W=new THREE.Vector3(p.x,p.y,p.z+TOOL).sub(BASE); // Handgelenk über der Düse
  const yaw=Math.atan2(W.y,W.x);P_base.rotation.z=yaw;
  const rr=Math.hypot(W.x,W.y),hz=W.z-D.d1-D.r*0.6;let L=Math.hypot(rr,hz);const Lm=D.a2+D.a3-1;if(L>Lm)L=Lm;
  const c3=(L*L-D.a2*D.a2-D.a3*D.a3)/(2*D.a2*D.a3),q3=-Math.acos(Math.max(-1,Math.min(1,c3))); // Ellbogen oben
  const q2=Math.atan2(hz,rr)-Math.atan2(D.a3*Math.sin(q3),D.a2+D.a3*Math.cos(q3));
  P_up.rotation.y=-q2;P_el.rotation.y=-q3;
  /* Unterarm-Ende mit dem Werkzeug verbinden: kurzer Stab vom Handgelenk zum Extruder */
  if(!rob.userData.link){rob.userData.link=new THREE.Mesh(new THREE.CylinderGeometry(D.r*0.45,D.r*0.45,1,24),mG);scene.add(rob.userData.link)}
  const a=new THREE.Vector3();P_wr.getWorldPosition(a);const b=new THREE.Vector3(p.x,p.y,p.z+TOOL+10);const lk=rob.userData.link;
  lk.position.copy(a).add(b).multiplyScalar(.5);lk.scale.y=Math.max(1,a.distanceTo(b));lk.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())}
buildRobot();
window.addEventListener('storage',()=>{buildRobot();if(rob.userData.link){scene.remove(rob.userData.link);rob.userData.link=null}setNozzle(toolG.position)});
let model=null,pathLine=null,donePath=null,PTS=[],play=false,idx=0,live=false,trail=[];
function resize(){const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(box);resize();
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
// --- Vasen aus dem Maker Space direkt als Druckform (ohne STL)
const VPRE=[['bauch','rippe','Bauch · Rippe'],['zylinder','kapsel','Zylinder · Kapsel'],['tulpe','schuppe','Tulpe · Schuppe'],['flasche','glatt','Flasche'],['kegel','stachel','Kegel · Stacheln']];
let VSEL=null;
function vaseGeo(form,muster,H,Dd){const r0=Dd/2,r1=Dd*0.38,cols=18,tiefe=Math.max(2,Dd*0.02);
  const prof=f=>{if(form==='zylinder')return r0+(r1-r0)*f*0.3;if(form==='kegel')return r0+(r1-r0)*f;if(form==='tulpe')return r0*0.85+(r1-r0*0.85)*f+r0*0.22*Math.sin(Math.PI*Math.min(1,f*1.15));
    if(form==='flasche'){const n=Math.min(1,Math.max(0,(f-0.55)/0.25)),sm=n*n*(3-2*n);return r0*(1+0.12*Math.sin(Math.PI*Math.min(1,f/0.55)))*(1-sm)+r1*sm}
    return r0*(1+0.28*Math.sin(Math.PI*Math.min(1,f*1.05)))*(1-f)+r1*f+r0*0.05*f};
  const pat=(u,f)=>{const ph=2*Math.PI*cols*u;if(muster==='glatt')return 0;if(muster==='rippe')return Math.pow(Math.abs(Math.cos(ph/2)),0.6);
    if(muster==='kapsel'){const rows=Math.max(4,Math.round(H/30)),row=Math.floor(f*rows);const a=Math.cos(ph/2+(row%2)*Math.PI/2);return Math.pow(Math.max(0,a),0.5)*Math.sin(Math.PI*((f*rows)%1))}
    if(muster==='stachel'){const rows=Math.max(5,Math.round(H/22)),row=Math.floor(f*rows);const a=Math.max(0,Math.cos(ph+(row%2)*Math.PI));return Math.pow(a,4)*Math.pow(Math.sin(Math.PI*((f*rows)%1)),2)*1.6}
    const tw=2*Math.PI*f*1.1,a=Math.cos(ph+tw*1.5),b=Math.cos(ph-tw*1.5);return Math.pow(Math.max(0,Math.max(a,b)),2.2)};
  const NT=160,NZ=Math.max(30,Math.round(H/4)),V=[],F=[];
  for(let i=0;i<NZ;i++){const f=i/(NZ-1),z=f*H,fade=Math.min(1,z/8)*Math.min(1,(H-z)/8),r=prof(f);for(let j=0;j<NT;j++){const t=j/NT*2*Math.PI,rr=r+tiefe*pat(j/NT,f)*fade;V.push(rr*Math.cos(t),rr*Math.sin(t),z)}}
  const id=(i,j)=>i*NT+(j%NT);for(let i=0;i<NZ-1;i++)for(let j=0;j<NT;j++)F.push(id(i,j),id(i,j+1),id(i+1,j+1),id(i,j),id(i+1,j+1),id(i+1,j));
  const cb=V.length/3;V.push(0,0,0);for(let j=0;j<NT;j++)F.push(cb,id(0,j+1),id(0,j));const ct=V.length/3;V.push(0,0,H);for(let j=0;j<NT;j++)F.push(ct,id(NZ-1,j),id(NZ-1,j+1));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(F);return g.toNonIndexed()}
function useVase(k){VSEL=k;const [form,mus,name]=VPRE[k];const H=+$('vh').value,Dd=+$('vd').value;$('vH').textContent=H+' mm';$('vD').textContent=Dd+' mm';
  GEO=vaseGeo(form,mus,H,Dd);GEO.computeBoundingBox();showModel();slice();$('slInfo').insertAdjacentHTML('afterbegin','<b style="color:#eee">Vase '+name+'</b> · ');
  [...$('vpre').children].forEach((b,i)=>b.classList.toggle('on',i===k))}
$('vpre').innerHTML=VPRE.map((v,i)=>`<button data-v="${i}">${v[2]}</button>`).join('')+'<button data-v="last">Meine letzte Vase</button>';
$('vpre').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;if(b.dataset.v==='last'){try{const v=JSON.parse(localStorage.getItem('pofVase3')||'null');if(!v)throw 0;
  let k=VPRE.findIndex(x=>x[0]===v.form&&x[1]===v.muster);if(k<0){VPRE.push([v.form,v.muster,'Meine Vase']);k=VPRE.length-1}$('vh').value=Math.max(80,Math.min(600,v.h*1.5));$('vd').value=Math.max(60,Math.min(400,v.d*1.5));useVase(k)}catch(x){$('slInfo').textContent='Noch keine Vase im Maker Space gebaut.'}return}useVase(+b.dataset.v)};
['vh','vd'].forEach(id=>$(id).addEventListener('input',()=>{$('vH').textContent=$('vh').value+' mm';$('vD').textContent=$('vd').value+' mm';clearTimeout(window.__vt);window.__vt=setTimeout(()=>{if(VSEL!=null)useVase(VSEL)},250)}));
window.__robSet=setNozzle;
