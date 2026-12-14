/* pof Maker Space: Objekt im Kontext zeigen (Regal, Tisch, Fensterbank ...).
   mountKontext(THREE,{scene,cam,ctl,stage,hide:[ground...],mode:'stand'|'wand',size:()=>({w,d,h}),onChange})
   'stand': Z oben, Objekt steht bei z=0 (Vase, Stapel, Feuerzeug).
   'wand' : Y oben, Wand hinter dem Objekt bei z=wallZ(), Objekt-Mitte bei 0 (Pinnwand). */
export function mountKontext(THREE,o){
  const S=o.mode==='wand'?WAND:STAND;
  const key='pofKontext_'+(o.key||o.mode);
  let cur='cube';try{cur=localStorage.getItem(key)||'cube'}catch(e){}
  if(!S[cur])cur='cube';
  const grp=new THREE.Group();grp.name='kontext';o.scene.add(grp);
  const bg0=o.scene.background?o.scene.background.clone():null;
  /* etwas realistischer: Holzmaserung und Putzstruktur als feine Texturen statt glatter Farbe */
  const TX={};const tex=(art)=>{if(TX[art])return TX[art];const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);
    if(art==='holz'){for(let y=0;y<256;y++){const v=232+Math.round(14*Math.sin(y*0.21+Math.sin(y*0.05)*3)+Math.random()*8);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,256,1)}for(let i=0;i<40;i++){g.strokeStyle='rgba(0,0,0,.05)';g.beginPath();const y=Math.random()*256;g.moveTo(0,y);g.bezierCurveTo(80,y+6,170,y-6,256,y+3);g.stroke()}}
    else{const d=g.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4){const v=238+Math.random()*17;d.data[i]=d.data[i+1]=d.data[i+2]=v}g.putImageData(d,0,0)}
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;return TX[art]=t};
  const M={};const mat=(c,r=.8,m=0,extra)=>{const k=c+'_'+r+'_'+m+(extra?JSON.stringify(extra):'');if(M[k])return M[k];const x=Object.assign({color:c,roughness:r,metalness:m},extra||{});
    try{if(c===OAK||c===WALNUT)x.map=tex('holz');else if(c===PLASTER)x.map=tex('putz')}catch(e){}return M[k]=new THREE.MeshStandardMaterial(x)};
  const box=(w,d,h,x,y,z,c,r,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),typeof c==='object'?c:mat(c,r,m));b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;grp.add(b);return b};
  const cyl=(rt,rb,h,x,y,z,c,r,m,seg=40,rotX)=>{const g=new THREE.CylinderGeometry(rt,rb,h,seg);const b=new THREE.Mesh(g,typeof c==='object'?c:mat(c,r,m));if(rotX!==false)b.rotation.x=Math.PI/2;b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;grp.add(b);return b};
  const sph=(rad,x,y,z,c,r)=>{const b=new THREE.Mesh(new THREE.SphereGeometry(rad,28,18),mat(c,r||.7));b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;grp.add(b);return b};
  const T={THREE,box,cyl,sph,mat,grp};
  // UI
  const bar=document.createElement('div');bar.className='kx-bar';
  bar.innerHTML='<span class="kx-l">Umgebung</span>'+Object.entries(S).map(([k,v])=>`<button data-k="${k}" title="${v.t}">${v.n}</button>`).join('');
  o.stage.appendChild(bar);
  {const zb=document.createElement('button');zb.className='kx-z';zb.title='Tageszeit';zb.onclick=e=>{e.stopPropagation();const n={morgen:'mittag',mittag:'abend',abend:'morgen'}[ZT||'mittag'];try{localStorage.setItem('pofTageszeit',n)}catch(x){}zeit(n)};bar.appendChild(zb)}
  const dbar=document.createElement('div');dbar.className='kx-bar kx-d';o.stage.appendChild(dbar);mountDarstellung(THREE,{scene:o.scene,stage:o.stage,bar:dbar,key:o.key||o.mode});
  const lage=()=>{if(matchMedia('(max-width:760px)').matches){dbar.style.top='';return}dbar.style.top=(bar.offsetTop+bar.offsetHeight+6)+'px'};setTimeout(lage,50);addEventListener('resize',lage);new ResizeObserver(lage).observe(bar);
  if(!document.getElementById('kxCss')){const st=document.createElement('style');st.id='kxCss';st.textContent=`
.kx-bar{position:absolute;right:12px;top:12px;z-index:6;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:min(560px,70%);background:rgba(255,255,255,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(0,0,0,.08);border-radius:14px;padding:5px;font:12.5px/1 system-ui,-apple-system,sans-serif}
.kx-bar .kx-l{color:#777;padding:7px 6px 7px 8px}
.kx-bar.kx-d{top:58px}@media(max-width:760px){.kx-bar.kx-d{top:auto;bottom:92px}}
.kx-bar button{border:0;background:none;color:#333;border-radius:9px;padding:7px 10px;cursor:pointer;font:inherit}
.kx-bar button.on{background:#111;color:#fff}
@media(max-width:760px){.kx-bar{top:auto;bottom:44px;right:8px;left:8px;max-width:none;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;scrollbar-width:none}.kx-bar::-webkit-scrollbar{display:none}.kx-bar button{flex:none}}
html[data-theme=dunkel] .kx-bar{background:rgba(20,20,20,.78);border-color:#333}html[data-theme=dunkel] .kx-bar button{color:#ddd}html[data-theme=dunkel] .kx-bar button.on{background:#fff;color:#111}html[data-theme=dunkel] .kx-bar .kx-l{color:#999}`;document.head.appendChild(st)}
  let camSaved=null;
  function build(){
    if(S[cur]&&S[cur].lampe&&!(o.istLampe&&o.istLampe())){cur='cube'}
    while(grp.children.length){const c=grp.children.pop();c.geometry&&c.geometry.dispose()}
    const sc=S[cur];(o.hide||[]).forEach(h=>{if(h)h.visible=cur==='cube'});
    if(o.scene.background&&o.scene.background.isColor){o.scene.background.copy(cur==='cube'&&bg0?bg0:new THREE.Color(sc.bg||0xe9e5de))}
    if(cur!=='cube'){const sz=o.size?o.size():{w:100,d:100,h:100};sc.f(T,sz,o);
      /* Größenvergleich: ein Handy (147 × 71 mm) liegt rechts vorne neben dem Objekt – so sieht man sofort, wie groß es wirklich ist */
      if(o.mode!=='wand'&&cur!=='abend'){const px=sz.w/2+45,py=-Math.min(60,sz.d*0.25)-95;T.box(72,148,8,px,py,4,0x1c1c1e,.3,.2);T.box(65,140,1,px,py,8.6,0x10202f,.12,.1);T.box(10,10,1,px+18,py+58,8.8,0x2b2b2b,.3)}}
    const lampe=!!(o.istLampe&&o.istLampe());[...bar.querySelectorAll('button')].forEach(b=>{b.classList.toggle('on',b.dataset.k===cur);b.hidden=!!(S[b.dataset.k]&&S[b.dataset.k].lampe&&!lampe)});
    if(o.light&&o.light.shadow){const c=o.light.shadow.camera;if(!o.__sh)o.__sh={l:c.left,r:c.right,t:c.top,b:c.bottom,f:c.far};const big=cur==='cube'?null:1600;
      if(big){c.left=-big;c.right=big;c.top=big;c.bottom=-big;c.far=Math.max(o.__sh.f,5000)}else{c.left=o.__sh.l;c.right=o.__sh.r;c.top=o.__sh.t;c.bottom=o.__sh.b;c.far=o.__sh.f}c.updateProjectionMatrix()}
    o.onChange&&o.onChange(cur);
    /* weiches Licht: Schattenkanten weicher, warmes Fülllicht in den Umgebungen */
    if(o.light&&o.light.shadow){o.light.shadow.radius=cur==='cube'?1:5;o.light.shadow.blurSamples=16}
    hK=null;if(cur!=='cube'){hK=new THREE.HemisphereLight(0xfff4e6,0x8a8378,.35);grp.add(hK)}nl=null;
    zeit(ZT);
  }
  /* Tageszeit: Morgen = warme, tiefe Sonne mit langen Schatten · Mittag = hell, neutral, Sonne hoch, kurze Schatten ·
     Abend = draußen dunkelblau, kaum Himmelslicht, warme Zimmerlampe an. Gilt für alle Räume außer White Cube und Lampen-Abend. */
  let ZT='mittag';try{ZT=localStorage.getItem('pofTageszeit')||'mittag'}catch(e){}
  const ZP={
    morgen:{sc:0xffa95e,si:1.3,az:[-.85,-.5],el:13,amb:.6,ac:null,hs:0xffd9b3,hg:0x7a6656,hi:.42,bg:0xf3d9bd,him:0xffcf9e,env:1,lampe:0},
    mittag:{sc:0xfffcf5,si:1.45,az:[-.3,-.55],el:68,amb:1.05,ac:null,hs:0xf4f7ff,hg:0x8a8378,hi:.45,bg:null,him:0xffffff,env:1,lampe:0},
    abend:{sc:0x8fa6e6,si:.1,az:[.6,-.55],el:35,amb:.1,ac:0x9fb2e6,hs:0x34446f,hg:0x111318,hi:.2,bg:0x141b2b,him:0x1f2b4a,env:0,lampe:1}};
  let hK=null,nl=null,base=null;   // base: Lichtwerte vor der Tageszeit (+ was wir gesetzt haben, b.s)
  function zurueck(){if(!base)return;base.forEach(b=>{const x=b.L,s=b.s;if(!s)return;if(x.intensity===s.i)x.intensity=b.i;if(x.color.getHex()===s.c)x.color.copy(b.c);if(b.p&&x.position.equals(s.p))x.position.copy(b.p)});
    if(base.envWeg&&o.scene.environment===null&&!(S[cur]&&S[cur].lampe))o.scene.environment=base.env;base=null}
  function zeit(k){ZT=ZP[k]?k:'mittag';k=ZT;const L=o.light,sc=S[cur]||{};
    const zb=bar.querySelector('.kx-z');if(zb){zb.textContent={morgen:'☀︎ Morgen',mittag:'☀︎ Mittag',abend:'☾ Abend'}[k];zb.hidden=cur==='cube'||!!sc.lampe}
    if(nl){grp.remove(nl);nl=null}
    if(!L||cur==='cube'||sc.lampe){zurueck();return}
    if(!base){base=[L,...o.scene.children.filter(c=>c.isLight&&c!==L&&(c.isHemisphereLight||c.isDirectionalLight||c.isAmbientLight))].map(x=>({L:x,i:x.intensity,c:x.color.clone(),p:x===L?x.position.clone():null}));base.env=o.scene.environment}
    const P=ZP[k],e=P.el*Math.PI/180,h=Math.hypot(P.az[0],P.az[1]);
    /* Sonnenrichtung (Z oben, vorne = -y). Fensterbank: Sonne kommt von draußen durchs Fenster (hinten). Pinnwand: Y oben. */
    const v=new THREE.Vector3(P.az[0]/h*Math.cos(e),P.az[1]/h*Math.cos(e)*(sc.sonne==='hinten'?-1:1),Math.sin(e));if(o.mode==='wand')v.set(v.x,v.z,-v.y);
    base.forEach(b=>{const x=b.L;if(x===L){x.color.setHex(P.sc);x.intensity=b.i*P.si;x.position.copy(v).multiplyScalar(2600)}else{x.intensity=b.i*P.amb;if(P.ac)x.color.setHex(P.ac);else x.color.copy(b.c)}
      b.s={i:x.intensity,c:x.color.getHex(),p:x.position.clone()}});
    base.envWeg=!P.env;o.scene.environment=P.env?base.env:null;
    if(hK){hK.color.setHex(P.hs);hK.groundColor.setHex(P.hg);hK.intensity=P.hi}
    if(o.scene.background&&o.scene.background.isColor){const b0=new THREE.Color(sc.bg||0xe9e5de);o.scene.background.copy(P.bg==null?b0:k==='morgen'?b0.lerp(new THREE.Color(P.bg),.7):new THREE.Color(P.bg))}
    /* Himmel im Fenster, Oberlicht im Atelier, Lampenschirme: leuchten je nach Tageszeit */
    grp.traverse(m=>{const M=m.material;if(!M||!M.name)return;
      if(M.name==='himmel'){if(M.userData.ei==null)M.userData.ei=M.emissiveIntensity||0;M.color.setHex(P.him);if(M.emissive){M.emissive.setHex(k==='abend'?0x0c1426:P.him===0xffffff?0xcfe2ee:0xf0b98a);M.emissiveIntensity=k==='abend'?.4:M.userData.ei}}
      if(M.name==='leuchte'){M.emissive.setHex(0xffb05a);M.emissiveIntensity=P.lampe?1.6:0}});
    /* Abends: warme Zimmerlampe (im Schirm, falls die Szene eine hat) */
    if(P.lampe){const s=o.size?o.size():{w:100,d:100,h:100},p=sc.licht?new THREE.Vector3(...sc.licht):o.mode==='wand'?new THREE.Vector3(-700,500,900):new THREE.Vector3(-650,-550,Math.max(700,s.h+500));
      nl=new THREE.PointLight(0xffb468,0,0,1);nl.position.copy(p);nl.intensity=1.6*p.length();nl.castShadow=true;nl.shadow.mapSize.set(512,512);nl.shadow.bias=-0.003;nl.shadow.camera.near=20;nl.shadow.camera.far=8000;grp.add(nl)}}
  /* falls das Werkzeug selbst Licht umstellt (Optik an/aus …): neue Grundwerte übernehmen und Tageszeit neu anwenden */
  setInterval(()=>{if(!base||document.hidden)return;let neu=0;base.forEach(b=>{const x=b.L;if(!b.s)return;if(x.intensity!==b.s.i){b.i=x.intensity;neu=1}if(x.color.getHex()!==b.s.c){b.c=x.color.clone();neu=1}});if(neu)zeit(ZT)},700);
  if(o.__md==null){o.__md=o.ctl.maxDistance;o.__mp=o.ctl.maxPolarAngle}
  function frame(){const s=o.size?o.size():{w:100,d:100,h:100};const big=Math.max(s.w,s.d,s.h);
    if(cur==='cube'){o.ctl.maxDistance=o.__md;o.ctl.maxPolarAngle=o.__mp;if(camSaved){o.cam.position.copy(camSaved.p);o.ctl.target.copy(camSaved.t);camSaved=null}o.ctl.update();return}
    if(!camSaved)camSaved={p:o.cam.position.clone(),t:o.ctl.target.clone()};
    const dir=cur==='abend'?new THREE.Vector3(.38,-1,.02).normalize():o.mode==='wand'?camSaved.p.clone().sub(camSaved.t).normalize():new THREE.Vector3(Math.sin(.6)*Math.cos(.32),-Math.cos(.6)*Math.cos(.32),Math.sin(.32)).normalize();const dist=(S[cur].dist||4)*Math.max(big,o.minView||(o.mode==='wand'?500:260))*(o.mode==='wand'?1:1.5);
    const t=o.mode==='wand'?new THREE.Vector3(0,-(S[cur].ty||0)*s.h,0):new THREE.Vector3(0,0,cur==='abend'?s.h*0.1-120:s.h*0.45);
    o.ctl.target.copy(t);o.cam.position.copy(t.clone().add(dir.multiplyScalar(dist)));if(o.cam.far<dist*6){o.cam.far=dist*6;o.cam.updateProjectionMatrix()}
    /* nicht aus dem Raum heraus zoomen und nicht unter den Boden schauen */o.ctl.maxDistance=dist*1.35;if(o.mode!=='wand')o.ctl.maxPolarAngle=Math.PI*0.52;o.ctl.update()}
  /* Objekt wächst (z. B. Stapel höher) → Umgebung passt sich an, nichts geht mehr durchs Regal */
  /* (Ruckeln behoben: früher wurde der ganze Raum bei jeder kleinen Größenänderung alle 0,7 s neu gebaut, also ständig beim Ziehen am Regler.
     Jetzt nur, wenn sich die Größe um mehr als 15 % geändert hat und der Regler kurz still steht.) */
  let szBau=null,szAlt='',ruhig=0;const gross=s=>Math.max(s.w||0,s.d||0,s.h||0)||1;
  setInterval(()=>{if(cur==='cube'||document.hidden)return;const z=o.size?o.size():{w:100,d:100,h:100},k=JSON.stringify(z);ruhig=k===szAlt?ruhig+1:0;szAlt=k;
    if(!szBau){szBau=z;return}if(ruhig<1)return;const r=gross(z)/gross(szBau);if(r>1.15||r<0.87){szBau=z;build()}},600);
  /* Fürs Regal: Foto nur vom Objekt, ohne Umgebung */
  window.pofOhneUmgebung=async function(fn){if(cur==='cube')return fn();const alt=cur;cur='cube';build();frame();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));let k=null;try{k=fn()}finally{cur=alt;build();frame()}return k};
  bar.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;cur=b.dataset.k;try{localStorage.setItem(key,cur)}catch(x){}build();frame()};
  build();if(cur!=='cube')setTimeout(frame,50);
  /* Produktfoto-Studio: 3 Ansichten auf hellem Grund für Etsy (vorne, schräg, von oben), Kamera danach wie vorher */
  window.pofFotoStudio=async function(){const alt=cur,p0=o.cam.position.clone(),t0=o.ctl.target.clone(),ar0=o.ctl.autoRotate;o.ctl.autoRotate=false;if(cur!=='cube'){cur='cube';build()}
    const s=o.size?o.size():{w:100,d:100,h:100},big=Math.max(s.w,s.d,s.h),stand=o.mode!=='wand',T=stand?new THREE.Vector3(0,0,s.h*.5):new THREE.Vector3(0,0,0),D=big*2.3,out=[];
    const V=stand?[[0,.12,1],[.65,.42,1],[.25,.95,.72]]:[[0,0,1],[.5,.15,1],[0,0,.55]];
    const cv=o.stage.querySelector('canvas');
    for(const [az,el,f] of V){const d=D*f;if(stand)o.cam.position.set(T.x+Math.sin(az)*Math.cos(el)*d,T.y-Math.cos(az)*Math.cos(el)*d,T.z+Math.sin(el)*d);else o.cam.position.set(T.x+Math.sin(az)*d,T.y+Math.sin(el)*d,T.z+Math.cos(az)*d);
      o.ctl.target.copy(T);o.ctl.update();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const k=document.createElement('canvas'),sz=Math.min(cv.width,cv.height);k.width=k.height=2000;const g=k.getContext('2d');g.fillStyle='#f4f3f0';g.fillRect(0,0,2000,2000);g.drawImage(cv,(cv.width-sz)/2,(cv.height-sz)/2,sz,sz,0,0,2000,2000);
      out.push(await new Promise(r=>k.toBlob(r,'image/jpeg',.92)))}
    /* dazu: ein Bild im Raum (gewählte Umgebung oder Regal) und bei Lampen Tag/Nacht nebeneinander */
    const snap=async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));const k=document.createElement('canvas'),sz=Math.min(cv.width,cv.height);k.width=k.height=2000;k.getContext('2d').drawImage(cv,(cv.width-sz)/2,(cv.height-sz)/2,sz,sz,0,0,2000,2000);return k};
    const namen=['vorne','schraeg','oben'];
    try{const raum=alt!=='cube'&&S[alt]&&!S[alt].lampe?alt:(o.mode==='wand'?'flur':'regal');if(S[raum]){cur=raum;build();camSaved=null;frame();const k=await snap();out.push(await new Promise(r=>k.toBlob(r,'image/jpeg',.9)));namen.push('im_raum')}}catch(e){}
    try{if(o.istLampe&&o.istLampe()&&S.abend){cur='cube';build();frame();o.cam.position.set(T.x+D*.6,T.y-D*.8,T.z+D*.2);o.ctl.target.copy(T);o.ctl.update();const tag=await snap();cur='abend';build();camSaved=null;frame();const nacht=await snap();
      const k=document.createElement('canvas');k.width=2000;k.height=1000;const g=k.getContext('2d');g.drawImage(tag,0,0,2000,2000,0,0,1000,1000);g.drawImage(nacht,0,0,2000,2000,1000,0,1000,1000);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,930,2000,70);g.fillStyle='#fff';g.font='600 34px -apple-system,system-ui,sans-serif';g.fillText('Tag',40,978);g.fillText('Abend · Licht an',1040,978);
      out.push(await new Promise(r=>k.toBlob(r,'image/jpeg',.9)));namen.push('tag_nacht')}}catch(e){}
    cur='cube';build();camSaved=null;
    o.cam.position.copy(p0);o.ctl.target.copy(t0);o.ctl.autoRotate=ar0;o.ctl.update();if(alt!=='cube'){cur=alt;build();frame()}
    const files=out.map((b,i)=>new File([b],'pof_'+(o.key||'objekt')+'_'+(namen[i]||i)+'.jpg',{type:'image/jpeg'}));
    if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:'Fotos für Etsy'});return files.length}catch(e){}}
    files.forEach((f,i)=>setTimeout(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()},i*400));return files.length};
  // Reel: 6 s, 9:16, Objekt dreht sich einmal, pof-Logo unten. MP4 wenn der Browser kann, sonst WebM.
  window.pofReel=async function(onP){const alt=cur,p0=o.cam.position.clone(),t0=o.ctl.target.clone(),ar0=o.ctl.autoRotate;o.ctl.autoRotate=false;if(cur!=='cube'){cur='cube';build()}
    const s=o.size?o.size():{w:100,d:100,h:100},big=Math.max(s.w,s.d,s.h),stand=o.mode!=='wand',T=stand?new THREE.Vector3(0,0,s.h*.5):new THREE.Vector3(0,0,0),D=big*2.6;
    const cv=o.stage.querySelector('canvas'),W=1080,H=1920,k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d');
    const logo=new Image();logo.src='data:image/svg+xml;utf8,'+encodeURIComponent((window.parent&&window.parent.pofLogoSVG&&window.parent.POF_LOGOS)?window.parent.pofLogoSVG(window.parent.POF_LOGOS[0]):'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"><text x="0" y="32" font-size="34" font-family="Helvetica">pof</text></svg>');
    const typ=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));if(!typ)throw new Error('kein Video');
    const st=k.captureStream(30),rec=new MediaRecorder(st,{mimeType:typ,videoBitsPerSecond:8e6}),parts=[];rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
    const fertig=new Promise(r=>rec.onstop=r);rec.start(200);const DAUER=6000,t00=performance.now();
    for(let i=0,q=0;q<1;i++){q=Math.min(1,(performance.now()-t00)/DAUER);const N=1,a=q*Math.PI*2,el=.28;if(stand)o.cam.position.set(T.x+Math.sin(a)*Math.cos(el)*D,T.y-Math.cos(a)*Math.cos(el)*D,T.z+Math.sin(el)*D);else o.cam.position.set(T.x+Math.sin(a*.25)*D*.4,T.y,T.z+D);
      o.ctl.target.copy(T);o.ctl.update();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      g.fillStyle='#f4f3f0';g.fillRect(0,0,W,H);const sw=Math.min(cv.width,cv.height*W/H),sh=sw*H/W;g.drawImage(cv,(cv.width-sw)/2,(cv.height-sh)/2,sw,sh,0,0,W,H);
      try{if(logo.complete)g.drawImage(logo,W/2-70,H-190,140,140*logo.height/Math.max(1,logo.width))}catch(e){}
      onP&&onP(q)}
    rec.stop();await fertig;o.cam.position.copy(p0);o.ctl.target.copy(t0);o.ctl.autoRotate=ar0;o.ctl.update();if(alt!=='cube'){cur=alt;build()}
    const f=new File([new Blob(parts,{type:typ})],'pof_'+(o.key||'objekt')+'_reel.'+(typ.includes('mp4')?'mp4':'webm'),{type:typ.split(';')[0]});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Reel'});return f}catch(e){}}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();return f};
  return {refresh:()=>{build()},get:()=>cur,set:k=>{if(S[k]){cur=k;build();frame()}},group:grp};
}

