/* Post-Planer: Objekte aus dem Maker Space als 3D-Drehteller (Schatten-Optik wie die Vasen-Fotos).
   window.pofObj: gen(seed,k) → Post-Vorschlag, info(spec), scan(root) → <canvas class="obj" data-o="{typ,seed}" data-m="titel|turn|still">,
   still(spec,w,h,titel) → JPEG-Blob, video(spec,w,h,ms,onP) → Video-Blob. Ein WebGL-Renderer für alle Vorschauen. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const rng=s=>{s=Math.imul((s|0)||1,0x9E3779B1)^0x5bd1e995;const f=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f();f();return f};
const FIL=[['d2462f','Rot'],['f2f0ea','Weiß'],['1f1f21','Schwarz'],['8a8d92','Grau'],['d8c2a0','Beige'],['e9a3b5','Rosa'],['3f9a5c','Grün'],['2f6fd0','Blau'],['f2c633','Gelb'],['f08a24','Orange'],['c9b8e8','Lila'],['8a5a3c','Braun'],['b8d8c8','Mint'],['7a1f2b','Bordeaux']];
const BG=['e9e5de','f4f3f0','ece4d9','e4e8e4','efe3e1','e3e5ec','f1ece0','e8e1ea'];
const MUSTER={glatt:'Glatt',rippe:'Rippe',stachel:'Stachel',kapsel:'Kapsel',schuppe:'Schuppe',welle:'Welle',facette:'Facette',noppe:'Noppe',zickzack:'Zickzack',blase:'Blase',spirale:'Spirale'};
const TYP={vase:['Vase','Behälter'],lampe:['Lampe','Objekt'],stapel:['Stapel','Objekt'],feuerzeug:['Feuerzeug-Hülle','Behälter'],pinnwand:['Pinnwand','Objekt'],desk:['Desk Organizer','Behälter'],klemme:['Klemme','Objekt']};
const TYPEN=Object.keys(TYP).filter(t=>t!=='vase'); /* keine Vasen auf Social (pof, 21.12.2026) */

/* ---------- Parameter: alles aus dem Seed, einzelne Werte überschreibbar ---------- */
function info(spec){const r=rng(spec.seed||1),pk=a=>a[Math.floor(r()*a.length)],ri=(a,b)=>a+Math.floor(r()*(b-a+1)),rf=(a,b)=>a+r()*(b-a);
  const t=spec.typ||'vase',fil=FIL.find(f=>f[0]===spec.fil)||pk(FIL),p={typ:t,seed:spec.seed,fil:fil[0],farbe:fil[1],bg:spec.bg||pk(BG),silk:r()<.35};
  const mu=()=>spec.muster||pk(Object.keys(MUSTER).filter(k=>k!=='glatt'));
  if(t==='vase'){p.form=spec.form||pk(['bauch','zylinder','kegel','tulpe','flasche','schale','sanduhr','kugel']);p.muster=mu();p.cols=ri(5,34);p.tiefe=rf(1.5,8);p.dreh=pk([0,0,60,120,240,420]);
    p.h=p.form==='schale'?ri(70,100):ri(150,250);p.d=p.form==='schale'?ri(130,180):ri(80,150);p.oben=ri(45,130)}
  if(t==='lampe'){p.form=pk(['glocke','kegel','tonne','tulpe']);p.muster=mu();p.cols=ri(8,30);p.tiefe=rf(2,7);p.dreh=pk([0,90,200]);p.h=ri(120,170);p.d=ri(150,220);p.oben=ri(60,110);p.fuss=pk(FIL)[0]}
  if(t==='feuerzeug'){p.muster=mu();p.cols=ri(8,26);p.tiefe=rf(.8,2.6);p.dreh=pk([0,0,90,180]);p.inner=pk(['1f1f21','d2462f','2f6fd0','f2c633','f2f0ea'])}
  if(t==='stapel'){const n=ri(3,7),pal=[fil[0],pk(FIL)[0],pk(FIL)[0],pk(FIL)[0]];p.teile=[];for(let i=0;i<n;i++)p.teile.push([pk(['torus','hex','kegel','kegelU','kugel','twist','wuerfel','diamant','spule','scheibe']),pal[Math.floor(r()*pal.length)]]);p.fuss=pal[1];p.stab=r()<.6}
  if(t==='desk'){const n=ri(2,4);p.faecher=[];for(let i=0;i<n;i++)p.faecher.push([ri(35,70),ri(35,105)]);p.becher=r()<.6;p.muster=mu();p.cols=ri(10,26);p.tiefe=rf(1,3)}
  if(t==='pinnwand'){p.teile=[];const n=ri(2,4);for(let i=0;i<n;i++)p.teile.push([pk(['becher','brett','haken','schale','becher']),pk(FIL)[0]]);p.muster=mu()}
  if(t==='klemme'){p.art=pk(['rohr','kamm','doppel','rohr']);p.dm=ri(16,40);p.n=ri(3,7)}
  p.name=(t==='vase'||t==='lampe'||t==='feuerzeug'?MUSTER[p.muster]:{stapel:pk(['Totem','Turm','Kerze','Perlen']),desk:'Ordnung',pinnwand:'Wand',klemme:{rohr:'Rohr',kamm:'Kamm',doppel:'Doppel'}[p.art]}[t])+' No. '+(10+(Math.abs(spec.seed|0)%89));
  p.label=TYP[t][0];p.kat=TYP[t][1];return p}

