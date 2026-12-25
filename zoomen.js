/* pof Zoom: jede Grafik lässt sich mit zwei Fingern (oder Trackpad-Pinch, Strg+Mausrad) heranzoomen.
   Einbinden: <script src="../zoomen.js"></script>  (Unterseiten)  –  danach reicht es, ein Bild, SVG oder Canvas
   mit zwei Fingern aufzuziehen: es öffnet sich groß, dort Pinch, Ziehen, Doppeltipp (1× ↔ 3×), Mausrad, +/−.
   Von Hand: POF_ZOOM.open(src, alt). Mit data-nozoom am Element oder einem Vorfahren ausnehmen. */
(function(){
  if(window.POF_ZOOM)return;
  var MIN=1,MAX=8,ov=null;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}

  function open(src,alt){
    if(ov||!src)return;
    var s=1,x=0,y=0,W=0,H=0,P={},d0=0,s0=1,last=0,moved=false;
    ov=document.createElement('div');
    ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Grafik vergrößert');
    ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,10,.93);overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;overscroll-behavior:contain';
    var im=document.createElement('img');
    im.src=src;im.alt=alt||'';im.draggable=false;
    im.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;background:#fbfbf9;border-radius:6px;will-change:transform;-webkit-user-drag:none';
    ov.appendChild(im);
    function btn(t,l,fn,right){
      var b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',l);
      b.style.cssText='position:absolute;'+right+';top:max(12px,env(safe-area-inset-top));width:44px;height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.28);background:rgba(20,20,20,.7);color:#fff;font:500 22px/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation';
      b.addEventListener('pointerdown',function(e){e.stopPropagation()});
      b.addEventListener('click',function(e){e.stopPropagation();fn()});
      ov.appendChild(b);return b;
    }
    btn('×','Schließen',close,'right:12px');
    btn('+','Größer',function(){zoomAt(W/2,H/2,s*1.5)},'right:12px;margin-top:52px');
    btn('−','Kleiner',function(){zoomAt(W/2,H/2,s/1.5)},'right:12px;margin-top:104px');
    document.body.appendChild(ov);

    function fit(){
      W=ov.clientWidth;H=ov.clientHeight;
      var nw=im.naturalWidth||W,nh=im.naturalHeight||H;
      var k=Math.min((W-24)/nw,(H-24)/nh,4);
      im.style.width=Math.round(nw*k)+'px';im.style.height=Math.round(nh*k)+'px';
      im._w=nw*k;im._h=nh*k;
      s=1;x=(W-im._w)/2;y=(H-im._h)/2;draw();
    }
    function draw(){
      var w=im._w*s,h=im._h*s;
      /* Bild bleibt im Fenster: kleiner als das Fenster = zentriert, größer = nicht über den Rand hinaus ziehen */
      x=w<=W?(W-w)/2:clamp(x,W-w-40,40);
      y=h<=H?(H-h)/2:clamp(y,H-h-40,40);
      im.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';
    }
    function zoomAt(cx,cy,ns){
      ns=clamp(ns,MIN,MAX);var r=ns/s;
      x=cx-(cx-x)*r;y=cy-(cy-y)*r;s=ns;draw();
    }
    function dist(){var k=Object.keys(P);return Math.hypot(P[k[0]].x-P[k[1]].x,P[k[0]].y-P[k[1]].y)}
    function mid(){var k=Object.keys(P);return {x:(P[k[0]].x+P[k[1]].x)/2,y:(P[k[0]].y+P[k[1]].y)/2}}

    ov.addEventListener('pointerdown',function(e){
      try{ov.setPointerCapture(e.pointerId)}catch(_){}
      P[e.pointerId]={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY};
      if(Object.keys(P).length===2){d0=dist();s0=s}
      moved=false;
    });
    ov.addEventListener('pointermove',function(e){
      var p=P[e.pointerId];if(!p)return;
      var n=Object.keys(P).length;
      if(n===2){
        var m0=mid();P[e.pointerId].x=e.clientX;P[e.pointerId].y=e.clientY;var m1=mid();
        var ns=clamp(s0*dist()/(d0||1),MIN,MAX),r=ns/s;
        x=m1.x-(m0.x-x)*r;y=m1.y-(m0.y-y)*r;s=ns;moved=true;draw();
      }else if(n===1){
        var dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
        if(Math.hypot(e.clientX-p.x0,e.clientY-p.y0)>6)moved=true;
        if(s>1){x+=dx;y+=dy;draw()}
      }
    });
    function up(e){
      var p=P[e.pointerId];if(!p)return;
      delete P[e.pointerId];
      var n=Object.keys(P).length;
      if(n===1){var k=Object.keys(P)[0];d0=0;s0=s;P[k].x0=P[k].x;P[k].y0=P[k].y}
      if(n===0&&e.type==='pointerup'&&!moved){
        var t=Date.now();
        if(t-last<320){last=0;zoomAt(e.clientX,e.clientY,s>1.05?1:3)}
        else{last=t;setTimeout(function(){if(last===t&&s<=1.05&&ov)close()},330)}
      }
    }
    ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
    ov.addEventListener('wheel',function(e){
      e.preventDefault();
      zoomAt(e.clientX,e.clientY,s*Math.exp(-e.deltaY*(e.ctrlKey?.012:.0022)));
    },{passive:false});
    /* Safari am Mac: gesturechange liefert den Trackpad-Pinch */
    var gs=1;
    ov.addEventListener('gesturestart',function(e){e.preventDefault();gs=s});
    ov.addEventListener('gesturechange',function(e){e.preventDefault();zoomAt(W/2,H/2,gs*e.scale)});
    function key(e){if(e.key==='Escape')close();else if(e.key==='+'||e.key==='=')zoomAt(W/2,H/2,s*1.5);else if(e.key==='-')zoomAt(W/2,H/2,s/1.5)}
    document.addEventListener('keydown',key);
    function close(){document.removeEventListener('keydown',key);removeEventListener('resize',fit);if(ov){ov.remove();ov=null}}
    addEventListener('resize',fit);
    if(im.complete&&im.naturalWidth)fit();else{im.onload=fit;fit()}
    ov._close=close;
  }

  /* Quelle eines Elements als Bild-URL */
  function quelle(el){
    var t=el.tagName.toLowerCase();
    if(t==='img')return el.currentSrc||el.src;
    if(t==='canvas'){try{return el.toDataURL('image/png')}catch(e){return null}}
    if(t==='svg'){
      try{
        var c=el.cloneNode(true);
        if(!c.getAttribute('xmlns'))c.setAttribute('xmlns','http://www.w3.org/2000/svg');
        var r=el.getBoundingClientRect();
        if(!c.getAttribute('viewBox')&&!c.getAttribute('width'))c.setAttribute('viewBox','0 0 '+Math.round(r.width)+' '+Math.round(r.height));
        if(!c.getAttribute('width'))c.setAttribute('width',Math.round(r.width));
        if(!c.getAttribute('height'))c.setAttribute('height',Math.round(r.height));
        return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));
      }catch(e){return null}
    }
    return null;
  }
  function ziel(t){
    var el=t&&t.closest&&t.closest('img,svg,canvas');
    if(!el||el.closest('[data-nozoom]')||(ov&&ov.contains(el)))return null;
    var r=el.getBoundingClientRect();
    if(r.width<60||r.height<60)return null;   /* Icons und Symbole nicht */
    return el;
  }
  /* Zwei Finger auf einer Grafik = groß öffnen */
  document.addEventListener('touchstart',function(e){
    if(ov||e.touches.length!==2)return;
    var a=ziel(e.touches[0].target),b=ziel(e.touches[1].target);
    var el=a||b;if(!el)return;
    var src=quelle(el);if(!src)return;
    e.preventDefault();open(src,el.getAttribute('alt')||'');
  },{passive:false});
  /* Trackpad-Pinch (Chrome/Firefox: Wheel mit ctrlKey) auf einer Grafik */
  document.addEventListener('wheel',function(e){
    if(ov||!e.ctrlKey)return;
    var el=ziel(e.target);if(!el)return;
    var src=quelle(el);if(!src)return;
    e.preventDefault();open(src,el.getAttribute('alt')||'');
  },{passive:false});
  /* Safari am Mac / iPad: Pinch-Geste */
  document.addEventListener('gesturestart',function(e){
    if(ov)return;var el=ziel(e.target);if(!el)return;
    var src=quelle(el);if(!src)return;
    e.preventDefault();open(src,el.getAttribute('alt')||'');
  },{passive:false});

  window.POF_ZOOM={open:open,close:function(){if(ov&&ov._close)ov._close()},offen:function(){return !!ov}};
})();
