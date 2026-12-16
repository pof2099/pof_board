/* pof: neue Version automatisch laden, ohne Strg+R.
   Prüft jede Minute (und beim Zurückkehren in die App), ob eine neue Version online ist.
   Beim Öffnen auch, ob die geladene Fassung selbst schon alt ist (Handy, Zwischenspeicher).
   Geladen wird erst, wenn du gerade nichts tippst, zeichnest oder ein Buch offen hast. */
(function(){
  if(window.top!==window)return;                       // in eingebetteten Seiten lädt die App selbst neu
  var me=document.currentScript&&document.currentScript.src||location.href;
  var root=me.replace(/[^\/]*$/,'');                    // Ordner, in dem autoupdate.js liegt
  var last=null,pending=false,lastAct=Date.now();
  ['pointerdown','keydown','touchstart'].forEach(function(e){addEventListener(e,function(){lastAct=Date.now()},{passive:true,capture:true})});
  function busy(){
    var a=document.activeElement;
    if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable)&&a.value!==''&&a.type!=='range')return true;
    if(document.querySelector('.reader.on,.rann.on,.bnew.on,dialog[open]'))return true;
    if(Date.now()-lastAct<15000)return true;
    try{if(window.pofBusy&&window.pofBusy())return true}catch(e){}
    return false}
  function toast(){var t=document.createElement('div');t.textContent='Neue Version – wird geladen …';
    t.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:999999;background:#fff;color:#000;font:600 14px -apple-system,system-ui,sans-serif;padding:10px 16px;border-radius:99px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
    document.body.appendChild(t)}
  /* Nicht mehr rausschmeißen: Neu geladen wird nur, wenn die App im Hintergrund ist oder du 5 Minuten nichts machst
     und kein Bereich offen ist. Sonst erscheint unten ein kleiner Knopf – du entscheidest, wann. */
  function offen(){var f=document.getElementById('wovF');return !!(f&&f.offsetParent!==null&&f.src&&f.src!=='about:blank')}
  function pill(){if(document.getElementById('pofUpd'))return;var t=document.createElement('button');t.id='pofUpd';t.type='button';
    t.innerHTML='<b style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#c5452b;margin-right:8px;vertical-align:1px"></b>Claude hat etwas Neues gebaut – tippen, wenn du soweit bist';
    t.style.cssText='position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:999999;background:#fff;color:#000;border:0;font:600 13.5px -apple-system,system-ui,sans-serif;padding:10px 16px;border-radius:99px;box-shadow:0 8px 30px rgba(0,0,0,.35);cursor:pointer;max-width:calc(100vw - 24px)';
    t.onclick=function(){merken();location.reload()};document.body.appendChild(t)}
  function merken(){try{var f=document.getElementById('wovF');if(offen())sessionStorage.setItem('pofZurueck',JSON.stringify({web:f.src,at:Date.now()}))}catch(e){}}
  function tryReload(){if(!pending)return;
    if(document.hidden||(!offen()&&Date.now()-lastAct>300000&&!busy())){merken();location.reload();return}
    pill();setTimeout(tryReload,30000)}
  /* nach dem Neuladen: wieder dort öffnen, wo du warst */
  try{var z=JSON.parse(sessionStorage.getItem('pofZurueck')||'null');sessionStorage.removeItem('pofZurueck');if(z&&Date.now()-z.at<120000){var u=new URL(z.web);u.searchParams.delete('v');var rel=u.pathname.replace(/^.*?\/pof_board\//,'').replace(/^\//,'')+u.search+u.hash;
    var go=function(n){if(window.pofOpenWeb)window.pofOpenWeb(rel);else if(n<40)setTimeout(function(){go(n+1)},250)};setTimeout(function(){go(0)},600)}}catch(e){}
  /* Alter Stand beim Öffnen: Startet das Handy die App aus einem alten Zwischenspeicher, kennt der sw.js-Vergleich
     nur, was online ist, und merkt nichts. Darum die geladenen Versionen (versions.js der Seite) mit denen online
     vergleichen. Ist online ein Bereich neuer, sofort neu laden (höchstens einmal in 3 Minuten, nie beim Tippen). */
  var meine=window.POF_VERS||null;
  async function veraltet(){
    if(!meine)return false;
    try{
      var t=await (await fetch(root+'versions.js?t='+Date.now(),{cache:'no-store'})).text();
      var re=/(['"]?)([\w-]+)\1\s*:\s*\{\s*n\s*:\s*(['"])(?:(?!\3).)*\3\s*,\s*v\s*:\s*(\d+)/g,x;
      while((x=re.exec(t))){var a=meine[x[2]];if(!a||(+a.v||0)<+x[4])return true}
    }catch(e){}
    return false}
  function tippt(){var a=document.activeElement;return !!(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable)&&a.value!==''&&a.type!=='range')}
  async function sofort(){
    var k='pofAltNeu';try{if(Date.now()-(+sessionStorage.getItem(k)||0)<180000)return false;sessionStorage.setItem(k,String(Date.now()))}catch(e){}
    if(tippt()||offen())return false;
    toast();
    try{var r=await navigator.serviceWorker.getRegistration();if(r){await r.update();
      await new Promise(function(ok){var f=function(){ok()};navigator.serviceWorker.addEventListener('controllerchange',f,{once:true});setTimeout(ok,2500)})}}catch(e){}
    merken();location.reload();return true}
  async function standPruefen(){
    if(pending||!(await veraltet()))return;
    pending=true;if(!(await sofort()))tryReload()}
  async function check(){
    try{
      var t=await (await fetch(root+'sw.js?t='+Date.now(),{cache:'no-store'})).text();
      var m=t.match(/pof-board-v\d+/);if(!m)return;
      if(last===null){last=m[0];return}
      if(m[0]!==last&&!pending){pending=true;
        try{var r=await navigator.serviceWorker.getRegistration();r&&r.update()}catch(e){}
        tryReload()}
    }catch(e){}
  }
  check();standPruefen();setInterval(check,60000);setInterval(standPruefen,600000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden){check();standPruefen()}else if(pending){merken();setTimeout(function(){if(document.hidden)location.reload()},500)}});
})();
