/* Fettstift (Kontaktbogen, 16.12.2026): eine gezogene, leicht schiefe Schlinge um das, was pof braucht.
   pofFettstift(el)            zeichnet sie still
   pofFettstift(el,{zieh:1})   zieht sie einmal sichtbar (nur beim ersten Erscheinen, nie bei jedem Neuzeichnen)
   pofFettstift(el,{weg:1})    nimmt sie wieder weg
   Farbe und Lage kommen aus pof.css (.fettstift, --mark). */
(function(){
  var NS='http://www.w3.org/2000/svg';
  function weg(W,H){
    var cx=W/2,cy=H/2,rx=W/2-6,ry=H/2-6,p=[],i,a,j,sx,sy;
    for(i=0;i<=62;i++){a=-2.2+i/60*(Math.PI*2+.5);j=1+.018*Math.sin(i*1.7)+.012*Math.cos(i*3.1);
      sx=Math.pow(Math.abs(Math.cos(a)),.55)*Math.sign(Math.cos(a));sy=Math.pow(Math.abs(Math.sin(a)),.55)*Math.sign(Math.sin(a));
      p.push([cx+rx*sx*j+(i/62)*6,cy+ry*sy*j-(i/62)*5])}
    var d='M'+p[0][0].toFixed(1)+','+p[0][1].toFixed(1);
    for(i=1;i<p.length-1;i++){d+=' Q'+p[i][0].toFixed(1)+','+p[i][1].toFixed(1)+' '+((p[i][0]+p[i+1][0])/2).toFixed(1)+','+((p[i][1]+p[i+1][1])/2).toFixed(1)}
    return d}
  function mal(s){var r=s.getBoundingClientRect();if(!r.width||!r.height)return;
    s.setAttribute('viewBox','0 0 '+r.width.toFixed(0)+' '+r.height.toFixed(0));
    var p=s.firstChild||s.appendChild(document.createElementNS(NS,'path'));p.setAttribute('d',weg(r.width,r.height));
    try{p.style.setProperty('--len',Math.ceil(p.getTotalLength()))}catch(e){}}
  var ro=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){var s=e.target.querySelector(':scope > svg.fettstift');s&&mal(s)})}):null;
  window.pofFettstift=function(el,o){o=o||{};if(!el)return;
    var s=el.querySelector(':scope > svg.fettstift');
    if(o.weg){if(s){s.remove();ro&&ro.unobserve(el)}return}
    if(!s){s=document.createElementNS(NS,'svg');s.setAttribute('class','fettstift');s.setAttribute('aria-hidden','true');s.setAttribute('preserveAspectRatio','none');
      if(getComputedStyle(el).position==='static')el.style.position='relative';el.insertBefore(s,el.firstChild);ro&&ro.observe(el)}
    s.classList.toggle('zieh',!!o.zieh);mal(s);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){mal(s)})};
})();
