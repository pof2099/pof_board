/* Gemeinsames Design-System (pof.css) auf jeder Unterseite, vor allen anderen Stilen */
(function(){try{var s=document.currentScript&&document.currentScript.src;if(!s||document.querySelector('link[data-pof-css]'))return;var l=document.createElement('link');l.rel='stylesheet';l.href=s.replace(/theme\.js.*$/,'')+'pof.css';l.setAttribute('data-pof-css','');var h=document.head||document.documentElement;h.insertBefore(l,h.firstChild)}catch(e){}})();
/* Hell/Dunkel auch in den Unterseiten (Maker Space, Profil, Vorschläge …): gleiche Einstellung wie die App. */
(function(){
  var d=document.documentElement;
  function get(k,v){try{return localStorage.getItem(k)||v}catch(e){return v}}
  var mq=window.matchMedia&&matchMedia('(prefers-color-scheme: light)');
  var css=':root{--s1:8px;--s2:16px;--s3:24px;--s4:32px;--r-card:3px;--h1:22px;--h2:16px}'
   +'html[data-theme=light] .ok:not(button):not(.btn){color:var(--green)}html[data-theme=light] .hconn b{color:var(--red)}html[data-theme=light] #printer button:not(.on){color:var(--mute)}'
   +'html[data-theme=light]{color-scheme:light;--bg:#f4f4f1;--panel:#ffffff;--line:#dedcd6;--line2:#c9c7c0;--ink:#121212;--ink2:#3a3a37;--mute:#6c6b66;--faint:#77746c;--card:#ffffff;--card2:#fafaf8}'
   +'html[data-theme=light],html[data-theme=light] body{background:var(--bg)!important;color:var(--ink)}'
   +'html.os-windows *{scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.45) transparent}html.os-windows body{font-family:"Geist","Segoe UI Variable","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased}html.os-windows ::-webkit-scrollbar{width:8px;height:8px}html.os-windows ::-webkit-scrollbar-thumb{background:rgba(128,128,128,.45);border-radius:8px}html.os-windows ::-webkit-scrollbar-track{background:transparent}'
   +'html[data-theme=light] .row button.y,html[data-theme=light] button.y,html[data-theme=light] .send,html[data-theme=light] .sugg button,html[data-theme=light] .fl button.on,html[data-theme=light] .act button.y,html[data-theme=light] .pre button.on{background:var(--ink)!important;color:var(--bg)!important;border-color:var(--ink)!important}'
   +'html[data-theme=light] input,html[data-theme=light] textarea,html[data-theme=light] select{background:var(--card);color:var(--ink);border-color:var(--line2)}'
   +'html[data-theme=light] .card,html[data-theme=light] .st,html[data-theme=light] .v,html[data-theme=light] .u,html[data-theme=light] .more,html[data-theme=light] .soon,html[data-theme=light] .dk,html[data-theme=light] .seg{background:var(--card)}'
   +'html[data-theme=light] .seg button.on{border-color:var(--ink)!important}html[data-theme=light] #panel{background:var(--panel)}html[data-theme=light] .add button,html[data-theme=light] .pre button{background:var(--card2);color:var(--ink)}'
   +'html[data-theme=light] .row.on{background:var(--card2)}html[data-theme=light] .add button svg{stroke:var(--ink2)}html[data-theme=light] .dk-z b{color:var(--ink)}html[data-theme=light] .sw button.on{border-color:var(--ink)}';
  /* Weicher Übergang oben beim Scrollen (Handy): Text läuft sanft aus statt hart in die Kante */
  css+='html::before{content:"";position:fixed;left:0;right:0;top:0;height:calc(env(safe-area-inset-top) + 34px);z-index:900;pointer-events:none;background:linear-gradient(to bottom,#0a0a0a 0,#0a0a0a env(safe-area-inset-top),rgba(10,10,10,.72) calc(env(safe-area-inset-top) + 12px),rgba(10,10,10,0) 100%)}'
   +'html[data-theme=light]::before{background:linear-gradient(to bottom,#f4f4f1 0,#f4f4f1 env(safe-area-inset-top),rgba(244,244,241,.72) calc(env(safe-area-inset-top) + 12px),rgba(244,244,241,0) 100%)}'
   +'@media(min-width:761px){html::before{display:none}}';
  css+='html.pof-ruhig *,html.pof-ruhig *::before,html.pof-ruhig *::after{animation-duration:1ms!important;animation-delay:0s!important;transition-duration:1ms!important;transition-delay:0s!important;scroll-behavior:auto!important}';
  /* Handy: Tippflächen nicht kleiner als ein Finger (Klicktest 14.12.) */
  css+='@media(max-width:700px){.seg button,.chip,.c,.btn,button.y{min-height:36px}input[type=checkbox]{min-width:20px;min-height:20px}a[target=_blank]{display:inline-block;padding:6px 0}}';
  var st=document.createElement('style');st.id='pofThemeSub';st.textContent=css;(document.head||d).appendChild(st);
  function apply(){var t=get('pofTheme','auto');var light=t==='hell'||(t==='auto'&&mq&&mq.matches);d.setAttribute('data-theme',light?'light':'dark');d.classList.toggle('pof-ruhig',get('pofBewegung','')==='ruhig');
    var g=parseFloat(get('pofGroesse','1'))||1,erbt=1;try{if(window.parent!==window){window.frameElement.getBoundingClientRect();erbt=devicePixelRatio/window.parent.devicePixelRatio}}catch(e){}
    d.style.zoom=g===1||Math.abs(erbt-g)<.02?'':String(g)}
  apply();if(mq&&mq.addEventListener)mq.addEventListener('change',apply);
  addEventListener('storage',function(e){if(e.key==='pofTheme'||e.key==='pofGroesse')apply()});
  window.pofTheme={apply:apply};
})();
/* Fettstift (fettstift.js): Schlinge um das, was pof braucht */
(function(){try{var s=document.currentScript&&document.currentScript.src;if(!s||window.pofFettstift)return;var h=document.createElement('script');h.src=s.replace(/theme\.js.*$/,'fettstift.js');document.head.appendChild(h)}catch(e){}})();
/* Handgezeichneter Stil (hand.js) für alle App-Unterseiten */
(function(){try{var s=document.currentScript&&document.currentScript.src;if(!s)return;var h=document.createElement('script');h.src=s.replace(/theme\.js.*$/,'hand.js');document.head.appendChild(h)}catch(e){}})();

/* Geteilte Seiten (außer Shop): Einladung zum Installieren der App */
(function(){try{if(window.top!==window||/\/store\//.test(location.pathname))return;var src=(document.currentScript&&document.currentScript.src)||'';if(!src)return;var sc=document.createElement('script');sc.src=src.replace(/theme\.js.*$/,'install.js');sc.defer=true;document.head.appendChild(sc)}catch(e){}})();

(function(){try{var u=navigator.userAgent;if(/Windows/.test(u))document.documentElement.classList.add('os-windows');else if(/Android/.test(u))document.documentElement.classList.add('os-android')}catch(e){}})();
(function(){try{var sc=document.createElement('script');sc.src=(document.currentScript&&document.currentScript.src||'').replace(/theme\.js.*$/,'')+'tasten.js';document.head.appendChild(sc)}catch(e){}})();
