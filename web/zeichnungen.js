/* Ansicht „Zeichnungen“ (Layout b, pof 26.12.2026: „b. passt“): 16 Handzeichnungen als weiße Linie auf Schwarz, alle auf einer Grundlinie.
   Man geht zur Seite. Unten dieselbe Stadt in klein: hell ist, wo man gerade ist, ziehen springt. Antippen macht das Licht an und zeigt das Original auf Papier.
   index.html lädt diese Datei erst, wenn die Ansicht geöffnet wird. Schrift und Farben kommen aus pof.css.
   Bilder: t/zeichnungen/NN.webp Linie für die Reihe (schon weiß, Ränder schon ausgeblendet: beim Wischen ist nichts zu rechnen),
   t/zeichnungen/kNN.webp klein für unten und als Vorschau, img/zeichnungen/NN.webp Original, lädt erst beim Antippen. */

/* Titel (deutsch, englisch), Jahr, Maß des Originals, Höhe in der Reihe in % der Fensterhöhe (so entsteht eine Skyline), was zu sehen ist (deutsch, englisch).
   Titel sind Vorschläge von Claude. Von pof notiert: Straßburg, Hundertwasser Magdeburg. Am Gebäude erkannt: Heydar-Aliyev-Zentrum, Philharmonie. */
const B=[
 ['Baum','Tree',2026,1409,2241,66,'Ein Baum mit dicker Krone und Wurzeln, der ganze Grund ist schraffiert.','A tree with a dense crown and roots, the whole ground is hatched.'],
 ['Hochhäuser','High-rises',2026,2233,1477,57,'Hochhäuser und ein Treppenturm hinter einem Blechdach mit runder Gaube.','High-rises and a stair tower behind a tin roof with a round dormer.'],
 ['Straßburg','Strasbourg',2022,2400,1267,46,'Türme, Häuser und eine Bogenbrücke am Wasser, schnell skizziert.','Towers, houses and an arched bridge by the water, quickly sketched.'],
 ['Palme','Palm tree',2026,1421,2236,62,'Eine Palme hinter einem Haus aus Steinblöcken, daneben Wäsche auf der Leine.','A palm tree behind a house of stone blocks, washing on the line beside it.'],
 ['Kirche und Neubau','Church and new building',2023,2400,1703,64,'Eine gotische Kirche, rechts schiebt sich ein Neubau mit langen Balkonen davor.','A Gothic church, on the right a new building with long balconies pushes in front of it.'],
 ['Menschen','People',2026,1507,2101,58,'Acht Reihen kleiner Figuren ohne Gesicht, stehend, tanzend, im Handstand.','Eight rows of small figures without faces, standing, dancing, doing handstands.'],
 ['Heydar-Aliyev-Zentrum, Baku','Heydar Aliyev Center, Baku',2023,1260,645,29,'Die geschwungene Welle des Heydar-Aliyev-Zentrums von Zaha Hadid.','The sweeping wave of the Heydar Aliyev Center by Zaha Hadid.'],
 ['Hundertwasser, Magdeburg','Hundertwasser, Magdeburg',2023,2962,1965,61,'Die Fassade der Grünen Zitadelle mit gewellten Pfeilern und vielen verschiedenen Fenstern.','The façade of the Green Citadel with wavy pillars and many different windows.'],
 ['Zwischenraumhaus','In-between house',2023,2400,1520,49,'Schnitt durch ein Haus, in dessen Mitte ein Baum durch alle Geschosse wächst.','Section through a house with a tree growing through all floors in its middle.'],
 ['Türme','Towers',2023,1650,2084,67,'Ein Hochhaus aus vorspringenden Kästen, von unten gesehen.','A high-rise of projecting boxes, seen from below.'],
 ['Spielplatz','Playground',2025,2373,1536,55,'Spielhaus mit Rutsche, Bäume und zwei Figuren an einem Hochbeet.','A playhouse with a slide, trees and two figures at a raised bed.'],
 ['Autobahn, Shanghai','Motorway, Shanghai',2026,1529,2043,64,'Eine Autobahnschleife von oben, auf ihr stehen kleine Bauteile.','A motorway loop from above, small building parts stand on it.'],
 ['Philharmonie, Berlin','Philharmonie, Berlin',2023,2400,1573,47,'Die Philharmonie mit ihrem Zeltdach, mit blauem Kugelschreiber gezeichnet.','The Philharmonie with its tent-like roof, drawn in blue ballpoint pen.'],
 ['Schleife','Bow',2023,1654,1337,38,'Ein gestreiftes Band, das sich über eine Platte legt und in der Mitte gebunden ist.','A striped ribbon laid over a slab and tied in the middle.'],
 ['Gewächshaus','Greenhouse',2023,2400,1573,57,'Blick in ein Gewächshaus mit Luftwurzeln und einer Palme vor der Glaswand.','View into a greenhouse with aerial roots and a palm tree in front of the glass wall.'],
 ['Teufelsmauer','Teufelsmauer',2022,2698,1428,50,'Blick zwischen Felsen hindurch auf eine Stadt und bewaldete Hügel.','View between rocks onto a town and wooded hills.']
];
const nr=i=>String(i+1).padStart(2,'0'),REIHE=i=>`t/zeichnungen/${nr(i)}.webp`,KLEIN=i=>`t/zeichnungen/k${nr(i)}.webp`,ORIGINAL=i=>`img/zeichnungen/${nr(i)}.webp`;
const EN=()=>document.documentElement.lang==='en',ruhe=matchMedia('(prefers-reduced-motion: reduce)');
const zwei=(d,e)=>d===e?d:`<span lang="de">${d}</span><span lang="en">${e}</span>`;
const zeile=i=>`<span class="rn">${nr(i)}</span><span class="tt">${zwei(B[i][0],B[i][1])}</span><span class="rn">${B[i][2]}</span>`;
const sagt=i=>{const e=+EN();return `${B[i][e]}, ${B[i][2]}. ${B[i][6+e]}`};
const zeichen=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
/* Neues Bild einsetzen, sobald es fertig entpackt ist, und darüberblenden: nichts springt, nichts wird kurz leer */
const setze=(ort,src,gilt=()=>true)=>{const g=new Image();g.alt='';g.draggable=false;g.src=src;
  return g.decode().then(()=>{if(!gilt())return;const t=ruhe.matches?0:260;
    for(const a of [...ort.children])a.animate({opacity:0},{duration:t,fill:'forwards'}).finished.then(()=>a.remove(),()=>{});
    ort.append(g);g.animate({opacity:[0,1]},{duration:t,easing:'ease'})})};

