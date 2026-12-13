/* Druckzeit, Filament und Kosten schätzen (A1 / X2D), aus der Geometrie in mm.
   Grob, aber ehrlich: ± 25 %. Der Slicer weiß es am Ende genau. */
(function(){
  const PR={A1:{n:'A1',gh:17},X2D:{n:'X2D',gh:28}};   // Gramm pro Stunde bei Standard-Einstellungen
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
    const g=cm3*DICHTE;return{g,eur:g*EUR_KG/1000,zeit:p=>g/PR[p].gh*(modus==='vase'?0.75:1)*60+6}}
  const fmtZ=m=>{m=Math.round(m);return m<60?m+' Min.':Math.floor(m/60)+' Std.'+(m%60?' '+m%60+' Min.':'')};
  window.pofDruck=function(el,V,F,modus,mal){if(!el)return;const s=stats(V,F),e=schaetzen(s,modus);mal=mal||1;window.pofSchaetzung={g:Math.round(e.g*mal),min:Math.round(e.zeit('A1')*mal),eur:+(e.eur*mal).toFixed(2)};
    let p='A1';try{p=localStorage.getItem('pofDrucker')||'A1'}catch(x){}
    el.innerHTML=`<div class="dk"><div class="dk-p">${Object.keys(PR).map(k=>`<button data-dk="${k}" class="${k===p?'on':''}">${PR[k].n}</button>`).join('')}</div>
      <div class="dk-z"><b>≈ ${fmtZ(e.zeit(p)*mal)}</b><span>${Math.round(e.g*mal)} g Filament · ${(e.eur*mal).toFixed(2).replace('.',',')} €</span></div></div>`;
    el.querySelectorAll('[data-dk]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('pofDrucker',b.dataset.dk)}catch(x){}window.pofDruck(el,V,F,modus,mal)})};
  window.pofDruckStats=stats;
  const st=document.createElement('style');st.textContent='.dk{display:flex;align-items:center;gap:12px;margin:10px 0 0;padding:10px 12px;border:1px solid #2a2a2a;border-radius:12px;background:#0e0e0e}.dk-p{display:flex;gap:4px}.dk-p button{border:1px solid var(--line2,#333);background:none;color:var(--mute,#aaa);border-radius:99px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer}.dk-p button.on{background:#fff;color:#000;border-color:#fff}.dk-z b{display:block;font-size:15px;color:#f4f2ee}.dk-z span{font-size:12px;color:#8a8a8a}';
  document.head.appendChild(st);
})();
