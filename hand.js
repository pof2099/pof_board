/* Handgezeichneter Stil wie die pof-Logos: keine geraden Linien, Handschrift.
   Ein SVG-Filter lässt Rahmen, Knöpfe und Symbole leicht zittern wie mit Fineliner gezogen.
   Aus- und einschalten: localStorage pofStil = 'hand' | 'klar' (Schalter auf der Startseite unten). */
(function () {
  var d = document.documentElement, stil = 'hand';
  try { stil = localStorage.getItem('pofStil') || 'hand'; } catch (e) {}
  if (/\/(web|store)\//.test(location.pathname)) return;           // Website und Shop bleiben wie sie sind
  window.pofStil = function (s) { try { localStorage.setItem('pofStil', s); } catch (e) {} location.reload(); };
  if (stil !== 'hand') return;
  d.classList.add('hand');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Kalam:wght@300;400;700&family=Caveat:wght@500;600&display=swap'; document.head.appendChild(l);
  var W = 'filter:url(#pofHand)';
  var css = 'html.hand body,html.hand button,html.hand input,html.hand select,html.hand textarea{font-family:"Kalam","Geist",-apple-system,system-ui,sans-serif!important;font-weight:400}'
    + 'html.hand b,html.hand strong,html.hand h3,html.hand h4,html.hand th{font-weight:700!important}'
    + 'html.hand h1,html.hand h2:not(.sec),html.hand .stitle,html.hand #navT{font-family:"Caveat","Kalam",cursive!important;font-weight:600!important;letter-spacing:0!important}'
    + 'html.hand h1{font-size:2.6em}'
    // Rahmen: unregelmäßige Rundungen wie mit der Hand gezogen. Der Text bleibt scharf (kein Filter auf Text).
    + 'html.hand :is(button,input,select,.card,.it,.tool,.tile,.ht-r,.hsuche,.hgr,.sl,.bw,.laser,.node,.zuletzt,.tabs,.seg,.seg2,.chip,.bub,.hlist li,.mehr,.rsp,.zp,.su-b){border-radius:255px 18px 225px 16px/16px 225px 18px 255px!important;border-width:1.5px!important}'
    + 'html.hand :is(button,.chip,.tool,.it,.card):nth-child(3n+1){border-radius:18px 255px 16px 225px/225px 16px 255px 18px!important}'
    + 'html.hand :is(button,.chip,.tool,.it,.card):nth-child(3n+2){border-radius:225px 14px 255px 20px/20px 255px 14px 225px!important}'
    + 'html.hand :is(.card,.it,.tool,.rsp,.zuletzt,.node,.laser,.bw,.tile){border-radius:22px 9px 26px 8px/9px 24px 8px 22px!important}'
    + 'html.hand textarea{border-radius:14px 6px 16px 5px/6px 15px 5px 14px!important}'
    + 'html.hand input[type=range]{border-radius:0!important}'
    // Nur Zeichnungen zittern: Symbole, Regalbretter, Linien
    + 'html.hand svg:not(.pofmark):not([class*=logo]),html.hand .regal .bd,html.hand hr{' + W + '}'
    + 'html.hand :is(canvas,img,video,iframe,.pofmark,#pofOrb,#pofOrb *,.bd .tl){filter:none}';
  var st = document.createElement('style'); st.id = 'pofHandCss'; st.textContent = css; document.head.appendChild(st);
  function filter() {
    if (document.getElementById('pofHandSvg')) return;
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'pofHandSvg'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute';
    s.innerHTML = '<filter id="pofHand" x="-3%" y="-8%" width="106%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(s);
  }
  if (document.body) filter(); else document.addEventListener('DOMContentLoaded', filter);
})();
