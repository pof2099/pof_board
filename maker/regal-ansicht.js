/* Maker Space Übersicht: „Zuletzt gebaut“ groß, Werkzeuge mit deinem letzten Stand, und das Regal (endlos, leicht 3D). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var WZ = { vasen: ['Vase', 'vasen.html', 'pofVase3'], stapel: ['Stapel', 'stapel.html', 'pofStapel'], feuerzeug: ['Feuerzeug-Hülle', 'feuerzeug.html', 'pofFz'], pinnwand: ['Pinnwand', 'pinnwand.html', 'pofPinnwandEntwurf'], desk: ['Desk Organizer', 'desk.html', 'pofDesk'], druck: ['Gedruckt', '', ''] };
  var P = null; try { if (window.parent !== window && window.parent.claude) P = window.parent; } catch (e) {}
  var LOC = {}, LET = {}, REG = [], DRU = [], fil = '';
  try { LOC = JSON.parse(localStorage.getItem('pofMakerLetzte') || '{}'); } catch (e) {}
  try { REG = JSON.parse(localStorage.getItem('pofRegal') || '[]'); if (!Array.isArray(REG)) REG = []; } catch (e) {}
  function bild(img, x) { if (x.bildUrl) img.src = x.bildUrl; else if (x.bild && P) (P.pofThumb || P.pofBlob)(x.bild, img); }
  function datum(t) { return t ? new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) : ''; }
  // Zuletzt gebaut + Werkzeug-Bilder
  function letzte() {
    var all = {}; Object.keys(LET).forEach(function (k) { all[k] = LET[k]; });
    Object.keys(LOC).forEach(function (k) { if (!all[k] || (LOC[k].ts || 0) >= (all[k].ts || 0)) all[k] = { bildUrl: LOC[k].bild, ts: LOC[k].ts, daten: all[k] && all[k].daten }; });
    var best = null; Object.keys(all).forEach(function (k) { if (WZ[k] && (!best || all[k].ts > all[best].ts)) best = k; });
    document.querySelectorAll('.tool[data-wz]').forEach(function (a) { var x = all[a.dataset.wz]; if (!x) return; var i = a.querySelector('.ti'); i.classList.remove('ph'); i.innerHTML = '<img alt="">'; bild(i.firstChild, x); });
    if (best) { $('zl').hidden = false; bild($('zlImg'), all[best]); $('zlT').textContent = WZ[best][0]; $('zlS').textContent = 'zuletzt am ' + datum(all[best].ts) + ', ' + new Date(all[best].ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); $('zlGo').href = WZ[best][1]; }
    return all;
  }
  // Regal
  function eintraege() {
    var L = REG.slice(); var ids = {}; L.forEach(function (r) { ids[r.id] = 1; });
    DRU.forEach(function (d) { L.push({ id: 'd' + d.id, wz: 'druck', art: d.art, name: d.titel || 'Druck', bild: d.bild, daten: d.daten ? JSON.stringify(d.daten) : null, ts: d.ts || d.at || 0 }); });
    if (!REG.length) { var a = letzte(); Object.keys(a).forEach(function (k) { if (WZ[k]) L.push({ id: 'l' + k, wz: k, name: WZ[k][0] + ' (zuletzt)', bild: a[k].bild, bildUrl: a[k].bildUrl, daten: a[k].daten, ts: a[k].ts, letzte: 1 }); }); }
    return L.filter(function (x) { return !fil || x.wz === fil; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }
  // Freistellen: Hintergrund (vom Rand aus gleichfarbig) und Bodenschatten werden durchsichtig, Objekt wird zugeschnitten
  var FREI = {};
  function freistellen(src, fertig) {
    if (FREI[src] !== undefined) { fertig(FREI[src]); return; }
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var W = Math.min(640, im.naturalWidth), H = Math.round(W * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H;
        var g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H); var d = g.getImageData(0, 0, W, H), px = d.data;
        var bg = [0, 0, 0], k = 0; [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3], [W >> 1, 2]].forEach(function (q) { var i = (q[1] * W + q[0]) * 4; bg[0] += px[i]; bg[1] += px[i + 1]; bg[2] += px[i + 2]; k++; }); bg = bg.map(function (v) { return v / k; });
        var weg = new Uint8Array(W * H), st = [], n = 0;
        function hell(i) { var r = px[i], gg = px[i + 1], b = px[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dist = Math.abs(r - bg[0]) + Math.abs(gg - bg[1]) + Math.abs(b - bg[2]);
          return dist < 46 || (mx - mn < 18 && mx > 85 && dist < 190); }   // Hintergrund oder grauer Schatten
        for (var x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); } for (var y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
        while (st.length) { var p = st.pop(); if (weg[p]) continue; if (!hell(p * 4)) continue; weg[p] = 1; n++; var px2 = p % W, py = (p / W) | 0;
          if (px2 > 0) st.push(p - 1); if (px2 < W - 1) st.push(p + 1); if (py > 0) st.push(p - W); if (py < H - 1) st.push(p + W); }
        if (n < W * H * .35) { FREI[src] = null; fertig(null); return; }   // kein einfarbiger Hintergrund → als Foto zeigen
        var x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (var i = 0; i < W * H; i++) { if (weg[i]) { px[i * 4 + 3] = 0; continue; } var xx = i % W, yy = (i / W) | 0; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        // weiche Kante
        for (var j = W; j < W * H - W; j++) { if (weg[j]) continue; if (weg[j - 1] || weg[j + 1] || weg[j - W] || weg[j + W]) px[j * 4 + 3] = 150; }
        g.putImageData(d, 0, 0); var o = document.createElement('canvas'), cw = x1 - x0 + 1, ch = y1 - y0 + 1; o.width = cw; o.height = ch; o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
        FREI[src] = { url: o.toDataURL('image/png'), ar: cw / ch }; fertig(FREI[src]);
      } catch (e) { FREI[src] = null; fertig(null); }
    };
    im.onerror = function () { FREI[src] = null; fertig(null); }; im.src = src;
  }
  function quelle(x, cb) { if (x.bildUrl) { cb(x.bildUrl); return; } if (!x.bild || !P) return; var t = new Image(); t.onload = function () { cb(t.src); }; (P.pofBlob || P.pofThumb)(x.bild, t); }
  var ST = { idee: 'Idee', gedruckt: 'gedruckt', verschenkt: 'verschenkt', etsy: 'für Etsy' }, STATUS = {};
  try { STATUS = JSON.parse(localStorage.getItem('pofRegalStatus') || '{}'); } catch (e) {}
  // echte Größe: 1 Brett = 30 cm Höhe
  function hoehe(x) { var mm = groesse(x); return Math.max(.18, Math.min(.98, mm / 300)); }
  function groesse(x) { try { var v = x.daten ? JSON.parse(x.daten) : null; if (x.wz === 'vasen' && v) return v.h || 200; if (x.wz === 'stapel' && v && v.parts) return v.parts.reduce(function (t, p) { return t + (p.h || 0); }, 0) || 160; if (x.wz === 'desk' && v) return v.h || 45; if (x.wz === 'pinnwand' && v) return v.h || 280; } catch (e) {} return x.wz === 'feuerzeug' ? 85 : x.wz === 'druck' ? 180 : 200; }
  function hoeheAlt(x) { try { if (x.wz === 'vasen' && x.daten) { var v = JSON.parse(x.daten); return Math.max(.42, Math.min(.95, (v.h || 200) / 260)); } } catch (e) {} return x.wz === 'pinnwand' ? .9 : x.wz === 'feuerzeug' ? .5 : x.wz === 'desk' ? .45 : .78; }
  function zeichne() {
    var L = eintraege(), n = L.length;
    var arten = {}; REG.concat(DRU.map(function () { return { wz: 'druck' }; })).forEach(function (x) { arten[x.wz] = (arten[x.wz] || 0) + 1; });
    $('rfil').innerHTML = Object.keys(arten).length > 1 ? '<button data-f="" class="' + (!fil ? 'on' : '') + '">Alle</button>' + Object.keys(arten).map(function (k) { return '<button data-f="' + k + '" class="' + (fil === k ? 'on' : '') + '">' + esc(WZ[k] ? WZ[k][0] : k) + ' · ' + arten[k] + '</button>'; }).join('') : '';
    $('rgN').textContent = REG.length ? REG.length + (REG.length === 1 ? ' Entwurf' : ' Entwürfe') + (DRU.length ? ' · ' + DRU.length + ' gedruckt' : '') : '';
    $('rhint').hidden = REG.length > 0;
    var breit = innerWidth < 520 ? 3 : innerWidth < 900 ? 4 : 5, reihen = Math.max(2, Math.ceil((n + 1) / breit)), h = '<div class="wandR">';
    for (var r = 0; r < reihen; r++) { h += '<div class="brett" style="--n:' + breit + '">';
      for (var c = 0; c < breit; c++) { var i = r * breit + c;
        if (i < n) { var x = L[i], stt = STATUS[x.id]; h += '<button class="obj" data-i="' + i + '" style="--h:' + Math.round(hoehe(x) * 100) + '%">' + (stt && stt !== 'idee' ? '<span class="et ' + stt + '">' + ST[stt] + '</span>' : '') + '<span class="fig"><img alt="' + esc(x.name) + '"><i class="sch"></i></span><span class="cap"><b>' + esc(x.name.replace(/ \(zuletzt\)$/, '')) + '</b>' + (x.letzte ? 'zuletzt gebaut' : datum(x.ts)) + '</span></button>'; }
        else if (i === n) h += '<div class="obj leer"><a class="fig" href="vasen.html" title="Etwas Neues bauen">+</a><span class="cap">Platz für das Nächste</span></div>';
        else h += '<div class="obj leer" style="visibility:hidden"></div>'; }
      h += '<i class="bd"></i>' + (r === 0 ? '<span class="mass" style="height:100%">' + [0,5,10,15,20,25,30].map(function (c) { return '<i style="bottom:' + (c / 30 * 100) + '%"></i>' + (c % 10 === 0 && c ? '<b style="bottom:' + (c / 30 * 100) + '%;position:absolute">' + c + ' cm</b>' : ''); }).join('') + '</span>' : '') + '</div>'; }
    $('rin').innerHTML = h + '</div>'; $('rin')._L = L;
    if (window.__vitrine) { try { window.__vitrine.bauen(L, breit, document.getElementById('regal').dataset.m || 'eiche'); } catch (e) {} }
    $('rin').querySelectorAll('.obj[data-i]').forEach(function (o) { var x = L[+o.dataset.i], img = o.querySelector('img');
      quelle(x, function (src) { freistellen(src, function (f) { if (f) { img.src = f.url; } else { img.src = src; o.classList.add('foto'); o.querySelector('.sch').remove(); } }); }); });
    tiefe();
  }
  // Tiefe beim Scrollen: Bretter über und unter der Mitte kippen leicht weg, wie in einem hohen Regal
  function tiefe() { var vh = innerHeight; document.querySelectorAll('#rin .brett').forEach(function (b) { var r = b.getBoundingClientRect(), d = ((r.top + r.height / 2) - vh / 2) / vh; d = Math.max(-1, Math.min(1, d));
      b.style.transform = 'rotateX(' + (-d * 9).toFixed(2) + 'deg) translateZ(' + (-Math.abs(d) * 60).toFixed(0) + 'px)'; b.style.opacity = (1 - Math.max(0, Math.abs(d) - .55) * .9).toFixed(2); }); }
  addEventListener('scroll', function () { requestAnimationFrame(tiefe); }, { passive: true });
  $('rfil').onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; fil = b.dataset.f; zeichne(); };
  addEventListener('resize', function () { clearTimeout(window.__rz); window.__rz = setTimeout(zeichne, 200); });
  // Antippen: groß ansehen, weiterbauen, aus dem Regal nehmen
  var akt = null;
  window.pofRegalOeffne = function (i) { var o = $('rin').querySelector('.obj[data-i="' + i + '"]'); if (o) o.click(); };
  window.pofRegalApi = { oeffne: function (i) { window.pofRegalOeffne(i); }, breit: function () { return innerWidth < 520 ? 3 : innerWidth < 900 ? 4 : 5; }, hoehe: function (x) { return groesse(x); },
    bild: function (x, cb) { quelle(x, function (src) { freistellen(src, function (f) { if (f) cb(f.url, f.ar); else cb(src, 1); }); }); }, neu: function () { zeichne(); } };
  $('rin').onclick = function (e) { var o = e.target.closest('.obj[data-i]'); if (!o) o = [].find.call($('rin').querySelectorAll('.obj[data-i]'), function (x) { var r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); if (!o) return; akt = $('rin')._L[+o.dataset.i]; $('rsImg').removeAttribute('src'); bild($('rsImg'), akt);
    $('rsT').textContent = akt.name; $('rsSt').innerHTML = akt.letzte || akt.wz === 'druck' ? '' : Object.keys(ST).map(function (k) { return '<button data-st="' + k + '" class="' + ((STATUS[akt.id] || 'idee') === k ? 'on' : '') + '">' + ST[k] + '</button>'; }).join(''); $('rsS').textContent = (WZ[akt.wz] ? WZ[akt.wz][0] : '') + ' · ' + datum(akt.ts); $('rsGo').hidden = !(akt.wz === 'druck' ? akt.daten : (WZ[akt.wz] && WZ[akt.wz][1])); $('rsDel').hidden = !!akt.letzte || akt.wz === 'druck'; $('rs').hidden = false; };
  $('rsX').onclick = function () { $('rs').hidden = true; }; $('rs').onclick = function (e) { if (e.target === $('rs')) $('rs').hidden = true; };
  var ART = { vase: 'vasen', vasen: 'vasen', feuerzeug: 'feuerzeug', stapel: 'stapel', pinnwand: 'pinnwand', desk: 'desk' };
  $('rsGo').onclick = function () { var w = WZ[akt.wz === 'druck' ? ART[akt.art] || 'vasen' : akt.wz]; if (akt.daten) try { localStorage.setItem(w[2], akt.daten); } catch (e) {} location.href = w[1]; };
  $('rsDel').onclick = async function () { REG = REG.filter(function (r) { return r.id !== akt.id; }); try { localStorage.setItem('pofRegal', JSON.stringify(REG)); } catch (e) {} $('rs').hidden = true; zeichne();
    if (P) try { var db = await P.claude.use('db'), d = await db.doc('maker/regal').get(); if (d.exists) { var D = d.data(); D.list = (D.list || []).filter(function (r) { return r.id !== akt.id; }); await db.doc('maker/regal').set(D); } } catch (e) {} };
  letzte(); zeichne();
  (async function () { if (!P) return; try { var db = await P.claude.use('db');
    db.doc('maker/regal').onSnapshot(function (d) { if (!d.exists) return; var L = d.data().list || [], loc = {}; REG.forEach(function (r) { loc[r.id] = r; }); REG = L.map(function (r) { return loc[r.id] && loc[r.id].bildUrl && !r.bild ? Object.assign({}, r, { bildUrl: loc[r.id].bildUrl }) : r; }); zeichne(); });
    db.doc('maker/letzte').onSnapshot(function (d) { if (d.exists) { LET = d.data() || {}; letzte(); zeichne(); } });
    db.doc('maker/drucke').onSnapshot(function (d) { DRU = (d.exists && d.data().list) || []; zeichne(); });
  } catch (e) {} })();
})();

(function () {
  var $ = function (i) { return document.getElementById(i); };
  // Status setzen
  $('rsSt').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b) return; var t = $('rsT').textContent, L = $('rin')._L || [], x = L.find(function (y) { return y.name === t; }); if (!x) return;
    var S = {}; try { S = JSON.parse(localStorage.getItem('pofRegalStatus') || '{}'); } catch (er) {} S[x.id] = b.dataset.st; try { localStorage.setItem('pofRegalStatus', JSON.stringify(S)); } catch (er) {}
    [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); });
    try { var P = window.parent; P.claude.use('db').then(function (db) { db.doc('maker/regal_status').set({ s: S, ts: Date.now() }); }); } catch (er) {}
    setTimeout(function () { location.reload(); }, 250); });
  // Material
  var m = 'eiche'; try { m = localStorage.getItem('pofRegalMat') || 'eiche'; } catch (e) {}
  function mat(k) { m = k; $('regal').dataset.m = k; [].forEach.call($('rMat').children, function (b) { b.classList.toggle('on', b.dataset.m === k); }); try { localStorage.setItem('pofRegalMat', k); } catch (e) {} }
  $('rMat').onclick = function (e) { var b = e.target.closest('[data-m]'); if (b) mat(b.dataset.m); }; mat(m);
  // Brett als Bild (4:5, für Instagram)
  $('rBild').onclick = async function () {
    var objs = [].slice.call(document.querySelectorAll('#rin .brett')[0] ? document.querySelectorAll('#rin .brett')[0].querySelectorAll('.obj[data-i] img') : []).filter(function (i) { return i.complete && i.naturalWidth; });
    if (!objs.length) { this.textContent = 'Noch nichts im Regal'; return; }
    var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), cs = getComputedStyle($('regal'));
    g.fillStyle = '#f4f3f0'; g.fillRect(0, 0, W, H); var boardY = H * .68, n = objs.length, slot = (W - 160) / n;
    objs.forEach(function (im, i) { var hh = Math.min(H * .5, (slot - 30) * im.naturalHeight / im.naturalWidth), ww = hh * im.naturalWidth / im.naturalHeight; var x = 80 + slot * i + (slot - ww) / 2;
      g.save(); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + ww / 2, boardY - 2, ww * .38, 8, 0, 0, Math.PI * 2); g.fill(); g.restore(); g.drawImage(im, x, boardY - hh, ww, hh); });
    g.fillStyle = cs.getPropertyValue('--pb1') || '#ecdcc2'; g.fillRect(40, boardY, W - 80, 6); g.fillStyle = cs.getPropertyValue('--pb2') || '#cdb28b'; g.fillRect(40, boardY + 6, W - 80, 16);
    g.fillStyle = '#151515'; g.font = '300 44px -apple-system,system-ui,sans-serif'; g.fillText('pof', 60, H - 70);
    var b = await new Promise(function (r) { c.toBlob(r, 'image/jpeg', .92); }), f = new File([b], 'pof_regal.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) {} }
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'pof_regal.jpg'; a.click(); };
})();

// Etsy-Angebot aus einem Regal-Objekt: Titel, Beschreibung, 13 Tags, Preis aus dem Preisrechner
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var FARBE = { d2462f: 'Rot', f2f0ea: 'Weiß', '1f1f21': 'Schwarz', '8a8d92': 'Grau', d8c2a0: 'Beige', e9a3b5: 'Rosa', '3f9a5c': 'Grün', '2f6fd0': 'Blau', f2c633: 'Gelb', f08a24: 'Orange', c9b8e8: 'Lila', '8a5a3c': 'Braun' };
  var FORM = { bauch: 'bauchige', zylinder: 'gerade', kegel: 'konische', tulpe: 'Tulpen-', flasche: 'Flaschen-', eigen: 'eigene' }, MUST = { rippe: 'gerippt', kapsel: 'mit Noppen', schuppe: 'mit Schuppenmuster', stachel: 'mit Stacheln', glatt: 'glatt' };
  function preis(wz) { try { var F = JSON.parse(localStorage.getItem('pofFinanzen') || '{}'); var p = (F.prod || []).find(function (x) { return new RegExp(wz === 'vasen' ? 'vase' : wz, 'i').test(x.n); }); if (p) return p.p; } catch (e) {} return { vasen: 45, stapel: 39, feuerzeug: 14, pinnwand: 59, desk: 35 }[wz] || 30; }
  function angebot(x) { var v = {}; try { v = x.daten ? JSON.parse(x.daten) : {}; } catch (e) {} var hex = typeof v.fil === 'number' ? v.fil.toString(16).padStart(6, '0') : String(v.fil || '').replace('#', ''), farbe = FARBE[hex] || '';
    var t, d, tags;
    if (x.wz === 'vasen') { t = 'Vase ' + (MUST[v.muster] || '') + ' ' + farbe + ' · ' + (v.h || 200) / 10 + ' cm · 3D-gedruckt, minimalistisch, Blumenvase modern';
      d = 'Eine ' + (FORM[v.form] || '') + ' Vase, ' + (MUST[v.muster] || '') + ', in ' + (farbe || 'deiner Wunschfarbe') + '. Entworfen und gedruckt in meinem Studio (studio pof).\n\n• Höhe ca. ' + ((v.h || 200) / 10) + ' cm, Durchmesser ca. ' + ((v.d || 110) / 10) + ' cm\n• Material: PLA (pflanzenbasiert)\n• Für Trockenblumen; für frische Blumen ein Glas hineinstellen (nicht wasserdicht)\n• Nicht spülmaschinenfest, nicht über 50 °C\n\nJedes Stück wird nach Bestellung gedruckt – kleine Linien der Schichten gehören dazu.';
      tags = ['vase modern', '3d druck vase', 'minimalistisch', 'blumenvase', 'deko vase', 'vase ' + (farbe || 'farbig').toLowerCase(), 'trockenblumen vase', 'geschenk', 'wohnzimmer deko', 'skandinavisch', 'design vase', v.muster === 'rippe' ? 'gerippte vase' : 'muster vase', 'studio pof']; }
    else { var n = { stapel: 'Kerzenhalter / Totem', feuerzeug: 'Feuerzeug-Hülle', pinnwand: 'Pinnwand mit Halterungen', desk: 'Desk Organizer' }[x.wz] || 'Objekt';
      t = n + ' ' + farbe + ' · 3D-gedruckt · studio pof'; d = n + ' aus meinem Studio, 3D-gedruckt aus PLA. Entworfen von mir, gedruckt nach Bestellung.\n\n• Material: PLA\n• Nicht spülmaschinenfest';
      tags = [n.toLowerCase().split(' ')[0], '3d druck', 'design', 'geschenk', 'schreibtisch', 'minimalistisch', 'deko', 'studio pof', 'handgemacht', 'modern', 'organizer', 'farbig', 'pla']; }
    if (v.lampe) d += '\n\nSICHERHEIT: Nur mit LED-Leuchtmittel verwenden (max. 8 W, E27). Fassung, Kabel und Leuchtmittel sind nicht enthalten. Nicht unbeaufsichtigt leuchten lassen.';
    tags = tags.map(function (g) { return g.slice(0, 20); }).slice(0, 13);
    /* Gleicher Preis wie im Shop, Etsy-Gebühren eingerechnet (ca. 6,5 % + 4 % + 0,30 € + 0,19 € Einstellgebühr) */
    var shopP = shopPreis(x) || preis(x.wz), etsyP = Math.ceil((shopP + 0.49) / (1 - 0.105));
    var bilder = ['1 · Freisteller vorne (weißer Grund)', '2 · schräg von oben – zeigt das Muster', '3 · im Raum (Regal oder Esstisch) – zeigt die Größe', '4 · Detail Schichtlinien', '5 · Hand/Maßstab'];
    var alt = bilder.map(function (b, i) { return 'Bild ' + (i + 1) + ' Alt-Text: ' + t.split(' · ')[0] + ' ' + ['von vorne auf hellem Grund', 'schräg von oben, Muster sichtbar', 'auf einem Regal im Wohnzimmer', 'Nahaufnahme der 3D-Druck-Schichten', 'in der Hand für die Größe'][i]; });
    return 'TITEL\n' + t.replace(/\s+/g, ' ').trim() + '\n\nPREIS\n' + etsyP.toLocaleString('de-DE') + ' € (Shop: ' + shopP.toLocaleString('de-DE') + ' € – auf Etsy mit Gebühren, damit dir gleich viel bleibt)\n\nBESCHREIBUNG\n' + d + '\n\nTAGS (13)\n' + tags.join(', ') + '\n\nBILDER (Reihenfolge)\n' + bilder.join('\n') + '\n\nALT-TEXTE\n' + alt.join('\n'); }
  function shopPreis(x) { try { var K = window.__pofKatalog || []; var y = K.find(function (k) { return k.name === x.name; }); return y ? y.preis : 0; } catch (e) { return 0; } }
  new MutationObserver(function () { var sh = $('rs'); if (sh.hidden) return; var t = $('rsT').textContent, L = $('rin')._L || [], x = L.find(function (y) { return y.name === t; }); var S = {}; try { S = JSON.parse(localStorage.getItem('pofRegalStatus') || '{}'); } catch (e) {}
    $('rsEtsy').innerHTML = x && x.wz !== 'roboter' ? '<button class="etsyb" id="etsyGo">Etsy-Angebot schreiben</button>' : ''; var b = $('etsyGo'); if (!b) return;
    b.onclick = async function () { var txt = angebot(x); var pre = document.createElement('div'); pre.className = 'etsyt'; pre.textContent = txt; $('rsEtsy').appendChild(pre); try { await navigator.clipboard.writeText(txt); b.textContent = 'Kopiert – in Etsy einfügen'; } catch (e) { b.textContent = 'Text unten markieren und kopieren'; } }; }).observe($('rs'), { attributes: true, attributeFilter: ['hidden'] });
})();
