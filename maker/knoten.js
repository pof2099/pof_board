/* pof Maker Space: Knoten-Editor wie Grasshopper, nur einfacher.
   Bausteine hängen in einer Kette: Start → Baustein → Baustein → Ergebnis.
   Jeder Baustein verändert, was von links kommt. Reihenfolge ändern = ziehen. */
const ic=p=>`<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const fr=x=>x-Math.floor(x);
function hash(i,s){const x=Math.sin(i*127.1+s*311.7)*43758.5453;return fr(x)}
function noise2(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi+yi*57,s),b=hash(xi+1+yi*57,s),c=hash(xi+(yi+1)*57,s),d=hash(xi+1+(yi+1)*57,s);return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1}

/* Form-Bausteine: st={r,u,f,H} (r=Radius mm, u=Winkel 0..1, f=Höhe 0..1). Jeder ändert st.r oder st.u. */
export const FORM_NODES={
  verdrehen:{n:'Verdrehen',d:'dreht nach oben hin weiter',i:ic('<path d="M8 26c8-4 16-4 16-10S8 10 8 6"/><path d="M20 4l4 2-2 4"/>'),p:[['grad','Drehung',-720,720,10,120,'°']],
    f:(s,p)=>{s.u+=p.grad/360*s.f}},
  welle:{n:'Wellen',d:'Bäuche übereinander',i:ic('<path d="M10 3c6 4 6 9 0 13s-6 9 0 13M22 3c-6 4-6 9 0 13s6 9 0 13"/>'),p:[['n','Anzahl',1,12,1,3,''],['a','Stärke',-30,30,1,10,'mm']],
    f:(s,p)=>{s.r+=p.a*Math.sin(Math.PI*2*p.n*s.f)}},
  ecken:{n:'Ecken',d:'macht aus rund ein Vieleck',i:ic('<path d="M16 3l11 8-4 14H9L5 11z"/>'),p:[['n','Ecken',3,12,1,6,''],['s','Wie eckig',0,1,.05,.8,'']],
    f:(s,p)=>{const n=p.n,t=fr(s.u)*Math.PI*2,k=Math.cos(Math.PI/n)/Math.cos(((t%(2*Math.PI/n))+2*Math.PI/n)%(2*Math.PI/n)-Math.PI/n);s.r*=1+(k-1)*p.s}},
  spirale:{n:'Spirale',d:'Rippen, die sich hochschrauben',i:ic('<path d="M6 28L26 4M2 20L18 2M14 30L30 12"/>'),p:[['n','Rippen',2,30,1,10,''],['a','Tiefe',0,10,.2,3,'mm'],['w','Steigung',-3,3,.1,1,'']],
    f:(s,p)=>{s.r+=p.a*Math.pow(Math.max(0,Math.cos(2*Math.PI*(p.n*s.u+p.w*s.f))),2)}},
  stufen:{n:'Stufen',d:'Treppen wie Terrassen',i:ic('<path d="M4 28h6v-6h6v-6h6v-6h6V4"/>'),p:[['n','Stufen',2,40,1,12,''],['a','Tiefe',0,10,.2,3,'mm']],
    f:(s,p)=>{s.r+=p.a*fr(s.f*p.n)}},
  beulen:{n:'Beulen',d:'runde Knubbel ringsum',i:ic('<circle cx="10" cy="10" r="4"/><circle cx="22" cy="10" r="4"/><circle cx="16" cy="22" r="4"/>'),p:[['n','Pro Runde',3,24,1,8,''],['m','Reihen',1,16,1,5,''],['a','Größe',0,20,.5,6,'mm']],
    f:(s,p)=>{const a=Math.sin(Math.PI*fr(s.f*p.m)),b=Math.cos(2*Math.PI*(p.n*s.u+(Math.floor(s.f*p.m)%2)*.5));s.r+=p.a*Math.pow(Math.max(0,a*b),1.5)}},
  zufall:{n:'Zufall',d:'organisch, wie gewachsen',i:ic('<path d="M3 18c3-8 6 4 9-4s5 6 8-2 6 5 9-3"/>'),p:[['a','Stärke',0,15,.5,4,'mm'],['k','Körnung',1,20,1,5,''],['seed','Würfeln',1,99,1,7,'']],
    f:(s,p)=>{const t=2*Math.PI*s.u;s.r+=p.a*noise2(p.k*.8*Math.cos(t)+40,p.k*.8*Math.sin(t)+s.f*p.k*1.6,p.seed)}},
  taille:{n:'Taille',d:'an einer Stelle enger oder dicker',i:ic('<path d="M9 3c0 8 5 9 5 13s-5 5-5 13M23 3c0 8-5 9-5 13s5 5 5 13"/>'),p:[['pos','Wo',0,1,.02,.5,''],['a','Stärke',-60,60,1,-20,'mm'],['w','Breite',.03,.5,.01,.15,'']],
    f:(s,p)=>{s.r+=p.a*Math.exp(-Math.pow((s.f-p.pos)/p.w,2))}},
  rillen:{n:'Rillen',d:'feine waagrechte Linien',i:ic('<path d="M4 8h24M4 14h24M4 20h24M4 26h24"/>'),p:[['n','Anzahl',5,120,1,40,''],['a','Tiefe',0,3,.1,.8,'mm']],
    f:(s,p)=>{s.r-=p.a*Math.pow(Math.abs(Math.sin(Math.PI*p.n*s.f)),6)}},
  schief:{n:'Schief',d:'oben zur Seite geneigt',i:ic('<path d="M8 28L14 4h10L20 28z"/>'),p:[['a','Neigung',-40,40,1,15,'mm'],['dir','Richtung',0,360,5,0,'°']],
    f:(s,p)=>{s.r+=p.a*s.f*s.f*Math.cos(2*Math.PI*s.u-p.dir*Math.PI/180)}},
};
/* Anordnung (Pinnwand): L=[{dx,dy,s,c}] → neue Liste */
export const LAYOUT_NODES={
  reihe:{n:'Reihe',d:'nebeneinander kopieren',i:ic('<rect x="3" y="11" width="7" height="10" rx="2"/><rect x="13" y="11" width="7" height="10" rx="2"/><rect x="23" y="11" width="6" height="10" rx="2"/>'),p:[['n','Anzahl',1,10,1,3,''],['g','Abstand',0,200,5,20,'mm']],
    f:(L,p,c)=>{const o=[];L.forEach(q=>{for(let i=0;i<p.n;i++)o.push({...q,dx:q.dx+i*(c.w*q.s+p.g),i:(q.i||0)*p.n+i})});return o}},
  spalte:{n:'Spalte',d:'untereinander kopieren',i:ic('<rect x="11" y="3" width="10" height="7" rx="2"/><rect x="11" y="13" width="10" height="7" rx="2"/><rect x="11" y="23" width="10" height="6" rx="2"/>'),p:[['n','Anzahl',1,10,1,2,''],['g','Abstand',0,200,5,30,'mm']],
    f:(L,p,c)=>{const o=[];L.forEach(q=>{for(let i=0;i<p.n;i++)o.push({...q,dy:q.dy-i*(c.h*q.s+p.g),i:(q.i||0)*p.n+i})});return o}},
  kreis:{n:'Kreis',d:'im Kreis anordnen',i:ic('<circle cx="16" cy="5" r="3"/><circle cx="27" cy="16" r="3"/><circle cx="16" cy="27" r="3"/><circle cx="5" cy="16" r="3"/>'),p:[['n','Anzahl',2,12,1,6,''],['r','Radius',40,400,5,160,'mm']],
    f:(L,p)=>{const o=[];L.forEach(q=>{for(let i=0;i<p.n;i++){const a=i/p.n*Math.PI*2;o.push({...q,dx:q.dx+Math.cos(a)*p.r,dy:q.dy+Math.sin(a)*p.r,i:(q.i||0)*p.n+i})}});return o}},
  treppe:{n:'Treppe',d:'jede Kopie etwas höher',i:ic('<path d="M4 28h8v-8h8v-8h8"/>'),p:[['a','Versatz',-150,150,5,40,'mm']],
    f:(L,p)=>L.map((q,i)=>({...q,dy:q.dy+i*p.a}))},
  wachsen:{n:'Wachsen',d:'jede Kopie größer oder kleiner',i:ic('<rect x="3" y="18" width="6" height="6"/><rect x="12" y="13" width="8" height="11"/><rect x="22" y="7" width="8" height="17"/>'),p:[['a','Pro Kopie',-30,30,1,12,'%']],
    f:(L,p)=>L.map((q,i)=>({...q,s:q.s*Math.max(.3,1+i*p.a/100)}))},
  farben:{n:'Farben',d:'abwechselnde Farben',i:ic('<circle cx="10" cy="16" r="6"/><circle cx="22" cy="16" r="6"/>'),p:[['n','Wie viele',2,6,1,3,'']],
    f:(L,p)=>L.map((q,i)=>({...q,c:i%p.n}))},
  zufall:{n:'Zufall',d:'leicht verrutscht, lebendig',i:ic('<path d="M3 18c3-8 6 4 9-4s5 6 8-2 6 5 9-3"/>'),p:[['a','Stärke',0,80,1,20,'mm'],['seed','Würfeln',1,99,1,3,'']],
    f:(L,p)=>L.map((q,i)=>({...q,dx:q.dx+(hash(i,p.seed)*2-1)*p.a,dy:q.dy+(hash(i+50,p.seed)*2-1)*p.a}))},
};
export function runForm(nodes,st){if(nodes)for(const n of nodes){if(n.off)continue;const d=FORM_NODES[n.t];if(d)d.f(st,n.p)}return st}
export function runLayout(nodes,ctx){let L=[{dx:0,dy:0,s:1,c:-1,i:0}];if(nodes)for(const n of nodes){if(n.off)continue;const d=LAYOUT_NODES[n.t];if(d)L=d.f(L,n.p,ctx)}return L}
export function newNode(defs,t){const d=defs[t];const p={};d.p.forEach(x=>p[x[0]]=x[5]);return {t,p,id:Math.random().toString(36).slice(2,7)}}
export const KN_MAX=20;
/* Zufallskette: k>0 = genau k Bausteine, sonst ein paar (k0 … k0+3). Typen reihum aus einer gemischten Liste, damit möglichst alle mal drankommen.
   Bei vielen Bausteinen werden Stärken gedämpft, sonst wird es nur Matsch. */
export function randomChain(defs,k=3,auto=false){const ks=Object.keys(defs);const n=Math.min(KN_MAX,auto?k+Math.floor(Math.random()*4):k);const out=[];let bag=[];const R=Math.random,damp=n>3?Math.sqrt(3/n):1;
  for(let i=0;i<n;i++){if(!bag.length)bag=ks.slice().sort(()=>R()-.5);const t=bag.pop();const nd=newNode(defs,t);
    defs[t].p.forEach(([key,l,mn,mx,st])=>{let v=mn+R()*(mx-mn);if(key==='a'||key==='grad')v*=damp;nd.p[key]=+(Math.min(mx,Math.max(mn,Math.round(v/st)*st))).toFixed(3)});out.push(nd)}return out}
/* Wie viele Bausteine „Überrasch mich“ nimmt: 0 = selbst entscheiden, 1 … 20 fest. Gilt für alle Werkzeuge. */
export function knAnz(v){try{if(v!=null)localStorage.setItem('pofKnAnz',String(v));return Math.max(0,Math.min(KN_MAX,+(localStorage.getItem('pofKnAnz')||0)||0))}catch(e){return v!=null?+v:0}}

/* UI: Kette mit Drähten */
export function mountKnoten(host,o){
  const defs=o.defs;
  if(!document.getElementById('knCss')){const st=document.createElement('style');st.id='knCss';st.textContent=`