/* ---------- Geometrie ---------- */
function pat(m,u,f,P){const ph=2*Math.PI*P.cols*u+(P.dreh||0)*Math.PI/180*f*2,fr=x=>x-Math.floor(x),tri=x=>1-Math.abs(fr(x)*2-1);
  switch(m){case'glatt':return 0;case'rippe':return Math.pow(Math.abs(Math.cos(ph/2)),.6);
  case'stachel':{const rows=Math.max(5,Math.round(P.h/11)),row=Math.floor(f*rows);return Math.pow(Math.max(0,Math.cos(ph+(row%2)*Math.PI)),4)*Math.pow(Math.sin(Math.PI*fr(f*rows)),2)*1.6}
  case'kapsel':{const rows=Math.max(4,Math.round(P.h/18)),row=Math.floor(f*rows);return Math.pow(Math.max(0,Math.cos(ph/2+(row%2)*Math.PI/2)),.5)*Math.sin(Math.PI*fr(f*rows))}
  case'welle':return .5+.5*Math.sin(ph+Math.sin(f*Math.PI*4)*2.2);
  case'facette':return tri(P.cols*u/2+.5)*.9;
  case'noppe':{const rows=Math.max(4,Math.round(P.h/16)),row=Math.floor(f*rows);return Math.max(0,Math.cos(ph+(row%2)*Math.PI))*Math.sin(Math.PI*fr(f*rows))}
  case'zickzack':{const rows=Math.max(3,Math.round(P.h/30));return tri(P.cols*u+tri(f*rows)*.8)}
  case'blase':return Math.max(0,Math.sin(ph*.5)*Math.sin(f*Math.PI*5+u*9))*1.3;
  case'spirale':return Math.pow(Math.abs(Math.cos(ph/2+f*Math.PI*3)),.8);
  default:{const tw=2*Math.PI*f*1.1,a=Math.cos(ph+tw*1.5),b=Math.cos(ph-tw*1.5);return Math.pow(Math.max(0,Math.max(a,b)),2.2)}}}
function prof(P,f){const r0=P.d/2,r1=P.oben/2,s=f;switch(P.form){
  case'zylinder':return r0+(r1-r0)*s;case'kegel':return r0+(r1-r0)*Math.pow(s,.9);
  case'tulpe':return r0*.85+(r1-r0*.85)*s+r0*.22*Math.sin(Math.PI*Math.min(1,s*1.15));
  case'schale':{const top=Math.max(r1,r0*1.9);return r0*.55+(top-r0*.55)*(1-Math.pow(1-s,2.2))-top*.04*Math.pow(s,6)}
  case'flasche':{const n=Math.min(1,Math.max(0,(s-.55)/.25)),sm=n*n*(3-2*n);return r0*(1+.12*Math.sin(Math.PI*Math.min(1,s/.55)))*(1-sm)+Math.max(14,r1*.5)*sm}
  case'sanduhr':return r0*(1-.38*Math.sin(Math.PI*s))+(r1-r0)*s*.3;
  case'kugel':return Math.max(r1*.55,r0*.75*Math.sin(Math.PI*(.18+.72*s))+r0*.2);
  case'glocke':return r1+(r0-r1)*Math.pow(1-s,1.8);case'tonne':return r0*.8*(1+.18*Math.sin(Math.PI*s));
  default:return r0*(1+.28*Math.sin(Math.PI*Math.min(1,s*1.05)))*(1-s)+r1*s+r0*.05*s}}
