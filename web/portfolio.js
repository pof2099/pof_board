/* Portfolio als PDF (nur in der pof-App sichtbar): Projekte wählen, A4 quer, Titelseite + eine Seite pro Projekt. */
(function(){
  if(window.parent===window)return;
  const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const grp=document.querySelector('#menu .grp:nth-of-type(2)');if(!grp)return;
  const li=document.createElement('li');li.innerHTML='<button id="pdfB">Portfolio als PDF</button>';grp.appendChild(li);
  const css=document.createElement('style');css.textContent=`
#pfD{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.5);display:none;align-items:center;justify-content:center;padding:16px}#pfD.on{display:flex}
#pfD .p{background:#fff;color:#111;border-radius:18px;width:min(620px,100%);max-height:88vh;display:flex;flex-direction:column;font:15px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 30px 80px rgba(0,0,0,.35)}
#pfD header{padding:18px 20px 8px}#pfD h3{margin:0;font-size:20px}#pfD header p{margin:4px 0 0;color:#777;font-size:13px}
#pfD .l{overflow:auto;padding:4px 20px;flex:1}#pfD .g{font-size:12px;color:#888;text-transform:uppercase;letter-spacing:.06em;margin:14px 0 4px;display:flex;justify-content:space-between}#pfD .g button{border:0;background:none;color:#555;font-size:12px;cursor:pointer;text-decoration:underline}
#pfD label{display:flex;gap:10px;align-items:center;padding:6px 0;cursor:pointer}#pfD label img{width:44px;height:32px;object-fit:cover;border-radius:4px;background:#eee}#pfD label small{color:#888;margin-left:auto;font-size:12px}
#pfD footer{display:flex;gap:10px;align-items:center;padding:14px 20px;border-top:1px solid #eee}#pfD footer span{flex:1;color:#777;font-size:13px}
#pfD .sets{display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap}#pfD .sets select,#pfD .sets input{border:1px solid #ccc;border-radius:9px;padding:6px 8px;font:inherit;font-size:14px;background:#fff}#pfD .sets input{width:56px}#pfD .sets>button,#pfD .lg button{border:1px solid #ccc;background:none;border-radius:99px;padding:6px 11px;font:600 13px system-ui;cursor:pointer}#pfD .lg{display:inline-flex;gap:4px}#pfD .lg button.on{background:#111;color:#fff;border-color:#111}#pfD .mx{display:flex;gap:6px;align-items:center;font-size:13px;color:#666;padding:0}
#pfD footer button{border-radius:99px;padding:10px 18px;font:600 14px system-ui;cursor:pointer;border:1px solid #ccc;background:none}#pfD footer .go{background:#111;color:#fff;border-color:#111}#pfD footer .go:disabled{opacity:.4}`;
  document.head.appendChild(css);
  const D=document.createElement('div');D.id='pfD';D.innerHTML='<div class="p" role="dialog" aria-label="Portfolio als PDF"><header><h3>Portfolio als PDF</h3><p>Ein Set pro Bewerbung. Titelseite, dann eine Seite pro Projekt, A4 quer.</p><div class="sets"><select id="pfSet" aria-label="Set"></select><button id="pfNeu">+ Set</button><span class="lg"><button data-l="de">DE</button><button data-l="en">EN</button></span><label class="mx">max. Seiten <input id="pfMax" type="number" min="2" max="60" inputmode="numeric"></label></div></header><div class="l"></div><footer><span id="pfN"></span><button class="x">Abbrechen</button><button class="go">PDF machen</button></footer></div>';
  document.body.appendChild(D);
  let PR=[];let SETS={},cur='Allgemein';const sel=new Set();
  try{SETS=JSON.parse(localStorage.getItem('pofPortfolioSets')||'{}');cur=localStorage.getItem('pofPortfolioSet')||'Allgemein'}catch(e){}
  try{const alt=JSON.parse(localStorage.getItem('pofPortfolio')||'null');if(alt&&!SETS.Allgemein)SETS.Allgemein={ids:alt,lang:'de',max:30}}catch(e){}
  if(!SETS[cur])SETS[cur]={ids:[],lang:'de',max:30};
  const db=async()=>{try{return await window.parent.claude.use('db')}catch(e){return null}};
  (async()=>{const d=await db();if(!d)return;try{const x=await d.doc('web/portfolio_sets').get();if(x.exists&&x.data().sets){SETS=Object.assign(x.data().sets,SETS);}}catch(e){}})();
  function merk(){SETS[cur]={ids:[...sel],lang:SETS[cur].lang||'de',max:SETS[cur].max||30};try{localStorage.setItem('pofPortfolioSets',JSON.stringify(SETS));localStorage.setItem('pofPortfolioSet',cur)}catch(e){}
    db().then(d=>d&&d.doc('web/portfolio_sets').set({sets:SETS,ts:Date.now()}).catch(()=>{}))}
  function setZeig(){sel.clear();(SETS[cur].ids||[]).forEach(x=>sel.add(x));const S=D.querySelector('#pfSet');S.innerHTML=Object.keys(SETS).map(k=>`<option${k===cur?' selected':''}>${esc(k)}</option>`).join('');
    D.querySelectorAll('.lg button').forEach(b=>b.classList.toggle('on',b.dataset.l===(SETS[cur].lang||'de')));D.querySelector('#pfMax').value=SETS[cur].max||30}
  const KAT=['Architektur','Praktikum','Digital','Analog'];
  function zahl(){const mx=+D.querySelector('#pfMax').value||30,n=sel.size+1;D.querySelector('#pfN').innerHTML=sel.size+' Projekte · '+n+' Seiten'+(n>mx?' · <b style="color:#d2462f">'+(n-mx)+' zu viel</b>':'');D.querySelector('.go').disabled=!sel.size}
  async function auf(){if(!PR.length)PR=await fetch('projects.json').then(r=>r.json());
    setZeig();if(!sel.size)PR.filter(p=>p.k==='Architektur').forEach(p=>sel.add(p.id));
    D.querySelector('.l').innerHTML=KAT.map(k=>{const L=PR.filter(p=>p.k===k);if(!L.length)return'';return `<div class="g">${k} · ${L.length}<button data-alle="${k}">alle / keine</button></div>`+L.map(p=>{const t=p.c?`t/${p.c[0]}.${p.c[1]}`:(p.i&&p.i[0]?`t/${p.i[0][0]}.jpg`:'');return `<label><input type="checkbox" value="${esc(p.id)}"${sel.has(p.id)?' checked':''}>${t?`<img loading="lazy" src="${esc(t)}" alt="">`:''}<span>${esc(p.t)}</span><small>${esc(p.p||'')} ${esc(p.y||'')}</small></label>`}).join('')}).join('');
    zahl();D.classList.add('on')}
  D.addEventListener('change',e=>{const c=e.target;if(c.id==='pfSet'){merk();cur=c.value;setZeig();D.querySelectorAll('.l input').forEach(i=>i.checked=sel.has(i.value));zahl();return}
    if(c.id==='pfMax'){SETS[cur].max=+c.value||30;merk();zahl();return}if(c.type!=='checkbox')return;c.checked?sel.add(c.value):sel.delete(c.value);merk();zahl()});
  D.addEventListener('click',e=>{const l=e.target.closest('[data-l]');if(l){SETS[cur].lang=l.dataset.l;merk();setZeig();return}
    if(e.target.id==='pfNeu'){const n=(prompt('Name des Sets (z. B. ETH Zürich):')||'').trim();if(!n)return;merk();SETS[n]={ids:[],lang:'en',max:20};cur=n;merk();setZeig();D.querySelectorAll('.l input').forEach(i=>i.checked=false);zahl()}});
  D.addEventListener('click',e=>{const a=e.target.closest('[data-alle]');if(a){const L=PR.filter(p=>p.k===a.dataset.alle),all=L.every(p=>sel.has(p.id));L.forEach(p=>all?sel.delete(p.id):sel.add(p.id));
      D.querySelectorAll('input').forEach(i=>i.checked=sel.has(i.value));zahl();return}
    if(e.target===D||e.target.closest('.x')){merk();D.classList.remove('on')}});
  document.getElementById('pdfB').onclick=()=>{document.getElementById('menu')&&document.body.classList.remove('menu-open');auf()};
  // Aus dem Bewerbungs-Tracker: web/#pdf=<Set> öffnet das Set (Seiten und Sprache der Uni) direkt
  const hm=location.hash.match(/[#&]pdf=([^&]+)/);
  if(hm){const n=decodeURIComponent(hm[1]);setTimeout(async()=>{const d=await db();if(d)try{const x=await d.doc('web/portfolio_sets').get();if(x.exists&&x.data().sets)SETS=Object.assign({},x.data().sets,SETS)}catch(e){}
    if(!SETS[n])SETS[n]={ids:[],lang:'en',max:20};const mx=(location.hash.match(/max=(\d+)/)||[])[1],lg=(location.hash.match(/lang=(de|en)/)||[])[1];if(mx)SETS[n].max=+mx;if(lg)SETS[n].lang=lg;
    cur=n;sel.clear();(SETS[n].ids||[]).forEach(x=>sel.add(x));merk();await auf()},400)}
  const lade=src=>new Promise(r=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>r(im);im.onerror=()=>r(null);im.src=src});
  D.querySelector('.go').onclick=async()=>{const b=D.querySelector('.go');b.disabled=true;b.textContent='Baue …';merk();
    try{if(!window.jspdf)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      const pdf=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});const W=297,H=210,M=14;
      // Titelseite
      /* Uni, Studiengang und Name kommen aus „Studium“. Manche Unis nehmen nur Mappen ohne Namen: dann auch ohne Logo */
      const Q=k=>{const m=location.hash.match(new RegExp('[#&]'+k+'=([^&]*)'));return m?decodeURIComponent(m[1]):''},UNI=Q('pdf')===cur&&Q('uni'),OHNE=UNI&&Q('ohne')==='1';
      const logo=document.querySelector('.pofmark');if(logo&&!OHNE){const c=document.createElement('canvas');c.width=456;c.height=496;const im=await lade('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logo.outerHTML.replace('currentColor','#111')));if(im){c.getContext('2d').drawImage(im,0,0);pdf.addImage(c.toDataURL('image/png'),'PNG',M,M,28,30)}}
      const EN=(SETS[cur].lang||'de')==='en',KN={Architektur:'Architecture',Praktikum:'Internship',Digital:'Digital photography',Analog:'Film photography'};const kat=k=>EN?(KN[k]||k):k;
      pdf.setFont('helvetica','bold');pdf.setFontSize(34);pdf.text('Portfolio',M,H-44);if(cur!=='Allgemein'){pdf.setFontSize(13);pdf.setFont('helvetica','normal');pdf.text(UNI?[UNI,Q('prog')].filter(Boolean):cur,M,UNI?H-64:H-55)}pdf.setFont('helvetica','bold');pdf.setFont('helvetica','normal');pdf.setFontSize(12);pdf.setTextColor(110);
      const L=[...sel].map(id=>PR.find(p=>p.id===id)).filter(Boolean).slice(0,Math.max(1,(+D.querySelector('#pfMax').value||30)-1));
      pdf.text([UNI?Q('name'):EN?'pof · Architecture and photography':'pof · Architektur und Fotografie',new Date().toLocaleDateString(EN?'en-GB':'de-DE',{month:'long',year:'numeric'})+' · '+L.length+(EN?' projects':' Projekte')],M,H-32);
      L.slice(0,32).forEach((p,i)=>{pdf.setFontSize(9);pdf.text(String(i+1).padStart(2,'0')+'  '+p.t,W/2+10+(i>=16?60:0),M+8+(i%16)*5.2)});
      for(let n=0;n<L.length;n++){const p=L[n];pdf.addPage();pdf.setTextColor(20);
        const files=(p.i||[]).slice(0,p.k==='Architektur'||p.k==='Praktikum'?3:1);const ims=[];for(const f of files){const im=await lade('img/'+f[0]+'.jpg');if(im)ims.push(im)}
        const tx=M,bw=W-M*2-78,bx=M+78;
        pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text(pdf.splitTextToSize(p.t,70),tx,M+8);
        pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(110);pdf.text([kat(p.k||''),[EN&&p.sub?p.sub:p.p,p.y].filter(Boolean).join(' · ')].filter(Boolean),tx,M+24);
        const desc=(p.desc||p.d||'').replace(/<[^>]+>/g,'');if(desc){pdf.setTextColor(40);pdf.setFontSize(9.5);pdf.text(pdf.splitTextToSize(desc,68).slice(0,28),tx,M+40)}
        pdf.setFontSize(8);pdf.setTextColor(150);pdf.text(String(n+1).padStart(2,'0'),tx,H-M);
        if(ims.length){const big=ims[0],ar=big.width/big.height;const hh=ims.length>1?H-M*2-46:H-M*2;let w=bw,h=w/ar;if(h>hh){h=hh;w=h*ar}
          const c=document.createElement('canvas'),sc=Math.min(1,2000/big.width);c.width=big.width*sc;c.height=big.height*sc;c.getContext('2d').drawImage(big,0,0,c.width,c.height);
          pdf.addImage(c.toDataURL('image/jpeg',.85),'JPEG',bx,M,w,h);
          ims.slice(1).forEach((im,k)=>{const c2=document.createElement('canvas'),s2=Math.min(1,900/im.width);c2.width=im.width*s2;c2.height=im.height*s2;c2.getContext('2d').drawImage(im,0,0,c2.width,c2.height);
            const hh2=40,ww2=Math.min(hh2*im.width/im.height,(bw-6)/2);pdf.addImage(c2.toDataURL('image/jpeg',.8),'JPEG',bx+k*(ww2+6),H-M-hh2,ww2,hh2)})}}
      const blob=pdf.output('blob'),name=(OHNE?'':'pof_')+'Portfolio_'+(cur!=='Allgemein'?cur.replace(/[^A-Za-z0-9]+/g,'_')+'_':'')+new Date().toISOString().slice(0,10)+'.pdf';
      const file=new File([blob],name,{type:'application/pdf'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Portfolio'})}catch(e){}}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
      D.classList.remove('on')}catch(e){alert('Das PDF ging gerade nicht. Nochmal versuchen?')}
    b.disabled=false;b.textContent='PDF machen'};
})();
