/* Teilen: jedes Maker-Werkzeug bekommt einen Link mit dem aktuellen Entwurf.
   Wer den Link öffnet, landet direkt in diesem Werkzeug (ohne Anmeldung, ohne Chat oder Board)
   und kann den Entwurf weiterbearbeiten. Muss VOR dem Werkzeug-Code geladen werden. */
(function () {
  var KEYS = { 'giesskanne.html': 'pofGiesskanne', 'schalter.html': 'pofSchalter', 'vasen.html': 'pofVase3', 'stapel.html': 'pofStapel', 'feuerzeug.html': 'pofFz', 'pinnwand.html': 'pofPinnwandEntwurf', 'desk.html': 'pofDesk' };
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  var KEY = KEYS[page];
  if (!KEY) return;
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  // 1) Geteilten Entwurf übernehmen
  var m = location.hash.match(/[#&]s=([A-Za-z0-9_-]+)/);
  if (m) {
    try { var j = b64d(m[1]); JSON.parse(j); localStorage.setItem(KEY, j); } catch (e) {}
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  var gast = (function () { try { return window.parent === window; } catch (e) { return false; } })();
  // 2) Knopf
  function knopf() {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'pofTeilen'; b.setAttribute('aria-label', 'Diesen Entwurf teilen');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>Teilen</span>';
    var st = document.createElement('style');
    st.textContent = '#pofTeilen{position:fixed;z-index:60;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:var(--r-pill,8px);border:1px solid var(--line2,#353535);background:var(--card,#161616);color:var(--ink,#f2f2ef);font:500 13px var(--ui,system-ui),sans-serif;cursor:pointer}'
      + '#pofTeilen.inline{position:static;display:inline-flex;vertical-align:middle;margin-left:10px;height:26px;padding:0 10px;font-size:12px;background:transparent;color:inherit;border-color:var(--line2,rgba(128,128,128,.4))}#pofTeilen.inline svg{width:13px;height:13px}@media(max-width:760px){#pofTeilen.inline{height:36px}}@media(hover:hover) and (pointer:fine){#pofTeilen:hover{border-color:var(--ink2)}}'
      + ''
      + '#pofTeilenT{position:fixed;z-index:61;left:12px;top:calc(60px + env(safe-area-inset-top));max-width:min(360px,calc(100vw - 24px));background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-radius:var(--r-frame,3px);padding:10px 12px;font:13px/1.4 var(--ui,system-ui),sans-serif}'
      + '#pofTeilenT[hidden]{display:none}'
      + '.pofGastBand{position:fixed;z-index:59;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);font:12px var(--ui,system-ui),sans-serif;padding:6px 12px;border-radius:var(--r-frame,3px)}';
    document.head.appendChild(st);
    var t = document.createElement('div'); t.id = 'pofTeilenT'; t.hidden = true;
    var h = document.querySelector('#panel h1, .panel h1, aside h1, h1');
    if (h) { b.className = 'inline'; h.appendChild(b); } else document.body.appendChild(b);
    document.body.appendChild(t);
    if (gast && m) { var g = document.createElement('div'); g.className = 'pofGastBand'; g.textContent = 'Geteilt von pof · du kannst alles ausprobieren'; document.body.appendChild(g); setTimeout(function () { g.remove(); }, 6000); }
    b.onclick = async function () {
      var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
      var url = location.origin + location.pathname + (raw ? '#s=' + b64e(raw) : '');
      var titel = (document.title || 'pof Maker').replace(/\s*\|.*$/, '');
      var ok = false;
      if (navigator.share) { try { await navigator.share({ title: titel, text: 'Schau mal, gebaut im pof Maker Space:', url: url }); ok = true; } catch (e) { if (e && e.name === 'AbortError') return; } }
      if (!ok) { try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {} }
      t.textContent = ok ? 'Link kopiert. Wer ihn öffnet, sieht nur dieses Werkzeug mit deinem Entwurf und kann selbst weiterbauen.' : url;
      t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, ok ? 4000 : 15000);
    };
  }
  // 3) Gäste (Link von außen): eigene Version an pof zurückschicken
  function zurueck() {
    if (!gast) return;
    var WZ = { 'giesskanne.html': 'giesskanne', 'schalter.html': 'schalter', 'vasen.html': 'vasen', 'stapel.html': 'stapel', 'feuerzeug.html': 'feuerzeug', 'pinnwand.html': 'pinnwand', 'desk.html': 'desk' }[page];
    var s = document.createElement('button'); s.type = 'button'; s.id = 'pofSenden'; s.textContent = 'An pof senden';
    var st = document.createElement('style'); st.textContent = '#pofSenden{position:fixed;z-index:60;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));height:38px;padding:0 16px;border-radius:var(--r-pill,8px);border:1px solid var(--ink,#f2f2ef);background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);font:600 14px var(--ui,system-ui),sans-serif;cursor:pointer}@media(min-width:761px){#pofSenden{background:#121212;color:#f4f4f1;border-color:#121212}}@media(max-width:700px){#panel{padding-bottom:76px!important}}';
    document.head.appendChild(st); document.body.appendChild(s);
    s.onclick = async function () {
      var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
      if (!raw) { alert('Noch nichts zum Senden – bau erst etwas.'); return; }
      var name = prompt('Dein Name (damit pof weiß, von wem es ist):', '') ; if (name === null) return;
      s.disabled = true; s.textContent = 'Sende …';
      try {
        var r = await fetch('https://bvsjsqdebwnfdqietxbd.supabase.co/rest/v1/rpc/maker_senden', { method: 'POST', headers: { 'apikey': 'sb_publishable_Ni3cuJH-V8UmzQKZoGkfFw_9uvDAm-L', 'content-type': 'application/json' }, body: JSON.stringify({ werkzeug: WZ, name: name, daten: JSON.parse(raw) }) });
        var j = await r.json(); s.textContent = j && j.ok ? 'Gesendet ✓' : (j && j.grund === 'zu_gross' ? 'Zu groß zum Senden' : 'Ging nicht, später nochmal');
      } catch (e) { s.textContent = 'Ging nicht, später nochmal'; }
      setTimeout(function () { s.disabled = false; s.textContent = 'An pof senden'; }, 4000);
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zurueck); else zurueck();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', knopf); else knopf();
})();
