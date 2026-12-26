/* Druckzeit, Filament und Kosten schätzen (Druckerliste + eigene Drucker), aus der Geometrie in mm.
   Geeicht am 26.12.2026 an zehn echten Slices (X2D-Profil, 2 Wände, 15 % Füllung, Spiralvase): Gramm −14 bis +9 %, Zeit am X2D −34 bis +23 %.
   Bei den anderen Druckern ist die Zeit ungeprüft. Der Slicer weiß es am Ende genau.
   Seit 26.12.2026 auch: passt jedes Teil aufs Bett (Breite, Tiefe, Höhe, notfalls gedreht)? Und pofRollen: Bild, Rest und Bedarf einer Filamentrolle
   (Druck-Dialog, Drucker-Seite und Lager rechnen damit gleich). */
(function(){
  /* Drucker: Name, Bauraum x/y/z (mm), Gramm pro Stunde bei Standard-Einstellungen. Eigene Drucker kommen dazu (localStorage + Cloud).
     Bauräume der Bambu-Drucker aus den Profilen von Bambu Studio 2.07 (printable_area, printable_height; X2D mit der ersten Düse, die zweite reicht 235 × 256 × 256). */
  const LISTE={A1:{n:'Bambu A1',b:[256,256,256],gh:17},AMINI:{n:'Bambu A1 mini',b:[180,180,180],gh:15},P1P:{n:'Bambu P1P',b:[256,256,250],gh:26},P1S:{n:'Bambu P1S',b:[256,256,250],gh:26},
    X1C:{n:'Bambu X1C',b:[256,256,250],gh:28},X2D:{n:'Bambu X2D',b:[256,256,261],gh:36},H2D:{n:'Bambu H2D',b:[350,320,325],gh:30},
    MK4:{n:'Prusa MK4/MK4S',b:[250,210,220],gh:18},CORE1:{n:'Prusa Core One',b:[250,220,270],gh:24},MINI:{n:'Prusa MINI+',b:[180,180,180],gh:12},
    K1:{n:'Creality K1',b:[220,220,250],gh:26},K1MAX:{n:'Creality K1 Max',b:[300,300,300],gh:28},E3V3:{n:'Creality Ender-3 V3',b:[220,220,250],gh:22},
    CC:{n:'Elegoo Centauri Carbon',b:[256,256,256],gh:24},N4P:{n:'Elegoo Neptune 4 Pro',b:[225,225,265],gh:20},
    KOBRA3:{n:'Anycubic Kobra 3',b:[250,250,260],gh:20},KS1:{n:'Anycubic Kobra S1',b:[250,250,250],gh:24}};
  const EK='pofDruckerEigen';let EIGEN=[];try{EIGEN=JSON.parse(localStorage.getItem(EK)||'[]')||[]}catch(e){}
  function alle(){const o=Object.assign({},LISTE);EIGEN.forEach(d=>{if(d&&d.id)o[d.id]={n:d.n,b:d.b,gh:d.gh||18,eigen:1}});return o}
  const TOP=(()=>{try{return window.top.claude?window.top:window.parent}catch(e){return window.parent}})();
  async function cloud(schreiben){try{if(!TOP||!TOP.claude)return;const db=await TOP.claude.use('db'),d=db.doc('maker/drucker_eigene');
    if(schreiben){await d.set({list:EIGEN,ts:Date.now()});return}const r=await d.get();if(r.exists&&Array.isArray(r.data().list)){EIGEN=r.data().list;try{localStorage.setItem(EK,JSON.stringify(EIGEN))}catch(e){}}}catch(e){}}
  function speichern(){try{localStorage.setItem(EK,JSON.stringify(EIGEN))}catch(e){}cloud(true)}
  const get=()=>{let k='A1';try{k=localStorage.getItem('pofDrucker')||'A1'}catch(e){}k=String(k);if(!alle()[k])k=k.toUpperCase();return alle()[k]?k:'A1'};
  const set=k=>{try{localStorage.setItem('pofDrucker',k)}catch(e){}window.dispatchEvent(new CustomEvent('pofdrucker',{detail:k}))};
  /* Dialog „Eigener Drucker“: Name + Bauraum x/y/z */
  function eigenDialog(fertig,alt){const m=document.createElement('div');m.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.45 var(--ui,system-ui),sans-serif';
    const f=(id,l,v,t)=>`<label style="display:flex;flex-direction:column;gap:3px;flex:1;color:var(--mute);font-size:12px">${l}<input data-i="${id}" type="${t||'number'}" value="${v}" style="background:var(--card);border:1px solid var(--line2);color:var(--ink);border-radius:var(--r-ctl,6px);padding:8px;font:inherit;min-width:0"></label>`;
    const d=alt||{n:'',b:[220,220,250],gh:18};
    m.innerHTML=`<div style="background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-frame,3px);width:min(420px,92vw);padding:20px"><h3 style="margin:0 0 10px;font-size:18px;font-weight:600;letter-spacing:-.02em">Eigener Drucker</h3>
      <div style="display:flex;gap:8px">${f('n','Name',d.n,'text')}</div><p style="margin:12px 0 4px;color:var(--mute)">Bauraum in mm</p><div style="display:flex;gap:8px">${f('x','Breite (x)',d.b[0])}${f('y','Tiefe (y)',d.b[1])}${f('z','Höhe (z)',d.b[2])}</div>
      <div style="display:flex;gap:8px;margin-top:8px">${f('gh','Gramm pro Stunde (ungefähr)',d.gh||18)}</div><p data-f style="color:var(--amber);min-height:1em;margin:8px 0 0"></p>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">${alt?'<button data-del style="margin-right:auto;border:1px solid var(--line2);background:none;color:var(--red);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer">Löschen</button>':''}<button data-x style="border:1px solid var(--line2);background:none;color:var(--ink);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer">Abbrechen</button><button data-ok style="border:1px solid var(--ink);background:var(--ink);color:var(--bg);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer">Speichern</button></div></div>`;
    document.body.appendChild(m);const q=i=>m.querySelector(`[data-i="${i}"]`);const zu=k=>{m.remove();fertig&&fertig(k)};
    m.onclick=e=>{if(e.target===m)zu(null)};m.querySelector('[data-x]').onclick=()=>zu(null);
    const del=m.querySelector('[data-del]');if(del)del.onclick=()=>{EIGEN=EIGEN.filter(x=>x.id!==alt.id);speichern();set('A1');zu('A1')};
    m.querySelector('[data-ok]').onclick=()=>{const n=q('n').value.trim(),b=['x','y','z'].map(i=>Math.round(+q(i).value)),gh=+q('gh').value||18;
      if(!n){m.querySelector('[data-f]').textContent='Bitte einen Namen eingeben.';return}if(b.some(v=>!(v>=50&&v<=2000))){m.querySelector('[data-f]').textContent='Bauraum: je 50–2000 mm.';return}
      const id=alt?alt.id:'EIGEN_'+Date.now().toString(36);const neu={id,n,b,gh};EIGEN=EIGEN.filter(x=>x.id!==id).concat(neu);speichern();set(id);zu(id)};setTimeout(()=>q('n').focus(),30)}
  const wahl=(k,auchEigen)=>Object.entries(alle()).map(([id,d])=>`<option value="${id}"${id===k?' selected':''}>${d.n}${d.eigen?' (eigen)':''} · ${d.b.join('×')}</option>`).join('')+(auchEigen?'<option value="+">+ Eigener Drucker …</option>'+(alle()[k]&&alle()[k].eigen?'<option value="~">Eigenen Drucker bearbeiten …</option>':''):'');
  window.pofDruckerWahl={liste:alle,get,set,eigenDialog,optionen:wahl,eigen:()=>EIGEN,bearbeiten:(k,cb)=>eigenDialog(cb,EIGEN.find(x=>x.id===k))};
  cloud(false);
  const DICHTE=1.26;                                 // PLA, wie im X2D-Profil
  /* Ein Preis für alle: Durchschnitt deiner Rollen (Aufträge & Lager), sonst der Wert von der Drucker-Seite, sonst 22 € je kg */
  const eurKg=()=>{const z=k=>{try{return parseFloat(String(localStorage.getItem(k)||'').replace(',','.'))}catch(e){return NaN}};const a=z('pofPreisG')*1000,b=z('pofFilamentEurKg');return a>0?a:b>0?b:22};
  window.pofEurKg=eurKg;
  function stats(V,F){ // V: flache Liste x,y,z (mm); F: Indizes (oder null = jedes Dreieck 3 Punkte)
    let vol=0,area=0,oben=0,unten=0,seite=0,zmin=1e9,zmax=-1e9,xmin=1e9,xmax=-1e9,ymin=1e9,ymax=-1e9;const n=F?F.length:V.length/3;
    for(let i=0;i<n;i+=3){const a=(F?F[i]:i)*3,b=(F?F[i+1]:i+1)*3,c=(F?F[i+2]:i+2)*3;
      const ax=V[a],ay=V[a+1],az=V[a+2],bx=V[b],by=V[b+1],bz=V[b+2],cx=V[c],cy=V[c+1],cz=V[c+2];
      vol+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;const kx=uy*vz-uz*vy,ky=uz*vx-ux*vz,kz=ux*vy-uy*vx;area+=Math.hypot(kx,ky,kz)/2;seite+=Math.hypot(kx,ky)/2;if(kz>0)oben+=kz/2;else unten-=kz/2;
      zmin=Math.min(zmin,az,bz,cz);zmax=Math.max(zmax,az,bz,cz);xmin=Math.min(xmin,ax,bx,cx);xmax=Math.max(xmax,ax,bx,cx);ymin=Math.min(ymin,ay,by,cy);ymax=Math.max(ymax,ay,by,cy)}
    if(vol<0)[oben,unten]=[unten,oben];return{vol:Math.abs(vol)/1000,area:area/100,seite:seite/100,oben:oben/100,unten:unten/100,h:zmax-zmin,x:xmax-xmin,y:ymax-ymin}} // cm³, cm², mm
  /* Einzelne Teile: Dreiecke mit gemeinsamer Ecke gehören zusammen, ebenso Körper, deren Kästen sich berühren (Schrift auf dem Schild, Griff an der Kanne).
     So meldet ein Satz aus mehreren Teilen nebeneinander keinen Fehlalarm. Läuft nur, wenn das Ganze nicht ohnehin aufs Bett passt. */
  function stuecke(V,F){const n=F?F.length:V.length/3,id=new Map(),P=[],pt=new Int32Array(n);
    for(let i=0;i<n;i++){const a=(F?F[i]:i)*3,k=Math.round(V[a]*20)+','+Math.round(V[a+1]*20)+','+Math.round(V[a+2]*20);let j=id.get(k);if(j===undefined){j=P.length;id.set(k,j);P.push(j)}pt[i]=j}
    const f=j=>{while(P[j]!==j)j=P[j]=P[P[j]];return j};
    for(let i=0;i<n;i+=3){const a=f(pt[i]);P[f(pt[i+1])]=a;P[f(pt[i+2])]=a}
    const K=new Map();for(let i=0;i<n;i++){const w=f(pt[i]),a=(F?F[i]:i)*3,x=V[a],y=V[a+1],z=V[a+2];let k=K.get(w);if(!k)K.set(w,k={a:[x,y,z],b:[x,y,z],p:new Map()});
      for(let q=0;q<3;q++){const v=V[a+q];if(v<k.a[q])k.a[q]=v;if(v>k.b[q])k.b[q]=v}k.p.set(Math.round(x*2)+','+Math.round(y*2),[x,y])}
    let L=[...K.values()];if(L.length<1500)for(let neu=true;neu;){neu=false;for(let i=0;i<L.length;i++)for(let j=L.length-1;j>i;j--){const p=L[i],q=L[j];
        if([0,1,2].every(c=>p.a[c]<=q.b[c]+.3&&q.a[c]<=p.b[c]+.3)){for(let c=0;c<3;c++){p.a[c]=Math.min(p.a[c],q.a[c]);p.b[c]=Math.max(p.b[c],q.b[c])}for(const [k,v] of q.p)p.p.set(k,v);L.splice(j,1);neu=true}}}
    return L.map(k=>({x:k.b[0]-k.a[0],y:k.b[1]-k.a[1],h:k.b[2]-k.a[2],rand:huelle([...k.p.values()])}))}
  /* Umriss von oben (konvexe Hülle) */
  function huelle(P){P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const k=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=L=>{const r=[];for(const p of L){while(r.length>1&&k(r[r.length-2],r[r.length-1],p)<=0)r.pop();r.push(p)}r.pop();return r};
    return P.length<3?P:h(P).concat(h(P.slice().reverse()))}
  /* Passt ein Teil auf das Bett b=[x,y,z]? Liefert den Winkel, um den man es drehen muss (0 = so, wie es liegt; runde Winkel zuerst), null = gar nicht */
  const LUFT=.05,WINKEL=[0,90,45,135,30,60,...Array(180).keys()];
  function legen(t,b){for(const g of WINKEL){const w=g*Math.PI/180,c=Math.cos(w),s=Math.sin(w);let a=1e9,o=-1e9,u=1e9,v=-1e9;for(const [x,y] of t.rand){const p=x*c-y*s,q=x*s+y*c;a=Math.min(a,p);o=Math.max(o,p);u=Math.min(u,q);v=Math.max(v,q)}
      if(o-a<=b[0]+LUFT&&v-u<=b[1]+LUFT)return g}return null}
  /* Ergebnis: [] = passt, sonst {art:'hoch'|'breit'|'schraeg', …} mit dem Teil, das am weitesten übersteht */
  function pruefen(s,V,F,d){const b=d.b,W=[];if(s.h>b[2]+LUFT)W.push({art:'hoch',ist:s.h,platz:b[2]});
    if(s.x<=b[0]+LUFT&&s.y<=b[1]+LUFT)return W;
    let L;try{L=s.st||(s.st=(F?F.length:V.length/3)>9e5?[{x:s.x,y:s.y,h:s.h,rand:[[0,0],[s.x,0],[s.x,s.y],[0,s.y]]}]:stuecke(V,F))}catch(e){return W}
    let dreh=null,weg=null;for(const t of L){if(t.x<=b[0]+LUFT&&t.y<=b[1]+LUFT)continue;const g=legen(t,b);if(g===null){if(!weg||Math.max(t.x,t.y)>Math.max(weg.x,weg.y))weg=t}else if(!dreh||g>dreh.grad)dreh={t,grad:g}}
    if(weg)W.push({art:'breit',t:weg,platz:b,teile:L.length});else if(dreh)W.push({art:'schraeg',t:dreh.t,grad:dreh.grad,platz:b,teile:L.length});return W}
  /* Direktdruck: Die Brücke 2026.12.14.3 lässt Bambu Studio das Teil selbst anordnen, und das nimmt nicht das ganze Bett. Gemessen am 26.12.2026 (Klötze 0,6 bis 250 mm hoch):
     bis 120 mm Breite 254 mm Tiefe, bis 170 mm 234, bis 235 mm 183 (flach) oder etwas weniger (hoch, genaue Grenze ungemessen, darum 165). Größeres scheitert beim Slicen, obwohl es in Bambu Studio aufs Bett passt. Jede STL-Datei liegt so, wie sie ist. */
  const direkt=s=>s.x<=120&&s.y<=254||s.x<=170&&s.y<=234||s.x<=235&&s.y<=(s.h<=40?183:165);
  const mm=v=>String(Math.round(v)),MEINE=['A1','X2D'];
  /* Je Fund zwei Zeilen: was ist, und die Maße dazu. Kennt einer deiner anderen Drucker (A1, X2D, eigene) keinen Einwand, steht er dabei. */
  function satz(w,d){return w.art==='hoch'?['Zu hoch für '+d.n,`${mm(Math.max(w.ist,w.platz+1))} mm, Platz ${w.platz} mm`]:w.art==='breit'?['Zu breit für '+d.n,`${mm(w.t.x)} × ${mm(w.t.y)} mm, Platz ${w.platz[0]} × ${w.platz[1]} mm`]:['Passt nur gedreht aufs Bett',`um ${w.grad}° drehen, so liegt es ${mm(w.t.x)} × ${mm(w.t.y)} mm`]}
  function ausweg(s,V,F,p){for(const k of MEINE.concat(EIGEN.map(x=>x.id))){const d=alle()[k];if(k===p||!d)continue;if(!pruefen(s,V,F,d).length)return d.n}return ''}
  /* Blick von oben auf das Bett, maßstäblich: Bett als Rahmen, Teil als Fläche, Überstand rot */
  function bettBild(w){if(w.art==='hoch'){const m=Math.max(w.ist,w.platz)*1.06,k=60/m;return `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><path d="M8 62h48" stroke="var(--edge)" stroke-width="1.5"/><path d="M8 ${62-w.platz*k}h48" stroke="var(--edge)" stroke-width="1" stroke-dasharray="3 3"/><rect x="22" y="${62-w.platz*k}" width="20" height="${w.platz*k}" fill="var(--ink2)"/><rect x="22" y="${62-w.ist*k}" width="20" height="${Math.max(1.5,(w.ist-w.platz)*k)}" fill="var(--red)"/></svg>`}
    const b=w.platz,R=w.t.rand,c=[0,1].map(q=>(Math.min(...R.map(p=>p[q]))+Math.max(...R.map(p=>p[q])))/2),g=(w.grad||0)*Math.PI/180,dr=([x,y])=>{x-=c[0];y-=c[1];return [x*Math.cos(g)-y*Math.sin(g),x*Math.sin(g)+y*Math.cos(g)]},P=R.map(dr),
      m=Math.max(b[0],b[1],...P.map(p=>2*Math.abs(p[0])),...P.map(p=>2*Math.abs(p[1])))*1.06,k=64/m,X=v=>(32+v*k).toFixed(1),Y=v=>(32-v*k).toFixed(1),x0=32-b[0]*k/2,y0=32-b[1]*k/2,id='bb'+Math.random().toString(36).slice(2,8);
    return `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><defs><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${b[0]*k}" height="${b[1]*k}"/></clipPath></defs><polygon points="${P.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="var(--red)"/><g clip-path="url(#${id})"><polygon points="${P.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="var(--ink2)"/></g><rect x="${x0}" y="${y0}" width="${b[0]*k}" height="${b[1]*k}" fill="none" stroke="var(--edge)" stroke-width="1.5"/></svg>`}
  function schaetzen(s,modus){
    let cm3;
    if(modus==="vase")cm3=s.seite*.053+s.unten*.1;      // eine Wand (Linie 0,6 mm, gerundet etwa 0,53) und fünf Bodenschichten
    else{const hulle=Math.min(s.vol,s.seite*.08+s.oben*.08+s.unten*.04);cm3=hulle+0.15*Math.max(0,s.vol-hulle)}   // Wände, Decke, Boden massiv, innen 15 %
    const g=cm3*DICHTE;return{g,eur:g*eurKg()/1000,zeit:p=>g/(alle()[p]||LISTE.A1).gh*(modus==='vase'?0.75:1)*60+7}}
  const fmtZ=m=>{m=Math.round(m);return m<60?m+' Min.':Math.floor(m/60)+' Std.'+(m%60?' '+m%60+' Min.':'')};
  window.pofDruck=function(el,V,F,modus,mal){if(!el)return;const s=stats(V,F),e=schaetzen(s,modus);mal=mal||1;window.pofSchaetzung={g:Math.round(e.g*mal),min:Math.round(e.zeit(get())*mal),eur:+(e.eur*mal).toFixed(2),mass:[s.x,s.y,s.h].map(v=>Math.round(v)),direkt:direkt(s),
      passt:k=>{const d=alle()[k]||alle().A1;return pruefen(s,V,F,d).map(w=>({art:w.art,grad:w.grad,text:satz(w,d),bild:bettBild(w)}))}};
    const p=get(),d=alle()[p],W=pruefen(s,V,F,d),aw=W.some(w=>w.art!=='schraeg')?ausweg(s,V,F,p):'';
    el.innerHTML=`<div class="dk"><select class="dk-s" title="Drucker">${wahl(p,true)}</select>
      <div class="dk-z"><b>≈ ${fmtZ(e.zeit(p)*mal)}</b><span>${Math.round(e.g*mal)} g Filament · ${(e.eur*mal).toFixed(2).replace('.',',')} €</span></div></div>${W.map(w=>{const z=satz(w,d);return `<div class="dk-w${w.art==='schraeg'?' dk-ok':''}" role="status">${bettBild(w)}<p><b>${z[0]}</b><br>${z[1]}${w.art!=='schraeg'&&aw?`<br>Passt auf ${aw}.`:''}</p></div>`}).join('')}`;
    const sel=el.querySelector('.dk-s'),neu=()=>window.pofDruck(el,V,F,modus,mal);
    sel.onchange=()=>{const v=sel.value;if(v==='+')eigenDialog(neu);else if(v==='~')window.pofDruckerWahl.bearbeiten(p,neu);else{set(v);neu()}};
    el.__dkNeu=neu;if(!el.__dkH){el.__dkH=1;window.addEventListener('pofdrucker',()=>{try{el.isConnected&&el.__dkNeu()}catch(e){}})}};
  window.pofDruckStats=stats;window.pofDruckGramm=(V,F,modus)=>schaetzen(stats(V,F),modus).g;
  const st=document.createElement('style');st.textContent='.dk{display:flex;align-items:center;gap:12px;margin:10px 0 0;padding:10px 12px;border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);background:var(--card,#161616)}.dk-w{display:flex;align-items:center;gap:12px;margin:8px 0 0;padding:10px 12px;border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);background:var(--card,#161616)}.dk-w svg{flex:none}.dk-w p{margin:0;font-size:12.5px;line-height:1.45;color:var(--mute,#8e8e89)}.dk-w b{font-weight:500;font-size:14px;color:var(--red,#ff5b4a)}.dk-ok b{color:var(--ink,#f2f2ef)}.dk-p{display:flex;gap:4px}.dk-s{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:5px 8px;font:inherit;font-size:12px;max-width:46%}.dk-p button{border:1px solid var(--line2,#333);background:none;color:var(--mute,#aaa);border-radius:var(--r-frame,3px);padding:4px 10px;font:inherit;font-size:12px;cursor:pointer}.dk-p button.on{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}.dk-z b{display:block;font-size:16px;font-weight:500;letter-spacing:-.02em;color:var(--ink,#f2f2ef)}.dk-z span{font-size:12px;color:var(--mute,#8e8e89)}.dk-z span:first-of-type{font:400 10.5px/1.5 var(--rand);letter-spacing:.02em;color:var(--edge,#9a978f);font-variant-numeric:tabular-nums}';
  document.head.appendChild(st);
})();
/* pofRollen (v411, v390): eine Filamentrolle als Bild, ihr Rest und ob er für einen Druck reicht.
   Das Bild ist maßstäblich: Rand Ø 200, Kern Ø 82, voller Wickel (1 kg) Ø 168 mm. Die Ringfläche ist die Menge, darum stimmt das Bild mit den Gramm überein.
   Dieselbe Formel rechnet im Lager das Foto rückwärts (Durchmesser → Gramm).
   Rest eines Fachs: zuerst das AMS (nur Bambu-Rollen mit Chip melden Prozent), sonst die Rolle aus „Aufträge & Lager“, die dem Fach zugeordnet ist (lager[].fach). */
