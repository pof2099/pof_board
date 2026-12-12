/* Maker Space Übersicht: „Zuletzt gebaut“ groß, Werkzeuge mit deinem letzten Stand, und das Regal (endlos, leicht 3D). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var WZ = { vasen: ['Vase', 'vasen.html', 'pofVase3'], stapel: ['Stapel', 'stapel.html', 'pofStapel'], feuerzeug: ['Feuerzeug-Hülle', 'feuerzeug.html', 'pofFz'], pinnwand: ['Pinnwand', 'pinnwand.html', 'pofPinnwandEntwurf'], desk: ['Desk Organizer', 'desk.html', 'pofDesk'], druck: ['Gedruckt', '', ''] };
  var P = null; try { if (window.parent !== window && window.parent.claude) P = window.parent; } catch (e) {}
  var LOC = {}, LET = {}, REG = [], DRU = [], fil = '';
  try { LOC = JSON.parse(localStorage.getItem('pofMakerLetzte') || '{}'); } catch (e) {}
  try { REG = JSON.parse(localStorage.getItem('pofRegal') || '[]'); } catch (e) {}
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
    DRU.forEach(function (d) { L.push({ id: 'd' + d.id, wz: 'druck', name: d.titel || 'Druck', bild: d.bild, ts: d.ts || d.at || 0 }); });
    if (!REG.length) { var a = letzte(); Object.keys(a).forEach(function (k) { if (WZ[k]) L.push({ id: 'l' + k, wz: k, name: WZ[k][0] + ' (zuletzt)', bild: a[k].bild, bildUrl: a[k].bildUrl, daten: a[k].daten, ts: a[k].ts, letzte: 1 }); }); }
    return L.filter(function (x) { return !fil || x.wz === fil; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }
  function zeichne() {
    var L = eintraege(), n = L.length;
    var arten = {}; REG.concat(DRU.map(function () { return { wz: 'druck' }; })).forEach(function (x) { arten[x.wz] = (arten[x.wz] || 0) + 1; });
    $('rfil').innerHTML = '<button data-f="" class="' + (!fil ? 'on' : '') + '">Alle</button>' + Object.keys(arten).map(function (k) { return '<button data-f="' + k + '" class="' + (fil === k ? 'on' : '') + '">' + esc(WZ[k] ? WZ[k][0] : k) + ' · ' + arten[k] + '</button>'; }).join('');
    $('rgN').textContent = REG.length ? REG.length + ' Entwürfe' + (DRU.length ? ' · ' + DRU.length + ' gedruckt' : '') : '';
    $('rhint').hidden = REG.length > 0;
    var breit = innerWidth < 620 ? 2 : innerWidth < 900 ? 3 : 4, rows = Math.max(5, Math.ceil(n / breit)), h = '';
    if (!n) { $('rin').innerHTML = '<div class="brett"></div><div class="brett"></div><div class="brett"></div>'; return; }
    for (var r = 0; r < rows; r++) { h += '<div class="brett">'; for (var c = 0; c < breit; c++) { var i = r * breit + c, x = L[i % n], wd = i >= n; h += '<button class="obj' + (wd ? ' wdh' : '') + '" data-i="' + (i % n) + '"><img alt="" loading="lazy"><i>' + esc(x.name) + '</i></button>'; } h += '</div>'; }
    $('rin').innerHTML = h; $('rin').querySelectorAll('.obj').forEach(function (o) { bild(o.querySelector('img'), L[+o.dataset.i]); }); $('rin')._L = L; kippe();
  }
  // leicht gewölbt: Bretter oben/unten kippen weg, wie in einem hohen Regal
  var dx = 0;
  function kippe() { var R = $('regal'), mid = R.scrollTop + R.clientHeight / 2; R.querySelectorAll('.brett').forEach(function (b) { var c = b.offsetTop + b.offsetHeight / 2, d = (c - mid) / R.clientHeight; b.style.transform = 'rotateX(' + (-d * 28).toFixed(2) + 'deg) translateZ(' + (-Math.abs(d) * 160).toFixed(0) + 'px) rotateY(' + dx.toFixed(2) + 'deg)'; b.style.opacity = Math.max(.25, 1 - Math.abs(d) * .9).toFixed(2); }); }
  $('regal').addEventListener('scroll', function () { requestAnimationFrame(kippe); }, { passive: true });
  // endlos: unten angekommen → nach oben springen (nahtlos, weil sich die Reihen wiederholen)
  $('regal').addEventListener('scroll', function () { var R = $('regal'); if (R.scrollTop + R.clientHeight >= R.scrollHeight - 4 && R.scrollHeight > R.clientHeight * 1.6) { var L = $('rin')._L || [], br = innerWidth < 620 ? 2 : innerWidth < 900 ? 3 : 4; if (L.length) { var rowsReal = Math.ceil(L.length / br), bh = R.querySelector('.brett'); if (bh) R.scrollTop = Math.max(0, R.scrollTop - rowsReal * (bh.offsetHeight + 26)); } } }, { passive: true });
  $('regal').addEventListener('pointermove', function (e) { var r = this.getBoundingClientRect(); dx = ((e.clientX - r.left) / r.width - .5) * 10; kippe(); });
  $('regal').addEventListener('pointerleave', function () { dx = 0; kippe(); });
  $('rfil').onclick = function (e) { var b = e.target.closest('[data-f]'); if (!b) return; fil = b.dataset.f; zeichne(); };
  addEventListener('resize', function () { clearTimeout(window.__rz); window.__rz = setTimeout(zeichne, 200); });
  // Antippen: groß ansehen, weiterbauen, aus dem Regal nehmen
  var akt = null;
  $('rin').onclick = function (e) { var o = e.target.closest('.obj'); if (!o) return; akt = $('rin')._L[+o.dataset.i]; $('rsImg').removeAttribute('src'); bild($('rsImg'), akt);
    $('rsT').textContent = akt.name; $('rsS').textContent = (WZ[akt.wz] ? WZ[akt.wz][0] : '') + ' · ' + datum(akt.ts); $('rsGo').hidden = !(WZ[akt.wz] && WZ[akt.wz][1]); $('rsDel').hidden = !!akt.letzte || akt.wz === 'druck'; $('rs').hidden = false; };
  $('rsX').onclick = function () { $('rs').hidden = true; }; $('rs').onclick = function (e) { if (e.target === $('rs')) $('rs').hidden = true; };
  $('rsGo').onclick = function () { var w = WZ[akt.wz]; if (akt.daten) try { localStorage.setItem(w[2], akt.daten); } catch (e) {} location.href = w[1]; };
  $('rsDel').onclick = async function () { REG = REG.filter(function (r) { return r.id !== akt.id; }); try { localStorage.setItem('pofRegal', JSON.stringify(REG)); } catch (e) {} $('rs').hidden = true; zeichne();
    if (P) try { var db = await P.claude.use('db'), d = await db.doc('maker/regal').get(); if (d.exists) { var D = d.data(); D.list = (D.list || []).filter(function (r) { return r.id !== akt.id; }); await db.doc('maker/regal').set(D); } } catch (e) {} };
  letzte(); zeichne();
  (async function () { if (!P) return; try { var db = await P.claude.use('db');
    db.doc('maker/regal').onSnapshot(function (d) { if (!d.exists) return; var L = d.data().list || [], loc = {}; REG.forEach(function (r) { loc[r.id] = r; }); REG = L.map(function (r) { return loc[r.id] && loc[r.id].bildUrl && !r.bild ? Object.assign({}, r, { bildUrl: loc[r.id].bildUrl }) : r; }); zeichne(); });
    db.doc('maker/letzte').onSnapshot(function (d) { if (d.exists) { LET = d.data() || {}; letzte(); zeichne(); } });
    db.doc('maker/drucke').onSnapshot(function (d) { DRU = (d.exists && d.data().list) || []; zeichne(); });
  } catch (e) {} })();
})();
