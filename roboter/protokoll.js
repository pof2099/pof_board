/* pof Roboter: Druckprotokoll. Jeder Druck mit Foto und allen Werten, als Kontaktbogen.
   Werte liegen auf dem Gerät (localStorage pofTonTagebuch), Fotos auch (IndexedDB pofRobot/fotos).
   In der pof-App zusätzlich im bestehenden Ablageweg: Bild über assets, Liste in roboter/protokoll. Alte Text-Einträge bleiben erhalten. */
const $=i=>document.getElementById(i),KEY='pofTonTagebuch',DOC='roboter/protokoll';
const APP=(()=>{try{return window.parent!==window&&window.parent.claude?window.parent:null}catch(e){return null}})();
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const de=(x,n=0)=>x==null||!isFinite(x)?'':(Math.round(x*10**n)/10**n).toLocaleString('de-DE',{maximumFractionDigits:n});
const ERG={stand:'Stand bis oben',sackte:'Sackte zusammen',riss:'Riss oder Lücken',abbruch:'Abgebrochen'};
/* Fotos im Gerät */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pofRobot',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const fs=async(m,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('fotos',m),r=f(t.objectStore('fotos'));t.oncomplete=()=>{d.close();ok(r.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}})};
const foto={put:(id,b)=>fs('readwrite',s=>s.put(b,id)),get:id=>fs('readonly',s=>s.get(id)),del:id=>fs('readwrite',s=>s.delete(id))};
/* Bild laden, auch wo createImageBitmap die Drehung nicht kennt */
export async function bitmap(file){try{return await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){const im=new Image(),u=URL.createObjectURL(file);try{im.src=u;await im.decode();im.width=im.naturalWidth;im.height=im.naturalHeight;return im}finally{setTimeout(()=>URL.revokeObjectURL(u),4000)}}}
/* Foto verkleinern (höchstens 1600 px): dreht es richtig und nimmt Ort und Kameradaten heraus */
export async function klein(file,mx=1600){const b=await bitmap(file),k=Math.min(1,mx/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close&&b.close();return new Promise(ok=>c.toBlob(ok,'image/jpeg',.86))}
const URLS=new Map();
async function zeigFoto(img,t,gross){try{let u=URLS.get(t.id);if(!u){const b=t.f?await foto.get(t.id):null;if(b){u=URL.createObjectURL(b);URLS.set(t.id,u)}}if(u){img.src=u;return true}}catch(e){}
  if(t.bild&&APP){try{(gross?APP.pofBlob:APP.pofThumb||APP.pofBlob)(t.bild,img);return true}catch(e){}}return false}
/* Umriss, wenn kein Foto da ist */
const umriss=(u,w=160,h=120)=>{if(!u||!u.length)return `<svg viewBox="0 0 ${w} ${h}"></svg>`;const H=u[u.length-1][2]||1,R=Math.max(...u.map(p=>Math.max(-p[0],p[1])))||1,k=Math.min((h-34)/H,(w-40)/(2*R)),X=v=>(w/2+v*k).toFixed(1),Y=v=>(h-17-v*k).toFixed(1);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M16 ${h-17}H${w-16}" stroke="var(--line2)"/><path d="M${u.map(p=>X(p[0])+' '+Y(p[2])).join('L')}M${u.map(p=>X(p[1])+' '+Y(p[2])).join('L')}" fill="none" stroke="#b06f4d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`};

export function mountProtokoll(o){
  let TB=[],neu=null,neuUrl=null;try{TB=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
  if(!Array.isArray(TB))TB=[];TB.forEach(t=>{if(!t.id)t.id='t'+t.ts});
  const da=()=>TB.filter(t=>!t.weg).sort((a,b)=>a.ts-b.ts);
  const sichern=()=>{try{localStorage.setItem(KEY,JSON.stringify(TB))}catch(e){}};
  const misch=(A,B)=>{const m=new Map();for(const t of[...A,...B]){if(!t||!t.ts)continue;t.id=t.id||'t'+t.ts;const v=m.get(t.id);if(!v)m.set(t.id,t);else{const n=(t.ed||t.ts)>=(v.ed||v.ts)?t:v,a=n===t?v:t;m.set(t.id,Object.assign({},n,{f:n.f||a.f,bild:n.bild||a.bild}))}}return[...m.values()].sort((a,b)=>a.ts-b.ts)};
  /* App: Liste holen und zusammenführen, danach ablegen. Was nur auf einem Gerät ist, geht nie verloren */
  const docu=async()=>(await APP.claude.use('db')).doc(DOC);
  async function abgleich(schreib){if(!APP)return;try{const d=await docu(),s=await d.get(),L=misch((s.exists&&s.data().list)||[],TB);TB=L;sichern();zeig();if(schreib)await d.set({list:L.map(t=>{const k=Object.assign({},t);delete k.f;return k}),ts:Date.now()})}catch(e){hinweis('Nur auf diesem Gerät gespeichert.')}}
  const hinweis=t=>{$('tbK').textContent=t};
  const nr=t=>String(da().indexOf(t)+1).padStart(2,'0'),tag=t=>new Date(t.ts).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'});
  const kurz=t=>t.e==='sackte'?'Sackte bei '+de(t.h)+' mm':ERG[t.e]||'';

  function zeig(){const L=da();$('tbN0').textContent=L.length?L.length+(L.length===1?' Druck':' Drucke'):'';
    $('tbL').innerHTML=L.slice().reverse().map(t=>`<button type="button" data-id="${esc(t.id)}" aria-label="Druck ${nr(t)} öffnen"><span class="bf">${t.f||t.bild?'<img alt="" hidden>':''}${umriss(t.u)}</span><span class="cap"><span class="rn">${nr(t)}</span><span class="rn">${tag(t)}</span></span><span class="tx">${esc(kurz(t))}</span></button>`).join('');
    $('tbL').querySelectorAll('[data-id]').forEach(b=>{const t=TB.find(x=>x.id===b.dataset.id),i=b.querySelector('img');if(i){i.onload=()=>{i.hidden=false;const s=b.querySelector('svg');if(s)s.remove()};zeigFoto(i,t)}});
    o.nachher(L)}
  /* Werte, die von selbst mitkommen */
  function mitWerte(){const w=o.werte();$('tbW').textContent='Kommt von selbst mit: '+[w.form||'keine Form gewählt',w.hoehe?de(w.hoehe)+' mm hoch':'',de(w.schicht,1)+' mm Schicht',de(w.tempo,1)+' mm/s',de(w.bar,1)+' bar',w.tonMl?de(w.tonMl)+' ml Ton':'','Brett '+de(w.brett,1)+' mm'].filter(Boolean).join(' · ')}

  $('tbE').onchange=()=>{$('tbHz').hidden=!['sackte','abbruch'].includes($('tbE').value);$('tbHz').querySelector('label').textContent=$('tbE').value==='abbruch'?'Höhe beim Abbruch (mm)':'Höhe beim Einsacken (mm)'};
  /* Foto wird im Hintergrund verkleinert. Wer vorher „eintragen“ tippt, verliert es nicht: Eintragen wartet darauf */
  let laedt=null;$('tbF').onchange=e=>{const f=e.target.files[0];if(f)laedt=nimm(f).finally(()=>laedt=null);e.target.value=''};
  async function nimm(f){hinweis('Lade Foto …');try{neu=await klein(f);if(neuUrl)URL.revokeObjectURL(neuUrl);neuUrl=URL.createObjectURL(neu);$('tbFB').src=neuUrl;$('tbFB').hidden=false;hinweis('')}catch(x){neu=null;hinweis('Dieses Bild kann der Browser nicht lesen. Als JPG versuchen.')}}
  $('tbAdd').onclick=async()=>{const e=$('tbE').value,h=+$('tbH').value||0;if(e==='sackte'&&!h){$('tbHz').hidden=false;$('tbH').focus();hinweis('Bei welcher Höhe?');return}
    const w=o.werte(),t={id:'p'+Date.now().toString(36),ts:Date.now(),ed:Date.now(),e,h,min:+$('tbZ').value||null,n:$('tbN').value.trim(),form:[w.form,de(w.schicht,1)+' mm',de(w.tempo,1)+' mm/s',de(w.bar,1)+' bar'].join(' · '),vor:w.vor||0,w,z:o.zustand(),u:w.umriss};delete w.umriss;
    $('tbAdd').disabled=true;if(laedt)await laedt;const bl=neu;if(bl){try{await foto.put(t.id,bl);t.f=1}catch(x){hinweis('Foto passt nicht mehr in den Speicher dieses Geräts.')}}
    TB.push(t);sichern();neu=null;$('tbFB').hidden=true;$('tbFB').removeAttribute('src');for(const k of['tbN','tbH','tbZ'])$(k).value='';$('tbE').value='stand';$('tbE').onchange();$('tbAdd').disabled=false;zeig();rest();
    await hoch(t,bl)};
  /* Was in der Kartusche bleibt, gilt für den nächsten Druck */
  function rest(){const f=o.rest&&o.rest();if(f==null)return;const k=$('tbK');k.textContent='Eingetragen. In der Kartusche bleiben '+Math.round(f*100)+' %. ';const b=document.createElement('button');b.type='button';b.className='lk';b.textContent='Als Füllstand übernehmen';b.onclick=()=>{o.fuelle(f);k.textContent='Füllstand steht jetzt auf '+Math.round(f*20)*5+' %.'};k.append(b)}
  /* in der App: Foto über den bestehenden Weg ablegen, dann die Liste */
  async function hoch(t,b){if(!APP)return;if(b)try{const a=await APP.claude.use('assets');t.bild=(await a.upload(new File([b],'druck.jpg',{type:'image/jpeg'}))).id;t.ed=Date.now()}catch(x){}const id=t.id,bild=t.bild;await abgleich(false);const n=TB.find(x=>x.id===id);if(n&&bild){n.bild=bild;n.ed=Date.now()}await abgleich(true)}
  $('tbL').onclick=e=>{const b=e.target.closest('[data-id]');if(b)auf(TB.find(t=>t.id===b.dataset.id))};

  /* ---------- Ein Druck groß ---------- */
  const zeilen=t=>{const w=t.w||{},Z=[];const z=(a,b)=>b!==''&&b!=null&&Z.push([a,b]);
    z('Form',w.form||t.form);if(w.hoehe)z('Größe',de(w.breiteX)+' × '+de(w.breiteY)+' × '+de(w.hoehe)+' mm');z('Schicht',w.schicht?de(w.schicht,1)+' mm, '+de(w.schichten)+' Schichten':'');z('Tempo',w.tempo?de(w.tempo,1)+' mm/s':'');z('Luftdruck',w.bar?de(w.bar,1)+' bar':'');z('Düse',w.duese?'Ø '+de(w.duese,1)+' mm, '+de(w.nh,1)+' mm über Brett':'');
    z('Wulst',w.wulst?de(w.wulst,1)+' mm gerechnet, Soll '+de(w.soll,1)+' mm':'');z('Ton',w.ton?w.ton+(w.pause?', '+w.pause+' s Pause je Schicht':''):'');z('Brett',w.brett?de(w.brett,1)+' mm hoch, '+(w.gemessen?'gemessen':'nicht gemessen'):'');z('Druckmitte',w.mitte?w.mitte.map(x=>de(x)).join(' | ')+' mm':'');
    z('Weg',w.weg?de(w.weg/1000,1)+' m, '+de(w.punkte)+' Punkte':'');z('Zeit gerechnet',w.zeit?de(w.zeit)+' min':'');z('Zeit echt',t.min?de(t.min)+' min'+(w.zeit?' (× '+de(t.min/w.zeit,1)+')':''):'');z('Tonmenge',w.tonMl?de(w.tonMl)+' ml':'');z('Kartuschen',w.kartuschen?w.kartuschen+(w.nachSchicht&&w.nachSchicht.length?', nachgefüllt nach Schicht '+w.nachSchicht.join(', '):''):'');
    z('Vorhersage',t.vor?'Einsturz bei '+de(t.vor)+' mm':t.w||t.vor===0?'steht':'');z('Roboter',w.sys||'');return Z};
  function auf(t){if(!t)return;const v=document.activeElement,d=document.createElement('div');d.className='pov';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Druck '+nr(t));
    d.innerHTML=`<div class="w"><div class="row" style="margin:0 0 14px;justify-content:space-between"><span class="rn">Druck ${nr(t)} · ${new Date(t.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}</span><button class="btn g" data-a="zu">Schließen</button></div>
      ${t.f||t.bild?'<img class="bild" alt="Foto vom Druck">':`<label class="pfoto" style="max-height:46vh;width:100%">${umriss(t.u,320,240).replace('<svg ','<svg style="position:absolute;inset:0;width:100%;height:100%;margin:0;stroke-width:3" ')}<span style="position:absolute;bottom:14px">Foto ergänzen</span><input type="file" accept="image/*" aria-label="Foto ergänzen"></label>`}
      <h2 style="font-size:22px;font-weight:600;letter-spacing:-.02em;margin:18px 0 2px">${esc(kurz(t))}</h2>${t.n?`<p style="margin:0;color:var(--ink2)">${esc(t.n)}</p>`:''}
      <div class="wt">${zeilen(t).map(([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
      <div class="row" style="margin-top:20px">${t.z?'<button class="btn" data-a="laden">Diese Werte laden</button>':''}<button class="btn g" data-a="blatt">Blatt als Bild</button><button class="btn g" data-a="weg">Löschen</button></div></div>`;
    document.body.appendChild(d);document.body.style.overflow='hidden';const im=d.querySelector('img.bild');if(im)zeigFoto(im,t,true);
    const fi=d.querySelector('.pfoto input');if(fi)fi.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const b=await klein(f);await foto.put(t.id,b);t.f=1;t.ed=Date.now();sichern();zu();zeig();auf(t);await hoch(t,b)}catch(x){d.querySelector('.pfoto span').textContent='Dieses Bild kann der Browser nicht lesen.'}};
    const zu=()=>{d.remove();document.body.style.overflow='';removeEventListener('keydown',k);v&&v.focus&&v.focus({preventScroll:true})},k=e=>{if(e.key==='Escape')zu()};addEventListener('keydown',k);d.querySelector('[data-a=zu]').focus({preventScroll:true});
    d.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a==='zu')zu();
      if(a==='laden'){o.laden(t.z);zu()}
      if(a==='blatt'){b.disabled=true;b.textContent='Zeichne …';try{await blatt(t);b.textContent='Fertig'}catch(x){b.textContent='Ging nicht'}setTimeout(()=>{b.disabled=false;b.textContent='Blatt als Bild'},1800)}
      if(a==='weg'){if(b.dataset.ja){t.weg=Date.now();t.ed=t.weg;const id=t.id;delete t.w;delete t.z;delete t.u;delete t.n;t.f=0;sichern();try{await foto.del(id)}catch(x){}zu();zeig();abgleich(true)}else{b.dataset.ja=1;b.textContent='Wirklich löschen';b.style.color='var(--bad)';setTimeout(()=>{delete b.dataset.ja;b.textContent='Löschen';b.style.color=''},4000)}}}}
  /* Blatt: ein A4-Bild mit Foto und allen Werten, zum Ablegen oder Weitergeben */
  async function blatt(t){const W=1240,H=1754,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=90,Z=zeilen(t);try{await document.fonts.load('600 40px Geist');await document.fonts.load('400 20px Rand')}catch(e){}
    g.fillStyle='#f4f4f1';g.fillRect(0,0,W,H);const F=[R,170,W-2*R,760];g.fillStyle='#fff';g.fillRect(...F);let bi=null;
    try{const b=t.f?await foto.get(t.id):null;if(b)bi=await bitmap(b);else if(t.bild&&APP){const im=new Image();im.crossOrigin='anonymous';await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;APP.pofBlob(t.bild,im);setTimeout(no,8000)});bi=im}}catch(e){}
    if(bi){const k=Math.max(F[2]/bi.width,F[3]/bi.height),w=F[2]/k,h=F[3]/k;g.drawImage(bi,(bi.width-w)/2,(bi.height-h)/2,w,h,...F)}
    else if(t.u&&t.u.length){const u=t.u,Hh=u[u.length-1][2]||1,Rr=Math.max(...u.map(p=>Math.max(-p[0],p[1])))||1,k=Math.min((F[3]-160)/Hh,(F[2]-200)/(2*Rr)),cx=W/2,y0=F[1]+F[3]-80;g.strokeStyle='#c9c7c0';g.lineWidth=2;g.beginPath();g.moveTo(F[0]+80,y0);g.lineTo(F[0]+F[2]-80,y0);g.stroke();g.strokeStyle='#b06f4d';g.lineWidth=14;g.lineCap=g.lineJoin='round';for(const s of[0,1]){g.beginPath();u.forEach((p,i)=>g[i?'lineTo':'moveTo'](cx+p[s]*k,y0-p[2]*k));g.stroke()}}
    g.fillStyle='#121212';g.font='600 58px Geist,Helvetica,Arial';g.fillText('Druck '+nr(t),R,120);g.font='400 22px Rand,monospace';g.fillStyle='#6c6b66';g.textAlign='right';g.fillText(new Date(t.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}),W-R,116);g.textAlign='left';
    g.fillStyle='#121212';g.font='600 38px Geist,Helvetica,Arial';g.fillText(kurz(t),R,1000);let y=1000;if(t.n){g.font='400 25px Geist,Helvetica,Arial';g.fillStyle='#3a3a37';let l='';for(const w of t.n.split(/\s+/)){if(g.measureText(l+' '+w).width>W-2*R){y+=36;g.fillText(l,R,y);l=w;if(y>1070){l+=' …';break}}else l=l?l+' '+w:w}y+=36;g.fillText(l,R,y)}
    y+=52;const sp=(W-2*R-50)/2;Z.forEach(([a,b],i)=>{const x=R+(i%2)*(sp+50),yy=y+Math.floor(i/2)*66;g.strokeStyle='#dedcd6';g.lineWidth=1.5;g.beginPath();g.moveTo(x,yy-26);g.lineTo(x+sp,yy-26);g.stroke();g.fillStyle='#6c6b66';g.font='400 22px Geist,Helvetica,Arial';g.fillText(a,x,yy+6);g.fillStyle='#121212';let f=18;do{g.font='400 '+f+'px Rand,monospace';f--}while(g.measureText(b).width>sp-150&&f>11);g.textAlign='right';g.fillText(b,x+sp,yy+5);g.textAlign='left'});
    const bl=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.92)),name='Druck_'+nr(t)+'_'+new Date(t.ts).toISOString().slice(0,10)+'.jpg',f=new File([bl],name,{type:'image/jpeg'});window.__blatt=bl;
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==='AbortError')return}}
    const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
  zeig();mitWerte();abgleich(false);
  return{liste:da,mitWerte,hinweis}}
