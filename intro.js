/* pof-Intro: erst groß „pof“ (Handschrift, jedes Mal eine andere) auf Schwarz, dann fliegt es an seinen Platz und die Seite erscheint.
   In der App ist der Platz die schwebende pof-Kugel; dort geht es doppelt so schnell, die Seite lädt darunter schon.
   Einmal pro Sitzung und Bereich (App, Website, Shop). Bei „Bewegung reduzieren“ aus. */
window.pofIntro=function(targets,key){
  var app=key==='app',halt=app?420:950,flug=app?560:700;key='pofIntro_'+(key||'x');
  try{
    if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  }catch(e){return}
  var ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;z-index:99998;background:#000;display:grid;place-items:center;transition:background '+(app?.42:.55)+'s ease .1s;pointer-events:none';
  var lg=document.createElement('div');
  lg.style.cssText='width:min(42vw,240px);color:#f4f2ee;opacity:0;transform:scale(.94);transition:opacity '+(app?.28:.45)+'s ease,transform .6s cubic-bezier(.2,.8,.2,1);transform-origin:0 0;text-align:left;line-height:1';
  ov.appendChild(lg);document.documentElement.appendChild(ov);
  function find(){for(var i=0;i<targets.length;i++){var el=document.querySelector(targets[i]);if(!el)continue;var r=el.getBoundingClientRect();if(r.width>4&&r.height>4&&r.top<innerHeight)return el}return null}
  var t0=Date.now();
  (function wait(){var el=find();
    if(!el&&Date.now()-t0<(app?500:1500)){return setTimeout(wait,30)}
    if(!el){ov.remove();return}
    var svg=el.tagName.toLowerCase()==='svg'?el:(el.querySelector&&el.querySelector('svg'))||el.closest('svg');
    var er=el.getBoundingClientRect();
    if(svg){lg.innerHTML=svg.outerHTML;var s=lg.firstChild;if(s&&s.style){s.style.width='100%';s.style.height='auto';s.style.display='block'}}
    else{ /* Schrift-Logo (z. B. Shop): gleiche Schrift, groß */
      var cs=getComputedStyle(el),c=el.cloneNode(true);c.removeAttribute('id');c.style.cssText='font-family:'+cs.fontFamily+';font-weight:'+cs.fontWeight+';font-size:'+(parseFloat(cs.fontSize)*240/Math.max(10,er.width))+'px;display:inline-block;transform:'+cs.transform+';color:#f4f2ee;text-decoration:none';
      lg.appendChild(c);lg.style.width='auto'}
    el.style.visibility='hidden';
    requestAnimationFrame(function(){lg.style.opacity='1';lg.style.transform='scale(1)'});
    setTimeout(function(){
      var a=lg.getBoundingClientRect(),b=el.getBoundingClientRect(),k=b.width/a.width;
      lg.style.transition='transform '+flug+'ms cubic-bezier(.65,0,.25,1),color '+flug+'ms ease';lg.style.color=getComputedStyle(el).color;/* landet in der Farbe, die es dort hat */
      lg.style.transform='translate('+(b.left-a.left)+'px,'+(b.top-a.top)+'px) scale('+k+')';
      ov.style.background='rgba(0,0,0,0)';
      setTimeout(function(){el.style.visibility='';ov.remove()},flug+40);
    },halt);
  })();
};

/* Tutorial in Schritten (16.12.2026). Jeder Schritt hat eine id; gesehene Schritte merkt sich das Gerät (localStorage „pofTutorialGesehen“),
   so zeigt die App beim nächsten Mal nur, was neu ist. Schritt: {id, t (Titel), x (Text), ziel: [CSS-Selektoren, der erste sichtbare wird umrahmt]}.
   pofTutorial()                 – alle noch nicht gesehenen Schritte
   pofTutorial({ids:['sprachfb']}) – nur diese (wenn noch nicht gesehen)
   pofTutorial({alle:1})          – alles nochmal (z. B. für einen „?“-Knopf) */
