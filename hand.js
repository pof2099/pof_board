/* pof-Stil: Schrift wie in pofs Layouts (Avenir Light/Book für Text, Avenir Black für Titel)
   und Rahmen, die aussehen wie mit Fineliner/Edding nachgezogen: jede Linie etwas anders,
   kleine Überstände an den Ecken. Die Schrift selbst bleibt scharf und gerade.
   Aus- und einschalten: localStorage pofStil = 'hand' | 'klar' (Schalter unten auf der Startseite). */
(function () {
  var d = document.documentElement, stil = 'klar';
  try { stil = localStorage.getItem('pofStil') || 'klar'; } catch (e) {}
  if (/\/(web|store)\//.test(location.pathname)) return;           // Website und Shop haben ihr eigenes Layout
  window.pofStil = function (s) { try { localStorage.setItem('pofStil', s); } catch (e) {} location.reload(); };
  if (stil !== 'hand') return;
  d.classList.add('hand');
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function j(a) { return +((rnd() - .5) * 2 * a).toFixed(2); }
  // Ein Rahmen als 9-teiliges Bild (border-image): 60×60, Ecken 18 px, Kanten wiederholen sich nahtlos.
  // v2: ein geschlossener Strich mit runden Ecken, leicht unruhig – keine Überstände/Kreuze mehr an den Ecken
  function rahmen(farbe, w, wild) {
    var r = 9, q = function (x, y) { return (x + j(wild * .6)).toFixed(2) + ',' + (y + j(wild * .6)).toFixed(2); };
    var dpath = 'M' + q(6 + r, 6) + ' C' + q(24, 6 + j(wild)) + ' ' + q(36, 6 + j(wild)) + ' ' + q(54 - r, 6) + ' Q' + q(54, 6) + ' ' + q(54, 6 + r) +
      ' C' + q(54 + j(wild), 24) + ' ' + q(54 + j(wild), 36) + ' ' + q(54, 54 - r) + ' Q' + q(54, 54) + ' ' + q(54 - r, 54) +
      ' C' + q(36, 54 + j(wild)) + ' ' + q(24, 54 + j(wild)) + ' ' + q(6 + r, 54) + ' Q' + q(6, 54) + ' ' + q(6, 54 - r) +
      ' C' + q(6 + j(wild), 36) + ' ' + q(6 + j(wild), 24) + ' ' + q(6, 6 + r) + ' Q' + q(6, 6) + ' ' + q(6 + r + j(1), 6 + j(.6));
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="' + dpath + '" fill="none" stroke="' + farbe + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  var SEL = 'input[type=text],input[type=search],input:not([type]),select,textarea,.card,.tool,.tile,.hsuche,.bw,.laser,.zuletzt,.su-b,.v,.bwr';
  var sel = SEL.split(','), N = 7, css = '';
  for (var k = 0; k < N; k++) {
    var wild = [.5, .9, .7, 1.2, .6, 1, .8][k], wd = [1.25, 1.1, 1.4, 1.2, 1.5, 1.15, 1.3][k];
    var dunkel = rahmen('#1b1b1b', wd, wild); seed += 101; var hell = rahmen('#e9e7e2', wd, wild); seed += 57;
    var nth = ':nth-child(' + N + 'n+' + (k + 1) + ')';
    css += sel.map(function (s) { return 'html.hand ' + s + nth; }).join(',') + '{border-image:' + dunkel + ' 18 / 10px / 0 stretch!important}';
    css += sel.map(function (s) { return 'html.hand[data-theme=dark] ' + s + nth; }).join(',') + '{border-image:' + hell + ' 18 / 10px / 0 stretch!important}';
  }
  css += 'html.hand :is(.seg,.seg2,.tabs,.fl,.dk-p,.row.tabs,.act,.mw) > button{border-image:none!important}';
  var F = '"Avenir Next","Avenir","Nunito Sans","Helvetica Neue",Helvetica,Arial,sans-serif';
  css += 'html.hand body,html.hand button,html.hand input,html.hand select,html.hand textarea{font-family:' + F + '!important}'
    + 'html.hand body{font-weight:400}'
    + 'html.hand small,html.hand .mute,html.hand .muted,html.hand .hint,html.hand label{font-weight:300}'
    + 'html.hand h1,html.hand .stitle,html.hand #navT{font-family:"Avenir","Avenir Next",' + F + '!important;font-weight:900!important;letter-spacing:-.01em!important}'
    + 'html.hand h2:not(.sec),html.hand h3,html.hand b,html.hand strong,html.hand th{font-weight:800!important}';
  var st = document.createElement('style'); st.id = 'pofHandCss'; st.textContent = css; document.head.appendChild(st);
})();
