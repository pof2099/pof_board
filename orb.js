/* pof-Kugel: schwebt überall mit (App, Boards, Unterseiten). Antippen = sprechen, Claude bekommt es genau an der Stelle,
   an der du gerade bist (offenes Board, Maker-Werkzeug, Seite). Ziehen = verschieben, rastet am linken oder rechten Rand ein. */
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
    /* Sprech-Karte */
    + '#pofOrbP{position:fixed;z-index:2450;width:min(380px,calc(100vw - 20px));background:rgba(22,22,22,.96);color:#ededed;border:1px solid rgba(255,255,255,.1);border-radius:20px;'
    + 'box-shadow:0 24px 70px rgba(0,0,0,.5);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);padding:14px 14px 12px;font:14px/1.45 -apple-system,"Geist",system-ui,sans-serif;'
    + 'opacity:0;transform:translateY(8px) scale(.98);transition:opacity .18s,transform .18s;pointer-events:none}'
    + '#pofOrbP.on{opacity:1;transform:none;pointer-events:auto}'
    + '#pofOrbP .to{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#9a9a9a;margin-bottom:8px;flex-wrap:wrap}'
    + '#pofOrbP .to b{color:#ededed;font-weight:550}'
    + '#pofOrbP .seg{display:inline-flex;border:1px solid rgba(255,255,255,.14);border-radius:99px;overflow:hidden;margin-left:auto}'
    + '#pofOrbP .seg button{border:0;background:none;color:#9a9a9a;font:500 12px -apple-system,system-ui;padding:4px 10px;cursor:pointer}'
    + '#pofOrbP .seg button.on{background:#ededed;color:#111}'
    + '#pofOrbP textarea{width:100%;box-sizing:border-box;min-height:74px;max-height:38vh;resize:none;border:0;border-radius:12px;background:rgba(255,255,255,.06);color:#fff;font:16px/1.45 -apple-system,system-ui;padding:10px 12px;outline:none}'
    + '#pofOrbP textarea::placeholder{color:#7a7a7a}'
    + '#pofOrbP .st{font-size:12px;color:#9a9a9a;margin:6px 2px 0;min-height:16px;display:flex;align-items:center;gap:6px}'
    + '#pofOrbP .st i{width:7px;height:7px;border-radius:50%;background:#555;display:inline-block}#pofOrbP .st i.on{background:#d2462f;animation:pofBlink 1s infinite}'
    + '@keyframes pofBlink{50%{opacity:.3}}'
    + '#pofOrbP .row{display:flex;gap:8px;margin-top:10px}'
    + '#pofOrbP .row button{height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:none;color:#ededed;font:600 14px -apple-system,system-ui;padding:0 14px;cursor:pointer}'
    + '#pofOrbP .row .mic{width:44px;padding:0;display:grid;place-items:center}#pofOrbP .row .mic svg{width:18px;height:18px}#pofOrbP .row .mic.on{background:#d2462f;border-color:#d2462f;color:#fff}'
    + '#pofOrbP .row .send{flex:1;background:#ededed;color:#111;border-color:#ededed}#pofOrbP .row .send:disabled{opacity:.4}'
    + 'html[data-theme=light] #pofOrbP{background:rgba(255,255,255,.97);color:#151515;border-color:rgba(0,0,0,.08)}html[data-theme=light] #pofOrbP .to b{color:#151515}'
    + 'html[data-theme=light] #pofOrbP textarea{background:#f1f0ec;color:#151515}html[data-theme=light] #pofOrbP .row button{color:#151515;border-color:rgba(0,0,0,.14)}'
    + 'html[data-theme=light] #pofOrbP .row .send{background:#151515;color:#fff;border-color:#151515}html[data-theme=light] #pofOrbP .seg button.on{background:#151515;color:#fff}html[data-theme=light] #pofOrbP .seg{border-color:rgba(0,0,0,.14)}'
    + '@media(max-width:760px){#pofOrbP{left:10px!important;right:10px;width:auto;border-radius:20px}}'
    + '#pofOrbT{position:fixed;z-index:2460;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom));background:#151515;color:#fff;border-radius:99px;padding:9px 16px;font:500 13px -apple-system,system-ui;box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;transition:opacity .2s;pointer-events:none}'
    + '#pofOrbT.on{opacity:1}';
  css += '#pofOrbP .tr{margin:8px 0 0;max-height:34vh;overflow:auto;border-top:1px solid rgba(128,128,128,.25)}#pofOrbP .tr[hidden]{display:none}#pofOrbP .tr button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;width:100%;min-height:44px;align-items:center;text-align:left;border:0;border-bottom:1px solid rgba(128,128,128,.25);background:none;color:inherit;padding:7px 2px;font:14px/1.35 inherit;cursor:pointer}#pofOrbP .tr b{font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pofOrbP .tr em{grid-column:1/-1;font-style:normal;font-size:12.5px;color:#8b8b86;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pofOrbP .tr mark{background:none;color:inherit;font-weight:600}#pofOrbP .tr span{font-size:11.5px;color:#8b8b86;white-space:nowrap}';
  css += 'body:not(.guest) .hhead .hlogo{visibility:hidden}';
  var st = D.createElement('style'); st.id = 'pofOrbCss'; st.textContent = css; D.head.appendChild(st);

  var orb = D.createElement('button'); orb.id = 'pofOrb'; orb.type = 'button'; orb.className = 'idle';
  orb.setAttribute('aria-label', 'Mit Claude sprechen');
  var logo = (window.POF_LOGOS && window.pofLogoSVG) ? window.pofLogoSVG(window.POF_LOGOS[0]) : '<b style="font:700 14px system-ui">pof</b>';
  orb.innerHTML = '<span class="in">' + logo + '</span>';
  var P = D.createElement('div'); P.id = 'pofOrbP'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Nachricht an Claude');
  P.innerHTML = '<div class="to"><span>Geht an</span><b class="wo">…</b><span class="seg" hidden><button type="button" data-z="board" class="on">Board</button><button type="button" data-z="chat">Chat</button></span></div>'
    + '<textarea rows="3" placeholder="Such etwas oder sag, was Claude machen soll …" aria-label="Nachricht"></textarea>'
    + '<div class="tr" hidden></div>'
    + '<div class="st"><i></i><span class="sx"></span></div>'
    + '<div class="row"><button type="button" class="mic" aria-label="Sprechen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>'
    + '<button type="button" class="x">Abbrechen</button><button type="button" class="send" disabled>An Claude</button></div>';
  var T = D.createElement('div'); T.id = 'pofOrbT';
  B.appendChild(orb); B.appendChild(P); B.appendChild(T);
  var ta = P.querySelector('textarea'), sx = P.querySelector('.sx'), dot = P.querySelector('.st i'), micB = P.querySelector('.mic'), sendB = P.querySelector('.send');

  /* ---------- Position: am Rand, Höhe frei, gemerkt ---------- */
  var pos = (function () { try { return JSON.parse(localStorage.getItem('pofOrbPos') || 'null'); } catch (e) { return null; } })() || { side: 'r', y: 0.62 };
  function bounds() {
    var vv = window.visualViewport, H = vv ? vv.height : innerHeight, W = innerWidth;
    var top = 64, bot = mob() ? 110 : 24;   // oben Kopfzeile, unten Werkzeugleisten/Home-Balken
    return { W: W, H: H, minY: top, maxY: H - bot - SIZE };
  }
  function place(anim) {
    var b = bounds(); var y = Math.round(b.minY + (b.maxY - b.minY) * Math.max(0, Math.min(1, pos.y)));
    var x = pos.side === 'l' ? M : b.W - SIZE - M;
    if (!anim) orb.style.transition = 'none';
    orb.style.left = x + 'px'; orb.style.top = y + 'px';
    if (!anim) { orb.offsetWidth; orb.style.transition = ''; }
  }
  place(false);
  (function intro() {
    if (RM) return; var L = D.querySelector('.hhead .hlogo'); if (!L || !B.classList.contains('is-home')) return;
    var r = L.getBoundingClientRect(); if (!r.width) return;
    orb.style.transition = 'none'; orb.style.left = (r.left + r.width / 2 - SIZE / 2) + 'px'; orb.style.top = (r.top + r.height / 2 - SIZE / 2) + 'px'; orb.style.transform = 'scale(1.6)'; orb.offsetWidth;
    setTimeout(function () { orb.classList.add('pop'); orb.style.transition = ''; orb.style.transform = ''; place(true); setTimeout(function () { orb.classList.remove('pop'); }, 950); }, 700);
  })();
  /* Kontrast: Farbe unter der Kugel messen (auch in geöffneten Seiten) und Logo hell oder dunkel machen */
  function grundHell() {
    var r = orb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, el = null, win = window;
    orb.style.pointerEvents = 'none'; try { el = D.elementFromPoint(x, y); } catch (e) {} orb.style.pointerEvents = '';
    for (var n = 0; n < 3 && el && el.tagName === 'IFRAME'; n++) { try { var fr = el.getBoundingClientRect(), dd = el.contentDocument; if (!dd) break; win = el.contentWindow; x -= fr.left; y -= fr.top; el = dd.elementFromPoint(x, y); } catch (e) { break; } }
    while (el && el.nodeType === 1) { var cs = win.getComputedStyle(el); if (el.tagName === 'CANVAS' || el.tagName === 'VIDEO' || el.tagName === 'IMG') return null;
      var m = (cs.backgroundColor || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (m && (m[4] === undefined || +m[4] > .5)) return (.299 * m[1] + .587 * m[2] + .114 * m[3]) > 140;
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { var g = cs.backgroundImage.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/); if (g) return (.299 * g[1] + .587 * g[2] + .114 * g[3]) > 140; }
      el = el.parentElement; }
    return null;
  }
  function kontrast() { var h = grundHell(); orb.classList.toggle('dunkel', h === false); orb.classList.toggle('hellgrund', h === true); }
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
    orb.style.left = (drag.l + dx) + 'px'; orb.style.top = (drag.t + dy) + 'px';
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
      pos = { side: cx < b.W / 2 ? 'l' : 'r', y: Math.max(0, Math.min(1, (cy - b.minY) / Math.max(1, b.maxY - b.minY))) };
      try { localStorage.setItem('pofOrbPos', JSON.stringify(pos)); } catch (x) {}
      place(true); haptic('light'); return;
    }
    if (!cancel) toggle();
  }
  orb.addEventListener('pointerup', function (e) { endDrag(e, false); });
  orb.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  orb.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });

  /* ---------- Wo bin ich? ---------- */
  var NAMEN = { home: 'Startseite', auf: 'Aufgaben', chat: 'Chat', rh: 'Rhino', ls: 'Letzter Stand', bib: 'Bibliothek', desk: 'Sortierer', vase: 'Vasen', frag: 'Fragen', stat: 'Übersicht' };
  var SEITEN = { 'finanzen/': 'Finanzen', 'instagram/': 'Post-Planer', 'maker/desk.html': 'Maker Space · Desk Organizer', 'maker/': 'Maker Space', 'maker/vasen.html': 'Maker Space · Vasen', 'maker/stapel.html': 'Maker Space · Stapel', 'maker/feuerzeug.html': 'Maker Space · Feuerzeug', 'maker/pinnwand.html': 'Maker Space · Pinnwand', 'roboter/': 'Roboter', 'modellbau/': 'Modellbau', 'web/': 'Website', 'store/': 'Shop', 'news/': 'Newsletter', 'uni/': 'Studium', 'karte/': 'Karte', 'todo/': 'To-do', 'mail/': 'Mails', 'vorschlaege/': 'Vorschläge', 'profil/': 'Profil', 'desktop/': 'Bildschirm' };
  var ziel = 'board', C = null;
  function kontext() {
    var api = window.pofOrbApi; C = api ? api.ctx() : { mode: 'home', web: '' };
    var w = C.web ? (SEITEN[C.web.replace(/index\.html$/, '')] || C.web) : '';
    C.wo = w || (C.task ? '#' + C.task.num + ' ' + C.task.title : (NAMEN[C.mode] || C.mode));
    return C;
  }
  function zeigeZiel() {
    var seg = P.querySelector('.seg'); seg.hidden = !C.task;
    if (!C.task) ziel = 'chat';
    seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === ziel); });
    var wo = P.querySelector('.wo');
    if (ziel === 'board' && C.task) wo.textContent = 'Board ' + C.wo + (C.sel ? ' · markiert: „' + C.sel.text.slice(0, 40) + '“' : '');
    else wo.textContent = 'Chat · du bist gerade in ' + C.wo;
  }
  P.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (!b) return; ziel = b.dataset.z; zeigeZiel(); ta.focus(); });

  /* ---------- Sprechen ---------- */
  var rec = null, recOn = false, basis = '', natPrev = null;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var NAT = function () { return window.pofNative && typeof window.pofNative.dictate === 'function'; };
  function status(t, on) { sx.textContent = t || ''; dot.classList.toggle('on', !!on); micB.classList.toggle('on', !!on); orb.classList.toggle('rec', !!on); }
  function setText(t) { ta.value = t; sendB.disabled = !ta.value.trim(); grow(); try { if (t) localStorage.setItem('pofOrbEntwurf', t); else localStorage.removeItem('pofOrbEntwurf'); } catch (e) {} }
  /* Suchen und Sagen in einem Feld: Beim Tippen stehen Treffer aus der App darunter, Senden geht weiter an Claude */
  var trE = P.querySelector('.tr'), trT = 0, trN = 0, trL = [];
  function treffer() { clearTimeout(trT); var q = ta.value.trim(), n = ++trN;
    if (gast() || !window.pofTreffer || q.length < 2 || q.length > 40 || /\n/.test(q)) { trE.hidden = true; trL = []; return; }
    trT = setTimeout(function () { window.pofTreffer(q).then(function (R) { if (n !== trN || !offen) return; trL = (R || []).slice(0, 5); trE.hidden = !trL.length;
      trE.innerHTML = trL.map(function (r, i) { return '<button type="button" data-n="' + i + '"><b>' + esc(r.t) + '</b><span>' + esc(r.k) + '</span>' + (r.s ? '<em>' + r.s + '</em>' : '') + '</button>'; }).join(''); placePanel(); }).catch(function () {}); }, 160); }
  trE.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; var r = trL[+b.dataset.n]; setText(''); trE.hidden = true; closePanel(true); window.pofCloseWeb && r && pofCloseWeb(); r && r.go(); });
  ta.addEventListener('input', function () { if (recOn) stopRec(); treffer(); });   /* wer tippt, diktiert nicht mehr */
  function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, innerHeight * 0.38) + 'px'; }
  function startRec() {
    basis = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
    if (NAT()) {
      natPrev = window.pofDictate;
      window.pofDictate = function (t, fin, err) {
        if (err) { stopRec(); status(err, false); return; }
        if (t) setText(basis + t);
        if (fin && recOn) { basis = ta.value ? ta.value.replace(/\s*$/, ' ') : ''; try { pofNative.dictate('start'); } catch (e) { stopRec(); } }
      };
      recOn = true; status('Ich höre zu … tippe auf das Mikro zum Stoppen', true); haptic('medium');
      try { pofNative.dictate('start'); } catch (e) { stopRec(); }
      return;
    }
    if (SR) {
      try {
        rec = new SR(); rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = true;
        rec.onresult = function (ev) { var fin = '', zw = ''; for (var i = 0; i < ev.results.length; i++) { var r = ev.results[i]; if (r.isFinal) fin += r[0].transcript; else zw += r[0].transcript; } setText(basis + fin + zw); };
        rec.onerror = function (ev) { recOn = false; if (navigator.standalone === true && ev.error === 'service-not-allowed') { try { localStorage.setItem('pofDiktatZu', '1'); } catch (e) {} } status(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'Sprechen ist hier gesperrt – tippe auf das Mikrofon der Tastatur.' : (ev.error === 'no-speech' ? 'Nichts gehört – nochmal aufs Mikro tippen.' : 'Sprechen ging nicht – nutze das Mikrofon der Tastatur.'), false); try { ta.focus(); } catch (e) {} };
        rec.onend = function () { if (recOn) { try { rec.start(); } catch (e) { stopRec(); } } };
        rec.start(); recOn = true; status('Ich höre zu …', true); haptic('medium');
      } catch (e) { status('Sprechen geht hier nicht – nutze das Mikro deiner Tastatur.', false); ta.focus(); }
      return;
    }
    status(/Mac/.test(navigator.platform) ? 'Diktat: zweimal die Fn-Taste drücken, dann sprechen.' : 'Tipp ins Feld und nutze das Mikro deiner Tastatur.', false); ta.focus();
  }
  function stopRec() {
    if (!recOn) { status('', false); return; }
    recOn = false;
    if (NAT()) { try { pofNative.dictate('stop'); } catch (e) {} if (natPrev !== null) { window.pofDictate = natPrev; natPrev = null; } }
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    status(ta.value.trim() ? 'Fertig – prüfen und senden.' : '', false);
  }
  micB.onclick = function () { recOn ? stopRec() : startRec(); };

  /* ---------- Karte öffnen / schließen ---------- */
  var offen = false;
  function placePanel() {
    if (mob()) { P.style.left = '10px'; P.style.right = '10px'; var vv = window.visualViewport; var h = vv ? vv.height + vv.offsetTop : innerHeight; P.style.top = ''; P.style.bottom = Math.max(10, innerHeight - h + 10) + 'px'; return; }
    var r = orb.getBoundingClientRect(), w = P.offsetWidth || 380, h = P.offsetHeight || 220;
    var left = pos.side === 'l' ? r.right + 12 : r.left - w - 12; var top = Math.min(Math.max(12, r.top + r.height / 2 - h / 2), innerHeight - h - 12);
    P.style.right = ''; P.style.bottom = ''; P.style.left = Math.max(12, left) + 'px'; P.style.top = top + 'px';
  }
  function openPanel() {
    var entwurf = ''; try { entwurf = localStorage.getItem('pofOrbEntwurf') || ''; } catch (e) {}
    kontext(); ziel = C.task ? 'board' : 'chat'; zeigeZiel(); setText(entwurf); status(entwurf ? 'Dein Entwurf ist noch da – weitersprechen oder senden.' : '', false);
    trE.hidden = true; offen = true; P.classList.add('on'); placePanel(); orb.classList.remove('idle'); haptic('light');
    var touch = matchMedia('(pointer:coarse)').matches, iosApp = navigator.standalone === true;
    if (NAT() && (function () { try { return localStorage.getItem('pofDiktat') !== 'aus'; } catch (e) { return true; } })()) { startRec(); return; }
    if (touch) { try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); } }   // im selben Tipp: Tastatur kommt sofort
    /* iPhone-Home-Bildschirm: Die Tastatur lässt sich nicht von außen ins Diktat schalten. Darum hier direkt zuhören; sperrt iOS das, wird es gemerkt und die Tastatur bleibt offen. */
    var an = 'an', zu = false; try { an = localStorage.getItem('pofDiktat') || 'an'; zu = iosApp && localStorage.getItem('pofDiktatZu') === '1'; } catch (e) {}
    if (SR && an !== 'aus' && !zu) startRec();
    else if (an === 'aus') { status('Tippen oder aufs Mikro drücken.', false); if (!touch) ta.focus(); }
    else if (touch) status('Tippe unten auf der Tastatur auf das Mikrofon und sprich.', false);
    else ta.focus();
  }
  /* Nichts darf verloren gehen: wer die Karte schließt (X, Esc, Bereich wechselt), schickt den Text automatisch ab */
  var imSenden = false;
  function closePanel(still) { if (!offen) return; stopRec();
    if (!imSenden && ta.value.trim()) { sendB.click(); if (offen && ta.value.trim()) { try { localStorage.setItem('pofOrbEntwurf', ta.value); } catch (e) {} } else return; } offen = false; P.classList.remove('on'); orb.classList.add('idle'); if (!still) haptic('light'); }
  function gast() { return B.classList.contains('guest'); }
  /* Vollbild in einer Unterseite: das pof-Logo ist dann der Einstellungen-Knopf; lang drücken = sprechen */
  var vbQuelle = null;
  addEventListener('message', function (e) { var d = e.data || {}; if (typeof d.pofVollbild !== 'boolean') return; vbQuelle = d.pofVollbild ? e.source : null; orb.classList.toggle('vbmode', !!vbQuelle);
    if (vbQuelle && !RM) { orb.animate([{ transform: 'scale(.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], { duration: 650, easing: 'cubic-bezier(.3,1.3,.4,1)' }); } });
  var langT = 0, lang = false;
  orb.addEventListener('pointerdown', function () { lang = false; clearTimeout(langT); if (vbQuelle) langT = setTimeout(function () { lang = true; haptic('medium'); openPanel(); }, 550); });
  orb.addEventListener('pointerup', function () { clearTimeout(langT); });orb.addEventListener('pointermove', function (e) { if (drag && drag.moved) clearTimeout(langT); });
  function toggle() { /* Gäste (Beta-Tester): Kugel = Rückmeldung an pof, landet auf dem Board „Beta-Feedback“ */
    try { var sb = P.querySelector('.send'); if (sb) sb.textContent = gast() ? 'An pof' : 'An Claude'; P.setAttribute('aria-label', gast() ? 'Rückmeldung an pof' : 'Nachricht an Claude'); } catch (e) {}
    if (vbQuelle && !offen) { if (lang) return; try { vbQuelle.postMessage({ pofEinst: 1 }, '*'); haptic('light'); } catch (e) { vbQuelle = null; } return; }
    offen ? closePanel() : openPanel(); }
  /* „Abbrechen“ verwirft wirklich (Esc und Bereichswechsel schicken weiter automatisch ab, damit nichts verloren geht) */
  P.querySelector('.x').onclick = function () { stopRec(); setText(''); sendB.disabled = true; try { localStorage.removeItem('pofOrbEntwurf'); } catch (e) {} closePanel(); };
  ta.addEventListener('input', function () { sendB.disabled = !ta.value.trim(); grow(); try { localStorage.setItem('pofOrbEntwurf', ta.value); } catch (e) {} });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sendB.click(); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && offen) closePanel(); });
  /* Tippen außerhalb schließt nur, wenn noch nichts gesagt wurde – sonst läuft das Diktat weiter (vorher ging die Notiz dabei verloren) */
  D.addEventListener('pointerdown', function (e) { if (offen && !P.contains(e.target) && !orb.contains(e.target) && !recOn && !ta.value.trim()) closePanel(); }, true);
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (offen) placePanel(); });

  function toast(t) { T.textContent = t; T.classList.add('on'); clearTimeout(T._h); T._h = setTimeout(function () { T.classList.remove('on'); }, 2200); }
  /* Kurze Befehle führt die Kugel selbst aus; alles andere geht an Claude */
  var ZIELE = [[/aufgabe|board/, 'auf'], [/chat/, 'chat'], [/to-?do|zu tun/, 'todo'], [/mail/, 'mail'], [/frage/, 'frag'], [/vorschl/, 'vor'], [/bibliothek|buch|bücher/, 'bib'], [/übersicht|statistik/, 'stat'], [/rhino/, 'rh'], [/maker|werkstatt/, 'maker'], [/studium|uni\b/, 'uni'], [/newsletter|wettbewerb/, 'news'], [/karte/, 'karte'], [/modellbau|modell/, 'modellbau'], [/roboter/, 'robot'], [/finanz|geld|etsy|buchhaltung/, 'geld'], [/website|webseite|portfolio/, 'web'], [/shop/, 'shop'], [/profil/, 'prof'], [/leute/, 'people'], [/start/, 'home']];
  function befehl(t) {
    var x = t.toLowerCase().replace(/[.!?]+$/, '').trim(), m;
    if ((m = x.match(/^(?:öffne|geh(?:e)? zu|zeig(?:e)?(?: mir)?|wechsel(?:e)? zu)\s+(?:den |die |das |meine[nm]? )?(.+)$/))) {
      if (/neu seit gestern|was ist neu/.test(m[1]) && window.pofNeu) { window.pofHome && pofHome.go('home'); setTimeout(window.pofNeu, 200); return 'Neu seit gestern'; }
      if ((m = m[1].match(/^(?:board |aufgabe )?#?\s*(\d+)$/))) { var id = window.pofTaskByNum && window.pofTaskByNum(+m[1]); if (id) { window.pofOeffneAufgabe(id); return 'Board #' + m[1]; } }
      for (var i = 0; i < ZIELE.length; i++) if (ZIELE[i][0].test(x)) { window.pofCloseWeb && pofCloseWeb(); window.pofHome && pofHome.go(ZIELE[i][1]); return 'Geöffnet'; }
    }
    if ((m = x.match(/^(?:neues? to-?do|to-?do|merk(?:e)? dir|erinner(?:e)? mich(?: an)?)[:,]?\s+(.{3,})$/))) { if (window.pofTodoNeu) { window.pofTodoNeu(t.replace(/^[^:,]*?(to-?do|merke? dir|erinnere? mich( an)?)[:,]?\s+/i, '')); return 'Als To-do gemerkt'; } }
    if ((m = x.match(/^(?:such(?:e)?|finde?)\s+(?:nach\s+)?(.{2,})$/))) { window.pofSuche && window.pofSuche(m[1]); return 'Suche'; }
    return null;
  }
  sendB.onclick = function () {
    var text = ta.value.trim(); if (!text || imSenden) return; imSenden = true; try { senden(text); } finally { imSenden = false; } };
  function senden(text) { stopRec();
    var b = befehl(text); if (b) { closePanel(true); setText(''); toast(b); haptic('success'); return; }
    var api = window.pofOrbApi; if (!api) { toast('Noch nicht bereit, gleich nochmal.'); return; }
    var ctx = { wo: C.wo, mode: C.mode, seite: C.web || '', aufgabe: C.task ? C.task.num : null, markiert: C.sel ? C.sel.id : null, zeit: Date.now() };
    var ok;
    if (!navigator.onLine) { var Q = []; try { Q = JSON.parse(localStorage.getItem('pofOrbQ') || '[]'); } catch (e) {} Q.push({ text: text, ctx: ctx, ziel: ziel, task: C.task ? C.task.id : null }); try { localStorage.setItem('pofOrbQ', JSON.stringify(Q)); } catch (e) {}
      closePanel(true); setText(''); toast(Q.length + ' warten auf Netz – geht automatisch raus'); return; }
    if (gast()) { ok = api.addToBoardId && api.addToBoardId('betafeedback', '[' + (C.wo || 'App') + '] ' + text, ctx);
      if (ok) { closePanel(true); setText(''); toast('An pof geschickt – danke!'); haptic('success'); } else toast('Ging nicht – bitte pof Bescheid geben.'); return; }
    if (ziel === 'board' && C.task) ok = api.addToBoard(text, ctx);
    else ok = api.addToChat((C.web || C.mode !== 'chat') ? '[' + C.wo + '] ' + text : text, ctx);
    if (ok) { closePanel(true); setText(''); toast(ziel === 'board' && C.task ? 'Liegt auf dem Board · Claude sieht es' : 'Im Chat · Claude sieht, wo du warst'); haptic('success');
      if (/(muss (ich )?(noch|unbedingt)|dazu komm\w* ich noch|nicht vergessen|sollte ich noch)/i.test(text) && window.pofTodoTipp) window.pofTodoTipp(text); }
    else toast('Ging nicht – bist du angemeldet?');
  };

  /* ---------- Ohne Netz gesammelte Notizen nachschicken ---------- */
  function nachschicken() { var Q = []; try { Q = JSON.parse(localStorage.getItem('pofOrbQ') || '[]'); } catch (e) {} if (!Q.length || !navigator.onLine || !window.pofOrbApi) return;
    var rest = Q.filter(function (q) { try { return !(q.ziel === 'board' && q.task && window.pofOrbApi.addToBoardId ? window.pofOrbApi.addToBoardId(q.task, q.text, q.ctx) : window.pofOrbApi.addToChat((q.ctx && q.ctx.wo ? '[' + q.ctx.wo + '] ' : '') + q.text, q.ctx)); } catch (e) { return true; } });
    try { localStorage.setItem('pofOrbQ', JSON.stringify(rest)); } catch (e) {} if (Q.length > rest.length) toast((Q.length - rest.length) + ' Notizen nachgeschickt'); }
  addEventListener('online', function () { setTimeout(nachschicken, 1500); }); setTimeout(nachschicken, 4000);
  /* ---------- Wann die Kugel sich versteckt ---------- */
  function sichtbar() {
    var login = D.getElementById('login'), su = D.getElementById('suche'), pp = D.getElementById('pp');
    var weg = (login && !login.hidden) || (su && !su.hidden) || (pp && pp.classList.contains('on')) || B.classList.contains('chat') || B.classList.contains('vorschau') || !window.pofOrbApi;
    var wv = D.getElementById('wov'); if (vbQuelle && !(wv && wv.classList.contains('on'))) { vbQuelle = null; orb.classList.remove('vbmode'); }
    orb.classList.toggle('hide', !!weg);
    orb.setAttribute('aria-label', gast() ? 'Rückmeldung an pof' : 'Suchen oder mit Claude sprechen');
    if (weg && offen) closePanel(true);
  }
  new MutationObserver(sichtbar).observe(B, { attributes: true, attributeFilter: ['class'] });
  setInterval(sichtbar, 800); sichtbar();
})();