/* Drehkörper mit Wand: rf(f)→Radius, d(u,f)→Muster-mm; sx/sz für ovale Hüllen; unten zu (oder offen) */
function dreh(P,rf,o={}){const NT=o.nt||160,NZ=o.nz||110,H=P.h,W=o.w||1.6,sx=o.sx||1,sz=o.sz||1,V=[],F=[];
  const ring=(z,rfn)=>{for(let j=0;j<NT;j++){const t=j/NT*2*Math.PI,r=rfn(j/NT);V.push(r*Math.cos(t)*sx,z,r*Math.sin(t)*sz)}};
  const R=(i,j)=>{const f=i/(NZ-1),FL=Math.max(4,(P.tiefe||0)*1.6),z=f*H,fade=Math.min(1,z/FL)*Math.min(1,(H-z)/FL);return Math.max(3,rf(f)+(P.tiefe||0)*pat(P.muster,j,f,P)*fade)};
  for(let i=0;i<NZ;i++)ring(i/(NZ-1)*H,u=>R(i,u));const iz=o.offen?0:W;
  for(let i=0;i<NZ;i++)ring(Math.max(iz,i/(NZ-1)*H),u=>Math.max(2,R(i,u)-W));
  const A=(i,j)=>i*NT+(j%NT),B=(i,j)=>NZ*NT+i*NT+(j%NT);
  for(let i=0;i<NZ-1;i++)for(let j=0;j<NT;j++){F.push(A(i,j),A(i+1,j+1),A(i,j+1),A(i,j),A(i+1,j),A(i+1,j+1));F.push(B(i,j),B(i,j+1),B(i+1,j+1),B(i,j),B(i+1,j+1),B(i+1,j))}
  const top=NZ-1;for(let j=0;j<NT;j++)F.push(A(top,j),B(top,j+1),A(top,j+1),A(top,j),B(top,j),B(top,j+1));
  if(o.offen){for(let j=0;j<NT;j++)F.push(A(0,j),A(0,j+1),B(0,j+1),A(0,j),B(0,j+1),B(0,j))}
  else{const c0=V.length/3;V.push(0,0,0);for(let j=0;j<NT;j++)F.push(c0,A(0,j),A(0,j+1));const c1=V.length/3;V.push(0,W,0);for(let j=0;j<NT;j++)F.push(c1,B(0,j+1),B(0,j))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(F);g.computeVertexNormals();return g}
function rrect(s,x,y,w,h,r){r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const ext=(sh,d,bev=1.2)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:24});g.rotateX(-Math.PI/2);return g};
function mat(hex,silk){return new THREE.MeshPhysicalMaterial({color:parseInt(hex,16),roughness:silk?.28:.5,metalness:0,clearcoat:silk?.6:.2,clearcoatRoughness:.4,sheen:.3,side:THREE.DoubleSide})}
function bau(P){const G=new THREE.Group(),M=mat(P.fil,P.silk),add=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m||M);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;G.add(o);return o};
  const t=P.typ;
  if(t==='vase')add(dreh(P,f=>prof(P,f)));
  if(t==='lampe'){const sh={...P},hf=150;add(new THREE.CylinderGeometry(55,60,10,64),mat(P.fuss,false));add(new THREE.CylinderGeometry(4,4,hf,16),mat('d9d6cf',true),0,hf/2);
    add(dreh(sh,f=>prof(sh,f),{offen:true,w:1.4}),null,0,hf-P.h*.45);
    const b=add(new THREE.SphereGeometry(Math.min(28,P.oben*.3),32,16),new THREE.MeshStandardMaterial({color:0xfff2d6,emissive:0xffc77a,emissiveIntensity:2.2}),0,hf+8);b.castShadow=false;
    const L=new THREE.PointLight(0xffc27a,1.4,P.d*1.6,0);L.position.set(0,hf+8,0);G.add(L)}
  if(t==='feuerzeug'){const P2={...P,h:72,d:30,oben:30,form:'zylinder'};add(dreh(P2,f=>15+1.5*Math.sin(Math.PI*f*.5),{sx:1,sz:.62,w:1.4}));
    const li=new THREE.CylinderGeometry(12.5,12.5,80,48);li.scale(1,1,.6);add(li,mat(P.inner,true),0,42);add(new THREE.BoxGeometry(20,12,13),mat('b9bcc1',true),0,88)}
  if(t==='stapel'){let y=0;add(new THREE.CylinderGeometry(46,48,7,64),mat(P.teile[0][1]===P.fil?'f2f0ea':P.fil,P.silk));y=7;
    const sm=(c)=>mat(c,P.silk);for(const[k,c]of P.teile){let g,h;
      if(k==='torus'){g=new THREE.TorusGeometry(22,11,24,64);g.rotateX(Math.PI/2);h=22;g.translate(0,11,0)}
      else if(k==='hex'){h=20;g=new THREE.CylinderGeometry(30,30,h,6);g.translate(0,h/2,0)}
      else if(k==='kegel'){h=24;g=new THREE.CylinderGeometry(18,34,h,48);g.translate(0,h/2,0)}
      else if(k==='kegelU'){h=24;g=new THREE.CylinderGeometry(34,18,h,48);g.translate(0,h/2,0)}
      else if(k==='kugel'){h=34;g=new THREE.SphereGeometry(26,40,24);g.scale(1,.65,1);g.translate(0,17,0)}
      else if(k==='wuerfel'){h=32;g=new THREE.BoxGeometry(32,32,32);g.rotateY(Math.PI/4);g.translate(0,16,0)}
      else if(k==='diamant'){h=40;g=new THREE.OctahedronGeometry(26);g.scale(1,.78,1);g.translate(0,20,0)}
      else if(k==='scheibe'){h=8;g=new THREE.CylinderGeometry(36,36,h,64);g.translate(0,4,0)}
      else{const Q={h:k==='twist'?44:30,d:48,oben:48,tiefe:4,cols:k==='twist'?7:18,dreh:k==='twist'?200:0,muster:k==='twist'?'rippe':'glatt'};h=Q.h;g=dreh(Q,f=>k==='twist'?20:24*(1-.4*Math.sin(Math.PI*f)),{nt:96,nz:60})}
      add(g,sm(c),0,y);y+=h+1}
    const top=y+(P.stab?50:-4);add(new THREE.CylinderGeometry(9,9,top-7,32),mat('f2f0ea',false),0,7+(top-7)/2)}
  if(t==='desk'){let x=0;const T=3,Dp=78,tot=P.faecher.reduce((a,b)=>a+b[0],0),x0=-tot/2;add(ext(rrect(new THREE.Shape(),x0,-Dp/2,tot,Dp,6),3,1));
    for(const[w,h]of P.faecher){const s=rrect(new THREE.Shape(),x0+x,-Dp/2,w,Dp,6);s.holes.push(rrect(new THREE.Path(),x0+x+T,-Dp/2+T,w-2*T,Dp-2*T,4));add(ext(s,h,.8),null,0,0);x+=w}
    if(P.becher){const Q={h:110,d:56,oben:60,tiefe:P.tiefe,cols:P.cols,muster:P.muster,dreh:0};add(dreh(Q,f=>28+2*f,{nt:96,nz:70}),null,tot/2+34,0,0)}}
  if(t==='pinnwand'){const W=170,H=210,pm=mat(P.fil,false);const pl=new THREE.Shape();rrect(pl,-W/2,0,W,H,8);
    for(let i=0;i<7;i++)for(let j=0;j<9;j++){const c=new THREE.Path();c.absarc(-W/2+20+i*21.5,18+j*22,3.4,0,Math.PI*2,true);pl.holes.push(c)}
    const pg=new THREE.ExtrudeGeometry(pl,{depth:5,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:2,curveSegments:16});add(pg,pm,0,0,-5);
    const ft=new THREE.BoxGeometry(W*.7,6,60);add(ft,pm,0,3,22);let y=150;
    P.teile.forEach(([k,c],i)=>{const m=mat(c,P.silk),xx=i%2?38:-36;
      if(k==='becher'){const Q={h:62,d:44,oben:46,tiefe:1.6,cols:16,muster:P.muster,dreh:0};add(dreh(Q,()=>22,{nt:96,nz:50}),m,xx,y-62,26)}
      else if(k==='brett'){add(new THREE.BoxGeometry(80,5,36),m,xx*.6,y,20);add(new THREE.BoxGeometry(80,14,3),m,xx*.6,y+5,37)}
      else if(k==='schale'){const s=rrect(new THREE.Shape(),-34,-16,68,32,8);s.holes.push(rrect(new THREE.Path(),-31,-13,62,26,6));add(ext(s,24,.8),m,xx,y-24,22);add(new THREE.BoxGeometry(68,2,32),m,xx,y-23,22)}
      else{const g=new THREE.TorusGeometry(12,3,12,32,Math.PI);g.rotateZ(Math.PI);add(g,m,xx,y,14);add(new THREE.CylinderGeometry(3,3,14,12),m,xx-12,y,7).rotation.x=Math.PI/2}
      y-=i%2?62:0})}
  if(t==='klemme'){const R=P.dm/2,T=4,L=P.art==='kamm'?P.n*16+20:R*2+40;const bp=new THREE.Shape();rrect(bp,-L/2,-12,L,24,6);[-L/2+8,L/2-8].forEach(x=>{const h=new THREE.Path();h.absarc(x,0,2.6,0,Math.PI*2,true);bp.holes.push(h)});add(ext(bp,4,.8));
    const clip=(x)=>{const s=new THREE.Shape();s.absarc(0,0,R+T,-Math.PI*.25,Math.PI*1.25,false);s.absarc(0,0,R,Math.PI*1.25,-Math.PI*.25,true);const g=new THREE.ExtrudeGeometry(s,{depth:22,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:2,curveSegments:40});g.translate(0,R+T+4,-11);add(g,null,x,0,0)};
    if(P.art==='rohr')clip(0);else if(P.art==='doppel'){clip(-R-T-2);clip(R+T+2)}
    else for(let i=0;i<P.n;i++){const f=new THREE.Shape();rrect(f,-3,0,6,34,3);const g=new THREE.ExtrudeGeometry(f,{depth:18,bevelEnabled:true,bevelThickness:.6,bevelSize:.6,bevelSegments:2});g.translate(0,4,-9);add(g,null,-L/2+18+i*16,0,0)}}
  if(t!=='pinnwand')G.rotation.order='YXZ';return G}

