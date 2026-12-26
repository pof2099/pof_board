/* „Gedruckt“: das aktuelle Teil als Bild (in deinem Filament gerendert) in „Meine Drucke“ speichern.
   Kein Foto nötig. Doc: maker/drucke {list:[{id,titel,art,farbe,drucker,notiz,bild,at,shop}]} */
(function(){
  const P=window.parent&&window.parent!==window?window.parent:null;
  const css='.gd-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}@media(min-width:700px){.gd-ov{align-items:center}}'
   +'.gd{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);width:100%;max-width:420px;padding:16px;font:14px/1.45 var(--ui,system-ui),sans-serif}'
   +'.gd img{width:100%;border-radius:var(--r-frame,3px);border:1px solid var(--line,#262626);background:#eceae5;display:block;margin-bottom:12px}.gd b{font-size:16px;font-weight:600;letter-spacing:-.02em}.gd label{display:block;color:var(--mute,#8e8e89);font-size:12.5px;margin:10px 0 4px}'
   +'.gd input{width:100%;box-sizing:border-box;background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:9px 11px;font:inherit}'
   +'.gd .r{display:flex;gap:6px;margin-top:14px}.gd button{border:1px solid var(--line2,#353535);background:none;color:var(--ink,#f2f2ef);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer}.gd button.y{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef);font-weight:600}.gd button.on{background:var(--raise,#232323)}'
   +'.gd .m{color:var(--mute,#8e8e89);font-size:12.5px;margin-top:8px;min-height:16px}';
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  async function up(dataUrl){const b=await (await fetch(dataUrl)).blob();const f=new File([b],'druck.jpg',{type:'image/jpeg'});const as=await P.claude.use('assets');return (await as.upload(f)).id}
  window.pofGedruckt=function(o){
    const img=o.snap();let dr='A1';try{dr=localStorage.getItem('pofDrucker')||'A1'}catch(e){}
    const ov=document.createElement('div');ov.className='gd-ov';
    ov.innerHTML=`<div class="gd" role="dialog" aria-label="Als gedruckt speichern"><img alt="Vorschau" src="${img}"><b>${String(o.titel||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</b>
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
