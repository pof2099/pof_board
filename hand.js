/* pof-Stil: Schrift wie in pofs Layouts (Avenir Light/Book für Text, Avenir Black für Titel)
   und Rahmen, die aussehen wie mit Fineliner/Edding nachgezogen: jede Linie etwas anders,
   kleine Überstände an den Ecken. Die Schrift selbst bleibt scharf und gerade.
   Aus- und einschalten: localStorage pofStil = 'hand' | 'klar' (Schalter unten auf der Startseite). */
(function () {
  var d = document.documentElement, stil = 'hand';
  try { stil = localStorage.getItem('pofStil') || 'hand'; } catch (e) {}
  if (/\/(web|store)\//.test(location.pathname)) return;           // Website und Shop haben ihr eigenes Layout
  window.pofStil = function (s) { try { localStorage.setItem('pofStil', s); } catch (e) {} location.reload(); };
  if (stil !== 'hand') return;
  d.classList.add('hand');
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function j(a) { return +((rnd() - .5) * 2 * a).toFixed(2); }
  // Ein Rahmen als 9-teiliges Bild (border-image): 60×60, Ecken 18 px, Kanten wiederholen sich nahtlos.
  function rahmen(farbe, w, wild) {
    var p = [];
    p.push('M' + (3 + j(2)) + ',' + (6 + j(wild)) + ' C18,' + (5.4 + j(wild)) + ' 30,' + (6.8 + j(wild)) + ' 42,' + (6 + j(.2)) + ' S' + (57 + j(1)) + ',' + (6 + j(wild)) + ' ' + (58 + j(1.5)) + ',' + (5.5 + j(wild)));
    p.push('M' + (54 + j(wild)) + ',' + (2.5 + j(1.5)) + ' C' + (54.6 + j(wild)) + ',18 ' + (53.3 + j(wild)) + ',30 ' + (54 + j(.2)) + ',42 S' + (54 + j(wild)) + ',' + (57 + j(1)) + ' ' + (54.6 + j(wild)) + ',' + (58 + j(1.5)));
    p.push('M' + (57 + j(2)) + ',' + (54 + j(wild)) + ' C42,' + (54.7 + j(wild)) + ' 30,' + (53.2 + j(wild)) + ' 18,' + (54 + j(.2)) + ' S' + (3 + j(1)) + ',' + (54 + j(wild)) + ' ' + (2 + j(1.5)) + ',' + (54.5 + j(wild)));
    p.push('M' + (6 + j(wild)) + ',' + (57.5 + j(1.5)) + ' C' + (5.3 + j(wild)) + ',42 ' + (6.8 + j(wild)) + ',30 ' + (6 + j(.2)) + ',18 S' + (6 + j(wild)) + ',' + (3 + j(1)) + ' ' + (5.5 + j(wild)) + ',' + (2 + j(1.5)));
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="' + p.join(' ') + '" fill="none" stroke="' + farbe + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  var SEL = 'button:not(#pofOrb),input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=file]),select,textarea,.card,.tool,.tile,.hsuche,.hgr,.bw,.laser,.node,.zuletzt,.tabs,.seg,.seg2,.chip,.bub,.mehr,.rsp,.zp,.su-b,.v,.bwr';
  var sel = SEL.split(','), N = 7, css = '';
  for (var k = 0; k < N; k++) {
    var wild = [.5, .9, .7, 1.2, .6, 1, .8][k], wd = [1.25, 1.1, 1.4, 1.2, 1.5, 1.15, 1.3][k];
    var dunkel = rahmen('#1b1b1b', wd, wild); seed += 101; var hell = rahmen('#e9e7e2', wd, wild); seed += 57;
    var nth = ':nth-child(' + N + 'n+' + (k + 1) + ')';
    css += sel.map(function (s) { return 'html.hand ' + s + nth; }).join(',') + '{border-image:' + dunkel + ' 18 / 12px / 3px stretch!important}';
    css += sel.map(function (s) { return 'html.hand[data-theme=dark] ' + s + nth; }).join(',') + '{border-image:' + hell + ' 18 / 12px / 3px stretch!important}';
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
