/* pof Board installieren: Wer einen Link aus der App öffnet (Einladung, geteilte Seite, Maker Space …), bekommt sofort ein Fenster,
   um die App mit einem Tipp auf Handy oder Mac zu holen. Browser erlauben kein Installieren ohne Tipp – deshalb ein großer Knopf
   (Android, Chrome, Edge: echte Installation) bzw. zwei klare Schritte (iPhone/iPad Safari, Mac Safari). */
/* Gerät erkennen: iPhone, iPad, Android, Mac, Windows … – Klasse am <html> für Anpassungen, Installationen werden gemeldet */
(function () {
  var ua = navigator.userAgent, p = 'andere';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) p = 'ipados'; else if (/iPhone|iPod/.test(ua)) p = 'ios';
  else if (/Android/.test(ua)) p = 'android'; else if (/CrOS/.test(ua)) p = 'chromeos'; else if (/Windows/.test(ua)) p = 'windows'; else if (/Macintosh/.test(ua)) p = 'mac'; else if (/Linux/.test(ua)) p = 'linux';
  var br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  window.pofGeraet = { plattform: p, browser: br }; try { document.documentElement.classList.add('os-' + p) } catch (e) {}
  function melden(art) {
    try {
      var id = localStorage.getItem('pofGeraetId'); if (!id) { id = 'g' + Math.random().toString(36).slice(2, 12); localStorage.setItem('pofGeraetId', id) }
      if (localStorage.getItem('pofGemeldet_' + art)) return; localStorage.setItem('pofGemeldet_' + art, '1');
      var wer = localStorage.getItem('pof_name') || (localStorage.getItem('pof_key') ? 'pof' : '');
      fetch('https://bvsjsqdebwnfdqietxbd.supabase.co/functions/v1/geraet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: id, plattform: p, browser: br, art: art, wer: wer }) }).catch(function () {});
    } catch (e) {}
  }
  addEventListener('appinstalled', function () { melden('installiert') });
  if (window.top === window && (matchMedia('(display-mode: standalone)').matches || navigator.standalone || window.pofNative)) setTimeout(function () { melden('geoeffnet') }, 3000);
})();
(function () {
  if (window.top !== window) return;                                         // nicht in der App selbst (Rahmen)
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone || /[?&]app=1/.test(location.search) || window.pofNative) return;
  var root = (document.currentScript && document.currentScript.src || '').replace(/install\.js.*$/, '') || '/';
  if (!document.querySelector('link[rel=manifest]')) { var l = document.createElement('link'); l.rel = 'manifest'; l.href = root + 'manifest.webmanifest'; document.head.appendChild(l); }
  if (!document.querySelector('link[rel=apple-touch-icon]')) { var a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = root + 'icon-192-v3.png'; document.head.appendChild(a); }
  var K = 'pofInstallZu', zu = 0; try { zu = +localStorage.getItem(K) || 0 } catch (e) {}
  var vonLink = /einladung=|[?&#](s|share|teilen|t|id)=/.test(location.href) || (document.referrer && document.referrer.indexOf(location.host) < 0) || !localStorage.getItem('pof_key');
  if (!vonLink || Date.now() - zu < 3 * 864e5) return;                       // nach „Später“ 3 Tage Ruhe
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
      mac = /Macintosh/.test(ua) && !ios, safari = /Safari/.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|Edg\//.test(ua), deferred = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; var b = document.getElementById('pofInstGo'); if (b) { b.hidden = false; b.textContent = 'Jetzt installieren' } });
  function schritte() {
    if (ios && safari) return '<ol><li>Unten auf <b>Teilen</b> tippen <span class="pi-ic">⬆︎</span></li><li><b>„Zum Home-Bildschirm“</b> wählen – fertig.</li></ol>';
    if (ios) return '<ol><li>Diesen Link in <b>Safari</b> öffnen (oben „Öffnen in Safari“).</li><li>Teilen <span class="pi-ic">⬆︎</span> → <b>„Zum Home-Bildschirm“</b>.</li></ol>';
    if (mac && safari) return '<ol><li>Oben im Menü <b>Ablage → „Zum Dock hinzufügen …“</b></li><li>Die App liegt dann im Dock und unter Programme.</li></ol>';
    if (/Windows/.test(ua) && !deferred) return '<ol><li>In Edge oder Chrome oben rechts auf <b>⋯</b> tippen.</li><li><b>„Apps → Diese Website als App installieren“</b> – sie liegt dann im Startmenü und in der Taskleiste.</li></ol>';
    if (/Android/.test(ua) && /Firefox/.test(ua)) return '<ol><li>Menü <b>⋮</b> öffnen.</li><li><b>„Installieren“</b> bzw. „Zum Startbildschirm hinzufügen“.</li></ol>';
    return '<p class="pi-s">Ein Tipp – die App landet auf deinem Startbildschirm bzw. im Dock und öffnet ohne Browser.</p>';
  }
  function zeig() {
    if (document.getElementById('pofInst')) return;
    var d = document.createElement('div'); d.id = 'pofInst'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'pof Board installieren');
    d.innerHTML = '<div class="pi-c"><img src="' + root + 'icon-192-v3.png" alt="" class="pi-i"><h3>pof Board als App</h3><p class="pi-s">Du wurdest in pof Board eingeladen. Als App geht alles schneller, mit Mitteilungen und ohne Browserleiste.</p>' + schritte() +
      '<button id="pofInstGo" class="pi-go"' + (deferred || (!ios && !safari) ? '' : ' hidden') + '>Jetzt installieren</button><button class="pi-sp">Später – im Browser weiter</button></div>';
    document.body.appendChild(d);
    d.querySelector('.pi-sp').onclick = function () { try { localStorage.setItem(K, String(Date.now())) } catch (e) {} d.remove() };
    d.querySelector('#pofInstGo').onclick = async function () {
      if (deferred) { deferred.prompt(); var r = await deferred.userChoice; deferred = null; if (r && r.outcome === 'accepted') d.remove(); return }
      this.textContent = 'Im Browser-Menü: „App installieren“'; this.disabled = true;
    };
  }
  var css = '#pofInst{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:14px;font:15px/1.5 -apple-system,system-ui,sans-serif}@media(min-width:700px){#pofInst{align-items:center}}' +
    '#pofInst .pi-c{width:min(420px,100%);background:#141414;color:#f2efe9;border:1px solid #2b2b2b;border-radius:22px;padding:22px 20px calc(18px + env(safe-area-inset-bottom));text-align:center;animation:piIn .3s ease}@keyframes piIn{from{transform:translateY(24px);opacity:0}}' +
    '#pofInst .pi-i{width:64px;height:64px;border-radius:15px}#pofInst h3{margin:10px 0 4px;font-size:20px}#pofInst .pi-s{color:#a8a39a;margin:0 0 10px}#pofInst ol{text-align:left;margin:8px auto 14px;padding-left:22px;max-width:320px}#pofInst li{margin:6px 0}#pofInst .pi-ic{display:inline-block;border:1px solid #444;border-radius:6px;padding:0 6px}' +
    '#pofInst button{display:block;width:100%;border-radius:99px;padding:12px;font:600 15px -apple-system,system-ui,sans-serif;cursor:pointer;margin-top:8px}#pofInst .pi-go{background:#fff;color:#000;border:0}#pofInst .pi-sp{background:none;color:#a8a39a;border:1px solid #333}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function los() { setTimeout(zeig, 900) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
  window.pofInstallZeigen = function () { try { localStorage.removeItem(K) } catch (e) {} zeig() };
})();
