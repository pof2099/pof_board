/* pof: neue Version automatisch laden, ohne Strg+R.
   Prüft jede Minute (und beim Zurückkehren in die App), ob eine neue Version online ist.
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
  function tryReload(){if(!pending)return;if(busy()){setTimeout(tryReload,10000);return}
    toast();setTimeout(function(){location.reload()},1200)}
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
  check();setInterval(check,60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
})();
