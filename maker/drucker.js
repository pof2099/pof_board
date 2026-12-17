/* pof Maker Space · „Drucken“: legt das Modell als Auftrag in deine Cloud (Funktion „drucker“); die Drucker-Brücke auf dem Mac holt ihn ab und schickt ihn an den X2D.
   Nutzt den normalen STL-Export des Werkzeugs: die Datei wird abgefangen statt heruntergeladen. */
(function(){
  let fangen=null;const blobs=new Map();
  const oURL=URL.createObjectURL.bind(URL);
  URL.createObjectURL=function(o){const u=oURL(o);try{if(o instanceof Blob)blobs.set(u,o)}catch(e){}return u};
  const oClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(fangen&&/\.stl$/i.test(this.download||'')&&blobs.has(this.href)){fangen.push({name:this.download.replace(/\.stl$/i,''),blob:blobs.get(this.href)});return}return oClick.apply(this,arguments)};

  const css=`.pdr-b{display:block;width:100%;margin-top:8px}.pdr-m{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.45 var(--ui,system-ui),sans-serif}
.pdr-k{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);width:min(440px,92vw);padding:20px 20px 16px}
.pdr-k h3{margin:0 0 4px;font-size:18px;font-weight:600;letter-spacing:-.02em}.pdr-k p{margin:6px 0;color:var(--mute,#8e8e89)}.pdr-s{display:flex;flex-direction:column;gap:6px;margin:14px 0}
.pdr-s div{display:flex;gap:10px;align-items:center;color:var(--faint,#6f6e69)}.pdr-s div.on{color:var(--ink,#f2f2ef)}.pdr-s div.ok{color:var(--green,#78d08e)}.pdr-s i{width:18px;text-align:center;font-style:normal}
.pdr-bar{height:6px;border-radius:1px;background:var(--line,#262626);overflow:hidden;margin:10px 0}.pdr-bar b{display:block;height:100%;background:var(--ink2,#cfcfca);width:0;transition:width .28s var(--ease)}
.pdr-r{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.pdr-r button{border:1px solid var(--line2,#353535);background:none;color:var(--ink,#f2f2ef);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer}.pdr-r button.p{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}
.pdr-f{display:flex;gap:6px;margin:8px 0}.pdr-f button{flex:1;border:1px solid var(--line2,#353535);background:none;color:var(--mute,#8e8e89);border-radius:var(--r-frame,3px);padding:8px 0;font:inherit;cursor:pointer}.pdr-f button.on{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}
.pdr-k [hidden]{display:none!important}.pdr-n{background:var(--card2,#1d1d1d);border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);padding:10px 12px;margin:10px 0;color:var(--ink2,#cfcfca);font-size:13px}.pdr-n code{background:var(--bg,#0a0a0a);padding:1px 5px;border-radius:var(--r-frame,3px)}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  const PUB='sb_publishable_Ni3cuJH-V8UmzQKZoGkfFw_9uvDAm-L';
  const TOP=(()=>{try{return window.top.pofFn?window.top:window.parent}catch(e){return window.parent}})();
  const fn=(op,body)=>TOP.pofFn('drucker?op='+op,body);
  async function doc(p){try{const db=await TOP.claude.use('db');const d=await db.doc(p).get();return d.exists?d.data():null}catch(e){return null}}
  const fmt=s=>{s=Math.round(s/60);return s<60?s+' Min.':Math.floor(s/60)+' Std. '+(s%60?s%60+' Min.':'')};
  const STUFEN=[['hoch','Modell in deine Cloud laden'],['abgeholt','Mac holt den Auftrag'],['slicen','Bambu Studio slict'],['hochladen','An den Drucker schicken'],['laeuft','Druckt']];
  const STI={wartet:0,abgeholt:1,projekt:1,slicen:2,hochladen:3,starten:3,laeuft:4,fertig:4,fehler:-1};
  function modal(html){const m=document.createElement('div');m.className='pdr-m';m.innerHTML=`<div class="pdr-k">${html}</div>`;document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()});return m}
  function statusText(st){if(!st)return{ok:false,t:'Der Mac mit der Drucker-Brücke hat sich noch nie gemeldet.'};const alt=Date.now()-(st.zeit||0);
    if(alt>3*60e3)return{ok:false,t:`Mac „${st.mac||'?'}“ zuletzt vor ${Math.round(alt/60e3)} Min. gesehen – ist er an und im Hotspot?`};
    if(!st.online)return{ok:false,t:'Mac ist da, aber der Drucker antwortet nicht: '+(st.grund||'')};
    const d=st.druck||{};return{ok:true,t:`X2D bereit · ${({IDLE:'wartet',FINISH:'fertig',RUNNING:'druckt '+(d.mc_percent||0)+' %',PREPARE:'bereitet vor',PAUSE:'pausiert',FAILED:'letzter Druck abgebrochen'})[d.gcode_state]||d.gcode_state||'verbunden'}`}}

  async function drucken(o){
    const dcEl=document.getElementById('dc'),rot=dcEl&&/So nicht druckbar/.test(dcEl.innerText);
    if(rot){const mm=modal(`<h3>So nicht druckbar</h3><p>${dcEl.innerText.split('\n').slice(1,3).join('<br>')}</p><div class="pdr-n" style="color:var(--amber)">Im Spiralvasen-Modus würde das Wirrwarr geben. Mit „Druckbar machen“ bleibt die Idee, aber Überhänge und Sprünge werden so flach, dass es hält.</div><div class="pdr-r"><button data-x>Abbrechen</button><button data-trotz>Trotzdem drucken</button><button class="p" data-fix>Druckbar machen</button></div>`);
      const go=await new Promise(res=>{mm.querySelector('[data-x]').onclick=()=>res(0);mm.querySelector('[data-trotz]').onclick=()=>res(1);mm.querySelector('[data-fix]').onclick=()=>res(2)});mm.remove();
      if(!go)return;if(go===2){const b=document.getElementById('dcFix');b&&b.click();await new Promise(r=>setTimeout(r,1500))}}
    if(!TOP.pofFn){modal(`<h3>Drucken</h3><p>Öffne den Maker Space in deiner pof App, dann geht „Drucken“ von überall – auch vom iPhone.</p><div class="pdr-r"><button data-x>OK</button></div>`).querySelector('[data-x]').onclick=e=>e.target.closest('.pdr-m').remove();return}
    const st=await doc('drucker/status'),s=statusText(st);
    let slot=1;try{slot=+localStorage.getItem('pofDruckFach')||1}catch(e){}
    const m=modal(`<h3>${o.titel||'Drucken'} · Bambu X2D</h3><p>${o.modus==='vase'?'Spiralvase, eine Wand, ohne Stützen.':'2 Wände, 15 % Füllung.'} Profil „pof Vase 0.20mm X2D“.</p>
      <div class="pdr-n" style="color:${s.ok?'var(--green)':'var(--amber)'}">${s.ok?'● ':'○ '}${s.t}${s.ok?'':'<br><span style="color:var(--mute)">Der Auftrag wartet trotzdem und startet, sobald der Mac wieder da ist.</span>'}</div>
      ${window.pofOberflaeche?pofOberflaeche.ui(o.modus):''}
      <p style="margin-top:12px">${o.farben&&o.farben.length>1?'Farben aus dem AMS (Fach je Farbe)':'Welches Fach im AMS?'}</p><div class="pdr-f">${[1,2,3,4].map(i=>`<button data-f="${i}" class="${i===slot?'on':''}">Fach ${i}</button>`).join('')}</div>
      <div class="pdr-s" hidden>${STUFEN.map(([k,t])=>`<div data-s="${k}"><i>○</i>${t}</div>`).join('')}</div><div class="pdr-bar" hidden><b></b></div><p data-t></p><div class="pdr-n" data-vz hidden></div>
      <div class="pdr-r"><button data-x>Abbrechen</button><button data-tab hidden>Drucker-Tab öffnen</button><button data-vor title="Slict auf dem Mac zur Probe, druckt nicht">Zeit, Gramm, Preis</button><button class="p" data-go>Jetzt drucken</button></div>`);
    const $=q=>m.querySelector(q);if(window.pofOberflaeche)pofOberflaeche.binden(m);
    m.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{slot=+b.dataset.f;try{localStorage.setItem('pofDruckFach',slot)}catch(x){}m.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b))});
    $('[data-x]').onclick=()=>m.remove();
    $('[data-tab]').onclick=()=>{try{TOP.pofOpenWeb?TOP.pofOpenWeb('drucker/'):location.href='../drucker/'}catch(e){location.href='../drucker/'}m.remove()};
    const zeig=(i,t,ok)=>{m.querySelectorAll('[data-s]').forEach((d,j)=>{d.className=j<i||ok&&j<=i?'ok':j===i?'on':'';d.querySelector('i').textContent=d.className==='ok'?'✓':j===i?'●':'○'});$('[data-t]').textContent=t||'';$('.pdr-bar b').style.width=Math.max(5,(i+(ok?1:.5))/STUFEN.length*100)+'%'};
    /* v364 (17.12.2026): Vorschau aus dem echten Slice. Legt einen Probe-Auftrag an (trocken: die Brücke slict und hört vor dem Drucker auf),
       zeigt Dauer, Gramm und Kosten. Druckt nie. Preis pro Gramm: localStorage pofPreisG (Standard 0,025 €), später aus dem Finanzen-Buch (v382). */
    $('[data-vor]').onclick=async()=>{const vb=$('[data-vor]'),vz=$('[data-vz]');vb.disabled=true;vz.hidden=false;vz.style.color='var(--mute)';vz.textContent='Modell vorbereiten …';
      const ft=x=>{vz.style.color='var(--amber)';vz.textContent=x;vb.disabled=false;vb.textContent='Nochmal berechnen'};
      fangen=[];try{o.export()}catch(x){fangen=null;return ft('Export ging nicht: '+x.message)}
      let n=-1;while(n!==fangen.length){n=fangen.length;await new Promise(r=>setTimeout(r,1300))}
      const teile=fangen;fangen=null;if(!teile.length)return ft('Kein Modell gefunden.');
      let id;try{const pf=[];for(const t of teile){vz.textContent='Lade Modell hoch …';const u=await fn('hochladen',{name:t.name});if(!u.url)throw new Error(u.fehler||'kein Upload-Link');
          const r=await fetch(u.url,{method:'PUT',headers:{apikey:PUB,'content-type':'application/octet-stream','x-upsert':'true'},body:t.blob});if(!r.ok)throw new Error('Upload '+r.status);pf.push({name:t.name,pfad:u.pfad,...((o.meta&&o.meta[t.name])||{})})}
        const a=await fn('auftrag',{name:(o.name||teile[0].name)+'_vorschau',titel:'Vorschau: '+(o.titel||''),modus:o.modus||'normal',slot,teile:pf,opt:window.pofOberflaeche?pofOberflaeche.opt():{},trocken:true});if(!a.id)throw new Error(a.fehler||'abgelehnt');id=a.id}
      catch(x){return ft('Vorschau ging nicht: '+x.message+'. Es wurde nichts gedruckt.')}
      vz.textContent='Der Mac slict zur Probe (1–3 Minuten), es wird nichts gedruckt …';
      for(let k=0;k<160;k++){await new Promise(r=>setTimeout(r,2500));if(!document.body.contains(m))return;const A=await doc('drucker/auftraege');const a=A&&(A.list||[]).find(x=>x.id===id);if(!a)continue;
        if(a.stufe==='fehler')return ft('Slicen ging nicht: '+(a.text||''));
        if(a.info&&a.info.sekunden&&(a.stufe==='fertig'||a.stufe==='slicen'||a.info.gramm)){let pg=.025;try{pg=+localStorage.getItem('pofPreisG')||.025}catch(e){}
          const g=a.info.gramm||0,eur=g*pg;vz.style.color='var(--ink2)';
          vz.innerHTML=`<b>ca. ${fmt(a.info.sekunden)}</b> · ${Math.round(g)} g · ≈ ${eur.toFixed(2).replace('.',',')} €<br><span style="color:var(--mute)">aus dem echten Slice, nichts gedruckt · ${(pg*1000).toFixed(0)} € pro kg</span>`;vb.disabled=false;vb.textContent='Nochmal berechnen';return}
        if(a.stufe==='fertig')return ft(a.text||'Fertig, aber ohne Werte.')}
      ft('Der Mac hat nicht geantwortet. Es wurde nichts gedruckt.')};
    $('[data-go]').onclick=async()=>{
      const go=$('[data-go]');go.disabled=true;go.textContent='Läuft …';$('[data-vor]').hidden=true;$('[data-x]').textContent='Schließen';$('[data-tab]').hidden=false;
      $('.pdr-s').hidden=false;$('.pdr-bar').hidden=false;zeig(0,'Modell vorbereiten …');
      fangen=[];try{o.export()}catch(x){fangen=null;try{fn('log',{wo:'maker',text:'Export: '+x.message})}catch(e){}zeig(0,'Export ging nicht: '+x.message);return}
      let n=-1;while(n!==fangen.length){n=fangen.length;await new Promise(r=>setTimeout(r,1300))}
      const teile=fangen;fangen=null;if(!teile.length){zeig(0,'Kein Modell gefunden.');return}
      /* Wackelige Verbindung (Hotspot): Hochladen bis zu 3-mal versuchen. Der Auftrag selbst wird nie wiederholt, damit nichts doppelt gedruckt wird. */
      const netz=x=>x instanceof TypeError||/load failed|failed to fetch|network/i.test((x&&x.message)||'');
      const nochmal=async(f,was)=>{for(let k=1;;k++){try{return await f()}catch(x){if(!netz(x)||k>=3)throw x;zeig(0,`Verbindung hakt – ${was}, Versuch ${k+1} von 3 …`);await new Promise(r=>setTimeout(r,1500*k))}}};
      let id;try{const pf=[];for(const [i,t] of teile.entries()){zeig(0,`Lade ${teile.length>1?'Teil '+(i+1)+'/'+teile.length:'Modell'} hoch (${(t.blob.size/1e6).toFixed(1)} MB) …`);
          const u=await nochmal(()=>fn('hochladen',{name:t.name}),'Upload-Link');if(!u.url)throw new Error(u.fehler||'kein Upload-Link');
          const r=await nochmal(()=>fetch(u.url,{method:'PUT',headers:{apikey:PUB,'content-type':'application/octet-stream','x-upsert':'true'},body:t.blob}),'Hochladen');if(!r.ok)throw new Error('Upload '+r.status);pf.push({name:t.name,pfad:u.pfad,...((o.meta&&o.meta[t.name])||{})})}
        const a=await fn('auftrag',{name:o.name||teile[0].name,titel:o.titel,modus:o.modus||'normal',slot,teile:pf,opt:window.pofOberflaeche?pofOberflaeche.opt():{},trocken:!!o.trocken});if(!a.id)throw new Error(a.fehler||'Auftrag abgelehnt');id=a.id}
      catch(x){try{fn('log',{wo:'maker',text:'Upload/Auftrag: '+x.message})}catch(e){}zeig(0,netz(x)?'Ging nicht: keine Verbindung zum Server (WLAN oder Hotspot prüfen). Es wurde nichts gedruckt.':'Ging nicht: '+x.message);go.disabled=false;go.textContent='Nochmal';go.onclick=()=>{m.remove();drucken(o)};return}
      zeig(1,'Wartet auf deinen Mac …');
      for(let k=0;k<900;k++){await new Promise(r=>setTimeout(r,2500));if(!document.body.contains(m))return;const A=await doc('drucker/auftraege');const a=A&&(A.list||[]).find(x=>x.id===id);if(!a)continue;
        let t=a.text||'';if(a.info&&a.info.sekunden)t+=` · ca. ${fmt(a.info.sekunden)}${a.info.gramm?', '+Math.round(a.info.gramm)+' g':''}`;
        if(a.stufe==='fehler'){zeig(Math.max(1,STI.slicen),t);go.disabled=false;go.textContent='Nochmal';go.onclick=()=>{m.remove();drucken(o)};return}
        const i=STI[a.stufe]??1;zeig(i,t,a.stufe==='laeuft'||a.stufe==='fertig');
        if(a.stufe==='laeuft'||a.stufe==='fertig'){go.textContent=a.stufe==='laeuft'?'Druckt ✓':'Fertig';return}}};
  }
  window.pofDrucker={drucken,status:()=>doc('drucker/status')};
  /* Druckerauswahl im Werkzeug (#printer): statt nur A1/X2D die ganze Liste aus druck.js + „Eigener Drucker“ (Name, Bauraum x/y/z).
     Die alten Knöpfe bleiben versteckt da, damit das Werkzeug weiter P.drucker bekommt (a1, x2d, p1s …). Gespeichert in localStorage „pofDrucker“ / „pofDruckerEigen“ (+ Cloud). */
  function druckerWahl(){const seg=document.getElementById('printer'),W=window.pofDruckerWahl;if(!seg||!W||seg.__pdw)return;seg.__pdw=1;
    if(!document.getElementById('pdwCss')){const c=document.createElement('style');c.id='pdwCss';c.textContent='.pdr-sel{width:100%;border:1px solid var(--line2,#ccc);background:transparent;color:var(--ink,inherit);border-radius:var(--r-ctl,6px);padding:8px;font:inherit;font-size:12.5px;cursor:pointer}.pdr-sel option{color:#121212}';document.head.appendChild(c)}
    const sel=document.createElement('select');sel.className='pdr-sel';sel.title='Drucker';seg.hidden=true;seg.style.display='none';seg.insertAdjacentElement('afterend',sel);
    let inf=document.getElementById('prInfo');if(!inf){inf=document.createElement('p');inf.className='muted';inf.id='prInfo';sel.insertAdjacentElement('afterend',inf)}
    const zeig=()=>{const k=W.get(),d=W.liste()[k];sel.innerHTML=W.optionen(k,true);
      let b=seg.querySelector(`[data-p="${k.toLowerCase()}"]`);if(!b){b=document.createElement('button');b.type='button';b.dataset.p=k.toLowerCase();b.textContent=d.n;seg.appendChild(b)}
      if(!b.classList.contains('on'))b.click();
      inf.textContent=`${d.n}: Bauraum ${d.b.join(' × ')} mm (B × T × H). Düse 0,4, 0,2 mm Schichten.`};
    sel.onchange=()=>{const v=sel.value;if(v==='+')W.eigenDialog(zeig);else if(v==='~')W.bearbeiten(W.get(),zeig);else W.set(v)};
    window.addEventListener('pofdrucker',zeig);zeig()}
  {const los=()=>setTimeout(druckerWahl,300);document.readyState==='complete'?los():addEventListener('load',los)}
  /* Knopf neben den STL-Export setzen */
  window.pofDruckKnopf=function(nach,o){const ziel=typeof nach==='string'?document.getElementById(nach):nach;if(!ziel||document.getElementById('pdrBtn'))return;
    const b=document.createElement('button');b.id='pdrBtn';b.className='btn pdr-b';b.textContent='Jetzt drucken (X2D)';b.onclick=()=>drucken(typeof o==='function'?o():o);ziel.insertAdjacentElement('afterend',b);return b};
})();
