// pof Roboter: STL-Slicer + 3D-Ansicht (Simulation und Live-Position vom Roboter über die Bridge)
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {mountDarstellung} from '../maker/kontext.js';
import * as P from './pruefung.js';
import {schnitt,detail} from './schnitt.js';
import {mountProtokoll} from './protokoll.js';
import {mountWulstfoto} from './wulstfoto.js';
const $=i=>document.getElementById(i);
/* Einstellungen: das Skript der Seite hält sie, hier nur lesen. Beim ersten Mal gelten die Grundwerte aus index.html */
const GRUND={lh:3,sp:9,sys:'ITE-UR5',rot:0,nh:3,bh:9,bg:250,mx:-528,my:-190,kopf:60,hind:25,sich:15,eimer:100,kd:70,kl:220,rest:10,f0:100,ba:1,bm:null};
const S=()=>{let a={};try{a=JSON.parse(localStorage.getItem('pofRobot')||'{}')}catch(e){}const s=Object.assign({},GRUND,a);if(a.ba==null&&a.bh>0)s.ba=0;return s};
const LAGE=()=>{const s=S();return P.lage([Number(s.mx)||0,Number(s.my)||0])};
const REACH={'ITE-UR10':1300,'ITE-UR5':850,'ITE-UR16e':900,'ITE-Staubli':1000,'ITE-Mill':1000,'Fraese':1000};
let videoLauf=false;
// --- Szene
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const box=$('view');const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(2,devicePixelRatio));box.appendChild(R.domElement);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.localClippingEnabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0b0b);
{const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture}
const cam=new THREE.PerspectiveCamera(38,1,5,30000);cam.up.set(0,0,1);
const ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*.495;
/* Grundansicht: Roboter links, Druck rechts, wie im Schnitt darunter. Schmale Fenster und hohe Drucke etwas weiter weg; wer selbst dreht, behält seine Ansicht */
let camFrei=false;ctl.addEventListener('start',()=>camFrei=true);
function ansicht(h=0){const a=box.clientWidth/Math.max(1,box.clientHeight),oben=Math.max(640,h?h+530:0),k=Math.max(1,Math.min(2.7,1.75/a),(oben+90)/780),z=60+oben*.27;camFrei=false;ctl.target.set(0,-225,z);cam.position.set(1050*k,-225-680*k,z+380*k)}ansicht();
const hemi=new THREE.HemisphereLight(0xffffff,0x2a2622,.55);scene.add(hemi);
const dl=new THREE.DirectionalLight(0xfff4e6,1.5);dl.position.set(900,-1300,2200);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-1400,right:1400,top:1400,bottom:-1400,near:100,far:6000});dl.shadow.bias=-.0004;scene.add(dl);
const grid=new THREE.GridHelper(1000,20,0x333333,0x1c1c1c);grid.rotation.x=Math.PI/2;grid.position.z=.3;grid.visible=false;scene.add(grid);
let reach=null;function drawReach(){if(reach)scene.remove(reach);const r=REACH[S().sys]||1000;const g=new THREE.RingGeometry(r-3,r,160),an=reach?reach.visible:true;reach=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xd2462f,side:2,transparent:true,opacity:.35}));reach.visible=an;reach.position.set(0,-LAGE().ab,1.2);scene.add(reach)}
drawReach();
// Umgebung: Tisch mit Druckbrett, Roboter auf dem Tisch; drei Räume
const env=new THREE.Group();scene.add(env);
const M=(c,r=.8,m=0,x)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},x||{}));
const bx=(w,d,h,x,y,z,mat,par)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(par||env).add(o);return o};
function holzTex(c1,c2){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle=c1;g.fillRect(0,0,512,512);
  for(let i=0;i<90;i++){g.strokeStyle=c2;g.globalAlpha=.05+Math.random()*.08;g.lineWidth=1+Math.random()*3;g.beginPath();const y=Math.random()*512;g.moveTo(0,y);for(let x=0;x<=512;x+=32)g.lineTo(x,y+Math.sin(x/60+i)*6);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
let brett=null,unterbau=null,leisten=[];
/* Tisch wie im Institut: Alu-Profile außen, schwarze Matte, Holzleisten am hinteren Rand. Tiefe richtet sich nach dem Abstand zum Sockel */
function baueTisch(){const ab=LAGE().ab,y0=-ab-190,y1=270,W=940,D=y1-y0,my=(y0+y1)/2,alu=M(0xb9bdc1,.38,.75),fuss=M(0x8f9397,.45,.7);
  bx(W-120,D-120,30,0,my,-15,M(0x2b2d2f,.95));
  for(const x of[-1,1])bx(60,D,45,x*(W/2-30),my,-22,alu);for(const y of[y0+30,y1-30])bx(W-120,60,45,0,y,-22,alu);
  for(const sx of[-1,1])for(const sy of[y0+40,y1-40])bx(80,80,750,sx*(W/2-45),sy,-420,fuss);for(const sy of[y0+40,y1-40])bx(W-180,40,60,0,sy,-690,fuss);
  brett=bx(1,1,1,0,0,0,M(0xb08a5a,.75,0,{map:holzTex('#b48d5c','#6e4f2c')}));unterbau=bx(1,1,1,0,0,0,M(0x5a5d60,.8,.1));
  leisten=[0,1].map(()=>bx(1,1,1,0,0,0,M(0xb58b57,.85)));brettHoehe();armRot=null}
/* Brett liegt AUF dem Tisch. bh = Oberkante über dem Tisch; was höher ist als eine 18er Platte, ist Unterbau */
function ZB(){return Math.max(0,Number(S().bh)||0)}
function ND(){return Math.max(0,Number(S().nh)||0)}
function brettHoehe(){if(!brett)return;const s=S(),bg=Number(s.bg)||250,z=ZB(),d=Math.min(18,Math.max(z,1)),h=Math.max(1,Number(s.hind)||1);
  brett.scale.set(bg,bg,d);brett.position.z=Math.max(z-d/2,d/2)+.05;unterbau.visible=z-d>.5;unterbau.scale.set(bg*.8,bg*.8,Math.max(1,z-d));unterbau.position.z=(z-d)/2+.02;
  leisten[0].scale.set(bg+90,26,h);leisten[0].position.set(0,bg/2+20,h/2+.05);leisten[1].scale.set(26,bg+66,h);leisten[1].position.set(bg/2+32,0,h/2+.05);
  try{if(model)model.position.z=z}catch(e){}}
const RAUM={
 studio:{n:'Studio',bau(){scene.background=new THREE.Color(0x0b0b0b);const f=new THREE.Mesh(new THREE.CircleGeometry(5000,64),M(0x141414,.95));f.position.z=-800;f.receiveShadow=true;env.add(f);hemi.intensity=.55}},
 werkstatt:{n:'Werkstatt',bau(){scene.background=new THREE.Color(0x1d1c1a);
   const beton=document.createElement('canvas');beton.width=beton.height=256;const g=beton.getContext('2d');g.fillStyle='#77746e';g.fillRect(0,0,256,256);for(let i=0;i<4000;i++){g.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},${Math.random()<.5?0:255},.035)`;g.fillRect(Math.random()*256,Math.random()*256,2,2)}
   const t=new THREE.CanvasTexture(beton);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,10);t.colorSpace=THREE.SRGBColorSpace;
   const f=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),M(0xffffff,.9,0,{map:t}));f.position.z=-800;f.receiveShadow=true;env.add(f);
   const w=new THREE.Mesh(new THREE.PlaneGeometry(9000,3600),M(0xe8e4dc,.95));w.rotation.x=Math.PI/2;w.position.set(0,1300,1000);w.receiveShadow=true;env.add(w);
   const w2=new THREE.Mesh(new THREE.PlaneGeometry(9000,3600),w.material);w2.rotation.set(Math.PI/2,Math.PI/2,0);w2.position.set(-2300,-3200,1000);w2.receiveShadow=true;env.add(w2);
   for(let i=0;i<3;i++)bx(1800,400,30,-300,1100,200+i*450,M(0x8a6a48,.8));for(const x of[-1180,580])bx(40,400,1500,x,1100,-50,M(0x333333,.6,.6));
   for(let i=0;i<5;i++){const s=bx(260,200,140,-900+i*300,1100,285+(i%2)*450,M(0x9b7b5a,.95));s.rotation.z=(Math.random()-.5)*.2}
   for(let i=0;i<4;i++){const v=new THREE.Mesh(new THREE.CylinderGeometry(70,90,180+i*40,40),M(0xb76e4e,.9));v.rotation.x=Math.PI/2;v.position.set(-700+i*260,1100,(180+i*40)/2+660+15);v.castShadow=true;env.add(v)}
   bx(700,500,40,1500,300,-420,M(0x555555,.6,.5));for(let i=0;i<3;i++)bx(300,260,180,1400+(i%2)*80,300,-310+i*185,M(0x6d6a63,.95));
   hemi.intensity=.7}},
 halle:{n:'Uni-Halle',bau(){scene.background=new THREE.Color(0xa9adb1);scene.fog=new THREE.Fog(0xa9adb1,4000,14000);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000),M(0x9a9893,.85));f.position.z=-800;f.receiveShadow=true;env.add(f);
   for(let i=-3;i<=3;i++){const s=bx(300,300,7000,i*3200,4200,2700,M(0x3d4a5a,.5,.6));const s2=bx(300,300,7000,i*3200,-6000,2700,M(0x3d4a5a,.5,.6))}
   for(let i=-3;i<=3;i++)bx(200,10200,400,i*3200,-900,6000,M(0x3d4a5a,.5,.6));
   const gelb=M(0xf2c633,.6);for(let i=-6;i<=6;i++){const st=bx(1200,80,2,i*1600,-1400,-798,gelb)}
   hemi.intensity=1.0}}};
let raum='studio';try{raum=localStorage.getItem('pofRobRaum')||'studio'}catch(e){}if(!RAUM[raum])raum='studio';
function setRaum(k){raum=k;env.clear();scene.fog=null;RAUM[k].bau();baueTisch();try{localStorage.setItem('pofRobRaum',k)}catch(e){}umgBar()}
/* Roboter: UR-Arm mit echter Kinematik (P.arm), Werkzeug wie am Institut: Flansch waagerecht, roter Halter, Förderschnecke senkrecht mit Motor oben,
   Kartusche 47° geneigt. Alle Lagen kommen aus pruefung.js, dieselben Zahlen wie in der Prüfung und im Schnitt. */
const aluT=(()=>{const c=document.createElement('canvas');c.width=256;c.height=8;const g=c.getContext('2d');for(let x=0;x<256;x++){const v=200+Math.random()*30|0;g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(x,0,1,8)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const mRohr=new THREE.MeshPhysicalMaterial({color:0xd3d6d8,roughness:.32,metalness:.9,roughnessMap:aluT,clearcoat:.2,clearcoatRoughness:.4}),
      mGrau=new THREE.MeshStandardMaterial({color:0x73787c,roughness:.55,metalness:.15}),mB=new THREE.MeshStandardMaterial({color:0x2b2d30,roughness:.45,metalness:.35}),
      mD=new THREE.MeshStandardMaterial({color:0x9ea2a6,roughness:.35,metalness:.85}),mBlau=new THREE.MeshPhysicalMaterial({color:0x8fb7cd,roughness:.35,metalness:0,clearcoat:.5}),
      mRot=new THREE.MeshStandardMaterial({color:0xc22a1e,roughness:.5,metalness:.05}),mSt=new THREE.MeshStandardMaterial({color:0xb4b7ba,roughness:.3,metalness:.9});
const armMat=[mRohr,mGrau,mBlau],kopfMat=[mSt,mRot];
const rob=new THREE.Group();scene.add(rob);
/* Zylinder und Kapsel zwischen zwei Punkten */
const zwischen=(o,a,b)=>{const A=new THREE.Vector3(...a),C=new THREE.Vector3(...b);o.position.copy(A).add(C).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),C.sub(A).normalize());o.castShadow=o.receiveShadow=true;return o};
const weit=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const zyl=(a,b,r1,m,r2=r1,seg=48)=>zwischen(new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,weit(a,b),seg),m),a,b);
/* Gelenkgehäuse längs der Achse z, blauer Deckel an einem Ende (t = +1 oben, −1 unten) */
const gelenk=(par,z0,z1,r,t)=>{par.add(zyl([0,0,z0],[0,0,z1],r,mGrau));const zk=t>0?z1:z0,d=new THREE.Mesh(new THREE.SphereGeometry(r*.985,40,16,0,Math.PI*2,0,Math.PI/2),mBlau);
  d.scale.y=.34;d.rotation.x=t>0?Math.PI/2:-Math.PI/2;d.position.z=zk;d.castShadow=true;par.add(d,zyl([0,0,zk-t*7],[0,0,zk],r*1.012,mB))};
let GL=[],armSys='';
function buildRobot(){const sys=P.UR[S().sys]?S().sys:'ITE-UR5';armSys=sys;rob.clear();const u=P.UR[sys],[r1,r2,r3,r4]=u.r,o=u.quer[0],w=u.quer[0]+u.quer[1],d=u.d;
  GL=Array.from({length:7},()=>{const g=new THREE.Group();g.matrixAutoUpdate=false;rob.add(g);return g});const[g0,g1,g2,g3,g4,g5,g6]=GL,a2=-u.a[1],a3=-u.a[2];
  g0.add(zyl([0,0,-P.SOCKEL],[0,0,0],r1+24,mD),zyl([0,0,0],[0,0,12],r1+4,mD),zyl([0,0,12],[0,0,d[0]*.7],r1*.84,mGrau),zyl([0,0,d[0]*.7],[0,0,d[0]*.7+6],r1*.86,mB));
  gelenk(g1,-r2*1.05,o-r2*.98,r2,-1);g1.add(zyl([0,-d[0]*.3,0],[0,0,0],r1*.82,mGrau));                              // Schulter
  const s2=new THREE.Group();s2.position.x=a2;g2.add(s2);gelenk(s2,o-r2*.97,o+r2*1.02,r2,1);                        // Oberarm
  g2.add(zyl([a2-r2*.7,0,o],[r2*.7,0,o],r2*.74,mRohr),zyl([a2-r2*.95,0,o],[a2-r2*.8,0,o],r2*.77,mB),zyl([r2*.8,0,o],[r2*.95,0,o],r2*.77,mB));
  gelenk(g2,o-r2*.94,o+r2*.98,r2*.94,1);                                                                            // Ellbogen
  const s3=new THREE.Group();s3.position.x=a3;g3.add(s3);gelenk(s3,w-r3*.95,o-r2*.95,r3,-1);
  g3.add(zyl([a3-r3*.7,0,w],[r3*.7,0,w],r3*.78,mRohr),zyl([a3-r3*1.05,0,w],[a3-r3*.88,0,w],r3*.81,mB),zyl([r3*.88,0,w],[r3*1.05,0,w],r3*.81,mB));
  gelenk(g3,w-r4*1.1,d[3]-r4*.9,r4*1.06,-1);gelenk(g4,-r4*1.15,d[4]-r4*.9,r4,-1);gelenk(g5,-r4*1.15,d[5]-16,r4,-1);  // Handgelenk 1 bis 3
  g6.add(zyl([0,0,-16],[0,0,0],r4*.86,mD))}
const toolG=new THREE.Group();scene.add(toolG);
{const T=P.KOPF.teile.reduce((o,t)=>(o[t.n]=t,o),{}),k=T['Kartusche'],h=T['Hals'],an=t=>k.a.map((v,i)=>v+(k.b[i]-v)*t);
 const glas=new THREE.MeshPhysicalMaterial({color:0xe9ecee,roughness:.16,metalness:0,transparent:true,opacity:.3,depthWrite:false,clearcoat:.8}),gruen=new THREE.MeshStandardMaterial({color:0xc6d79a,roughness:.5});
 toolG.add(zyl([0,0,0],[0,0,28],3,gruen,4.4,24),zyl([0,0,28],[0,0,44],9,mB),zyl([0,0,44],[0,0,58],12,mSt,12,6),zyl([0,0,58],[0,0,72],14,mSt,12,6),zyl([0,0,72],[0,0,178],17,mSt),zyl([0,0,178],[0,0,184],27,mSt),zyl([0,0,184],[0,0,224],9,mD));
 for(let i=0;i<4;i++){const w=Math.PI/4+i*Math.PI/2,x=20*Math.cos(w),y=20*Math.sin(w);toolG.add(zyl([x,y,184],[x,y,224],3,mSt,3,12))}
 bx(57,57,14,0,0,231,mSt,toolG);bx(57,57,36,0,0,256,mB,toolG);bx(57,57,14,0,0,281,mSt,toolG);                        // Schrittmotor
 toolG.add(zyl(h.a,h.b,14,mSt,26),zyl(k.a,an(.1),51,mSt),zyl(an(.9),k.b,51,mSt));                                   // Hals, Deckel der Kartusche
 const rohr=zyl(an(.1),an(.9),47,glas);rohr.castShadow=false;rohr.renderOrder=3;const ton=zyl(an(.1),an(.9),41,M(0x9a6448,.9));toolG.add(rohr,ton);toolG.userData.ton={o:ton,a:an(.1),b:an(.9)};
 toolG.add(zyl(k.b,an(1.1),9,mSt,9,6),zyl(an(1.1),an(1.17),6,new THREE.MeshStandardMaterial({color:0x2a50b8,roughness:.4}),6,20));
 const s0=new THREE.Vector3(...an(1.17)),s1=new THREE.Vector3(...an(1.42)),sch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s0,s1,s1.clone().add(new THREE.Vector3(70,10,-5)),s1.clone().add(new THREE.Vector3(120,-20,-150))]),40,4,10),mB);sch.castShadow=true;toolG.add(sch); // Druckluft
 const f=P.KOPF.flansch;toolG.add(zyl([f[0]-16,f[1],f[2]],[f[0],f[1],f[2]],39,mRot));const arm=bx(78,26,50,24,32,110,mRot,toolG);arm.rotation.z=Math.PI/3.3;bx(40,42,48,2,4,112,mRot,toolG)}
/* Ton in der Kartusche, 0..1: läuft nach unten zur Schnecke leer */
function setTon(v){const t=toolG.userData.ton;v=Math.max(.004,Math.min(1,v));t.o.scale.y=v;t.o.position.set(...t.a.map((x,i)=>x+(t.b[i]-x)*v/2))}
const nozzle=toolG; // Kompatibilität
const RUHE={x:0,y:0,z:200};let tL=0;
let armOk=true,armRot=null,PR=null,KA=null,SN=null,bereit=false,tLauf=0,letzt='',PROT=null,WF=null,EICH=null;try{EICH=JSON.parse(localStorage.getItem('pofTonFluss')||'null')}catch(e){} // Eichung aus dem Wulst-Foto: Faktor auf den Tonfluss
/* p = Punkt der Bahn (Mitte des Drucks 0|0, z ab Brett). absolut = z über dem Tisch, so wie der Roboter sie meldet */
function setNozzle(p,absolut){const L=LAGE(),z=absolut?p.z:p.z+ZB()+ND();toolG.position.set(p.x,p.y,z);toolG.rotation.z=L.w+P.GIER;
  rob.position.set(0,-L.ab,P.SOCKEL);rob.rotation.z=L.w;const[rx,ry]=L.zuRob(p.x,p.y),A=P.arm(armSys,rx,ry,z);armOk=!!(A&&A.ok);
  if(armOk)P.vorwaerts(P.UR[armSys],A.q).forEach((m,i)=>{GL[i].matrix.set(...m);GL[i].matrixWorldNeedsUpdate=true});faerbArm()}
/* Rot, was laut Prüfung trifft: Arm (Reichweite), Kopf oder Düse, Brett */
function faerbArm(){const b=(...ids)=>!!(PR&&PR.zeilen.some(z=>ids.includes(z.id)&&z.st==='bad')),v=[!armOk||b('arm'),b('kopf','duese'),b('brett','hoehe')],k=v.join();if(k===armRot)return;armRot=k;
  const rot=(m,an)=>{if(!m.emissive)return;/* „Technisch“ und „S/W“ tauschen das Material, dort leuchtet nichts */m.emissive.setHex(an?0xc8281a:0);m.emissiveIntensity=.65};armMat.forEach(m=>rot(m,v[0]));kopfMat.forEach(m=>rot(m,v[1]));if(brett)rot(brett.material,v[2])}
function umgBar(){const u=$('umg');if(!u)return;u.innerHTML=Object.entries(RAUM).map(([k,v])=>`<button data-r="${k}" class="${k===raum?'on':''}">${v.n}</button>`).join('')+'<span class="sep"></span><button data-t="bahn" class="'+(zeigBahn?'on':'')+'">Bahn</button><button data-t="reich" class="'+(reach&&reach.visible?'on':'')+'">Reichweite</button><button data-t="fit">Ansicht zurück</button><button data-t="video">Video</button>'}
let zeigBahn=false;try{zeigBahn=localStorage.getItem('pofRobBahn')==='1'}catch(e){}
$('umg')&&($('umg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.r){setRaum(b.dataset.r);return}
  if(b.dataset.t==='bahn'){zeigBahn=!zeigBahn;try{localStorage.setItem('pofRobBahn',zeigBahn?'1':'0')}catch(x){}if(pathLine)pathLine.visible=zeigBahn;if(donePath)donePath.visible=zeigBahn}
  if(b.dataset.t==='reich'&&reach)reach.visible=!reach.visible;
  if(b.dataset.t==='video'){video(b);return}
  if(b.dataset.t==='fit')ansicht(PR?PR.H:0);umgBar()});
setRaum(raum);
mountDarstellung(THREE,{scene,stage:box,bar:$('umgD'),key:'roboter'});
buildRobot();
window.addEventListener('storage',e=>{if(e.key&&e.key!=='pofRobot')return;neuLage()});
let model=null,pathLine=null,donePath=null,PTS=[],play=false,idx=0,live=false,trail=[];
function resize(){const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);const q=w/h/(cam.aspect||1);cam.aspect=w/h;cam.updateProjectionMatrix();if(!camFrei&&(q>1.15||q<.87))ansicht(PR?PR.H:0)}
new ResizeObserver(resize).observe(box);resize();
setNozzle({x:0,y:0,z:200});
// --- STL laden
const loader=new STLLoader();let GEO=null;
$('stl').onchange=e=>{const f=e.target.files[0];if(!f)return;$('slInfo').textContent='Lade '+f.name+' …';const rd=new FileReader();rd.onload=()=>{try{GEO=loader.parse(rd.result);GEO.computeBoundingBox();const b=GEO.boundingBox;GEO.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,-b.min.z);GEO.computeBoundingBox();showModel();slice()}catch(err){$('slInfo').textContent='Die Datei konnte nicht gelesen werden: '+err.message}};rd.readAsArrayBuffer(f)};
const CLIP=new THREE.Plane(new THREE.Vector3(0,0,-1),1e6);
function showModel(){if(model)scene.remove(model);GEO.computeVertexNormals();model=new THREE.Mesh(GEO,new THREE.MeshStandardMaterial({color:0xa86e4f,roughness:.92,metalness:0,clippingPlanes:[CLIP],side:THREE.DoubleSide}));model.castShadow=model.receiveShadow=true;model.position.z=ZB();scene.add(model);const s=GEO.boundingBox.getSize(new THREE.Vector3());$('dim').textContent=`${s.x.toFixed(0)} × ${s.y.toFixed(0)} × ${s.z.toFixed(0)} mm`}
// --- Schneiden: Schnitt je Schicht, längste Kontur = Außenwand (Tondruck druckt eine Wand)
function sliceAt(pos,z0){const z=z0+.00037,A=pos.array,segs=[];for(let o=0;o+8<A.length;o+=9){const u=A[o+2]>z,v=A[o+5]>z,w=A[o+8]>z;if(u===v&&v===w)continue;const pts=[];for(let k=0;k<3;k++){const a=o+3*k,b=o+3*((k+1)%3),za=A[a+2],zb=A[b+2];if((za>z)===(zb>z))continue;const t=(z-za)/(zb-za);pts.push([A[a]+t*(A[b]-A[a]),A[a+1]+t*(A[b+1]-A[a+1])])}if(pts.length===2)segs.push(pts)}
 const key=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100);const adj=new Map();segs.forEach((s,i)=>{for(const p of s){const k=key(p);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(i)}});
 const used=new Uint8Array(segs.length);const loops=[];
 for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;const loop=[segs[i][0],segs[i][1]];let cur=segs[i][1];for(let g=0;g<segs.length;g++){const c=(adj.get(key(cur))||[]).find(j=>!used[j]);if(c===undefined)break;used[c]=1;const s=segs[c];const nx=key(s[0])===key(cur)?s[1]:s[0];loop.push(nx);cur=nx}loops.push(loop)}
 const len=l=>l.reduce((a,p,i)=>i?a+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0);return loops.sort((a,b)=>len(b)-len(a))}
function resample(l,step){const out=[l[0]];let acc=0;for(let i=1;i<l.length;i++){const d=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);acc+=d;if(acc>=step){out.push(l[i]);acc=0}}return out}
function slice(){if(!GEO)return;const st=S();const lh=Math.max(.5,Number($('lhS').value)||st.lh);const all=$('alle').checked,spiral=$('spir').checked,rot=(st.rot||0)*Math.PI/180;
 const pos=GEO.attributes.position;const H=GEO.boundingBox.max.z;PTS=[];let layers=0,len=0;const t0=performance.now();
 for(let z=lh/2;z<H;z+=lh){let loops=sliceAt(pos,z).filter(l=>l.length>3);if(!loops.length)continue;if(!all)loops=[loops[0]];layers++;
  for(const l0 of loops){let l=resample(l0,2);
   // Start nahe am letzten Punkt
   if(PTS.length){const q=PTS[PTS.length-1];let bi=0,bd=1e18;l.forEach((p,i)=>{const d=(p[0]-q.x)**2+(p[1]-q.y)**2;if(d<bd){bd=d;bi=i}});l=l.slice(bi).concat(l.slice(0,bi))}
   l.push(l[0]);
   l.forEach((p,i)=>{const x=p[0]*Math.cos(rot)-p[1]*Math.sin(rot),y=p[0]*Math.sin(rot)+p[1]*Math.cos(rot);const zz=spiral&&!all?z-lh/2+lh*i/(l.length-1):z;const P={x,y,z:zz,s:layers-1};if(PTS.length){const q=PTS[PTS.length-1];len+=Math.hypot(P.x-q.x,P.y-q.y,P.z-q.z)}PTS.push(P)})}}
 /* boden = Unterkante der Wulst an jedem Punkt: Spirale so wie sie ist, Ebenen eine halbe Schicht tiefer (dort wurde geschnitten) */
 BODEN=spiral&&!all?PTS:PTS.map(p=>({x:p.x,y:p.y,z:Math.max(0,p.z-lh/2),s:p.s}));LH=lh;
 drawPath();const sp=Number(st.sp)||9;const min=len/sp/60;WEG=len;const vol=len*lh*TW()/1e6,zeit=m=>m>=60?Math.floor(Math.round(m)/60)+' h '+Math.round(m)%60+' min':Math.max(1,Math.round(m))+' min',dauer=zeit(min)+(bereit&&ZF&&Math.abs(ZF-1)>.1?', echt eher '+zeit(min*ZF):'');
 $('slInfo').innerHTML=`${layers} Schichten · ${PTS.length.toLocaleString('de-DE')} Punkte · Weg ${de(len/1000,1)} m · Druckzeit ca. ${dauer} bei ${de(sp,1)} mm/s · Ton ca. ${de(vol,2)} l${PTS.length>1800?' · <b style="color:var(--amber)">über 1800 Punkte: in Teilen senden (Teil Nr.)</b>':''} <small style="color:var(--faint)">(${Math.round(performance.now()-t0)} ms)</small>`;
 {const e=$('estR');if(e)e.textContent=`· ca. ${dauer} · Ton ${de(vol,2)} l`}
 const rw=REACH[st.sys]||1000,La=LAGE();let far=0;for(const p of PTS){const d=Math.hypot(p.x,p.y+La.ab);if(d>far)far=d}$('reachW').hidden=!(far>rw);$('reachW').textContent=`Achtung: Teile des Drucks liegen ${Math.round(far)} mm vom Roboter-Sockel entfernt, Reichweite ${st.sys} ca. ${rw} mm.`;
 idx=0;if(PTS.length&&!live)$('liveI').textContent='Abspielen zeigt jede Schicht. Mit Bridge siehst du hier live, wo die Düse steht (grüne Spur).';$('exp').disabled=!PTS.length;$('ghExp')&&($('ghExp').disabled=!PTS.length);$('playB').disabled=!PTS.length;halt=0;gehalten=-1;if(!live){play=false;$('playB').textContent='Abspielen';$('mode').textContent='Bereit'}pruefe();if(!live)setNozzle(stelle());if(!camFrei&&PR)ansicht(PR.H)}
const de=(x,n=0)=>(Math.round(x*10**n)/10**n+0).toLocaleString('de-DE',{maximumFractionDigits:n}),BW=()=>Math.max(1,Number($('bw').value)||5);
/* Tonbreite für die Menge: ist die gerechnete Wulst dicker als die Wandbreite, geht auch mehr Ton durch */
const wJetzt=()=>P.breite(P.fluss(+$('druck').value,+$('dd').value,$('ton').value,EICH?EICH.f:1),Number(S().sp)||9,Math.max(.5,Number($('lhS').value)||3)),TW=()=>Math.max(BW(),wJetzt());
let BODEN=[],LH=3,WEG=0;const hoechst=()=>{let h=1;for(const p of PTS)if(p.z>h)h=p.z;return h};
/* Schichtfarben + Absack-Warnung: jede Schicht abwechselnd hell/dunkel (Ton-Töne), ab der Einsturz-Schicht rot, zwei Schichten davor orange */
let FALLZ=null;function faerben(fz,lh){FALLZ=fz;if(!pathLine)return;const a=pathLine.geometry.getAttribute('color');if(!a)return;const L=Math.max(1,lh||+($('lhS')&&$('lhS').value)||5),H=hoechst();
  PTS.forEach((p,i)=>{const k=Math.floor(p.z/L),t=p.z/H,hell=k%2?0.82:1;let r=(.55+.35*t)*hell,g=(.38+.2*t)*hell,b=.27*hell;
    if(fz!=null&&p.z>=fz){r=1;g=.25;b=.25}else if(fz!=null&&p.z>=fz-2*L){r=1;g=.6;b=.2}a.setXYZ(i,r,g,b)});a.needsUpdate=true;pathLine.material.opacity=fz!=null?.75:.45}
function drawPath(){if(pathLine)scene.remove(pathLine);if(donePath)scene.remove(donePath);const g=new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z)));const c=new Float32Array(PTS.length*3);const H=hoechst();PTS.forEach((p,i)=>{const t=p.z/H;c[3*i]=.35+.5*t;c[3*i+1]=.3+.25*t;c[3*i+2]=.25});g.setAttribute('color',new THREE.BufferAttribute(c,3));pathLine=new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.35}));scene.add(pathLine);
 donePath=new THREE.Line(new THREE.BufferGeometry().setFromPoints(PTS.map(p=>new THREE.Vector3(p.x,p.y,p.z))),new THREE.LineBasicMaterial({color:0xffb27a}));donePath.geometry.setDrawRange(0,0);scene.add(donePath);pathLine.visible=donePath.visible=zeigBahn;pathLine.position.z=donePath.position.z=ZB()+ND();try{faerben(FALLZ)}catch(e){}}
['lhS','alle','spir','bw'].forEach(id=>$(id).addEventListener('change',slice));
$('lhS').value=S().lh;
/* Schichthöhe steht an zwei Stellen: beide laufen immer gleich */
$('lhS').addEventListener('input',()=>{const v=Number($('lhS').value);if(v>=.5&&v<=15)robSetz({lh:v})});$('lh').addEventListener('input',()=>{$('lhS').value=$('lh').value;clearTimeout(window.__lt);window.__lt=setTimeout(slice,250)});
// --- Simulation abspielen
$('playB').onclick=()=>{play=!play;live=false;$('playB').textContent=play?'Pause':'Abspielen';$('mode').textContent=play?'Simulation':'Bereit'};
$('speed').oninput=()=>{$('vSpeed').textContent=$('speed').value+'×'};
$('exp').onclick=()=>{const st=S();const lines=['x;y;z  (mm, Druckmitte = 0;0, Schichthöhe '+($('lhS').value)+' mm, Drehung '+(st.rot||0)+'°)'].concat(PTS.map(p=>p.x.toFixed(2)+';'+p.y.toFixed(2)+';'+p.z.toFixed(2)));const b=new Blob([lines.join('\n')],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(($('stl').files[0]||{}).name||'druck').replace(/\.stl$/i,'')+'_pfad.csv';a.click()};
// --- Live: Position vom Roboter (Bridge liest nur)
let lastLive=0,POSE=null;async function poll(){if(document.hidden)return;try{const ip=S().ip||'192.168.1.201';const c=new AbortController();setTimeout(()=>c.abort(),2500);const r=await fetch('http://127.0.0.1:8787/pose?ip='+encodeURIComponent(ip),{signal:c.signal});const j=await r.json();if(j.ok){live=true;play=false;$('playB').textContent='Abspielen';const[sx,sy]=LAGE().zuSeite(j.x,j.y),p={x:sx,y:sy,z:j.z};POSE={x:j.x,y:j.y,z:j.z,t:Date.now()};setNozzle(p,true);if(SN)SN.lauf({x:p.x,y:p.y,z:p.z-ZB()-ND()},1,null);trail.push(new THREE.Vector3(p.x,p.y,p.z));if(trail.length>4000)trail.shift();drawTrail();$('mode').textContent='Live vom Roboter';$('liveI').textContent=`Düse x ${de(p.x)} · y ${de(p.y)} · z ${de(p.z,1)} mm über dem Tisch${j.state?' · '+j.state:''}`;lastLive=Date.now();hoeheText()}else throw 0}catch(e){if(live&&Date.now()-lastLive>5000){live=false;$('mode').textContent='Bereit';setNozzle(stelle());letzt='';$('liveI').textContent='Kein Live-Signal: Bridge aus oder Roboter nicht verbunden.';POSE=null;hoeheText()}}}
let trailL=null;function drawTrail(){if(trailL)scene.remove(trailL);trailL=new THREE.Line(new THREE.BufferGeometry().setFromPoints(trail),new THREE.LineBasicMaterial({color:0x3fd68a}));scene.add(trailL)}
setInterval(poll,500);
/* Beim Nachfüllen steht die Simulation kurz still und die Kartusche läuft wieder voll */
let halt=0,gehalten=-1;
function loop(){requestAnimationFrame(loop);if(videoLauf){R.render(scene,cam);return}ctl.update();if(PTS.length&&(play||idx>0)&&PTS[idx])CLIP.constant=(BODEN[idx]||PTS[idx]).z+ZB()+LH;else CLIP.constant=ruhe().fertig===0?ZB()+LH:GEO&&PTS.length&&!$('alle').checked?ZB()+GEO.boundingBox.max.z-.6:1e6; // fertig: oben offen, gedruckt wird nur die Wand
  if(play&&PTS.length){const alt=idx,ziel=Math.min(PTS.length-1,idx+Number($('speed').value)),w=KA&&KA.N.wechsel.find((w,i)=>i>gehalten&&w.punkt>alt&&w.punkt<=ziel);
    if(halt){halt=Math.max(0,halt-1);if(!halt)$('mode').textContent='Simulation'}
    else if(w){idx=w.punkt;gehalten=KA.N.wechsel.indexOf(w);halt=70;$('mode').textContent='Kartusche wechseln';$('liveI').textContent=`Schicht ${w.nachSchicht} ist fertig, ${de(w.hoehe)} mm hoch. Der Rest reicht nicht für die nächste.`}
    else{idx=ziel;$('liveI').textContent=`Schicht ${PTS[idx].s+1} von ${PTS[PTS.length-1].s+1} · Höhe ${de(PTS[idx].z,1)} mm`}
    setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1);$('prog').value=idx/(PTS.length-1)*100;if(idx>=PTS.length-1){play=false;$('playB').textContent='Nochmal';$('mode').textContent='Fertig';idx=0;gehalten=-1;setNozzle(stelle())}}
  mitlauf();R.render(scene,cam)}
$('prog').oninput=()=>{if(!PTS.length)return;idx=Math.round($('prog').value/100*(PTS.length-1));halt=0;gehalten=KA?KA.N.wechsel.filter(w=>w.punkt<=idx).length-1:-1;setNozzle(PTS[idx]);donePath.geometry.setDrawRange(0,idx+1)};
loop();
// --- Vasen aus dem Maker Space direkt als Druckform (ohne STL)
const VPRE=[['bauch','rippe','Bauch · Rippe'],['zylinder','kapsel','Zylinder · Kapsel'],['tulpe','schuppe','Tulpe · Schuppe'],['flasche','glatt','Flasche'],['kegel','stachel','Kegel · Stacheln']];
/* Testkörper zum Nachrechnen: eigene Schlüssel, damit gespeicherte Nummern im Verlauf gültig bleiben */
VPRE.rohr=['rohr','glatt','Rohr'];VPRE.wellrohr=['rohr','rippe','Rohr gerippt'];VPRE.trichter=['trichter','glatt','Trichter'];
let VSEL=null;
function vaseGeo(form,muster,H,Dd){const r0=Dd/2,r1=Dd*0.38,cols=18,tiefe=Math.max(2,Dd*0.02);
  const prof=f=>{if(form==='rohr')return r0;if(form==='trichter')return r0*(.55+.45*f);if(form==='zylinder')return r0+(r1-r0)*f*0.3;if(form==='kegel')return r0+(r1-r0)*f;if(form==='tulpe')return r0*0.85+(r1-r0*0.85)*f+r0*0.22*Math.sin(Math.PI*Math.min(1,f*1.15));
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
  GEO=vaseGeo(form,mus,H,Dd);GEO.computeBoundingBox();showModel();slice();$('slInfo').insertAdjacentHTML('afterbegin','<b style="color:var(--ink)">'+name+'</b> · ');
  [...$('vpre').children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(k)))}
$('vpre').innerHTML=['rohr','wellrohr','trichter'].map(k=>`<button data-v="${k}">${VPRE[k][2]}</button>`).join('')+VPRE.map((v,i)=>`<button data-v="${i}">${v[2]}</button>`).join('')+'<button data-v="last">Meine letzte Form</button>';
$('vpre').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;if(b.dataset.v==='last'){try{const v=JSON.parse(localStorage.getItem('pofVase3')||'null');if(!v)throw 0;
  let k=VPRE.findIndex(x=>x[0]===v.form&&x[1]===v.muster);if(k<0){VPRE.push([v.form,v.muster,'Meine Vase']);k=VPRE.length-1}$('vh').value=Math.max(80,Math.min(600,v.h*1.5));$('vd').value=Math.max(60,Math.min(400,v.d*1.5));useVase(k)}catch(x){$('slInfo').textContent='Noch keine Form im Maker Space gebaut.'}return}useVase(/^\d+$/.test(b.dataset.v)?+b.dataset.v:b.dataset.v)};
['vh','vd'].forEach(id=>$(id).addEventListener('input',()=>{$('vH').textContent=$('vh').value+' mm';$('vD').textContent=$('vd').value+' mm';clearTimeout(window.__vt);window.__vt=setTimeout(()=>{if(VSEL!=null)useVase(VSEL)},250)}));
window.__robSet=setNozzle;

// --- Gleiche Seite: Roboter-Typ und Brett-Höhe sofort zeigen
function ruhe(){if(!PTS.length||!PR)return{p:RUHE,fertig:null};const bad=(...i)=>PR.zeilen.some(z=>i.includes(z.id)&&z.st==='bad');
  if(bad('kopf','duese','hoehe'))return{p:BODEN[0],fertig:0};if(bad('arm')&&PR.bereich.maxH!=null)return{p:{x:0,y:0,z:PR.bereich.maxH},fertig:null};return{p:{x:0,y:0,z:PR.H+(Number(S().eimer)||0)},fertig:null}}
function stelle(){return !live&&(play||idx>0)&&PTS[idx]?PTS[idx]:ruhe().p}
function neuLage(){setNozzle(stelle());brettHoehe();if(pathLine)pathLine.position.z=donePath.position.z=ZB()+ND();if(PTS.length)pruefe()}
$('sys').addEventListener('change',()=>setTimeout(()=>{buildRobot();drawReach();umgBar();neuLage();if(!PTS.length)pruefe()},0));
for(const k of['bg','bh','nh','kopf','hind','sich','eimer','kd','kl','rest','f0'])$(k).addEventListener('input',()=>setTimeout(()=>{brettHoehe();if(pathLine)pathLine.position.z=donePath.position.z=ZB()+ND();setNozzle(stelle());bald()},0));
for(const k of['mx','my'])$(k).addEventListener('input',()=>{clearTimeout(tL);tL=setTimeout(()=>{setRaum(raum);drawReach();setNozzle(stelle());pruefe()},300)});
// --- Ablauf als Bausteine (wie Grasshopper): Form → Schneiden → Roboter → Ausgabe
function nodes(){const st=S();const v=VSEL!=null&&VPRE[VSEL]?VPRE[VSEL][2]:(GEO?'eigene STL':'noch nichts');
  const N=[['secForm','#d2462f','Form',`${v}${VSEL!=null?' · '+$('vh').value+' × '+$('vd').value+' mm':''}`],
   ['secForm','#f3b544','Schneiden',`Schicht ${de(+$('lhS').value,1)} mm · ${$('spir').checked?'Spirale':'Ebenen'}${$('alle').checked?' · alle Konturen':''}`],
   ['secRob','#3fd68a','Roboter',`${String(st.sys).replace(/[<>&"]/g,'')} · ${de(st.sp,1)} mm/s · Düse ${de(st.nh,1)} mm`],
   ['secPr','','Prüfen',PR&&PTS.length?STUFE[PR.stufe][0]:'wartet auf Form'],
   ['secForm','#8ab4ff','Ausgabe',PTS.length?`${PTS.length.toLocaleString('de-DE')} Punkte · CSV`:'wartet auf Form']];
  $('nodes').innerHTML=N.map((n,i)=>(i?'<span class="wire"></span>':'')+`<button class="node" data-s="${n[0]}"><b><i>${String(i+1).padStart(2,'0')}</i>${n[2]}</b><span>${n[3]}</span></button>`).join('')}
$('nodes').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const t=$(b.dataset.s);const off=(window.innerWidth<=700?$('viewC').offsetHeight+20:20);window.scrollTo({top:t.getBoundingClientRect().top+scrollY-off,behavior:'smooth'});const c=t.nextElementSibling;if(c){c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash')}};
// --- Verlauf: alles wird automatisch gespeichert, jede Änderung ist ein Schritt (wie Protokoll in Photoshop)
const HK='pofRobotVerlauf',FELDER=['sys','ip','tool','mot','lh','sp','nh','bh','bg','part','rot','mx','my','kopf','hind','sich','eimer','kd','kl','rest','f0'],EXTRA=['lhS','bw','vh','vd','druck','dd','ton','pause'],CHK=['spir','alle'];
const NAME={sys:'Roboter',ip:'IP',tool:'Werkzeug',mot:'Bewegung',lh:'Schichthöhe',sp:'Geschwindigkeit',nh:'Düsenhöhe',bh:'Brett',bg:'Brettgröße',part:'Teil',rot:'Drehung',lhS:'Schicht (Schneiden)',bw:'Wandbreite',vh:'Vasen-Höhe',vd:'Vasen-Ø',spir:'Spirale',druck:'Luftdruck',dd:'Düse',ton:'Ton',pause:'Pause',alle:'Alle Konturen',vsel:'Form',mx:'Druckmitte x',my:'Druckmitte y',kopf:'Kopf',hind:'Leisten',sich:'Sicherheit',eimer:'Eimer',kd:'Kartusche Ø',kl:'Füllung',rest:'Rest',f0:'Füllstand',ba:'Brett automatisch',bm:'Brett gemessen'};
function zustand(){const z={};FELDER.forEach(k=>z[k]=$(k).value);EXTRA.forEach(k=>z[k]=$(k).value);CHK.forEach(k=>z[k]=$(k).checked);z.vsel=VSEL;const s=S();z.ba=s.ba?1:0;return z}
let H={l:[],i:-1};try{H=JSON.parse(localStorage.getItem(HK)||'null')||H}catch(e){}
function hSave(){try{localStorage.setItem(HK,JSON.stringify(H))}catch(e){}}
function beschreib(a,b){if(!a)return 'Start';const d=Object.keys(b).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])&&!(a[k]==null&&!EXTRA.includes(k)&&!CHK.includes(k)&&k!=='vsel'));if(!d.length)return null;
  const k=d[0];const f=x=>k==='vsel'?(x!=null&&VPRE[x]?VPRE[x][2]:'–'):k==='ba'?(x?'an':'aus'):typeof x==='boolean'?(x?'an':'aus'):x;return (a[k]==null||a[k]===''?NAME[k]+': '+f(b[k]):NAME[k]+' '+f(a[k])+' → '+f(b[k]))+(d.length>1?' (+'+(d.length-1)+')':'')}
let tH=0,stumm=false;
function merk(){if(stumm)return;clearTimeout(tH);tH=setTimeout(()=>{const z=zustand(),cur=H.l[H.i];const t=beschreib(cur&&cur.z,z);if(!t)return;
  H.l=H.l.slice(0,H.i+1);H.l.push({t,z,ts:Date.now()});if(H.l.length>80)H.l.shift();H.i=H.l.length-1;hSave();hZeig()},650)}
function setzen(z){stumm=true;FELDER.concat(EXTRA).forEach(k=>{if(z[k]!=null&&$(k).value!=z[k]){$(k).value=z[k];$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))}});
  CHK.forEach(k=>{if($(k).checked!==!!z[k]){$(k).checked=!!z[k];$(k).dispatchEvent(new Event('change',{bubbles:true}))}});
  if(z.ba!=null)robSetz({ba:z.ba});if(z.vsel!=null&&VPRE[z.vsel]&&z.vsel!==VSEL)useVase(z.vsel);setTimeout(()=>{stumm=false;nodes();if(PTS.length)pruefe()},50)}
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
const roh=()=>{const v=Number(S().sp)||9,lh=Number($('lhS').value)||3;return P.breite(P.fluss(+$('druck').value,+$('dd').value,$('ton').value),v,lh)};
const TON={weich:{t0:900,tb:420},mittel:{t0:1800,tb:360},fest:{t0:3200,tb:300}};
let KAL=1;try{KAL=+(localStorage.getItem('pofTonKal')||1)||1}catch(e){} // Fließgrenze Pa, Aufbauzeit s
let PH=null;
function physik(){const st=S(),v=Number(st.sp)||9,lh=Number($('lhS').value)||3,p=+$('druck').value,d=+$('dd').value,T=TON[$('ton').value]||TON.mittel,pause=+$('pause').value||0;
  $('vDruck').textContent=de(p,1)+' bar';$('vDd').textContent=de(d,1)+' mm';
  const Q=P.fluss(p,d,$('ton').value,EICH?EICH.f:1),w=P.breite(Q,v,lh),soll=BW();  // mm³/s, Wulstbreite mm
  WB=w;
  if(!PTS.length){PH=null;$('phys').innerHTML='Wulst <b>'+de(w,1)+' mm</b> breit (Soll '+de(soll,1)+' mm). Für die Standfestigkeit zuerst eine Form wählen.';wulst();return}
  // Schichten: Zeitpunkte und Radius-Sprünge
  const L=[];let t=0,cur=null;for(let i=0;i<PTS.length;i++){const Q_=PTS[i];if(i)t+=Math.hypot(Q_.x-PTS[i-1].x,Q_.y-PTS[i-1].y,Q_.z-PTS[i-1].z)/v;
    const k=Q_.s;if(!cur||cur.k!==k){if(cur)t+=pause;cur={k,z:Q_.z,t,i,r:0,n:0};L.push(cur)}cur.r+=Math.hypot(Q_.x,Q_.y);cur.n++}
  L.forEach(l=>l.r/=l.n);
  const rho=1850,g=9.81;let fall=null,grund='';
  for(let j=1;j<L.length&&!fall;j++){const tj=L[j].t;
    for(let i=0;i<j;i+=Math.max(1,(j/40)|0)){const age=tj-L[i].t,tau=T.t0*KAL*(1+age/T.tb),sig=rho*g*(L[j].z-L[i].z)/1000*(soll/Math.max(2,w))*1.15;
      if(sig>Math.sqrt(3)*tau){fall={j,i,z:L[j].z};grund='Die unteren Schichten sind noch zu weich für das Gewicht darüber.';break}}
    const dr=Math.abs(L[j].r-L[j-1].r);if(!fall&&dr>0.55*w){fall={j,i:j,z:L[j].z};grund='Der Überhang ist zu groß: die Wulst liegt nicht mehr auf der unteren auf.'}}
  if(!fall&&w<lh*1.1){fall={j:Math.min(L.length-1,3),i:0,z:L[Math.min(L.length-1,3)].z};grund='Die Wulst ist schmaler als die Schicht hoch, sie trägt nicht.'}
  PH={w,Q,fall,L};
  const wTxt=w<soll*0.8?'<span style="color:var(--amber)">zu dünn (Lücken, wenig Halt)</span>':w>soll*1.3?'<span style="color:var(--amber)">zu dick (quillt, wird ungenau)</span>':'<span style="color:var(--green)">passt</span>';
  const vMax=Q/(lh*soll*.85),tipp=fall||w<soll*.8?(w<soll*.5?'Am 14.12. lief es mit 7,1 bar, 11 mm/s und 1,8 mm Schicht. Unter „Ton“ mit einem Tipp einsetzen.':w<soll*0.8?'Der Extruder schafft '+de(Q/1000,2)+' ml/s. Für '+de(soll,1)+' mm Breite höchstens '+de(Math.max(.5,Math.floor(vMax*2)/2),1)+' mm/s fahren.':grund.includes('Überhang')?'Form steiler machen oder Wulst breiter.':'Langsamer drucken, Pause pro Schicht, festerer Ton oder niedriger bauen.'):'';
  PH.tipp=tipp;$('phys').innerHTML=`Wulst <b>${de(w,1)} mm</b> breit · ${wTxt}${w<soll*.8&&!fall?' <i>'+tipp+'</i>':''}<br>Tonfluss ${de(Q/1000,2)} ml/s${EICH?', geeicht mit deinem Foto':''} · ${L.length} Schichten · Druckzeit ${Math.round(L[L.length-1].t/60)} min<br>`+
    (fall?`<b style="color:var(--red)">Fällt bei Schicht ${fall.j+1} zusammen (${de(fall.z)} mm hoch).</b> ${grund} <i>${tipp}</i>`:'<b style="color:var(--green)">Steht.</b> Reserve bis oben ausreichend.');try{faerben(fall?fall.z:null,lh)}catch(e){}wulst()}
let WB=0;
['druck','dd','ton','pause','bw','lhS','sp'].forEach(k=>$(k).addEventListener('input',()=>setTimeout(()=>{physik();bald()},30)));['ton','spir','alle'].forEach(k=>$(k).addEventListener('change',()=>setTimeout(()=>{physik();bald()},60)));
// Einsturz zeigen: wenn die Simulation die Einsturz-Schicht erreicht, sackt der Druck zusammen
let sackt=0;
(function wache(){requestAnimationFrame(wache);if(!model)return;
  if(PH&&PH.fall&&PTS[idx]&&(play||idx>0)&&PTS[idx].z>=PH.fall.z){sackt=Math.min(1,sackt+0.02)}else if(!play&&idx===0)sackt=Math.max(0,sackt-0.05);
  const z0=PH&&PH.fall?PH.L[PH.fall.i].z:0;model.scale.set(1+0.12*sackt,1+0.12*sackt,1-0.42*sackt);model.position.z=ZB()+z0*0.42*sackt*0.3;
  if(sackt>0.98&&play){play=false;$('playB').textContent='Nochmal';$('mode').textContent='Eingestürzt';$('liveI').textContent='Bei Schicht '+(PH.fall.j+1)+' zusammengefallen. Was hilft, steht unter „Ton, Luftdruck, Wulst“.'}})();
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
  await new Promise(ok=>{(function f(){const u=Math.min(1,(performance.now()-t0)/dauer);idx=Math.min(N-1,Math.floor(u*N*0.999));setNozzle(PTS[idx]);if(KA)setTon(P.stand(KA.N,KA.V,KA.nutz,idx).f);donePath.geometry.setDrawRange(0,idx+1);CLIP.constant=PTS[idx].z+ZB()+LH;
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
let TB=[];
function kalibrieren(){const f=TB.filter(t=>t.e==='sackte'&&t.h>0||t.e==='stand');let k=1;
  f.forEach(t=>{if(t.e==='sackte'&&t.vor)k*=Math.pow(t.h/t.vor,.6);else if(t.e==='sackte'&&!t.vor)k*=.8;else if(t.e==='stand'&&t.vor)k*=1.15});
  KAL=f.length?Math.max(.3,Math.min(3,Math.pow(k,1/f.length))):1;try{localStorage.setItem('pofTonKal',KAL)}catch(e){}physik();
  PROT_TEXT=TB.length?(Math.abs(KAL-1)<.02?'':`Ton ${KAL<1?'weicher':'fester'} als gedacht (× ${de(KAL,2)}), die Rechnung ist angepasst.`):'';const t=$('tbK');if(t&&!t.textContent)t.textContent=PROT_TEXT}
let PROT_TEXT='',ZF=0;
/* wie viel länger die echten Drucke gedauert haben (Mitte aus allen Einträgen mit Zeit) */
function zeitfaktor(){const L=TB.filter(t=>t.min&&t.w&&t.w.zeit).map(t=>t.min/t.w.zeit).sort((a,b)=>a-b);ZF=L.length?L[L.length>>1]:0}
// Projektseite: eine Portfolio-Seite (1800×1013, wie die Architektur-Seiten) aus Ansicht + Druck-Tagebuch
$('tbProj').onclick=async()=>{const W=1800,H=1013,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#f4f3f0';g.fillRect(0,0,W,H);
  const gl=R.domElement;
  if(gl){try{const r=Math.min(1000/gl.width,H/gl.height),w=gl.width*r,h=gl.height*r;g.drawImage(gl,W-w-40,(H-h)/2,w,h)}catch(e){}}
  const st=TB.length,ok=TB.filter(t=>t.e==='stand').length,fz=f=>{g.font=f};g.fillStyle='#111';fz('600 54px "Helvetica Neue",Arial');g.fillText('Robotic Clay Printing',70,130);
  fz('400 22px "Helvetica Neue",Arial');g.fillStyle='#666';g.fillText('Self-initiated research · 2026',70,170);
  const txt=['From the hands-on seminar to my own workflow: a browser slicer for a 6-axis robot,','a clay physics preview that predicts where a wall will slump, and a print diary','that calibrates the model after every real print.','',`${st} prints logged · ${ok} stood to full height · clay factor × ${KAL.toFixed(2)}`];
  g.fillStyle='#222';fz('400 24px "Helvetica Neue",Arial');txt.forEach((l,i)=>g.fillText(l,70,260+i*38));
  g.fillStyle='#999';fz('400 18px "Helvetica Neue",Arial');TB.slice(-8).reverse().forEach((t,i)=>g.fillText(new Date(t.ts).toLocaleDateString('en-GB')+'  '+String(t.form).slice(0,46)+'  '+(t.e==='stand'?'stood':t.e==='riss'?'cracks':'slumped at '+t.h+' mm'),70,520+i*30));
    c.toBlob(async b=>{const f=new File([b],'pof_roboter_projekt.jpg',{type:'image/jpeg'});try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),900)},'image/jpeg',.92)};
// --- Für Grasshopper: Einstellungen (JSON) + Pfad (CSV) in einem Rutsch
$('ghExp').onclick=()=>{const st=S(),cfg={erstellt:new Date().toISOString(),quelle:'pof Roboter',roboter:{system:st.sys,ip:st.ip,werkzeug:st.tool,bewegung:st.mot},druck:{schicht_mm:Number($('lhS').value)||st.lh,tempo_mm_s:st.sp,duese_ueber_brett_mm:st.nh,brett_hoehe_mm:st.bh,brett_gemessen:!st.ba&&!!st.bm,brett_groesse_mm:st.bg,drehung_grad:st.rot,teil:st.part,spirale:$('spir').checked},pruefung:PR?{ergebnis:PR.stufe,hinweise:PR.zeilen.filter(z=>z.tun).map(z=>z.n+': '+z.kurz+'. '+z.tun),brett_moeglich_mm:[PR.bereich.unten,PR.bereich.oben]}:null,kartusche:KA?{nutzbar_ml:Math.round(KA.nutz),braucht_ml:Math.round(KA.N.gesamt),nachfuellen_nach_schicht:KA.N.wechsel.map(w=>w.nachSchicht),weiter_ab_punkt:KA.N.wechsel.map(w=>w.punkt)}:null,ton:{luftdruck_bar:+$('druck').value,duese_mm:+$('dd').value,zustand:$('ton').value,pause_s:+$('pause').value,wulst_mm:PH?+PH.w.toFixed(2):null,kalibrierung:+KAL.toFixed(3)},punkte:PTS.length,
  anleitung:'In Grasshopper: „Read File“ auf pof_roboter_pfad.csv → „Text Split“ mit ; → „Construct Point“. Die Werte aus diesem JSON mit „jSwan“ oder „Read File“ + „Text Split“ in die Regler deines Robot_Script übernehmen.'};
  const dl=(name,txt,typ)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:typ}));a.download=name;document.body.appendChild(a);a.click();a.remove()};
  dl('pof_roboter_einstellungen.json',JSON.stringify(cfg,null,2),'application/json');
  setTimeout(()=>dl('pof_roboter_pfad.csv','x;y;z\n'+PTS.map(p=>p.x.toFixed(2)+';'+p.y.toFixed(2)+';'+p.z.toFixed(2)).join('\n'),'text/csv'),400)};

