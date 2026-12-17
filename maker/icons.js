/* pof Maker Space · feste Werkzeug-Icons. Ein Icon pro Werkzeug, immer dasselbe (kein Foto, das sich mit dem letzten Entwurf ändert).
   Einheitlicher Stil: 32×32, Linie 1,6 px, runde Enden, eine Farbe (currentColor). Kontaktbogen 16.12.2026: kein roter Akzent mehr,
   Rot ist im Board Fehler bzw. Fettstift. A bleibt als Marke, falls ein Teil wieder hervorgehoben werden soll. */
(function () {
  var A = '';
  var I = {
    vasen: '<path d="M12 5h8"/><path d="M13 5c0 4-6 6-6 13 0 5 4 9 9 9s9-4 9-9c0-7-6-9-6-13"/><path d="M10.5 17c3 1.6 8 1.6 11 0" ' + A + '/>',
    stapel: '<circle cx="16" cy="8" r="4.5"/><rect x="10" y="14" width="12" height="6" rx="2.5"/><rect x="6.5" y="22" width="19" height="5" rx="2" ' + A + '/>',
    pinnwand: '<rect x="4" y="5" width="24" height="19" rx="2.5"/><path d="M10 28h12M16 24v4"/><path d="M9 11h6M9 15h4" /><rect x="18" y="10" width="6" height="7" rx="1" ' + A + '/>',
    giesskanne: '<path d="M7 12h13v11a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z"/><path d="M20 15l7-5"/><path d="M7 14H5.5a2.5 2.5 0 0 0 0 5H7" /><path d="M10 12V9h7v3" ' + A + '/>',
    schalter: '<rect x="6" y="4" width="20" height="24" rx="4"/><rect x="12" y="9" width="8" height="14" rx="2" ' + A + '/>',
    feuerzeug: '<rect x="10" y="14" width="12" height="14" rx="2.5"/><path d="M10 19h12"/><path d="M16 4c3 3 4 5 2.5 8-.5 1-1.5 1.6-2.5 1.6s-2-.6-2.5-1.6C12 9 14 8 16 4z" ' + A + '/>',
    ersatz: '<rect x="4" y="9" width="16" height="12" rx="2"/><path d="M8 9V6M12 9V6M16 9V6"/><path d="M22 13h6M22 17h4M25 10l3 3-3 3"/>',
    schilder: '<rect x="5" y="8" width="22" height="12" rx="2.5"/><path d="M9 14h14"/><path d="M16 20v7"/>',
    topfset: '<path d="M8 13h16l-2 13H10z"/><path d="M5 26h22"/><path d="M16 13c0-4-2-6-5-7M16 13c0-3 2-5 5-6"/>',
    bibliothek: '<rect x="5" y="7" width="22" height="18" rx="2"/><path d="M5 20l6-5 4 3 5-5 7 6"/><circle cx="20" cy="12" r="1.6"/>',
    auftraege: '<rect x="6" y="5" width="20" height="22" rx="3"/><path d="M11 12h10M11 17h10M11 22h6"/><path d="M8.5 12l.8.8 1.4-1.6" ' + A + '/>',
    desk: '<rect x="4" y="8" width="24" height="17" rx="2.5"/><path d="M12 8v17M20 8v17M4 16.5h24" ' + A + '/>',
    schach: '<circle cx="16" cy="9" r="4"/><path d="M12.5 14h7"/><path d="M13.5 14c0 5-2.5 6-3.5 11h12c-1-5-3.5-6-3.5-11"/><path d="M8 28h16" ' + A + '/>',
    armband: '<ellipse cx="16" cy="16" rx="11" ry="8"/><ellipse cx="16" cy="16" rx="7" ry="4.6"/><circle cx="16" cy="8" r="1.6" ' + A + '/><circle cx="8.2" cy="13" r="1.3" ' + A + '/><circle cx="23.8" cy="13" r="1.3" ' + A + '/>',
    ringe: '<circle cx="16" cy="19" r="8"/><path d="M12.5 8.5L16 4l3.5 4.5L16 12z" ' + A + '/>',
    schmuck: '<path d="M16 28l-9-12 3-6h12l3 6z"/><path d="M7 16h18M12 10l4 18M20 10l-4 18" ' + A + '/>',
    klemmen: '<path d="M10 24a8 8 0 1 1 12 0"/><path d="M10 24h12"/>',
    lampenfuss: '<path d="M10 27h12"/><path d="M16 27V13"/><path d="M10.5 13h11L19 5h-6z" ' + A + '/>',
    nichtplanar: '<path d="M5 25h22"/><path d="M5 20c5-1.5 9-2.5 22-1"/><path d="M5 15c6-4 10-5 22-2"/><path d="M5 10c7-6.5 12-7.5 22-3" ' + A + '/>',
    gelaender: '<path d="M3 7h26"/><path d="M5 11h22v6c-2 0-2.5 5-5 5s-3-4-5.5-4-3 2.5-5.5 2.5S8 18 5 18z"/><path d="M11 11v8M16.5 11v7M22 11v9" ' + A + '/>',
    druckbahn: '<path d="M5 27h22"/><path d="M9 23h14M9 19h14"/><path d="M9 15h9"/><path d="M18.5 5h7L22 11z"/><path d="M22 11v4h-4"/><circle cx="7" cy="7" r="2" ' + A + '/>'
  };
  window.pofIcon = function (n) { var d = I[n]; return d ? '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>' : ''; };
  window.pofIconeSetzen = function (root) { (root || document).querySelectorAll('[data-ico]').forEach(function (e) { e.innerHTML = pofIcon(e.dataset.ico); }); };
})();
