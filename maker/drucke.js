/* „Gedruckt“: das aktuelle Teil als Bild (in deinem Filament gerendert) in „Meine Drucke“ speichern.
   Kein Foto nötig. Doc: maker/drucke {list:[{id,titel,art,farbe,drucker,notiz,bild,at,shop}]} */
(function(){
  const P=window.parent&&window.parent!==window?window.parent:null;
  const css='.gd-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}@media(min-width:700px){.gd-ov{align-items:center}}'
   +'.gd{background:#141414;color:#eee;border:1px solid #2a2a2a;border-radius:18px;width:100%;max-width:420px;padding:16px;font:14px/1.45 -apple-system,system-ui,sans-serif}'
   +'.gd img{width:100%;border-radius:12px;background:#eceae5;display:block;margin-bottom:12px}.gd b{font-size:16px}.gd label{display:block;color:#8a8a8a;font-size:12.5px;margin:10px 0 4px}'
   +'.gd input{width:100%;box-sizing:border-box;background:#000;color:#eee;border:1px solid #333;border-radius:10px;padding:9px 11px;font:inherit}'
   +'.gd .r{display:flex;gap:6px;margin-top:14px}.gd button{border:1px solid #333;background:none;color:#eee;border-radius:99px;padding:9px 14px;font:inherit;cursor:pointer}.gd button.y{background:#fff;color:#000;border-color:#fff;font-weight:600}.gd button.on{background:#333}'
   +'.gd .m{color:#8a8a8a;font-size:12.5px;margin-top:8px;min-height:16px}';
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  async function up(dataUrl){const b=await (await fetch(dataUrl)).blob();const f=new File([b],'druck.jpg',{type:'image/jpeg'});const as=await P.claude.use('assets');return (await as.upload(f)).id}
  window.pofGedruckt=function(o){
    const img=o.snap();let dr='A1';try{dr=localStorage.getItem('pofDrucker')||'A1'}catch(e){}
    const ov=document.createElement('div');ov.className='gd-ov';
    ov.innerHTML=`<div class="gd" role="dialog" aria-label="Als gedruckt speichern"><img alt="Vorschau" src="${img}"><b>${o.titel}</b>
      <label>Drucker</label><div class="r" style="margin:0">${['A1','X2D'].map(k=>`<button data-d="${k}" class="${k===dr?'on':''}">${k}</button>`).join('')}</div>
      <label for="gdN">Notiz (optional)</label><input id="gdN" placeholder="z. B. 0,2 mm, Wand 2, gut geworden">
      <div class="r"><button class="y" id="gdS">In „Meine Drucke“ speichern</button><button id="gdX">Abbrechen</button></div><div class="m" id="gdM"></div></div>`;
    document.body.appendChild(ov);
    ov.onclick=e=>{if(e.target===ov||e.target.id==='gdX')ov.remove();const d=e.target.closest('[data-d]');if(d){dr=d.dataset.d;ov.querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('on',x===d))}};
    ov.querySelector('#gdS').onclick=async()=>{const m=ov.querySelector('#gdM');
      if(!P||!P.claude){m.textContent='Bitte über die pof-App öffnen.';return}
      m.textContent='Speichere …';
      try{const id=await up(img);const db=await P.claude.use('db');const d=await db.doc('maker/drucke').get();const L=(d.exists&&d.data().list)||[];
        L.unshift({id:'d'+Date.now().toString(36),titel:o.titel,art:o.art,farbe:o.farbe||'',drucker:dr,notiz:ov.querySelector('#gdN').value.trim(),bild:id,at:Date.now(),daten:o.daten||null});
        await db.doc('maker/drucke').set({list:L,ts:Date.now()});m.textContent='Gespeichert ✓';setTimeout(()=>ov.remove(),900)}
      catch(x){m.textContent='Ging nicht: '+(x.message||x)}};
  };
})();