/* ---------- Bühne: ein Renderer, Licht von links vorn, weicher Bodenschatten ---------- */
let R=null,scene,cam,key,hemi,fill,ground,cur=null;const CACHE=new Map();
function init(){if(R)return;R=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});R.setPixelRatio(1);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xf4f3f0);cam=new THREE.PerspectiveCamera(28,.8,5,6000);
  hemi=new THREE.HemisphereLight(0xffffff,0xd8d6d0,.95);scene.add(hemi);key=new THREE.DirectionalLight(0xffffff,1.7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.radius=4;scene.add(key,key.target);
  fill=new THREE.DirectionalLight(0xffffff,.4);fill.position.set(400,150,300);scene.add(fill);
  ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.ShadowMaterial({opacity:.2}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground)}
function obj(spec){const k=JSON.stringify(spec);if(CACHE.has(k))return CACHE.get(k);const P=info(spec),G=bau(P),b0=new THREE.Box3().setFromObject(G);if(P.typ!=='pinnwand'){const cx=(b0.min.x+b0.max.x)/2,cz=(b0.min.z+b0.max.z)/2;G.children.forEach(c=>{c.position.x-=cx;c.position.z-=cz})}const b=new THREE.Box3().setFromObject(G);
  let rr=0;G.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,ax=v=>Math.max(Math.abs(bb.min[v]),Math.abs(bb.max[v]));rr=Math.max(rr,Math.hypot(ax('x')+Math.abs(o.position.x),ax('z')+Math.abs(o.position.z)))}});
  const e={P,G,h:b.max.y,rr:P.typ==='pinnwand'?(b.max.x-b.min.x)/2:rr*.92};if(CACHE.size>40)CACHE.delete(CACHE.keys().next().value);CACHE.set(k,e);return e}
