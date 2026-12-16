/* Regal: jedes Maker-Werkzeug merkt sich, was du zuletzt gebaut hast (Bild + Entwurf), und mit „Ins Regal“
   legst du einen Entwurf dauerhaft in deine Sammlung. Die Maker-Space-Übersicht zeigt beides.
   Muss VOR dem Werkzeug-Code geladen werden (damit das 3D-Bild abfotografiert werden kann). */
(function () {
  var KEYS = { 'giesskanne.html': ['giesskanne', 'pofGiesskanne', 'Gießkanne'], 'schalter.html': ['schalter', 'pofSchalter', 'Schalter-Abdeckung'], 'vasen.html': ['vasen', 'pofVase3', 'Vase'], 'stapel.html': ['stapel', 'pofStapel', 'Stapel'], 'feuerzeug.html': ['feuerzeug', 'pofFz', 'Feuerzeug-Hülle'], 'pinnwand.html': ['pinnwand', 'pofPinnwandEntwurf', 'Pinnwand'], 'desk.html': ['desk', 'pofDesk', 'Desk Organizer'] };
  var page = (location.pathname.split('/').pop() || '').toLowerCase(), K = KEYS[page];
  if (!K) return;
  // 3D-Bild behalten, damit es sich abfotografieren lässt
  var gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, o) { if (/webgl/.test(t)) { o = Object.assign({}, o || {}, { preserveDrawingBuffer: true }); } return gc.call(this, t, o); };
  var P = null; try { if (window.parent !== window && window.parent.claude) P = window.parent; } catch (e) {}
  function foto(w) {
    var c = document.querySelector('#stage canvas') || document.querySelector('canvas'); if (!c || !c.width) return null;
    w = w || 480; var h = Math.round(w * c.height / c.width), k = document.createElement('canvas'); k.width = w; k.height = h;
    try { k.getContext('2d').drawImage(c, 0, 0, w, h); return k; } catch (e) { return null; }
  }
  function stand() { try { return localStorage.getItem(K[1]); } catch (e) { return null; } }
  async function hoch(k) { if (!P) return null; try { var b = await new Promise(function (r) { k.toBlob(r, 'image/jpeg', .84); }); var a = await P.claude.use('assets'); var r = await a.upload(new File([b], 'regal.jpg', { type: 'image/jpeg' })); return r && r.id; } catch (e) { return null; } }
  // Welche Umgebung ist gerade an? (White Cube = nur das Objekt)
  function umg() { var b = document.querySelector('.kx-bar:not(.kx-d) button.on'); return b ? b.dataset.k : 'cube'; }
  function sauber() { return window.pofOhneUmgebung ? window.pofOhneUmgebung(function () { return foto(520); }) : Promise.resolve(foto(520)); }
  var fotoModus = /[#&]foto=/.test(location.hash);
  // Zuletzt gebaut: nur Bilder OHNE Umgebung (für die Vorschau im Maker Space). Im White Cube alle 30 s und beim Verlassen,
  // in einer Umgebung kurz vor dem Umschalten bzw. beim Zurück-Knopf (dann kurz ohne Umgebung abfotografiert).
  var letzterStand = null, letzteZeit = 0;
  async function merkLetzte(sofort, k0) {
    if (fotoModus) return; var s = stand(); if (!s || (s === letzterStand && !k0)) return;
    var k = k0 || (umg() === 'cube' ? foto(360) : null); if (!k) return;
    letzterStand = s; var L = {}; try { L = JSON.parse(localStorage.getItem('pofMakerLetzte') || '{}'); } catch (e) {}
    L[K[0]] = { bild: k.toDataURL('image/jpeg', .8), ts: Date.now(), rein: 1 }; try { localStorage.setItem('pofMakerLetzte', JSON.stringify(L)); } catch (e) {}
    if (P && (sofort || Date.now() - letzteZeit > 120000)) { letzteZeit = Date.now(); var id = await hoch(k);
      if (id) try { var db = await P.claude.use('db'), d = await db.doc('maker/letzte').get(), D = d.exists ? d.data() : {}; D[K[0]] = { bild: id, ts: Date.now(), rein: 1, daten: s.length < 20000 ? s : null }; await db.doc('maker/letzte').set(D); } catch (e) {} }
  }
  addEventListener('pagehide', function () { merkLetzte(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) merkLetzte(true); });
  setInterval(function () { merkLetzte(false); }, 30000);
  setTimeout(function () { letzterStand = null; merkLetzte(false); }, 6000);
  // Umgebung umschalten: vorher noch schnell das saubere Bild merken; zurück im White Cube gleich neu
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.kx-bar [data-k]'); if (!b) return;
    if (umg() === 'cube' && b.dataset.k !== 'cube') { letzterStand = null; merkLetzte(false); } else if (b.dataset.k === 'cube') setTimeout(function () { letzterStand = null; merkLetzte(false); }, 400); }, true);
  // Zurück zum Maker Space aus einer Umgebung: erst ohne Umgebung fotografieren, dann gehen
  document.addEventListener('click', async function (e) { var a = e.target.closest && e.target.closest('a[href="./"],a[href="index.html"]'); if (!a || fotoModus || umg() === 'cube' || !stand() || !window.pofOhneUmgebung) return;
    e.preventDefault(); var k = null; try { k = await Promise.race([sauber(), new Promise(function (r) { setTimeout(r, 1500); })]); } catch (x) {}
    if (k) { letzterStand = null; await Promise.race([merkLetzte(true, k), new Promise(function (r) { setTimeout(r, 2500); })]); } location.href = a.href; }, true);
  // Gemeinsamer Weg ins Regal (auch für Varianten und Werkzeuge)
  async function insRegal(name, daten, k) {
    var e = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), wz: K[0], rein: 1, name: String(name).slice(0, 60), ts: Date.now(), daten: daten && daten.length < 20000 ? daten : null };
    var R = []; try { R = JSON.parse(localStorage.getItem('pofRegal') || '[]'); } catch (x) {}
    var id = await hoch(k); if (id) e.bild = id; else e.bildUrl = k.toDataURL('image/jpeg', .8);
    R.unshift(Object.assign({}, e)); try { localStorage.setItem('pofRegal', JSON.stringify(R.slice(0, 40))); } catch (x) { R.forEach(function (r, i) { if (i > 8) delete r.bildUrl; }); try { localStorage.setItem('pofRegal', JSON.stringify(R.slice(0, 40))); } catch (y) {} }
    if (P) try { var db = await P.claude.use('db'), d = await db.doc('maker/regal').get(), L = (d.exists && d.data().list) || []; delete e.bildUrl; L.unshift(e); await db.doc('maker/regal').set({ list: L.slice(0, 120), ts: Date.now() }); } catch (x) {}
    return e;
  }
  window.pofRegalAdd = async function (name, daten) { var k = await sauber(); if (!k) return null; return insRegal(name, daten, k); };
  window.pofFoto = foto;
  // Ins Regal
  function knopf() {
    var b = document.createElement('button'); b.type = 'button'; b.id = 'pofRegalB'; b.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20h16M4 12h16M4 4h16M7 4v16M17 4v16"/></svg><span>Ins Regal</span>';
    var st = document.createElement('style'); st.textContent = '#pofRegalB{display:inline-flex;align-items:center;gap:5px;vertical-align:middle;margin-left:8px;height:26px;padding:0 10px;font:500 12px var(--ui),system-ui,sans-serif;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.4);border-radius:99px;cursor:pointer}#pofRegalB.ok{background:#3fd68a;color:#022;border-color:#3fd68a}';
    document.head.appendChild(st);
    var h = document.querySelector('#panel h1, aside h1, h1'); if (h) h.appendChild(b); else return;
    var f = document.createElement('button'); f.type = 'button'; f.id = 'pofFotoB'; f.innerHTML = '<svg class="pi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>Fotos für Etsy</span>'; f.style.cssText = 'display:inline-flex;align-items:center;vertical-align:middle;margin-left:8px;height:26px;padding:0 10px;font:500 12px var(--ui),system-ui,sans-serif;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.4);border-radius:99px;cursor:pointer';
    h.appendChild(f); f.onclick = async function () { if (!window.pofFotoStudio) { f.lastChild.textContent = 'Geht hier nicht'; return; } f.disabled = true; f.lastChild.textContent = 'Fotografiere …'; try { var n = await window.pofFotoStudio(); f.lastChild.textContent = n + ' Fotos fertig'; } catch (e) { f.firstChild.textContent = 'Ging nicht'; } f.disabled = false; setTimeout(function () { f.lastChild.textContent = 'Fotos für Etsy'; }, 2500); };
    var mk = function (id, txt) { var x = document.createElement('button'); x.type = 'button'; x.id = id; x.innerHTML = '<span>' + txt + '</span>'; x.style.cssText = f.style.cssText; h.appendChild(x); return x; };
    var rl = mk('pofReelB', 'Reel');
    rl.onclick = async function () { if (!window.pofReel) { rl.firstChild.textContent = 'Geht hier nicht'; return; } rl.disabled = true; try { await window.pofReel(function (p) { rl.firstChild.textContent = 'Filme … ' + Math.round(p * 100) + ' %'; }); rl.firstChild.textContent = 'Reel fertig'; } catch (e) { rl.firstChild.textContent = 'Video geht in diesem Browser nicht'; } rl.disabled = false; setTimeout(function () { rl.firstChild.textContent = 'Reel'; }, 2600); };
    var au = mk('pofAuftragB', '+ Als Auftrag');
    au.onclick = async function () {
      var sch = window.pofSchaetzung || {}; var name = prompt('Auftrag (z. B. Etsy-Bestellnummer oder Name):', K[2] + (sch.g ? ' · ' + sch.g + ' g' : '')); if (name === null) return;
      var fv = null; try { var js = JSON.parse(stand() || '{}'); fv = js.fil !== undefined ? js.fil : (js.c || js.farbe); } catch (e) {} var rolle = window.pofRolleFuer && fv !== undefined && fv !== null ? window.pofRolleFuer(fv) : null;
      var a = { id: Date.now().toString(36), w: name || K[2], k: '', p: 0, fil: rolle ? rolle.id : '', g: sch.g || 0, min: sch.min || 0, dr: 'Bambu A1', bis: '', st: 'offen', at: Date.now(), wz: K[0], daten: (stand() || '').length < 20000 ? stand() : null };
      var D = { auf: [], lager: [] }; try { D = JSON.parse(localStorage.getItem('pofAuftraege') || 'null') || D; } catch (e) {}
      if (P) try { var db = await P.claude.use('db'), d = await db.doc('maker/auftraege').get(); if (d.exists) D = d.data(); D.auf = D.auf || []; D.lager = D.lager || []; D.auf.push(a); D.ts = Date.now(); await db.doc('maker/auftraege').set(D); } catch (e) { D.auf.push(a); } else D.auf.push(a);
      try { localStorage.setItem('pofAuftraege', JSON.stringify(D)); } catch (e) {}
      au.firstChild.textContent = 'In Aufträgen ✓'; setTimeout(function () { au.firstChild.textContent = '＋ Als Auftrag'; }, 2200);
    };
    b.onclick = async function () {
      var s = stand(), k = await sauber(); if (!s || !k) { b.lastChild.textContent = 'Noch nichts gebaut'; return; }
      var name = prompt('Name für dein Regal:', K[2] + ' ' + new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })); if (name === null) return;
      b.disabled = true; b.lastChild.textContent = 'Lege ins Regal …';
      await insRegal(name, s, k);
      b.disabled = false; b.classList.add('ok'); b.lastChild.textContent = 'Im Regal'; setTimeout(function () { b.classList.remove('ok'); b.lastChild.textContent = 'Ins Regal'; }, 2200);
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', knopf); else knopf();
  // Aus dem Regal öffnen: #r=<id> lädt den Entwurf
  var m = location.hash.match(/[#&]r=([A-Za-z0-9]+)/);
  // Neu fotografieren (aus dem Maker Space): #foto=<id> → Entwurf ist schon geladen, Bild ohne Umgebung machen, Eintrag ersetzen, zurück
  var fm = location.hash.match(/[#&]foto=([A-Za-z0-9]+)/);
  if (fm) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.35);color:#fff;font:600 16px var(--ui),system-ui,sans-serif;pointer-events:none'; ov.textContent = 'Fotografiere ohne Umgebung …';
    (function warte(n) { if (!document.body) { setTimeout(function () { warte(n); }, 100); return; } if (!ov.isConnected) document.body.appendChild(ov);
      if ((!window.pofOhneUmgebung || !foto(64)) && n < 40) { setTimeout(function () { warte(n + 1); }, 250); return; }
      setTimeout(async function () { var k = null; ov.style.visibility = 'hidden'; try { k = await sauber(); } catch (e) {} ov.style.visibility = ''; ov.textContent = 'Lege ins Regal …';
        if (k) { var id = await hoch(k), url = id ? null : k.toDataURL('image/jpeg', .8), upd = function (r) { if (r.id !== fm[1]) return r; r = Object.assign({}, r, { rein: 1, ts2: Date.now() }); if (id) { r.bild = id; delete r.bildUrl; } else { r.bildUrl = url; delete r.bild; } return r; };
          try { var R = JSON.parse(localStorage.getItem('pofRegal') || '[]'); localStorage.setItem('pofRegal', JSON.stringify(R.map(upd))); } catch (e) {}
          if (P) try { var db = await P.claude.use('db'), d = await db.doc('maker/regal').get(); if (d.exists) { var D = d.data(); D.list = (D.list || []).map(function (r) { r = upd(r); delete r.bildUrl; return r; }); D.ts = Date.now(); await db.doc('maker/regal').set(D); } } catch (e) {} }
        location.replace('./' + location.search); }, 1800); })(0); }
  if (m) { try { var R = JSON.parse(localStorage.getItem('pofRegal') || '[]'), x = R.find(function (r) { return r.id === m[1]; }); if (x && x.daten) localStorage.setItem(K[1], x.daten); } catch (e) {} try { history.replaceState(null, '', location.pathname); } catch (e) {} }
})();
