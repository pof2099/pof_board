/* Maker Space Übersicht: „Zuletzt gebaut“ groß, Werkzeuge mit deinem letzten Stand, und das Regal (endlos, leicht 3D). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var WZ = { giesskanne: ['Gießkanne', 'giesskanne.html', 'pofGiesskanne'], schalter: ['Schalter-Abdeckung', 'schalter.html', 'pofSchalter'], vasen: ['Vase', 'vasen.html', 'pofVase3'], stapel: ['Stapel', 'stapel.html', 'pofStapel'], feuerzeug: ['Feuerzeug-Hülle', 'feuerzeug.html', 'pofFz'], pinnwand: ['Pinnwand', 'pinnwand.html', 'pofPinnwandEntwurf'], desk: ['Desk Organizer', 'desk.html', 'pofDesk'], schach: ['Schachbrett', 'schachbrett.html', 'pofSchach'], armband: ['Armband', 'armbaender.html', 'pofArmband'], ring: ['Ring', 'ringe.html', 'pofRing'], lampenfuss: ['Lampe', 'lampenfuss.html', 'pofLampenfuss'], topfset: ['Topf-Set', 'topfset.html', 'pofTopfset'], schilder: ['Schild', 'schilder.html', 'pofSchilder'], ersatz: ['Ersatzteil', 'ersatzteile.html', 'pofErsatz'], druck: ['Gedruckt', '', ''] };
  var P = null; try { if (window.parent !== window && window.parent.claude) P = window.parent; } catch (e) {}
  var LOC = {}, LET = {}, REG = [], DRU = [], fil = '';
  try { LOC = JSON.parse(localStorage.getItem('pofMakerLetzte') || '{}'); } catch (e) {}
  try { REG = JSON.parse(localStorage.getItem('pofRegal') || '[]'); if (!Array.isArray(REG)) REG = []; } catch (e) {}
  function bild(img, x) { if (x.bildUrl) img.src = x.bildUrl; else if (x.bild && P) (P.pofThumb || P.pofBlob)(x.bild, img); }
  function datum(t) { return t ? new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) : ''; }
  // Zuletzt gebaut + Werkzeug-Bilder: pro Werkzeug das neueste Bild OHNE Umgebung (Regal-Eintrag oder „zuletzt“ im White Cube),
  // freigestellt, damit man in der Kachel wirklich den Gegenstand sieht. Nur wenn es gar nichts Sauberes gibt, das alte Bild.
  function letzte() {
    var all = {}; Object.keys(LET).forEach(function (k) { all[k] = LET[k]; });
    Object.keys(LOC).forEach(function (k) { if (!all[k] || (LOC[k].ts || 0) >= (all[k].ts || 0)) all[k] = { bildUrl: LOC[k].bild, ts: LOC[k].ts, rein: LOC[k].rein, daten: all[k] && all[k].daten }; });
    var vor = {}; Object.keys(WZ).forEach(function (k) { var a = all[k], r = REG.filter(function (x) { return x.wz === k && (x.bild || x.bildUrl); }).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); })[0];
      var c = [a && a.rein ? a : null, r].filter(Boolean).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); })[0] || a; if (c) vor[k] = c; });
    var best = null; Object.keys(all).forEach(function (k) { if (WZ[k] && (!best || all[k].ts > all[best].ts)) best = k; });
    /* Werkzeug-Kacheln behalten ihr festes Icon (icons.js) – kein wechselndes Foto mehr */
    if (best) { $('zl').hidden = false; frei($('zlImg'), vor[best] || all[best]); $('zlT').textContent = WZ[best][0]; $('zlS').textContent = 'zuletzt am ' + datum(all[best].ts) + ', ' + new Date(all[best].ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); $('zlGo').href = WZ[best][1]; }
    return all;
  }
  function frei(img, x) { quelle(x, function (src) { freistellen(src, function (f) { img.src = f ? f.url : src; img.classList.toggle('frei', !!f); }); }); }
  // Regal
  var SORT = 'neu'; try { SORT = localStorage.getItem('pofRegalSort') || 'neu'; } catch (e) {}
  function farbwert(x) { var v = null; try { v = x.daten ? JSON.parse(x.daten) : null; } catch (e) {} if (!v) return 9999; var f = v.fil !== undefined ? v.fil : v.farbe !== undefined ? v.farbe : v.c;
    if (f === undefined || f === null) return 9999; var n = typeof f === 'number' ? f : parseInt(String(f).replace('#', ''), 16); if (isNaN(n)) return 9999;
    var r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d < .08) return 1000 + (1 - mx) * 100;   // Weiß, Grau, Schwarz ans Ende
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }
  var SORTF = { neu: function (a, b) { return (b.ts || 0) - (a.ts || 0); }, alt: function (a, b) { return (a.ts || 0) - (b.ts || 0); }, name: function (a, b) { return String(a.name).localeCompare(String(b.name), 'de'); },
    art: function (a, b) { return String(WZ[a.wz] ? WZ[a.wz][0] : a.wz).localeCompare(String(WZ[b.wz] ? WZ[b.wz][0] : b.wz), 'de') || (b.ts || 0) - (a.ts || 0); }, farbe: function (a, b) { return farbwert(a) - farbwert(b) || (b.ts || 0) - (a.ts || 0); } };
  function eintraege() {
    var L = REG.slice(); var ids = {}; L.forEach(function (r) { ids[r.id] = 1; });
    DRU.forEach(function (d) { L.push({ id: 'd' + d.id, wz: 'druck', art: d.art, name: d.titel || 'Druck', bild: d.bild, daten: d.daten ? JSON.stringify(d.daten) : null, ts: d.ts || d.at || 0 }); });
    if (!REG.length) { var a = letzte(); Object.keys(a).forEach(function (k) { if (WZ[k] && !(VERST[k] && VERST[k] >= (a[k].ts || 0))) L.push({ id: 'l' + k, wz: k, name: WZ[k][0] + ' (zuletzt)', bild: a[k].bild, bildUrl: a[k].bildUrl, daten: a[k].daten, ts: a[k].ts, rein: a[k].rein, letzte: 1 }); }); }
    L = L.filter(function (x) { return !fil || x.wz === fil; });
    return SORTF[SORT] ? L.sort(SORTF[SORT]) : L;   // „eigen“: Reihenfolge, wie du sie gezogen hast
  }
  var VERST = {}; try { VERST = JSON.parse(localStorage.getItem('pofRegalVersteckt') || '{}'); } catch (e) {}
  // Freistellen: Hintergrund (vom Rand aus gleichfarbig) und Bodenschatten werden durchsichtig, Objekt wird zugeschnitten
  var FREI = {};
  function freistellen(src, fertig) {
    if (FREI[src] !== undefined) { fertig(FREI[src]); return; }
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var W = Math.min(1000, im.naturalWidth), H = Math.round(W * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H;
        var g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H); var d = g.getImageData(0, 0, W, H), px = d.data;
        // Schon freigestellt geliefert (Lampe, durchsichtiger Rand): so lassen
        if (px[3] < 10 && px[W * 4 - 1] < 10 && px[(H - 1) * W * 4 + 3] < 10 && px[W * H * 4 - 1] < 10) { FREI[src] = { url: src, ar: W / H }; fertig(FREI[src]); return; }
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
  function groesse(x) { try { var v = x.daten ? JSON.parse(x.daten) : null; if (x.wz === 'vasen' && v) return v.h || 200; if (x.wz === 'stapel' && v && v.parts) return v.parts.reduce(function (t, p) { return t + (p.h || 0); }, 0) || 160; if (x.wz === 'desk' && v) return v.h || 45; if (x.wz === 'pinnwand' && v) return v.h || 280; } catch (e) {} return x.wz === 'lampenfuss' ? 275 : x.wz === 'feuerzeug' ? 85 : x.wz === 'druck' ? 180 : 200; }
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
    $('rin').innerHTML = h + '</div>'; $('rin')._L = L; if (window.__regalExtras) window.__regalExtras();
    if (window.__vitrine) { try { window.__vitrine.bauen(L, breit, document.getElementById('regal').dataset.m || 'eiche'); } catch (e) {} }
    else platzhalter(n, breit);
    $('rin').querySelectorAll('.obj[data-i]').forEach(function (o) { var x = L[+o.dataset.i], img = o.querySelector('img');
      quelle(x, function (src) { freistellen(src, function (f) { if (f) { img.src = f.url; } else { img.src = src; o.classList.add('foto'); o.querySelector('.sch').remove(); } }); }); });
    tiefe();
  }
  // Solange three.js lädt: Platz fürs 3D-Regal in der richtigen Höhe freihalten, statt erst das flache Regal zu zeigen und dann umzuspringen
  var hostV = $('vitrine'), wartH = innerHeight, webgl = false;
  try { var tc = document.createElement('canvas'); webgl = !!(tc.getContext('webgl2') || tc.getContext('webgl')); } catch (e) {}
  if (webgl && hostV) {
    var cs = document.createElement('style'); cs.textContent = '.vitrine.vwait{display:block!important;background:#f0ede7}.vitrine.vwait::after{content:"Regal wird eingeräumt …";position:absolute;inset:0;display:grid;place-items:center;color:#9a968e;font-size:13px}'; document.head.appendChild(cs);
    hostV.classList.add('vwait'); document.body.classList.add('v3d');
    setTimeout(function () { if (!window.__vitrine) { hostV.classList.remove('vwait'); hostV.style.height = ''; document.body.classList.remove('v3d'); } }, 12000);
  }
  function platzhalter(n, breit) { if (!hostV || !hostV.classList.contains('vwait')) return; var cols = Math.max(3, Math.min(breit, n)), rows = Math.max(1, Math.ceil(n / cols)), bw = cols * 270 + 276, bh = 486 + (rows - 1) * 318;
    hostV.style.height = Math.round(Math.min(wartH * .85, Math.max(260, hostV.clientWidth * bh / bw))) + 'px'; }
  // Tiefe beim Scrollen: Bretter über und unter der Mitte kippen leicht weg, wie in einem hohen Regal
  function tiefe() { var vh = innerHeight; document.querySelectorAll('#rin .brett').forEach(function (b) { var r = b.getBoundingClientRect(), d = ((r.top + r.height / 2) - vh / 2) / vh; d = Math.max(-1, Math.min(1, d));
      b.style.transform = 'rotateX(' + (-d * 9).toFixed(2) + 'deg) translateZ(' + (-Math.abs(d) * 60).toFixed(0) + 'px)'; b.style.opacity = (1 - Math.max(0, Math.abs(d) - .55) * .9).toFixed(2); }); }
  addEventListener('scroll', function () { requestAnimationFrame(tiefe); }, { passive: true });
  $('rfil').onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; fil = b.dataset.f; zeichne(); };
  // Nur neu zeichnen, wenn sich die Breite ändert – am Handy feuert „resize“ auch beim Scrollen (Adressleiste), das ließ das Regal springen
  var rzW = innerWidth; addEventListener('resize', function () { if (innerWidth === rzW) return; rzW = innerWidth; clearTimeout(window.__rz); window.__rz = setTimeout(zeichne, 200); });
  // Antippen: groß ansehen, weiterbauen, aus dem Regal nehmen
  var akt = null;
  window.pofRegalOeffne = function (i) { var o = $('rin').querySelector('.obj[data-i="' + i + '"]'); if (o) o.click(); };
  window.pofRegalApi = { oeffne: function (i) { window.pofRegalOeffne(i); }, breit: function () { return innerWidth < 520 ? 3 : innerWidth < 900 ? 4 : 5; }, hoehe: function (x) { return groesse(x); },
    bild: function (x, cb) { quelle(x, function (src) { var t = new Image(); t.onload = function () { freistellen(src, function (f) { if (f) cb(f.url, f.ar, true); else cb(src, t.naturalWidth / Math.max(1, t.naturalHeight), false); }); }; t.onerror = function () { cb(src, 1, false); }; t.src = src; }); }, neu: function () { zeichne(); } };
  $('rin').onclick = function (e) { var o = e.target.closest('.obj[data-i]'); if (!o) o = [].find.call($('rin').querySelectorAll('.obj[data-i]'), function (x) { var r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); if (!o) return; akt = $('rin')._L[+o.dataset.i]; $('rsImg').removeAttribute('src'); bild($('rsImg'), akt);
    $('rsT').textContent = akt.name; $('rsSt').innerHTML = akt.letzte || akt.wz === 'druck' ? '' : Object.keys(ST).map(function (k) { return '<button data-st="' + k + '" class="' + ((STATUS[akt.id] || 'idee') === k ? 'on' : '') + '">' + ST[k] + '</button>'; }).join(''); $('rsS').textContent = (WZ[akt.wz] ? WZ[akt.wz][0] : '') + ' · ' + datum(akt.ts); $('rsGo').hidden = !(akt.wz === 'druck' ? akt.daten : (WZ[akt.wz] && WZ[akt.wz][1])); $('rsDel').hidden = akt.wz === 'druck'; $('rsDel').textContent = akt.letzte ? 'Ausblenden' : 'Löschen'; $('rs').hidden = false; blatt(akt); };
  $('rsX').onclick = function () { $('rs').hidden = true; }; $('rs').onclick = function (e) { if (e.target === $('rs')) $('rs').hidden = true; };
  var ART = { giesskanne: 'giesskanne', schalter: 'schalter', vase: 'vasen', vasen: 'vasen', feuerzeug: 'feuerzeug', stapel: 'stapel', pinnwand: 'pinnwand', desk: 'desk', lampenfuss: 'lampenfuss', topfset: 'topfset', schilder: 'schilder', ersatz: 'ersatz', schach: 'schach', armband: 'armband', ring: 'ring' };
  $('rsGo').onclick = function () { var w = WZ[akt.wz === 'druck' ? ART[akt.art] || 'vasen' : akt.wz]; if (akt.daten) try { localStorage.setItem(w[2], akt.daten); } catch (e) {} location.href = w[1]; };
  // Speichern (Gerät + alle Geräte). Reihenfolge von REG = „Eigene Reihenfolge“.
  async function speichern() { try { localStorage.setItem('pofRegal', JSON.stringify(REG)); } catch (e) { try { localStorage.setItem('pofRegal', JSON.stringify(REG.map(function (r, i) { if (i > 8 && r.bild) { r = Object.assign({}, r); delete r.bildUrl; } return r; }))); } catch (x) {} }
    if (P) try { var db = await P.claude.use('db'); await db.doc('maker/regal').set({ list: REG.map(function (r) { r = Object.assign({}, r); delete r.bildUrl; return r; }), ts: Date.now() }); } catch (e) {} }
  // Löschen mit Rückfrage und „Rückgängig“
  function toast(t, knopf, fn) { var el = $('rToast'); clearTimeout(el._t); el.innerHTML = '<span>' + esc(t) + '</span>' + (knopf ? '<button type="button">' + esc(knopf) + '</button>' : ''); el.hidden = false;
    if (knopf) el.querySelector('button').onclick = function () { el.hidden = true; fn(); }; el._t = setTimeout(function () { el.hidden = true; }, 7000); }
  function loeschen(x) { if (!x) return;
    if (x.letzte) { if (!confirm('„' + x.name.replace(/ \(zuletzt\)$/, '') + '“ im Regal ausblenden?')) return; VERST[x.wz] = x.ts || Date.now(); try { localStorage.setItem('pofRegalVersteckt', JSON.stringify(VERST)); } catch (e) {} $('rs').hidden = true; zeichne();
      toast('Ausgeblendet', 'Rückgängig', function () { delete VERST[x.wz]; try { localStorage.setItem('pofRegalVersteckt', JSON.stringify(VERST)); } catch (e) {} zeichne(); }); return; }
    if (!confirm('„' + x.name + '“ wirklich aus dem Regal löschen?')) return;
    var pos = REG.findIndex(function (r) { return r.id === x.id; }); if (pos < 0) return; var weg = REG[pos]; REG.splice(pos, 1); $('rs').hidden = true; zeichne(); speichern();
    toast('„' + weg.name + '“ gelöscht', 'Rückgängig', function () { if (!REG.some(function (r) { return r.id === weg.id; })) REG.splice(Math.min(pos, REG.length), 0, weg); zeichne(); speichern(); }); }
  $('rsDel').onclick = function () { loeschen(akt); };
  // Sortieren
  function sortUi() { [].forEach.call($('rSort').querySelectorAll('[data-s]'), function (b) { b.classList.toggle('on', b.dataset.s === SORT); }); }
  $('rSort').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; SORT = b.dataset.s; try { localStorage.setItem('pofRegalSort', SORT); } catch (x) {} sortUi(); zeichne(); };
  // Ordnen & löschen: Liste zum Ziehen (Maus überall, Finger am Griff ⠿), × löscht
  var ordnen = false;
  $('rEdit').onclick = function () { ordnen = !ordnen; this.classList.toggle('on', ordnen); this.textContent = ordnen ? 'Fertig' : 'Ordnen & löschen'; liste(); };
  function liste() { var box = $('rOrd'); box.hidden = !ordnen; if (!ordnen) return;
    if (!REG.length) { box.innerHTML = '<p class="rhint" style="margin:0">Noch nichts im Regal. Im Werkzeug auf „Ins Regal“ tippen.</p>'; return; }
    var L = SORT === 'eigen' ? REG.slice() : REG.slice().sort(SORTF[SORT] || SORTF.neu);
    box.innerHTML = '<p class="rohint">Zum Umsortieren ziehen' + (SORT !== 'eigen' ? ' – dann gilt „Eigene“ Reihenfolge' : '') + '.</p><div class="rol">' + L.map(function (x) { return '<div class="rk" data-id="' + esc(x.id) + '"><span class="rg" title="Ziehen">⠿</span><span class="rki"><img alt=""></span><span class="rkn"><b>' + esc(x.name) + '</b><small>' + esc(WZ[x.wz] ? WZ[x.wz][0] : x.wz) + ' · ' + datum(x.ts) + '</small></span><button type="button" class="rkx" title="Löschen" aria-label="Löschen">×</button></div>'; }).join('') + '</div>';
    [].forEach.call(box.querySelectorAll('.rk'), function (el) { var x = REG.find(function (r) { return r.id === el.dataset.id; }); if (x) frei(el.querySelector('img'), x); }); }
  $('rOrd').addEventListener('click', function (e) { var b = e.target.closest('.rkx'); if (!b) return; var id = b.closest('.rk').dataset.id; loeschen(REG.find(function (r) { return r.id === id; })); });
  (function () { var zug = null;
    $('rOrd').addEventListener('pointerdown', function (e) { var el = e.target.closest('.rk'); if (!el || e.target.closest('.rkx') || (e.pointerType !== 'mouse' && !e.target.closest('.rg'))) return; e.preventDefault(); zug = { el: el, y: e.clientY }; el.classList.add('zieh'); el.setPointerCapture(e.pointerId); });
    $('rOrd').addEventListener('pointermove', function (e) { if (!zug) return; var u = document.elementFromPoint(e.clientX, e.clientY), t = u && u.closest('.rk'); if (!t || t === zug.el || t.parentNode !== zug.el.parentNode) return;
      var r = t.getBoundingClientRect(), nach = (e.clientY - r.top) / r.height > .5 || ((e.clientX - r.left) / r.width > .5 && Math.abs(e.clientY - (r.top + r.height / 2)) < r.height / 2); t.parentNode.insertBefore(zug.el, nach ? t.nextSibling : t); });
    function ende() { if (!zug) return; zug.el.classList.remove('zieh'); var ids = [].map.call($('rOrd').querySelectorAll('.rk'), function (el) { return el.dataset.id; }); zug = null;
      var neu = ids.map(function (id) { return REG.find(function (r) { return r.id === id; }); }).filter(Boolean); REG.forEach(function (r) { if (neu.indexOf(r) < 0) neu.push(r); });
      var anders = neu.some(function (r, i) { return r !== REG[i]; }); REG = neu; if (SORT !== 'eigen' || anders) { SORT = 'eigen'; try { localStorage.setItem('pofRegalSort', SORT); } catch (x) {} sortUi(); zeichne(); speichern(); } }
    $('rOrd').addEventListener('pointerup', ende); $('rOrd').addEventListener('pointercancel', ende); })();
  // Noch mit Umgebung fotografiert? → neu fotografieren (öffnet das Werkzeug kurz, macht das Bild im White Cube, kommt zurück)
  function umgebungCheck() { var alt = REG.filter(function (x) { return !x.rein && x.daten && WZ[x.wz] && WZ[x.wz][1]; }), offen = alt.length;
    if (!offen) { $('rUmg').hidden = true; return; }
    /* ältere Fotos (vor „ohne Umgebung“) erkennt man nicht sicher am Bild → alle älteren anbieten */
    $('rUmg').hidden = false; $('rUmg').querySelector('span').textContent = offen === 1 ? '1 älteres Foto im Regal zeigt evtl. noch die Umgebung.' : offen + ' ältere Fotos im Regal zeigen evtl. noch die Umgebung.'; $('rUmg')._ids = alt.map(function (x) { return x.id; }); }
  function neuFoto(ids) { if (!ids || !ids.length) return; speichern(); var alt = {}; try { alt = JSON.parse(sessionStorage.getItem('pofFotoAlt') || 'null') || {}; } catch (e) {}
    ids.forEach(function (id) { var x = REG.find(function (r) { return r.id === id; }); if (x && WZ[x.wz] && !(WZ[x.wz][2] in alt)) try { alt[WZ[x.wz][2]] = localStorage.getItem(WZ[x.wz][2]); } catch (e) {} });
    try { sessionStorage.setItem('pofFotoAlt', JSON.stringify(alt)); sessionStorage.setItem('pofFotoQ', JSON.stringify(ids)); } catch (e) {} weiterFoto(); }
  function weiterFoto() { var Q = []; try { Q = JSON.parse(sessionStorage.getItem('pofFotoQ') || '[]'); } catch (e) {}
    while (Q.length) { var id = Q.shift(), x = REG.find(function (r) { return r.id === id; }); try { sessionStorage.setItem('pofFotoQ', JSON.stringify(Q)); } catch (e) {}
      if (x && x.daten && WZ[x.wz] && WZ[x.wz][1]) { try { localStorage.setItem(WZ[x.wz][2], x.daten); } catch (e) {} location.href = WZ[x.wz][1] + location.search + '#foto=' + x.id; return true; } }
    // fertig: deine offenen Entwürfe wiederherstellen
    var alt = null; try { alt = JSON.parse(sessionStorage.getItem('pofFotoAlt') || 'null'); } catch (e) {}
    if (alt) { Object.keys(alt).forEach(function (k) { try { if (alt[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, alt[k]); } catch (e) {} }); try { sessionStorage.removeItem('pofFotoAlt'); sessionStorage.removeItem('pofFotoQ'); } catch (e) {} setTimeout(function () { toast('Fotos ohne Umgebung erneuert'); }, 300); }
    return false; }
  $('rUmg').querySelector('button').onclick = function () { neuFoto($('rUmg')._ids); };
  function blatt(x) { var b = $('rsFoto'); b.hidden = true; if (x.letzte || x.wz === 'druck' || !x.daten || !WZ[x.wz] || !WZ[x.wz][1]) return; if (!x.rein) { b.hidden = false; return; } quelle(x, function (src) { freistellen(src, function (f) { b.hidden = !!f; }); }); }
  $('rsFoto').onclick = function () { $('rs').hidden = true; neuFoto([akt.id]); };
  function extras() { sortUi(); liste(); umgebungCheck(); }
  window.__regalExtras = extras;
  if (weiterFoto()) return;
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