/* ---------- Stehende Objekte (mm, Z oben, Objekt auf z=0) ---------- */
const WOOD=0xb98a5e,OAK=0xc9a57a,WALNUT=0x6e4a33,PLASTER=0xf1ede6,WHITE=0xf7f6f3;
function books(T,x0,y,z,n,dir=1,maxH=230){const C=[0x2f4a6d,0xd8c9a8,0x8c3b2e,0x1f1f1f,0xe7e1d4,0x5d7a5a,0xc76b3a,0x3c3c46];let x=x0;
  for(let i=0;i<n;i++){const w=18+((i*37)%22),h=maxH*(.72+((i*53)%28)/100),d=150+((i*29)%40);T.box(w,d,h,x+dir*w/2,y,z+h/2,C[i%C.length],.85);x+=dir*(w+1)}return x}
function plant(T,x,y,z,s=1){T.cyl(55*s,42*s,110*s,x,y,z+55*s,0xd9cbb8,.9);for(let i=0;i<9;i++){const a=i*2.4,r=25*s+(i%3)*12*s;T.sph(32*s,x+Math.cos(a)*r,y+Math.sin(a)*r,z+130*s+(i%4)*28*s,0x4f7a46,.9)}}
const STAND={
  cube:{n:'White Cube',t:'Nur das Objekt'},
  regal:{n:'Regal',t:'Auf einem Wandregal mit Büchern',bg:0xebe6dd,dist:3.2,f(T,s){const L=Math.max(1100,s.w*2.6),D=Math.max(240,s.d+50),TH=26;
    T.box(4000,20,2400,0,D/2+10,600,PLASTER,1);T.box(L,D,TH,0,0,-TH/2,OAK,.7);T.box(L,D,TH,0,0,Math.max(420,s.h+180)-TH/2,OAK,.7);
    for(const x of[-L/2+120,L/2-120]){T.box(12,D*.7,60,x,D*.15,-TH-30,0x2b2b2b,.5,.4)}
    books(T,Math.max(s.w/2+70,120),-10,0,9,1,240);T.box(160,120,40,-Math.max(s.w/2+170,230),0,20,0xe9e2d6,.9);T.box(140,110,30,-Math.max(s.w/2+170,230),0,55,0x2f4a6d,.9);
    books(T,-L/2+30,-10,Math.max(420,s.h+180),7,1,210);plant(T,L/2-150,0,Math.max(420,s.h+180),.8)}},
  tisch:{n:'Esstisch',t:'In der Mitte vom Esstisch',bg:0xe7e2da,dist:3.6,f(T,s){const TH=32;
    T.box(6000,6000,10,0,0,-760,0xb9b1a5,.95);T.box(1900,950,TH,0,0,-TH/2,OAK,.6);
    for(const[x,y]of[[-880,-400],[880,-400],[-880,400],[880,400]])T.box(55,55,730,x,y,-TH-365,OAK,.6);
    T.box(1700,330,2,0,0,1,0xd8d2c4,1);
    for(const x of[-560,560])for(const y of[-300,300]){T.cyl(135,120,14,x,y,7,WHITE,.35);T.cyl(36,30,120,x+(x<0?150:-150),y*0.82,60,0xdfe8ea,.1,0,32)}
    for(const x of[-560,560])for(const y of[-640,640]){T.box(450,440,45,x,y,-300,WALNUT,.7);T.box(450,40,430,x,y+(y<0?-200:200),-120,WALNUT,.7);for(const lx of[-195,195])for(const ly of[-190,190])T.box(36,36,438,x+lx,y+ly,-541,WALNUT,.7)}
    T.cyl(110,110,55,-Math.max(s.w/2+170,220),40,28,0xe6dccb,.8);for(let i=0;i<5;i++)T.sph(34,-Math.max(s.w/2+170,220)+((i*37)%50-25),40+((i*23)%40-20),70+(i%2)*20,[0xe0a33a,0xb5452f,0x8fae4f][i%3],.6)}},
  /* Fensterbank als geschlossenes Zimmer: Wand rundum zu (nur die Fensteröffnung), Laibung, Rahmen mit Glas, Boden, Decke,
     Seitenwände, Heizkörper; draußen ein Himmel mit Bäumen statt Leere. Sonne kommt von draußen durchs Fenster. */
  fenster:{n:'Fensterbank',t:'Auf der Fensterbank im Zimmer',bg:0xe8eef2,dist:3.2,sonne:'hinten',licht:[-900,-1300,1300],f(T,s){const TH=30,OF=Math.max(0,s.d/2+30-110),W=Math.max(1200,s.w*2.2),WH=Math.max(1250,s.h+500),
      FL=-900,CE=Math.max(1750,WH+450),RW=Math.max(5000,W+2400),RD=4600,WD=220,YW=220+OF,yi=YW-WD/2,yf=YW-25,TR=T.THREE;
    // Fensterbank reicht bis an den Rahmen
    const sy0=-170;T.box(W+300,yf-35-sy0,TH,0,(sy0+yf-35)/2,-TH/2,0xd9d6cf,.45);
    // Wand: unten, links, rechts, oben – nur das Fenster ist offen
    T.box(RW,WD,-TH-FL,0,YW,(FL-TH)/2,PLASTER,1);
    for(const sx of[-1,1]){const bw=(RW-W)/2;T.box(bw,WD,CE+TH,sx*(W/2+bw/2),YW,(CE-TH)/2,PLASTER,1)}
    T.box(W,WD,CE-WH,0,YW,(WH+CE)/2,PLASTER,1);
    // Zimmer: Boden, Decke, Seitenwände, Wand gegenüber, Sockelleiste
    T.box(RW,RD,20,0,yi-RD/2,FL-10,OAK,.7);T.box(RW,RD,20,0,yi-RD/2,CE+10,WHITE,1);
    for(const sx of[-1,1])T.box(20,RD,CE-FL,sx*(RW/2+10),yi-RD/2,(CE+FL)/2,PLASTER,1);
    T.box(RW,20,CE-FL,0,yi-RD-10,(CE+FL)/2,PLASTER,1);T.box(RW,14,70,0,yi-7,FL+35,WHITE,.6);
    // Heizkörper unter dem Fenster
    const hw=Math.min(W-100,1000);T.box(hw,70,480,0,yi-75,FL+170+240,WHITE,.45);for(let x=-hw/2+40;x<hw/2;x+=80)T.box(30,10,460,x,yi-115,FL+170+240,0xeeeeec,.45);
    // Fensterrahmen in der Laibung (+ Mittelpfosten), Glas wirft keinen Schatten
    const fr=0xf6f6f4;T.box(W,70,60,0,yf,30,fr,.5);T.box(W,70,60,0,yf,WH-30,fr,.5);for(const sx of[-1,1])T.box(60,70,WH,sx*(W/2-30),yf,WH/2,fr,.5);T.box(50,64,WH-120,0,yf,WH/2,fr,.5);
    const gl=T.box(W-120,4,WH-120,0,yf,WH/2,new TR.MeshStandardMaterial({color:0xe6f1f6,transparent:true,opacity:.1,roughness:.05,depthWrite:false}));gl.castShadow=false;
    // draußen: Himmel mit Horizont und Bäumen (leuchtet selbst, Farbe je nach Tageszeit)
    const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#8fbde3');gr.addColorStop(.58,'#e4eef3');gr.addColorStop(.6,'#9fb092');gr.addColorStop(1,'#7c8c70');g.fillStyle=gr;g.fillRect(0,0,64,256);
    g.fillStyle='#6f8566';for(let i=0;i<9;i++){g.beginPath();g.arc(i*8,150+(i%3)*4,6+(i*7)%6,0,7);g.fill()}
    const tx=new TR.CanvasTexture(c);tx.colorSpace=TR.SRGBColorSpace||tx.colorSpace;tx.wrapS=TR.RepeatWrapping;tx.repeat.set(6,1);
    const sky=new TR.Mesh(new TR.PlaneGeometry(14000,9000),new TR.MeshBasicMaterial({map:tx,name:'himmel'}));sky.rotation.x=Math.PI/2;sky.position.set(0,YW+3000,FL-200+.08*9000);T.grp.add(sky);
    plant(T,-Math.max(s.w/2+200,260),-40,0,.9);T.box(120,90,10,Math.max(s.w/2+160,220),-40,5,0x8a6a4a,.8)}},
  sideboard:{n:'Sideboard',t:'Auf dem Sideboard, Bild an der Wand',bg:0xe9e4dc,dist:4.8,licht:[-560,60,520],f(T,s){const OF=Math.max(0,s.d/2+30-250);
    T.box(5000,20,2600,0,260+OF,600,0xece6dc,1);T.box(6000,5000,10,0,250+OF-2500,-705,0xb8ad9e,.9);T.box(1600,420+OF,40,0,40+OF/2,-20,WALNUT,.55);T.box(1580,400+OF,640,0,40+OF/2,-360,WALNUT,.6);
    for(const x of[-395,0,395])T.box(4,6,600,x,-162,-360,0x3a2818,.8);T.box(1000,6,10,0,250,-700,0x222222,.5);
    T.box(620,30,780,180,240+OF,620,0xf5f3ef,.7);T.box(540,6,700,180,224+OF,620,0x3e5468,.85);
    T.cyl(70,70,360,-560,60,180,0xd9cdbb,.6);T.cyl(10,10,120,-560,60,420,0x333333,.4,.5);T.cyl(150,40,170,-560,60,540,T.mat(0xf3e9d6,.9,0,{name:'leuchte'}),.9,0,40).castShadow=false;
    books(T,Math.max(s.w/2+120,180),60,0,5,1,220);T.box(260,190,32,Math.max(s.w/2+250,320),60,16,0x2f4a6d,.8);T.box(240,175,26,Math.max(s.w/2+250,320),60,45,0xd8c9a8,.8)}},
  abend:{lampe:1,n:'Abend (Lampe)',t:'Hängt über dem Esstisch, abends, Licht an',bg:0x15120f,dist:5.2,f(T,s){const fl=-1350,tz=-620,ce=s.h+820;
    const fM=T.mat(0x3a2a1f,.8),wM=T.mat(0x2a2622,1),tM=T.mat(0x6e4a33,.55);
    const fp=new T.THREE.Mesh(new T.THREE.PlaneGeometry(6000,6000),fM);fp.position.set(0,0,fl);fp.receiveShadow=true;T.grp.add(fp);
    const wl=new T.THREE.Mesh(new T.THREE.PlaneGeometry(6000,3600),wM);wl.rotation.x=Math.PI/2;wl.position.set(0,900,fl+1800);wl.receiveShadow=true;T.grp.add(wl);
    const cl=new T.THREE.Mesh(new T.THREE.PlaneGeometry(6000,6000),T.mat(0x1d1a17,1));cl.rotation.x=Math.PI;cl.position.set(0,0,ce);T.grp.add(cl);
    T.box(1800,900,34,0,0,tz-17,tM);[[-820,-380],[820,-380],[-820,380],[820,380]].forEach(([x,y])=>T.box(60,60,tz-fl-34,x,y,fl+(tz-fl-34)/2,WALNUT,.6));
    T.cyl(40,40,6,0,0,ce-3,0x202020,.4,.6);
    /* Teller, Gläser, Kerze für Maßstab */
    [[-420,-120],[420,140]].forEach(([x,y])=>T.cyl(130,110,14,x,y,tz+7,0xf2efe8,.4));T.cyl(38,30,120,140,-260,tz+60,0xdfe6e8,.1);plant(T,-80,300,tz,0.7);
    /* Bild an der Wand */T.box(560,20,400,-760,890,tz+700,0x1b1b1b,.6);T.box(500,22,340,-760,888,tz+700,0x4a4034,.9)}},
  atelier:{n:'Atelier',t:'Auf einem Sockel im hellen Atelier, Betonboden',bg:0xdedbd5,dist:3.4,f(T,s){const SH=Math.max(160,s.w*0.9),SO=420;
    const fl=new T.THREE.Mesh(new T.THREE.PlaneGeometry(8000,8000),T.mat(0x9d9a94,.92));fl.position.set(0,0,-SO);fl.receiveShadow=true;T.grp.add(fl);
    T.box(SH*1.6,SH*1.6,SO,0,0,-SO/2,0xf2f0ec,.85);
    T.box(6000,30,3000,0,1400,-SO+1500,0xeeebe5,1);const glas=new T.THREE.MeshStandardMaterial({color:0xdfeaf2,emissive:0xcfe2ee,emissiveIntensity:.8,roughness:1,name:'himmel'});T.box(1600,8,1800,-700,1380,-SO+1300,glas);
    for(const x of[-1500,-700,100])T.box(40,40,1800,x,1370,-SO+1300,0x2b2b2b,.5,.3);T.box(1640,40,40,-700,1370,-SO+400,0x2b2b2b,.5,.3);T.box(1640,40,40,-700,1370,-SO+2200,0x2b2b2b,.5,.3);
    plant(T,Math.max(s.w/2+SH,500),300,-SO,1.3)}},
  couch:{lampe:1,n:'Couchtisch',t:'Auf dem runden Couchtisch',bg:0xe6e1d8,dist:3.8,f(T,s){
    T.box(8000,8000,10,0,0,-410,0xa89f92,.95);T.box(2400,1600,8,0,0,-404,0xd9d2c4,1);
    T.cyl(450,450,30,0,0,-15,0xf0ece4,.5,0,72);T.cyl(60,90,380,0,0,-215,0xf0ece4,.5);
    T.box(2200,900,420,0,1200,-200,0x8a8f86,.95);T.box(2200,220,820,0,1560,0,0x8a8f86,.95);
    T.box(220,160,30,-Math.max(s.w/2+130,190),-90,15,0x1f1f1f,.8);T.box(200,150,22,-Math.max(s.w/2+130,190),-90,41,0xc76b3a,.8);T.cyl(45,40,95,Math.max(s.w/2+120,170),60,48,0xe9e4dc,.4)}},
};
/* ---------- Wand (Pinnwand; mm, Y oben, Brett-Mitte 0, Wand hinten) ---------- */
const WAND={
  cube:{n:'White Cube',t:'Nur das Brett'},
  flur:{n:'Flur',t:'Im Flur, Mitte auf 1,45 m',bg:0xebe6de,dist:3.0,ty:.3,f(T,s,o){const z0=(o.wallZ?o.wallZ():-12),fl=-1450;const fx=(T.THREE);
    wallY(T,z0,0xe9e2d6);floorY(T,fl,0xb08a63);T.box(6000,80,16,0,fl+40,z0+8,0xf4f1ea,.6);
    T.box(1200,450,420,-s.w/2-760,fl+225,z0+230,0xf0ece4,.7);T.box(1160,30,400,-s.w/2-760,fl+460,z0+230,OAK,.6);
    T.box(80,80,12,s.w/2+320,-250,z0+6,0xf7f7f5,.4);T.box(30,40,6,s.w/2+320,-250,z0+15,0xe9e9e6,.4);
    for(let i=0;i<4;i++)T.cyl(10,10,60,-s.w/2-520-i*160,250,z0+30,0x222222,.4,.6,16);
    T.box(560,980,60,-s.w/2-620,-160,z0+150,0x3c4a5a,.9).rotation.z=0.04}},
  schreibtisch:{n:'Schreibtisch',t:'Über dem Schreibtisch',bg:0xe9e5de,dist:2.8,ty:.55,f(T,s,o){const z0=(o.wallZ?o.wallZ():-12),top=-s.h/2-230,fl=top-740;
    wallY(T,z0,0xefebe4);floorY(T,fl,0xa98763);
    T.box(1600,30,720,0,top-15,z0+380,OAK,.55);for(const x of[-760,760])T.box(40,710,680,x,top-30-355,z0+380,0x2b2b2b,.5,.3);
    T.box(320,14,220,-180,top+7,z0+420,0xbfc2c6,.35,.6);T.box(320,210,8,-180,top+110,z0+305,0x1d1d1f,.3,.4).rotation.x=-0.25;
    T.cyl(80,80,14,420,top+7,z0+260,0x222222,.4,.4,32,false);T.cyl(8,8,420,420,top+220,z0+260,0x222222,.4,.4,12,false);T.cyl(30,90,120,420,top+400,z0+300,0x222222,.4,.4,32,false).rotation.x=0.6;
    T.box(500,460,40,0,top-260,z0+900,0x2f2f2f,.8);T.box(500,520,40,0,top+20,z0+1110,0x2f2f2f,.8)}},
  werkstatt:{n:'Werkstatt',t:'Werkbank mit 3D-Drucker',bg:0xdcdad6,dist:3.0,ty:.6,f(T,s,o){const z0=(o.wallZ?o.wallZ():-12),top=-s.h/2-260,fl=top-900;
    wallY(T,z0,0xcfccc6);floorY(T,fl,0x8d8f91);
    T.box(2000,50,700,0,top-25,z0+360,0xc9a46a,.75);for(const x of[-940,940])T.box(60,880,60,x,top-470,z0+650,0x3a3a3a,.6,.3);T.box(1900,40,640,0,fl+200,z0+360,0xc9a46a,.75);
    T.box(400,420,400,560,top+210,z0+260,0x2a2a2a,.5,.2);T.box(380,10,380,560,top+50,z0+260,0x111111,.4);T.box(360,360,6,560,top+230,z0+462,0x9fb6c8,.1,.1);
    for(let i=0;i<5;i++)T.cyl(40,40,70,-700+i*95,top+35,z0+180,[0xd2462f,0xf2f0ea,0x1f1f21,0x2f6fd0,0xf2c633][i],.5,0,28,false)}},
  kueche:{n:'Küche',t:'Über der Arbeitsplatte, Fliesen',bg:0xe6e4df,dist:3.0,ty:.5,f(T,s,o){const z0=(o.wallZ?o.wallZ():-12),top=-s.h/2-200,fl=top-900;
    wallY(T,z0,0xf2f0ec);floorY(T,fl,0x9a9a96);
    const tile=T.mat(0xf6f5f2,.3);for(let y=top;y<s.h/2+300;y+=100)for(let x=-1500;x<1500;x+=100)T.box(98,98,6,x+50,y+50,z0+3,tile);
    T.box(3000,40,620,0,top-20,z0+310,0x3a3936,.4);T.box(3000,860,600,0,top-470,z0+300,0xe8e5df,.6);
    T.cyl(110,110,260,-700,top+130,z0+200,0xb7b2a8,.4,.6,32,false);T.box(360,24,240,600,top+12,z0+180,0xb9865a,.7)}},
};
function wallY(T,z,c){const w=new T.THREE.Mesh(new T.THREE.PlaneGeometry(8000,6000),T.mat(c,1));w.position.set(0,0,z-.5);w.receiveShadow=true;T.grp.add(w)}
function floorY(T,y,c){const f=new T.THREE.Mesh(new T.THREE.PlaneGeometry(8000,6000),T.mat(c,.9));f.rotation.x=-Math.PI/2;f.position.set(0,y,2000);f.receiveShadow=true;T.grp.add(f)}

