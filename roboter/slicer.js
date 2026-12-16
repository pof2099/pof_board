// pof Roboter: STL-Slicer + 3D-Ansicht (Simulation und Live-Position vom Roboter über die Bridge)
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {mountDarstellung} from '../maker/kontext.js';
const $=i=>document.getElementById(i);
const S=()=>{try{return Object.assign({lh:5,sp:40,sys:'ITE-UR5',rot:0,nh:5,bh:0,bg:300},JSON.parse(localStorage.getItem('pofRobot')||'{}'))}catch(e){return {lh:5,sp:40,sys:'ITE-UR5',rot:0}}};
const REACH={'ITE-UR10':1300,'ITE-UR5':850,'ITE-UR16e':900,'ITE-Staubli':1000,'ITE-Mill':1000,'Fraese':1000};
let videoLauf=false;
// --- Szene
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const box=$('view');const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(2,devicePixelRatio));box.appendChild(R.domElement);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.localClippingEnabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0b0b);
{const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture}
const cam=new THREE.PerspectiveCamera(38,1,5,30000);cam.up.set(0,0,1);cam.position.set(780,-1050,700);
const ctl=new OrbitControls(cam,R.domElement);ctl.target.set(0,-160,120);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*.495;
const hemi=new THREE.HemisphereLight(0xffffff,0x2a2622,.55);scene.add(hemi);
const dl=new THREE.DirectionalLight(0xfff4e6,1.5);dl.position.set(900,-1300,2200);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-1400,right:1400,top:1400,bottom:-1400,near:100,far:6000});dl.shadow.bias=-.0004;scene.add(dl);
const grid=new THREE.GridHelper(1000,20,0x333333,0x1c1c1c);grid.rotation.x=Math.PI/2;grid.position.z=.3;grid.visible=false;scene.add(grid);
let reach=null;function drawReach(){if(reach)scene.remove(reach);const r=REACH[S().sys]||1000;const g=new THREE.RingGeometry(r-3,r,160);reach=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xd2462f,side:2,transparent:true,opacity:.35}));reach.position.set(0,-450,.6);scene.add(reach)}
drawReach();
// Umgebung: Tisch mit Druckbrett, Roboter auf dem Tisch; drei Räume
const env=new THREE.Group();scene.add(env);
const M=(c,r=.8,m=0,x)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},x||{}));
const bx=(w,d,h,x,y,z,mat,par)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(par||env).add(o);return o};
const TISCH={w:1100,d:900,x:0,y:-180};
function holzTex(c1,c2){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle=c1;g.fillRect(0,0,512,512);
  for(let i=0;i<90;i++){g.strokeStyle=c2;g.globalAlpha=.05+Math.random()*.08;g.lineWidth=1+Math.random()*3;g.beginPath();const y=Math.random()*512;g.moveTo(0,y);for(let x=0;x<=512;x+=32)g.lineTo(x,y+Math.sin(x/60+i)*6);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
let brett=null;
function baueTisch(){const top=M(0x6b6f73,.55,.6);bx(TISCH.w,TISCH.d,40,TISCH.x,TISCH.y,-20,top);
  for(const sx of[-1,1])for(const sy of[-1,1])bx(60,60,760,TISCH.x+sx*(TISCH.w/2-60),TISCH.y+sy*(TISCH.d/2-60),-420,M(0x3a3c3f,.5,.7));
  bx(TISCH.w-120,40,60,TISCH.x,TISCH.y-TISCH.d/2+60,-700,M(0x3a3c3f,.5,.7));bx(TISCH.w-120,40,60,TISCH.x,TISCH.y+TISCH.d/2-60,-700,M(0x3a3c3f,.5,.7));
  brett=bx(300,300,18,0,0,0,M(0xb08a5a,.75,0,{map:holzTex('#b48d5c','#6e4f2c')}));brettHoehe()}
/* Brett liegt AUF dem Tisch (kein Flackern mehr, weil sich keine Flächen überlagern): Oberkante = 18 mm Brett + eingestellte Höhe */
function ZB(){return 18+(Number(S().bh)||0)}
function brettHoehe(){if(!brett)return;const bg=(Number(S().bg)||300)/300;brett.scale.set(bg,bg,ZB()/18);brett.position.z=ZB()/2+0.01;try{if(model)model.position.z=ZB()}catch(e){}}
const RAUM={
 studio:{n:'Studio',bau(){scene.background=new THREE.Color(0x0b0b0b);const f=new THREE.Mesh(new THREE.CircleGeometry(5000,64),M(0x141414,.95));f.position.z=-800;f.receiveShadow=true;env.add(f);hemi.intensity=.55}},
 werkstatt:{n:'Werkstatt',bau(){scene.background=new THREE.Color(0x1d1c1a);
   const beton=document.createElement('canvas');beton.width=beton.height=256;const g=beton.getContext('2d');g.fillStyle='#77746e';g.fillRect(0,0,256,256);for(let i=0;i<4000;i++){g.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},${Math.random()<.5?0:255},.035)`;g.fillRect(Math.random()*256,Math.random()*256,2,2)}
   const t=new THREE.CanvasTexture(beton);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,10);t.colorSpace=THREE.SRGBColorSpace;
   const f=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),M(0xffffff,.9,0,{map:t}));f.position.z=-800;f.receiveShadow=true;env.add(f);
   const w=new THREE.Mesh(new THREE.PlaneGeometry(9000,3600),M(0xe8e4dc,.95));w.rotation.x=Math.PI/2;w.position.set(0,1300,1000);w.receiveShadow=true;env.add(w);
   for(let i=0;i<3;i++)bx(1800,400,30,-300,1100,200+i*450,M(0x8a6a48,.8));for(const x of[-1180,580])bx(40,400,1500,x,1100,-50,M(0x333,.6,.6));
   for(let i=0;i<5;i++){const s=bx(260,200,140,-900+i*300,1100,285+(i%2)*450,M(0x9b7b5a,.95));s.rotation.z=(Math.random()-.5)*.2}
   for(let i=0;i<4;i++){const v=new THREE.Mesh(new THREE.CylinderGeometry(70,90,180+i*40,40),M(0xb76e4e,.9));v.rotation.x=Math.PI/2;v.position.set(-700+i*260,1100,(180+i*40)/2+660+15);v.castShadow=true;env.add(v)}
   bx(700,500,40,1500,300,-420,M(0x555,.6,.5));for(let i=0;i<3;i++)bx(300,260,180,1400+(i%2)*80,300,-310+i*185,M(0x6d6a63,.95));
   hemi.intensity=.7}},
 halle:{n:'Uni-Halle',bau(){scene.background=new THREE.Color(0xa9adb1);scene.fog=new THREE.Fog(0xa9adb1,4000,14000);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000),M(0x9a9893,.85));f.position.z=-800;f.receiveShadow=true;env.add(f);
   for(let i=-3;i<=3;i++){const s=bx(300,300,7000,i*3200,4200,2700,M(0x3d4a5a,.5,.6));const s2=bx(300,300,7000,i*3200,-6000,2700,M(0x3d4a5a,.5,.6))}
   for(let i=-3;i<=3;i++)bx(200,10200,400,i*3200,-900,6000,M(0x3d4a5a,.5,.6));
   const gelb=M(0xf2c633,.6);for(let i=-6;i<=6;i++){const st=bx(1200,80,2,i*1600,-1400,-798,gelb)}
   hemi.intensity=1.0}}};
let raum='studio';try{raum=localStorage.getItem('pofRobRaum')||'studio'}catch(e){}if(!RAUM[raum])raum='studio';
function setRaum(k){raum=k;env.clear();scene.fog=null;RAUM[k].bau();baueTisch();try{localStorage.setItem('pofRobRaum',k)}catch(e){}umgBar()}
// Roboter: UR-Arm (Maße nach Universal Robots), gebürstetes Aluminium, dunkle Gelenkringe, runde Gelenkdeckel
const DIMS={'ITE-UR5':{d1:89.2,a2:425,a3:392,r:42},'ITE-UR10':{d1:127.3,a2:612,a3:572,r:55},'ITE-UR16e':{d1:181,a2:478,a3:360,r:58}};
const BASE=new THREE.Vector3(0,-450,0),TOOL=170; // Düse → Flansch (Ton-Extruder)
const alu=(()=>{const c=document.createElement('canvas');c.width=256;c.height=8;const g=c.getContext('2d');for(let x=0;x<256;x++){const v=200+Math.random()*30|0;g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(x,0,1,8)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const mG=new THREE.MeshPhysicalMaterial({color:0xd5d9dc,roughness:.3,metalness:.92,roughnessMap:alu,clearcoat:.25,clearcoatRoughness:.4}),
      mB=new THREE.MeshStandardMaterial({color:0x2b2d30,roughness:.45,metalness:.35}),
      mD=new THREE.MeshStandardMaterial({color:0x8e9296,roughness:.35,metalness:.85}),
      mCap=new THREE.MeshPhysicalMaterial({color:0xeceeef,roughness:.22,metalness:.6,clearcoat:.6});
const rob=new THREE.Group();scene.add(rob);
const cyl=(r,l,m,seg=48)=>{const g=new THREE.CylinderGeometry(r,r,l,seg);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o};
const kapsel=(r,l,m)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(1,l),12,40),m);o.castShadow=o.receiveShadow=true;return o};
const deckel=(r,m)=>{const g=new THREE.SphereGeometry(r,40,16,0,Math.PI*2,0,Math.PI/2);const o=new THREE.Mesh(g,m);o.scale.y=.32;o.castShadow=true;return o};
const P_base=new THREE.Group(),P_sh=new THREE.Group(),P_up=new THREE.Group(),P_el=new THREE.Group(),P_fo=new THREE.Group(),P_wr=new THREE.Group();
rob.add(P_base);rob.position.copy(BASE);
let parts=[];function buildRobot(){parts.forEach(o=>o.parent&&o.parent.remove(o));parts=[];const D=DIMS[S().sys]||DIMS['ITE-UR5'],r=D.r;
  const add=(par,o)=>{par.add(o);parts.push(o);return o};
  const flansch=add(P_base,cyl(r*1.55,10,mD));flansch.rotation.x=Math.PI/2;flansch.position.z=5;
  const ped=add(P_base,cyl(r*1.18,D.d1-10,mG));ped.rotation.x=Math.PI/2;ped.position.z=10+(D.d1-10)/2;
  const ring=add(P_base,cyl(r*1.2,7,mB));ring.rotation.x=Math.PI/2;ring.position.z=D.d1-6;
  const kap0=add(P_base,deckel(r*1.15,mCap));kap0.rotation.x=Math.PI/2;kap0.position.z=D.d1+r*.05;
  P_base.add(P_sh);P_sh.position.z=D.d1+r*.35;
  const j1=add(P_sh,cyl(r*1.02,r*2.5,mG));j1.position.z=r*.25;
  const rs=add(P_sh,cyl(r*1.04,7,mB));rs.position.set(0,r*1.1,r*.25);
  const c1=add(P_sh,deckel(r*1.0,mCap));c1.position.set(0,r*1.25,r*.25);
  const c1b=add(P_sh,deckel(r*1.0,mCap));c1b.rotation.z=Math.PI;c1b.position.set(0,-r*1.25,r*.25);
  P_sh.add(P_up);P_up.position.z=r*.25;
  const up=add(P_up,kapsel(r*.74,D.a2-r*1.6,mG));up.rotation.set(0,0,Math.PI/2);up.position.set(D.a2/2,r*1.55,0);
  const s1=add(P_up,cyl(r*.95,r*1.6,mG));s1.position.set(0,r*1.55,0);s1.visible=false;
  P_up.add(P_el);P_el.position.set(D.a2,0,0);
  const j3=add(P_el,cyl(r*.9,r*2.9,mG));j3.position.y=r*.9;
  const r3=add(P_el,cyl(r*.92,7,mB));r3.position.y=r*2.3;const c3=add(P_el,deckel(r*.88,mCap));c3.position.y=r*2.38;const c3b=add(P_el,deckel(r*.88,mCap));c3b.rotation.z=Math.PI;c3b.position.y=-r*.55;
  P_el.add(P_fo);
  const fo=add(P_fo,kapsel(r*.58,D.a3-r*1.4,mG));fo.rotation.set(0,0,Math.PI/2);fo.position.set(D.a3/2,0,0);
  P_fo.add(P_wr);P_wr.position.x=D.a3;
  const w1=add(P_wr,cyl(r*.66,r*1.9,mG));const cw=add(P_wr,cyl(r*.68,6,mB));cw.position.y=r*.95;const cwd=add(P_wr,deckel(r*.64,mCap));cwd.position.y=r*1.0;
  rob.userData.D=D}
const toolG=new THREE.Group();scene.add(toolG);
/* Ton-Extruder wie am Institut: senkrechte Förderschnecke mit Motor oben (am Flansch),
   die Ton-Kartusche hängt schräg links dran und drückt den Ton seitlich in die Schnecke. */
{const glas=new THREE.MeshPhysicalMaterial({color:0xf4f4f4,roughness:.12,metalness:0,transmission:.55,thickness:4,transparent:true,opacity:.9});
 const noz=new THREE.Mesh(new THREE.ConeGeometry(11,30,32),mD);noz.rotation.x=-Math.PI/2;noz.position.z=15;noz.castShadow=true;toolG.add(noz);
 const schnecke=cyl(22,92,mD);schnecke.rotation.x=Math.PI/2;schnecke.position.z=76;toolG.add(schnecke);         // Gehäuse der Förderschnecke
 for(let k=0;k<4;k++){const ring=cyl(24,3,mB);ring.rotation.x=Math.PI/2;ring.position.z=40+k*22;toolG.add(ring)}  // Gewindegänge angedeutet
 const motor=cyl(30,46,mB);motor.rotation.x=Math.PI/2;motor.position.z=145;toolG.add(motor);                   // Schrittmotor oben
 const platte=bx(110,90,8,0,0,TOOL-4,mD,toolG);                                                                    // Flanschplatte
 // Kartusche schräg links (35° gekippt), unten mit Bogen in die Schnecke
 const k=new THREE.Group();k.position.set(-24,0,96);k.rotation.y=-35*Math.PI/180;toolG.add(k);
 const rohr=cyl(38,250,glas);rohr.rotation.x=Math.PI/2;rohr.position.z=145;k.add(rohr);
 const ton=cyl(32,200,M(0x9a6448,.9));ton.rotation.x=Math.PI/2;ton.position.z=128;k.add(ton);toolG.userData.ton=ton;
 const deckel=cyl(41,14,mD);deckel.rotation.x=Math.PI/2;deckel.position.z=272;k.add(deckel);
 const luft=cyl(5,40,mB);luft.rotation.x=Math.PI/2;luft.position.z=298;k.add(luft);                              // Druckluft-Anschluss
 const bogen=cyl(14,40,mD);bogen.rotation.x=Math.PI/2;bogen.position.z=10;k.add(bogen);
 const halter=bx(16,60,120,-30,0,120,mD,toolG);halter.rotation.y=-35*Math.PI/180}
const nozzle=toolG; // Kompatibilität
function setNozzle(p){toolG.position.set(p.x,p.y,p.z+ZB());const D=rob.userData.D;if(!D)return;
  const pz=p.z+ZB();
  const W=new THREE.Vector3(p.x,p.y,pz+TOOL+70).sub(BASE); // Handgelenk über der Düse
  const yaw=Math.atan2(W.y,W.x);P_base.rotation.z=yaw;
  const rr=Math.hypot(W.x,W.y),hz=W.z-D.d1-D.r*0.6;let L=Math.hypot(rr,hz);const Lm=D.a2+D.a3-1;if(L>Lm)L=Lm;
  const c3=(L*L-D.a2*D.a2-D.a3*D.a3)/(2*D.a2*D.a3),q3=-Math.acos(Math.max(-1,Math.min(1,c3))); // Ellbogen oben
  const q2=Math.atan2(hz,rr)-Math.atan2(D.a3*Math.sin(q3),D.a2+D.a3*Math.cos(q3));
  P_up.rotation.y=-q2;P_el.rotation.y=-q3;
  /* Handgelenk senkrecht über dem Werkzeug: Unterarm-Ende → Flansch */
  if(!rob.userData.link){rob.userData.link=kapsel(D.r*0.5,1,mG);scene.add(rob.userData.link)}
  const a=new THREE.Vector3();P_wr.getWorldPosition(a);const b=new THREE.Vector3(p.x,p.y,pz+TOOL+70);const lk=rob.userData.link;
  const len=Math.max(1,a.distanceTo(b));lk.geometry.dispose();lk.geometry=new THREE.CapsuleGeometry(D.r*.5,len,10,32);
  lk.position.copy(a).add(b).multiplyScalar(.5);lk.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
  if(!rob.userData.fl){rob.userData.fl=cyl(D.r*.62,28,mB);rob.userData.fl.rotation.x=Math.PI/2;scene.add(rob.userData.fl)}rob.userData.fl.position.set(p.x,p.y,pz+TOOL+70-60);
  const st=rob.userData.st||(rob.userData.st=(()=>{const o=cyl(14,1,mD);scene.add(o);return o})());st.scale.y=Math.max(1,TOOL+70-60-14-190-60);st.position.set(p.x,p.y,pz+190+60+st.scale.y/2);st.rotation.x=Math.PI/2}
function umgBar(){const u=$('umg');if(!u)return;u.innerHTML=Object.entries(RAUM).map(([k,v])=>`<button data-r="${k}" class="${k===raum?'on':''}">${v.n}</button>`).join('')+'<span class="sep"></span><button data-t="bahn" class="'+(zeigBahn?'on':'')+'">Bahn</button><button data-t="reich" class="'+(reach&&reach.visible?'on':'')+'">Reichweite</button><button data-t="fit">Ansicht zurück</button><button data-t="video">Video</button>'}
let zeigBahn=false;try{zeigBahn=localStorage.getItem('pofRobBahn')==='1'}catch(e){}
$('umg')&&($('umg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.r){setRaum(b.dataset.r);return}
  if(b.dataset.t==='bahn'){zeigBahn=!zeigBahn;try{localStorage.setItem('pofRobBahn',zeigBahn?'1':'0')}catch(x){}if(pathLine)pathLine.visible=zeigBahn;if(donePath)donePath.visible=zeigBahn}
  if(b.dataset.t==='reich'&&reach)reach.visible=!reach.visible;
  if(b.dataset.t==='video'){video(b);return}
  if(b.dataset.t==='fit'){cam.position.set(780,-1050,700);ctl.target.set(0,-160,120)}umgBar()});
setRaum(raum);
mountDarstellung(THREE,{scene,stage:box,bar:$('umgD'),key:'roboter'});
buildRobot();
window.addEventListener('storage',()=>{buildRobot();if(rob.userData.link){scene.remove(rob.userData.link);rob.userData.link=null}setNozzle(toolG.position)});
let model=null,pathLine=null,donePath=null,PTS=[],play=false,idx=0,live=false,trail=[];
function resize(){const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(box);resize();
setNozzle({x:0,y:0,z:200});
// --- STL laden
const loader=new STLLoader();let GEO=null;
$('stl').onchange=e=>{const f=e.target.files[0];if(!f)return;$('slInfo').textContent='Lade '+f.name+' …';const rd=new FileReader();rd.onload=()=>{try{GEO=loader.parse(rd.result);GEO.computeBoundingBox();const b=GEO.boundingBox;GEO.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,-b.min.z);GEO.computeBoundingBox();showModel();slice()}catch(err){$('slInfo').textContent='Die Datei konnte nicht gelesen werden: '+err.message}};rd.readAsArrayBuffer(f)};
const CLIP=new THREE.Plane(new THREE.Vector3(0,0,-1),1e6);
function showModel(){if(model)scene.remove(model);GEO.computeVertexNormals();model=new THREE.Mesh(GEO,new THREE.MeshStandardMaterial({color:0xa86e4f,roughness:.92,metalness:0,clippingPlanes:[CLIP],side:THREE.DoubleSide}));model.castShadow=model.receiveShadow=true;model.position.z=Number(S().bh)||0;scene.add(model);const s=GEO.boundingBox.getSize(new THREE.Vector3());$('dim').textContent=`${s.x.toFixed(0)} × ${s.y.toFixed(0)} × ${s.z.toFixed(0)} mm`}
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
 $('slInfo').innerHTML=`${layers} Schichten · ${PTS.length.toLocaleString('de-DE')} Punkte · Weg ${(len/1000).toFixed(1)} m · Druckzeit ca. ${Math.floor(min/60)} h ${Math.round(min%60)} min bei ${sp} mm/s · Ton ca. ${(vol/1000).toFixed(2)} l${PTS.length>1800?' · <b style="color:var(--amber)">über 1800 Punkte: in Teilen senden (Teil Nr.)</b>':''} <small style="color:var(--faint)">(${Math.round(performance.now()-t0)} ms)</small>`;
 {const e=$('estR');if(e)e.textContent=`· ca. ${Math.floor(min/60)} h ${Math.round(min%60)} min · Ton ${(vol/1000).toFixed(2)} l`}
 const r=REACH[st.sys]||1000;const far=Math.max(...PTS.map(p=>Math.hypot(p.x,p.y+450)));$('reachW').hidden=!(far>r);$('reachW').textContent=`Achtung: Teile des Drucks liegen ${Math.round(far)} mm vom Roboter-Sockel entfernt, Reichweite ${st.sys} ca. ${r} mm.`;
 idx=0;$('exp').disabled=!PTS.length;$('ghExp')&&($('ghExp').disabled=!PTS.length);$('playB').disabled=!PTS.length}
/* Schichtfarben + Absack-Warnung: jede Schicht abwechselnd hell/dunkel (Ton-Töne), ab der Einsturz-Schicht rot, zwei Schichten davor orange */
let FALLZ=null;function faerben(fz,lh){FALLZ=fz;if(!pathLine)return;const a=pathLine.geometry.getAttribute('color');if(!a)return;const L=Math.max(1,lh||+($('lhS')&&$('lhS').value)||5),H=Math.max(1,...PTS.map(p=>p.z));
  PTS.forEach((p,i)=>{const k=Math.floor(p.z/L),t=p.z/H,hell=k%2?0.82:1;let r=(.55+.35*t)*hell,g=(.38+.2*t)*hell,b=.27*hell;
    if(fz!=null&&p.z>=fz){r=1;g=.25;b=.25}else if(fz!=null&&p.z>=fz-2*L){r=1;g=.6;b=.2}a.setXYZ(i,r,g,b)});a.needsUpdate=true;pathLine.material.opacity=fz!=null?.75:.45}
function drawPath(){if(pathLine)scene.remove(pathLine);if(donePath)scene.remove(donePath);const g=new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z)));const c=new Float32Array(PTS.length*3);const H=Math.max(1,...PTS.map(p=>p.z));PTS.forEach((p,i)=>{const t=p.z/H;c[3*i]=.35+.5*t;c[3*i+1]=.3+.25*t;c[3*i+2]=.25});g.setAttribute('color',new THREE.BufferAttribute(c,3));pathLine=new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.35}));scene.add(pathLine);
 donePath=new THREE.Line(new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z))),new THREE.LineBasicMaterial({color:0xffb27a}));donePath.geometry.setDrawRange(0,0);scene.add(donePath);pathLine.visible=donePath.visible=zeigBahn;const bh=ZB();pathLine.position.z=donePath.position.z=bh;try{faerben(FALLZ)}catch(e){}}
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
function loop(){requestAnimationFrame(loop);if(videoLauf){R.render(scene,cam);return}ctl.update();if(PTS.length&&(play||idx>0)&&PTS[idx])CLIP.constant=PTS[idx].z+ZB()+.5;else CLIP.constant=1e6;if(play&&PTS.length){idx=Math.min(PTS.length-1,idx+Number($('speed').value));setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1);$('prog').value=idx/(PTS.length-1)*100;$('liveI').textContent=`Punkt ${idx+1} von ${PTS.length} · Höhe ${PTS[idx].z.toFixed(1)} mm`;if(idx>=PTS.length-1){play=false;$('playB').textContent='Nochmal';idx=0}}R.render(scene,cam)}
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

// --- Gleiche Seite: Roboter-Typ und Brett-Höhe sofort zeigen
$('sys').addEventListener('change',()=>{setTimeout(()=>{buildRobot();if(rob.userData.link){scene.remove(rob.userData.link);rob.userData.link=null}drawReach();setNozzle(PTS[idx]||{x:0,y:0,z:200});umgBar()},0)});
$('bg').addEventListener('input',()=>setTimeout(brettHoehe,0));
$('bh').addEventListener('input',()=>setTimeout(()=>{brettHoehe();if(pathLine){const bh=ZB();pathLine.position.z=donePath.position.z=bh}setNozzle(PTS[idx]||{x:0,y:0,z:200})},0));
// --- Ablauf als Bausteine (wie Grasshopper): Form → Schneiden → Roboter → Ausgabe
function nodes(){const st=S();const v=VSEL!=null&&VPRE[VSEL]?VPRE[VSEL][2]:(GEO?'eigene STL':'noch nichts');
  const N=[['secForm','#d2462f','Form',`${v}${VSEL!=null?' · '+$('vh').value+' × '+$('vd').value+' mm':''}`],
   ['secForm','#f3b544','Schneiden',`Schicht ${$('lhS').value} mm · ${$('spir').checked?'Spirale':'Ebenen'}${$('alle').checked?' · alle Konturen':''}`],
   ['secRob','#3fd68a','Roboter',`${st.sys} · ${st.sp} mm/s · Düse ${st.nh} mm`],
   ['secRob','#8ab4ff','Ausgabe',PTS.length?`${PTS.length.toLocaleString('de-DE')} Punkte · CSV`:'wartet auf Form']];
  $('nodes').innerHTML=N.map((n,i)=>(i?'<span class="wire"></span>':'')+`<button class="node" data-s="${n[0]}"><b><i>${String(i+1).padStart(2,'0')}</i>${n[2]}</b><span>${n[3]}</span></button>`).join('')}
$('nodes').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const t=$(b.dataset.s);const off=(window.innerWidth<=700?$('viewC').offsetHeight+20:20);window.scrollTo({top:t.getBoundingClientRect().top+scrollY-off,behavior:'smooth'});const c=t.nextElementSibling;if(c){c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash')}};
// --- Verlauf: alles wird automatisch gespeichert, jede Änderung ist ein Schritt (wie Protokoll in Photoshop)
const HK='pofRobotVerlauf',FELDER=['sys','ip','tool','mot','lh','sp','nh','bh','bg','part','rot'],EXTRA=['lhS','bw','vh','vd','druck','dd','ton','pause'],CHK=['spir','alle'];
const NAME={sys:'Roboter',ip:'IP',tool:'Werkzeug',mot:'Bewegung',lh:'Schichthöhe',sp:'Geschwindigkeit',nh:'Düsenhöhe',bh:'Brett',bg:'Brettgröße',part:'Teil',rot:'Drehung',lhS:'Schicht (Schneiden)',bw:'Wandbreite',vh:'Vasen-Höhe',vd:'Vasen-Ø',spir:'Spirale',druck:'Luftdruck',dd:'Düse',ton:'Ton',pause:'Pause',alle:'Alle Konturen',vsel:'Form'};
function zustand(){const z={};FELDER.forEach(k=>z[k]=$(k).value);EXTRA.forEach(k=>z[k]=$(k).value);CHK.forEach(k=>z[k]=$(k).checked);z.vsel=VSEL;return z}
let H={l:[],i:-1};try{H=JSON.parse(localStorage.getItem(HK)||'null')||H}catch(e){}
function hSave(){try{localStorage.setItem(HK,JSON.stringify(H))}catch(e){}}
function beschreib(a,b){if(!a)return 'Start';const d=Object.keys(b).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));if(!d.length)return null;
  const k=d[0];const f=x=>k==='vsel'?(x!=null&&VPRE[x]?VPRE[x][2]:'–'):typeof x==='boolean'?(x?'an':'aus'):x;return (a[k]==null||a[k]===''?NAME[k]+': '+f(b[k]):NAME[k]+' '+f(a[k])+' → '+f(b[k]))+(d.length>1?' (+'+(d.length-1)+')':'')}
let tH=0,stumm=false;
function merk(){if(stumm)return;clearTimeout(tH);tH=setTimeout(()=>{const z=zustand(),cur=H.l[H.i];const t=beschreib(cur&&cur.z,z);if(!t)return;
  H.l=H.l.slice(0,H.i+1);H.l.push({t,z,ts:Date.now()});if(H.l.length>80)H.l.shift();H.i=H.l.length-1;hSave();hZeig()},650)}
function setzen(z){stumm=true;FELDER.concat(EXTRA).forEach(k=>{if(z[k]!=null&&$(k).value!=z[k]){$(k).value=z[k];$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))}});
  CHK.forEach(k=>{if($(k).checked!==!!z[k]){$(k).checked=!!z[k];$(k).dispatchEvent(new Event('change',{bubbles:true}))}});
  if(z.vsel!=null&&VPRE[z.vsel]&&z.vsel!==VSEL)useVase(z.vsel);setTimeout(()=>{stumm=false;nodes()},50)}
function geh(i){if(i<0||i>=H.l.length)return;H.i=i;hSave();setzen(H.l[i].z);hZeig()}
function hZeig(){const L=$('histL');const uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
  L.innerHTML=H.l.map((h,i)=>({h,i})).reverse().map(({h,i})=>`<li data-i="${i}" class="${i===H.i?'cur':i>H.i?'fut':''}"><small>${uhr(h.ts)}</small><span>${h.t.replace(/[<>&]/g,'')}</span></li>`).join('')||'<li><span style="color:var(--mute)">Noch keine Änderungen.</span></li>';
  $('undo').disabled=H.i<=0;$('redo').disabled=H.i>=H.l.length-1;if(H.l[H.i])$('saved').textContent='automatisch gespeichert · '+uhr(H.l[H.i].ts);nodes()}
$('histL').onclick=e=>{const li=e.target.closest('[data-i]');if(li)geh(+li.dataset.i)};
$('undo').onclick=()=>geh(H.i-1);$('redo').onclick=()=>geh(H.i+1);
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();e.shiftKey?geh(H.i+1):geh(H.i-1)}});
document.addEventListener('input',e=>{if(e.target.closest('.card'))merk()},true);document.addEventListener('change',e=>{if(e.target.closest('.card'))merk()},true);
$('vpre').addEventListener('click',()=>setTimeout(merk,30));
// Beim Öffnen: letzten Stand wiederherstellen (nie speichern müssen)
(function(){const last=H.l[H.i];if(last){const z=last.z;EXTRA.forEach(k=>{if(z[k]!=null)$(k).value=z[k]});CHK.forEach(k=>{if(z[k]!=null)$(k).checked=!!z[k]});if(z.vsel!=null&&VPRE[z.vsel])useVase(z.vsel)}
  else{H={l:[{t:'Start',z:zustand(),ts:Date.now()}],i:0};hSave()}hZeig()})();
['lhS','spir','alle','vh','vd','sp','sys','nh'].forEach(k=>$(k).addEventListener('input',()=>setTimeout(nodes,300)));

// --- Ton-Physik: Wulst aus Druck/Düse/Tempo, Standfestigkeit Schicht für Schicht, Einsturz in der Simulation
const TON={weich:{t0:900,tb:420},mittel:{t0:1800,tb:360},fest:{t0:3200,tb:300}};
let KAL=1;try{KAL=+(localStorage.getItem('pofTonKal')||1)||1}catch(e){} // Fließgrenze Pa, Aufbauzeit s
let PH=null;
function physik(){const st=S(),v=Number(st.sp)||40,lh=Number($('lhS').value)||5,p=+$('druck').value,d=+$('dd').value,T=TON[$('ton').value]||TON.mittel,pause=+$('pause').value||0;
  $('vDruck').textContent=p.toFixed(1)+' bar';$('vDd').textContent=d+' mm';
  const Q=730*Math.max(0,p-0.8)*Math.pow(d/6,2.6);           // mm³/s
  const w=Q/(v*lh);                                          // Wulstbreite mm
  const soll=Number($('bw').value)||8;
  if(!PTS.length){PH=null;$('phys').innerHTML='Wulst <b>'+w.toFixed(1)+' mm</b> breit (Soll '+soll+' mm). Für die Standfestigkeit zuerst eine Form wählen.';return}
  // Schichten: Zeitpunkte und Radius-Sprünge
  const L=[];let t=0,cur=null;for(let i=0;i<PTS.length;i++){const P=PTS[i];if(i)t+=Math.hypot(P.x-PTS[i-1].x,P.y-PTS[i-1].y,P.z-PTS[i-1].z)/v;
    const k=Math.floor(P.z/lh+1e-6);if(!cur||cur.k!==k){if(cur)t+=pause;cur={k,z:P.z,t,i,r:0,n:0};L.push(cur)}cur.r+=Math.hypot(P.x,P.y);cur.n++}
  L.forEach(l=>l.r/=l.n);
  const rho=1850,g=9.81;let fall=null,grund='';
  for(let j=1;j<L.length&&!fall;j++){const tj=L[j].t;
    for(let i=0;i<j;i+=Math.max(1,(j/40)|0)){const age=tj-L[i].t,tau=T.t0*KAL*(1+age/T.tb),sig=rho*g*(L[j].z-L[i].z)/1000*(soll/Math.max(2,w))*1.15;
      if(sig>Math.sqrt(3)*tau){fall={j,i,z:L[j].z};grund='Die unteren Schichten sind noch zu weich für das Gewicht darüber.';break}}
    const dr=Math.abs(L[j].r-L[j-1].r);if(!fall&&dr>0.55*w){fall={j,i:j,z:L[j].z};grund='Der Überhang ist zu groß: die Wulst liegt nicht mehr auf der unteren auf.'}}
  if(!fall&&w<lh*1.1){fall={j:Math.min(L.length-1,3),i:0,z:L[Math.min(L.length-1,3)].z};grund='Die Wulst ist schmaler als die Schicht hoch – sie trägt nicht.'}
  PH={w,Q,fall,L};
  const wTxt=w<soll*0.8?'<span style="color:var(--amber)">zu dünn (Lücken, wenig Halt)</span>':w>soll*1.3?'<span style="color:var(--amber)">zu dick (quillt, wird ungenau)</span>':'<span style="color:var(--green)">passt</span>';
  const tipp=fall?(w<soll*0.8?'Mehr Druck oder größere Düse.':grund.includes('Überhang')?'Form steiler machen oder Wulst breiter.':'Langsamer drucken, Pause pro Schicht, festerer Ton oder niedriger bauen.'):'';
  $('phys').innerHTML=`Wulst <b>${w.toFixed(1)} mm</b> breit · ${wTxt}<br>Ton-Fluss ${(Q/1000).toFixed(2)} ml/s · ${L.length} Schichten · Druckzeit ${Math.round(L[L.length-1].t/60)} min<br>`+
    (fall?`<b style="color:var(--red)">Fällt bei Schicht ${fall.j+1} zusammen (${fall.z.toFixed(0)} mm hoch).</b> ${grund} <i>${tipp}</i>`:'<b style="color:var(--green)">Steht.</b> Reserve bis oben ausreichend.');try{faerben(fall?fall.z:null,lh)}catch(e){}}
['druck','dd','ton','pause','bw','lhS','sp'].forEach(k=>$(k).addEventListener('input',()=>setTimeout(physik,30)));['ton','spir','alle'].forEach(k=>$(k).addEventListener('change',()=>setTimeout(physik,60)));
const _slice=slice;
// Einsturz zeigen: wenn die Simulation die Einsturz-Schicht erreicht, sackt der Druck zusammen
let sackt=0;
(function wache(){requestAnimationFrame(wache);if(!model)return;
  if(PH&&PH.fall&&PTS[idx]&&(play||idx>0)&&PTS[idx].z>=PH.fall.z){sackt=Math.min(1,sackt+0.02)}else if(!play&&idx===0)sackt=Math.max(0,sackt-0.05);
  const z0=PH&&PH.fall?PH.L[PH.fall.i].z:0;model.scale.set(1+0.12*sackt,1+0.12*sackt,1-0.42*sackt);model.position.z=ZB()+z0*0.42*sackt*0.3;
  if(sackt>0.98&&play){play=false;$('playB').textContent='Nochmal';$('mode').textContent='Eingestürzt';$('liveI').textContent='Bei Schicht '+(PH.fall.j+1)+' zusammengefallen – Hinweise unter „Ton, Luftdruck, Wulst“.'}})();
setInterval(()=>{if(PTS.length&&(!PH||PH._n!==PTS.length)){physik();if(PH)PH._n=PTS.length}},700);
physik();

// Zeitraffer-Video der Simulation (10 s, für Instagram): Kamera kreist, Druck wächst, ohne Bedienelemente

async function video(btn){if(videoLauf)return;if(!PTS.length){$('liveI').textContent='Erst eine Form wählen, dann Video.';return}
  const C2=document.createElement('canvas');C2.width=1080;C2.height=1350;const g2=C2.getContext('2d');
  if(!C2.captureStream||!window.MediaRecorder){$('liveI').textContent='Video aufnehmen geht in diesem Browser nicht.';return}
  videoLauf=true;btn.textContent='Nimmt auf … 10 s';const typ=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  const st=C2.captureStream(30),rec=new MediaRecorder(st,typ?{mimeType:typ,videoBitsPerSecond:8e6}:undefined),teile=[];rec.ondataavailable=e=>e.data.size&&teile.push(e.data);
  const altPos=cam.position.clone(),altZiel=ctl.target.clone();ctl.enabled=false;play=false;idx=0;sackt=0;
  // Renderer kurz auf 4:5 bringen, damit nichts verzerrt
  const w0=box.clientWidth,h0=box.clientHeight;R.setPixelRatio(1);R.setSize(1080,1350,false);cam.aspect=1080/1350;cam.updateProjectionMatrix();
  const N=PTS.length,dauer=10000,t0=performance.now();rec.start(250);
  await new Promise(ok=>{(function f(){const u=Math.min(1,(performance.now()-t0)/dauer);idx=Math.min(N-1,Math.floor(u*N*0.999));setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1);CLIP.constant=PTS[idx].z+ZB()+.5;
    const a=-1.2+u*1.4,d=1150;ctl.target.set(0,-120,90+u*70);cam.position.set(Math.cos(a)*d,Math.sin(a)*d-120,520+u*200);cam.lookAt(ctl.target);
    R.render(scene,cam);g2.drawImage(R.domElement,0,0,1080,1350);
    g2.fillStyle='rgba(255,255,255,.85)';g2.font='600 34px -apple-system,system-ui,sans-serif';g2.fillText('pof',48,1290);
    if(u<1)requestAnimationFrame(f);else setTimeout(ok,500)})()});
  rec.stop();await new Promise(r=>rec.onstop=r);
  R.setPixelRatio(Math.min(2,devicePixelRatio));resize();ctl.enabled=true;cam.position.copy(altPos);ctl.target.copy(altZiel);idx=0;
  const ext=(rec.mimeType||typ).includes('mp4')?'mp4':'webm',blob=new Blob(teile,{type:rec.mimeType||typ||'video/webm'}),name='pof_Roboterdruck.'+ext,file=new File([blob],name,{type:blob.type});
  btn.textContent='Video';videoLauf=false;
  if(!blob.size){$('liveI').textContent='Video war leer – bitte nochmal versuchen.';return}
  let ok=false;if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Roboterdruck'});ok=true}catch(e){}}
  if(!ok){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}
  $('liveI').textContent='Video fertig: 1080 × 1350 ('+ext.toUpperCase()+', '+(blob.size/1048576).toFixed(1)+' MB).'}

// --- Druck-Tagebuch: echte Ergebnisse kalibrieren die Fließgrenze des Tons
let TB=[];try{TB=JSON.parse(localStorage.getItem('pofTonTagebuch')||'[]')}catch(e){}
function tbZeig(){$('tbK').textContent=TB.length?`Kalibrierung: Ton ${KAL<1?'weicher':'fester'} als gedacht (× ${KAL.toFixed(2)}) · ${TB.length} Drucke`:'Noch keine Drucke eingetragen.';
  $('tbL').innerHTML=TB.slice(-6).reverse().map(t=>`<div style="padding:7px 0;border-top:1px solid var(--line)"><b>${new Date(t.ts).toLocaleDateString('de-DE')}</b> · ${t.form} · ${t.e==='stand'?'stand':t.e==='riss'?'Riss/Lücken':'sackte bei '+t.h+' mm'} <span style="color:var(--mute)">(vorhergesagt: ${t.vor?'Einsturz bei '+t.vor+' mm':'steht'})</span>${t.n?'<br><span style="color:var(--mute)">'+t.n.replace(/[<>]/g,'')+'</span>':''}</div>`).join('')}
function kalibrieren(){const f=TB.filter(t=>t.e==='sackte'&&t.h>0||t.e==='stand');if(!f.length)return;let k=1;
  f.forEach(t=>{if(t.e==='sackte'&&t.vor)k*=Math.pow(t.h/t.vor,.6);else if(t.e==='sackte'&&!t.vor)k*=.8;else if(t.e==='stand'&&t.vor)k*=1.15});
  KAL=Math.max(.3,Math.min(3,Math.pow(k,1/Math.max(1,f.length)) ));try{localStorage.setItem('pofTonKal',KAL)}catch(e){}physik()}
$('tbAdd').onclick=()=>{const e=$('tbE').value,h=+$('tbH').value||0;if(e==='sackte'&&!h){$('tbH').focus();return}
  TB.push({ts:Date.now(),e,h,n:$('tbN').value.trim(),form:(VSEL!=null&&VPRE[VSEL]?VPRE[VSEL][2]:'STL')+' · '+(Number($('lhS').value)||5)+' mm · '+S().sp+' mm/s · '+$('druck').value+' bar',vor:PH&&PH.fall?Math.round(PH.fall.z):0});
  try{localStorage.setItem('pofTonTagebuch',JSON.stringify(TB))}catch(x){}$('tbN').value='';$('tbH').value='';kalibrieren();tbZeig()};
tbZeig();
// Projektseite: eine Portfolio-Seite (1800×1013, wie die Architektur-Seiten) aus Ansicht + Druck-Tagebuch
$('tbProj').onclick=async()=>{const W=1800,H=1013,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#f4f3f0';g.fillRect(0,0,W,H);
  const gl=[...document.querySelectorAll('canvas')].find(x=>x.width>300&&x.height>200&&x!==c);
  if(gl){try{const r=Math.min(1000/gl.width,H/gl.height),w=gl.width*r,h=gl.height*r;g.drawImage(gl,W-w-40,(H-h)/2,w,h)}catch(e){}}
  const st=TB.length,ok=TB.filter(t=>t.e==='stand').length,fz=f=>{g.font=f};g.fillStyle='#111';fz('600 54px "Helvetica Neue",Arial');g.fillText('Robotic Clay Printing',70,130);
  fz('400 22px "Helvetica Neue",Arial');g.fillStyle='#666';g.fillText('Self-initiated research · 2026',70,170);
  const txt=['From the hands-on seminar to my own workflow: a browser slicer for a 6-axis robot,','a clay physics preview that predicts where a wall will slump, and a print diary','that calibrates the model after every real print.','',`${st} prints logged · ${ok} stood to full height · clay factor × ${KAL.toFixed(2)}`];
  g.fillStyle='#222';fz('400 24px "Helvetica Neue",Arial');txt.forEach((l,i)=>g.fillText(l,70,260+i*38));
  g.fillStyle='#999';fz('400 18px "Helvetica Neue",Arial');TB.slice(-8).reverse().forEach((t,i)=>g.fillText(new Date(t.ts).toLocaleDateString('en-GB')+'  '+String(t.form).slice(0,46)+'  '+(t.e==='stand'?'stood':t.e==='riss'?'cracks':'slumped at '+t.h+' mm'),70,520+i*30));
  g.fillStyle='#111';fz('600 18px "Helvetica Neue",Arial');g.fillText('studio pof',70,H-60);
  c.toBlob(async b=>{const f=new File([b],'pof_roboter_projekt.jpg',{type:'image/jpeg'});try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),900)},'image/jpeg',.92)};
// --- Für Grasshopper: Einstellungen (JSON) + Pfad (CSV) in einem Rutsch
$('ghExp').onclick=()=>{const st=S(),cfg={erstellt:new Date().toISOString(),quelle:'pof Roboter',roboter:{system:st.sys,ip:st.ip,werkzeug:st.tool,bewegung:st.mot},druck:{schicht_mm:Number($('lhS').value)||st.lh,tempo_mm_s:st.sp,duese_ueber_brett_mm:st.nh,brett_hoehe_mm:st.bh,brett_groesse_mm:st.bg,drehung_grad:st.rot,teil:st.part,spirale:$('spir').checked},ton:{luftdruck_bar:+$('druck').value,duese_mm:+$('dd').value,zustand:$('ton').value,pause_s:+$('pause').value,wulst_mm:PH?+PH.w.toFixed(2):null,kalibrierung:+KAL.toFixed(3)},punkte:PTS.length,
  anleitung:'In Grasshopper: „Read File“ auf pof_roboter_pfad.csv → „Text Split“ mit ; → „Construct Point“. Die Werte aus diesem JSON mit „jSwan“ oder „Read File“ + „Text Split“ in die Regler deines Robot_Script übernehmen.'};
  const dl=(name,txt,typ)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:typ}));a.download=name;document.body.appendChild(a);a.click();a.remove()};
  dl('pof_roboter_einstellungen.json',JSON.stringify(cfg,null,2),'application/json');
  setTimeout(()=>dl('pof_roboter_pfad.csv','x;y;z\n'+PTS.map(p=>p.x.toFixed(2)+';'+p.y.toFixed(2)+';'+p.z.toFixed(2)).join('\n'),'text/csv'),400)};

/* Wulst-Querschnitt: so sieht die Tonwurst im Schnitt aus (3 Schichten übereinander), live zu Druck, Düse, Ton, Tempo */
function wulst(){const cv=document.getElementById('wulst');if(!cv)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.clearRect(0,0,W,H);
  const dd=Number($('dd').value)||6,dr=Number($('druck').value)||3,lh=Number($('lhS').value)||5,sp=Number(S().sp)||40,ton=$('ton').value,soll=Number($('bw').value)||8;
  const weich={weich:1.18,mittel:1,fest:.86}[ton]||1;const fluss=dd*dd*(0.55+0.15*dr)*weich;           // grob: Querschnitt ~ Fluss / Tempo
  const flaeche=fluss*40/Math.max(8,sp)*1.6,b=Math.max(dd*.8,flaeche/(lh*.86)),h=lh,auf=Math.min(1,Math.max(0,(b-2)/b));
  const sc=Math.min((W-40)/(b*1.6),(H-30)/(h*3.6)),cx=W/2,y0=H-14;g.fillStyle='#8a5a3c';g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;
  for(let k=0;k<3;k++){const yy=y0-(k+.5)*h*sc;g.beginPath();g.ellipse(cx,yy,b*sc/2,h*sc*.62,0,0,Math.PI*2);g.globalAlpha=k===2?1:.82;g.fill();g.stroke()}g.globalAlpha=1;
  g.strokeStyle='#d2462f';g.setLineDash([6,4]);g.beginPath();g.moveTo(cx-soll*sc/2,8);g.lineTo(cx-soll*sc/2,H-6);g.moveTo(cx+soll*sc/2,8);g.lineTo(cx+soll*sc/2,H-6);g.stroke();g.setLineDash([]);
  const t=document.getElementById('wulstT');if(t)t.innerHTML='Wulst ≈ <b>'+b.toFixed(1).replace('.',',')+' mm</b> breit, '+h+' mm hoch<br>'+(Math.abs(b-soll)<1?'passt zur Wandbreite (rot gestrichelt)':b>soll?'dicker als die Wandbreite – Druck runter oder schneller fahren':'dünner als die Wandbreite – Druck hoch oder langsamer fahren')}
['dd','druck','ton','lhS','bw','sp'].forEach(id=>{const e=document.getElementById(id);if(e){e.addEventListener('input',()=>setTimeout(wulst,0));e.addEventListener('change',()=>setTimeout(wulst,0))}});setTimeout(wulst,300);
