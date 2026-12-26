/* Vollbild für alle 3D-Seiten (Maker Space, Roboter, Modellbau).
   Einbinden: <script src="../vollbild.js" data-stage="#stage" data-panel="#panel"></script>
   Vollbild: die 3D-Ansicht füllt den Bildschirm, Einstellungen sind weg. In der pof-App öffnet das pof-Logo die Einstellungen
   (als Karte über dem Bild), Schließen → wieder Vollbild. Ohne App gibt es dafür einen kleinen Einstellungen-Knopf. */
(function(){
  var me=document.currentScript,SEL=me.dataset.stage,PSEL=me.dataset.panel,OBEN=me.dataset.pos==='oben';
  function start(){
    var stage=document.querySelector(SEL),panel=document.querySelector(PSEL);if(!stage||!panel){frei();return}
    var inApp=false;try{inApp=window.parent!==window&&!!window.parent.pofOrbApi}catch(e){}
    var css=document.createElement('style'),PX=PSEL+'.vb-panel',SX=SEL+'.vb-stage';css.textContent=
      '.vb-btn{position:absolute;left:10px;bottom:8px;z-index:30;width:34px;height:34px;border-radius:11px;border:1px solid rgba(127,127,127,.35);background:rgba(255,255,255,.78);color:#111;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:grid;place-items:center;cursor:pointer;padding:0}'
     +'.vb-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}'
     +'body.vb{overflow:hidden}body.vb .vb-stage{position:fixed!important;inset:0!important;z-index:40!important;margin:0!important;border-radius:0!important;max-width:none!important;width:100vw!important;height:100vh!important;height:100dvh!important;top:0!important}'
     +'body.vb .vb-stage canvas{width:100%!important;height:100%!important}'
     +'body.vb .vb-stage #view,body.vb .vb-stage #v3{height:100%!important}'
     +'body.vb '+PX+',body.vb .vb-panel{display:none!important}'
     +'html body.vb.vbs '+PX+',body.vb.vbs .vb-panel{display:block!important;order:0!important;position:fixed!important;z-index:60!important;top:auto!important;bottom:0!important;left:0!important;right:0!important;max-height:62vh!important;overflow:auto!important;margin:0!important;border-radius:20px 20px 0 0!important;box-shadow:0 -20px 60px rgba(0,0,0,.45)!important;background:var(--card,var(--bg,#111))!important;padding:18px 16px calc(28px + env(safe-area-inset-bottom))!important;animation:vbUp .22s ease-out;width:auto!important;max-width:none!important}'
     +'@media(min-width:900px){html body.vb.vbs '+PX+',body.vb.vbs .vb-panel{top:12px!important;bottom:12px!important;left:auto!important;right:12px!important;width:400px!important;max-height:none!important;border-radius:18px!important;animation:vbIn .22s ease-out}}'
     +'@keyframes vbUp{from{transform:translateY(30px);opacity:0}}@keyframes vbIn{from{transform:translateX(30px);opacity:0}}'
     +'.vb-x,.vb-set{display:none}body.vb .vb-x{display:grid}body.vb .vb-set{display:grid;left:52px}'
     +'@keyframes vbFade{from{opacity:0}}body.vb .vb-stage.vb-fade{animation:vbFade .28s ease-out}'
     +'.vb-close{display:none}body.vb.vbs .vb-close{display:block;position:sticky;top:-10px;margin:-6px 0 10px auto;z-index:2;border:1px solid rgba(127,127,127,.4);background:var(--card,#111);color:inherit;border-radius:99px;padding:7px 14px;font:600 13px system-ui;cursor:pointer}';
    /* Vollbild-Knopf darf weder den Hinweis unten noch Schalter in der Leiste verdecken (Handy) */
    css.textContent+='@media(max-width:700px){.vb-stage .hint,.hint{left:54px!important;right:10px!important;transform:none!important;white-space:normal!important;text-align:center;width:auto!important}}.v3bar{padding-left:52px}';
    if(OBEN)css.textContent+='.vb-btn{top:10px;bottom:auto}';document.head.appendChild(css);
    if(getComputedStyle(stage).position==='static')stage.style.position='relative';
    var ico={auf:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',zu:'<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',set:'<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'};
    var b=document.createElement('button');b.className='vb-btn';b.type='button';b.title='Vollbild';b.setAttribute('aria-label','Vollbild');b.innerHTML=ico.auf;stage.appendChild(b);
    var s=document.createElement('button');s.className='vb-btn vb-set';s.type='button';s.setAttribute('aria-label','Einstellungen');s.innerHTML=ico.set;if(!inApp)stage.appendChild(s);
    var c=document.createElement('button');c.className='vb-close';c.type='button';c.textContent='Fertig';panel.insertBefore(c,panel.firstChild);
    var home=document.createComment('vb'),an=false;
    function melde(){try{window.parent.postMessage({pofVollbild:an},'*')}catch(e){}}
    /* weich: kurz einblenden statt hart umzuspringen (beim Laden und beim Umschalten) */
    function blende(){stage.classList.remove('vb-fade');void stage.offsetWidth;stage.classList.add('vb-fade');setTimeout(function(){stage.classList.remove('vb-fade')},400)}
    function setze(on,still){if(on===an)return;an=on;
      if(on){stage.parentNode.insertBefore(home,stage);document.body.appendChild(stage);stage.classList.add('vb-stage');panel.classList.add('vb-panel');document.body.classList.add('vb');blende()}
      else{document.body.classList.remove('vb','vbs');home.parentNode&&home.parentNode.insertBefore(stage,home);home.remove();stage.classList.remove('vb-stage')}
      b.innerHTML=on?ico.zu:ico.auf;b.title=on?'Vollbild beenden':'Vollbild';try{localStorage.setItem('pofVollbild_'+location.pathname,on?'1':'0')}catch(e){}
      melde();dispatchEvent(new Event('resize'));setTimeout(function(){dispatchEvent(new Event('resize'))},30);setTimeout(function(){dispatchEvent(new Event('resize'))},300)}
    function einst(x){if(!an)return;var on=x==null?!document.body.classList.contains('vbs'):x;document.body.classList.toggle('vbs',on);if(on)panel.scrollTop=0;setTimeout(function(){dispatchEvent(new Event('resize'))},30)}
    /* Zurück in der App geht einen Schritt: Einstellungen zu, dann aus dem Vollbild. Ging das Werkzeug schon groß auf (gemerkt vom letzten Mal), führt Zurück gleich hinaus. */
    var eigene=window.pofEbeneZu,selbst=false;window.pofEbeneZu=function(){if(eigene&&eigene())return true;if(an&&document.body.classList.contains('vbs')){einst(false);return true}if(!an||!selbst)return false;selbst=false;setze(false);return true};
    b.onclick=function(){selbst=!an;setze(!an)};s.onclick=function(){einst()};c.onclick=function(){einst(false)};
    addEventListener('message',function(e){var d=e.data||{};if(d.pofEinst)einst();if(d.pofVollbildAus)setze(false)});
    addEventListener('keydown',function(e){if(e.key==='Escape'&&an){if(document.body.classList.contains('vbs'))einst(false);else setze(false)}});
    addEventListener('pagehide',function(){if(an)try{window.parent.postMessage({pofVollbild:false},'*')}catch(e){}});
    /* Gespeichertes Vollbild sofort herstellen (vorher kam es 400 ms später – man sah erst die normale Seite, dann den Sprung).
       Seiten können im <head> html.vb-pre setzen, dann ist bis hierher gar nichts zu sehen. */
    try{if(localStorage.getItem('pofVollbild_'+location.pathname)==='1')setze(true)}catch(e){}
    document.documentElement.classList.remove('vb-pre');
  }
  function frei(){document.documentElement.classList.remove('vb-pre')}
  setTimeout(frei,3000);
  /* Sofort starten, wenn Bühne und Panel schon im DOM stehen (Script steht am Ende von <body>). DOMContentLoaded kommt erst,
     wenn auch die three.js-Module aus dem CDN geladen sind – das war der späte Sprung ins Vollbild. */
  if(document.readyState!=='loading'||(document.querySelector(SEL)&&document.querySelector(PSEL)))start();else document.addEventListener('DOMContentLoaded',start);
})();
