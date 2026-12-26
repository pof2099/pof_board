/* pof Maker Space · Druck-Profil je Werkzeug (v400, 26.12.2026). Vorher galt eine Wahl für alle Werkzeuge gleichzeitig.
   Jedes Werkzeug hat ein festes Profil (Tabelle WZ), im Druck-Dialog änderbar; die Änderung bleibt bei diesem Werkzeug (localStorage + Cloud maker/druckprofile).
   Was die Brücke am Mac daraus macht: Schichthöhe, Naht, Bügeln, Fuzzy Skin, Muster oben und unten, Wand-Generator, Präzise Außenwand, Wandreihenfolge,
   Außenwand-Tempo, obere Schichten, Elefantenfuß. Fest eingebaut sind dort 2 Wände, 15 % Füllung, 3 Bodenschichten oder Spiralvase (Feld „modus“ im Auftrag).
   Alle Werte hier am 26.12.2026 einzeln mit Bambu Studio 2.07 und dem X2D-Profil geslict und im G-Code nachgesehen.
   Bügeln: Bambu Studio kennt „topmost“ und „top“, die Brücke 2026.12.14.3 lässt nur die falschen Namen durch. Bis zu einer neuen Brücke geht nur „solid“.
   Zeilen mit neu:1 (Wände, Füllung) erscheinen erst, wenn die Brücke am Mac 2026.12.26 oder neuer meldet; dann lässt sich auch wieder die oberste Fläche bügeln. */
