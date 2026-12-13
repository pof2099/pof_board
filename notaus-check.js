/* pof Not-Aus: Ist er ausgelöst, zeigt diese Seite nichts mehr und vergisst alles, was im Browser gespeichert ist. */
(function(){
  var U='https://bvsjsqdebwnfdqietxbd.supabase.co/functions/v1/notaus?op=aktiv';
  function leeren(){try{localStorage.clear();sessionStorage.clear()}catch(e){}
    try{caches&&caches.keys().then(function(k){k.forEach(function(x){caches.delete(x)})})}catch(e){}
    try{navigator.serviceWorker&&navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister()})})}catch(e){}
    try{indexedDB&&indexedDB.databases&&indexedDB.databases().then(function(d){d.forEach(function(x){indexedDB.deleteDatabase(x.name)})})}catch(e){}
    document.documentElement.innerHTML='<head><meta name="viewport" content="width=device-width,initial-scale=1"><title> </title></head><body style="margin:0;background:#fff"></body>'}
  window.pofNotausLeeren=leeren;
  function pruef(){fetch(U,{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){if(j&&j.aktiv)leeren()}).catch(function(){})}
  pruef();setInterval(pruef,5*60e3);
})();