.kn{position:relative;font:12.5px/1.3 system-ui,-apple-system,sans-serif;color:var(--ink,#111)}
.kn-top{display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
.kn-top b{font-size:13px;margin-right:auto}
.kn-top select{border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;border-radius:9px;padding:5px 6px;font:inherit;cursor:pointer}
.kn-top .anz{font-size:11.5px;color:var(--mute,#777)}
.kn-top button{border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;border-radius:9px;padding:6px 10px;cursor:pointer;font:inherit}.kn-top button svg{width:16px;height:16px;vertical-align:-3px;margin-right:2px}
.kn-row{display:flex;align-items:stretch;gap:22px;overflow-x:auto;padding:6px 4px 12px;position:relative;scrollbar-width:thin}
.kn-row svg.w{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.kn-n{flex:none;width:150px;border:1.5px solid var(--line,#ddd);background:var(--card,#fff);border-radius:14px;padding:8px 10px 10px;position:relative;touch-action:none}
.kn-n.io{width:86px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:transparent;border-style:dashed;color:var(--mute,#777)}
.kn-n.off{opacity:.45}.kn-n.drag{box-shadow:0 10px 30px rgba(0,0,0,.18);z-index:3;cursor:grabbing}
.kn-n .h{display:flex;align-items:center;gap:6px;cursor:grab;user-select:none}
.kn-n .h .ic{color:#d2462f;display:flex}.kn-n .h b{flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kn-n .h button{border:0;background:none;color:var(--mute,#888);cursor:pointer;padding:2px 3px;font-size:13px}
.kn-n .d{color:var(--mute,#888);font-size:11px;margin:2px 0 6px}
.kn-n label{display:flex;justify-content:space-between;font-size:11px;color:var(--mute,#777);margin-top:4px}
.kn-n input[type=range]{width:100%;accent-color:#d2462f;margin:2px 0}
.kn-n .pt{position:absolute;top:50%;width:10px;height:10px;border-radius:50%;background:#d2462f;border:2px solid var(--card,#fff);transform:translateY(-50%)}
.kn-n .pt.l{left:-6px}.kn-n .pt.r{right:-6px}
.kn-add[disabled]{opacity:.35;cursor:default}
.kn-add{flex:none;width:70px;border:1.5px dashed var(--line,#ccc);border-radius:14px;background:var(--card,#fff);position:relative;z-index:1;font-weight:300;color:var(--mute,#777);font-size:26px;cursor:pointer}
.kn-pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;margin:4px 0 10px}
.kn-pal button{display:flex;gap:8px;align-items:center;text-align:left;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;border-radius:11px;padding:7px 8px;cursor:pointer;font:inherit}
.kn-pal button .ic{color:#d2462f;display:flex}.kn-pal small{display:block;color:var(--mute,#888);font-size:10.5px}
.kn-empty{color:var(--mute,#888);font-size:12px;margin:2px 0 6px}`;document.head.appendChild(st)}
  const el=document.createElement('div');el.className='kn';host.appendChild(el);let pal=false;
  const N=()=>o.nodes()||[];
  function emit(full){o.set(N());o.onChange&&o.onChange();if(full)draw();else wires()}
  function draw(){const nodes=N();
    el.innerHTML=`<div class="kn-top"><b>${o.title||'Knoten'}</b><button data-a="zufall"><svg class="pi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/></svg> Überrasch mich</button><select data-a="anz" title="Mit wie vielen Bausteinen er überrascht">${[0,...Array.from({length:KN_MAX},(_,i)=>i+1)].map(v=>`<option value="${v}" ${v===knAnz()?'selected':''}>${v?v+(v===1?' Knoten':' Knoten'):'Anzahl: Zufall'}</option>`).join('')}</select><button data-a="merk" title="Diese Kette für alle Werkzeuge merken">Merken</button>${favs().length?`<select data-a="fav" style="border-radius:99px;padding:5px 8px;font:inherit;font-size:12.5px"><option value="">Gemerkte Ketten …</option>${favs().map((f,i)=>`<option value="${i}">${f.n}</option>`).join('')}</select>`:''}<button data-a="leer">Leeren</button></div>
      ${pal?`<div class="kn-pal">${Object.entries(defs).map(([k,d])=>`<button data-add="${k}"><span class="ic">${d.i}</span><span>${d.n}<small>${d.d}</small></span></button>`).join('')}</div>`:''}
      ${nodes.length?(nodes.length>4?`<div class="kn-empty">${nodes.length} von ${KN_MAX} Bausteinen · seitlich scrollen</div>`:''):`<div class="kn-empty">${o.empty||'Tippe auf +, um einen Baustein anzuhängen. Jeder Baustein verändert, was von links kommt.'}</div>`}
      <div class="kn-row"><svg class="w"></svg><div class="kn-n io" data-io="a">${o.srcIcon||''}<span>${o.src||'Start'}</span><i class="pt r"></i></div>
      ${nodes.map((n,i)=>{const d=defs[n.t];if(!d)return'';return `<div class="kn-n ${n.off?'off':''}" data-i="${i}"><i class="pt l"></i><i class="pt r"></i>
        <div class="h"><span class="ic">${d.i}</span><b>${d.n}</b><button data-a="off" title="an/aus">${n.off?'○':'●'}</button><button data-a="del" title="weg">✕</button></div><div class="d">${d.d}</div>
        ${d.p.map(([k,l,mn,mx,st,df,u])=>`<label><span>${l}</span><span data-v="${k}">${fmt(n.p[k])}${u?' '+u:''}</span></label><input type="range" min="${mn}" max="${mx}" step="${st}" value="${n.p[k]}" data-k="${k}">`).join('')}</div>`}).join('')}
      <button class="kn-add" data-a="pal" title="${nodes.length>=KN_MAX?'Höchstens '+KN_MAX+' Bausteine':'Baustein anhängen ('+nodes.length+'/'+KN_MAX+')'}" ${nodes.length>=KN_MAX&&!pal?'disabled':''}>${pal?'×':'+'}</button>
      <div class="kn-n io" data-io="b"><i class="pt l"></i>${o.outIcon||''}<span>${o.out||'Ergebnis'}</span></div></div>`;
    requestAnimationFrame(wires)}
  const fmt=v=>Math.abs(v)<10&&v%1?(+v).toFixed(2).replace(/0$/,''):Math.round(v);
  function wires(){const row=el.querySelector('.kn-row');if(!row)return;const svg=row.querySelector('svg.w');const rb=row.getBoundingClientRect();
    svg.setAttribute('width',row.scrollWidth);svg.setAttribute('height',row.scrollHeight);
    const cards=[...row.querySelectorAll('.kn-n')].filter(c=>!c.classList.contains('drag'));let d='';
    for(let k=0;k<cards.length-1;k++){const a=cards[k].getBoundingClientRect(),b=cards[k+1].getBoundingClientRect();const x1=a.right-rb.left+row.scrollLeft,y1=a.top+a.height/2-rb.top,x2=b.left-rb.left+row.scrollLeft,y2=b.top+b.height/2-rb.top;const m=(x2-x1)/2;d+=`M${x1} ${y1}C${x1+m} ${y1} ${x2-m} ${y2} ${x2} ${y2}`}
    svg.innerHTML=`<path d="${d}" stroke="#d2462f" stroke-width="2.5" fill="none" stroke-linecap="round"/>`}
  el.addEventListener('input',e=>{const r=e.target;if(r.type!=='range')return;const c=r.closest('[data-i]');const n=N()[+c.dataset.i];n.p[r.dataset.k]=+r.value;const d=defs[n.t].p.find(x=>x[0]===r.dataset.k);c.querySelector(`[data-v="${r.dataset.k}"]`).textContent=fmt(+r.value)+(d[6]?' '+d[6]:'');clearTimeout(el._t);el._t=setTimeout(()=>emit(false),30)});
  /* Lieblings-Ketten: gespeichert für alle Werkzeuge; nur Bausteine, die es im Werkzeug gibt, werden übernommen */
  function favs(){try{return JSON.parse(localStorage.getItem('pofKnFav')||'[]')}catch(e){return []}}
  el.addEventListener('change',e=>{if(e.target.matches('select[data-a="anz"]')){knAnz(+e.target.value);return}const sl=e.target.closest('select[data-a="fav"]');if(!sl||sl.value==='')return;const f=favs()[+sl.value];if(!f)return;const ok=f.nodes.filter(n=>defs[n.t]).map(n=>JSON.parse(JSON.stringify(n)));if(!ok.length){alert('Diese Kette passt nicht zu diesem Werkzeug.');return}const nodes=N();nodes.push(...ok.slice(0,Math.max(0,KN_MAX-nodes.length)));o.set(nodes);emit(true)});
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const nodes=N();const c=b.closest('[data-i]');const a=b.dataset.a;
    if(a==='merk'){const nodes=N();if(!nodes.length){alert('Erst Bausteine anhängen.');return}const n=prompt('Name für diese Kette:',nodes.map(x=>defs[x.t]?defs[x.t].n:x.t).join(' → ').slice(0,40));if(!n)return;const F=favs();F.unshift({n:n.slice(0,40),nodes:JSON.parse(JSON.stringify(nodes))});try{localStorage.setItem('pofKnFav',JSON.stringify(F.slice(0,20)))}catch(x){}draw();return}
    if(b.dataset.add){if(nodes.length>=KN_MAX){pal=false;draw();return}nodes.push(newNode(defs,b.dataset.add));pal=false;o.set(nodes);emit(true);return}
    if(a==='pal'){pal=!pal;draw();return}
    if(a==='zufall'){const k=knAnz();if(o.surprise){o.surprise(k);draw();return}o.set(randomChain(defs,k||o.randomK||3,!k));emit(true);
      const row=el.querySelector('.kn-row');if(row)row.scrollLeft=0;return}
    if(a==='leer'){o.set([]);emit(true);return}
    if(c&&a==='del'){nodes.splice(+c.dataset.i,1);emit(true);return}
    if(c&&a==='off'){const n=nodes[+c.dataset.i];n.off=!n.off;emit(true)}});
  // Ziehen zum Umsortieren
  el.addEventListener('pointerdown',e=>{const h=e.target.closest('.h');if(!h||e.target.closest('button'))return;const c=h.closest('[data-i]');if(!c)return;e.preventDefault();
    const row=el.querySelector('.kn-row'),i0=+c.dataset.i,x0=e.clientX;c.classList.add('drag');c.setPointerCapture(e.pointerId);let dx=0;
    const mv=ev=>{dx=ev.clientX-x0;c.style.transform=`translateX(${dx}px)`};
    const up=()=>{c.removeEventListener('pointermove',mv);c.removeEventListener('pointerup',up);c.removeEventListener('pointercancel',up);c.classList.remove('drag');c.style.transform='';
      const step=Math.round(dx/172);if(step){const nodes=N();const j=Math.max(0,Math.min(nodes.length-1,i0+step));const [n]=nodes.splice(i0,1);nodes.splice(j,0,n);emit(true)}else wires()};
    c.addEventListener('pointermove',mv);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up)});
  new ResizeObserver(()=>wires()).observe(el);
  draw();return {redraw:draw};
}

/* Andockfläche: am Rechner unten über der 3D-Ansicht, am Handy im Einstellungs-Panel */
export function knotenDock(stage,panelHost,label){
  if(!document.getElementById('kdCss')){const st=document.createElement('style');st.id='kdCss';st.textContent=`
.kd{position:absolute;left:12px;right:12px;bottom:40px;z-index:5;background:rgba(255,255,255,.93);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:10px 12px 4px;max-height:52%;overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.08);--ink:#111;--mute:#777;--line:#ddd;--card:#fff}
.kd.zu{padding:0;max-height:none;overflow:visible;left:auto;background:none;border:0;box-shadow:none}.kd.zu>.kn{display:none}
.kd-t{position:absolute;right:10px;top:8px;z-index:2;border:1px solid #ddd;background:#fff;color:#111;border-radius:9px;padding:6px 10px;font:12.5px system-ui;cursor:pointer}
.kd.zu .kd-t{position:static;box-shadow:0 4px 16px rgba(0,0,0,.12)}
.kd .kn-top{padding-right:120px}
html[data-theme=dunkel] .kd{background:rgba(22,22,22,.92);border-color:#333;--ink:#eee;--mute:#999;--line:#333;--card:#1b1b1b;color:#eee}
html[data-theme=dunkel] .kd-t{background:#1b1b1b;color:#eee;border-color:#444}
@media(max-width:760px){.kd{position:static;max-height:none;background:none;border:0;box-shadow:none;padding:0;backdrop-filter:none}.kd-t{display:none}.kd.zu>.kn{display:block}.kd .kn-top{padding-right:0}}`;document.head.appendChild(st)}
  const d=document.createElement('div');d.className='kd';let zu=false;try{zu=localStorage.getItem('pofKnZu')==='1'}catch(e){}
  const b=document.createElement('button');b.className='kd-t';d.appendChild(b);
  const set=()=>{d.classList.toggle('zu',zu);b.textContent=zu?(label||'Knoten')+' ▴':'Einklappen ▾'};b.onclick=()=>{zu=!zu;try{localStorage.setItem('pofKnZu',zu?'1':'0')}catch(e){}set();window.dispatchEvent(new Event('resize'))};set();
  const place=()=>{const m=matchMedia('(max-width:760px)').matches;const target=m?panelHost:stage;if(d.parentNode!==target)target.appendChild(d)};place();matchMedia('(max-width:760px)').addEventListener('change',place);
  return d}

/* Offene Knoten-Leiste verdeckt die untere Bildhälfte: Ansicht so verschieben, dass das Objekt im freien Bereich darüber steht */
export function dockVersatz(stage,cam){let last='';setInterval(()=>{if(document.hidden)return;const d=stage.querySelector('.kd');const w=stage.clientWidth,h=stage.clientHeight;
  const dy=d&&!d.classList.contains('zu')&&d.offsetParent?Math.round(Math.min(d.offsetHeight,h*0.6)*0.45):0;const k=dy+'|'+w+'|'+h;if(k===last||!w||!h)return;last=k;
  if(dy)cam.setViewOffset(w,h,0,dy,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()},250)}