(function () {
  var OPT = [
    { k: 'layer_height', t: 'Schichthöhe', w: ['0.08', '0.12', '0.16', '0.20', '0.24', '0.28'], l: ['0,08 fein', '0,12', '0,16', '0,20 Standard', '0,24', '0,28 grob'], h: 'Feiner = glattere Rundungen, aber viel länger. Grob = Schichtlinien als Gestaltung (Ton-Look).' },
    { k: 'wall_loops', t: 'Wände', w: ['2', '3', '4', '5', '6'], l: ['2', '3', '4', '5', '6'], h: 'Mehr Wände = fester und dichter, auch bei Wasser. Kostet Zeit und Filament.', n: 1, neu: 1 },
    { k: 'sparse_infill_density', t: 'Füllung', w: ['5%', '10%', '15%', '20%', '30%', '50%', '100%'], l: ['5 %', '10 %', '15 %', '20 %', '30 %', '50 %', '100 % massiv'], h: 'Für Deko reichen 10 bis 15 %, für Haken und Halter eher 30 %.', n: 1, neu: 1 },
    { k: 'precise_outer_wall', t: 'Präzise Außenwand', w: ['0', '1'], l: ['aus', 'an'], h: 'Außenwand wird maßgenauer (wichtig bei Steckverbindungen und Figuren), kostet etwas Zeit.' },
    { k: 'wall_generator', t: 'Wand-Generator', w: ['classic', 'arachne'], l: ['Classic', 'Arachne'], h: 'Arachne passt die Linienbreite an dünne Stellen an – gut für feine Figuren und Muster.', n: 1 },
    { k: 'wall_sequence', t: 'Wandreihenfolge', w: ['inner wall/outer wall', 'outer wall/inner wall', 'inner-outer-inner wall'], l: ['innen → außen', 'außen → innen', 'innen-außen-innen'], h: 'Außen zuerst = schärfere Kanten, innen zuerst = glattere Fläche, die Dritte vereint beides.', n: 1 },
    { k: 'seam_position', t: 'Naht-Position', w: ['aligned', 'nearest', 'back', 'random'], l: ['ausgerichtet', 'nächste', 'hinten', 'verteilt'], h: 'Wo jede Schicht beginnt. „Hinten“ versteckt die Naht auf der Rückseite, „ausgerichtet“ macht eine gerade Linie.', n: 1 },
    { k: 'seam_slope_type', t: 'Scarf-Naht', w: ['none', 'external', 'all'], l: ['aus', 'außen', 'außen + Löcher'], h: 'Die Naht läuft schräg aus wie ein Schaft und fällt dadurch kaum auf (ab Bambu Studio 1.9).', n: 1 },
    { k: 'ironing_type', t: 'Bügeln', w: ['no ironing', 'solid', 'topmost'], l: ['aus', 'alle Vollschichten', 'nur oberste'], ab: { topmost: 1 }, h: 'Zweiter, fast leerer Düsenzug glättet flache Oberseiten. Dauert deutlich länger, wirkt nur auf ebene Flächen.', n: 1 },
    { k: 'ironing_pattern', t: 'Bügel-Muster', w: ['zig-zag', 'concentric'], l: ['Zickzack', 'konzentrisch'], h: 'Konzentrisch folgt der Kontur, Zickzack ist schneller.', n: 1, a: 'ironing_type' },
    { k: 'fuzzy_skin', t: 'Fuzzy Skin (raue Haut)', w: ['none', 'external', 'allwalls', 'all'], l: ['aus', 'außen', 'alle Wände', 'außen + Löcher'], h: 'Zufälliges Zittern der Außenwand: samtige, keramikartige Oberfläche, versteckt Schichtlinien und kleine Fehler.' },
    { k: 'fuzzy_skin_thickness', t: 'Fuzzy-Stärke (mm)', w: ['0.1', '0.2', '0.3', '0.4', '0.5'], l: ['0,1 fein', '0,2', '0,3', '0,4', '0,5 grob'], h: 'Wie weit die Wand ausschlägt.', a: 'fuzzy_skin' },
    { k: 'fuzzy_skin_point_distance', t: 'Fuzzy-Punktabstand (mm)', w: ['0.4', '0.8', '1.2'], l: ['0,4 dicht', '0,8', '1,2 weit'], h: 'Kleiner = feineres Korn.', a: 'fuzzy_skin' },
    { k: 'top_surface_pattern', t: 'Muster obere Fläche', w: ['monotonic', 'monotonicline', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'], l: ['Monoton', 'Monotone Linie', 'Linien', 'Linien ausgerichtet', 'Konzentrisch', 'Hilbert-Kurve', 'Archimedes-Spirale', 'Oktagramm'], h: 'So sieht die Oberseite aus. „Monotone Linie“ ist am glattesten, Konzentrisch/Hilbert sind Gestaltung.', n: 1 },
    { k: 'bottom_surface_pattern', t: 'Muster Unterseite', w: ['monotonic', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'], l: ['Monoton', 'Linien', 'Linien ausgerichtet', 'Konzentrisch', 'Hilbert-Kurve', 'Archimedes-Spirale', 'Oktagramm'], h: 'Muster der Fläche, die auf der Platte liegt (sichtbar z. B. bei der Brett-Rückseite).', n: 1 },
    { k: 'top_shell_layers', t: 'Obere Schichten', w: ['3', '4', '5', '6', '8'], l: ['3', '4', '5', '6', '8'], h: 'Mehr Schichten = dichtere, glattere Oberseite (und fürs Bügeln nötig).', n: 1 },
    { k: 'outer_wall_speed', t: 'Außenwand-Tempo (mm/s)', w: ['40', '50', '60', '100', '150', '200'], l: ['40 sehr sauber', '50', '60', '100', '150', '200 schnell'], h: 'Langsamer = weniger Rillen und Wellen an der sichtbaren Wand.', arr: 1 },
    { k: 'elefant_foot_compensation', t: 'Elefantenfuß-Ausgleich (mm)', w: ['0', '0.1', '0.15', '0.2', '0.3'], l: ['0', '0,1', '0,15', '0,2', '0,3'], h: 'Gegen den Wulst an der untersten Schicht, damit Böden und Steckteile passen.', n: 1 }
  ];
  var PRESETS = [
    { id: 'std', n: 'Standard', v: {} },
    { id: 'mass', n: 'Passgenau', v: { precise_outer_wall: '1', outer_wall_speed: '60', elefant_foot_compensation: '0.15' } },
    { id: 'oben', n: 'Oberseite', v: { layer_height: '0.16', top_surface_pattern: 'monotonicline', top_shell_layers: '6', outer_wall_speed: '60' } },
    { id: 'glatt', n: 'Glatt & edel', v: { layer_height: '0.12', precise_outer_wall: '1', outer_wall_speed: '60', seam_slope_type: 'external', seam_position: 'back', top_surface_pattern: 'monotonicline', top_shell_layers: '6' } },
    { id: 'figuren', n: 'Fein', v: { layer_height: '0.12', precise_outer_wall: '1', wall_generator: 'arachne', outer_wall_speed: '50', seam_position: 'back', seam_slope_type: 'external', elefant_foot_compensation: '0.15' } },
    { id: 'keramik', n: 'Keramik-Look', v: { fuzzy_skin: 'external', fuzzy_skin_thickness: '0.2', fuzzy_skin_point_distance: '0.4', layer_height: '0.20' } },
    { id: 'ton', n: 'Ton-Look', v: { layer_height: '0.28', outer_wall_speed: '60', precise_outer_wall: '1' } },
    { id: 'schnell', n: 'Schnell', v: { layer_height: '0.28', outer_wall_speed: '150' } }
  ];
  /* Seite, Titel im Druck-Auftrag, Modus, festes Profil. Neues Werkzeug mit Druck-Knopf: hier eine Zeile (ohne Zeile gilt „Standard“). */
  var WZ = [
    ['schilder', 'Schild', 'normal', 'oben'], ['schalter', 'Schalter-Abdeckung', 'normal', 'mass'], ['ersatzteile', 'Ersatzteil', 'normal', 'mass'], ['pinnwand', 'Pinnwand-Add-on', 'normal', 'mass'],
    ['stapel', 'Stapel (alle Teile)', 'normal', 'mass'], ['feuerzeug', 'Feuerzeug-Hülle', 'normal', 'mass'], ['ringe', 'Ringe', 'normal', 'figuren'], ['armbaender', 'Armbänder', 'normal', 'figuren'],
    ['schachbrett', 'Schachbrett (Platte)', 'normal', 'mass'], ['schachbrett', 'Schachbrett-Box', 'normal', 'mass'], ['schachbrett', 'Schach-Figuren hell', 'normal', 'figuren'], ['schachbrett', 'Schach-Figuren dunkel', 'normal', 'figuren'],
    ['topfset', 'Topf-Set', 'normal', 'std'], ['giesskanne', 'Gießkanne', 'normal', 'std'], ['lampenfuss', 'Lampenfuß', 'normal', 'std'], ['vasen', 'Lampenschirm', 'normal', 'std'], ['vasen', 'Vase', 'vase', 'std']
  ];
  var KURZ = { schilder: 'Schilder', schalter: 'Schalter', ersatzteile: 'Ersatzteile', pinnwand: 'Pinnwand', stapel: 'Stapel', feuerzeug: 'Feuerzeug', schachbrett: 'Schachbrett', giesskanne: 'Gießkanne', vasen: 'Lampenschirm' }, OHNE = ['vasen'];   // Übersicht auf der Drucker-Seite. OHNE: Vasen zeigen wir dort nicht
  var KEY = 'pofDruckProfile', EIG = {}, TS = 0, BR = '', SEITE = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), TITEL = '';
  var preset = function (id) { return PRESETS.filter(function (p) { return p.id === id; })[0]; };
  var zeile = function (s, ti) { return WZ.filter(function (w) { return w[0] === s && w[1] === ti; })[0] || WZ.filter(function (w) { return w[0] === s; })[0]; };
  var fest = function (s, ti) { var w = zeile(s, ti); return w ? w[3] : 'std'; };
  var schl = function (s, ti) { return s + '/' + ti; };
  /* Zustand des Werkzeugs, das gerade druckt: eigene Wahl oder festes Profil */
  function lesen(s, ti) { var e = EIG[schl(s, ti)]; return e && e.v ? { preset: e.preset, v: Object.assign({}, e.v), eigen: 1 } : { preset: fest(s, ti), v: Object.assign({}, preset(fest(s, ti)).v) }; }
  function laden(j) { if (j && j.p && (j.ts || 0) >= TS) { EIG = j.p; TS = j.ts || 0; return true; } }
  try { laden(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) {}
  var Z = lesen(SEITE, TITEL);
  var TOP = (function () { try { return window.top.claude ? window.top : window.parent; } catch (e) { return window.parent; } })();
  function doc() { return TOP.claude.use('db').then(function (db) { return db.doc('maker/druckprofile'); }); }
  function speichern() { var f = fest(SEITE, TITEL); if (Z.preset === f) delete EIG[schl(SEITE, TITEL)]; else EIG[schl(SEITE, TITEL)] = { preset: Z.preset, v: Z.v }; Z.eigen = Z.preset !== f; TS = Date.now(); var j = { p: EIG, ts: TS };
    try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) {} try { doc().then(function (d) { return d.set(j); }).catch(function () {}); } catch (e) {} }
  var bereit = (function () { try { return doc().then(function (d) { return d.get(); }).then(function (d) { if (d.exists && laden(d.data())) { Z = lesen(SEITE, TITEL); try { localStorage.setItem(KEY, JSON.stringify({ p: EIG, ts: TS })); } catch (e) {} } }).catch(function () {}); } catch (e) { return Promise.resolve(); } })();
  /* Der Druck-Dialog sagt, was gedruckt wird: ab hier gelten Profil und Änderungen für genau dieses Ding */
  function fuer(o, bruecke) { TITEL = (o && o.titel) || ''; BR = String(bruecke || ''); Z = lesen(SEITE, TITEL); return Z.preset; }
  var neu = function () { return BR >= '2026.12.26'; }, da = function (o, vase) { return !(vase && o.n) && (!o.neu || neu()); };
  function name(id) { return (preset(id) || { n: 'eigenes' }).n; }
  function effektiv(modus) { var o = {}, nur = {}; OPT.forEach(function (x) { nur[x.k] = da(x, modus === 'vase') && x.w.filter(function (w) { return neu() || !(x.ab && x.ab[w]); }); }); Object.keys(Z.v || {}).forEach(function (k) { if (nur[k] && nur[k].indexOf(Z.v[k]) >= 0) o[k] = Z.v[k]; }); return o; }
  function hoehe(v) { return String(+(v || '0.20')).replace('.', ',').replace(/^(\d,\d)$/, '$10') + ' mm'; }
  function kurz(modus) { return hoehe(Z.v.layer_height) + (modus === 'vase' ? ' · Spiralvase, eine Wand' : ' · ' + (neu() && Z.v.wall_loops || 2) + ' Wände · ' + String(neu() && Z.v.sparse_infill_density || '15%').replace('%', '') + ' % Füllung'); }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* HTML für den Bereich im Druck-Dialog. modus: 'vase' blendet Optionen aus, die ein Spiralvase-Druck nicht hat (Naht, Bügeln, Oberseite …). */
  function ui(modus) {
    var vase = modus === 'vase', w = zeile(SEITE, TITEL), was = TITEL || (w && w[1]) || 'dieses Werkzeug';
    var pre = '<div class="pof-ob-pre">' + PRESETS.map(function (p) { return '<button type="button" data-pre="' + p.id + '" aria-pressed="' + (Z.preset === p.id) + '" class="' + (Z.preset === p.id ? 'on' : '') + '">' + esc(p.n) + '</button>'; }).join('') + '</div>';
    var det = OPT.filter(function (o) { return da(o, vase); }).map(function (o) {
      var cur = (Z.v || {})[o.k]; var hide = o.a && (!Z.v[o.a] || /^(none|no ironing)$/.test(Z.v[o.a]));
      return '<label class="pof-ob-r" data-a="' + (o.a || '') + '"' + (hide ? ' hidden' : '') + '><span>' + esc(o.t) + '</span><select data-k="' + o.k + '"><option value="">Standard</option>' +
        o.w.map(function (w, i) { return o.ab && o.ab[w] && !neu() ? '' : '<option value="' + esc(w) + '"' + (cur === w ? ' selected' : '') + '>' + esc(o.l[i]) + '</option>'; }).join('') + '</select><small>' + esc(o.h) + '</small></label>';
    }).join('');
    return '<details class="pof-ob"><summary>Druck-Profil<em>' + esc(name(Z.preset)) + '</em></summary>' + pre + '<p class="pof-ob-n" data-hin>' + hinweis(was, vase) + '</p><details class="pof-ob-f"><summary>Feineinstellung</summary><div class="pof-ob-d">' + det + '</div></details></details>';
  }
  function hinweis(was, vase) { var f = fest(SEITE, TITEL); return 'Gilt nur für „' + esc(was) + '“.' + (Z.preset === f ? '' : ' Üblich ist hier „' + esc(name(f)) + '“.') + (vase || neu() ? '' : ' Wände und Füllung sind in der Drucker-Brücke fest.'); }
  function binden(wurzel, neu) {
    var box = wurzel.querySelector('.pof-ob'); if (!box) return; var w = zeile(SEITE, TITEL), was = TITEL || (w && w[1]) || 'dieses Werkzeug', vase = !box.querySelector('select[data-k=seam_position]');
    var fertig = function () { box.querySelectorAll('[data-pre]').forEach(function (x) { var an = x.dataset.pre === Z.preset; x.classList.toggle('on', an); x.setAttribute('aria-pressed', an); });
      box.querySelectorAll('.pof-ob-r[data-a]').forEach(function (r) { var a = r.dataset.a; if (a) r.hidden = !Z.v[a] || /^(none|no ironing)$/.test(Z.v[a]); });
      box.querySelector('summary em').textContent = name(Z.preset); box.querySelector('[data-hin]').innerHTML = hinweis(was, vase); speichern(); neu && neu(); };
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-pre]'); if (!b) return; Z.preset = b.dataset.pre; Z.v = Object.assign({}, preset(Z.preset).v); box.querySelectorAll('select[data-k]').forEach(function (s) { s.value = Z.v[s.dataset.k] || ''; }); fertig(); });
    box.addEventListener('change', function (e) { var s = e.target.closest('select[data-k]'); if (!s) return; if (s.value) Z.v[s.dataset.k] = s.value; else delete Z.v[s.dataset.k]; Z.preset = 'eigene'; fertig(); });
  }
  /* Übersicht für die Drucker-Seite: jedes Werkzeug mit dem Profil, das gerade gilt */
  function alle() { return WZ.map(function (w) { var z = lesen(w[0], w[1]); return { seite: w[0], titel: w[1], kurz: KURZ[w[0]] || w[1], direkt: OHNE.indexOf(w[0]) < 0, modus: w[2], profil: name(z.preset), hoehe: hoehe(z.v.layer_height), eigen: !!z.eigen }; }); }
  var css = '.pof-ob{margin:10px 0;border:1px solid var(--line,#262626);border-radius:var(--r-frame,3px);padding:8px 12px}.pof-ob summary{cursor:pointer;font-size:13.5px;color:var(--ink,#f2f2ef);display:flex;justify-content:space-between;gap:8px}.pof-ob summary em{font-style:normal;color:var(--edge,#9a978f);font:400 10.5px/1.6 var(--rand,ui-monospace),monospace;letter-spacing:.02em}' +
    '.pof-ob-pre{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.pof-ob-pre button{min-height:36px;border:1px solid var(--line2,#353535);background:none;color:var(--ink2,#cfcfca);border-radius:var(--r-frame,3px);padding:5px 11px;font:inherit;font-size:13px;cursor:pointer}.pof-ob-pre button.on{background:var(--ink,#f2f2ef);color:var(--bg,#0a0a0a);border-color:var(--ink,#f2f2ef)}' +
    '.pof-ob-d{display:flex;flex-direction:column;gap:9px;max-height:230px;overflow:auto;padding-right:4px}.pof-ob-r{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-size:12.5px;color:var(--ink2,#cfcfca);align-items:center}.pof-ob-r select{background:var(--card,#161616);color:var(--ink,#f2f2ef);border:1px solid var(--line2,#353535);border-radius:var(--r-ctl,6px);padding:5px;font:inherit}.pof-ob-r small{grid-column:1/-1;color:var(--mute,#8e8e89);font-size:11.5px;line-height:1.35}.pof-ob .pof-ob-n{color:var(--mute,#8e8e89);font-size:12.5px;margin:0 0 6px}.pof-ob-f{border-top:1px solid var(--line,#262626);padding-top:8px;margin-top:10px}.pof-ob-f>summary{color:var(--mute,#8e8e89);font-size:12.5px;justify-content:flex-start}.pof-ob-f .pof-ob-d{margin-top:10px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  /* Beim Aufruf aus einem Werkzeug (Schachbrett): gilt für das gerade gewählte Ding */
  function waehle(id) { var p = preset(id); if (!p) return; Z.preset = p.id; Z.v = Object.assign({}, p.v); speichern(); }
  window.pofOberflaeche = { fuer: fuer, bereit: bereit, waehle: waehle, aktuell: function () { return Z.preset; }, ui: ui, binden: binden, opt: effektiv, kurz: kurz, alle: alle, presets: PRESETS, optionen: OPT };
})();
