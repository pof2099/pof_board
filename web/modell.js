/* Drehbares Modell auf der Projektseite (26.12.2026, A13 Digital Heritage: Scan einer Säule).
   Lädt erst nach dem Antippen: three.js in derselben Fassung wie im Maker Space, dazu das GLB. Bis das erste Bild steht, bleibt das Standbild liegen;
   es ist mit genau dieser Kamera gezeichnet, darum springt nichts. Dreht ruhig von selbst, waagerecht ziehen dreht von Hand, senkrecht wischen scrollt die Seite. */
const BLICK={fov:24,hoch:16,weit:19.4,mitte:-.3,start:48};       /* Bildwinkel, Blick von oben in Grad, Abstand und Höhe der Bildmitte in Metern, Anfangsdrehung */
const RUNDE=48;                                                    /* Sekunden je Umdrehung */
export async function modell(kasten,url,{melde=()=>{},ruhig=false}={}){
  const [THREE,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
  const datei=await new Promise((ok,nein)=>new GLTFLoader().load(url,ok,e=>{if(e.total)melde(Math.min(1,e.loaded/e.total))},nein));
  const gl=new THREE.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const szene=new THREE.Scene(),teller=new THREE.Group(),rad=Math.PI/180;teller.add(datei.scene);szene.add(teller);
  datei.scene.traverse(o=>{if(o.isMesh&&o.material.map)o.material.map.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())});
  const kam=new THREE.PerspectiveCamera(BLICK.fov,1,1,60);kam.position.set(0,BLICK.mitte+Math.sin(BLICK.hoch*rad)*BLICK.weit,Math.cos(BLICK.hoch*rad)*BLICK.weit);kam.lookAt(0,BLICK.mitte,0);
  const el=gl.domElement;el.setAttribute('role','img');el.setAttribute('aria-label','3D-Modell, mit den Pfeiltasten drehen');el.tabIndex=0;
  let w=0,h=0,dreh=BLICK.start*rad,tempo=0,zug=null,ruhe=0,lauf=0,alt=performance.now(),aus=false;
  const groesse=()=>{const r=kasten.getBoundingClientRect();if(!r.width||(r.width===w&&r.height===h))return;w=r.width;h=r.height;gl.setSize(w,h,false);kam.aspect=w/h;kam.updateProjectionMatrix()};
  const male=()=>{teller.rotation.y=dreh;gl.render(szene,kam)};
  const bild=t=>{if(aus)return;lauf=requestAnimationFrame(bild);const dt=Math.min(.05,(t-alt)/1000);alt=t;if(document.hidden)return;
    if(!zug){tempo*=Math.pow(.04,dt);dreh+=tempo*dt;if(!ruhig&&t>ruhe){const an=Math.min(1,(t-ruhe)/1200);dreh+=an*dt*2*Math.PI/RUNDE}}
    groesse();male()};
  el.addEventListener('pointerdown',e=>{if(e.button>0)return;zug={x:e.clientX,t:performance.now()};tempo=0;try{el.setPointerCapture(e.pointerId)}catch(_){}});
  el.addEventListener('pointermove',e=>{if(!zug)return;const n=performance.now(),d=(e.clientX-zug.x)*.0085;dreh+=d;tempo=.7*tempo+.3*d/Math.max(.008,(n-zug.t)/1000);zug={x:e.clientX,t:n}});
  const los=()=>{if(!zug)return;if(performance.now()-zug.t>90)tempo=0;tempo=Math.max(-5,Math.min(5,tempo));zug=null;ruhe=performance.now()+2500};
  el.addEventListener('pointerup',los);el.addEventListener('pointercancel',los);
  el.addEventListener('keydown',e=>{const s=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(!s)return;e.preventDefault();e.stopPropagation();dreh+=s*.2;tempo=0;ruhe=performance.now()+2500});
  groesse();male();kasten.appendChild(el);ruhe=performance.now()+700;lauf=requestAnimationFrame(bild);
  return {el,dreh:g=>{dreh=g*rad;male()},ende(){if(aus)return;aus=true;cancelAnimationFrame(lauf);el.remove();szene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map&&o.material.map.dispose();o.material.dispose()}});gl.dispose();gl.forceContextLoss()}};
}