function bild(spec,ctx,w,h,ang,modus){init();const e=obj(spec),P=e.P;if(cur!==e){if(cur)scene.remove(cur.G);scene.add(e.G);cur=e}
  const wand=P.typ==='pinnwand';e.G.rotation.y=wand?Math.sin(ang)*.55:ang;scene.background.set(parseInt(P.bg,16));
  const ar=w/h,fov=cam.fov*Math.PI/180,el=wand?.12:.24,fit=modus==='titel'?.6:ar<.7?.5:.64,vert=e.h*Math.cos(el)+2*e.rr*Math.sin(el),hor=2*e.rr,tn=Math.tan(fov/2);
  const D=Math.max(vert/(2*tn*fit),hor/(2*tn*ar*(ar<.7?.78:.72))),cy=e.h*(modus==='titel'?.58:.5);cam.aspect=ar;cam.position.set(0,cy+D*Math.sin(el),D*Math.cos(el));cam.lookAt(0,cy,0);cam.updateProjectionMatrix();
  const S=Math.max(e.h,e.rr*2)*1.4;key.position.set(-S*1.1,S*1.25,S*.75);Object.assign(key.shadow.camera,{left:-S,right:S,top:S,bottom:-S,near:1,far:S*6});key.shadow.camera.updateProjectionMatrix();
  if(R.domElement.width!==w||R.domElement.height!==h)R.setSize(w,h,false);R.render(scene,cam);ctx.drawImage(R.domElement,0,0,w,h);
  if(modus==='titel'){const s=w/1080;ctx.fillStyle='rgba(29,28,26,.88)';ctx.textBaseline='alphabetic';ctx.font='600 '+Math.round(64*s)+'px -apple-system,"Helvetica Neue",Arial,sans-serif';ctx.fillText(P.name,70*s,h-120*s);
    ctx.fillStyle='rgba(29,28,26,.55)';ctx.font='400 '+Math.round(30*s)+'px -apple-system,"Helvetica Neue",Arial,sans-serif';ctx.fillText(P.kat+' · '+P.label+' · '+P.farbe+(P.silk?' Silk':''),70*s,h-70*s);
    ctx.textAlign='right';ctx.fillText('studio_pof',w-70*s,h-70*s);ctx.textAlign='left'}}

