/* pof-Kugel: schwebt überall mit (App, Boards, Unterseiten). Antippen = suchen oder sagen, in einem Feld: Treffer aus der App stehen sofort darunter
   (auch beim Sprechen), alles andere geht an Claude, genau an der Stelle, an der du gerade bist (offenes Board, Maker-Werkzeug, Seite).
   ⌘K öffnet dieselbe Karte zum Tippen. Ziehen = verschieben, rastet am linken oder rechten Rand ein. */
(function () {
  'use strict';
  if (window.__pofOrb) return; window.__pofOrb = 1;
  var D = document, B = D.body;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mob = function () { return matchMedia('(max-width:760px)').matches; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var haptic = function (k) { try { window.pofNative && pofNative.haptic && pofNative.haptic(k || 'light'); } catch (e) {} };
  var SIZE = 46, M = 10;

  /* ---------- Aussehen ---------- */
  var css = '#pofOrb.vbmode .in{animation:none}#pofOrb.vbmode::before{content:"";position:absolute;right:-2px;bottom:2px;width:12px;height:12px;border-radius:50%;background:#d2462f;box-shadow:0 0 0 2px #fff}'
    + '#pofOrb{position:fixed;z-index:2400;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;border:0;padding:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;color:#151515;'
    + 'transition:left .32s cubic-bezier(.2,.8,.2,1),top .32s cubic-bezier(.2,.8,.2,1),opacity .2s,transform .2s;will-change:left,top}'
    + '#pofOrb .in{position:absolute;inset:0;display:grid;place-items:center;transition:color .55s ease,filter .55s ease;filter:drop-shadow(0 0 1.2px rgba(255,255,255,.95)) drop-shadow(0 0 1.2px rgba(255,255,255,.95)) drop-shadow(0 5px 7px rgba(0,0,0,.28))}'
    + '#pofOrb .in svg{width:38px;height:38px}'
    + '#pofOrb.drag{transition:none;transform:scale(1.15)}#pofOrb.drag.raus{transform:scale(1.6)}'
    + '#pofOrb.idle .in{animation:pofFee 7.5s ease-in-out infinite}'
    + '@keyframes pofFee{0%{transform:translate(0,0) rotate(0)}20%{transform:translate(1px,-3px) rotate(-7deg)}45%{transform:translate(-1px,-1px) rotate(5deg)}70%{transform:translate(1px,-4px) rotate(-3deg)}100%{transform:translate(0,0) rotate(0)}}'
    + '#pofOrb::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid #d2462f;opacity:0;pointer-events:none}'
    + '#pofOrb.rec::after{opacity:1;animation:pofRing 1.4s ease-out infinite}'
    + '@keyframes pofRing{0%{transform:scale(.8);opacity:.9}100%{transform:scale(1.4);opacity:0}}'
    + '#pofOrb.pop{transition:left .9s cubic-bezier(.3,1.3,.4,1),top .9s cubic-bezier(.3,1.3,.4,1),transform .9s cubic-bezier(.3,1.3,.4,1)}'
    + 'html:not([data-theme=light]) #pofOrb{color:#f2f0ea}html:not([data-theme=light]) #pofOrb .in{filter:drop-shadow(0 0 1.2px rgba(0,0,0,.9)) drop-shadow(0 5px 8px rgba(0,0,0,.5))}'
    + '#pofOrb.dunkel{color:#f2f0ea!important}#pofOrb.dunkel .in{filter:drop-shadow(0 0 1.2px rgba(0,0,0,.9)) drop-shadow(0 5px 8px rgba(0,0,0,.5))!important}#pofOrb.hellgrund{color:#151515!important}#pofOrb.hellgrund .in{filter:drop-shadow(0 0 1.2px rgba(255,255,255,.95)) drop-shadow(0 0 1.2px rgba(255,255,255,.95)) drop-shadow(0 5px 7px rgba(0,0,0,.28))!important}'
    + '#pofOrb.hide{opacity:0;pointer-events:none;transform:scale(.6)}'
    + (RM ? '#pofOrb.idle .in,#pofOrb.rec::after{animation:none!important}' : '')
    /* Karte: Suchen und Sagen in einem Feld */
    + '#pofOrbP{position:fixed;z-index:2450;box-sizing:border-box;width:min(400px,calc(100vw - 20px));background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-frame,3px);'
    + 'box-shadow:var(--sh2,0 24px 64px rgba(0,0,0,.5));padding:14px 16px;font:400 14px/1.45 var(--ui,system-ui);opacity:0;visibility:hidden;transform:scale(.92);transition:opacity 130ms ease,transform 130ms ease,visibility 0s 130ms}'
    + '#pofOrbP.on{opacity:1;visibility:visible;transform:none;transition:opacity 200ms ease,transform 260ms var(--ease,ease),visibility 0s}'
    + '#pofOrbP textarea{display:block;width:100%;box-sizing:border-box;min-height:52px;max-height:calc(38vh/var(--gz,1));resize:none;border:0!important;border-radius:0;background:none!important;color:inherit;font:400 17px/1.45 var(--ui,system-ui)!important;letter-spacing:-.01em;padding:0;outline:none!important}'
    + '#pofOrbP textarea::placeholder{color:var(--faint,#6f6e69)}#pofOrbP textarea:not(:placeholder-shown){min-height:26px}'
    + '#pofOrbP .tr{margin:10px -16px 0;max-height:340px;overflow:auto;border-top:1px solid var(--line,#262626)}#pofOrbP .tr[hidden]{display:none}'
    + '#pofOrbP .tr button{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:1px 14px;align-items:center;width:100%;min-height:48px;padding:8px 16px;border:0;border-bottom:1px solid var(--line,#262626);border-radius:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;animation:pofTr 180ms ease both}'
    + '#pofOrbP .tr button:last-child{border-bottom:0}#pofOrbP .tr button.an{background:var(--hover,rgba(127,127,127,.1))}@keyframes pofTr{from{opacity:0}}'
    + '#pofOrbP .tr svg{grid-row:1/3;width:24px;height:24px;color:var(--ink2,#cfcfca)}#pofOrbP .tr svg.z *{stroke-width:3.9}#pofOrbP .tr b{font-weight:500;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '#pofOrbP .tr span{font:400 10.5px/1.2 var(--rand,monospace);letter-spacing:.02em;color:var(--edge,#9a978f);white-space:nowrap}#pofOrbP .tr em{grid-column:2/4;font-style:normal;font-size:12.5px;color:var(--mute,#8e8e89);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pofOrbP .tr button:not(:has(em)) b,#pofOrbP .tr button:not(:has(em)) span{grid-row:1/3}#pofOrbP .tr mark{background:none;color:var(--ink,#f2f2ef);font-weight:500}'
    + '#pofOrbP .bl{display:flex;align-items:center;gap:12px;margin:12px 0 0;padding:10px 0 0;border-top:1px solid var(--line,#262626);font-size:13px;color:var(--mute,#8e8e89)}#pofOrbP .bl[hidden]{display:none}#pofOrbP .bl img{flex:none;width:44px;height:58px;object-fit:cover;object-position:50% 0;border:1px solid var(--line2,#353535);border-radius:var(--r-frame,3px)}#pofOrbP .blx{margin-left:auto;width:40px;height:40px;display:grid;place-items:center;border:0;background:none;color:inherit;padding:0}#pofOrbP .blx svg{width:17px;height:17px}'
    + '#pofOrbP .st{display:flex;align-items:center;gap:8px;min-height:20px;margin:10px 0 0;font-size:12.5px;color:var(--mute,#8e8e89)}#pofOrbP .tr:not([hidden])+.st{margin-top:12px}'
    + '#pofOrbP .st i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--red,#ff5b4a);opacity:0;margin-right:-15px;transition:opacity 200ms ease,margin 200ms ease}#pofOrbP .st i.on{opacity:1;margin-right:0;animation:pofBlink 1s ease-in-out infinite alternate}@keyframes pofBlink{to{opacity:.3}}'
    + '#pofOrbP .wo{margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pofOrbP .wo[hidden]{display:none}'
    + '#pofOrbP .seg{flex:none;padding:2px}#pofOrbP .seg[hidden]{display:none}#pofOrbP .seg button{min-height:28px;padding:0 10px;font:500 12px var(--ui,system-ui)}'
    + '#pofOrbP .row{display:flex;gap:8px;margin-top:12px}'
    + '#pofOrbP .row button{height:42px;border:1px solid var(--line2,#353535);border-radius:var(--r-pill,8px);background:none;color:inherit;font:500 14px var(--ui,system-ui);padding:0 16px;cursor:pointer}'
    + '#pofOrbP .row .mic{width:46px;padding:0;display:grid;place-items:center}#pofOrbP .row .mic svg{width:19px;height:19px}#pofOrbP .row .mic.on{background:var(--red,#ff5b4a);border-color:var(--red,#ff5b4a);color:#fff}'
    + '#pofOrbP .row .send{flex:1;background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}#pofOrbP .row .send:disabled{background:none;color:var(--faint,#6f6e69);border-color:var(--line2,#353535);opacity:1}'
    + '@media(max-width:760px){#pofOrbP{left:10px!important;right:10px;width:auto}}'
    + '#pofOrbT{position:fixed;z-index:2460;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom));background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-radius:var(--r-pill,8px);padding:10px 16px;font:500 13.5px var(--ui,system-ui);opacity:0;transition:opacity .2s;pointer-events:none}'
    + '#pofOrbT.on{opacity:1}';
  var st = D.createElement('style'); st.id = 'pofOrbCss'; st.textContent = css; D.head.appendChild(st);

  var orb = D.createElement('button'); orb.id = 'pofOrb'; orb.type = 'button'; orb.className = 'idle';
  orb.setAttribute('aria-label', 'Mit Claude sprechen');
  var logo = (window.POF_LOGOS && window.pofLogoSVG) ? window.pofLogoSVG(window.POF_LOGOS[0]) : '<b style="font:700 14px system-ui">pof</b>';
  orb.innerHTML = '<span class="in">' + logo + '</span>';
  var P = D.createElement('div'); P.id = 'pofOrbP'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Nachricht an Claude');
  P.innerHTML = '<textarea rows="2" placeholder="Such etwas oder sag, was Claude machen soll" aria-label="Suchen oder Nachricht an Claude" enterkeyhint="go"></textarea>'
    + '<div class="tr" hidden></div>'
    + '<div class="bl" hidden><img alt=""><span>Bild der Stelle geht mit</span><button type="button" class="blx" aria-label="Bild weglassen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
    + '<div class="st"><i></i><span class="sx" role="status"></span><span class="wo" hidden></span><span class="seg" hidden><button type="button" data-z="board" class="on">Board</button><button type="button" data-z="chat">Chat</button></span></div>'
    + '<div class="row"><button type="button" class="mic" aria-label="Sprechen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg></button>'
    + '<button type="button" class="x">Abbrechen</button><button type="button" class="send" disabled>An Claude</button></div>';
  var T = D.createElement('div'); T.id = 'pofOrbT';
  B.appendChild(orb); B.appendChild(P); B.appendChild(T);
  var ta = P.querySelector('textarea'), sx = P.querySelector('.sx'), dot = P.querySelector('.st i'), micB = P.querySelector('.mic'), sendB = P.querySelector('.send');

  /* ---------- Position: am Rand, Höhe frei, gemerkt ---------- */
  var pos = (function () { try { return JSON.parse(localStorage.getItem('pofOrbPos') || 'null'); } catch (e) { return null; } })() || { side: 'r', y: 0.62 };
  /* Einstellung „Größe“ zoomt die ganze App: Fenstermaße in dieselbe Einheit umrechnen, sonst liegt die Kugel rechts außerhalb */
  var gz = function () { return parseFloat(D.documentElement.style.zoom) || 1; };
  function bounds() {
    var g = gz(), vv = window.visualViewport, H = (vv ? vv.height : innerHeight) / g, W = (vv ? vv.width : innerWidth) / g, ox = (vv ? vv.offsetLeft : 0) / g, oy = (vv ? vv.offsetTop : 0) / g;
    var top = 64, bot = mob() ? 110 : 24;   // oben Kopfzeile, unten Werkzeugleisten/Home-Balken
    return { W: W, H: H, ox: ox, minY: oy + top, maxY: Math.max(oy + top, oy + H - bot - SIZE) };
  }
  function place(anim) {
    var b = bounds(); var y = Math.round(b.minY + (b.maxY - b.minY) * Math.max(0, Math.min(1, pos.y)));
    var x = Math.round(b.ox + (pos.side === 'l' ? M : b.W - SIZE - M));
    if (!anim) orb.style.transition = 'none';
    orb.style.left = x + 'px'; orb.style.top = y + 'px';
    if (!anim) { orb.offsetWidth; orb.style.transition = ''; }
  }
  place(false);
  /* Kontrast: Farbe unter der Kugel messen (auch in geöffneten Seiten) und Logo hell oder dunkel machen */
  function grundHell() {
    var r = orb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, el = null, win = window;
    orb.style.pointerEvents = 'none'; try { el = D.elementFromPoint(x, y); } catch (e) {} orb.style.pointerEvents = '';
    for (var n = 0; n < 3 && el && el.tagName === 'IFRAME'; n++) { try { var fr = el.getBoundingClientRect(), dd = el.contentDocument; if (!dd) break; win = el.contentWindow; x -= fr.left; y -= fr.top; el = dd.elementFromPoint(x, y); } catch (e) { break; } }
    while (el && el.nodeType === 1) { var cs = win.getComputedStyle(el); if (el.tagName === 'CANVAS' || el.tagName === 'VIDEO' || el.tagName === 'IMG') { var hb = bildHell(el, x, y); if (hb !== null) return hb; el = el.parentElement; continue; }
      var m = (cs.backgroundColor || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (m && (m[4] === undefined || +m[4] > .5)) return (.299 * m[1] + .587 * m[2] + .114 * m[3]) > 140;
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { var g = cs.backgroundImage.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/); if (g) return (.299 * g[1] + .587 * g[2] + .114 * g[3]) > 140; }
      el = el.parentElement; }
    return null;
  }
  /* Fotos und 3D-Bilder: eine kleine Stelle unter dem Logo auf 4×4 Punkte verkleinern und die Helligkeit lesen. Geht es nicht (fremdes Bild, leeres 3D-Bild), zählt der Grund dahinter. */
  var mk = null;
  function bildHell(el, x, y) { try {
    var r = el.getBoundingClientRect(), nw = el.naturalWidth || el.videoWidth || el.width, nh = el.naturalHeight || el.videoHeight || el.height; if (!nw || !r.width || !r.height) return null;
    var k = el.tagName === 'IMG' && getComputedStyle(el).objectFit === 'cover' ? Math.max(r.width / nw, r.height / nh) : 0, kx = k || r.width / nw, ky = k || r.height / nh, w = 40 / kx, h = 40 / ky;
    var sx = nw / 2 + (x - r.left - r.width / 2) / kx - w / 2, sy = nh / 2 + (y - r.top - r.height / 2) / ky - h / 2;
    if (!mk) { var c = D.createElement('canvas'); c.width = c.height = 4; mk = c.getContext('2d', { willReadFrequently: true }); }
    mk.clearRect(0, 0, 4, 4); mk.drawImage(el, Math.max(0, sx), Math.max(0, sy), Math.min(w, nw), Math.min(h, nh), 0, 0, 4, 4);
    var d = mk.getImageData(0, 0, 4, 4).data, s = 0, a = 0; for (var i = 0; i < 64; i += 4) { a += d[i + 3]; s += (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) * d[i + 3] / 255; }
    return a < 16 * 200 ? null : s / (a / 255) > 140; } catch (e) { return null; } }
  function kontrast() { if (D.hidden || orb.classList.contains('hide')) return; var h = grundHell(); orb.classList.toggle('dunkel', h === false); orb.classList.toggle('hellgrund', h === true); }
  /* fließend statt hart: die Farbe blendet über (transition an .in), und beim Scrollen wird sofort neu gemessen statt erst nach 1,2 s */
  var kT = 0; function kontrastBald() { if (kT) return; kT = setTimeout(function () { kT = 0; kontrast(); }, 90); }
  setInterval(kontrast, 450); setTimeout(kontrast, 400);
  D.addEventListener('scroll', kontrastBald, { capture: true, passive: true }); addEventListener('wheel', kontrastBald, { passive: true }); addEventListener('touchmove', kontrastBald, { passive: true });
  addEventListener('resize', function () { place(false); });
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { place(true); });

  /* ---------- Ziehen / Tippen ---------- */
  var drag = null;
  orb.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, l: orb.offsetLeft, t: orb.offsetTop, moved: false, id: e.pointerId };
    try { orb.setPointerCapture(e.pointerId); } catch (x) {}
  });
  orb.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    if (!drag.moved) { drag.moved = true; orb.classList.add('drag'); orb.classList.remove('idle'); closePanel(true); }
    orb.style.left = (drag.l + dx / gz()) + 'px'; orb.style.top = (drag.t + dy / gz()) + 'px';
    try { orb.classList.toggle('raus', macDesk() && (e.clientX < 8 || e.clientY < 8 || e.clientX > innerWidth - 8 || e.clientY > innerHeight - 8)); } catch (x) {}
  });
  /* Mac-App: Kugel über den Fensterrand hinaus ziehen = sie springt auf den Schreibtisch und liegt dort frei (eigenes Fenster der Mac-App) */
  var macDesk = function () { return window.top === window && window.pofNative && typeof pofNative.orbRaus === 'function'; };
  window.pofOrbZurueck = function () { try { localStorage.removeItem('pofOrbDraussen'); } catch (x) {} orb.style.display = ''; place(true); haptic('light'); };
  window.__pofOrbKlick = function () { if (!offen) openPanel(); };
  try { if (macDesk() && localStorage.getItem('pofOrbDraussen') === '1') orb.style.display = 'none'; } catch (x) {}
  function endDrag(e, cancel) {
    if (!drag) return; var d = drag; drag = null; orb.classList.remove('drag'); orb.classList.remove('raus'); orb.classList.add('idle');
    if (d.moved && macDesk() && e && (e.clientX < 0 || e.clientY < 0 || e.clientX > innerWidth || e.clientY > innerHeight)) {
      try { localStorage.setItem('pofOrbDraussen', '1'); } catch (x) {} orb.style.display = 'none'; closePanel(true); pofNative.orbRaus(); haptic('medium'); return;
    }
    if (d.moved) {
      var b = bounds(), cx = orb.offsetLeft + SIZE / 2, cy = orb.offsetTop;
      pos = { side: cx - b.ox < b.W / 2 ? 'l' : 'r', y: Math.max(0, Math.min(1, (cy - b.minY) / Math.max(1, b.maxY - b.minY))) };
      try { localStorage.setItem('pofOrbPos', JSON.stringify(pos)); } catch (x) {}
      place(true); haptic('light'); return;
    }
    if (!cancel) toggle();
  }
  orb.addEventListener('mousedown', function (e) { e.preventDefault(); });   // sonst nimmt der Knopf dem Textfeld den Fokus wieder weg
  orb.addEventListener('pointerup', function (e) { endDrag(e, false); });
  orb.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  orb.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });

  /* ---------- Wo bin ich? ---------- */
  var NAMEN = { home: 'Startseite', auf: 'Aufgaben', chat: 'Chat', rh: 'Rhino', ls: 'Letzter Stand', bib: 'Bibliothek', desk: 'Sortierer', vase: 'Vasen', frag: 'Fragen', stat: 'Übersicht' };
  var SEITEN = { 'finanzen/': 'Finanzen', 'instagram/': 'Post-Planer', 'maker/desk.html': 'Maker Space · Desk Organizer', 'maker/': 'Maker Space', 'maker/vasen.html': 'Maker Space · Vasen', 'maker/stapel.html': 'Maker Space · Stapel', 'maker/feuerzeug.html': 'Maker Space · Feuerzeug', 'maker/pinnwand.html': 'Maker Space · Pinnwand', 'roboter/': 'Roboter', 'modellbau/': 'Modellbau', 'web/': 'Website', 'store/': 'Shop', 'news/': 'Newsletter', 'uni/': 'Studium', 'karte/': 'Karte', 'todo/': 'To-do', 'mail/': 'Mails', 'vorschlaege/': 'Vorschläge', 'profil/': 'Profil', 'desktop/': 'Bildschirm' };
  var ziel = 'board', C = null;
  /* Seiten ohne festen Namen heißen wie ihr Titel („Protokolle“, „Maker Space · Lampenfuß“), nicht wie ihre Datei. Lädt die Seite noch, zählt die Adresse, zu der sie unterwegs ist */
  function seitenName() { var t = ''; try { if (C.web === 'blank') C.web = (D.getElementById('wov').dataset.p || '').split(/[?#]/)[0]; else t = D.getElementById('wovF').contentDocument.title.replace(/^pof\s+|\s*·\s*pof$/g, '').split(/\s[–—|]\s/)[0].trim(); } catch (e) {}
    return SEITEN[C.web.replace(/index\.html$/, '')] || (t && /^maker\//.test(C.web) ? 'Maker Space · ' + t : t) || C.web; }
  function kontext() {
    var api = window.pofOrbApi; C = api ? api.ctx() : { mode: 'home', web: '' };
    var w = C.web ? seitenName() : '';
    C.wo = w || (C.task ? '#' + C.task.num + ' ' + C.task.title : (NAMEN[C.mode] || C.mode));
    return C;
  }
  function zeigeZiel() {
    var seg = P.querySelector('.seg'); seg.hidden = !C.task;
    if (!C.task) ziel = 'chat';
    seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === ziel); });
    /* nur nennen, was nicht selbstverständlich ist: der Ort, wenn du nicht auf der Startseite bist */
    var wo = P.querySelector('.wo'); wo.textContent = C.task ? (C.sel ? 'zu „' + C.sel.text.slice(0, 24) + '“' : '') : C.wo; wo.hidden = !wo.textContent || (C.mode === 'home' && !C.web);
  }
  P.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (!b) return; ziel = b.dataset.z; zeigeZiel(); bildZeigen(); ta.focus(); });

  /* ---------- Sprechen ---------- */
  var rec = null, recOn = false, basis = '', natPrev = null;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var NAT = function () { return window.pofNative && typeof window.pofNative.dictate === 'function'; };
  function status(t, on) { sx.textContent = t || ''; dot.classList.toggle('on', !!on); micB.classList.toggle('on', !!on); orb.classList.toggle('rec', !!on); }
  function setText(t) { ta.value = t; sendB.disabled = !ta.value.trim() && !fehler; grow(); treffer(); bildZeigen(); try { if (t) localStorage.setItem('pofOrbEntwurf', t); else localStorage.removeItem('pofOrbEntwurf'); } catch (e) {} }
  /* Suchen und Sagen in einem Feld: Beim Tippen und Sprechen stehen Treffer darunter (erst Bereiche, dann Notizen, Mails, Bücher …), Senden geht an Claude */
  var trE = P.querySelector('.tr'), trT = 0, trN = 0, trL = [], trI = 0;
  var ZU = { Aufgabe: 'auf', Notiz: 'auf', 'Antwort von Claude': 'auf', Buch: 'bib', Projekt: 'web', Foto: 'web', 'To-do': 'todo', Mail: 'mail', Auftrag: 'maker', Druck: 'drucker', Vase: 'drucker' };
  var norm = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  function suchwort() { return ta.value.trim().replace(/[.!?]+$/, '').replace(/^(?:suche?|finde?|öffne|geh(?:e)? zu[mr]?|zeig(?:e)?(?: mir)?|wechsel(?:e)? zu[mr]?)\s+(?:nach\s+)?(?:den |die |das |meine[nm]? )?/i, ''); }
  /* Bindestriche spricht niemand mit: „post planer“ findet Post-Planer, „nicht planar“ Nicht-planar */
  function bereiche(q) { var g = function (t) { return ' ' + norm(t).replace(/[\s,.&-]+/g, ' ').trim(); }; q = g(q); if (q.length < 2) return []; return (window.pofBereiche ? window.pofBereiche() : []).map(function (b) { var n = g(b.n), p = n.indexOf(q) === 0 ? 3 : n.indexOf(q) > 0 ? 2 : g(b.s).indexOf(q) >= 0 ? 1 : 0;
    return { p: p, t: b.n, k: b.u ? 'Maker Space' : 'öffnen', z: b.k, go: function () { b.u ? window.pofOpenWeb && window.pofOpenWeb(b.u) : window.pofHome && window.pofHome.go(b.k); } }; }).filter(function (b) { return b.p; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 3); }
  function male() { trE.hidden = !trL.length; if (trI >= trL.length) trI = 0;
    trE.innerHTML = trL.map(function (r, i) { var z = r.z || ZU[String(r.k).split(' · ')[0]]; return '<button type="button" tabindex="-1" data-n="' + i + '" class="' + (i === trI ? 'an' : '') + '">' + (window.pofZeichen && z ? window.pofZeichen(z) : '<svg></svg>') + '<b>' + esc(r.t) + '</b><span>' + esc(r.k) + '</span>' + (r.s ? '<em>' + r.s + '</em>' : '') + '</button>'; }).join(''); if (offen) placePanel(); }
  function treffer() { clearTimeout(trT); var q = suchwort(), n = ++trN;
    if (!offen || q.length < 2 || q.length > 40 || /\n/.test(q)) { if (trL.length) { trL = []; male(); } return; }
    trT = setTimeout(function () { var B0 = bereiche(q); Promise.resolve(window.pofTreffer ? window.pofTreffer(q) : []).catch(function () { return []; }).then(function (R) { if (n !== trN || !offen) return; trI = 0; trL = B0.concat(R || []).slice(0, 6); male(); bildZeigen(); }); }, 120); }
  function nimm(i) { var r = trL[i]; if (!r) return; setText(''); closePanel(true); window.pofCloseWeb && window.pofCloseWeb({ how: 'rail' }); r.go(); }
  trE.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) nimm(+b.dataset.n); });
  ta.addEventListener('input', function () { if (recOn) { stopRec(); status('', false); } treffer(); });   /* wer tippt, diktiert nicht mehr */
  /* Ein kurzes Suchwort mit Treffern ist keine Nachricht: Schließen verwirft es, statt es an Claude zu schicken */
  function nurSuche() { var t = ta.value.trim(); return !!trL.length && t.length <= 40 && t.split(/\s+/).length <= 3; }
  /* ---------- Bild der Stelle (v156): beim Öffnen wird der sichtbare Ausschnitt nachgezeichnet (stelle.js) und geht mit der Nachricht mit.
     Gezeigt wird es erst, wenn es eine Nachricht ist und kein Suchwort. Mails und Finanzen bleiben ohne Bild, Gäste auch. ---------- */
  var bi = null, biN = 0, fehler = false, blE = P.querySelector('.bl');
  /* Geteiltes Board: Gäste lesen mit, und am Rechner stehen im Bild auch die Titel deiner anderen Boards. Dort geht kein Bild mit (in den Chat schon) */
  function mitGaesten() { return ziel === 'board' && !!C.task && !!C.task.geteilt; }
  function bildZeigen() { var da = !!bi && !mitGaesten() && (fehler || (ta.value.trim().length > 11 && !nurSuche())); if (blE.hidden !== da) return; blE.hidden = !da; if (da && !bi.p) hoch(bi); if (offen) placePanel(); }
  function hoch(b) { b.p = Promise.resolve(window.claude.use('assets')).then(function (A) { return A.upload(new File([b.blob], 'stelle.jpg', { type: 'image/jpeg' })); }).then(function (r) { b.id = r && r.id; }).catch(function () {}).then(function () { b.fertig = true; }); }
  function bildHolen(o) { var n = ++biN; bi = null; blE.hidden = true; if (gast() || !window.claude || /^(mail|finanzen)\//.test(C.web || '')) return;
    var los = function () { if (n === biN && offen && window.pofStelle) window.pofStelle(o).then(function (b) { if (!b || n !== biN || !offen) return; bi = { blob: b }; blE.querySelector('img').src = URL.createObjectURL(b); bildZeigen(); }); };
    if (window.pofStelle) los(); else { var j = D.createElement('script'); j.src = 'stelle.js'; j.onload = los; D.head.appendChild(j); } }
  P.querySelector('.blx').onclick = function () { bi = null; biN++; blE.hidden = true; if (fehler && !ta.value.trim()) sendB.disabled = true; placePanel(); };
  function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, innerHeight / gz() * 0.38) + 'px'; }
  function startRec() {
    basis = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
    if (NAT()) {
      natPrev = window.pofDictate;
      window.pofDictate = function (t, fin, err) {
        if (err) { stopRec(); status(err, false); return; }
        if (t) setText(basis + t);
        if (fin && recOn) { basis = ta.value ? ta.value.replace(/\s*$/, ' ') : ''; try { pofNative.dictate('start'); } catch (e) { stopRec(); } }
      };
      recOn = true; status('Ich höre zu …', true); haptic('medium');
      try { pofNative.dictate('start'); } catch (e) { stopRec(); }
      return;
    }
    if (SR) {
      try {
        rec = new SR(); rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = true;
        rec.onresult = function (ev) { var fin = '', zw = ''; for (var i = 0; i < ev.results.length; i++) { var r = ev.results[i]; if (r.isFinal) fin += r[0].transcript; else zw += r[0].transcript; } setText(basis + fin + zw); };
        rec.onerror = function (ev) { recOn = false; var zu = ev.error === 'not-allowed' || ev.error === 'service-not-allowed'; if (zu && navigator.standalone === true) { try { localStorage.setItem('pofDiktatZu', String(Date.now())); } catch (e) {} } status(zu ? 'Hier hört nur das Mikro der Tastatur zu. Tipp ins Feld.' : (ev.error === 'no-speech' ? 'Nichts gehört. Nochmal aufs Mikro tippen.' : 'Sprechen ging nicht. Nimm das Mikro der Tastatur.'), false); };
        rec.onend = function () { if (recOn) { try { rec.start(); } catch (e) { stopRec(); } } };
        rec.start(); recOn = true; status('Ich höre zu …', true); haptic('medium');
      } catch (e) { status('Sprechen geht hier nicht. Nimm das Mikro der Tastatur.', false); ta.focus(); }
      return;
    }
    status(/Mac/.test(navigator.platform) ? 'Diktat: zweimal die Fn-Taste drücken, dann sprechen.' : 'Tipp ins Feld und nutze das Mikro deiner Tastatur.', false); ta.focus();
  }
  function stopRec() {
    if (!recOn) { status('', false); return; }
    recOn = false;
    if (NAT()) { try { pofNative.dictate('stop'); } catch (e) {} if (natPrev !== null) { window.pofDictate = natPrev; natPrev = null; } }
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    status(ta.value.trim() ? 'Prüfen und senden.' : '', false);
  }
  micB.onclick = function () { recOn ? stopRec() : startRec(); };

  /* ---------- Karte öffnen / schließen ---------- */
  var offen = false;
  function placePanel() {
    trE.style.maxHeight = Math.max(104, Math.min(340, (window.visualViewport ? visualViewport.height : innerHeight) - ta.offsetHeight - 170)) + 'px';   // mit offener Tastatur bleibt alles im Bild
    if (mob()) { P.style.left = '10px'; P.style.right = '10px'; P.style.width = 'auto'; var vv = window.visualViewport; var h = vv ? vv.height + vv.offsetTop : innerHeight; P.style.top = ''; var u = Math.max(10, (innerHeight - h) / gz() + 10); P.style.bottom = u > 10 ? u + 'px' : 'calc(10px + var(--sab, 0px))'; return; }   // ohne Tastatur über dem Home-Balken
    P.style.width = '';
    var l = orb.offsetLeft, r = { left: l, right: l + SIZE, top: orb.offsetTop, height: SIZE }, w = P.offsetWidth || 380, h = P.offsetHeight || 220;
    var left = pos.side === 'l' ? r.right + 12 : r.left - w - 12; var top = Math.min(Math.max(12, r.top + r.height / 2 - h / 2), innerHeight / gz() - h - 12);
    P.style.right = ''; P.style.bottom = ''; P.style.left = Math.max(12, left) + 'px'; P.style.top = top + 'px';
  }
  /* Die Karte wächst aus dem Logo */
  function ausLogo() { var r = orb.getBoundingClientRect(), t = P.style.transition; P.style.transition = 'none'; P.style.transform = 'none'; var p = P.getBoundingClientRect(); P.style.transformOrigin = (r.left + r.width / 2 - p.left) + 'px ' + (r.top + r.height / 2 - p.top) + 'px'; P.style.transform = ''; void P.offsetWidth; P.style.transition = t; }
  /* o.tippen = zum Suchen über ⌘K oder „suche …“: Feld bereit, Mikro aus. o.fehler = zwei Finger lang gedrückt (v102): Bild mit Ring, schicken geht auch ohne Worte. Sonst hört die Kugel sofort zu. */
  function openPanel(o) {
    o = o || {}; if (window.pofBereiche) window.pofBereiche();   /* Werkzeugliste schon holen, damit der erste gesprochene Treffer sie kennt */
    var entwurf = ''; try { entwurf = localStorage.getItem('pofOrbEntwurf') || ''; } catch (e) {}
    kontext(); ziel = C.task && !o.fehler ? 'board' : 'chat'; zeigeZiel(); fehler = !!o.fehler; offen = true; ta.placeholder = fehler ? 'Was stimmt hier nicht? Das Bild allein reicht auch.' : gast() ? 'Such etwas oder sag pof, was dir auffällt' : 'Such etwas oder sag, was Claude machen soll'; sendB.textContent = gast() ? 'An pof' : fehler ? 'Als Fehler schicken' : 'An Claude';
    setText(o.text || entwurf); status(!o.text && entwurf ? 'Dein Entwurf ist noch da.' : '', false);
    setTimeout(function () { if (offen) bildHolen({ x: o.x, y: o.y }); }, fehler ? 60 : 340);   // erst die Karte aufgehen lassen
    placePanel(); if (!RM) ausLogo(); P.classList.add('on'); orb.classList.remove('idle'); haptic('light');
    var touch = matchMedia('(pointer:coarse)').matches, an = 'an', zu = 0; try { an = localStorage.getItem('pofDiktat') || 'an'; zu = +localStorage.getItem('pofDiktatZu') || 0; } catch (e) {}
    /* iPhone-Home-Bildschirm: Apple lässt Webseiten die Tastatur nicht ins Diktat schalten und sperrt dort oft auch das direkte Zuhören.
       Wird es gesperrt, merkt sich die Kugel das zwei Wochen und öffnet dann gleich die Tastatur mit ihrem Mikro. */
    var hoert = !o.tippen && an !== 'aus' && (NAT() || (SR && !(navigator.standalone === true && Date.now() - zu < 12096e5)));
    /* Hört sie zu, bleibt die Tastatur zu. Am Rechner bekommt das Feld trotzdem den Fokus, dort klappt nichts auf. */
    if (fehler && !NAT()) { status('Sag, schreib oder schick es gleich so.', false); return; }
    if (!hoert || !touch) { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }
    if (hoert) startRec();
    else if (!o.tippen) status(an === 'aus' ? 'Tippen oder aufs Mikro drücken.' : touch ? 'Unten auf der Tastatur aufs Mikro tippen und sprechen.' : '', false);
  }
  /* Nichts darf verloren gehen: wer die Karte schließt (X, Esc, Bereich wechselt), schickt den Text automatisch ab */
  var imSenden = false;
  function closePanel(still) { if (!offen) return; stopRec(); if (nurSuche()) setText('');
    if (!imSenden && ta.value.trim()) { sendB.click(); if (offen && ta.value.trim()) { try { localStorage.setItem('pofOrbEntwurf', ta.value); } catch (e) {} } else return; } offen = false; fehler = false; if (P.contains(D.activeElement)) D.activeElement.blur(); P.classList.remove('on'); orb.classList.add('idle'); if (!still) haptic('light'); }
  function gast() { return B.classList.contains('guest'); }
  /* Vollbild in einer Unterseite: das pof-Logo ist dann der Einstellungen-Knopf; lang drücken = sprechen */
  var vbQuelle = null;
  addEventListener('message', function (e) { var d = e.data || {}; if (typeof d.pofVollbild !== 'boolean') return; vbQuelle = d.pofVollbild ? e.source : null; orb.classList.toggle('vbmode', !!vbQuelle);
    if (vbQuelle && !RM) { orb.animate([{ transform: 'scale(.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], { duration: 650, easing: 'cubic-bezier(.3,1.3,.4,1)' }); } });
  var langT = 0, lang = false;
  orb.addEventListener('pointerdown', function () { lang = false; clearTimeout(langT); if (vbQuelle) langT = setTimeout(function () { lang = true; haptic('medium'); openPanel(); }, 550); });
  orb.addEventListener('pointerup', function () { clearTimeout(langT); });orb.addEventListener('pointermove', function (e) { if (drag && drag.moved) clearTimeout(langT); });
  function toggle() { /* Gäste (Beta-Tester): Kugel = Rückmeldung an pof, landet auf dem Board „Beta-Feedback“ */
    P.setAttribute('aria-label', gast() ? 'Rückmeldung an pof' : 'Suchen oder Nachricht an Claude');
    if (vbQuelle && !offen) { if (lang) return; try { vbQuelle.postMessage({ pofEinst: 1 }, '*'); haptic('light'); } catch (e) { vbQuelle = null; } return; }
    offen ? closePanel() : openPanel(); }
  /* „Abbrechen“ verwirft wirklich (Esc und Bereichswechsel schicken weiter automatisch ab, damit nichts verloren geht) */
  P.querySelector('.x').onclick = function () { stopRec(); setText(''); sendB.disabled = true; try { localStorage.removeItem('pofOrbEntwurf'); } catch (e) {} closePanel(); };
  ta.addEventListener('input', function () { sendB.disabled = !ta.value.trim() && !(fehler && bi); grow(); bildZeigen(); try { localStorage.setItem('pofOrbEntwurf', ta.value); } catch (e) {} });
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { sendB.click(); return; }
    if (!nurSuche()) return;   /* Pfeile und Enter gehören nur beim Suchen den Treffern */
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); trI = (trI + (e.key === 'ArrowDown' ? 1 : trL.length - 1)) % trL.length; male(); }
    else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); nimm(trI); } });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && offen) closePanel(); });
  /* Eine Suche für alles: ⌘K, Logo in der Leiste und „suche …“ öffnen diese Karte */
  window.pofSuche = function (q) { if (offen) { if (q) setText(q); return; } openPanel({ tippen: 1, text: q || '' }); };
  addEventListener('keydown', function (e) { if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== 'k' || !window.pofOrbApi || zuTief()) return; e.preventDefault(); e.stopImmediatePropagation(); offen ? closePanel(true) : openPanel({ tippen: 1 }); }, true);
  /* Tippen außerhalb schließt nur, wenn noch nichts gesagt wurde – sonst läuft das Diktat weiter (vorher ging die Notiz dabei verloren) */
  D.addEventListener('pointerdown', function (e) { if (offen && !P.contains(e.target) && !orb.contains(e.target) && !recOn && !ta.value.trim()) closePanel(); }, true);
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (offen) placePanel(); });

  function toast(t) { T.textContent = t; T.classList.add('on'); clearTimeout(T._h); T._h = setTimeout(function () { T.classList.remove('on'); }, 2200); }
  /* Kurze Befehle führt die Kugel selbst aus; alles andere geht an Claude */
  var ZIELE = [[/aufgabe|board/, 'auf'], [/chat/, 'chat'], [/to-?do|zu tun/, 'todo'], [/mail/, 'mail'], [/frage/, 'frag'], [/vorschl/, 'vor'], [/bibliothek|buch|bücher/, 'bib'], [/übersicht|statistik/, 'stat'], [/rhino/, 'rh'], [/maker|werkstatt/, 'maker'], [/studium|uni\b/, 'uni'], [/newsletter|wettbewerb/, 'news'], [/karte/, 'karte'], [/modellbau|modell/, 'modellbau'], [/roboter/, 'robot'], [/finanz|geld|etsy|buchhaltung/, 'geld'], [/website|webseite|portfolio/, 'web'], [/shop/, 'shop'], [/profil/, 'prof'], [/leute/, 'people'], [/start/, 'home']];
  function befehl(t) {
    var x = t.toLowerCase().replace(/[.!?]+$/, '').trim(), m;
    if ((m = x.match(/^(?:öffne|geh(?:e)? zu[mr]?|zeig(?:e)?(?: mir)?|wechsel(?:e)? zu[mr]?)\s+(?:den |die |das |meine[nm]? )?(.+)$/))) {
      if (/neu seit gestern|was ist neu/.test(m[1]) && window.pofNeu) { window.pofHome && pofHome.go('home'); setTimeout(window.pofNeu, 200); return 'Neu seit gestern'; }
      if ((m = m[1].match(/^(?:board |aufgabe )?#?\s*(\d+)$/))) { var id = window.pofTaskByNum && window.pofTaskByNum(+m[1]); if (id) { window.pofOeffneAufgabe(id); return 'Board #' + m[1]; } }
      var b0 = bereiche(suchwort())[0], hin = function () { window.pofCloseWeb && pofCloseWeb({ how: 'rail' }); b0.go(); return 'Geöffnet'; };
      if (b0 && b0.p === 3) return hin();   /* beim vollen Namen genannt: „KP-Board“ ist nicht „Board“ */
      for (var i = 0; i < ZIELE.length; i++) if (ZIELE[i][0].test(x)) { window.pofCloseWeb && pofCloseWeb(); window.pofHome && pofHome.go(ZIELE[i][1]); return 'Geöffnet'; }
      if (b0) return hin();
    }
    if ((m = x.match(/^(?:neues? to-?do|to-?do|merk(?:e)? dir|erinner(?:e)? mich(?: an)?)[:,]?\s+(.{3,})$/))) { if (window.pofTodoNeu) { window.pofTodoNeu(t.replace(/^[^:,]*?(to-?do|merke? dir|erinnere? mich( an)?)[:,]?\s+/i, '')); return 'Als To-do gemerkt'; } }
    return null;
  }
  sendB.onclick = function () {
    var text = ta.value.trim(), mit = bi && !blE.hidden; if ((!text && !(fehler && mit)) || imSenden) return;
    /* Das Bild ist meist schon oben, bis du fertig gesprochen hast. Sonst kurz warten, höchstens 4 Sekunden, dann ohne. */
    if (mit && !bi.fertig && !bi.warte && navigator.onLine) { var b = bi; b.warte = 1; status('Das Bild geht noch mit …', false); sendB.disabled = true; Promise.race([b.p, new Promise(function (ok) { setTimeout(ok, 4000); })]).then(function () { sendB.disabled = false; sendB.click(); }); return; }
    if (fehler) text = 'Fehler: ' + (text || 'siehe Bild, die Stelle ist eingekreist.');
    imSenden = true; try { senden(text); } finally { imSenden = false; } };
  function senden(text) { stopRec();
    if (/^(?:suche?|finde?)\s/i.test(text) && trL.length) { nimm(0); return; }   /* „suche Regal“ und dann Senden: erster Treffer */
    var b = !fehler && befehl(text); if (b) { closePanel(true); setText(''); if (b !== 'Geöffnet') toast(b); haptic('success'); return; }
    var api = window.pofOrbApi; if (!api) { toast('Noch nicht bereit, gleich nochmal.'); return; }
    var ctx = { wo: C.wo, mode: C.mode, seite: C.web || '', aufgabe: C.task ? C.task.num : null, markiert: C.sel ? C.sel.id : null, zeit: Date.now() }; if (bi && bi.id && !blE.hidden) ctx.bild = bi.id;
    var ok;
    if (!navigator.onLine && !window.pofNetz) { var Q = []; try { Q = JSON.parse(localStorage.getItem('pofOrbQ') || '[]'); } catch (e) {} Q.push({ text: text, ctx: ctx, ziel: ziel, task: C.task ? C.task.id : null }); try { localStorage.setItem('pofOrbQ', JSON.stringify(Q)); } catch (e) {}
      closePanel(true); setText(''); toast(Q.length + ' warten auf Netz – geht automatisch raus'); return; }
    if (gast()) { ok = api.addToBoardId && api.addToBoardId('betafeedback', '[' + (C.wo || 'App') + '] ' + text, ctx);
      if (ok) { closePanel(true); setText(''); toast('An pof geschickt – danke!'); haptic('success'); } else toast('Ging nicht – bitte pof Bescheid geben.'); return; }
    if (ziel === 'board' && C.task) ok = api.addToBoard(text, ctx);
    else ok = api.addToChat((C.web || C.mode !== 'chat') ? '[' + C.wo + '] ' + text : text, ctx);
    if (ok) { closePanel(true); setText(''); toast((ziel === 'board' && C.task ? 'Liegt auf dem Board' : 'Im Chat') + (window.pofNetz && pofNetz().ohne ? ' · geht raus, sobald Netz da ist' : ziel === 'board' && C.task ? ' · Claude sieht es' : ' · Claude sieht, wo du warst')); haptic('success');
      if (/(muss (ich )?(noch|unbedingt)|dazu komm\w* ich noch|nicht vergessen|sollte ich noch)/i.test(text) && window.pofTodoTipp) window.pofTodoTipp(text); }
    else toast('Ging nicht – bist du angemeldet?');
  };

  /* ---------- Zwei Finger lang drücken (v102): Fehler an dieser Stelle melden, auch in geöffneten Unter-Apps ---------- */
  function zweiFinger(win, ab) { var t = 0, p = []; function weg() { clearTimeout(t); t = 0; } var o = { passive: true, capture: true };
    win.addEventListener('touchstart', function (e) { weg(); if (e.touches.length !== 2 || offen || gast() || zuTief() || !window.pofOrbApi) return; p = [e.touches[0].clientX, e.touches[0].clientY, e.touches[1].clientX, e.touches[1].clientY];
      t = setTimeout(function () { t = 0; var v = ab(); haptic('medium'); openPanel({ fehler: 1, x: (p[0] + p[2]) / 2 + v[0], y: (p[1] + p[3]) / 2 + v[1] }); }, 650); }, o);
    win.addEventListener('touchmove', function (e) { if (t && (e.touches.length !== 2 || Math.hypot(e.touches[0].clientX - p[0], e.touches[0].clientY - p[1]) > 12 || Math.hypot(e.touches[1].clientX - p[2], e.touches[1].clientY - p[3]) > 12)) weg(); }, o);
    win.addEventListener('touchend', weg, o); win.addEventListener('touchcancel', weg, o); }
  zweiFinger(window, function () { return [0, 0]; });
  (function () { var f = D.getElementById('wovF'); f && f.addEventListener('load', function () { try { var w = f.contentWindow; if (w.location.href === 'about:blank' || w.__pofZwei) return; w.__pofZwei = 1; zweiFinger(w, function () { var r = f.getBoundingClientRect(); return [r.left, r.top]; }); } catch (e) {} }); })();

  /* ---------- Ohne Netz gesammelte Notizen nachschicken ---------- */
  function nachschicken() { var Q = []; try { Q = JSON.parse(localStorage.getItem('pofOrbQ') || '[]'); } catch (e) {} if (!Q.length || !navigator.onLine || !window.pofOrbApi) return;
    var rest = Q.filter(function (q) { try { return !(q.ziel === 'board' && q.task && window.pofOrbApi.addToBoardId ? window.pofOrbApi.addToBoardId(q.task, q.text, q.ctx) : window.pofOrbApi.addToChat((q.ctx && q.ctx.wo ? '[' + q.ctx.wo + '] ' : '') + q.text, q.ctx)); } catch (e) { return true; } });
    try { localStorage.setItem('pofOrbQ', JSON.stringify(rest)); } catch (e) {} if (Q.length > rest.length) toast((Q.length - rest.length) + ' Notizen nachgeschickt'); }
  addEventListener('online', function () { setTimeout(nachschicken, 1500); }); setTimeout(nachschicken, 4000);
  /* ---------- Wann die Kugel sich versteckt ---------- */
  function zuTief() { var login = D.getElementById('login'), su = D.getElementById('suche'), pp = D.getElementById('pp'); return (login && !login.hidden) || (su && !su.hidden) || (pp && pp.classList.contains('on')) || B.classList.contains('vorschau'); }
  function sichtbar() {
    /* Im Chat ist das Feld schon da, dort ruht die Kugel. Die Klasse „chat“ bleibt aber auch auf der Startseite und unter einem Fenster stehen (daher verschwand das Logo nach Chat oder Roboter): nur wenn der Chat wirklich zu sehen ist. */
    var wv = D.getElementById('wov'), weg = zuTief() || !window.pofOrbApi, still = weg || (B.classList.contains('chat') && !B.classList.contains('is-home') && !(wv && wv.classList.contains('on'))); if (vbQuelle && !(wv && wv.classList.contains('on'))) { vbQuelle = null; orb.classList.remove('vbmode'); }
    if (orb.classList.contains('hide') !== !!still) orb.classList.toggle('hide', !!still);
    orb.setAttribute('aria-label', gast() ? 'Rückmeldung an pof' : 'Suchen oder mit Claude sprechen');
    if (weg && offen) closePanel(true);
    /* Fangleine: Liegt das Logo außerhalb des Bildes (Drehen, Zoom, Tastatur), kommt es zurück an seinen Platz */
    if (!still && !drag) { var r = orb.getBoundingClientRect(), b = bounds(); if (r.width && (r.right < b.ox + 12 || r.left > b.ox + b.W - 12 || r.bottom < b.minY - 60 || r.top > b.maxY + SIZE + 60)) place(false); }
  }
  /* Nach jedem Schließen eines Fensters (Roboter, Maker Space …) das Logo frisch zeichnen: Schwere 3D-Seiten können dem iPhone die Ebene der Kugel wegräumen,
     dann war es da, aber unsichtbar. Kurz aus dem Baum der Ebenen nehmen, neu setzen, Farbe neu messen. */
  function frisch() { if (orb.style.display === 'none') return; orb.style.willChange = 'auto'; orb.style.display = 'none'; void orb.offsetWidth; orb.style.display = ''; orb.style.willChange = ''; place(false); sichtbar(); kontrast(); }
  (function () { var w = D.getElementById('wov'); if (!w) return; var auf = false; new MutationObserver(function () { var a = w.classList.contains('on'); if (a === auf) return; auf = a; if (!a) { orb.classList.remove('vbmode'); setTimeout(frisch, 280); } else setTimeout(kontrast, 320); }).observe(w, { attributes: true, attributeFilter: ['class'] }); })();
  D.addEventListener('visibilitychange', function () { if (!D.hidden) setTimeout(function () { frisch(); }, 300); });
  new MutationObserver(sichtbar).observe(B, { attributes: true, attributeFilter: ['class'] });
  setInterval(sichtbar, 800); sichtbar();
})();