/* Die Grundlinie: von Hand gezogen, wiederholt sich alle 1600 px */
const LINIE=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='12' viewBox='0 0 1600 12'%3E%3Cpath d='M0 7.3L20 7.5L40 6.4L60 6.3L80 6.2L100 6.5L120 6.7L140 5.9L160 6.4L180 7.0L200 7.2L220 7.2L240 5.9L260 5.7L280 5.8L300 5.1L320 4.7L340 3.9L360 4.4L380 5.5L400 5.5L420 5.8L440 5.6L460 6.2L480 6.9L500 6.0L520 5.6L540 5.5L560 5.9L580 6.8L600 6.3L620 6.5L640 7.3L660 7.6L680 8.0L700 6.9L720 6.2L740 6.3L760 5.7L780 5.6L800 4.7L820 4.5L840 5.6L860 5.7L880 5.8L900 5.5L920 5.3L940 6.1L960 5.6L980 5.0L1000 4.8L1020 4.8L1040 6.1L1060 6.3L1080 6.2L1100 6.9L1120 7.3L1140 8.1L1160 7.6L1180 6.5L1200 6.5L1220 6.2L1240 6.4L1260 5.8L1280 5.1L1300 6.0L1320 6.4L1340 6.5L1360 6.1L1380 5.2L1400 5.7L1420 5.5L1440 4.7L1460 4.4L1480 4.0L1500 5.1L1520 5.8L1540 5.7L1560 6.3L1580 6.4L1600 7.3' fill='none' stroke='%23f2f2ef' stroke-width='1.8' stroke-linejoin='round'/%3E%3C/svg%3E")`;
const CSS=`
.zei{--sv:1vh;--boden:25;--g:1;--luecke:7vw;--links:9vw;position:fixed;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
@supports(height:1svh){.zei{--sv:1svh}}
/* --u: Höhe eines Prozents. In flachen Fenstern so viel kleiner, dass auch das höchste Blatt (67) unter dem Umschalter bleibt */
.zei .band{--u:min(var(--g)*var(--sv),((100 - var(--boden))*var(--sv) - var(--pad) - env(safe-area-inset-top) - 46px)/67);position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior:none;touch-action:pan-x;scrollbar-width:none;cursor:grab}
.zei .band::-webkit-scrollbar{display:none}
.zei .zieht{cursor:grabbing}.zei .zieht *{pointer-events:none}
.zei .spur{position:relative;display:flex;align-items:flex-end;gap:var(--luecke);width:max-content;height:100%;padding:0 9vw calc(var(--boden)*var(--sv)) var(--links)}
.zei .spur::after{content:"";position:absolute;left:0;right:0;bottom:calc(var(--boden)*var(--sv) - 5px);height:12px;background:${LINIE} repeat-x;pointer-events:none}
.zei figure{flex:none;display:grid;justify-items:start}
.zei figure button{display:grid;height:calc(var(--h)*var(--u));width:calc(var(--h)*var(--u)*var(--b)/var(--bh));cursor:zoom-in;transition:none}
.zei figure button:active{transform:none}
.zei figure img,.lupe .bl img{grid-area:1/1;width:100%;height:100%;max-width:none;pointer-events:none}
.zei .k{opacity:.55}
.zei .zeile,.lupe .zeile{display:flex;align-items:baseline;gap:12px;white-space:nowrap}
.zei figcaption{height:0;margin:22px 0 -22px}
/* Der Titel steht am linken Rand des Blatts. Ist das Blatt breiter als das Fenster (Handy), geht er mit, bis es zu Ende ist. */
.zei .breit figcaption{position:sticky;left:var(--links)}
.zeile .tt{font-size:14.5px;font-weight:500;letter-spacing:-.01em;line-height:1.3}
.zei .mini{position:absolute;left:calc(var(--pad) + env(safe-area-inset-left));right:calc(var(--pad) + env(safe-area-inset-right));bottom:max(var(--pad) + env(safe-area-inset-bottom),var(--knopf,0px));margin:0 auto;cursor:pointer;touch-action:none}
.zei .mini::before{content:"";position:absolute;inset:-14px 0}
.zei .mini div{position:absolute;inset:0;border-bottom:1px solid var(--ink)}
.zei .mini div:first-child{opacity:.3}
.zei .mini img{position:absolute;bottom:0;max-width:none;pointer-events:none}
/* Der eine Auftritt: die Stadt taucht von links aus der Nacht auf */
.zei .nacht{position:absolute;inset:0 auto 0 0;width:140vw;pointer-events:none;background:linear-gradient(90deg,transparent,var(--bg) 40vw);animation:zeiAuf 1.7s cubic-bezier(.35,0,.25,1) both paused}
.zei .nacht.los{animation-play-state:running}
@keyframes zeiAuf{from{transform:translateX(-40vw)}to{transform:translateX(100vw)}}
@media(max-width:760px){.zei{--boden:23;--g:.86;--luecke:15vw;--links:7vw}.zei figcaption{margin:18px 0 -18px}}
@media(max-height:520px){.zei{--boden:30;--g:.92}}
/* Licht an: das Original auf Papier. Farben des Abzugs, wie html[data-theme=light] in pof.css */
.lupe{--bg:#f4f4f1;--ink:#121212;--edge:#77746c;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;background:var(--bg);color:var(--ink);overflow:hidden;overscroll-behavior:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:zoom-in;outline:none}
.lupe::backdrop{background:#f4f4f1}
.lupe.nah{cursor:grab}.lupe.nah:active{cursor:grabbing}
.lupe .bl{position:absolute;left:0;top:0;display:grid;transform-origin:0 0;will-change:transform}
.lupe .vor{filter:brightness(0)}
.lupe .zeile{position:absolute;left:calc(var(--pad) + 4px + env(safe-area-inset-left));bottom:max(var(--pad) + env(safe-area-inset-bottom),var(--knopf,0px));max-width:calc(100% - 2*var(--pad) - 106px);flex-wrap:wrap;row-gap:4px;pointer-events:none;transition:opacity var(--d2,.2s) ease}
.lupe.nah .zeile{opacity:0}
.lupe button{position:absolute;display:grid;place-items:center;width:44px;height:44px;border-radius:var(--r-pill,8px)}
.lupe .zu{right:calc(var(--pad) - 6px + env(safe-area-inset-right));top:calc(var(--pad) - 6px + env(safe-area-inset-top))}
.lupe .her{right:calc(var(--pad) + 42px + env(safe-area-inset-right));bottom:calc(max(var(--pad) + env(safe-area-inset-bottom),var(--knopf,0px)) - 12px)}
.lupe .hin{right:calc(var(--pad) - 6px + env(safe-area-inset-right));bottom:calc(max(var(--pad) + env(safe-area-inset-bottom),var(--knopf,0px)) - 12px)}
.lupe svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
::view-transition-group(blatt){animation-duration:.42s;animation-timing-function:cubic-bezier(.23,1,.32,1)}
::view-transition-old(root),::view-transition-new(root){animation-duration:.24s}
`;

