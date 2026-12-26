/* Umzug auf https://studiopof.de/ (26.12.2026): bringt Besucher alter Links (Posts, Pins, QR-Codes) zur neuen Adresse, samt ?druck=… und #zeichnungen.
   SCHALTER: AN=true leitet um. Erst umlegen, wenn https://studiopof.de/ ohne Warnung lädt. Mit false ist alles wie vorher.
   Nie in der App (Rahmen, installiert, iPhone- und Mac-App) und nur auf pof2099.github.io.
   Antwortet die neue Adresse nicht innerhalb von 4 Sekunden, bleibt der Besucher hier: Fällt die Domain einmal aus, gehen die alten Links weiter. */
(function(){
  var AN=false,NEU='https://studiopof.de/',o=location,m=/^\/pof_board\/(web|store)\/(?:(\w+)\.html)?$/.exec(o.pathname);
  if(!AN||!m||o.hostname!=='pof2099.github.io'||window.top!==window||window.pofNative||navigator.standalone||matchMedia('(display-mode: standalone)').matches)return;
  var seite=NEU+(m[2]&&m[2]!=='index'?m[2]+'/':m[1]==='store'?'shop/':''),start=Date.now(),da=new Image(),l=document.createElement('link');
  l.rel='canonical';l.href=seite;if(!document.querySelector('link[rel=canonical]'))document.head.appendChild(l);   /* Suchmaschinen laden beim Lesen keine Bilder: ihnen sagt diese Zeile, was gilt */
  da.onload=function(){if(Date.now()-start<4000)o.replace(seite+o.search+o.hash)};
  da.src=NEU+'icon-192.png?'+start;
})();
