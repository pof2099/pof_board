/* regeln.js: pofs feste Wünsche je Bereich (v356). Sie stehen hinter dem (i) neben dem Titel, sichtbar nur für pof.
   Für Claude: Vor jeder Änderung an einem Bereich diese Liste lesen (auch „alle“), danach jeden Punkt nachsehen.
     ok:'MM-TT'   = an diesem Tag geprüft und erfüllt (Häkchen)
     offen:'Satz' = nicht erfüllt, der Satz sagt, was fehlt
     nichts       = noch nicht geprüft
   t = der Wunsch in wenigen Worten, am = Tag, q = Notiz in tasks/* (oder 'chat', 'v356'), dort steht der ganze Wortlaut.
   Nur aufnehmen, was pof wirklich gesagt hat. Widerspricht ein neuer Wunsch einem alten, gilt der neue: alten löschen.
   Diese Datei ist öffentlich: keine Namen, nichts Privates. Schlüssel wie in versions.js. */
window.POF_REGELN={
 alle:[
  {t:'Nur das handgezeichnete pof, immer wieder ein anderes.',am:'12-12',q:'mmxk8jni8',ok:'12-26'},
  {t:'Zurück geht genau einen Schritt. Du hängst nirgends fest.',am:'12-13',q:'y3mru7dfs3fr',ok:'12-26'},
  {t:'Jede Grafik lässt sich mit zwei Fingern heranholen.',am:'12-17',q:'xwsckvi2sm8k',ok:'12-26'},
  {t:'Klare, kleine Schrift. Keine Handschrift als Schriftart.',am:'12-13',q:'n5xp58rgqfmd',ok:'12-26'},
  {t:'Die pof-Kugel schwebt überall mit. Antippen heißt sprechen.',am:'12-12',q:'mmxkxg754',ok:'12-26'},
  {t:'Keine Anzeige „Claude arbeitet“.',am:'12-13',q:'0m2720giib67',ok:'12-26'},
  {t:'Weich statt abrupt: eins geht fließend ins andere über.',am:'12-13',q:'6xl0etq7vu4s'},
  {t:'Inhalte laden auch über mobile Daten, nicht nur im WLAN.',am:'12-27'},
  {t:'Versionen stecken hinter dem (i).',am:'12-12',q:'mmxknbmvy',ok:'12-26'}],
 auf:[
  {t:'Übersichtlich: je Gruppe eine Zeile, der Rest einen Tipp dahinter.',am:'12-27'},
  {t:'Keine Abzeichen auf dem Start.',am:'12-13',q:'kfn49w0bhfl9',ok:'12-26'},
  {t:'Keine Suche auf dem Start, die steckt in der Kugel.',am:'12-16',q:'puedvwgdtp1m',ok:'12-26'},
  {t:'Symbole ordnest du wie auf dem iPhone: lange drücken, ziehen.',am:'12-16',q:'dmj74hjfmkbz',ok:'12-26'},
  {t:'Vorschläge statt Fragen auf dem Start.',am:'12-13',q:'5933enclu5j2',ok:'12-26'},
  {t:'Zitate auch aus Design und Philosophie, jede Stunde ein neues.',am:'12-13',q:'p5opwyfgt9ek',ok:'12-26'}],
 web:[
  {t:'Ein Ball aus Bildern, endlos in jede Richtung.',am:'12-11',q:'mmxjkzs6a',ok:'12-26'},
  {t:'Das Bild in der Mitte wird groß.',am:'12-12',q:'mmxjlywmv',ok:'12-26'},
  {t:'Hell oder dunkel, wie das Gerät es eingestellt hat. Kein Text auf dem Ball.',am:'12-27'},
  {t:'Zeichnungen liegen auf weißem Papier.',am:'12-27'},
  {t:'Erst das pof-Logo, dann wandert es in die Ecke.',am:'12-12',q:'mmxkqx5ph',ok:'12-26'},
  {t:'Ball und Archiv, beides mit einem Schalter.',am:'12-13',q:'68w30z52sv5g',ok:'12-26'},
  {t:'Viel Abstand zwischen den Bildern.',am:'12-14',q:'ho3od12rh2jt',ok:'12-26'},
  {t:'Nichts angeschnitten, keine weißen Ränder.',am:'12-13',q:'z5eh5zxdfigf',ok:'12-26'},
  {t:'Das Handy tickt beim Drehen.',am:'12-12',q:'mmxjlywmv'},
  {t:'Besucher sehen keine Claude-Kugel.',am:'12-12',q:'mmxky3af1',ok:'12-26'}],
 shop:[
  {t:'Preise erst nach dem Antippen.',am:'12-12',q:'xc4iz1w96dni',offen:'Der Preis steht schon unter jedem Bild.'},
  {t:'Prints richtig groß, bis 1,10 m, ohne Rahmen.',am:'12-12',q:'jjwuzjbq87ce',ok:'12-26'},
  {t:'Bilder ziehst du mit der Maus, endlos weiter.',am:'12-13',q:'w0pqoo4i4ekm',ok:'12-26'},
  {t:'Oben ein Umschalter Deutsch und Englisch.',am:'12-13',q:'keqaxf6qqfuo',ok:'12-26'}],
 maker:[
  {t:'Im Regal steht nur das Objekt, ohne Umgebung.',am:'12-13',q:'ugsps82oxkez',ok:'12-26'},
  {t:'Klemmen gehören zur Pinnwand.',am:'12-12',q:'wj7bc06qoyoi',ok:'12-26'},
  {t:'Modellbau liegt hier.',am:'12-16',q:'9s5cs9a0dvb3',ok:'12-26'},
  {t:'Jedes Werkzeug zeigt das Objekt auch im Raum.',am:'12-12',q:'mmxks4gjs',offen:'Fehlt bei neun Werkzeugen, zum Beispiel Ringen und Schildern.'},
  {t:'Jeder Entwurf lässt sich als Link teilen.',am:'12-12',q:'mmxkv5j31',offen:'Fehlt bei Nicht-planar, Geländer, Druckbahn, Kippt es und Klemmen.'},
  {t:'Vollbild überall, Einstellungen hinter dem pof-Logo.',am:'12-12',q:'mpaqrztp46rg',offen:'Fehlt bei Nicht-planar, Geländer, Druckbahn und Klemmen.'}],
 vase:[{t:'Ein Schalter für nur druckbare Formen.',am:'12-13',q:'acxcg49sbp6a',ok:'12-26'}],
 stapel:[{t:'Scheiben verschiebst du direkt im 3D-Modell.',am:'12-12',q:'mmxkqt4ko',ok:'12-26'}],
 pinnwand:[{t:'SKÅDIS lässt sich in alle Richtungen erweitern.',am:'12-13',q:'nynbgmh6iirv',ok:'12-26'}],
 feuerzeug:[{t:'Clipper sind rund, Maße aus echten Quellen.',am:'12-13',q:'wbr9wh10uymx',ok:'12-26'}],
 giesskanne:[{t:'Griff, Henkel und Ausguss formen sich mit.',am:'12-13',q:'c8pdjm5mw4mo',ok:'12-26'}],
 modellbau:[
  {t:'Das Modell schwebt immer als Vorschau.',am:'12-12',q:'mmxkxcs82',ok:'12-26'},
  {t:'Die Pappen lassen sich einzeln ansehen.',am:'12-12',q:'mmxkxe2ef',ok:'12-26'}],
 robot:[
  {t:'Der Roboter steht oben, Einstellungen darunter.',am:'12-12',q:'mmxkqp224',ok:'12-26'},
  {t:'Silbern wie der echte, mit der Kapsel oben.',am:'12-12',q:'mmxkx82uw',ok:'12-26'},
  {t:'Ton statt Plastik: Wulst, Luftdruck, er darf absacken.',am:'12-12',q:'mmxky583z',ok:'12-26'},
  {t:'Die Höhe vom Druckbrett ist einstellbar.',am:'12-13',q:'9us6crouinqg',ok:'12-26'},
  {t:'Vollbild ohne Sprung.',am:'12-13',q:'ndptdp6fyixn'}],
 news:[
  {t:'Heute zuerst, die Länder ganz unten.',am:'12-16',q:'o0o54vldp34q',ok:'12-26'},
  {t:'Jeder Artikel mit seinem Titelbild.',am:'12-12',q:'mmxkrdhor',ok:'12-26'},
  {t:'Links führen direkt zum Artikel.',am:'12-12',q:'mmxkrdhor',ok:'12-26'},
  {t:'Mindestens 20 Artikel, nicht nur Architektur.',am:'12-13',q:'mmxlm43hf',ok:'12-26'},
  {t:'Jede Person wählt ihre Themen selbst.',am:'12-13',q:'wrbph59qoypk',ok:'12-26'}],
 karte:[
  {t:'Von oben, schwarz-weiß, wie eine Strichzeichnung.',am:'12-12',q:'mmxk8n6od',ok:'12-26'},
  {t:'Startet nah an einem Projekt, Zufall springt weiter.',am:'12-16',q:'za3aonisen2g',ok:'12-26'}],
 bib:[
  {t:'Bücher liegen endlos wie auf der Website, dazu ein Archiv.',am:'12-13',q:'p0lpve3jej7c',ok:'12-26'},
  {t:'Jede Person malt und schreibt eigene Notizen ins Buch.',am:'12-12',q:'mmxkn8o9p',ok:'12-26'}],
 vor:[
  {t:'Fragen und Vorschläge an einem Ort.',am:'12-13',q:'5933enclu5j2',ok:'12-26'},
  {t:'Viele kleine Vorschläge als Kette mit einem Häkchen.',am:'12-13',q:'3q0kw4ep02z8',ok:'12-26'},
  {t:'Nach jeder Arbeit neue Vorschläge.',am:'12-12',q:'mmxkv0iin'}],
 einst:[
  {t:'Kein eigener Bereich, sondern Einstellungen für die ganze App.',am:'12-13',q:'fzm7upmu0e1n',ok:'12-26'},
  {t:'Aufgebaut wie in anderen Apps.',am:'12-13',q:'fzm7upmu0e1n',ok:'12-26'},
  {t:'Impressum und Benachrichtigungen stehen hier.',am:'12-13',q:'fzm7upmu0e1n',ok:'12-26'},
  {t:'Hier stellst du um, ob die Kugel sofort zuhört.',am:'12-13',q:'9w31m4j5ycub',ok:'12-26'},
  {t:'Muster und Farbe erreichst du direkt am Board.',am:'12-13',q:'5lrlczb2mkuf',ok:'12-26'}],
 prof:[
  {t:'Keine Abzeichen, keine weiteren Zahlen.',am:'12-13',q:'ayvjh0bdkmz0',ok:'12-26'},
  {t:'Nichts, was alles auf einmal löscht.',am:'12-13',q:'0y9dk4yel4oe',ok:'12-26'},
  {t:'Mitglieder sehen dein Profil, aber nie, wer Admin ist.',am:'12-13',q:'kl22vl4zm1h6',ok:'12-26'}],
 people:[
  {t:'Auf einen Blick: wer darf was.',am:'12-12',q:'57x9p3k4ykpe',ok:'12-26'},
  {t:'Übersichtlich auch mit 100 Leuten.',am:'12-13',q:'mx0bgk9gdu2y'},
  {t:'Tester sehen fremdes Feedback nur, wenn du es einschaltest.',am:'12-13',q:'mx0bgk9gdu2y',ok:'12-26'}],
 fb:[{t:'Unsinn in den Spam-Ordner, das Original bleibt lesbar.',am:'12-13',q:'7i32435kuafh',ok:'12-26'}],
 chat:[
  {t:'Eigener Bereich, kein Board.',am:'12-11',q:'i4bg0q254068',ok:'12-26'},
  {t:'Ein Knopf bringt dich ganz nach unten.',am:'12-12',q:'mmxks9hxe',ok:'12-26'}],
 todo:[
  {t:'Claude notiert, was du nebenbei erwähnst.',am:'12-12',q:'mmxku6v5l'},
  {t:'Claude streicht selbst, was erledigt ist.',am:'12-13',q:'6upyjk3i9eth'}],
 prot:[
  {t:'Grafiken lassen sich heranholen.',am:'12-17',q:'xwsckvi2sm8k',ok:'12-26'},
  {t:'Kurz: je Arbeit höchstens drei Punkte und eine Grafik.',am:'12-21',q:'chat'}],
 posten:[
  {t:'Claude plant, du tippst nur noch.',am:'12-13',q:'sy8fo2mud84b',ok:'12-26'},
  {t:'Ein Post geht überall gleichzeitig raus.',am:'12-16',q:'chat'},
  {t:'Kein „studio pof“ in die Bilder schreiben.',am:'12-16',q:'chat'},
  {t:'Keine Vasen.',am:'12-21',q:'chat'}],
 geld:[
  {t:'Gründung zum Ankreuzen, alle Fragen in einem Fenster.',am:'12-13',q:'x3v33w3g9sj6',ok:'12-26'},
  {t:'Fertig angekreuzt heißt grün.',am:'12-13',q:'loa39labat6p',ok:'12-26'}]
};
/* Ein Wunsch zu einem Werkzeug gilt für alle Werkzeuge (12-12): dort stehen die Regeln vom Maker Space mit. Post-Planer und Social teilen sich die von Posten. */
(function(){
 var MIT={insta:'posten',social:'posten',stat:'auf'};['vase','stapel','pinnwand','feuerzeug','giesskanne','modellbau','klemmen','dorg','schach','ring','armband','schalter','lampenfuss','nichtplanar','gelaender','druckbahn','ersatz','schilder','topfset'].forEach(function(k){MIT[k]='maker'});
 var tag=function(s){var p=String(s||'').split('-');return p.length===2?+p[1]+'.'+p[0]+'.':''};
 function nurPof(){try{var W=window.pofWho?window:window.parent;return !!W.pofWho&&W.pofWho().role==='pof'&&!W.document.body.classList.contains('vorschau')}catch(e){return false}}
 var css='#pofInfo .pi-r{all:unset;display:block;margin:0 0 18px}#pofInfo .pi-r details,#pofInfo .pi-r ul{all:unset;display:block}#pofInfo .pi-r summary,#pofInfo .pi-r li,#pofInfo .pi-r h4{background:none;border-radius:0;box-shadow:none}#pofInfo .pi-r li::before,#pofInfo .pi-r summary::before{content:none}#pofInfo .pi-r h4,#pofInfo .pi-v{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0;padding:10px 0 9px;font-size:14px;font-weight:600;line-height:1.3;color:inherit}#pofInfo .pi-r h4 span,#pofInfo .pi-r summary span,#pofInfo .pi-r time{color:#9a978f;font:400 10.5px "Rand","Geist Mono",monospace;letter-spacing:.02em;white-space:nowrap}'
  +'#pofInfo .pi-r ul{list-style:none;margin:0;padding:0}#pofInfo .pi-r li{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:0 10px;align-items:baseline;padding:8px 0;border-top:1px solid #262626;font-size:14px;line-height:1.45}#pofInfo .pi-r svg{width:15px;height:15px;fill:none;stroke:#8e8e89;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;align-self:start;margin-top:2px}#pofInfo .pi-r .pi-ja svg{stroke:#78d08e}#pofInfo .pi-r .pi-of svg{stroke:#ff9f5a}'
  +'#pofInfo .pi-r em{grid-column:2/-1;font-style:normal;font-size:13px;color:#ff9f5a}#pofInfo .pi-r summary{display:flex;justify-content:space-between;gap:12px;min-height:40px;margin:0;padding:0;align-items:center;cursor:pointer;font-size:14px;color:inherit;border:0;border-top:1px solid #262626;list-style:none}#pofInfo .pi-r summary::-webkit-details-marker{display:none}#pofInfo .pi-r summary::after{content:"";flex:none;order:3;width:7px;height:7px;border:solid #9a978f;border-width:0 1.5px 1.5px 0;transform:rotate(45deg) translate(-2px,-2px);transition:transform .2s cubic-bezier(.23,1,.32,1)}#pofInfo .pi-r details[open] summary::after{transform:rotate(-135deg) translate(-2px,-2px)}#pofInfo .pi-r summary b{font-weight:400;font-size:14px;letter-spacing:inherit;margin-right:auto}'
  +'html[data-theme=light] #pofInfo .pi-r li,html[data-theme=light] #pofInfo .pi-r summary{border-top-color:#dedcd6}html[data-theme=light] #pofInfo .pi-r h4 span,html[data-theme=light] #pofInfo .pi-r summary span,html[data-theme=light] #pofInfo .pi-r time{color:#77746c}html[data-theme=light] #pofInfo .pi-r .pi-ja svg{stroke:#23804a}html[data-theme=light] #pofInfo .pi-r .pi-of svg{stroke:#a8650e}html[data-theme=light] #pofInfo .pi-r em{color:#a8650e}';
 var e=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
 var ZEI={'pi-ja':['<path d="M5 12.5l4.5 4.5L19 7.5"/>','erfüllt'],'pi-of':['<circle cx="12" cy="12" r="6.5"/>','offen'],'pi-un':['<path d="M8 12h8"/>','noch nicht geprüft']};
 function zeile(r){var a=r.offen?'pi-of':r.ok?'pi-ja':'pi-un';return '<li class="'+a+'"><svg viewBox="0 0 24 24" role="img" aria-label="'+ZEI[a][1]+'">'+ZEI[a][0]+'</svg><span>'+e(r.t)+'</span><time title="'+(r.ok?'geprüft am '+tag(r.ok):ZEI[a][1])+'">'+tag(r.am)+'</time>'+(r.offen?'<em>'+e(r.offen)+'</em>':'')+'</li>'}
 var zahl=function(L){return L.filter(function(r){return r.ok&&!r.offen}).length+' von '+L.length+' erfüllt'};
 /* In das offene (i)-Fenster einsetzen: k = Bereich wie in versions.js, w = das Fenster #pofInfo */
 window.pofRegelnIn=function(k,w){if(!w||w.querySelector('.pi-r')||!nurPof())return;var R=window.POF_REGELN,L=R[k]||[],M=MIT[k]&&R[MIT[k]]||[],kopf=w.querySelector('.pi-h');if(!kopf)return;
  if(!document.getElementById('pofRegelCss')){var s=document.createElement('style');s.id='pofRegelCss';s.textContent=css;document.head.appendChild(s)}
  if(!L.length&&M.length){L=M;M=[]}
  var mehr=function(n,X){return X.length?'<details><summary><b>'+n+'</b><span>'+zahl(X)+'</span></summary><ul>'+X.map(zeile).join('')+'</ul></details>':''};
  var d=document.createElement('section');d.className='pi-r';d.innerHTML=(L.length?'<h4>Deine festen Wünsche<span>'+zahl(L)+'</span></h4><ul>'+L.map(zeile).join('')+'</ul>':'')+mehr('Für alle Werkzeuge',M)+mehr(L.length?'Gilt überall':'Deine Wünsche, die überall gelten',R.alle);
  kopf.after(d);d.insertAdjacentHTML('afterend','<h4 class="pi-v">Verlauf</h4>')};
 /* Erst beim Tippen auf das (i) geladen: das Fenster ist dann schon offen */
 var w=document.getElementById('pofInfo');if(w&&w.dataset.k)window.pofRegelnIn(w.dataset.k,w);
})();
