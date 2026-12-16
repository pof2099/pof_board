/* Druckzeit, Filament und Kosten schätzen (Druckerliste + eigene Drucker), aus der Geometrie in mm.
   Grob, aber ehrlich: ± 25 %. Der Slicer weiß es am Ende genau. */
(function(){
  /* Drucker: Name, Bauraum x/y/z (mm), Gramm pro Stunde bei Standard-Einstellungen. Eigene Drucker kommen dazu (localStorage + Cloud). */
  const LISTE={A1:{n:'Bambu A1',b:[256,256,256],gh:17},AMINI:{n:'Bambu A1 mini',b:[180,180,180],gh:15},P1P:{n:'Bambu P1P',b:[256,256,256],gh:26},P1S:{n:'Bambu P1S',b:[256,256,256],gh:26},
    X1C:{n:'Bambu X1C',b:[256,256,256],gh:28},X2D:{n:'Bambu X2D',b:[256,256,256],gh:28},H2D:{n:'Bambu H2D',b:[350,320,325],gh:30},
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
  const DICHTE=1.24, EUR_KG=22;                      // PLA
  function stats(V,F){ // V: flache Liste x,y,z (mm); F: Indizes (oder null = jedes Dreieck 3 Punkte)
    let vol=0,area=0,zmin=1e9,zmax=-1e9;const n=F?F.length:V.length/3;
    for(let i=0;i<n;i+=3){const a=(F?F[i]:i)*3,b=(F?F[i+1]:i+1)*3,c=(F?F[i+2]:i+2)*3;
      const ax=V[a],ay=V[a+1],az=V[a+2],bx=V[b],by=V[b+1],bz=V[b+2],cx=V[c],cy=V[c+1],cz=V[c+2];
      vol+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;area+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;
      zmin=Math.min(zmin,az,bz,cz);zmax=Math.max(zmax,az,bz,cz)}
    return{vol:Math.abs(vol)/1000,area:area/100,h:zmax-zmin}} // cm³, cm², mm
  function schaetzen(s,modus){
    let cm3;
    if(modus==="vase")cm3=s.area*0.045;                 // eine Wand (0,45 mm) über die Außenfläche
    else{const hulle=Math.min(s.vol,s.area*0.12);cm3=hulle+0.15*Math.max(0,s.vol-hulle)}
    const g=cm3*DICHTE;return{g,eur:g*EUR_KG/1000,zeit:p=>g/(alle()[p]||LISTE.A1).gh*(modus==='vase'?0.75:1)*60+6}}
  const fmtZ=m=>{m=Math.round(m);return m<60?m+' Min.':Math.floor(m/60)+' Std.'+(m%60?' '+m%60+' Min.':'')};
  window.pofDruck=function(el,V,F,modus,mal){if(!el)return;const s=stats(V,F),e=schaetzen(s,modus);mal=mal||1;window.pofSchaetzung={g:Math.round(e.g*mal),min:Math.round(e.zeit(get())*mal),eur:+(e.eur*mal).toFixed(2)};
    const p=get(),d=alle()[p],zuHoch=s.h>d.b[2]+.5;
    el.innerHTML=`<div class="dk"><select class="dk-s" title="Drucker">${wahl(p,true)}</select>
      <div class="dk-z"><b>≈ ${fmtZ(e.zeit(p)*mal)}</b><span>${Math.round(e.g*mal)} g Filament · ${(e.eur*mal).toFixed(2).replace('.',',')} €</span>${zuHoch?`<span style="color:var(--amber);display:block">Zu hoch für ${d.n}: ${Math.round(s.h)} mm, Bauraum ${d.b[2]} mm</span>`:''}</div></div>`;
    const sel=el.querySelector('.dk-s'),neu=()=>window.pofDruck(el,V,F,modus,mal);
    sel.onchange=()=>{const v=sel.value;if(v==='+')eigenDialog(neu);else if(v==='~')window.pofDruckerWahl.bearbeiten(p,neu);else{set(v);neu()}};
    el.__dkNeu=neu;if(!el.__dkH){el.__dkH=1;window.addEventListener('pofdrucker',()=>{try{el.isConnected&&el.__dkNeu()}catch(e){}})}};
  window.pofDruckStats=stats;
  const st=document.createElement('style');st.textContent='.dk{display:flex;align-items:center;gap:12px;margin:10px 0 0;padding:10px 12px;border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);background:var(--card,#161616)}.dk-p{display:flex;gap:4px}.dk-s{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:5px 8px;font:inherit;font-size:12px;max-width:46%}.dk-p button{border:1px solid var(--line2,#333);background:none;color:var(--mute,#aaa);border-radius:var(--r-frame,3px);padding:4px 10px;font:inherit;font-size:12px;cursor:pointer}.dk-p button.on{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}.dk-z b{display:block;font-size:16px;font-weight:500;letter-spacing:-.02em;color:var(--ink,#f2f2ef)}.dk-z span{font-size:12px;color:var(--mute,#8e8e89)}.dk-z span:first-of-type{font:400 10.5px/1.5 var(--rand);letter-spacing:.02em;color:var(--edge,#9a978f);font-variant-numeric:tabular-nums}';
  document.head.appendChild(st);
})();