/* Wulst im Schnitt, drei Schichten übereinander: gleiche Breite wie in der Rechnung oben, gestrichelt die gewünschte Wandbreite */
function wulst(){const cv=$('wulst');if(!cv)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height,tok=n=>getComputedStyle(cv).getPropertyValue(n).trim();g.clearRect(0,0,W,H);
  const lh=Number($('lhS').value)||3,soll=BW(),b=Math.max(.3,WB||soll),echt=WF&&WF.ist?WF.ist():0,sc=Math.min((W-150)/Math.max(b,soll,echt),(H-110)/(lh*3)),cx=W/2,y0=H-54,h=lh*sc,bw=b*sc,sw=soll*sc;
  g.strokeStyle=tok('--line2');g.lineWidth=2;g.beginPath();g.moveTo(40,y0);g.lineTo(W-40,y0);g.stroke();
  for(let k=0;k<3;k++){const y=y0-(k+1)*h,r=Math.min(bw,h)/2;g.beginPath();g.roundRect?g.roundRect(cx-bw/2,y+1,bw,h-2,r):g.rect(cx-bw/2,y+1,bw,h-2);g.globalAlpha=k===2?1:.78;g.fillStyle='#b06f4d';g.fill()}g.globalAlpha=1;
  g.strokeStyle=tok('--ink');g.lineWidth=2.5;g.setLineDash([9,8]);g.beginPath();for(const x of[cx-sw/2,cx+sw/2]){g.moveTo(x,y0-3*h-16);g.lineTo(x,y0+8)}g.stroke();g.setLineDash([]);
  if(echt){const ew=echt*sc;g.strokeStyle='#e2261a';g.lineWidth=5;g.beginPath();for(const x of[cx-ew/2,cx+ew/2]){g.moveTo(x,y0-3*h);g.lineTo(x,y0-2)}g.stroke();g.globalAlpha=.16;g.fillStyle='#e2261a';g.fillRect(cx-ew/2,y0-3*h,ew,3*h);g.globalAlpha=1}
  g.font='400 21px Rand,monospace';g.textAlign='center';g.fillStyle=tok('--edge');g.fillText('Soll '+de(soll,1)+' mm',cx,H-16);g.fillStyle=tok('--ink');g.fillText(de(b,1)+' mm',cx,y0-3*h-26);
  const t=$('wulstT');if(t)t.textContent=Math.abs(b-soll)<=.2*soll?'Gerechnete Wulst passt zur Wandbreite.':b>soll?'Gerechnete Wulst ist dicker als die Wandbreite: schneller fahren oder Druck runter.':'Gerechnete Wulst ist dünner als die Wandbreite: langsamer fahren oder Druck hoch.';if(WF&&!wulst.an){wulst.an=1;WF.zeig();wulst.an=0}}