window.POF_TUTORIAL=[
  {id:'sprachfb',t:'Feedback geht auch per Sprache',
   x:'Was stört, fehlt oder unklar ist, musst du nicht tippen. Öffne „Feedback“ und tippe auf „Per Sprache“: Du sprichst, die Abschrift erscheint live im Feld. Danach kannst du sie korrigieren und absenden – es geht direkt an pof. Unterwegs geht es auch über die schwebende pof-Kugel.',
   ziel:['#fbMic','#hGast [data-k="fb"]','.rail [data-k="fb"]','#hGroups [data-k="fb"]','[data-k="fb"]','#pofOrb:not(.hide)']}
];
window.pofTutorial=function(o){
  o=o||{};var K='pofTutorialGesehen',G=[];
  try{G=JSON.parse(localStorage.getItem(K)||'[]')||[]}catch(e){G=[]}
  var S=(window.POF_TUTORIAL||[]).filter(function(s){return(!o.ids||o.ids.indexOf(s.id)>=0)&&(o.alle||G.indexOf(s.id)<0)});
  if(!S.length||document.getElementById('pofTut'))return false;
  var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  if(!document.getElementById('pofTutSt')){var st=document.createElement('style');st.id='pofTutSt';st.textContent=
    '#pofTut{position:fixed;inset:0;z-index:9000;display:grid;place-items:end center;padding:16px 16px calc(24px + env(safe-area-inset-bottom));pointer-events:none;background:color-mix(in srgb,var(--bg,#0a0a0a) 45%,transparent)}'
   +'#pofTut.spot{background:none}'
   +'#pofTut .tb{pointer-events:auto;box-sizing:border-box;width:min(440px,100%);background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-frame,3px);padding:18px 20px 16px;font:400 15px/1.45 var(--ui,system-ui);animation:pofTutIn var(--d3,280ms) var(--ease,ease)}'
   +'@keyframes pofTutIn{from{opacity:0;transform:translateY(10px)}}'
   +'#pofTut .tn{font:400 10.5px/1.2 var(--rand,ui-monospace,monospace);letter-spacing:.02em;color:var(--edge,#9a978f);font-variant-numeric:tabular-nums}'
   +'#pofTut h3{margin:8px 0 6px;font-size:17px;font-weight:600;letter-spacing:-.02em;display:flex;align-items:center;gap:8px}'
   +'#pofTut h3 svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}'
   +'#pofTut p{margin:0;font-size:14px;color:var(--ink2,#cfcfca)}'
   +'#pofTut .tr{display:flex;justify-content:space-between;gap:10px;margin-top:16px}'
   +'#pofTut button{min-height:36px;border:1px solid var(--line2,#353535);background:none;color:var(--ink,#f2f2ef);border-radius:var(--r-pill,8px);padding:8px 16px;font:500 14px var(--ui,system-ui);cursor:pointer;transition:border-color var(--d1,120ms),transform var(--d1,120ms)}'
   +'#pofTut button:active{transform:scale(.97)}#pofTut button:focus-visible{outline:2px solid var(--ink,#f2f2ef);outline-offset:2px}'
   +'#pofTut .tw{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}'
   +'@media(hover:hover) and (pointer:fine){#pofTut .ts:hover{border-color:var(--ink2,#cfcfca)}}'
   +'.pofTutRing{position:fixed;z-index:8999;border-radius:var(--r-frame,3px);outline:2px solid var(--ink,#f2f2ef);outline-offset:3px;box-shadow:0 0 0 9999px color-mix(in srgb,var(--bg,#0a0a0a) 60%,transparent);pointer-events:none;transition:opacity var(--d2,200ms)}'
   +'@media(max-width:700px){#pofTut{padding-bottom:calc(76px + env(safe-area-inset-bottom))}}'
   +'@media(prefers-reduced-motion:reduce){#pofTut .tb{animation:none}}';
   document.head.appendChild(st)}
  var MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg>';
  var i=0,ring=null,ov=document.createElement('div');ov.id='pofTut';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','false');ov.setAttribute('aria-labelledby','pofTutH');
  ov.innerHTML='<div class="tb"><div class="tn"></div><h3 id="pofTutH"></h3><p></p><div class="tr"><button type="button" class="ts">'+(S.length>1?'Überspringen':'Später')+'</button><button type="button" class="tw">Weiter</button></div></div>';
  document.body.appendChild(ov);
  function sichtbar(el){if(!el)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight}
  var zielEl=null;
  function lege(){if(!ring||!zielEl)return;var r=zielEl.getBoundingClientRect();ring.style.cssText='left:'+(r.left-4)+'px;top:'+(r.top-4)+'px;width:'+(r.width+8)+'px;height:'+(r.height+8)+'px'}
  function rahmen(Z){if(ring){ring.remove();ring=null}zielEl=null;ov.classList.remove('spot');if(!Z)return;var el=null;
    for(var k=0;k<Z.length&&!el;k++){var c=document.querySelectorAll(Z[k]);for(var j=0;j<c.length&&!el;j++){
      if(sichtbar(c[j]))el=c[j];else if(getComputedStyle(c[j]).display==='contents'){var sp=c[j].querySelector('span');if(sichtbar(sp))el=sp}}}
    if(!el)return;try{el.scrollIntoView({block:'center',behavior:RM?'auto':'smooth'})}catch(e){}
    setTimeout(function(){if(!ov.isConnected)return;zielEl=el;ring=document.createElement('div');ring.className='pofTutRing';lege();document.body.appendChild(ring);ov.classList.add('spot')},RM?0:360)}
  /* Rahmen folgt, wenn die Seite scrollt oder sich umbaut */
  var mit=function(){requestAnimationFrame(lege)};addEventListener('scroll',mit,true);addEventListener('resize',mit);
  var ro=null;try{ro=new ResizeObserver(mit);ro.observe(document.body)}catch(e){}
  function zeig(){var s=S[i];ov.querySelector('.tn').textContent=(S.length>1?String(i+1).padStart(2,'0')+' / '+String(S.length).padStart(2,'0'):'Neu');
    var h=ov.querySelector('h3');h.innerHTML=(s.id==='sprachfb'?MIC:'');h.appendChild(document.createTextNode(s.t));
    ov.querySelector('p').textContent=s.x;ov.querySelector('.tw').textContent=i===S.length-1?'Verstanden':'Weiter';rahmen(s.ziel)}
  function merk(s){if(G.indexOf(s.id)<0)G.push(s.id);try{localStorage.setItem(K,JSON.stringify(G))}catch(e){}}
  function fertig(){S.forEach(merk);if(ring)ring.remove();ov.remove();removeEventListener('keydown',esc);removeEventListener('scroll',mit,true);removeEventListener('resize',mit);if(ro)ro.disconnect()}
  function esc(e){if(e.key==='Escape')fertig()}
  addEventListener('keydown',esc);
  ov.querySelector('.ts').onclick=fertig;
  ov.querySelector('.tw').onclick=function(){merk(S[i]);if(i<S.length-1){i++;zeig()}else fertig()};
  zeig();return true;
};