/* ---------- Leinwände auf der Seite: sichtbar = drehen, Standbild einmal ---------- */
const L=[];let io=null,t0=performance.now();
function scan(root){(root||document).querySelectorAll('canvas.obj:not([data-on])').forEach(c=>{c.dataset.on=1;let spec;try{spec=JSON.parse(c.dataset.o)}catch(e){return}
  const it={c,spec,m:c.dataset.m||'turn',ph:(spec.seed%7)*.6,vis:false,done:0};L.push(it);if(!io)io=new IntersectionObserver(es=>es.forEach(x=>{const i=L.find(q=>q.c===x.target);if(i)i.vis=x.isIntersecting}),{threshold:.05});io.observe(c)})}
function loop(){requestAnimationFrame(loop);const now=performance.now();for(let i=L.length-1;i>=0;i--){const it=L[i];if(!it.c.isConnected){io&&io.unobserve(it.c);L.splice(i,1);continue}if(!it.vis)continue;
  const dpr=Math.min(devicePixelRatio||1,it.m==='turn'?1.5:2),w=Math.round(it.c.clientWidth*dpr),h=Math.round(it.c.clientHeight*dpr);if(w<8||h<8)continue;
  if(it.m!=='turn'&&it.done===w*h)continue;if(it.c.width!==w||it.c.height!==h){it.c.width=w;it.c.height=h}
  try{bild(it.spec,it.c.getContext('2d'),w,h,it.m==='turn'?(now-t0)/6500*Math.PI*2+it.ph:.5,it.m)}catch(e){console.warn(e)}it.done=w*h}}
requestAnimationFrame(loop);

