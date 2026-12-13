/* Vitrine: dein Regal in echtem 3D. Vasen werden aus ihren Einstellungen als echte Körper gebaut und drehen sich,
   alles andere steht als freigestelltes Bild da. Maßstab: 1 Brett = 30 cm. Antippen öffnet den Eintrag. */
import * as THREE from 'three';
import {runForm} from './knoten.js';
function vasenFunktionen(P){
function profEigen(f){const S=P.segs&&P.segs.length?P.segs:[{k:'bauch',a:1,w:0.8}];const tot=S.reduce((t,x)=>t+x.a,0);let acc=0,rs=P.d/2;
  for(let i=0;i<S.length;i++){const g=S[i],share=g.a/tot,re=P.d/2*g.w;if(f<=acc+share||i===S.length-1){const u=Math.min(1,Math.max(0,(f-acc)/share)),lin=rs+(re-rs)*u,sm=rs+(re-rs)*(u*u*(3-2*u)),R0=Math.max(rs,re);
      if(g.k==='bauch')return sm+R0*0.28*Math.sin(Math.PI*u);if(g.k==='einzug')return sm-Math.min(rs,re)*0.3*Math.sin(Math.PI*u);if(g.k==='welle')return lin+R0*0.08*Math.sin(Math.PI*2*u*2);if(g.k==='kante')return lin+R0*0.12*Math.exp(-Math.pow((u-0.5)/0.12,2));if(g.k==='kegel')return lin;return sm}
    acc+=share;rs=re}return rs}
function prof(f){const r0=P.d/2,r1=P.oben/2,s=f;if(P.form==='eigen')return Math.max(4,profEigen(f));
  if(P.form==='zylinder')return r0+(r1-r0)*s;
  if(P.form==='kegel')return r0+(r1-r0)*Math.pow(s,0.9);
  if(P.form==='tulpe')return r0*0.85+(r1-r0*0.85)*s+r0*0.22*Math.sin(Math.PI*Math.min(1,s*1.15));
  if(P.form==='flasche'){const neck=Math.min(1,Math.max(0,(s-0.55)/0.25));const sm=neck*neck*(3-2*neck);return r0*(1+0.12*Math.sin(Math.PI*Math.min(1,s/0.55)))*(1-sm)+r1*sm}
  return r0*(1+0.28*Math.sin(Math.PI*Math.min(1,s*1.05)))*(1-s)+r1*s+r0*0.05*s;}
function pat(u,f){const ph=2*Math.PI*P.cols*u+P.dreh*Math.PI/180*f*2;
  if(P.muster==='glatt')return 0;
  if(P.muster==='stachel'){const rows=Math.max(5,Math.round(P.h/11)),row=Math.floor(f*rows);const a=Math.max(0,Math.cos(ph+(row%2)*Math.PI));return Math.pow(a,4)*Math.pow(Math.sin(Math.PI*((f*rows)%1)),2)*1.6;}
  if(P.muster==='rippe')return Math.pow(Math.abs(Math.cos(ph/2)),0.6);
  if(P.muster==='kapsel'){const rows=Math.max(4,Math.round(P.h/18)),row=Math.floor(f*rows);const a=Math.cos(ph/2+(row%2)*Math.PI/2);return Math.pow(Math.max(0,a),0.5)*Math.sin(Math.PI*((f*rows)%1));}
  const tw=2*Math.PI*f*1.1,a=Math.cos(ph+tw*1.5),b=Math.cos(ph-tw*1.5);return Math.pow(Math.max(0,Math.max(a,b)),2.2);}
function nodesAt(r,u,f){if(!P.nodes||!P.nodes.length)return {r,u,f};return runForm(P.nodes,{r,u,f,H:P.h})}

return {prof,pat,nodesAt};}
function vaseMesh(P0,mat){const P=Object.assign({form:'bauch',muster:'rippe',h:200,d:110,oben:80,tiefe:2.2,cols:18,dreh:0},P0||{});const {prof,pat,nodesAt}=vasenFunktionen(P);
  const NT=96,NZ=Math.max(40,Math.round(P.h*.35)),V=[],F=[],H=P.h;
  for(let i=0;i<NZ;i++){const f=i/(NZ-1),z=f*H,fade=Math.min(1,z/4)*Math.min(1,(H-z)/4),r=prof(f);
    for(let j=0;j<NT;j++){const u=j/NT,t=u*2*Math.PI,st=nodesAt(r,u,f),rr=Math.max(3,st.r+P.tiefe*pat(st.u,f)*fade),tt=st.u*2*Math.PI;V.push(rr*Math.cos(tt),z,rr*Math.sin(tt))}}
  const id=(i,j)=>i*NT+(j%NT);for(let i=0;i<NZ-1;i++)for(let j=0;j<NT;j++){const A=id(i,j),B=id(i,j+1),C=id(i+1,j+1),D=id(i+1,j);F.push(A,C,B,A,D,C)}
  const cb=V.length/3;V.push(0,0,0);for(let j=0;j<NT;j++)F.push(cb,id(0,j),id(0,j+1));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(F);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.material.side=THREE.DoubleSide;return m}