(function(){
  const RAND=100,KERN=41,VOLL=84,RING=VOLL*VOLL-KERN*KERN;
  const radius=g=>Math.sqrt(KERN*KERN+Math.max(0,Math.min(1000,g||0))/1000*RING),gramm=r=>(r*r-KERN*KERN)/RING*1000;
  const offen=g=>g<=1000?Math.max(0,g||0):(g%1000||1000);          // über 1000 g liegen volle Rollen daneben: gemeint ist die angebrochene
  const hex=f=>/^#?[0-9a-f]{6}/i.test(f||'')?'#'+String(f).replace('#','').slice(0,6).toLowerCase():'';
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const abstand=(a,b)=>{a=hex(a);b=hex(b);if(!a||!b)return 999;a=rgb(a);b=rgb(b);return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};
  function farbName(h){h=hex(h);if(!h)return'';const [r,g,b]=rgb(h),mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    if(mx<45)return'Schwarz';if(mn>205)return'Weiß';if(mx-mn<24)return mx>150?'Hellgrau':'Grau';
    const d=mx-mn;let hu=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hu=(hu*60+360)%360;const l=(mx+mn)/510;
    const n=hu<15||hu>=345?'Rot':hu<40?'Orange':hu<68?'Gelb':hu<160?'Grün':hu<200?'Türkis':hu<255?'Blau':hu<290?'Violett':'Pink';
    return(l<.28?'Dunkel':l>.7?'Hell':'')+(l<.28||l>.7?n.toLowerCase():n)}
  /* g=null: Rest unbekannt (blass, Fragezeichen). o: {s Größe, bedarf Gramm, stand 'knapp'|'fehlt', leer} */
  function bild(g,farbe,o){o=o||{};const s=o.s||64,h=hex(farbe)||'var(--line2)',c=(r,x)=>`<circle cx="100" cy="100" r="${r.toFixed(1)}" ${x}/>`,ring=(a,z,x)=>z-a<.3?'':c((a+z)/2,`fill="none" stroke-width="${(z-a).toFixed(1)}" ${x}`);
    const rand=o.stand==='fehlt'?'var(--red)':o.stand==='knapp'?'var(--amber)':'var(--line2)',rs=o.stand?6:2;let i='';
    if(o.leer)i=c(97,'fill="none" stroke="var(--line2)" stroke-width="2.5" stroke-dasharray="9 8"')+c(27,'fill="none" stroke="var(--line2)" stroke-width="2.5" stroke-dasharray="6 6"');
    else{const r=g==null?VOLL:radius(offen(g)),n=o.bedarf&&g!=null&&o.bedarf<offen(g)?radius(offen(g)-o.bedarf):r;
      i=c(99-rs/2,`fill="var(--card2)" stroke="${rand}" stroke-width="${rs}"`)+ring(KERN,r,`stroke="${h}"${g==null?' stroke-opacity=".32"':''}`)+(n<r?ring(n,r,'stroke="var(--card2)" stroke-opacity=".62"')+c(n,`fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 5"`):'')
       +c(r,`fill="none" stroke="var(--line2)" stroke-width="1.6"${g==null?' stroke-dasharray="7 6"':''}`)+c(KERN,'fill="var(--card)" stroke="var(--line2)" stroke-width="1.6"')+c(27,'fill="var(--bg)" stroke="var(--line2)" stroke-width="1.6"')
       +(g==null?'<text x="100" y="112" text-anchor="middle" font-size="34" font-weight="500" fill="var(--mute)" style="font-family:var(--ui)">?</text>':'')}
    return `<svg class="pr-rolle" viewBox="0 0 200 200" width="${s}" height="${s}" aria-hidden="true">${i}</svg>`}
  /* Wie genau ist die Zahl im Lager? Gramm Unsicherheit nach Herkunft */
  const unsicher=r=>r.tol!=null?r.tol:/gesch/i.test(r.q||'')?120:/Etikett|neu/i.test(r.q||'')?20:/gewogen/i.test(r.q||'')?10:40;
  const kurz=r=>String((r&&r.f)||'').replace(/\s*\([^)]*\)\s*$/,'').replace(/[<>&"]/g,'')||'Rolle';   // auch für HTML ungefährlich
  function rest(fach,st,D){const f=((st&&st.faecher)||[]).find(x=>+x.fach===+fach),r=((D&&D.lager)||[]).find(x=>+x.fach===+fach)||null,b={fach:+fach,g:null,tol:0,quelle:'',rolle:r,farbe:hex(f&&f.farbe)||(r&&hex(r.c))||'',leer:false};
    b.name=r?kurz(r):f&&(farbName(f.farbe)||String(f.typ||'').replace(/[<>&"]/g,''))||'';
    if(f&&!f.typ&&!hex(f.farbe)){b.leer=true;return b}
    if(f&&typeof f.rest==='number'&&f.rest>=0&&(f.rest>0||f.name)){b.g=f.rest*10;b.tol=15;b.quelle='ams';b.name=farbName(f.farbe)||b.name;return b}
    if(r){b.g=offen(+r.g||0);b.tol=unsicher(r);b.quelle='lager'}return b}
  /* Reicht es? genau = Gramm aus dem Probe-Slice (± 3 %), sonst Schätzung (± 20 %). „knapp“ heißt: könnte je nach Messfehler reichen oder nicht. */
  function urteil(bedarf,r,genau){if(r.leer)return'leer';if(r.g==null)return'?';if(bedarf>r.g)return'fehlt';return bedarf+r.tol+bedarf*(genau?.03:.2)>r.g?'knapp':'reicht'}
  /* Rolle in ein Fach legen (id leer = Fach frei machen). Ändert nur D, speichern macht der Aufrufer. */
  function zuordnen(D,id,fach){(D.lager||[]).forEach(r=>{if(+r.fach===+fach&&r.id!==id){delete r.fach;delete r.fachAb}if(id&&r.id===id){if(fach){if(+r.fach!==+fach){r.fach=+fach;r.fachAb=Date.now()}}else{delete r.fach;delete r.fachAb}}});return D}
  /* Drucke aus der App vom Lager abziehen: jeder genau einmal (D.gebucht), nur Rollen, die in einem Fach liegen, nur Drucke nach der Zuordnung und nach der letzten Messung.
     Nicht abgezogen werden Mehrfarb-Drucke (Gramm je Farbe meldet die Brücke nicht) und Rollen, an denen ein offener Auftrag hängt: Den zieht die Warteschlange ab. */
  function abziehen(D,A){let n=0;const G=D.gebucht=D.gebucht||[];((A&&A.list)||[]).slice().reverse().forEach(a=>{if(a.stufe!=='laeuft'||a.trocken||!(a.info&&a.info.gramm>0)||G.includes(a.id)||(a.teile||[]).some(t=>t.slot))return;
      const r=(D.lager||[]).find(x=>+x.fach===+(a.slot||1));if(!r||!(a.at>Math.max(r.fachAb||Infinity,r.ts||0)))return;G.push(a.id);n++;
      if((D.auf||[]).some(x=>x.fil===r.id&&/X2D/.test(x.dr||'')&&(x.st==='offen'||x.st==='druckt')))return;r.g=Math.max(0,Math.round((r.g-a.info.gramm)*10)/10)});
    if(G.length>90)G.splice(0,G.length-90);return n}
  const TOP=(()=>{try{return window.top.claude?window.top:window.parent}catch(e){return window.parent}})();
  async function lager(){let D=null;try{const db=await TOP.claude.use('db'),d=await db.doc('maker/auftraege').get();if(d.exists)D=d.data()}catch(e){}if(!D)try{D=JSON.parse(localStorage.getItem('pofAuftraege')||'null')}catch(e){}D=D||{};D.auf=D.auf||[];D.lager=D.lager||[];return D}
  async function sichern(D){D.ts=Date.now();try{localStorage.setItem('pofAuftraege',JSON.stringify(D))}catch(e){}const db=await TOP.claude.use('db');await db.doc('maker/auftraege').set(D)}
  /* Auswahl „Welche Rolle liegt in Fach n?“: die farblich nächsten zuerst */
  function optionen(D,farbe){return(D.lager||[]).map(r=>({r,d:abstand(r.c,farbe)})).sort((a,b)=>a.d-b.d||kurz(a.r).localeCompare(kurz(b.r))).map(({r})=>`<option value="${String(r.id).replace(/["<>&]/g,'')}">${kurz(r)} · ${Math.max(0,Math.round(r.g))} g${r.fach?' · Fach '+r.fach:''}</option>`).join('')}
  window.pofRollen={bild,radius,gramm,offen,rest,urteil,zuordnen,abziehen,lager,sichern,optionen,farbName,kurz,abstand,hex,MASS:{rand:RAND,kern:KERN,voll:VOLL}};
})();