export function bauen(ort){
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  ort.innerHTML=`<div class="band"><div class="spur" role="list">${B.map((b,i)=>`<figure role="listitem"><button type="button" data-i="${i}" style="--h:${b[5]};--b:${b[3]};--bh:${b[4]}"><img class="k" src="${KLEIN(i)}" alt="" draggable="false"></button><figcaption class="zeile" aria-hidden="true">${zeile(i)}</figcaption></figure>`).join('')}</div></div><i class="nacht"></i><div class="mini" aria-hidden="true">${`<div>${B.map((b,i)=>`<img src="${KLEIN(i)}" alt="" draggable="false">`).join('')}</div>`.repeat(2)}</div>`;
  const [band,nacht,mini]=ort.children,spur=band.firstChild,F=[...spur.children],K=F.map(f=>f.firstChild),licht=mini.lastChild;
  let offen=false,erste=true;

  /* ---------- Maße, Stadt in klein, Drehen des Geräts ---------- */
  let X=[],L=0,W=0,H=0,mass=1,anker=null,selbst=0;   /* anker: Blatt und Stelle in der Fenstermitte, selbst: hierhin hat messen() gestellt */
  const rand=x=>Math.max(0,Math.min(L-W,x)),mitte=i=>X[i][0]+X[i][1]/2-W/2;
  const naechstes=x=>{let k=0,d=1e9;X.forEach((_,i)=>{const a=Math.abs(mitte(i)-x);if(a<d){d=a;k=i}});return k};
  /* In der App liegt ihr Zurück-Knopf unten über dem Fenster: Stadt, Titel und Pfeile rücken darüber */
  let knopf=0;const platz=()=>{let h=0;try{const k=parent!==window&&parent.document.getElementById('wovBack'),a=k&&k.getBoundingClientRect();if(a&&a.width)h=frameElement.getBoundingClientRect().bottom-a.top+8}catch(e){}
    knopf=h>8&&h<120?Math.round(h):0;for(const e of [ort,D])e.style.setProperty('--knopf',knopf+'px')};
  function messen(){if(!band.clientWidth)return;platz();W=band.clientWidth;H=band.clientHeight;L=spur.offsetWidth;X=F.map((f,i)=>[f.offsetLeft,K[i].offsetWidth]);
    const hoch=K.map(k=>k.offsetHeight),hmax=Math.max(...hoch),grund=F[0].offsetTop+F[0].offsetHeight;mini.style.width='';
    mass=Math.min(mini.clientWidth/L,Math.max(12,mini.offsetTop+mini.offsetHeight-grund-54)/hmax);   /* so breit wie das Fenster, in flachen Fenstern so hoch, dass die Titel frei bleiben */
    mini.style.width=L*mass+'px';mini.style.height=hmax*mass+'px';
    F.forEach((f,i)=>f.classList.toggle('breit',X[i][1]>W*.95));
    for(const e of mini.children)[...e.children].forEach((m,i)=>{m.style.left=X[i][0]*mass+'px';m.style.width=X[i][1]*mass+'px';m.style.height=hoch[i]*mass+'px'});
    band.scrollLeft=anker?rand(X[anker[0]][0]+anker[1]*X[anker[0]][1]-W/2):0;selbst=band.scrollLeft;ziel=null;v=0;zeig()}
  function zeig(){const l=band.scrollLeft*mass;licht.style.clipPath=`inset(-4px ${Math.max(0,(L-W)*mass-l)}px -4px ${Math.max(0,l)}px)`}
  band.addEventListener('scroll',()=>{if(!offen||band.clientWidth!==W||band.clientHeight!==H)return;zeig();const x=band.scrollLeft;if(Math.abs(x-selbst)<2)return;
    selbst=-9;if(x<2)anker=null;else{const i=naechstes(x);anker=[i,(x+W/2-X[i][0])/X[i][1]]}},{passive:true});
  new ResizeObserver(()=>{if(offen&&(band.clientWidth!==W||band.clientHeight!==H))messen()}).observe(band);
  document.fonts.ready.then(()=>{if(offen&&spur.offsetWidth!==L)messen()});   /* mit der richtigen Schrift können Titel breiter sein */

  /* ---------- Bilder: erst wenn ein Blatt in die Nähe kommt und nicht nur vorbeirauscht ---------- */
  const holen=i=>{const f=F[i];if(f.da)return f.da;io.unobserve(f);
    return f.da=setze(K[i],REIHE(i)).then(()=>{f.fertig=true},()=>{setTimeout(()=>{f.da=null;io.observe(f)},4000)})};
  const io=new IntersectionObserver(E=>{for(const e of E){const f=e.target;clearTimeout(f.uhr);if(e.isIntersecting)f.uhr=setTimeout(holen,80,F.indexOf(f))}},{root:band,rootMargin:'0px 120%'});
  F.forEach(f=>io.observe(f));

  /* ---------- Bewegung: Mausrad geht zur Seite, ziehen mit Schwung, Pfeiltasten von Blatt zu Blatt ---------- */
  let ziel=null,v=0,pos=0,lauf=0,zuletzt=0;
  function schritt(t){lauf=0;const d=Math.min(3,Math.max(.2,(t-zuletzt)/16.7));zuletzt=t;   /* d: vergangene Bilder bei 60 Hz, damit es auf jedem Bildschirm gleich schnell geht */
    if(ziel!=null){const w=ziel-pos,s=ruhe.matches?w:w*(1-Math.pow(.86,d))+Math.sign(w)*.6*d;if(Math.abs(s)>=Math.abs(w)){pos=ziel;ziel=null}else pos+=s}
    else if(Math.abs(v)>.3){pos=rand(pos-v*d);v*=Math.pow(.95,d)}else{v=0;return}
    band.scrollLeft=pos;lauf=requestAnimationFrame(schritt)}
  const los=()=>{if(lauf)return;pos=band.scrollLeft;zuletzt=performance.now();lauf=requestAnimationFrame(schritt)};
  const geh=x=>{v=0;ziel=rand(x);los()};
  ort.addEventListener('wheel',e=>{if(e.ctrlKey)return;const f=e.deltaMode===1?18:1;if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){ziel=null;return}
    if(e.cancelable)e.preventDefault();geh((ziel??band.scrollLeft)+e.deltaY*f*1.2)},{passive:false});
  let zx=null,weg=0;
  band.addEventListener('pointerdown',e=>{weg=0;v=0;ziel=null;if(e.pointerType==='mouse'&&!e.button)zx=e.clientX});
  addEventListener('pointermove',e=>{if(zx==null)return;const d=e.clientX-zx;zx=e.clientX;weg+=Math.abs(d);if(weg>5)band.classList.add('zieht');band.scrollLeft-=d;v=v*.4+d*.6});
  const lass=()=>{if(zx==null)return;zx=null;band.classList.remove('zieht');if(weg>5&&!ruhe.matches)los();else v=0};
  addEventListener('pointerup',lass);addEventListener('pointercancel',lass);
  addEventListener('keydown',e=>{if(!offen||D.open||e.metaKey||e.ctrlKey||e.altKey||document.body.classList.contains('mn'))return;
    const k=naechstes(ziel??band.scrollLeft),z={ArrowRight:k+1,ArrowDown:k+1,PageDown:k+1,ArrowLeft:k-1,ArrowUp:k-1,PageUp:k-1,Home:0,End:F.length-1}[e.key];
    if(z==null)return;e.preventDefault();geh(mitte(Math.max(0,Math.min(F.length-1,z))))});
  spur.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))geh(mitte(+e.target.dataset.i))});
  const spring=e=>geh((e.clientX-mini.getBoundingClientRect().left)/mass-W/2);
  mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);spring(e)});
  mini.addEventListener('pointermove',e=>{if(mini.hasPointerCapture(e.pointerId))spring(e)});

  /* ---------- Licht an: ein Blatt groß im Original. Es wächst aus seinem Platz in der Reihe und fliegt dorthin zurück. ---------- */
  const D=document.createElement('dialog');D.className='lupe';D.tabIndex=-1;
  D.innerHTML=`<div class="bl" role="img"></div><p class="zeile" aria-live="polite"></p><button type="button" class="zu">${zeichen('M6 6l12 12M18 6L6 18')}</button><button type="button" class="her">${zeichen('M14.5 5.5L8 12l6.5 6.5')}</button><button type="button" class="hin">${zeichen('M9.5 5.5L16 12l-6.5 6.5')}</button>`;
  document.body.append(D);
  const [bl,tx,kZu,kHer,kHin]=D.children;let n=0,s=1,fest=1,x=0,y=0,min=1,uhr=0,bildlauf=0;
  const dw=()=>D.clientWidth||innerWidth,dh=()=>(D.clientHeight||innerHeight)-(knopf&&knopf-14),bw=()=>B[n][3],bh=()=>B[n][4];
  /* Beim Zoomen skaliert nur die Grafikkarte. Steht das Bild, wird es einmal in der neuen Größe scharf gerechnet. */
  function setz(scharf){clearTimeout(uhr);if(scharf){fest=s;bl.style.width=bw()*s+'px';bl.style.height=bh()*s+'px'}else uhr=setTimeout(setz,160,true);
    bl.style.transform=`translate(${x}px,${y}px)`+(s===fest?'':` scale(${s/fest})`);D.classList.toggle('nah',s>min*1.02)}
  const halt=()=>{const w=bw()*s,h=bh()*s;x=w<=dw()?(dw()-w)/2:Math.min(0,Math.max(dw()-w,x));y=h<=dh()?(dh()-h)/2:Math.min(0,Math.max(dh()-h,y))};
  const passt=()=>{const eng=dw()<700,r=eng?14:Math.min(dw(),dh())*.06;s=min=Math.min((dw()-2*r)/bw(),(dh()-(eng?150:2*r+44))/bh());halt();setz(true)};
  const zoom=(f,cx,cy)=>{const z=Math.max(min,Math.min(min*8,s*f));x=cx-(cx-x)*z/s;y=cy-(cy-y)*z/s;s=z;halt();setz()};
  const fahr=(f,cx=dw()/2,cy=dh()/2)=>{cancelAnimationFrame(bildlauf);const a=s,b=f?Math.max(min,Math.min(min*8,s*f)):min;if(ruhe.matches){zoom(b/s,cx,cy);return}
    const t0=performance.now();(function g(t){const p=Math.max(0,Math.min(1,(t-t0)/260)),e=1-Math.pow(1-p,4);zoom((a+(b-a)*e)/s,cx,cy);if(p<1)bildlauf=requestAnimationFrame(g)})(t0)};
  function blatt(i,von=0){cancelAnimationFrame(bildlauf);n=(i+B.length)%B.length;const k=n;bl.setAttribute('aria-label',sagt(n));tx.innerHTML=zeile(n);
    bl.innerHTML=`<img class="vor" src="${F[n].fertig?REIHE(n):KLEIN(n)}" alt="" draggable="false">`;bl.style.translate=bl.style.opacity='';passt();
    setze(bl,ORIGINAL(n),()=>k===n&&D.open).catch(()=>{});
    if(von&&!ruhe.matches)bl.animate({translate:[`${von*56}px 0`,'0 0'],opacity:[0,1]},{duration:200,easing:'cubic-bezier(.23,1,.32,1)'})}
  const nenn=()=>history.replaceState(history.state,'','#zeichnungen-'+nr(n));
  const weiter=(r,wisch)=>{blatt(n+r,wisch?r:0);nenn()};
  /* Übergang des Browsers (View Transitions): dasselbe Blatt einmal in der Reihe, einmal groß. Tastatur und „Bewegung reduzieren“: ohne. */
  function wechsel(a,b,tu,ohne){if(ohne||ruhe.matches||!document.startViewTransition){tu();return}
    a.style.viewTransitionName='blatt';const w=document.startViewTransition(()=>{a.style.viewTransitionName='';tu();b.style.viewTransitionName='blatt'});
    w.ready.catch(()=>{});w.finished.catch(()=>{}).then(()=>{b.style.viewTransitionName=''})}
  function an(i,ohne){if(D.open){blatt(i);return}platz();wechsel(K[i],bl,()=>{D.showModal();D.focus();blatt(i)},ohne)}   /* Fokus auf dem Blatt, nicht auf dem Knopf zum Schließen */
  function aus(ohne){if(!D.open)return;cancelAnimationFrame(bildlauf);if(Math.abs(mitte(n)-band.scrollLeft)>W*.55){v=0;ziel=null;band.scrollLeft=rand(mitte(n))}
    wechsel(bl,K[n],()=>{D.close();K[n].focus({preventScroll:true})},ohne)}
  spur.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||weg>5){weg=0;return}
    v=0;ziel=null;history.pushState({blatt:1},'','#zeichnungen-'+nr(+b.dataset.i));an(+b.dataset.i,!e.detail)});
  /* Adresse: offen heißt #zeichnungen-08, Zurück schließt. Schließt man selbst, verschwindet dieser Schritt wieder aus dem Verlauf. */
  D.addEventListener('close',()=>{if(/^#zeichnungen-/.test(location.hash)){if(history.state&&history.state.blatt)history.back();else history.replaceState(null,'','#zeichnungen')}});
  D.addEventListener('cancel',e=>{e.preventDefault();aus(true)});
  kZu.onclick=e=>aus(!e.detail);kHer.onclick=()=>weiter(-1);kHin.onclick=()=>weiter(1);
  D.addEventListener('keydown',e=>{const t={ArrowRight:()=>weiter(1),ArrowLeft:()=>weiter(-1),'+':()=>fahr(1.6),'=':()=>fahr(1.6),'-':()=>fahr(1/1.6)}[e.key];if(!t||e.metaKey||e.ctrlKey||e.altKey)return;t();e.preventDefault();e.stopPropagation()});
  /* Zeiger: ziehen, zwei Finger, zur Seite wischen blättert, nach unten wischen schließt, Doppeltipp zoomt (Maus: ein Klick) */
  const P=new Map();let abstand=0,gang=0,vx=0,vy=0,tipp=0,mehr=false,achse='';
  const folge=(a,b)=>{bl.style.translate=a||b?`${a}px ${b}px`:'';bl.style.opacity=a?Math.max(.25,1-Math.abs(a)/dw()):''};
  D.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button>0)return;D.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});cancelAnimationFrame(bildlauf);
    if(P.size===1){gang=0;mehr=false;achse='';vx=e.clientX;vy=e.clientY}else{mehr=true;folge(0,0);const [a,b]=[...P.values()];abstand=Math.hypot(a.x-b.x,a.y-b.y)}});
  D.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const q={x:e.clientX,y:e.clientY};P.set(e.pointerId,q);
    if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(abstand)zoom(d/abstand,(a.x+b.x)/2,(a.y+b.y)/2);abstand=d;return}
    gang+=Math.abs(q.x-o.x)+Math.abs(q.y-o.y);if(s>min*1.02){x+=q.x-o.x;y+=q.y-o.y;halt();setz();return}
    if(mehr||e.pointerType==='mouse'||ruhe.matches)return;const dx=q.x-vx,dy=q.y-vy;if(!achse&&gang>8)achse=Math.abs(dx)>Math.abs(dy)?'x':dy>0?'y':'-';
    if(achse==='x')folge(dx,0);else if(achse==='y')folge(0,Math.max(0,dy))});
  const hoch=e=>{if(!P.delete(e.pointerId)||P.size)return;const dx=e.clientX-vx,dy=e.clientY-vy,fern=s<=min*1.02;
    if(e.type==='pointerup'&&!mehr&&fern){if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy)){weiter(dx<0?1:-1,e.pointerType!=='mouse');return}
      if(achse==='y'&&dy>90){aus();return}}
    if(achse==='x'||achse==='y'){const t=bl.style.translate,o=bl.style.opacity||1;folge(0,0);if(t)bl.animate({translate:[t,'0 0'],opacity:[o,1]},{duration:200,easing:'cubic-bezier(.23,1,.32,1)'})}
    if(e.type!=='pointerup'||mehr||gang>=6)return;const um=()=>fern?fahr(2.6,e.clientX,e.clientY):fahr(0,e.clientX,e.clientY);
    if(e.pointerType==='mouse'){um();return}const t=performance.now();if(t-tipp<320){um();tipp=0}else tipp=t};
  D.addEventListener('pointerup',hoch);D.addEventListener('pointercancel',hoch);
  D.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(bildlauf);zoom(Math.exp(-e.deltaY*(e.deltaMode===1?18:1)*(e.ctrlKey?.01:.0018)),e.clientX,e.clientY)},{passive:false});
  addEventListener('resize',()=>{if(D.open)passt()});

  /* ---------- Sprache: Titel in der Reihe wechseln über CSS, die Namen für die Vorlesehilfe hier ---------- */
  const sprache=()=>{const e=EN(),nenne=(el,d,en)=>el.setAttribute('aria-label',e?en:d);nenne(ort,'Zeichnungen','Drawings');K.forEach((k,i)=>k.setAttribute('aria-label',sagt(i)));if(D.open)bl.setAttribute('aria-label',sagt(n));
    nenne(D,'Zeichnung groß','Drawing, enlarged');nenne(kZu,'Schließen','Close');nenne(kHer,'Vorige Zeichnung','Previous drawing');nenne(kHin,'Nächste Zeichnung','Next drawing')};
  sprache();new MutationObserver(sprache).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

  /* ---------- Der Auftritt, einmal je Besuch: beginnt, wenn die ersten Blätter da sind und das pof-Intro den Blick freigibt ---------- */
  const vorhang=()=>{const e=document.documentElement.lastElementChild;return e.style.zIndex==='99998'&&e.style.background!=='rgba(0, 0, 0, 0)'};
  async function auftritt(){const warte=ms=>new Promise(r=>setTimeout(r,ms));await Promise.race([Promise.all([holen(0),holen(1)]),warte(1200)]);
    for(let i=0;i<40&&vorhang();i++)await warte(50);nacht.addEventListener('animationend',()=>nacht.remove(),{once:true});nacht.classList.add('los')}

  return {
    /* Ansicht zeigen; blattNr aus der Adresse (#zeichnungen-08) öffnet dieses Blatt groß, 0 schließt es */
    auf(blattNr){if(!offen){offen=true;messen()}
      if(erste){erste=false;if(blattNr||ruhe.matches)nacht.remove();else auftritt()}
      const i=blattNr-1;if(B[i]){if(D.open&&n===i)return;band.scrollLeft=rand(mitte(i));an(i,true)}else aus(true)},
    zu(){offen=false;ziel=null;v=0;if(D.open)D.close()}
  };
}
