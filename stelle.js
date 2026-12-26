/* Bild der Stelle (v102, v156): zeichnet den sichtbaren Ausschnitt der App auf eine Leinwand, damit Claude sieht, was du siehst.
   Webseiten dürfen kein Bildschirmfoto machen. Darum werden Flächen, Linien, Schrift, Bilder, Zeichen und 3D-Ansichten nachgezeichnet,
   auch in der gerade geöffneten Unter-App. Passwortfelder und alles mit data-privat bleiben leer. Geladen wird die Datei erst, wenn die Kugel sie braucht.
   pofStelle({x,y}) → Promise<Blob|null> (JPEG); mit x,y kommt ein Ring um die Stelle. */
(function () {
  'use strict';
  var OHNE = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TEMPLATE: 1, NOSCRIPT: 1, HEAD: 1 }, WEG = '#pofOrb,#pofOrbP,#pofOrbT,.hgeist,[data-privat]';
  var x, W, H, worte, probe;
  var leer = function (c) { return !c || c === 'transparent' || /,\s*0\)$|\/\s*0\)$/.test(c); };
  var draussen = function (r, ox, oy) { return r.right + ox < 0 || r.left + ox > W || r.bottom + oy < 0 || r.top + oy > H; };
  function form(r, cs, ox, oy, d) { d = d || 0; var g = function (v) { return Math.max(0, Math.min(parseFloat(v) || 0, r.width / 2, r.height / 2) - d); }, X = r.left + ox + d, Y = r.top + oy + d, w = Math.max(0, r.width - 2 * d), h = Math.max(0, r.height - 2 * d); x.beginPath();
    if (x.roundRect) x.roundRect(X, Y, w, h, [g(cs.borderTopLeftRadius), g(cs.borderTopRightRadius), g(cs.borderBottomRightRadius), g(cs.borderBottomLeftRadius)]); else x.rect(X, Y, w, h); }
  function kasten(r, cs, ox, oy) {
    var bg = cs.backgroundColor, bi = cs.backgroundImage, m = bi && bi !== 'none' && /gradient/.test(bi) && bi.match(/rgba?\([^)]+\)/);
    if (!leer(bg)) { x.fillStyle = bg; form(r, cs, ox, oy); x.fill(); }
    if (m && !leer(m[0])) { x.fillStyle = m[0]; form(r, cs, ox, oy); x.fill(); }
    var S = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) { var w = parseFloat(cs['border' + s + 'Width']) || 0; return cs['border' + s + 'Style'] === 'none' || leer(cs['border' + s + 'Color']) ? [0] : [w, cs['border' + s + 'Color'], cs['border' + s + 'Style']]; });
    if (S.every(function (s) { return s[0] && s[0] === S[0][0] && s[1] === S[0][1]; })) { x.strokeStyle = S[0][1]; x.lineWidth = S[0][0]; x.setLineDash(S[0][2] === 'dashed' ? [5, 4] : []); form(r, cs, ox, oy, S[0][0] / 2); x.stroke(); x.setLineDash([]); return; }
    var L = r.left + ox, T = r.top + oy, R = r.right + ox, B = r.bottom + oy;
    [[L, T, r.width, S[0][0]], [R - S[1][0], T, S[1][0], r.height], [L, B - S[2][0], r.width, S[2][0]], [L, T, S[3][0], r.height]].forEach(function (q, i) { if (S[i][0]) { x.fillStyle = S[i][1]; x.fillRect(q[0], q[1], q[2], q[3]); } });
  }
  function rein(el) { try { if (!probe) { probe = document.createElement('canvas'); probe.width = probe.height = 6; } var p = probe.getContext('2d', { willReadFrequently: true }); p.clearRect(0, 0, 6, 6); p.drawImage(el, 0, 0, 6, 6); var d = p.getImageData(0, 0, 6, 6).data, a = 0; for (var i = 3; i < d.length; i += 4) a += d[i]; return a ? 'da' : 'blank'; } catch (e) { probe = null; return 'fremd'; } }
  function bild(el, r, cs, ox, oy) {
    var nw = el.naturalWidth || el.videoWidth || el.width, nh = el.naturalHeight || el.videoHeight || el.height; if (!nw || !nh || !r.width) return;
    var z = rein(el); if (z !== 'da') { x.fillStyle = 'rgba(128,128,128,.22)'; form(r, cs, ox, oy); x.fill(); if (r.width > 90) { x.fillStyle = 'rgba(128,128,128,.9)'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText(el.tagName === 'CANVAS' ? '3D-Ansicht' : 'Bild', r.left + ox + r.width / 2, r.top + oy + r.height / 2); x.textAlign = 'left'; } return; }
    var f = cs.objectFit, k = f === 'cover' ? Math.max(r.width / nw, r.height / nh) : f === 'contain' ? Math.min(r.width / nw, r.height / nh) : 0, w = k ? nw * k : r.width, h = k ? nh * k : r.height;
    x.save(); form(r, cs, ox, oy); x.clip(); x.drawImage(el, r.left + ox + (r.width - w) / 2, r.top + oy + (r.height - h) / 2, w, h); x.restore();
  }
  function pfad(p) { var a = function (n) { return parseFloat(p.getAttribute(n)) || 0; }; switch (p.tagName.toLowerCase()) {
    case 'path': return p.getAttribute('d'); case 'line': return 'M' + a('x1') + ' ' + a('y1') + 'L' + a('x2') + ' ' + a('y2');
    case 'rect': return 'M' + a('x') + ' ' + a('y') + 'h' + a('width') + 'v' + a('height') + 'h-' + a('width') + 'z';
    case 'circle': case 'ellipse': var rx = a('rx') || a('r'), ry = a('ry') || a('r'); return 'M' + (a('cx') - rx) + ' ' + a('cy') + 'a' + rx + ' ' + ry + ' 0 1 0 ' + 2 * rx + ' 0a' + rx + ' ' + ry + ' 0 1 0 ' + -2 * rx + ' 0';
    default: var q = (p.getAttribute('points') || '').trim(); return q && 'M' + q + (p.tagName.toLowerCase() === 'polygon' ? 'z' : ''); } }
  function svg(el, win, ox, oy) { var L = el.querySelectorAll('path,line,rect,circle,ellipse,polyline,polygon'); if (L.length > 1500) return;
    L.forEach(function (p) { try { if (p.closest('defs,clipPath,mask')) return; var c = win.getComputedStyle(p), m = p.getScreenCTM(), d = pfad(p); if (!m || !d || c.display === 'none' || c.visibility === 'hidden') return;
      x.save(); x.globalAlpha *= +c.opacity; x.transform(m.a, m.b, m.c, m.d, m.e + ox, m.f + oy); var P = new Path2D(d);
      if (c.fill !== 'none' && !/^url/.test(c.fill)) { x.globalAlpha *= +c.fillOpacity; x.fillStyle = c.fill; x.fill(P, c.fillRule); }
      var w = parseFloat(c.strokeWidth); if (c.stroke !== 'none' && !/^url/.test(c.stroke) && w) { x.strokeStyle = c.stroke; x.lineCap = c.strokeLinecap; x.lineJoin = c.strokeLinejoin; x.lineWidth = c.vectorEffect === 'non-scaling-stroke' ? w / (Math.hypot(m.a, m.b) || 1) : w; x.stroke(P); }
      x.restore(); } catch (e) { x.restore(); } }); }
  function schrift(cs) { x.font = (cs.fontStyle === 'normal' ? '' : cs.fontStyle + ' ') + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; x.fillStyle = cs.color; try { x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (e) {} }
  function zeile(t, X, Y, h) { var m = x.measureText('x'), a = m.fontBoundingBoxAscent || h * .74, b = m.fontBoundingBoxDescent || h * .22; x.fillText(t, X, Y + (h - a - b) / 2 + a); }
  function text(n, cs, ox, oy) { var t = n.nodeValue; if (!/\S/.test(t) || worte > 5000) return; var g = n.ownerDocument.createRange(), re = /\S+/g, m, Z = null, L = [];
    while ((m = re.exec(t))) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); var q = g.getClientRects()[0]; worte++; if (!q || !q.width) continue; if (draussen(q, ox, oy)) { if (q.top + oy > H) break; continue; }
      if (Z && Math.abs(Z.y - q.top) < 2) Z.t += ' ' + m[0]; else L.push(Z = { t: m[0], x: q.left, y: q.top, h: q.height }); }
    if (!L.length) return; schrift(cs); var u = cs.textTransform; L.forEach(function (z) { zeile(u === 'uppercase' ? z.t.toUpperCase() : z.t, z.x + ox, z.y + oy, z.h); }); }
  function male(el, win, ox, oy) {
    if (OHNE[el.tagName] || (el.matches && el.matches(WEG))) return; var cs = win.getComputedStyle(el), op = +cs.opacity; if (cs.display === 'none' || op < .02) return;
    var r = el.getBoundingClientRect(), klar = cs.visibility !== 'hidden', schneidet = cs.overflowX !== 'visible' && el.tagName !== 'BODY' && el.tagName !== 'HTML';
    if (cs.display !== 'contents' && draussen(r, ox, oy) && (schneidet || !el.childElementCount)) return;
    x.save(); x.globalAlpha *= op; if (klar && r.width && r.height && cs.display !== 'inline') kasten(r, cs, ox, oy); else if (klar && !leer(cs.backgroundColor)) kasten(r, cs, ox, oy);
    var T = el.tagName;
    if (klar && (T === 'IMG' || T === 'CANVAS' || T === 'VIDEO')) bild(el, r, cs, ox, oy);
    else if (T === 'svg' || T === 'SVG') { if (klar) svg(el, win, ox, oy); }
    else if (T === 'IFRAME') { try { var d = el.contentDocument, w = el.contentWindow; if (d && d.body && klar) { x.beginPath(); x.rect(r.left + ox, r.top + oy, r.width, r.height); x.clip(); var hb = w.getComputedStyle(d.documentElement).backgroundColor; if (!leer(hb)) { x.fillStyle = hb; x.fillRect(r.left + ox, r.top + oy, r.width, r.height); } male(d.body, w, r.left + ox, r.top + oy); } } catch (e) {} }
    else if (klar && (T === 'INPUT' || T === 'TEXTAREA' || T === 'SELECT')) { var v = T === 'SELECT' ? (el.selectedOptions[0] || {}).text : el.type === 'password' ? '' : /^(checkbox|radio|range|color|file|hidden)$/.test(el.type) ? '' : el.value || el.placeholder; if (v) { schrift(cs); if (!el.value) x.globalAlpha *= .55; x.beginPath(); x.rect(r.left + ox, r.top + oy, r.width, r.height); x.clip(); String(v).split('\n').slice(0, 12).forEach(function (z, i) { var h = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4; zeile(z, r.left + ox + (parseFloat(cs.paddingLeft) || 0), T === 'TEXTAREA' ? r.top + oy + (parseFloat(cs.paddingTop) || 0) + i * h : r.top + oy + (r.height - h) / 2, h); }); } }
    else { if (schneidet) { form(r, cs, ox, oy); x.clip(); }
      var spaeter = []; el.childNodes.forEach(function (n) { if (n.nodeType === 3) { if (klar) text(n, cs, ox, oy); return; } if (n.nodeType !== 1 || OHNE[n.tagName]) return; var c = win.getComputedStyle(n); if (c.position !== 'static') spaeter.push([parseInt(c.zIndex, 10) || 0, spaeter.length, n]); else male(n, win, ox, oy); });
      spaeter.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (q) { male(q[2], win, ox, oy); }); }
    x.restore(); }
  var takt = function (w) { return new Promise(function (ok) { var t = setTimeout(ok, 160); w.requestAnimationFrame(function () { clearTimeout(t); ok(); }); }); };
  window.pofStelle = async function (o) { o = o || {}; try {
    W = innerWidth; H = innerHeight; worte = 0; var S = W < 760 ? 1.5 : Math.min(1, 1400 / W), c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); x = c.getContext('2d'); x.scale(S, S); x.textBaseline = 'alphabetic';
    /* 3D-Bilder sind nur im selben Takt lesbar, in dem sie gezeichnet wurden: die Seite einmal neu zeichnen lassen und direkt danach malen */
    var f = document.getElementById('wovF'), w = window; try { if (f && f.contentDocument && f.contentDocument.querySelector('canvas') && document.getElementById('wov').classList.contains('on')) { w = f.contentWindow; w.dispatchEvent(new w.Event('resize')); await takt(w); } } catch (e) { w = window; }
    await takt(w); x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, W, H); male(document.body, window, 0, 0);
    if (o.x != null) { x.globalAlpha = 1; x.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--mark').trim() || '#e2261a'; x.lineWidth = 4; x.beginPath(); x.ellipse(o.x, o.y, 40, 36, -.2, 0, 2 * Math.PI); x.stroke(); }
    return await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .78); }); } catch (e) { return null; } };
})();
