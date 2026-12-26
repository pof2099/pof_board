/* Meine Filamente: Die Farbauswahl in jedem Maker-Werkzeug zeigt zuerst die Rollen aus „Aufträge & Lager“
   (mit Rest-Gramm). Andere Farben liegen hinter „+ weitere Farben“. Ohne Rollen bleibt alles wie es war. */
(function () {
  var D = null; try { D = JSON.parse(localStorage.getItem('pofAuftraege') || 'null'); } catch (e) {}
  var hex = function (c) { c = String(c || '').replace('#', '').toLowerCase(); return c.length === 3 ? c.split('').map(function (x) { return x + x; }).join('') : c; };
  var rgb = function (h) { h = hex(h); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  var abst = function (a, b) { a = rgb(a); b = rgb(b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  window.pofRolleFuer = function (farbe) { var L = (D && D.lager) || [], best = null, bd = 1e9; if (typeof farbe === 'number') farbe = farbe.toString(16).padStart(6, '0');
    L.forEach(function (r) { var d = abst(r.c, farbe); if (d < bd && r.g > 0) { bd = d; best = r; } }); return bd < 70 ? best : null; };
  function schmuecken(box) {
    var L = ((D && D.lager) || []).filter(function (r) { return r.c; }); if (!L.length || box.__fil) return; box.__fil = 1;
    var kids = [].slice.call(box.children).filter(function (b) { return b.tagName === 'BUTTON'; }); if (!kids.length) { box.__fil = 0; return; }
    var key = kids[0].dataset.c !== undefined ? 'c' : (kids[0].dataset.k !== undefined ? 'k' : null); if (!key) return;
    var genutzt = {};
    L.forEach(function (r) { var best = null, bd = 1e9; kids.forEach(function (b) { var d = abst(b.dataset[key], r.c); if (d < bd) { bd = d; best = b; } });
      var b = best && bd < 40 ? best : null;
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset[key] = hex(r.c); b.style.background = '#' + hex(r.c); b.title = r.f; box.insertBefore(b, box.firstChild); }
      genutzt[b.dataset[key]] = 1; b.classList.add('meins'); b.title = r.f + ' · ' + Math.max(0, Math.round(r.g)) + ' g übrig'; if (r.g <= 0) b.classList.add('leer');
      if (!b.querySelector('.gr')) { var s = document.createElement('i'); s.className = 'gr'; s.textContent = r.g >= 1000 ? (r.g / 1000).toFixed(1).replace('.', ',') + ' kg' : Math.max(0, Math.round(r.g)) + ' g'; b.appendChild(s); } });
    var weitere = [].slice.call(box.children).filter(function (b) { return b.tagName === 'BUTTON' && !genutzt[b.dataset[key]] && !b.classList.contains('on'); });
    weitere.forEach(function (b) { b.classList.add('fremd'); });
    var t = document.createElement('button'); t.type = 'button'; t.className = 'filmehr'; t.textContent = '+ weitere Farben'; t.onclick = function (e) { e.stopPropagation(); box.classList.toggle('alle'); t.textContent = box.classList.contains('alle') ? 'nur meine Filamente' : '+ weitere Farben'; };
    box.appendChild(t);
    var h = document.createElement('div'); h.className = 'filkopf'; h.innerHTML = 'Meine Filamente <a href="auftraege.html">Lager</a>'; box.parentNode.insertBefore(h, box);
  }
  var st = document.createElement('style');
  st.textContent = '.meins{position:relative}.meins .gr{position:absolute;left:50%;top:calc(100% + 2px);transform:translateX(-50%);font:400 9px/1 var(--rand,ui-monospace),monospace;letter-spacing:.02em;font-style:normal;color:var(--edge,#888);font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none}'
    + '.meins.leer{opacity:.35}.fremd{display:none!important}.alle .fremd{display:inline-block!important}#fil.alle,#fil{row-gap:18px}#fil.sw{column-gap:12px;padding-bottom:10px}'
    + '.filmehr{background:none!important;border:1px dashed var(--line2,rgba(127,127,127,.5))!important;color:inherit!important;border-radius:var(--r-pill,8px)!important;width:auto!important;height:auto!important;padding:4px 10px!important;font:12px var(--ui,system-ui),sans-serif;cursor:pointer}'
    + '.filkopf{font-size:12px;color:var(--mute,#888);margin:0 0 6px}.filkopf a{color:inherit;margin-left:6px}';
  document.head.appendChild(st);
  function suchen() { var b = document.getElementById('fil'); if (b && b.children.length) schmuecken(b); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(suchen, 400); }); else setTimeout(suchen, 400);
  setTimeout(suchen, 1500);
  // Lager aus der Cloud nachladen
  (async function () { try { var P = window.parent; if (!P || P === window || !P.claude) return; var db = await P.claude.use('db'), d = await db.doc('maker/auftraege').get(); if (d.exists) { D = d.data(); try { localStorage.setItem('pofAuftraege', JSON.stringify(D)); } catch (e) {} var b = document.getElementById('fil'); if (b && !b.__fil) suchen(); } } catch (e) {} })();
})();