/* ---------- Dateien zum Posten ---------- */
function still(spec,w=1080,h=1350,titel=true){const k=document.createElement('canvas');k.width=w;k.height=h;bild(spec,k.getContext('2d'),w,h,.5,titel?'titel':'still');return new Promise(r=>k.toBlob(r,'image/jpeg',.92))}
async function video(spec,w=1080,h=1920,ms=6500,onP){const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d');
  const typ=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));if(!typ)throw new Error('kein Video');
  bild(spec,g,w,h,0,'turn');const rec=new MediaRecorder(k.captureStream(30),{mimeType:typ,videoBitsPerSecond:8e6}),parts=[],fertig=new Promise(r=>rec.onstop=r);rec.ondataavailable=e=>e.data.size&&parts.push(e.data);rec.start(200);
  const a=performance.now();for(let q=0;q<1;){q=Math.min(1,(performance.now()-a)/ms);bild(spec,g,w,h,q*Math.PI*2,'turn');onP&&onP(q);await new Promise(r=>requestAnimationFrame(r))}
  rec.stop();await fertig;return new Blob(parts,{type:typ.split(';')[0]})}

/* ---------- Post-Vorschläge: jedes Mal ein anderes Objekt, mutige Muster und Farben ---------- */
const WANN=[['18:30','Feierabend-Scrollen'],['12:15','Mittagspause'],['20:00','Abends am meisten los'],['09:00','Wochenend-Morgen'],['17:45','vor dem Abendessen']];
const TX={vase:P=>[`${P.name}. ${P.form[0].toUpperCase()+P.form.slice(1)}-Form, Muster ${MUSTER[P.muster]}, ${P.farbe}${P.silk?' Silk':''}. In einem Zug gedruckt, ohne Stützen.`,`One continuous line. No supports.`,'#vase #3dprinting #objectdesign #studiopof'],
  lampe:P=>[`${P.name}: Licht durchs Muster. Der Schirm wird als Spirale gedruckt, das ${MUSTER[P.muster]}-Relief wirft abends Schatten an die Wand.`,`Pattern by day, shadows by night.`,'#lampdesign #3dprinted #lighting #studiopof'],
  feuerzeug:P=>[`Feuerzeug-Hülle ${P.name}. ${MUSTER[P.muster]} rundum, ${P.farbe}, passt auf jedes Standard-Feuerzeug.`,`Small thing, good grip.`,'#lighter #3dprinting #edc #studiopof'],
  stapel:P=>[`${P.name}: ${P.teile.length} Teile, frei gestapelt. Jedes Stück einzeln gedruckt, du sortierst neu, wann du willst.`,`Stack it your way.`,'#stacking #memphisdesign #3dprinting #studiopof'],
  desk:P=>[`Desk Organizer ${P.name}: ${P.faecher.length} Fächer${P.becher?' plus Stiftebecher':''}, jedes unterschiedlich hoch. Aufgeräumt, ohne langweilig zu sein.`,`Desk, sorted.`,'#desksetup #organizer #3dprinting #studiopof'],
  pinnwand:P=>[`Pinnwand ${P.name}: Lochraster plus ${P.teile.length} Halter zum Umstecken. Alles gedruckt, alles verschiebbar.`,`Pegboard, but make it playful.`,'#pegboard #wallstorage #3dprinting #studiopof'],
  klemme:P=>[`Klemme ${P.name}: ${P.art==='kamm'?P.n+' Finger für Stifte und Kabel':'hält Rohre bis '+P.dm+' mm'}. Zwei Schrauben, fertig.`,`Tiny part, big fix.`,'#3dprinting #functionalprint #maker #studiopof']};
function gen(seed,k=0,off,heute=new Date()){const r=rng(seed*7+3),o7=Math.floor(r()*7),typ=TYPEN[(k+(off==null?o7:off))%TYPEN.length],spec={typ,seed},P=info(spec),reel=r()<.45,w=WANN[Math.floor(r()*WANN.length)];
  const d=new Date(heute);d.setDate(d.getDate()+k+1);const t=TX[typ](P);
  return {id:'g'+seed,gen:1,obj:spec,art:reel?'reel':'karussell',titel:(reel?'Reel · ':'')+P.label+' '+P.name,text:t.join('\n\n'),d:d.toISOString().slice(0,10),zeit:w[0],warum:w[1],pl:['ig','tt','x','th','pin'],
    reel:'0–1 s  '+P.name+' von vorn, Licht von links\n1–5 s  eine ganze Drehung, Schatten wandert mit\n5–6 s  stehen lassen, pof-Logo'}}
window.pofObj={info,gen,scan,still,video,TYPEN};dispatchEvent(new Event('pofobj'));
