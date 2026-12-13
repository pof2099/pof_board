/* pof Maker Space · „Drucken“: schickt das Modell über die Drucker-Brücke auf dem Mac (127.0.0.1:8788) direkt an den X2D.
   Nutzt den normalen STL-Export des Werkzeugs: die Datei wird abgefangen statt heruntergeladen. */
(function(){
  const B='http://127.0.0.1:8788';
  let fangen=null;const blobs=new Map();
  const oURL=URL.createObjectURL.bind(URL);
  URL.createObjectURL=function(o){const u=oURL(o);try{if(o instanceof Blob)blobs.set(u,o)}catch(e){}return u};
  const oClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(fangen&&/\.stl$/i.test(this.download||'')&&blobs.has(this.href)){fangen.push({name:this.download.replace(/\.stl$/i,''),blob:blobs.get(this.href)});return}return oClick.apply(this,arguments)};

  const css=`.pdr-b{display:block;width:100%;margin-top:8px}.pdr-m{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.45 system-ui,-apple-system,sans-serif}
.pdr-k{background:#111;color:#eee;border:1px solid #2a2a2a;border-radius:18px;width:min(440px,92vw);padding:20px 20px 16px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.pdr-k h3{margin:0 0 4px;font-size:18px}.pdr-k p{margin:6px 0;color:#aaa}.pdr-s{display:flex;flex-direction:column;gap:6px;margin:14px 0}
.pdr-s div{display:flex;gap:10px;align-items:center;color:#777}.pdr-s div.on{color:#fff}.pdr-s div.ok{color:#7bd88f}.pdr-s i{width:18px;text-align:center;font-style:normal}
.pdr-bar{height:6px;border-radius:9px;background:#222;overflow:hidden;margin:10px 0}.pdr-bar b{display:block;height:100%;background:#d04a2f;width:0;transition:width .6s}
.pdr-r{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.pdr-r button{border:1px solid #333;background:#1a1a1a;color:#eee;border-radius:11px;padding:9px 14px;font:inherit;cursor:pointer}.pdr-r button.p{background:#fff;color:#000;border-color:#fff}
.pdr-f{display:flex;gap:6px;margin:8px 0}.pdr-f button{flex:1;border:1px solid #333;background:none;color:#aaa;border-radius:10px;padding:8px 0;font:inherit;cursor:pointer}.pdr-f button.on{background:#fff;color:#000;border-color:#fff}
.pdr-k [hidden]{display:none!important}.pdr-n{background:#1a1a1a;border-radius:12px;padding:10px 12px;margin:10px 0;color:#bbb;font-size:13px}.pdr-n code{background:#000;padding:1px 5px;border-radius:5px}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  async function holen(p,o){const c=new AbortController();const t=setTimeout(()=>c.abort(),(o&&o.zeit)||4000);try{const r=await fetch(B+p,{...(o||{}),signal:c.signal});return await r.json()}finally{clearTimeout(t)}}
  const b64=async blob=>{const a=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)};
  const fmt=s=>{s=Math.round(s/60);return s<60?s+' Min.':Math.floor(s/60)+' Std. '+(s%60?s%60+' Min.':'')};
  const STUFEN=[['projekt','Projekt mit deinem X2D-Profil'],['slicen','Bambu Studio slict'],['hochladen','An den Drucker schicken'],['starten','Druck starten'],['laeuft','Druckt']];

  function modal(html){const m=document.createElement('div');m.className='pdr-m';m.innerHTML=`<div class="pdr-k">${html}</div>`;document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()});return m}

  async function drucken(o){
    let s=null;try{s=await holen('/status?schnell=1',{zeit:2500})}catch(e){}
    if(!s){const istMac=/Mac/.test(navigator.platform||navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
      const m=modal(`<h3>🖨 Drucker-Brücke fehlt noch</h3><p>${istMac?'Auf diesem Mac läuft die Drucker-Brücke noch nicht.':'Gedruckt wird über deinen Mac. Öffne diese Seite dort und tippe noch mal auf „Drucken“.'}</p>
        ${istMac?`<div class="pdr-n">Einmal doppelklicken:<br><code>Schreibtisch › Claude › 4_Maker_Space › Drucker_Bruecke › Drucker_einrichten.command</code><br><br>Danach läuft sie immer im Hintergrund, auch nach einem Neustart.</div>`:''}
        <div class="pdr-r"><button data-x>Schließen</button>${istMac?'<button class="p" data-w>Nochmal versuchen</button>':''}</div>`);
      m.querySelector('[data-x]').onclick=()=>m.remove();const w=m.querySelector('[data-w]');if(w)w.onclick=()=>{m.remove();drucken(o)};return}
    let slot=1;try{slot=+localStorage.getItem('pofDruckFach')||1}catch(e){}
    const m=modal(`<h3>🖨 ${o.titel||'Drucken'} · Bambu X2D</h3><p>${o.modus==='vase'?'Spiralvase, eine Wand, ohne Stützen.':'2 Wände, 15 % Füllung.'} Profil „pof Vase 0.20mm X2D“.</p>
      ${s.eingerichtet?'':'<div class="pdr-n">Der Drucker ist noch nicht verbunden. Ich mache die Druckdatei trotzdem fertig und öffne sie in Bambu Studio. <a href="#" data-e style="color:#fff">Drucker jetzt einrichten</a></div>'}
      <p style="margin-top:12px">Welches Fach im AMS?</p><div class="pdr-f">${[1,2,3,4].map(i=>`<button data-f="${i}" class="${i===slot?'on':''}">Fach ${i}</button>`).join('')}</div>
      <div class="pdr-s" hidden>${STUFEN.map(([k,t])=>`<div data-s="${k}"><i>○</i>${t}</div>`).join('')}</div><div class="pdr-bar" hidden><b></b></div><p data-t></p>
      <div class="pdr-r"><button data-x>Abbrechen</button><button class="p" data-go>Jetzt drucken</button></div>`);
    const $=q=>m.querySelector(q);
    const e=$('[data-e]');if(e)e.onclick=ev=>{ev.preventDefault();holen('/einrichten_oeffnen').catch(()=>{})};
    m.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{slot=+b.dataset.f;try{localStorage.setItem('pofDruckFach',slot)}catch(x){}m.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b))});
    $('[data-x]').onclick=()=>m.remove();
    $('[data-go]').onclick=async()=>{
      const go=$('[data-go]');go.disabled=true;go.textContent='Läuft …';$('[data-x]').textContent='Schließen';
      $('.pdr-s').hidden=false;$('.pdr-bar').hidden=false;$('[data-t]').textContent='Modell vorbereiten …';
      fangen=[];try{o.export()}catch(x){fangen=null;$('[data-t]').textContent='Export ging nicht: '+x.message;return}
      let n=-1;while(n!==fangen.length){n=fangen.length;await new Promise(r=>setTimeout(r,1300))}
      const teile=fangen;fangen=null;if(!teile.length){$('[data-t]').textContent='Kein Modell gefunden.';return}
      try{const r=await holen('/drucken',{method:'POST',zeit:120000,headers:{'Content-Type':'application/json'},body:JSON.stringify({name:o.name||teile[0].name,modus:o.modus||'normal',slot,teile:await Promise.all(teile.map(async t=>({name:t.name,stl:await b64(t.blob)})))})});
        if(r.fehler){$('[data-t]').textContent=r.fehler;return}}catch(x){$('[data-t]').textContent='Brücke antwortet nicht.';return}
      const zeig=a=>{const i=STUFEN.findIndex(x=>x[0]===a.stufe);m.querySelectorAll('[data-s]').forEach((d,j)=>{d.className=j<i||a.stufe==='laeuft'&&j<=i?'ok':j===i?'on':'';d.querySelector('i').textContent=d.className==='ok'?'✓':j===i?'●':'○'});
        let t=a.text||'';if(a.info&&a.info.sekunden)t+=` · ca. ${fmt(a.info.sekunden)}${a.info.gramm?', '+Math.round(a.info.gramm)+' g':''}`;$('[data-t]').textContent=t;
        $('.pdr-bar b').style.width=(a.stufe==='laeuft'?100:Math.max(5,(i+1)/STUFEN.length*100))+'%'};
      for(let k=0;k<600;k++){await new Promise(r=>setTimeout(r,1500));if(!document.body.contains(m))return;let a;try{a=await holen('/auftrag')}catch(x){continue}zeig(a);
        if(['laeuft','fertig','fehler'].includes(a.stufe)){go.textContent=a.stufe==='laeuft'?'Druckt ✓':a.stufe==='fehler'?'Nochmal':'Fertig';go.disabled=a.stufe!=='fehler';if(a.stufe==='fehler')go.onclick=()=>{m.remove();drucken(o)};
          if(a.stufe==='laeuft'&&window.pofGedruckt===undefined){}return}}};
  }
  window.pofDrucker={drucken,status:()=>holen('/status',{zeit:9000})};
  /* Knopf neben den STL-Export setzen */
  window.pofDruckKnopf=function(nach,o){const ziel=typeof nach==='string'?document.getElementById(nach):nach;if(!ziel||document.getElementById('pdrBtn'))return;
    const b=document.createElement('button');b.id='pdrBtn';b.className='btn pdr-b';b.textContent='🖨 Jetzt drucken (X2D)';b.onclick=()=>drucken(typeof o==='function'?o():o);ziel.insertAdjacentElement('afterend',b);return b};
})();