/* ---------- Darstellung: Farbe, Arctic (alles weiß), Technisch (weiß mit schwarzen Kanten, wie Rhino „Technisch“), S/W ---------- */
export function mountDarstellung(THREE,o){
  const D={farbe:'Farbe',technisch:'Technisch'}; /* Arctic und S/W sind vorerst raus (gespeicherte Wahl fällt auf Farbe zurück) */const key='pofDarst_'+(o.key||'x');
  let cur='farbe';try{cur=localStorage.getItem(key)||'farbe'}catch(e){}if(!D[cur])cur='farbe';
  const W=new THREE.MeshStandardMaterial({color:0xf6f5f2,roughness:.92,metalness:0});
  const T=new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const LM=new THREE.LineBasicMaterial({color:0x111111});
  const bg0=o.scene.background&&o.scene.background.isColor?o.scene.background.clone():null;let bgSaved=null;
  o.bar.innerHTML='<span class="kx-l">Darstellung</span>'+Object.entries(D).map(([k,n])=>`<button data-d="${k}">${n}</button>`).join('');
  const canvas=()=>o.stage.querySelector('canvas');
  function tick(){const M=cur==='arctic'?W:cur==='technisch'?T:null;
    o.scene.traverse(m=>{if(m.isLineSegments&&m.userData._kante)return;
      if(!m.isMesh)return;if(m.userData._dmOrig===undefined&&M){if(m.material===W||m.material===T)return;m.userData._dmOrig=m.material;m.material=M}
      else if(m.userData._dmOrig!==undefined){if(!M){m.material=m.userData._dmOrig;delete m.userData._dmOrig}else if(m.material!==M){if(m.material!==W&&m.material!==T)m.userData._dmOrig=m.material;m.material=M}}
      // Kanten
      if(cur==='technisch'&&m.geometry&&m.visible){const g=m.geometry,n=g.attributes.position?g.attributes.position.count:0;
        if(n&&n<250000&&m.userData._kGeo!==g.uuid){if(m.userData._k){m.remove(m.userData._k);m.userData._k.geometry.dispose()}
          const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,28),LM);e.userData._kante=1;e.raycast=()=>{};m.add(e);m.userData._k=e;m.userData._kGeo=g.uuid}}
      else if(m.userData._k){m.remove(m.userData._k);m.userData._k.geometry.dispose();delete m.userData._k;delete m.userData._kGeo}});
    const c=canvas();if(c)c.style.filter=cur==='sw'?'grayscale(1) contrast(1.08)':'';
    if(o.scene.background&&o.scene.background.isColor){if(cur==='arctic'||cur==='technisch'){if(!bgSaved)bgSaved=o.scene.background.clone();o.scene.background.set(0xffffff)}else if(bgSaved){o.scene.background.copy(bgSaved);bgSaved=null}}}
  function set(k){cur=k;try{localStorage.setItem(key,k)}catch(e){}[...o.bar.querySelectorAll('[data-d]')].forEach(b=>b.classList.toggle('on',b.dataset.d===k));tick()}
  o.bar.onclick=e=>{const b=e.target.closest('[data-d]');if(b)set(b.dataset.d)};
  set(cur);setInterval(()=>{if(cur!=='farbe'||bgSaved)tick()},600);
  return {set,get:()=>cur};
}
