/* pof Maker Space · „Drucken“: legt das Modell als Auftrag in deine Cloud (Funktion „drucker“); die Drucker-Brücke auf dem Mac holt ihn ab und schickt ihn an den X2D.
   Nutzt den normalen STL-Export des Werkzeugs: die Datei wird abgefangen statt heruntergeladen.
   Vor dem Start (26.12.2026): Reicht die Rolle im gewählten Fach (v411, Rechnung in druck.js › pofRollen)? Passt das Teil auf den X2D? Welches Profil gilt für dieses Werkzeug (v400, oberflaeche.js)? */
(function(){
  let fangen=null;const blobs=new Map();
  const oURL=URL.createObjectURL.bind(URL);
  URL.createObjectURL=function(o){const u=oURL(o);try{if(o instanceof Blob)blobs.set(u,o)}catch(e){}return u};
  const oClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(fangen&&/\.stl$/i.test(this.download||'')&&blobs.has(this.href)){fangen.push({name:this.download.replace(/\.stl$/i,''),blob:blobs.get(this.href)});return}return oClick.apply(this,arguments)};

  const css=`.pdr-b{display:block;width:100%;margin-top:8px}.pdr-m{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:14px/1.45 var(--ui,system-ui),sans-serif}
.pdr-k{box-sizing:border-box;background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);width:min(440px,92vw);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;padding:20px 20px 16px}
.pdr-k h3{margin:0 0 4px;font-size:18px;font-weight:600;letter-spacing:-.02em}.pdr-k p{margin:6px 0;color:var(--mute,#8e8e89)}.pdr-s{display:flex;flex-direction:column;gap:6px;margin:14px 0}
.pdr-s div{display:flex;gap:10px;align-items:center;color:var(--faint,#6f6e69)}.pdr-s div.on{color:var(--ink,#f2f2ef)}.pdr-s div.ok{color:var(--green,#78d08e)}.pdr-s i{width:18px;text-align:center;font-style:normal}
.pdr-bar{height:6px;border-radius:1px;background:var(--line,#262626);overflow:hidden;margin:10px 0}.pdr-bar b{display:block;height:100%;background:var(--ink2,#cfcfca);width:0;transition:width .28s var(--ease)}
.pdr-r{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.pdr-r button{border:1px solid var(--line2,#353535);background:none;color:var(--ink,#f2f2ef);border-radius:var(--r-pill,8px);padding:9px 14px;font:inherit;cursor:pointer}.pdr-r button.p{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}
.pdr-f{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0}.pdr-f button{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;border:1px solid var(--line,#262626);background:none;color:var(--ink2,#cfcfca);border-radius:var(--r-frame,3px);padding:16px 4px 9px;font:inherit;cursor:pointer}
.pdr-f button.on{border-color:var(--ink,#f2f2ef);box-shadow:inset 0 0 0 1px var(--ink,#f2f2ef);color:var(--ink,#f2f2ef)}.pdr-f button:disabled{opacity:1;cursor:default}.pdr-f button:disabled:not(.on){opacity:.4}
.pdr-f u,.pdr-f small{font:400 10.5px/1.3 var(--rand,ui-monospace),monospace;letter-spacing:.02em;color:var(--edge,#9a978f);font-variant-numeric:tabular-nums;text-decoration:none}.pdr-f u{position:absolute;left:7px;top:6px}.pdr-f b{max-width:100%;font-weight:500;font-size:12.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pdr-u{display:grid;grid-template-columns:9px 1fr;gap:2px 10px;align-items:baseline;margin:12px 0 2px;color:var(--ink2,#cfcfca)}.pdr-u i{width:9px;height:9px;border-radius:50%;background:var(--edge,#9a978f)}.pdr-u.reicht i{background:var(--green,#78d08e)}.pdr-u.knapp i{background:var(--amber,#ff9f5a)}.pdr-u.fehlt i,.pdr-u.leer i{background:var(--red,#ff5b4a)}
.pdr-u b{font-weight:600;color:var(--ink,#f2f2ef)}.pdr-u.fehlt b,.pdr-u.leer b{color:var(--red,#ff5b4a)}.pdr-u select{grid-column:2;width:100%;min-height:38px;margin-top:6px;background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:8px;font:inherit;font-size:13px}
.pdr-g{display:flex;align-items:center;gap:12px;margin:12px 0 2px;color:var(--mute,#8e8e89)}.pdr-g svg{flex:none}.pdr-g b{font-weight:600;color:var(--red,#ff5b4a)}
.pdr-k [hidden]{display:none!important}.pdr-n{background:var(--card2,#1d1d1d);border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);padding:10px 12px;margin:10px 0;color:var(--ink2,#cfcfca);font-size:13px}.pdr-n code{background:var(--bg,#0a0a0a);padding:1px 5px;border-radius:var(--r-frame,3px)}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  const PUB='sb_publishable_Ni3cuJH-V8UmzQKZoGkfFw_9uvDAm-L';
  const TOP=(()=>{try{return window.top.pofFn?window.top:window.parent}catch(e){return window.parent}})();
  const fn=(op,body)=>TOP.pofFn('drucker?op='+op,body);
  async function doc(p){try{const db=await TOP.claude.use('db');const d=await db.doc(p).get();return d.exists?d.data():null}catch(e){return null}}
  const fmt=s=>{s=Math.round(s/60);return s<60?s+' Min.':Math.floor(s/60)+' Std. '+(s%60?s%60+' Min.':'')};
  const STUFEN=[['hoch','Modell in deine Cloud laden'],['abgeholt','Mac holt den Auftrag'],['slicen','Bambu Studio slict'],['hochladen','An den Drucker schicken'],['laeuft','Druckt']];
  const STI={wartet:0,abgeholt:1,projekt:1,slicen:2,hochladen:3,starten:3,laeuft:4,fertig:4,fehler:-1};
  function modal(html){const m=document.createElement('div');m.className='pdr-m';m.setAttribute('role','dialog');m.setAttribute('aria-label','Drucken');m.innerHTML=`<div class="pdr-k">${html}</div>`;document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.remove()});return m}
  function statusText(st){if(!st)return{ok:false,t:'Der Mac mit der Drucker-Brücke hat sich noch nie gemeldet.'};const alt=Date.now()-(st.zeit||0);
    if(alt>3*60e3)return{ok:false,t:`Mac „${st.mac||'?'}“ zuletzt vor ${Math.round(alt/60e3)} Min. gesehen – ist er an und im Hotspot?`};
    if(!st.online)return{ok:false,t:'Mac ist da, aber der Drucker antwortet nicht: '+(st.grund||'')};
    /* Druckt er noch, nimmt er keinen zweiten Auftrag an, und die Brücke meldet „Druck läuft“ vom alten: dann gar nicht erst schicken */
    const d=st.druck||{},belegt=/^(RUNNING|PREPARE|PAUSE|SLICING)$/.test(d.gcode_state||'');if(belegt)return{ok:false,belegt,d:'Erst fertig drucken und die Platte leeren. Zeit, Gramm und Preis gehen schon jetzt.',t:`X2D ${d.gcode_state==='PAUSE'?'pausiert':'druckt gerade'} · ${d.mc_percent||0} %${d.mc_remaining_time>0?', noch '+fmt(d.mc_remaining_time*60):''}`};
    return{ok:true,t:`X2D bereit · ${({IDLE:'wartet',FINISH:'fertig',FAILED:'letzter Druck abgebrochen'})[d.gcode_state]||d.gcode_state||'verbunden'}`}}

  /* Bereitet der Mac noch einen Auftrag vor, holt er einen zweiten zwar ab, legt ihn aber weg: der wäre verloren. Darum so lange keinen schicken, auch keine Probe */
  const VORBEREITUNG=['wartet','abgeholt','projekt','slicen','hochladen','starten'];
  function lage(st,A){const s=statusText(st);if(!s.ok)return s;const a=((A&&A.list)||[]).find(x=>VORBEREITUNG.includes(x.stufe)&&Date.now()-(x.t||x.at||0)<10*60e3);
    return a?{ok:false,belegt:true,mac:true,d:'Danach geht es hier von selbst weiter.',t:`Der Mac bereitet noch „${String(a.titel||a.name||'einen Druck').replace(/[&<>"]/g,'')}“ vor`}:s}

  /* Export des Werkzeugs abfangen: wartet, bis 1,3 s lang keine Datei mehr dazukommt */
  async function einfangen(o){fangen=[];try{o.export()}catch(x){fangen=null;throw new Error('Export ging nicht: '+x.message)}
    let n=-1;while(n!==fangen.length){n=fangen.length;await new Promise(r=>setTimeout(r,1300))}
    const teile=fangen;fangen=null;if(!teile.length)throw new Error('Kein Modell gefunden.');return teile}
  /* Punkte einer STL (binär) als flache Liste, für Gramm je Farbe */
  async function punkte(blob){const d=new DataView(await blob.arrayBuffer()),n=d.byteLength>84?d.getUint32(80,true):0;if(84+n*50!==d.byteLength)return null;const V=new Float32Array(n*9);for(let i=0;i<n;i++)for(let k=0;k<9;k++)V[i*9+k]=d.getFloat32(84+i*50+12+k*4,true);return V}
  const G=v=>Math.round(v)+' g';

  async function drucken(o){
    const dcEl=document.getElementById('dc'),rot=dcEl&&/So nicht druckbar/.test(dcEl.innerText);
    if(rot){const mm=modal(`<h3>So nicht druckbar</h3><p>${dcEl.innerText.split('\n').slice(1,3).join('<br>')}</p><div class="pdr-n" style="color:var(--amber)">Im Spiralvasen-Modus würde das Wirrwarr geben. Mit „Druckbar machen“ bleibt die Idee, aber Überhänge und Sprünge werden so flach, dass es hält.</div><div class="pdr-r"><button data-x>Abbrechen</button><button data-trotz>Trotzdem drucken</button><button class="p" data-fix>Druckbar machen</button></div>`);
      const go=await new Promise(res=>{mm.querySelector('[data-x]').onclick=()=>res(0);mm.querySelector('[data-trotz]').onclick=()=>res(1);mm.querySelector('[data-fix]').onclick=()=>res(2)});mm.remove();
      if(!go)return;if(go===2){const b=document.getElementById('dcFix');b&&b.click();await new Promise(r=>setTimeout(r,1500))}}
    if(!TOP.pofFn){modal(`<h3>Drucken</h3><p>Öffne den Maker Space in deiner pof App, dann geht „Drucken“ von überall – auch vom iPhone.</p><div class="pdr-r"><button data-x>OK</button></div>`).querySelector('[data-x]').onclick=e=>e.target.closest('.pdr-m').remove();return}
    if(!window.pofRollen)await new Promise(r=>{const x=document.createElement('script');x.src='druck.js?r=2';x.onload=x.onerror=r;document.head.appendChild(x)});   // alte Kopie von druck.js im Zwischenspeicher
    const R=window.pofRollen,OB=window.pofOberflaeche;if(OB&&OB.bereit)await Promise.race([OB.bereit,new Promise(r=>setTimeout(r,1200))]);
    const st=await doc('drucker/status');const LA=R?await R.lager():{lager:[]},A0=await doc('drucker/auftraege');let s=lage(st,A0);
    if(R&&A0&&R.abziehen(LA,A0))R.sichern(LA).catch(()=>{});
    if(OB&&OB.fuer)OB.fuer(o,st&&st.bruecke);
    let slot=1;try{slot=+localStorage.getItem('pofDruckFach')||1}catch(e){}
    const mehr=!!(o.meta&&Object.keys(o.meta).length),profil=()=>OB&&OB.kurz?OB.kurz(o.modus):(o.modus==='vase'?'Spiralvase, eine Wand':'2 Wände, 15 % Füllung');
    const m=modal(`<h3>${String(o.titel||'Drucken').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))} · Bambu X2D</h3><p data-pr>${profil()}</p>
      <div class="pdr-n" data-st></div>
      ${OB?OB.ui(o.modus):''}
      <p style="margin-top:12px">${mehr?'Farben aus dem AMS (Fach je Farbe)':'Welches Fach im AMS?'}</p><div class="pdr-f"></div><div data-u></div>
      <div class="pdr-s" hidden>${STUFEN.map(([k,t])=>`<div data-s="${k}"><i>○</i>${t}</div>`).join('')}</div><div class="pdr-bar" hidden><b></b></div><p data-t></p><div class="pdr-n" data-vz hidden></div>
      <div class="pdr-r"><button data-x>Abbrechen</button><button data-tab hidden>Drucker-Tab öffnen</button><button data-vor title="Slict auf dem Mac zur Probe, druckt nicht">Zeit, Gramm, Preis</button><button class="p" data-go>Jetzt drucken</button></div>`);
    const $=q=>m.querySelector(q);
    const stand=()=>{const e=$('[data-st]');e.style.color=s.ok?'var(--green)':'var(--amber)';e.innerHTML=(s.ok?'● ':'○ ')+s.t+(s.ok?'':'<br><span style="color:var(--mute)">'+(s.d||'Der Auftrag wartet trotzdem und startet, sobald der Mac wieder da ist.')+'</span>')};stand();
    /* Bedarf: genau aus dem Probe-Slice (gilt, bis das Profil wechselt), sonst die Schätzung aus dem Werkzeug. ANT: Anteil je Fach bei mehreren Farben, aus den echten STL-Teilen. */
    let GENAU=null,ANT=null,TEILE=null,EIGEN=null,WARN=false,MAC=false,PASST=false,laeuft=false,probe=false;
    /* Beim Lampenfuß schätzt das Werkzeug die ganze Lampe, gedruckt wird ein Teil: dann zählt nur die echte STL (auch mit o.messen) */
    const echt=!!o.messen||/lampenfuss/.test(location.pathname),sch=()=>EIGEN||(echt?null:window.pofSchaetzung)||null;
    const holen=()=>TEILE||(TEILE=einfangen(o).catch(x=>{TEILE=null;throw x}));
    const anteile=async()=>{if(!mehr||ANT||!window.pofDruckGramm)return;const L=await holen(),A={};let sum=0;for(const x of L){const f=(o.meta[x.name]&&o.meta[x.name].slot)||slot,V=await punkte(x.blob),g=V?pofDruckGramm(V,null,o.modus):0;A[f]=(A[f]||0)+g;sum+=g}if(sum>0){for(const f in A)A[f]/=sum;ANT=A}};
    const bedarf=()=>{const g=GENAU?GENAU.g:(sch()||{}).g||0;if(!g)return{};if(!mehr)return{[slot]:g};const b={};for(const f in ANT||{})b[f]=g*ANT[f];return b};
    /* Das Modell gegen den Bauraum des X2D (nicht gegen den Drucker, der im Werkzeug gewählt ist). eng = passt aufs Bett, aber nicht durch die automatische Anordnung
       der Brücke (druck.js › direkt). Ab Brücke 2026.12.26 liegt ein einzelnes Teil fest in der Mitte, dann zählt nur noch, ob die Datei selbst aufs Bett passt;
       mehrere Farben ordnet auch sie noch an, weil der Reinigungsturm Platz braucht. */
    const platz=()=>{try{return sch().passt('X2D')}catch(e){return[]}},alteBruecke=!(String(st&&st.bruecke||'')>='2026.12.26');
    function zeichne(){const B=bedarf(),F=[1,2,3,4].map(f=>R?R.rest(f,st,LA):{fach:f,g:null,tol:0,name:'',leer:false}),an=f=>mehr?f in (ANT||{})||Object.values(o.meta).some(x=>+x.slot===f):f===slot;
      const U=Object.keys(B).map(f=>({f:+f,b:B[f],r:F[f-1],u:R?R.urteil(B[f],F[f-1],!!GENAU):'?'})).sort((a,b)=>(a.r.g==null?1e9:a.r.g/a.b)-(b.r.g==null?1e9:b.r.g/b.b)),ca=GENAU?'':'etwa ';
      const x=U.find(a=>a.u==='leer')||U.find(a=>a.u==='fehlt')||U.find(a=>a.u==='?')||U.find(a=>a.u==='knapp')||U[0];
      $('.pdr-f').innerHTML=F.map(r=>{const f=r.fach,u=(U.find(a=>a.f===f)||{}).u,g=r.leer?'leer':r.g==null?'?':G(r.g);return`<button type="button" data-f="${f}" class="${an(f)?'on':''}" aria-pressed="${an(f)}" aria-label="Fach ${f}${r.name?', '+r.name:''}, ${r.leer?'leer':r.g==null?'Rest unbekannt':G(r.g)+' übrig'}"${mehr?' disabled':''}><u>${f}</u>${R?R.bild(r.g,r.farbe,{s:52,leer:r.leer,bedarf:an(f)?B[f]:0,stand:u==='fehlt'||u==='knapp'?u:''}):''}<b>${r.name||(r.leer?'–':'Rolle?')}</b><small>${g}</small></button>`}).join('');
      const S=sch(),W=platz(),eng=!W.length&&S&&!PASST&&(alteBruecke||mehr?S.direkt===false:S.mass[0]>256||S.mass[1]>256),mac=eng||W.length>0;let h='',warn=false;
      if(!x)h=mehr&&!mac?'<div class="pdr-u"><i></i><span>Rechne die Farben aus …</span></div>':'';
      else{const r=x.r,viele=U.length>1,da=r.quelle==='ams'?'laut AMS ':r.tol>30?'etwa ':'';
        const T={reicht:viele?`<b>Reicht.</b> ${U.length} Farben, zusammen ${ca}${G(U.reduce((a,b)=>a+b.b,0))}.`:`<b>Reicht.</b> Braucht ${ca}${G(x.b)}, in Fach ${x.f} sind ${da}${G(r.g)}.`,
          knapp:`<b>Knapp in Fach ${x.f}.</b> Braucht ${ca}${G(x.b)}, da sind ${da}${G(r.g)}.${GENAU?'':' Genauer weiß es „Zeit, Gramm, Preis“.'}`,
          fehlt:`<b>Reicht nicht.</b> Fach ${x.f} wird ${viele?'zuerst ':''}leer: braucht ${ca}${G(x.b)}, da sind ${da}${G(r.g)}.`,
          leer:`<b>Fach ${x.f} ist leer.</b>`,'?':`Rest in Fach ${x.f} unbekannt. Der Druck braucht ${ca}${G(x.b)}.`};
        warn=x.u==='fehlt'||x.u==='leer';
        const wahl=R&&LA.lager.length&&(x.u==='?'||r.quelle==='lager');
        h=`<div class="pdr-u ${x.u==='?'?'unklar':x.u}" role="status"><i></i><span>${T[x.u]}</span>${wahl?`<select data-rolle="${x.f}" aria-label="Rolle in Fach ${x.f}"><option value="">${x.u==='?'?`Welche Rolle liegt in Fach ${x.f}?`:`Andere Rolle in Fach ${x.f} …`}</option>${R.optionen(LA,r.farbe)}</select>`:''}</div>`}
      for(const w of W)h+=`<div class="pdr-g">${w.bild}<span><b>${w.text[0]}</b><br>${w.text[1]}.</span></div>`;
      if(eng)h+=`<div class="pdr-u knapp"><i></i><span><b>Zu groß für den Direktdruck.</b> ${S.mass[0]} × ${S.mass[1]} mm. In Bambu Studio passt es.</span></div>`;
      if(mac)h+=`<p>„Am Mac öffnen“ legt das Modell mit deinem Profil in Bambu Studio bereit, gedruckt wird dabei nichts. Dort ${eng?'anordnen':'drehen oder teilen'} und drucken.</p>`;
      $('[data-u]').innerHTML=h;WARN=warn;MAC=mac;if(!laeuft){const go=$('[data-go]');const zu=!!s.mac||probe||!!s.belegt&&!mac;go.textContent=probe?'Rechnet noch':s.mac?'Mac arbeitet noch':mac?'Am Mac öffnen':zu?'Druckt noch':warn?'Trotzdem drucken':'Jetzt drucken';$('[data-vor]').disabled=!!s.mac||probe;go.disabled=zu;go.style.opacity=zu?.45:'';go.classList.toggle('p',mac||!warn);$('[data-vor]').hidden=mac}
      const w=$('[data-rolle]');if(w)w.onchange=async()=>{if(!w.value)return;const f=+w.dataset.rolle,D=await R.lager();R.zuordnen(D,w.value,f);LA.lager=D.lager;zeichne();try{await R.sichern(D)}catch(e){}}}
    /* Hat das Werkzeug noch nichts geschätzt (gerade erst geladen) oder schätzt es etwas anderes, kommt die Schätzung aus der echten STL */
    const nachholen=async()=>{for(let k=0;k<5&&!echt&&!window.pofSchaetzung;k++)await new Promise(r=>setTimeout(r,300));if(sch()||!window.pofDruck)return;const P=[];for(const x of await holen()){const V=await punkte(x.blob);if(V)P.push(V)}
      const V=new Float32Array(P.reduce((a,v)=>a+v.length,0));let n=0;for(const v of P){V.set(v,n);n+=v.length}if(!n)return;const alt=window.pofSchaetzung;pofDruck(document.createElement('div'),V,null,o.modus);EIGEN=window.pofSchaetzung;if(alt)window.pofSchaetzung=alt};
    zeichne();if(!sch())nachholen().then(zeichne,()=>{});if(mehr)anteile().then(zeichne,()=>{$('[data-u]').textContent=''});
    if(OB)OB.binden(m,()=>{$('[data-pr]').textContent=profil();if(GENAU){GENAU=null;$('[data-vz]').hidden=true}zeichne()});
    $('.pdr-f').onclick=e=>{const b=e.target.closest('[data-f]');if(!b||b.disabled||laeuft)return;slot=+b.dataset.f;try{localStorage.setItem('pofDruckFach',slot)}catch(x){}zeichne();const n=$(`[data-f="${slot}"]`);n&&n.focus({preventScroll:true})};
    $('[data-x]').onclick=()=>m.remove();
    /* Ist der Druck fertig, während das Fenster offen ist, wird der Knopf von selbst frei */
    if(s.belegt){const uhr=setInterval(async()=>{if(!document.body.contains(m)||laeuft||!s.belegt){clearInterval(uhr);return}if(probe)return;s=lage(await doc('drucker/status'),await doc('drucker/auftraege'));stand();zeichne()},8000)}
    $('[data-tab]').onclick=()=>{try{TOP.pofOpenWeb?TOP.pofOpenWeb('drucker/'):location.href='../drucker/'}catch(e){location.href='../drucker/'}m.remove()};
    const zeig=(i,t,ok)=>{m.querySelectorAll('[data-s]').forEach((d,j)=>{d.className=j<i||ok&&j<=i?'ok':j===i?'on':'';d.querySelector('i').textContent=d.className==='ok'?'✓':j===i?'●':'○'});$('[data-t]').textContent=t||'';$('.pdr-bar b').style.width=Math.max(5,(i+(ok?1:.5))/STUFEN.length*100)+'%'};
    /* v364 (17.12.2026): Vorschau aus dem echten Slice. Legt einen Probe-Auftrag an (trocken: die Brücke slict und hört vor dem Drucker auf),
       zeigt Dauer, Gramm und Kosten. Druckt nie. Preis je kg: pofEurKg in druck.js (Durchschnitt deiner Rollen). Die Gramm gehen danach in die Prüfung oben (v411). */
    $('[data-vor]').onclick=async()=>{const vb=$('[data-vor]'),vz=$('[data-vz]');probe=true;zeichne();vz.hidden=false;vz.style.color='var(--mute)';vz.textContent='Modell vorbereiten …';
      const ft=x=>{probe=false;zeichne();vz.style.color='var(--amber)';vz.textContent=x;vb.textContent='Nochmal berechnen'};
      let teile;try{teile=await holen();await anteile()}catch(x){return ft(x.message)}
      let id;try{const pf=[];for(const t of teile){vz.textContent='Lade Modell hoch …';const u=await fn('hochladen',{name:t.name});if(!u.url)throw new Error(u.fehler||'kein Upload-Link');
          const r=await fetch(u.url,{method:'PUT',headers:{apikey:PUB,'content-type':'application/octet-stream','x-upsert':'true'},body:t.blob});if(!r.ok)throw new Error('Upload '+r.status);pf.push({name:t.name,pfad:u.pfad,...((o.meta&&o.meta[t.name])||{})})}
        const a=await fn('auftrag',{name:(o.name||teile[0].name)+'_vorschau',titel:'Vorschau: '+(o.titel||''),modus:o.modus||'normal',slot,teile:pf,opt:OB?OB.opt(o.modus):{},trocken:true});if(!a.id)throw new Error(a.fehler||'abgelehnt');id=a.id}
      catch(x){return ft('Vorschau ging nicht: '+x.message+'. Es wurde nichts gedruckt.')}
      vz.textContent='Der Mac slict zur Probe (1 bis 3 Minuten), es wird nichts gedruckt …';
      for(let k=0;k<160;k++){await new Promise(r=>setTimeout(r,2500));if(!document.body.contains(m))return;const A=await doc('drucker/auftraege');const a=A&&(A.list||[]).find(x=>x.id===id);if(!a)continue;
        if(a.stufe==='fehler')return ft('Slicen ging nicht: '+(a.text||''));
        if(a.info&&a.info.sekunden&&(a.stufe==='fertig'||a.stufe==='slicen'||a.info.gramm)){const kg=window.pofEurKg?pofEurKg():22,g=a.info.gramm||0,eur=g*kg/1000;vz.style.color='var(--ink2)';
          vz.innerHTML=`<b>${fmt(a.info.sekunden)}</b> · ${G(g)} · ${eur.toFixed(2).replace('.',',')} €<br><span style="color:var(--mute)">Aus dem echten Slice, nichts gedruckt. Filament ${kg.toFixed(0)} € je kg.</span>`;vb.textContent='Nochmal berechnen';probe=false;if(g)GENAU={g};zeichne();return}
        if(a.stufe==='fertig')return ft(a.text||'Fertig, aber ohne Werte.')}
      ft('Der Mac hat nicht geantwortet. Es wurde nichts gedruckt.')};
    $('[data-go]').onclick=async()=>{
      /* „Am Mac öffnen“ geht als Probe-Auftrag raus und druckt nie: Scheitert das Slicen, öffnet die Brücke das Projekt in Bambu Studio. Klappt es doch, wird erst danach „Jetzt drucken“ angeboten. */
      const go=$('[data-go]'),nurMac=MAC;
      /* Mehrere Farben: erst jetzt steht je Fach fest, was gebraucht wird. Reicht eines nicht, hält der erste Tipp an. */
      if(mehr&&!ANT&&!WARN){go.disabled=true;await anteile().catch(()=>{});go.disabled=false;zeichne();if(WARN)return}
      laeuft=true;go.disabled=true;go.textContent='Läuft …';$('[data-vor]').hidden=true;$('[data-x]').textContent='Schließen';$('[data-tab]').hidden=false;
      $('.pdr-s').hidden=false;$('.pdr-bar').hidden=false;zeig(0,'Modell vorbereiten …');
      let teile;try{teile=await holen()}catch(x){try{fn('log',{wo:'maker',text:x.message})}catch(e){}zeig(0,x.message);return}
      /* Wackelige Verbindung (Hotspot): Hochladen bis zu 3-mal versuchen. Der Auftrag selbst wird nie wiederholt, damit nichts doppelt gedruckt wird. */
      const netz=x=>x instanceof TypeError||/load failed|failed to fetch|network/i.test((x&&x.message)||'');
      const nochmal=async(f,was)=>{for(let k=1;;k++){try{return await f()}catch(x){if(!netz(x)||k>=3)throw x;zeig(0,`Verbindung hakt – ${was}, Versuch ${k+1} von 3 …`);await new Promise(r=>setTimeout(r,1500*k))}}};
      let id;try{const pf=[];for(const [i,t] of teile.entries()){zeig(0,`Lade ${teile.length>1?'Teil '+(i+1)+'/'+teile.length:'Modell'} hoch (${(t.blob.size/1e6).toFixed(1)} MB) …`);
          const u=await nochmal(()=>fn('hochladen',{name:t.name}),'Upload-Link');if(!u.url)throw new Error(u.fehler||'kein Upload-Link');
          const r=await nochmal(()=>fetch(u.url,{method:'PUT',headers:{apikey:PUB,'content-type':'application/octet-stream','x-upsert':'true'},body:t.blob}),'Hochladen');if(!r.ok)throw new Error('Upload '+r.status);pf.push({name:t.name,pfad:u.pfad,...((o.meta&&o.meta[t.name])||{})})}
        const a=await fn('auftrag',{name:o.name||teile[0].name,titel:o.titel,modus:o.modus||'normal',slot,teile:pf,opt:OB?OB.opt(o.modus):{},trocken:!!o.trocken||nurMac});if(!a.id)throw new Error(a.fehler||'Auftrag abgelehnt');id=a.id}
      catch(x){try{fn('log',{wo:'maker',text:'Upload/Auftrag: '+x.message})}catch(e){}zeig(0,netz(x)?'Ging nicht: keine Verbindung zum Server (WLAN oder Hotspot prüfen). Es wurde nichts gedruckt.':'Ging nicht: '+x.message);go.disabled=false;go.textContent='Nochmal';go.onclick=()=>{m.remove();drucken(o)};return}
      zeig(1,'Wartet auf deinen Mac …');
      for(let k=0;k<900;k++){await new Promise(r=>setTimeout(r,2500));if(!document.body.contains(m))return;const A=await doc('drucker/auftraege');const a=A&&(A.list||[]).find(x=>x.id===id);if(!a)continue;
        let t=a.text||'';if(a.info&&a.info.sekunden)t+=` · ca. ${fmt(a.info.sekunden)}${a.info.gramm?', '+Math.round(a.info.gramm)+' g':''}`;
        if(a.stufe==='fehler'){zeig(Math.max(1,STI.slicen),t);go.disabled=false;go.textContent='Nochmal';go.onclick=()=>{m.remove();drucken(o)};return}
        /* „fertig“ ohne „laeuft“ heißt: Der Mac hat das Projekt in Bambu Studio geöffnet, gedruckt wird dort von Hand */
        if(a.stufe==='fertig'&&nurMac&&a.info&&a.info.gramm){PASST=true;GENAU={g:a.info.gramm};laeuft=false;$('.pdr-s').hidden=true;$('.pdr-bar').hidden=true;$('[data-tab]').hidden=true;$('[data-t]').textContent='Passt doch: '+fmt(a.info.sekunden)+', '+G(a.info.gramm)+'. Noch nichts gedruckt.';go.disabled=false;zeichne();return}
        if(a.stufe==='fertig'){$('.pdr-s').hidden=true;$('.pdr-bar').hidden=true;$('[data-t]').textContent=t;go.textContent='Am Mac offen';return}
        const i=STI[a.stufe]??1;zeig(i,t,a.stufe==='laeuft');if(a.stufe==='laeuft'){go.textContent='Druckt ✓';return}}};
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
