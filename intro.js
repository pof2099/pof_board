/* pof-Intro: erst groß „pof“ (Handschrift, jedes Mal eine andere) auf Schwarz, dann fliegt es nach oben links an seinen Platz und die Seite erscheint.
   Einmal pro Sitzung und Bereich (App, Website, Shop). Bei „Bewegung reduzieren“ aus. */
window.pofIntro=function(targets,key){
  key='pofIntro_'+(key||'x');
  try{
    if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  }catch(e){return}
  var ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;z-index:99998;background:#000;display:grid;place-items:center;transition:background .55s ease .15s;pointer-events:none';
  var lg=document.createElement('div');
  lg.style.cssText='width:min(42vw,240px);color:#f4f2ee;opacity:0;transform:scale(.94);transition:opacity .45s ease,transform .6s cubic-bezier(.2,.8,.2,1);transform-origin:0 0;text-align:left;line-height:1';
  ov.appendChild(lg);document.documentElement.appendChild(ov);
  function find(){for(var i=0;i<targets.length;i++){var el=document.querySelector(targets[i]);if(!el)continue;var r=el.getBoundingClientRect();if(r.width>4&&r.height>4&&r.top<innerHeight)return el}return null}
  var t0=Date.now();
  (function wait(){var el=find();
    if(!el&&Date.now()-t0<1500){return setTimeout(wait,60)}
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
      lg.style.transition='transform .7s cubic-bezier(.65,0,.25,1)';
      lg.style.transform='translate('+(b.left-a.left)+'px,'+(b.top-a.top)+'px) scale('+k+')';
      ov.style.background='rgba(0,0,0,0)';
      setTimeout(function(){el.style.visibility='';ov.remove()},760);
    },950);
  })();
};
