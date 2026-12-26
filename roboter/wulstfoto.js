/* pof Roboter: echte Wulst im Foto messen und neben die gerechnete legen.
   Zwei Strecken im Bild: Maßstab (bekanntes Maß, z. B. 10 mm am Lineal) und Wulst. Das Foto bleibt auf dem Gerät und wird nicht gespeichert. */
import {nachstellen} from './pruefung.js';
import {bitmap,klein} from './protokoll.js';
const $=i=>document.getElementById(i),de=(x,n=1)=>(Math.round(x*10**n)/10**n).toLocaleString('de-DE',{maximumFractionDigits:n});
/* o: soll(), gerechnet(), tempo(), bar(), setze({sp|druck}), eichung() → Faktor, eiche(f|null), neu() */
export function mountWulstfoto(o){
  const C=$('wfC'),g=C.getContext('2d'),W=C.width,H=C.height;let bi=null,v={s:1,x:0,y:0},M=[],W2=[],mm=10,zieh=null,P=new Map(),pin=0;
  const tok=n=>getComputedStyle(C).getPropertyValue(n).trim()||'#888',zuBild=(x,y)=>[(x-v.x)/v.s,(y-v.y)/v.s],zuC=p=>[p[0]*v.s+v.x,p[1]*v.s+v.y],px=e=>{const r=C.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
  const lang=a=>Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),ist=()=>lang(W2)/Math.max(1e-6,lang(M))*mm;
  /* Wie ein Messschieber: zwei Backen an den Kanten, Griffe seitlich davon, damit der Finger die Kante nicht verdeckt. Maßstab nach oben, Wulst nach unten */
  const seite=a=>{const[A,B]=a.map(zuC),d=Math.hypot(B[0]-A[0],B[1]-A[1])||1;let n=[-(B[1]-A[1])/d,(B[0]-A[0])/d];if((n[1]>0||(n[1]===0&&n[0]>0))===(a===M))n=[-n[0],-n[1]];return{A,B,d,n}};
  const griff=(a,i)=>{const s=seite(a),q=i?s.B:s.A;return[q[0]+s.n[0]*62,q[1]+s.n[1]*62]};
  function strecke(a,farbe,name){const{A,B,d,n}=seite(a);
    for(const[w,f]of[[9,'rgba(0,0,0,.45)'],[4,farbe]]){g.strokeStyle=f;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(...A);g.lineTo(...B);for(const q of[A,B]){g.moveTo(q[0]-n[0]*16,q[1]-n[1]*16);g.lineTo(q[0]+n[0]*62,q[1]+n[1]*62)}g.stroke()}
    [0,1].forEach(i=>{const q=griff(a,i);g.beginPath();g.arc(q[0],q[1],16,0,7);g.fillStyle=farbe;g.fill();g.lineWidth=3;g.strokeStyle='#fff';g.stroke()});
    g.font='500 23px Rand,monospace';g.textAlign='center';g.textBaseline='middle';const b=g.measureText(name).width+20,k=d>b+46?34:104,mx=Math.max(b/2+4,Math.min(W-b/2-4,(A[0]+B[0])/2+n[0]*k)),my=Math.max(21,Math.min(H-21,(A[1]+B[1])/2+n[1]*k));
    g.fillStyle='rgba(10,10,10,.8)';g.fillRect(mx-b/2,my-19,b,38);g.fillStyle='#fff';g.fillText(name,mx,my+1)}
  function mal(){g.clearRect(0,0,W,H);if(!bi)return;g.imageSmoothingQuality='high';g.drawImage(bi,v.x,v.y,bi.width*v.s,bi.height*v.s);strecke(M,'#2f5fd2',de(mm)+' mm');strecke(W2,'#e2261a','Wulst '+de(ist())+' mm')}
  function zoom(cx,cy,f){const mn=Math.min(W/bi.width,H/bi.height),s=Math.max(mn,Math.min(mn*14,v.s*f));v.x=cx-(cx-v.x)*s/v.s;v.y=cy-(cy-v.y)*s/v.s;v.s=s;mal()}
  const nah=p=>{let b=null,d=44;[[M,'m'],[W2,'w']].forEach(([a])=>[0,1].forEach(i=>{for(const q of[griff(a,i),zuC(a[i])]){const e=Math.hypot(q[0]-p[0],q[1]-p[1]);if(e<d){d=e;b={a,i}}}}));return b};
  C.addEventListener('pointerdown',e=>{if(!bi)return;const p=px(e);P.set(e.pointerId,p);try{C.setPointerCapture(e.pointerId)}catch(x){}if(P.size===2){const[a,b]=[...P.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1]);zieh=null;return}zieh=nah(p)||{bild:1};zieh.p=p});
  C.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const p=px(e),alt=P.get(e.pointerId);P.set(e.pointerId,p);
    if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)zoom((a[0]+b[0])/2,(a[1]+b[1])/2,d/pin);pin=d;return}
    if(!zieh)return;const dx=p[0]-alt[0],dy=p[1]-alt[1];if(zieh.bild){v.x+=dx;v.y+=dy}else{const q=zieh.a[zieh.i];q[0]+=dx/v.s;q[1]+=dy/v.s}mal();zeig();if(!zieh.bild)o.neu()});
  for(const n of['pointerup','pointercancel'])C.addEventListener(n,e=>{P.delete(e.pointerId);zieh=null;pin=0});
  C.addEventListener('wheel',e=>{if(!bi)return;e.preventDefault();zoom(...px(e),Math.exp(-e.deltaY*.0016))},{passive:false});
  $('wfI').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{bi=await bitmap(await klein(f,2400))}catch(x){$('wfT').textContent='Dieses Bild kann der Browser nicht lesen.';return}e.target.value='';
    v.s=Math.max(W/bi.width,H/bi.height);v.x=(W-bi.width*v.s)/2;v.y=(H-bi.height*v.s)/2;M=[zuBild(W*.3,H*.36),zuBild(W*.7,H*.36)];W2=[zuBild(W*.38,H*.6),zuBild(W*.62,H*.6)];C.hidden=false;$('wfL').hidden=true;$('wfT').textContent='echt: blau auf das Lineal, rot auf die Wulst';mal();zeig();o.neu()};
  function zeig(){const E=$('wfE'),ko=o.eichung();if(!bi){E.hidden=!ko;if(ko){E.innerHTML=`<div class="row"><span class="hin" style="margin:0">Geeicht am ${new Date(ko.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}: echte Wulst ${de(ko.ist)} mm, Tonfluss × ${de(ko.f,2)}.</span><button type="button" class="btn g" id="wfR">Eichung löschen</button></div>`;$('wfR').onclick=()=>{o.eiche(null);zeig()}}return}
    E.hidden=false;const i=ist(),s=o.soll(),r=o.gerechnet(),n=nachstellen(i,s,o.tempo(),o.bar()),passt=Math.abs(i-s)<=.08*s;
    if(!$('wfMm')){E.innerHTML=`<div class="grid" style="margin-top:12px"><div><label for="wfMm">Blaue Strecke ist in echt (mm)</label><input id="wfMm" type="number" min="1" max="300" step="1" value="${mm}"></div><div><label>Vergleich</label><div id="wfV" style="font-size:14px;line-height:1.5"></div></div></div><div class="row" id="wfK"></div><p class="ann">Gilt für einen Druck mit den Werten oben. Doppelt so schnell gibt halb so breit. Höchstens 30 % je Schritt, danach neu messen.</p>`;
      $('wfMm').oninput=e=>{mm=Math.max(.5,+e.target.value||10);mal();zeig();o.neu()};
      $('wfK').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w;if(w==='neu'){bi=null;C.hidden=true;$('wfL').hidden=false;E.innerHTML='';$('wfT').textContent='echt, mit Lineal im Bild';zeig();o.neu();return}
        o.eiche({f:ist()/o.roh(),ist:ist(),t:Date.now()});if(w==='sp'||w==='bar')o.setze(w==='sp'?{sp:+b.dataset.z}:{bar:+b.dataset.z});bi=null;C.hidden=true;$('wfL').hidden=false;E.innerHTML='';$('wfT').textContent='echt, mit Lineal im Bild';zeig();o.neu()}}
    $('wfV').innerHTML=`Echt <b>${de(i)} mm</b>, gerechnet ${de(r)} mm, Soll ${de(s)} mm.<br><span style="color:var(--${passt?'green':'amber'})">${passt?'Passt.':i>s?'Zu dick: schneller fahren oder weniger Druck.':'Zu dünn: langsamer fahren oder mehr Druck.'}</span>`;
    const k=(passt?`<button type="button" class="btn" data-w="ok">Rechnung eichen</button>`:`<button type="button" class="btn" data-w="sp" data-z="${n.tempo}">Tempo ${de(o.tempo())} → ${de(n.tempo)} mm/s</button>${n.bar>=1&&n.bar<=8?`<button type="button" class="btn g" data-w="bar" data-z="${n.bar}">Druck ${de(o.bar())} → ${de(n.bar)} bar</button>`:''}`)+'<button type="button" class="btn g" data-w="neu">Anderes Foto</button>'+(n.begrenzt&&!passt?'<span class="hin" style="margin:0">Weit daneben: in mehreren Schritten.</span>':'');
    if($('wfK').dataset.k!==k){$('wfK').dataset.k=k;$('wfK').innerHTML=k}}
  zeig();return{zeig:()=>{if(bi)mal();zeig()},ist:()=>bi?ist():0}}
