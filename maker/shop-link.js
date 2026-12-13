/* Regal → Shop: „Im Shop anbieten“ legt das Objekt mit Bild und Preis in shop/katalog. Der Shop (store/) zeigt genau diese Objekte,
   die Kasse rechnet den Preis von dort. So steht im Shop automatisch, was du im Maker Space ausgewählt hast. */
(function () {
  var $ = function (i) { return document.getElementById(i) };
  var P = window.parent, db = null, K = { items: [] };
  (async function () { try { if (!P || P === window || !P.claude) return; db = await P.claude.use('db'); db.doc('shop/katalog').onSnapshot(function (d) { if (d.exists) K = d.data(); K.items = K.items || []; window.__pofKatalog = K.items; mal() }) } catch (e) {} })();
  function sid(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || ('o' + Date.now().toString(36)) }
  function bild(img) { try { var c = document.createElement('canvas'), w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, 480 / Math.max(w, h)); c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .78) } catch (e) { return '' } }
  function mal() {
    var sh = $('rs'); if (!sh || sh.hidden) return; var box = $('rsEtsy'); if (!box || box.querySelector('.shopb')) return;
    var t = $('rsT').textContent, id = sid(t), drin = K.items.find(function (x) { return x.id === id });
    var b = document.createElement('button'); b.className = 'etsyb shopb'; b.style.marginLeft = '6px';
    b.textContent = drin ? 'Im Shop ✓ (' + drin.preis + ' €' + (drin.lager ? ', ' + drin.lager + ' auf Lager' : '') + ') – entfernen' : 'Im Shop anbieten'; box.appendChild(b);
    b.onclick = async function () {
      if (!db) { b.textContent = 'Geht nur in der App'; return }
      if (drin) { K.items = K.items.filter(function (x) { return x.id !== id }); await db.doc('shop/katalog').set(K); b.textContent = 'Aus dem Shop genommen'; return }
      var p = prompt('Preis im Shop (€, ohne Versand):', '29'); if (p == null) return; p = Math.round(parseFloat(String(p).replace(',', '.')) || 0); if (p < 5 || p > 500) { alert('Bitte einen Preis zwischen 5 und 500 €.'); return }
      var lg = prompt('Wie viele hast du schon fertig gedruckt da? (0 = wird nach Bestellung gedruckt)', '0'); var lager = Math.max(0, Math.min(99, parseInt(lg || '0', 10) || 0));
      var img = $('rsImg'), data = img && img.complete ? bild(img) : ''; if (!data) { alert('Bild ist noch nicht geladen – kurz warten und nochmal.'); return }
      var L = (($('rin') || {})._L) || [], x = L.find(function (y) { return y.name === t }) || {};
      K.items = K.items.filter(function (y) { return y.id !== id }).concat([{ id: id, name: t, preis: p, lager: lager, art: x.wz || 'objekt', bild: data, at: Date.now() }]);
      await db.doc('shop/katalog').set(K); b.textContent = 'Im Shop ✓ (' + p + ' €)';
    };
  }
  var sh = $('rs'); if (sh) new MutationObserver(function () { setTimeout(mal, 30) }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
})();
