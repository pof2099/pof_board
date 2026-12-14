/* Maker Space: Vorschau zeichnet nur, wenn sich etwas ändert (statt 60 Bilder pro Sekunde im Leerlauf).
   pofLoop(tick, render): tick() meldet true, wenn sich die Szene von selbst bewegt (Drehen, Kamera-Nachlauf); render() zeichnet.
   Jede Eingabe (Maus, Touch, Regler, Tasten, Größe) löst sofort ein Zeichnen aus; zur Sicherheit zusätzlich einmal pro Sekunde. */
(function () {
  var dirty = true, last = 0;
  var want = function () { dirty = true; };
  ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'input', 'change', 'click', 'keydown', 'touchstart', 'touchmove'].forEach(function (e) { document.addEventListener(e, want, { capture: true, passive: true }); });
  window.addEventListener('resize', want);
  window.pofWant = want;
  window.pofLoop = function (tick, render) {
    (function f(t) {
      requestAnimationFrame(f);
      if (document.hidden) return;
      var moved = false; try { moved = tick && tick(); } catch (e) { }
      if (moved || dirty || t - last > 1000) { dirty = false; last = t; render(); }
    })(0);
  };
  /* Regler ziehen: mehrere input-Ereignisse pro Bild führen nur zu EINEM Neuaufbau (das letzte zählt) */
  window.pofSoon = function (fn) { var q = 0; return function () { if (q) return; q = requestAnimationFrame(function () { q = 0; fn(); }); }; };
})();