/* Regal-Materialien: Böden, Seiten, Deckel und Rückwand wechseln mit (Eiche mit Maserung, Weiß lackiert, Stahl, Beton) */
const MAT={eiche:{b:0xcfae84,k:0xb8946a,r:.68,m:0,tx:'holz'},weiss:{b:0xf6f5f2,k:0xe4e2dd,r:.42,m:0},stahl:{b:0x7a7e84,k:0x5c6066,r:.42,m:.45},beton:{b:0xb3b0aa,k:0x9d9a94,r:.95,m:0,tx:'beton'}};
const TXC={};function textur(art){if(TXC[art])return TXC[art];const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);
  if(art==='holz'){for(let x=0;x<256;x++){const v=226+Math.round(18*Math.sin(x*.18+Math.sin(x*.04)*3)+Math.random()*8);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,1,256)}for(let i=0;i<30;i++){g.strokeStyle='rgba(0,0,0,.06)';g.beginPath();const x=Math.random()*256;g.moveTo(x,0);g.bezierCurveTo(x+6,90,x-6,170,x+3,256);g.stroke()}}
  else{const d=g.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4){const v=222+Math.random()*30;d.data[i]=d.data[i+1]=d.data[i+2]=v}g.putImageData(d,0,0);for(let i=0;i<14;i++){g.fillStyle='rgba(0,0,0,.07)';g.beginPath();g.arc(Math.random()*256,Math.random()*256,1+Math.random()*2.5,0,7);g.fill()}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return TXC[art]=t}
