/* pof Maker Space · Oberfläche (Bambu-Studio-Optionen).
   Recherchiert in der Bambu-Lab-Wiki: Schichthöhe, Naht (aligned/nearest/back/random + Scarf-Naht ab Studio 1.9), Bügeln (Ironing: nur obere Flächen,
   alle oberen Flächen, alle Vollschichten; Muster Zickzack/Konzentrisch), Fuzzy Skin (außen / außen+Löcher / alle Wände, Stärke, Punktabstand),
   Muster der oberen und unteren Fläche, Wand-Generator (Classic/Arachne), Präzise Außenwand, Wandreihenfolge, Außenwand-Tempo, Elefantenfuß.
   Auswahl wird als „opt“ mit dem Auftrag an die Drucker-Brücke geschickt; die Brücke übernimmt nur Schlüssel, die in deinem X2D-Profil vorkommen. */
(function () {
  var OPT = [
    { k: 'layer_height', t: 'Schichthöhe', w: ['0.08', '0.12', '0.16', '0.20', '0.24', '0.28'], l: ['0,08 fein', '0,12', '0,16', '0,20 Standard', '0,24', '0,28 grob'], h: 'Feiner = glattere Rundungen, aber viel länger. Grob = Schichtlinien als Gestaltung (Ton-Look).' },
    { k: 'precise_outer_wall', t: 'Präzise Außenwand', w: ['0', '1'], l: ['aus', 'an'], h: 'Außenwand wird maßgenauer (wichtig bei Steckverbindungen und Figuren), kostet etwas Zeit.' },
    { k: 'wall_generator', t: 'Wand-Generator', w: ['classic', 'arachne'], l: ['Classic', 'Arachne'], h: 'Arachne passt die Linienbreite an dünne Stellen an – gut für feine Figuren und Muster.', n: 1 },
    { k: 'wall_sequence', t: 'Wandreihenfolge', w: ['inner wall/outer wall', 'outer wall/inner wall', 'inner-outer-inner wall'], l: ['innen → außen', 'außen → innen', 'innen-außen-innen'], h: 'Außen zuerst = schärfere Kanten, innen zuerst = glattere Fläche, die Dritte vereint beides.', n: 1 },
    { k: 'seam_position', t: 'Naht-Position', w: ['aligned', 'nearest', 'back', 'random'], l: ['ausgerichtet', 'nächste', 'hinten', 'verteilt'], h: 'Wo jede Schicht beginnt. „Hinten“ versteckt die Naht auf der Rückseite, „ausgerichtet“ macht eine gerade Linie.', n: 1 },
    { k: 'seam_slope_type', t: 'Scarf-Naht', w: ['none', 'external', 'all'], l: ['aus', 'außen', 'außen + Löcher'], h: 'Die Naht läuft schräg aus wie ein Schaft und fällt dadurch kaum auf (ab Bambu Studio 1.9).', n: 1 },
    { k: 'ironing_type', t: 'Bügeln', w: ['no ironing', 'topmost surface', 'top surfaces', 'solid'], l: ['aus', 'nur oberste', 'alle oberen', 'alle Vollschichten'], h: 'Zweiter, fast leerer Düsenzug glättet flache Oberseiten. Dauert länger, wirkt nur auf ebene Flächen.', n: 1 },
    { k: 'ironing_pattern', t: 'Bügel-Muster', w: ['zig-zag', 'concentric'], l: ['Zickzack', 'konzentrisch'], h: 'Konzentrisch folgt der Kontur, Zickzack ist schneller.', n: 1, a: 'ironing_type' },
    { k: 'fuzzy_skin', t: 'Fuzzy Skin (raue Haut)', w: ['none', 'external', 'allwalls', 'all'], l: ['aus', 'außen', 'alle Wände', 'außen + Löcher'], h: 'Zufälliges Zittern der Außenwand: samtige, keramikartige Oberfläche, versteckt Schichtlinien und kleine Fehler.' },
    { k: 'fuzzy_skin_thickness', t: 'Fuzzy-Stärke (mm)', w: ['0.1', '0.2', '0.3', '0.4', '0.5'], l: ['0,1 fein', '0,2', '0,3', '0,4', '0,5 grob'], h: 'Wie weit die Wand ausschlägt.', a: 'fuzzy_skin' },
    { k: 'fuzzy_skin_point_distance', t: 'Fuzzy-Punktabstand (mm)', w: ['0.4', '0.8', '1.2'], l: ['0,4 dicht', '0,8', '1,2 weit'], h: 'Kleiner = feineres Korn.', a: 'fuzzy_skin' },
    { k: 'top_surface_pattern', t: 'Muster obere Fläche', w: ['monotonic', 'monotonicline', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'], l: ['Monoton', 'Monotone Linie', 'Linien', 'Linien ausgerichtet', 'Konzentrisch', 'Hilbert-Kurve', 'Archimedes-Spirale', 'Oktagramm'], h: 'So sieht die Oberseite aus. „Monotone Linie“ ist am glattesten, Konzentrisch/Hilbert sind Gestaltung.', n: 1 },
    { k: 'bottom_surface_pattern', t: 'Muster Unterseite', w: ['monotonic', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'], l: ['Monoton', 'Linien', 'Linien ausgerichtet', 'Konzentrisch', 'Hilbert-Kurve', 'Archimedes-Spirale', 'Oktagramm'], h: 'Muster der Fläche, die auf der Platte liegt (sichtbar z. B. bei der Brett-Rückseite).', n: 1 },
    { k: 'top_shell_layers', t: 'Obere Schichten', w: ['3', '4', '5', '6', '8'], l: ['3', '4', '5', '6', '8'], h: 'Mehr Schichten = dichtere, glattere Oberseite (und fürs Bügeln nötig).', n: 1 },
    { k: 'outer_wall_speed', t: 'Außenwand-Tempo (mm/s)', w: ['40', '60', '100', '150', '200'], l: ['40 sehr sauber', '60', '100', '150', '200 schnell'], h: 'Langsamer = weniger Rillen und Wellen an der sichtbaren Wand.', arr: 1 },
    { k: 'elefant_foot_compensation', t: 'Elefantenfuß-Ausgleich (mm)', w: ['0', '0.1', '0.15', '0.2', '0.3'], l: ['0', '0,1', '0,15', '0,2', '0,3'], h: 'Gegen den Wulst an der untersten Schicht, damit Böden und Steckteile passen.', n: 1 }
  ];
  var PRESETS = [
    { id: 'std', n: 'Standard', v: {} },
    { id: 'glatt', n: 'Glatt & edel', v: { layer_height: '0.12', precise_outer_wall: '1', outer_wall_speed: '60', seam_slope_type: 'external', seam_position: 'back', ironing_type: 'topmost surface', top_surface_pattern: 'monotonicline', top_shell_layers: '6' } },
    { id: 'keramik', n: 'Keramik-Look (Fuzzy)', v: { fuzzy_skin: 'external', fuzzy_skin_thickness: '0.2', fuzzy_skin_point_distance: '0.4', layer_height: '0.20' } },
    { id: 'ton', n: 'Ton-Look (grobe Schichten)', v: { layer_height: '0.28', outer_wall_speed: '60', precise_outer_wall: '1' } },
    { id: 'figuren', n: 'Figuren (fein)', v: { layer_height: '0.12', precise_outer_wall: '1', wall_generator: 'arachne', outer_wall_speed: '50', seam_position: 'back', seam_slope_type: 'external', elefant_foot_compensation: '0.15' } },
    { id: 'schnell', n: 'Schnell', v: { layer_height: '0.28', outer_wall_speed: '150' } }
  ];
  var KEY = 'pofOberflaeche';
  var Z = { preset: 'std', v: {} };
  try { var g = JSON.parse(localStorage.getItem(KEY) || 'null'); if (g && g.v) Z = g; } catch (e) {}
  function speichern() { try { localStorage.setItem(KEY, JSON.stringify(Z)); } catch (e) {} }
  function effektiv() { var o = {}; Object.keys(Z.v || {}).forEach(function (k) { if (Z.v[k] !== undefined && Z.v[k] !== '') o[k] = Z.v[k]; }); return o; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* HTML für den Bereich im Druck-Dialog. modus: 'vase' blendet Optionen aus, die ein Spiralvase-Druck nicht hat (Naht, Bügeln, Oberseite …). */
  function ui(modus) {
    var vase = modus === 'vase';
    var pre = '<div class="pof-ob-pre">' + PRESETS.map(function (p) { return '<button type="button" data-pre="' + p.id + '" class="' + (Z.preset === p.id ? 'on' : '') + '">' + esc(p.n) + '</button>'; }).join('') + '</div>';
    var det = OPT.filter(function (o) { return !(vase && o.n); }).map(function (o) {
      var cur = (Z.v || {})[o.k]; var hide = o.a && (!Z.v[o.a] || /^(none|no ironing)$/.test(Z.v[o.a]));
      return '<label class="pof-ob-r" data-a="' + (o.a || '') + '"' + (hide ? ' hidden' : '') + '><span>' + esc(o.t) + '</span><select data-k="' + o.k + '"><option value="">Standard</option>' +
        o.w.map(function (w, i) { return '<option value="' + esc(w) + '"' + (cur === w ? ' selected' : '') + '>' + esc(o.l[i]) + '</option>'; }).join('') + '</select><small>' + esc(o.h) + '</small></label>';
    }).join('');
    return '<details class="pof-ob"' + (Object.keys(Z.v || {}).length ? ' open' : '') + '><summary>Oberfläche (Bambu Studio)<em>' + (Z.preset === 'std' && !Object.keys(Z.v).length ? 'Standard' : esc((PRESETS.filter(function (p) { return p.id === Z.preset; })[0] || { n: 'eigene' }).n)) + '</em></summary>' + pre +
      '<div class="pof-ob-d">' + det + '</div>' + (vase ? '<p class="pof-ob-n">Spiralvase: Naht, Bügeln und Oberseite gibt es hier nicht, die Vase wird als eine durchgehende Linie gedruckt.</p>' : '') + '</details>';
  }
  function binden(wurzel) {
    var box = wurzel.querySelector('.pof-ob'); if (!box) return;
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-pre]'); if (!b) return; var p = PRESETS.filter(function (x) { return x.id === b.dataset.pre; })[0]; Z.preset = p.id; Z.v = Object.assign({}, p.v); speichern();
      box.querySelectorAll('[data-pre]').forEach(function (x) { x.classList.toggle('on', x === b); });
      box.querySelectorAll('select[data-k]').forEach(function (s) { s.value = Z.v[s.dataset.k] || ''; }); aktual(box); });
    box.addEventListener('change', function (e) { var s = e.target.closest('select[data-k]'); if (!s) return; if (s.value) Z.v[s.dataset.k] = s.value; else delete Z.v[s.dataset.k]; Z.preset = 'eigene'; speichern();
      box.querySelectorAll('[data-pre]').forEach(function (x) { x.classList.remove('on'); }); aktual(box); });
  }
  function aktual(box) { box.querySelectorAll('.pof-ob-r[data-a]').forEach(function (r) { var a = r.dataset.a; if (!a) return; r.hidden = !Z.v[a] || /^(none|no ironing)$/.test(Z.v[a]); });
    var em = box.querySelector('summary em'); if (em) em.textContent = Z.preset === 'std' && !Object.keys(Z.v).length ? 'Standard' : ((PRESETS.filter(function (p) { return p.id === Z.preset; })[0] || { n: 'eigene' }).n); }
  var css = '.pof-ob{margin:10px 0;border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);padding:8px 12px}.pof-ob summary{cursor:pointer;font-size:13.5px;color:var(--ink,#f2f2ef);display:flex;justify-content:space-between;gap:8px}.pof-ob summary em{font-style:normal;color:var(--edge,#9a978f);font:400 10.5px/1.6 var(--rand,ui-monospace),monospace;letter-spacing:.02em}' +
    '.pof-ob-pre{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.pof-ob-pre button{border:1px solid var(--line2,#353535);background:none;color:var(--mute,#8e8e89);border-radius:var(--r-frame,3px);padding:5px 10px;font:inherit;font-size:12px;cursor:pointer}.pof-ob-pre button.on{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}' +
    '.pof-ob-d{display:flex;flex-direction:column;gap:9px;max-height:230px;overflow:auto;padding-right:4px}.pof-ob-r{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-size:12.5px;color:var(--ink2,#cfcfca);align-items:center}.pof-ob-r select{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:5px;font:inherit}.pof-ob-r small{grid-column:1/-1;color:var(--faint,#6f6e69);font-size:11.5px;line-height:1.35}.pof-ob-n{color:var(--mute,#8e8e89);font-size:12px;margin:8px 0 0}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  window.pofOberflaeche = { waehle: function (id) { var p = PRESETS.filter(function (x) { return x.id === id; })[0]; if (!p) return; Z.preset = p.id; Z.v = Object.assign({}, p.v); speichern(); }, aktuell: function () { return Z.preset; }, ui: ui, binden: binden, opt: effektiv, presets: PRESETS, optionen: OPT };
})();