new MutationObserver(()=>{wulst();if(PTS.length)zeichne()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ========== Passt der Druck? Brett-Höhe, Düse, Kopf, Rand, Arm, Kartusche, Ton ========== */
const STUFE={ok:['passt','Passt'],mess:['noch messen','Passt. Noch messen'],warn:['Vorsicht','Vorsicht'],bad:['Stopp','Stopp']};
let tP=0;function bald(){clearTimeout(tP);tP=setTimeout(pruefe,140)}
function lageDaten(){const s=S(),z=k=>Number(s[k])||0;return{sys:s.sys,mitte:[z('mx'),z('my')],brett:ZB(),nh:ND(),lh:LH,bg:z('bg')||250,bw:BW(),reach:REACH[s.sys],kopf:z('kopf'),hind:z('hind'),sich:Math.max(5,z('sich')),eimer:z('eimer'),rand:P.ANN.rand,brettMin:P.ANN.brettMin,mess:s.ba?null:s.bm,eing:!s.ba}}
function pruefe(){if(!bereit)return;let o=lageDaten();PR=P.pruefen(BODEN,o);
  if(S().ba&&Math.abs(PR.bereich.auto-o.brett)>.05){robSetz({bh:PR.bereich.auto});brettHoehe();if(pathLine)pathLine.position.z=donePath.position.z=ZB()+ND();o=lageDaten();PR=P.pruefen(BODEN,o)}
  physik();const s=S(),nutz=P.fuellung(Math.max(1,+s.kd||0),Math.max(1,+s.kl||0),Math.min(95,+s.rest||0)),V=P.verbrauch(BODEN,LH,TW()),N=P.nachfuellen(BODEN,V,nutz,(+s.f0||0)/100);KA={V,nutz,N};
  if(PTS.length){const n=N.wechsel,w=n.map(x=>x.nachSchicht);
    PR.zeilen.push(N.zuGross?{id:'kart',n:'Kartusche',st:'bad',kurz:'eine Schicht braucht mehr',tun:'Eine Füllung ('+de(nutz)+' ml) reicht nicht für eine ganze Schicht. Kleiner oder dünner drucken.'}
      :n.length?{id:'kart',n:'Kartusche',st:'info',kurz:w[0]===0?(n.length>1?'vor dem Start und bei '+w[1]+(n.length>2?' …':'')+' füllen':'vor dem Start füllen'):n.length===1?'bei Schicht '+w[0]+' nachfüllen':n.length===2?'nachfüllen bei '+w[0]+' und '+w[1]:n.length+' × nachfüllen, ab '+w[0],tun:''}
      :{id:'kart',n:'Kartusche',st:'ok',kurz:'reicht, '+de(100*(N.cap0-N.gesamt)/nutz)+' % bleiben',tun:''});
    if(PH){const soll=BW(),f=PH.fall;PR.zeilen.push(PH.w<soll*.8?{id:'ton',n:'Ton',st:'warn',kurz:'Wulst '+de(PH.w,1)+' statt '+de(soll,1)+' mm',tun:PH.tipp}:f?{id:'ton',n:'Ton',st:'warn',kurz:'sackt bei '+de(f.z)+' mm',tun:PH.tipp}:PH.w>soll*1.3?{id:'ton',n:'Ton',st:'warn',kurz:'Wulst '+de(PH.w,1)+' statt '+de(soll,1)+' mm',tun:'Zu dick. Schneller fahren oder Druck runter.'}:{id:'ton',n:'Ton',st:'ok',kurz:'Wand steht, Wulst '+de(PH.w,1)+' mm',tun:''})}
    PR.stufe=['bad','warn','mess'].find(k=>PR.zeilen.some(z=>z.st===k))||'ok'}
  armRot=null;faerbArm();if(!live&&!play&&!idx)setNozzle(stelle());zeigePruefung(o);zeichne();hoeheText();nodes();if(PROT)PROT.mitWerte()}
const ZIEL={hoehe:'bhB',duese:'nh',kopf:'bhB',brett:'secForm',arm:'mx',kart:'kd',ton:'secTon'};
function hin(id){const t=$(id);if(!t)return;const el=t.classList.contains('sec')?t.nextElementSibling:t.closest('.grid>div')||t.parentElement,off=innerWidth<=700?$('viewC').offsetHeight+20:80;scrollTo({top:t.getBoundingClientRect().top+scrollY-off-30,behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}
function zeigePruefung(o){const hat=PTS.length>0,L=PR.zeilen,erst=k=>L.find(z=>z.st===k);
  $('prD').className='dot '+(hat?PR.stufe:'');$('modeD').className='dot '+(hat?PR.stufe:'');const b=erst('bad')||erst('warn');
  $('prT').textContent=hat?STUFE[PR.stufe][1]:'Noch keine Form';$('prS').textContent=!hat?'Unter „Was drucken?“ eine Form wählen.':b?b.n+': '+b.kurz+'. '+b.tun:PR.stufe==='mess'?erst('mess').tun:'Vor dem Ton einmal trocken fahren.';
  $('prL').innerHTML=L.map(z=>`<li class="${z.st}"><button type="button" data-z="${z.id}"><span class="dot ${z.st}"${z.st==='info'?' style="background:var(--blue)"':''}></span><span>${z.n}</span><em>${z.kurz}</em>${z.tun&&(z.st==='bad'||z.st==='warn')&&z!==b?`<p>${z.tun}</p>`:''}</button></li>`).join('');
  $('annP').textContent=`Gerechnet mit: Kopf ${de(o.kopf)} mm über der Düse, Leisten ${de(o.hind)} mm hoch, ${de(o.sich)} mm Sicherheit, Eimer ${de(o.eimer)} mm über dem Druck, Druckmitte ${de(Math.hypot(...o.mitte))} mm vom Sockel, ${P.UR[o.sys]?'Arm nach den Maßen von Universal Robots':'beim Arm nur der Abstand'}.`;
  const s=S(),K=KA.N,V=KA.V,n=V.length,W0=K.wechsel.slice(K.vorher||0),ab=[1].concat(W0.map(w=>w.nachSchicht+1)),bis=W0.map(w=>w.nachSchicht).concat(K.schichten);let von=0;
  $('kst').innerHTML=hat?ab.slice(0,8).map((a,i)=>{const e=i<W0.length?W0[i].bis:K.gesamt,f=Math.min(1,(e-von)/KA.nutz);von=e;return `<div data-i="${i}"><i style="--v:${f.toFixed(3)}"></i><span class="rn">${(ab.length<3?'Schicht ':'')+a+(bis[i]>a?'–'+bis[i]:'')}</span></div>`}).join('')+(ab.length>8?`<div style="flex:0 0 auto;align-self:center" class="rn">+ ${ab.length-8}</div>`:''):'';
  $('annK').textContent=(hat?`${de(K.gesamt)} ml Ton, ${K.kartuschen===1?'eine Kartusche':K.kartuschen+' Kartuschen'}. `:'')+`Gerechnet mit: Ø ${de(+s.kd)} × ${de(+s.kl)} mm minus ${de(+s.rest)} % Rest = ${de(KA.nutz)} ml${+s.kd===70&&+s.kl===220?', aus einem Foto geschätzt, einmal nachmessen':''}. Ton = Weg × Schicht × ${TW()>BW()+.05?'Wulst '+de(TW(),1)+' mm':'Wandbreite '+de(BW(),1)+' mm'}.`;
  const M=$('progM');M.hidden=!W0.length;let lx=-9;M.innerHTML=W0.map(w=>{const x=w.punkt/Math.max(1,n-1)*100,t=x-lx>9&&x>3&&x<97;if(t)lx=x;return `<span style="left:${x.toFixed(2)}%">${t?w.nachSchicht:'&nbsp;'}</span>`}).join('');
  const W=$('warnA'),bad=L.filter(z=>z.st==='bad');W.hidden=!hat||!bad.length;if(bad.length)W.textContent=bad[0].n+': '+bad[0].kurz+(bad.length>1?' · +'+(bad.length-1):'');
  $('ckB').textContent=` (${de(o.brett,1)} mm${PR.zeilen[0].st==='ok'?', gemessen':', noch nicht gemessen'})`}
/* Zeichnung neu (Form oder Maße geändert) */
function zeichne(){if(!bereit||!PR)return;const o=lageDaten(),d=Object.assign({},o,{pts:BODEN,pr:PR,wechsel:KA?KA.N.wechsel:[]});SN=schnitt($('schnitt'),d);detail($('detail'),d);letzt='';mitlauf()}
/* läuft mit der Simulation mit: Füllstand in der Kartusche, Anzeige in der Ansicht, Schnitt */
function mitlauf(){if(!bereit||!KA)return;const t=performance.now();if(t-tLauf<80)return;const hat=PTS.length>0,k=[idx,halt,play,hat,ZB(),ND()].join();if(k===letzt)return;letzt=k;tLauf=t;
  let f=1,st=null;if(hat){st=P.stand(KA.N,KA.V,KA.nutz,idx);f=st.f;if(halt){const w=KA.N.wechsel[gehalten],r=w?w.rest/KA.nutz:0,q=1-halt/70;f=r+(1-r)*q*q*(3-2*q)}}
  setTon(f);const A=$('tonA');A.hidden=!hat;if(hat){A.style.setProperty('--h',(f*100).toFixed(1)+'%');$('tonP').textContent=Math.round(f*100)+' %';A.classList.toggle('leer',!!halt);
    $('tonT').innerHTML=halt?'wird gefüllt':(KA.N.kartuschen>1?'Kartusche '+st.nr+' von '+KA.N.kartuschen:'eine reicht')+(st.naechst?'<br>bis Schicht '+st.naechst.nachSchicht:'')}
  [...$('kst').children].forEach((e,i)=>e.classList.toggle('jetzt',hat&&(idx>0||play)&&st&&i===st.nr-1));
  const rl=ruhe();if(SN&&!live)hat&&(play||idx>0)?SN.lauf(BODEN[idx],f,BODEN[idx].z):SN.lauf(hat?rl.p:{x:0,y:0,z:120},f,rl.fertig)}
$('prL').onclick=e=>{const b=e.target.closest('[data-z]');if(b)hin(ZIEL[b.dataset.z])};$('warnA').onclick=()=>hin('secPr');
let tW=0;new ResizeObserver(()=>{clearTimeout(tW);tW=setTimeout(zeichne,120)}).observe($('schnitt'));

/* ---------- Brett-Höhe: automatisch, gemessen oder vom Roboter (Bridge liest nur die Lage) ---------- */
function hoeheText(txt){const s=S(),b=PR&&PR.bereich,live=POSE&&Date.now()-POSE.t<4000,m=s.ba?'auto':s.bm?s.bm.a:'';[...$('bhM').children].forEach(x=>{const an=x.dataset.m===m;x.classList.toggle('on',an);x.setAttribute('aria-pressed',an)});
  const uhr=s.bm?new Date(s.bm.t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  const ber=!PTS.length||!b?'':b.maxH!=null?` Der Druck ist für diesen Platz zu hoch, höchstens ${de(b.maxH)} mm.`:b.oben!=null?` Bei ${de(PR.H)} mm Druckhöhe gehen ${de(b.unten)} bis ${de(b.oben)} mm.`:'';
  $('bhT').textContent=txt||(s.ba?'So niedrig wie möglich, der Kopf bleibt über den Leisten.'+ber+' Das ist ein Vorschlag: das echte Brett noch messen.':s.bm?(s.bm.a==='rob'?'Vom Roboter übernommen, ':'Von Hand gemessen, ')+uhr+'.'+ber:'Eingestellt, nicht gemessen.'+ber)+(live?` Die Düse steht jetzt auf ${de(POSE.z,1)} mm.`:'');
  if(!txt||txt.startsWith('M'))$('mT').textContent=live?`Die Düse steht jetzt auf ${de(POSE.x)} | ${de(POSE.y)} mm.`:'Beide Fehldrucke am Brettrand kamen von einer geschätzten Mitte. Messen: Düse über die Brettmitte stellen, dann übernehmen.'}
$('bhM').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,jetzt=Date.now();
  if(m==='auto')robSetz({ba:1,bm:null});
  if(m==='hand'){const s=S();robSetz(!s.ba&&s.bm&&s.bm.a==='hand'?{bm:null}:{ba:0,bm:{a:'hand',t:jetzt}})}
  if(m==='rob'){if(!POSE||jetzt-POSE.t>4000){hoeheText('Bridge aus. Auf dem Mac robot_bridge.py starten, Düse mit einem Blatt Papier aufs Brett setzen, dann hier tippen.');return}
    const z=Math.round((POSE.z-.1)*10)/10;if(z<1||z>400){hoeheText(`Die Düse steht auf ${de(POSE.z,1)} mm, das ist kein Brett. Erst aufsetzen.`);return}robSetz({bh:z,ba:0,bm:{a:'rob',t:jetzt}})}
  brettHoehe();neuLage();if(!PTS.length)pruefe();merk()};
$('mRob').onclick=()=>{if(!POSE||Date.now()-POSE.t>4000){$('mT').textContent='Bridge aus. Auf dem Mac robot_bridge.py starten, Düse über die Brettmitte stellen, dann hier tippen.';return}robSetz({mx:Math.round(POSE.x),my:Math.round(POSE.y)});setRaum(raum);drawReach();neuLage();if(!PTS.length)pruefe();merk()};
$('rs').addEventListener('click',()=>setTimeout(()=>{$('lhS').value=S().lh;buildRobot();setRaum(raum);drawReach();if(GEO)slice();else{setNozzle(RUHE);pruefe()}},0));

/* ---------- Gemessene Werte in einem Tipp ---------- */
const ECHT={s14:['14.12.: 1,8 mm, 11 mm/s',{lh:1.8,sp:11,nh:1.8},{druck:7.1,dd:6,bw:6.5}],skript:['Skript: 3 mm, 9 mm/s',{lh:3,sp:9,nh:3},{druck:7.1,dd:6,bw:5}]};
$('echt').innerHTML=Object.entries(ECHT).map(([k,v])=>`<button type="button" data-k="${k}">${v[0]}</button>`).join('');
$('echt').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const[,a,f]=ECHT[b.dataset.k];robSetz(a);$('lhS').value=a.lh;for(const k in f)$(k).value=f[k];if(GEO)slice();else pruefe();brettHoehe();setNozzle(stelle());merk()};

/* ---------- Druckprotokoll und Wulst-Foto ---------- */
function werte(){const s=S(),b=GEO&&GEO.boundingBox,n=BODEN.length,u=[];if(n){let v=null;for(const p of BODEN){if(!v||v[3]!==p.s){v=[1e9,-1e9,p.z,p.s];u.push(v)}if(p.y<v[0])v[0]=p.y;if(p.y>v[1])v[1]=p.y}}
  const st=Math.max(1,Math.ceil(u.length/24));
  return{form:VSEL!=null&&VPRE[VSEL]?VPRE[VSEL][2]:GEO?DATEI||'STL':'',hoehe:PR?PR.H:0,breiteX:b?b.max.x-b.min.x:0,breiteY:b?b.max.y-b.min.y:0,schicht:PTS.length?LH:Number($('lhS').value)||3,schichten:KA?KA.N.schichten:0,soll:BW(),wulst:WB,tempo:+s.sp,bar:+$('druck').value,duese:+$('dd').value,nh:ND(),brett:ZB(),gemessen:!s.ba&&!!s.bm,bg:+s.bg,mitte:[+s.mx,+s.my],
    ton:{weich:'weich',mittel:'mittel',fest:'fest'}[$('ton').value],pause:+$('pause').value||0,spirale:$('spir').checked,punkte:PTS.length,weg:Math.round(WEG),zeit:Math.round(WEG/(+s.sp||9)/60),tonMl:KA?Math.round(KA.N.gesamt):0,kartuschen:PTS.length&&KA?KA.N.kartuschen:0,nachSchicht:KA?KA.N.wechsel.map(w=>w.nachSchicht):[],
    vor:PH&&PH.fall?Math.round(PH.fall.z):0,pruefung:PR?PR.stufe:'',sys:s.sys,umriss:u.filter((x,i)=>i%st===0||i===u.length-1).map(x=>[+x[0].toFixed(1),+x[1].toFixed(1),+(x[2]+LH).toFixed(1)])}}
let DATEI='';$('stl').addEventListener('change',e=>{const f=e.target.files[0];if(f){DATEI=f.name.replace(/\.stl$/i,'').slice(0,40);VSEL=null;[...$('vpre').children].forEach(b=>b.classList.remove('on'))}});
PROT=mountProtokoll({werte,zustand,nachher:L=>{TB=L;zeitfaktor();kalibrieren()},rest:()=>PTS.length&&KA?P.stand(KA.N,KA.V,KA.nutz,PTS.length-1).f:null,fuelle:f=>{robSetz({f0:Math.round(f*20)*5});pruefe();merk()},laden:z=>{setzen(z);merk();scrollTo({top:0,behavior:'smooth'})}});
WF=mountWulstfoto({neu:wulst,soll:BW,gerechnet:()=>WB,roh,tempo:()=>+S().sp||9,bar:()=>+$('druck').value,eichung:()=>EICH,eiche:e=>{EICH=e;try{e?localStorage.setItem('pofTonFluss',JSON.stringify(e)):localStorage.removeItem('pofTonFluss')}catch(x){}physik();bald()},
  setze:o=>{if(o.sp)robSetz({sp:Math.max(1,Math.min(120,o.sp))});if(o.bar)$('druck').value=o.bar;physik();if(GEO)slice();else bald();merk()}});
$('sp').addEventListener('change',()=>{if(GEO)slice()});
setInterval(()=>{if(!document.hidden&&S().bm)pruefe()},6e5);
bereit=true;pruefe();
