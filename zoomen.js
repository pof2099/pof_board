/* pof Zoom v2 (26.12.2026): überall mit den Fingern heran.
   1. Grafik (Bild, SVG, Canvas, Hintergrundbild): zwei Finger drauf, sie wächst sofort unter den Fingern, eine Bewegung.
      Danach: ziehen, weiter zoomen, Doppeltipp (1× ↔ 3×), nach unten wegziehen oder einmal tippen = zu.
      Am Mac: Trackpad-Pinch oder Strg+Mausrad über der Grafik, + und −, Esc.
   2. Alles andere (Text, Listen): zwei Finger zoomen die ganze Seite. Das macht der Browser selbst; die App-Hülle (index.html) darf
      es dafür nicht mit maximum-scale=1 sperren. Hier wird es freigegeben und beim Verlassen auf Originalgröße gesetzt.
   Einbinden: <script src="../zoomen.js"></script>. Von Hand: POF_ZOOM.open(src, alt, element).
   Ausnehmen (Karten, 3D-Bühnen mit eigenen Gesten): data-nozoom am Element oder einem Vorfahren. */
(function(){
  if(window.POF_ZOOM)return;
  var ov=null,Z=null,G=null,letzterTipp=0,tippT=0;
  var RUHIG=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var EASE='cubic-bezier(.23,1,.32,1)';
  function klemm(v,a,b){return v<a?a:v>b?b:v}
  function oberste(){try{return window.top.document?window.top:window}catch(e){return window}}

  /* ---------- Welche Grafik liegt unter dem Finger? Auch, wenn eine Klickfläche darüber liegt ---------- */
  function hintergrund(e){var m=/url\((['"]?)(.*?)\1\)/.exec(getComputedStyle(e).backgroundImage||'');return m?m[2]:''}
  function taugt(e){if(!e||e===document.body||e===document.documentElement||!e.closest||e.closest('[data-nozoom]')||(ov&&ov.contains(e)))return false;
    var r=e.getBoundingClientRect();return r.width>=60&&r.height>=44&&(/^(img|canvas)$/i.test(e.tagName)||e.tagName.toLowerCase()==='svg'||!!hintergrund(e))}
  function ziel(x,y,t){var e=t&&t.closest&&t.closest('img,svg,canvas');if(taugt(e))return e;
    var L=document.elementsFromPoint?document.elementsFromPoint(x,y):[];
    for(var i=0;i<L.length&&i<14;i++){var s=L[i].closest&&L[i].closest('svg');if(L[i].closest&&L[i].closest('[data-nozoom]'))return null;if(taugt(s||L[i]))return s||L[i];
      /* Bild, das selbst keine Finger annimmt, weil sein Feld gezogen wird (Post-Planer) */var k=L[i].firstElementChild;if(k&&taugt(k)&&getComputedStyle(k).pointerEvents==='none')return k}
    return null}
  function quelle(e){var t=e.tagName.toLowerCase();
    if(t==='img')return e.currentSrc||e.src;
    if(t==='canvas'){try{return e.toDataURL('image/png')}catch(x){return null}}
    if(t==='svg'){try{var c=e.cloneNode(true),r=e.getBoundingClientRect();if(!c.getAttribute('xmlns'))c.setAttribute('xmlns','http://www.w3.org/2000/svg');
      if(!c.getAttribute('viewBox')&&!c.getAttribute('width'))c.setAttribute('viewBox','0 0 '+Math.round(r.width)+' '+Math.round(r.height));
      if(!c.getAttribute('width'))c.setAttribute('width',Math.round(r.width));if(!c.getAttribute('height'))c.setAttribute('height',Math.round(r.height));
      c.style.color=getComputedStyle(e).color;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c))}catch(x){return null}}
    return hintergrund(e)||null}
  /* Wo die Grafik gerade wirklich gemalt ist (ohne Innenabstand und leere Ränder von object-fit) */
  function feld(e,nw,nh){var r=e.getBoundingClientRect(),s=getComputedStyle(e),p=function(n){return parseFloat(s[n])||0},x=r.left,y=r.top,w=r.width,h=r.height;
    if(e.tagName==='IMG'){x+=p('paddingLeft')+p('borderLeftWidth');y+=p('paddingTop')+p('borderTopWidth');w-=p('paddingLeft')+p('paddingRight')+p('borderLeftWidth')+p('borderRightWidth');h-=p('paddingTop')+p('paddingBottom')+p('borderTopWidth')+p('borderBottomWidth')}
    var k=(e.tagName==='IMG'&&s.objectFit==='cover')||(e.tagName!=='IMG'&&s.backgroundSize==='cover')?Math.max(w/nw,h/nh):Math.min(w/nw,h/nh);
    return{x:x+(w-nw*k)/2,y:y+(h-nh*k)/2,w:nw*k}}

  /* ---------- Große Ansicht ---------- */
  function open(src,alt,von){
    if(ov||!src)return;
    var o=ov=document.createElement('div');o.setAttribute('role','dialog');o.setAttribute('aria-label','Grafik vergrößert');
    o.style.cssText='position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain;cursor:grab';
    var hg=document.createElement('div');hg.style.cssText='position:absolute;inset:0;background:var(--bg,#0a0a0a);opacity:0';
    var im=document.createElement('img');im.alt=alt||'';im.draggable=false;
    im.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#fbfbf9;border-radius:2px;-webkit-user-drag:none';
    o.appendChild(hg);o.appendChild(im);
    function knopf(t,l,fn,oben){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',l);b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true" style="pointer-events:none"><path d="'+t+'"/></svg>';
      b.style.cssText='position:absolute;right:12px;top:calc(max(12px,env(safe-area-inset-top)) + '+oben+'px);width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:50%;border:1px solid var(--line2,#353535);background:var(--card,#161616);color:var(--ink,#f2f2ef);cursor:pointer;touch-action:manipulation';
      b.addEventListener('click',function(e){e.stopPropagation();fn()});o.appendChild(b)}
    knopf('M6 6l12 12M18 6L6 18','Schließen',close,0);
    if(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){knopf('M12 5v14M5 12h14','Größer',function(){zuPunkt(Z.W/2,Z.H/2,Z.s*1.5,1)},52);knopf('M5 12h14','Kleiner',function(){zuPunkt(Z.W/2,Z.H/2,Z.s/1.5,1)},104)}
    Z={o:o,hg:hg,im:im,von:von||null,s:1,x:0,y:0,max:8,erst:true};
    var r=von&&von.getBoundingClientRect();
    masse((von&&von.naturalWidth)||(r&&r.width)||0,(von&&von.naturalHeight)||(r&&r.height)||0);
    if(von&&Z.bw){var f=feld(von,Z.nw,Z.nh);Z.s=f.w/Z.bw;Z.x=f.x;Z.y=f.y}
    Z.s0=Z.s;im.src=src;document.body.appendChild(o);mal();
    im.onload=function(){if(!Z||Z.im!==im)return;var w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return;if(Math.abs(w/h-Z.nw/Z.nh)>.01||!Z.bw){var war=Z.bw*Z.s;masse(w,h);if(war)Z.s=Z.s0=war/Z.bw}else{Z.nw=w;Z.nh=h}Z.max=/^data:image\/svg|\.svg(\?|$)|^blob:/.test(src)?16:klemm(3*w/Z.bw,4,12);if(!G)ruhe()};
    im.onerror=function(){if(Z&&Z.im===im)close()};
    if(!G)ruhe()}
  function masse(nw,nh){Z.W=innerWidth;Z.H=innerHeight;Z.nw=nw||Z.W;Z.nh=nh||Z.H;var k=Math.min((Z.W-24)/Z.nw,(Z.H-24)/Z.nh);Z.bw=Z.nw*k;Z.bh=Z.nh*k;Z.im.style.width=Z.bw+'px';Z.im.style.height=Z.bh+'px'}
  function mal(weich){if(!Z)return;var im=Z.im,t=weich&&!RUHIG?'transform .24s '+EASE:'none';im.style.transition=t;Z.hg.style.transition=weich?'opacity .2s ease':'none';im.style.willChange=G?'transform':'auto';
    im.style.transform='translate('+Z.x+'px,'+Z.y+'px) scale('+Z.s+')';
    var weg=G&&G.zug?Math.abs(G.zug)/320:0;Z.hg.style.opacity=String(klemm(Z.s0<1?(Z.s-Z.s0*.95)/(1-Z.s0*.95):1,.15,1)*(.97-klemm(weg,0,.7)))}
  /* Bild bleibt im Fenster: kleiner als das Fenster = Mitte, größer = nicht über den Rand hinaus */
  function rand(){var w=Z.bw*Z.s,h=Z.bh*Z.s;Z.x=w<=Z.W?(Z.W-w)/2:klemm(Z.x,Z.W-w-24,24);Z.y=h<=Z.H?(Z.H-h)/2:klemm(Z.y,Z.H-h-24,24)}
  function ruhe(){if(!Z)return;Z.erst=false;if(Z.s<1)Z.s=1;if(Z.s>Z.max){var r=Z.max/Z.s;Z.x=Z.W/2-(Z.W/2-Z.x)*r;Z.y=Z.H/2-(Z.H/2-Z.y)*r;Z.s=Z.max}rand();mal(true);Z.hg.style.opacity='.97'}
  function zuPunkt(cx,cy,ns,weich){if(!Z)return;ns=klemm(ns,1,Z.max);var r=ns/Z.s;Z.x=cx-(cx-Z.x)*r;Z.y=cy-(cy-Z.y)*r;Z.s=ns;rand();mal(weich);Z.hg.style.opacity='.97'}
  function close(){if(!ov)return;var o=ov,z=Z;ov=null;Z=null;G=null;clearTimeout(tippT);o.style.pointerEvents='none';
    if(z.von&&z.von.isConnected&&!RUHIG){var r=z.von.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){var f=feld(z.von,z.nw,z.nh);z.im.style.transition='transform .2s '+EASE;z.im.style.transform='translate('+f.x+'px,'+f.y+'px) scale('+f.w/z.bw+')'}}
    else z.im.style.opacity='0';
    z.hg.style.transition='opacity .18s ease';z.hg.style.opacity='0';o.querySelectorAll('button').forEach(function(b){b.remove()});setTimeout(function(){o.remove()},RUHIG?0:210)}

  /* ---------- Finger: dieselbe Berührung öffnet, zoomt und schiebt ---------- */
  function abst(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)||1}
  function mitte(t){return{x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2}}
  function neu(t,mehr){if(t.length>1){var m=mitte(t);G={n:2,d:abst(t),s:Z.s,x:Z.x,y:Z.y,mx:m.x,my:m.y,mehr:1}}
    else G={n:1,px:t[0].clientX,py:t[0].clientY,x:Z.x,y:Z.y,t:Date.now(),mehr:mehr||0,weit:0,vx:0,vy:0,lx:t[0].clientX,ly:t[0].clientY,lt:Date.now()}}
  function halt(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
  /* Seite gerade herangezoomt? Das iPhone meldet nach dem Zusammenziehen in scale noch die alte Zahl, seine Fensterbreite stimmt aber */
  function gross(){try{var T=window.top;return T.visualViewport.scale>1.05&&(!T.GestureEvent||T.innerWidth<T.document.documentElement.clientWidth*.96)}catch(e){return false}}
  addEventListener('touchstart',function(e){
    if(!ov){if(e.touches.length!==2||!e.cancelable||gross())return;var a=e.touches[0],b=e.touches[1],z=ziel(a.clientX,a.clientY,a.target)||ziel(b.clientX,b.clientY,b.target);if(!z)return;
      var src=quelle(z);if(!src)return;halt(e);G={};open(src,z.getAttribute('alt')||z.getAttribute('aria-label')||'',z);if(Z)neu(e.touches);return}
    if(e.target.closest&&e.target.closest('button')&&ov.contains(e.target))return;
    halt(e);if(Z)neu(e.touches,G&&G.mehr)},{capture:true,passive:false});
  addEventListener('touchmove',function(e){if(!ov||!G||!G.n)return;halt(e);var t=e.touches;
    if(t.length>1&&G.n===2){var m=mitte(t),s=klemm(G.s*abst(t)/G.d,Z.s0*.7,Z.max*1.25),r=s/G.s;Z.x=m.x-(G.mx-G.x)*r;Z.y=m.y-(G.my-G.y)*r;Z.s=s;mal()}
    else if(G.n===1){var x=t[0].clientX,y=t[0].clientY,dx=x-G.px,dy=y-G.py,n=Date.now();if(Math.hypot(dx,dy)>7)G.weit=1;if(!G.weit)return;
      if(n>G.lt){G.vx=.6*G.vx+.4*(x-G.lx)/(n-G.lt);G.vy=.6*G.vy+.4*(y-G.ly)/(n-G.lt);G.lx=x;G.ly=y;G.lt=n}
      if(Z.s>1.02){Z.x=G.x+dx;Z.y=G.y+dy}else{Z.x=G.x+dx*.35;Z.y=G.y+dy;G.zug=dy}mal()}},{capture:true,passive:false});
  function los(e){if(!ov||!G)return;if(e.target.closest&&e.target.closest('button')&&ov.contains(e.target))return;halt(e);
    if(e.touches.length){neu(e.touches,1);return}var g=G,war=Z.erst;G=null;
    if(war){if(Z.s<Z.s0*1.12&&Z.s<.98){close();return}ruhe();return}
    if(g.n===1&&!g.weit&&!g.mehr&&e.type==='touchend'){tipp(g.px,g.py);return}
    if(g.n===1&&g.zug&&Math.abs(g.zug)>90){close();return}
    if(g.n===1&&g.weit&&Z.s>1.02&&Date.now()-g.lt<60){Z.x+=g.vx*150;Z.y+=g.vy*150}ruhe()}
  addEventListener('touchend',los,{capture:true,passive:false});addEventListener('touchcancel',los,{capture:true,passive:false});
  function tipp(x,y){var t=Date.now();if(t-letzterTipp<320){letzterTipp=0;clearTimeout(tippT);zuPunkt(x,y,Z.s>1.05?1:3,1)}
    else{letzterTipp=t;clearTimeout(tippT);tippT=setTimeout(function(){if(ov&&Z&&Z.s<=1.05)close()},330)}}
  /* Solange die Grafik offen ist, sehen andere Gesten (Wischen zurück, Karten) nichts davon */
  ['pointerdown','pointermove','pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(e){if(!ov)return;if(e.pointerType!=='mouse'){if(!(e.target.closest&&e.target.closest('button')&&ov.contains(e.target)))e.stopImmediatePropagation();return}
    if(e.target.closest&&e.target.closest('button'))return;
    if(n==='pointerdown'&&e.button===0){e.preventDefault();neu([e]);ov.style.cursor='grabbing'}
    else if(n==='pointermove'&&G&&G.n===1){if(Math.hypot(e.clientX-G.px,e.clientY-G.py)>4)G.weit=1;if(G.weit&&Z.s>1.02){Z.x=G.x+e.clientX-G.px;Z.y=G.y+e.clientY-G.py;mal()}}
    else if(n==='pointerup'&&G){var g=G;G=null;ov.style.cursor='grab';if(!g.weit)tipp(e.clientX,e.clientY);else ruhe()}},true)});

  /* ---------- Trackpad, Mausrad, Tasten ---------- */
  var radT=0;
  addEventListener('wheel',function(e){if(!ov){if(!e.ctrlKey)return;var z=ziel(e.clientX,e.clientY,e.target);if(!z)return;var src=quelle(z);if(!src)return;halt(e);G={};open(src,z.getAttribute('alt')||'',z);G=null}
    else halt(e);if(!Z)return;var ns=klemm(Z.s*Math.exp(-e.deltaY*(e.ctrlKey?.012:.0022)),Z.erst?Z.s0*.8:1,Z.max),r=ns/Z.s;Z.x=e.clientX-(e.clientX-Z.x)*r;Z.y=e.clientY-(e.clientY-Z.y)*r;Z.s=ns;if(!Z.erst)rand();mal();
    clearTimeout(radT);radT=setTimeout(function(){if(!Z)return;if(Z.erst&&Z.s<Z.s0*1.05&&Z.s<.98)close();else ruhe()},160)},{capture:true,passive:false});
  /* Safari am Mac und iPad meldet den Trackpad-Pinch als eigene Geste */
  var gs=1,gf=0;
  addEventListener('gesturestart',function(e){if(G)  {halt(e);return}if(!ov){if(gross())return;var z=ziel(e.clientX,e.clientY,e.target);if(!z)return;var src=quelle(z);if(!src)return;open(src,z.getAttribute('alt')||'',z)}halt(e);gs=Z?Z.s:1;gf=1},{capture:true,passive:false});
  addEventListener('gesturechange',function(e){if(!ov)return;halt(e);if(gf&&Z&&!G)zuPunkt(e.clientX||Z.W/2,e.clientY||Z.H/2,gs*e.scale)},{capture:true,passive:false});
  addEventListener('gestureend',function(e){if(ov)halt(e);gf=0},{capture:true,passive:false});
  addEventListener('keydown',function(e){if(!ov)return;var k=e.key;if(k==='Escape')close();else if(k==='+'||k==='=')zuPunkt(Z.W/2,Z.H/2,Z.s*1.5,1);else if(k==='-')zuPunkt(Z.W/2,Z.H/2,Z.s/1.5,1);else return;halt(e)},true);
  addEventListener('resize',function(){if(!Z||G)return;var s=Z.s;masse(Z.nw,Z.nh);Z.s=s;Z.s0=1;rand();mal()});

  /* ---------- Text und Listen: Seiten-Zoom freigeben, solange diese Seite offen ist ---------- */
  (function(){var T=oberste();if(T===window)return;var m;try{m=T.document.querySelector('meta[name=viewport]')}catch(e){}if(!m)return;
    var auf=function(n){var c=/maximum-scale=/.test(m.content)?m.content.replace(/maximum-scale=[\d.]+/,'maximum-scale='+n):m.content+', maximum-scale='+n;if(c!==m.content)m.setAttribute('content',c)};
    /* Kurz sperren setzt die Größe zurück. Freigeben muss danach die Hülle: Diese Seite ist dann schon weg */
    var zurueck=function(){try{if(T.pofZoomZurueck){T.pofZoomZurueck();return}}catch(e){}auf(1)};
    /* In Eingabefeldern gesperrt, sonst springt das iPhone beim Antippen selbst heran */
    var feldE=function(e){return e&&e.closest&&e.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select,[contenteditable]')};
    addEventListener('touchstart',function(e){if(!gross())auf(e.touches.length===1&&(feldE(e.target)||feldE(document.activeElement))?1:6)},{capture:true,passive:true});
    addEventListener('focusin',function(e){if(feldE(e.target)&&!gross())auf(1)});addEventListener('focusout',function(){setTimeout(function(){if(!feldE(document.activeElement))auf(6)},60)});
    auf(6);addEventListener('pagehide',zurueck);
    /* Fenster der App zugemacht: sofort wieder in Originalgröße */
    try{var w=T.document.getElementById('wov');if(w)new MutationObserver(function(){w.classList.contains('on')?auf(6):zurueck()}).observe(w,{attributes:true,attributeFilter:['class']})}catch(e){}})();

  /* Zurück in der App: erst die große Grafik zu, dann das Blatt darunter */
  var eigene=window.pofEbeneZu;window.pofEbeneZu=function(){if(ov){close();return true}return eigene?eigene():false};
  window.POF_ZOOM={open:open,close:close,offen:function(){return !!ov}};
})();