/* Weicher Kontaktschatten unter jedem Objekt: damit es sichtbar auf dem Brett steht */
let BLOB=null;function blobTex(){if(BLOB)return BLOB;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,62);
  r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(.45,'rgba(0,0,0,.28)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);BLOB=new THREE.CanvasTexture(c);return BLOB}
function blob(w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false,opacity:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.y=.4;m.renderOrder=1;m.userData.blob=1;return m}
/* gemeinsame Maße – regal-ansicht.js nutzt dieselbe Formel für den Platzhalter (kein Springen beim Laden) */
export const VITRINE={SLOT:270,BOARD:300,T:18,D:280};
export function vitrineHoehe(n,breit,w,cap){const cols=Math.max(3,Math.min(breit,n)),rows=Math.max(1,Math.ceil(n/cols)),W=cols*270,bw=W+2*18+240,bh=486+(rows-1)*318;return Math.round(Math.min(cap*.85,Math.max(260,w*bh/bw)))}
export function mountVitrine(host,api){
  let R;try{R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return null}
  R.setPixelRatio(Math.min(2,devicePixelRatio));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.outputColorSpace=THREE.SRGBColorSpace;
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;   // PCF mit Radius = weiche Kanten
  if(getComputedStyle(host).position==='static')host.style.position='relative';
  host.appendChild(R.domElement);R.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y';
  /* Namensschilder als HTML unter dem Brett: gestochen scharf, nie breiter als ihr Fach */
  const labs=document.createElement('div');labs.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';host.appendChild(labs);
  if(!document.getElementById('vitrineCss')){const st=document.createElement('style');st.id='vitrineCss';
    st.textContent='.vl{position:absolute;transform:translateX(-50%);font:500 11px/1 ui-sans-serif,system-ui,-apple-system,sans-serif;color:rgba(40,30,20,.62);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.01em;transition:color .15s,opacity .3s}.vl.an{color:#111}';document.head.appendChild(st)}
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(16,1,10,60000);
  sc.add(new THREE.HemisphereLight(0xffffff,0xd8d0c4,1.35));
  const key=new THREE.DirectionalLight(0xfff5e8,1.55);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0003;key.shadow.normalBias=1.2;key.shadow.radius=6;sc.add(key);sc.add(key.target);
  const fill=new THREE.DirectionalLight(0xffffff,.35);fill.position.set(900,200,2400);sc.add(fill);
  const shelf=new THREE.Group(),items=new THREE.Group();sc.add(shelf,items);
  let L=[],objs=[],hover=-1,spin=-1,matKey='eiche',shelfSig='',dims=null,capBase=innerHeight,lastW=innerWidth,erst=true;
  const cache=new Map(),TEX=new Map();
  const {SLOT,BOARD,T,D}=VITRINE,GAP=BOARD+T,zc=-D/2+50,zObj=zc+18;   // mm: Fachbreite, lichte Höhe (30 cm), Brettstärke, Tiefe
  const weg=o=>o.traverse(q=>{if(q.geometry)q.geometry.dispose();const M=Array.isArray(q.material)?q.material:q.material?[q.material]:[];M.forEach(m=>{if(m.map&&m.map!==BLOB&&!Object.values(TXC).includes(m.map)&&![...TEX.values()].includes(m.map))m.map.dispose();m.dispose()})});
  const kiste=(w,h,d,x,y,z,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;shelf.add(b);return b};
  function regalBauen(cols,rows){const C=MAT[matKey],W=cols*SLOT;weg(shelf);shelf.clear();
    const tx=C.tx?textur(C.tx):null,mat=(c,rep)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:C.r,metalness:C.m});if(tx){m.map=tx.clone();m.map.needsUpdate=true;m.map.repeat.set(rep||1,1)}return m};
    const brett=mat(C.b,W/600),seite=mat(C.k,1),rueck=new THREE.MeshStandardMaterial({color:C.b,roughness:Math.min(1,C.r+.15),metalness:C.m*.5,emissive:new THREE.Color(C.b).multiplyScalar(.08)});
    const yTop=BOARD+T/2,yBot=-(rows-1)*GAP-T/2,hS=yTop-yBot+T+70;
    kiste(W,T,D,0,yTop,zc,brett);for(let r=0;r<rows;r++)kiste(W,T,D,0,-r*GAP-T/2,zc,brett);   // Deckel + Böden
    for(const s of[-1,1])kiste(T,hS,D,s*(W/2+T/2),yTop+T/2-hS/2,zc,seite);                       // Seiten bis zum Boden
    kiste(W,60,D-40,0,yBot-T/2-30-.2,zc-10,seite);                                                  // Sockel (0,2 mm Luft: kein Flimmern an der Fuge)
    kiste(W,yTop-yBot+T,6,0,(yTop+yBot)/2,zc-D/2+3+.3,rueck);                                       // Rückwand
    const wand=new THREE.Mesh(new THREE.PlaneGeometry(W+8000,rows*GAP+6000),new THREE.MeshStandardMaterial({color:0xf0ede7,roughness:1}));wand.position.set(0,(yTop+yBot)/2,zc-D/2-30);wand.receiveShadow=true;shelf.add(wand);
    {const s=key.shadow.camera,e=Math.max(W,yTop-yBot)/2+260;s.left=-e;s.right=e;s.top=e;s.bottom=-e;s.near=100;s.far=7000;s.updateProjectionMatrix();key.target.position.set(0,(yTop+yBot)/2,zc);key.position.set(-520,(yTop+yBot)/2+800,3000)}
    // Stichmaß rechts: 0–30 cm, feine Striche alle 5 cm
    {const lm=new THREE.MeshBasicMaterial({color:0x6f6a62}),x0=W/2+T+70;const st=new THREE.Mesh(new THREE.BoxGeometry(1.6,BOARD,1),lm);st.position.set(x0,BOARD/2,0);shelf.add(st);
     for(let c=0;c<=30;c+=5){const len=c%10===0?18:9,t=new THREE.Mesh(new THREE.BoxGeometry(len,1.6,1),lm);t.position.set(x0-len/2,c*10,0);shelf.add(t);
       if(c%10===0){const cv=document.createElement('canvas');cv.width=128;cv.height=48;const g=cv.getContext('2d');g.fillStyle='#6f6a62';g.font='400 30px Avenir Next,Avenir,Helvetica,Arial';g.fillText(c+(c===30?' cm':''),4,34);
         const sp=new THREE.Mesh(new THREE.PlaneGeometry(64,24),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));sp.position.set(x0+40,c*10,0);shelf.add(sp)}}}
    dims={cols,rows,W,yTop,yBot}}
  /* Objekt bauen (einmal pro Eintrag, danach aus dem Cache): Vasen als echter Körper, sonst freigestelltes Bild */
  function objekt(x){const o=new THREE.Group();let v=null;try{v=typeof x.daten==='string'?JSON.parse(x.daten):x.daten}catch(e){}
    const art=x.wz==='druck'?(x.art==='vase'?'vasen':x.art):x.wz;
    if(art==='vasen'&&v&&v.h){const col=typeof v.fil==='number'?v.fil:0xd2462f;const m=vaseMesh(v,new THREE.MeshPhysicalMaterial({color:col,roughness:.42,clearcoat:.25}));m.castShadow=true;
      m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z,h=bb.max.y-bb.min.y;
      const s=Math.min(1,BOARD*.94/h,SLOT*.86/w,(D-70)/d);m.scale.setScalar(s);m.position.set(-(bb.min.x+bb.max.x)/2*s,-bb.min.y*s,-(bb.min.z+bb.max.z)/2*s);
      o.add(m);o.add(blob(Math.max(w,d)*s*1.25,Math.max(w,d)*s*1.25));o.userData.dreh=true;o.userData.fade=1}
    else{const pl=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,alphaTest:.05,side:THREE.DoubleSide,opacity:0}));pl.castShadow=true;pl.visible=false;o.add(pl);o.userData.plane=pl;o.userData.fade=0;
      api.bild(x,(url,ar,frei)=>{if(frei===false&&x.letzte&&!x.rein)return;   // „zuletzt“ mit Raum drumherum: lieber gar nicht ins Regal
        const fertig=t=>{if(!o.parent&&!cache.has(o.userData.key))return;pl.material.map=t;pl.material.needsUpdate=true;ar=ar||1;
          if(frei===false){/* noch mit Umgebung fotografiert: als gerahmtes Foto, an die Rückwand gelehnt */let hh=BOARD*.62,ww=hh*ar;if(ww>SLOT*.82){ww=SLOT*.82;hh=ww/ar}
            pl.scale.set(ww,hh,1);pl.position.set(0,hh/2+14,4);const rm=new THREE.Mesh(new THREE.BoxGeometry(ww+22,hh+22,6),new THREE.MeshStandardMaterial({color:0x1d1d1f,roughness:.6}));rm.castShadow=true;rm.position.set(0,hh/2+14,0);o.add(rm);o.rotation.x=-.1;o.userData.hinten=true}
          else{let hh=Math.min(BOARD*.92,api.hoehe(x)),ww=hh*ar;if(ww>SLOT*.88){ww=SLOT*.88;hh=ww/ar}pl.scale.set(ww,hh,1);pl.position.y=hh/2;o.add(blob(ww*.9,Math.min(90,ww*.5)))}
          pl.visible=true;platz();zeig()};
        if(TEX.has(url)){fertig(TEX.get(url));return}
        new THREE.TextureLoader().load(url,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;TEX.set(url,t);fertig(t)})})}
    return o}
  const schl=x=>x.id+'|'+(x.ts||0)+'|'+(x.daten?String(x.daten).length:0)+'|'+(x.bildUrl||x.bild||'');
  function platz(){objs.forEach(o=>{const i=o.userData.i,c=i%dims.cols,r=Math.floor(i/dims.cols);o.position.set(-dims.W/2+SLOT*(c+.5),-r*GAP,o.userData.hinten?zc-D/2+70:zObj)})}
  function bauen(list,breit,mk){L=list;if(MAT[mk])matKey=mk;
    const n=list.length,cols=Math.max(3,Math.min(breit,n)),rows=Math.max(1,Math.ceil(n/cols)),sig=cols+'x'+rows+'|'+matKey;
    if(sig!==shelfSig){shelfSig=sig;regalBauen(cols,rows)}
    /* Objekte wiederverwenden: kein Neuaufbau, kein Aufblitzen, wenn sich nur Reihenfolge/Material ändert */
    const neu=new Map();objs=list.map((x,i)=>{const k=schl(x);let o=cache.get(k);if(!o||neu.has(k)){o=objekt(x);o.userData.key=k}neu.set(k,o);o.userData.i=i;return o});
    cache.forEach((o,k)=>{if(!neu.has(k)){items.remove(o);weg(o)}});cache.clear();neu.forEach((o,k)=>cache.set(k,o));
    objs.forEach(o=>{if(o.parent!==items)items.add(o)});platz();schilder(list);einpassen();zeig()}
  function schilder(list){labs.innerHTML=list.map((x,i)=>`<div class="vl" data-i="${i}"></div>`).join('');[...labs.children].forEach((d,i)=>{d.textContent=String(list[i].name||'').replace(/ \(zuletzt\)$/,'')})}
  /* Höhe nur aus der Breite (nicht aus innerHeight, das beim Scrollen am Handy schwankt) + Kamera formatfüllend */
  function einpassen(){if(!dims)return;const w=host.clientWidth;if(innerWidth!==lastW){lastW=innerWidth;capBase=innerHeight}
    const hh=vitrineHoehe(L.length,dims.cols,w,capBase);if(Math.abs(host.clientHeight-hh)>1)host.style.height=hh+'px';groesse();
    const bw=dims.W+2*T+240,bh=dims.yTop-dims.yBot+T+150,cy=(dims.yTop+dims.yBot)/2-20,asp=w/Math.max(1,host.clientHeight),tf=Math.tan(cam.fov*Math.PI/360),dist=Math.max(bh/2/tf,bw/2/tf/asp)+D/2;
    cam.position.set(0,cy+dist*.06,dist);cam.lookAt(0,cy,0);cam.updateMatrixWorld();
    const p=new THREE.Vector3(),H=host.clientHeight,pr=(x,y,z)=>{p.set(x,y,z).project(cam);return [(p.x+1)/2*w,(1-p.y)/2*H]};
    /* Schild auf der Brettkante (wie ein Preisschild): überlappt nie ein Objekt. Ist die Kante zu schmal (Handy), kein Schild – Name steht beim Antippen. */
    [...labs.children].forEach(d=>{const i=+d.dataset.i,c=i%dims.cols,r=Math.floor(i/dims.cols),X=-dims.W/2+SLOT*(c+.5),zf=zc+D/2+.5,o=pr(X,-r*GAP,zf),u=pr(X,-r*GAP-T,zf),l=pr(X-SLOT/2,0,zf),rr=pr(X+SLOT/2,0,zf),kh=u[1]-o[1];
      d.style.display=kh<8.5?'none':'';const fs=Math.min(12,Math.max(8.5,kh*.8));d.style.fontSize=fs.toFixed(1)+'px';d.style.lineHeight=kh.toFixed(1)+'px';d.style.height=kh.toFixed(1)+'px';
      d.style.left=o[0].toFixed(1)+'px';d.style.top=o[1].toFixed(1)+'px';d.style.maxWidth=Math.max(30,rr[0]-l[0]-14).toFixed(0)+'px'});zeig()}
  function groesse(){const w=host.clientWidth,h=host.clientHeight;R.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix()}
  let lauf=false;function zeig(){if(!lauf){lauf=true;requestAnimationFrame(tick)}}
  function tick(){lauf=false;let bew=false;
    objs.forEach((o,k)=>{if(o.userData.dreh&&k!==spin){const ziel=k===hover?.6:.1;o.rotation.y+=ziel*.016;bew=true}
      const pl=o.userData.plane;if(pl&&pl.visible&&pl.material.opacity<1){pl.material.opacity=Math.min(1,pl.material.opacity+.08);bew=true}});
    R.render(sc,cam);if(erst){erst=false;host.classList.remove('vwait')}if(bew&&sichtbar&&!document.hidden)zeig()}
  let sichtbar=true;new IntersectionObserver(e=>{sichtbar=e[0].isIntersecting;if(sichtbar)zeig()}).observe(host);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)zeig()});
  let roW=0;new ResizeObserver(()=>{const w=host.clientWidth;if(w!==roW){roW=w;einpassen()}else{groesse();zeig()}}).observe(host);groesse();
  const ray=new THREE.Raycaster(),m=new THREE.Vector2();
  function treffer(ev){const r=R.domElement.getBoundingClientRect();m.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);ray.setFromCamera(m,cam);
    const h=ray.intersectObjects(objs,true).find(q=>!q.object.userData.blob&&q.object.visible);if(!h)return -1;let o=h.object;while(o&&o.userData.i===undefined)o=o.parent;return o?o.userData.i:-1}
  function markiere(i){if(i===hover)return;hover=i;R.domElement.style.cursor=i>=0?'pointer':'';[...labs.children].forEach(d=>d.classList.toggle('an',+d.dataset.i===i));zeig()}
  let down=null;
  R.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,i:treffer(e),rot:0}});
  R.domElement.addEventListener('pointermove',e=>{
    if(down&&down.i>=0&&Math.abs(e.clientX-down.x)>6&&objs[down.i]&&objs[down.i].userData.dreh){const o=objs[down.i];spin=down.i;o.rotation.y+=(e.clientX-(down.lx||down.x))*.012;down.lx=e.clientX;down.rot=1;zeig();return}
    if(e.pointerType==='mouse')markiere(treffer(e))});
  R.domElement.addEventListener('pointerleave',()=>markiere(-1));
  const los=()=>{down=null;spin=-1;zeig()};
  R.domElement.addEventListener('pointerup',e=>{if(down&&!down.rot&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8&&down.i>=0)api.oeffne(down.i);los()});
  R.domElement.addEventListener('pointercancel',los);
  return {bauen,material:k=>{bauen(L,api.breit(),k)}}}
