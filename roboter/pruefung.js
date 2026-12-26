/* pof Roboter: Rechnungen ohne Oberfläche. Maße in mm, Volumen in ml, Zeit in s. Hier wird nichts gesendet.
   Woher die Werte kommen (nichts davon ist erfunden, Geschätztes steht dabei):
   - Arm: Kinematik (DH) von Universal Robots. Geprüft an der echten Pose vom 14.12.2026 (Abweichung 2,6 mm).
   - Kopf: am waagerechten Foto vom 14.12. gemessen (Maßstab: Düse fuhr 13,3 mm, 28 px): Handgelenk-Mitte 106 mm, Unterkante 66 mm über der Düsenspitze.
     Die Steuerung kennt nur 79 mm: ihr TCP sitzt oben an der 26-mm-Düse. Die Roboter-Basis liegt um dieselbe Länge über dem Tisch,
     darum ist die gemeldete Höhe z zugleich die Höhe der Spitze über dem Tisch (Papierprobe: 9,06 mm auf dem 9-mm-Brett).
   - Schraubköpfe auf den Leisten: am selben Foto rund 20 mm hoch, gerechnet wird mit 25.
   - Kartusche: Ø 70 × 220 mm, geschätzt aus dem Foto mit Messschieber in „Use of the Pugmill“. Einmal nachmessen.
   - Tonfluss: Zylinder Ø 52 vom 14.12. (Auftrag vase2_1): 7,1 bar, Düse 6 mm, 11 mm/s, Schicht 1,8 mm. Wand am Foto gemessen: 6,5 mm
     (oberer Rand innen 81 px, außen 105 px, Bahn Ø 52), also rund 0,13 ml/s. Der kleine Turm (Ø 12) kam nur auf 0,07 ml/s: halbes Tempo, 8 mm Wand.
   - Eimerpunkt 100 mm über dem Druck, Brett 9 mm: Robot_Script_reworked. */

/* ---------- 1 Arm ---------- */
export const UR={
  'ITE-UR5':{d:[89.159,0,0,109.15,94.65,82.3],a:[0,-425,-392.25,0,0,0],quer:[135.85,-119.7],r:[75,58,45,37.5],n:'UR5'},
  'ITE-UR10':{d:[127.3,0,0,163.941,115.7,92.2],a:[0,-612,-572.3,0,0,0],quer:[220.941,-171.9],r:[95,75,58,45],n:'UR10'},
  'ITE-UR16e':{d:[180.7,0,0,174.15,119.85,116.55],a:[0,-478.4,-360,0,0,0],quer:[176,-137],r:[95,75,60,45],n:'UR16e'}};
const AL=[Math.PI/2,0,0,Math.PI/2,-Math.PI/2,0];
/* 4×4-Matrizen als flache Liste, Zeile für Zeile */
const mul=(A,B)=>{const R=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)R[4*i+j]=A[4*i]*B[j]+A[4*i+1]*B[4+j]+A[4*i+2]*B[8+j]+A[4*i+3]*B[12+j];return R};
const inv=M=>{const t=[M[3],M[7],M[11]];return[M[0],M[4],M[8],-(M[0]*t[0]+M[4]*t[1]+M[8]*t[2]),M[1],M[5],M[9],-(M[1]*t[0]+M[5]*t[1]+M[9]*t[2]),M[2],M[6],M[10],-(M[2]*t[0]+M[6]*t[1]+M[10]*t[2]),0,0,0,1]};
const dh=(u,i,q)=>{const ca=Math.cos(AL[i]),sa=Math.sin(AL[i]),c=Math.cos(q),s=Math.sin(q);return[c,-s*ca,s*sa,u.a[i]*c,s,c*ca,-c*sa,u.a[i]*s,0,sa,ca,u.d[i],0,0,0,1]};
const drehvek=v=>{const w=Math.hypot(...v),[x,y,z]=v.map(k=>k/w),c=Math.cos(w),s=Math.sin(w),k=1-c;return[c+x*x*k,x*y*k-z*s,x*z*k+y*s,0,y*x*k+z*s,c+y*y*k,y*z*k-x*s,0,z*x*k-y*s,z*y*k+x*s,c+z*z*k,0,0,0,0,1]};
/* TCP aus der Steuerung (lese_zustand.py, 14.12.) */
export const TCP=(()=>{const M=drehvek([1.22185,1.19987,-1.21836]);M[3]=-59.27;M[7]=79.28;M[11]=59.86;return M})();
const TCPI=inv(TCP);
export function vorwaerts(u,q){let M=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];const L=[M];for(let i=0;i<6;i++){M=mul(M,dh(u,i,q[i]));L.push(M)}return L}
/* Flansch-Lage → Gelenkwinkel. Zweig wie am 14.12.: Schulter, Ellbogen oben, Handgelenk (Vorzeichen s,w,e). null = kommt nicht hin */
export function rueckwaerts(u,T,zweig=[1,1,1]){
  const d4=u.d[3],d5=u.d[4],d6=u.d[5],a2=u.a[1],a3=u.a[2];
  const px=T[3]-d6*T[2],py=T[7]-d6*T[6],r=Math.hypot(px,py);if(r<d4)return null;
  const q1=Math.atan2(py,px)+zweig[0]*Math.acos(d4/r)+Math.PI/2,s1=Math.sin(q1),c1=Math.cos(q1);
  const k5=(T[3]*s1-T[7]*c1-d4)/d6;if(Math.abs(k5)>1+1e-9)return null;
  const q5=zweig[1]*Math.acos(Math.max(-1,Math.min(1,k5))),s5=Math.sin(q5);
  const q6=Math.abs(s5)<1e-9?0:Math.atan2((-T[1]*s1+T[5]*c1)/s5,(T[0]*s1-T[4]*c1)/s5);
  const T14=mul(mul(inv(dh(u,0,q1)),T),inv(mul(dh(u,4,q5),dh(u,5,q6))));
  const x=T14[3]-d4*T14[1],y=T14[7]-d4*T14[5],l=Math.hypot(x,y),k3=(l*l-a2*a2-a3*a3)/(2*a2*a3);
  if(Math.abs(k3)>1)return null;
  const q3=zweig[2]*Math.acos(k3),q2=-Math.atan2(y,-x)+Math.asin(a3*Math.sin(q3)/l);
  const T34=mul(inv(mul(dh(u,1,q2),dh(u,2,q3))),T14),q4=Math.atan2(T34[4],T34[0]);
  const q=[q1,q2,q3,q4,q5,q6];q.streck=l/(Math.abs(a2)+Math.abs(a3));return q}
/* Düsenspitze (Roboter-Koordinaten) → Arm. gier = Drehung des Werkzeugs um die Senkrechte (14.12.: −7,96°) */
export const SOCKEL=27; // Basis über dem Tisch, nur für Zeichnung und 3D
export const GIER=-0.13897,STRECK=.985; // nie ganz gestreckt: 1,5 % Reserve
export function arm(sys,x,y,z,gier=GIER){const u=UR[sys];if(!u)return null;const c=Math.cos(gier),s=Math.sin(gier);
  const T=mul([c,-s,0,x,s,c,0,y,0,0,1,z,0,0,0,1],TCPI),q=rueckwaerts(u,T);if(!q||q.length!==6||q.streck>STRECK)return{ok:false};
  return{ok:true,q,streck:q.streck,T}}
/* Gelenkpunkte und Achsen für die Zeichnung, z über dem Tisch */
export function glieder(sys,q){const u=UR[sys],L=vorwaerts(u,q),P=L.map(M=>[M[3],M[7],M[11]+SOCKEL]),ax=[L[1][2],L[1][6],L[1][10]],plus=(p,k)=>p.map((v,i)=>v+ax[i]*k),o=u.quer[0],w=u.quer[0]+u.quer[1];
  return{L,P,ax,oben:[plus(P[1],o),plus(P[2],o)],unten:[plus(P[2],w),plus(P[3],w)],hand:[P[3],P[4],P[5],P[6]]}}

/* ---------- 2 Druckkopf: Teile neben der Düse, Koordinaten ab Düsenspitze (x weg vom Flansch negativ, z oben) ---------- */
const N=47*Math.PI/180,K=s=>[0,Math.sin(N)*s,113+Math.cos(N)*s];
export const KOPF={flansch:[60,60.3,105.4],neigung:47,teile:[
  {n:'Düse',a:[0,0,0],b:[0,0,28],r:4},{n:'Halter Düse',a:[0,0,28],b:[0,0,72],r:12},{n:'Schnecke',a:[0,0,72],b:[0,0,218],r:17},{n:'Motor',a:[0,0,224],b:[0,0,284],r:29},
  {n:'Hals',a:K(20),b:K(85),r:22},{n:'Kartusche',a:K(85),b:K(310),r:48},{n:'Halter',a:[18,20,112],b:[56,58,108],r:26}]};
/* tiefste Stelle des Kopfs neben der Düse: am Foto 66 mm, minus 6 mm für Kabel und Messfehler */
export const KOPF_UNTEN=60;

/* ---------- 3 Standardwerte und Annahmen ---------- */
export const ANN={kopf:KOPF_UNTEN,hind:25,sich:15,eimer:100,rand:25,brettMin:9,kd:70,kl:220,rest:10};
export const MITTE=[-528,-190]; // Druckmitte in Roboter-Koordinaten, Brett C vom 14.12.

/* Seite (Mitte des Drucks = 0|0, Roboter unten) ↔ Roboter-Koordinaten */
export function lage(mitte){const ab=Math.hypot(mitte[0],mitte[1])||1,w=Math.PI/2-Math.atan2(mitte[1],mitte[0]),c=Math.cos(w),s=Math.sin(w);
  return{ab,w,zuRob:(x,y)=>[c*x+s*(y+ab),-s*x+c*(y+ab)],zuSeite:(x,y)=>[c*x-s*y,s*x+c*y-ab]}}

/* Probepunkte: je Schicht die äußersten Punkte in 12 Richtungen, höchstens 40 Schichten, die oberste immer */
const CO=[...Array(12)].map((_,j)=>Math.cos(j*Math.PI/6)),SI=[...Array(12)].map((_,j)=>Math.sin(j*Math.PI/6));
export function proben(pts){const S=new Map();for(const p of pts){let e=S.get(p.s);if(!e)S.set(p.s,e=[]);e.push(p)}
  const ks=[...S.keys()].sort((a,b)=>a-b),st=Math.max(1,Math.ceil(ks.length/40)),out=[];
  ks.forEach((k,i)=>{if(i%st&&i!==ks.length-1)return;const L=S.get(k),b=new Array(12).fill(null),bw=new Array(12).fill(-1e9);
    for(const p of L)for(let j=0;j<12;j++){const w=p.x*CO[j]+p.y*SI[j];if(w>bw[j]){bw[j]=w;b[j]=p}}out.push(...new Set(b))});return out}

/* ---------- 4 Brett-Höhe automatisch ----------
   unten: Kopf bleibt um die Sicherheit über Leisten und Schrauben, Brett ist nie dünner als 9 mm.
   oben: Arm erreicht jeden Punkt und den Eimerpunkt über dem höchsten Punkt. */
function erreicht(sys,L,P,H,brett,o){let mx=0;
  const nimm=(x,y,z)=>{const[r,t]=L.zuRob(x,y),A=arm(sys,r,t,z);if(!A.ok)return false;if(A.streck>mx)mx=A.streck;return true};
  for(const p of P)if(!nimm(p.x,p.y,brett+o.nh+p.z))return null;
  if(!nimm(0,0,brett+o.nh+H+o.eimer))return null;return{streck:mx}}
export function brettBereich(pts,o){const H=o.H,P=o.proben||proben(pts),L=lage(o.mitte),u=UR[o.sys];
  const unten=Math.max(o.brettMin,Math.ceil(o.hind+o.sich-o.kopf-o.nh));
  if(!u)return{unten,oben:null,auto:unten,kannPruefen:false};
  if(!erreicht(o.sys,L,P,H,unten,o))return{unten,oben:null,auto:unten,kannPruefen:true,maxH:maxHoehe(pts,Object.assign({},o,{brett:unten,proben:P}))};
  let a=unten,b=unten+1200;for(let i=0;i<14;i++){const m=(a+b)/2;erreicht(o.sys,L,P,H,m,o)?a=m:b=m}
  return{unten,oben:Math.floor(a),auto:unten,kannPruefen:true}}
/* höchster Druck, der an diesem Platz noch geht (gleiche Form, oben gekappt) */
export function maxHoehe(pts,o){const P=(o.proben||proben(pts)).slice().sort((p,q)=>p.z-q.z),L=lage(o.mitte);let H=0;
  const geht=(x,y,z)=>{const[r,t]=L.zuRob(x,y);return arm(o.sys,r,t,z).ok};
  let a=0,b=o.H;const ok=h=>P.every(p=>p.z>h||geht(p.x,p.y,o.brett+o.nh+p.z))&&geht(0,0,o.brett+o.nh+h+o.eimer);
  if(!ok(0))return 0;for(let i=0;i<14;i++){const m=(a+b)/2;ok(m)?a=m:b=m}H=a;return Math.floor(H)}

/* ---------- 5 Prüfung: Düse, Kopf, Brett, Arm ----------
   Ergebnis je Zeile: st 'ok' | 'mess' (noch messen) | 'warn' | 'bad', kurz (Wert), tun (was hilft) */
const de=(x,n=0)=>(Math.round(x*10**n)/10**n).toLocaleString('de-DE',{minimumFractionDigits:0,maximumFractionDigits:n});
export function pruefen(pts,o){const Z=[],B=o.brett,add=(id,n,st,kurz,tun)=>Z.push({id,n,st,kurz,tun:tun||''});
  let H=0,R=0,zmin=1e9;for(const p of pts){if(p.z>H)H=p.z;if(p.z<zmin)zmin=p.z;const m=Math.max(Math.abs(p.x),Math.abs(p.y));if(m>R)R=m}
  const oo=Object.assign({},o,{H}),P=pts.length?proben(pts):[],ber=pts.length?brettBereich(pts,Object.assign({},oo,{proben:P})):{unten:Math.max(o.brettMin,Math.ceil(o.hind+o.sich-o.kopf-o.nh)),oben:null,auto:Math.max(o.brettMin,Math.ceil(o.hind+o.sich-o.kopf-o.nh)),kannPruefen:false};
  /* Brett-Höhe: gerechnet reicht nicht zum Drucken. Am 14.12. ging eine Düse kaputt, weil die Höhe geschätzt war. */
  const alt=o.mess?(Date.now()-o.mess.t)/36e5:null,uhr=o.mess?new Date(o.mess.t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  if(!(B>0))add('hoehe','Brett-Höhe','bad','0 mm','Ein Brett hat immer eine Dicke. Oberkante über dem Tisch messen.');
  else if(!o.mess)add('hoehe','Brett-Höhe','mess',de(B,1)+(o.eing?' mm, eingestellt':' mm, gerechnet'),'Vor dem Druck messen: Düse mit einem Blatt Papier aufs Brett setzen.');
  else if(alt>12)add('hoehe','Brett-Höhe','mess',de(B,1)+' mm, alt','Gemessen am '+uhr+'. Vor dem Druck neu messen.');
  else add('hoehe','Brett-Höhe','ok',de(B,1)+' mm, gemessen');
  /* Düse gegen Brett: Abstand der ersten Schicht */
  const g=o.nh;
  if(g<Math.max(0.3,0.3*o.lh))add('duese','Düse','bad',g<0?de(-g,1)+' mm im Brett':g===0?'liegt auf dem Brett':'nur '+de(g,1)+' mm Luft','Düsenhöhe auf '+de(o.lh,1)+' mm stellen (eine Schicht).');
  else if(g<0.6*o.lh)add('duese','Düse','warn',de(g,1)+' mm über Brett','Knapp für '+de(o.lh,1)+' mm Schichten. Besser eine Schichthöhe.');
  else if(g>1.3*o.lh+0.01)add('duese','Düse','warn',de(g,1)+' mm über Brett','Zu hoch für '+de(o.lh,1)+' mm Schichten, der Ton haftet schlecht.');
  else add('duese','Düse','ok',de(g,1)+' mm über Brett');
  /* Kopf (Handgelenk, Halter, Kartusche) gegen Tisch, Leisten, Schrauben */
  const luft=B+o.nh+o.kopf-o.hind;
  if(luft<o.sich/3)add('kopf','Kopf','bad',luft<0?de(-luft)+' mm zu tief':'nur '+de(luft)+' mm Luft','Halter oder Kartusche trifft die Leisten. Brett auf '+de(ber.unten)+' mm unterbauen.');
  else if(luft<o.sich)add('kopf','Kopf','warn',de(luft)+' mm über den Leisten','Unter '+de(o.sich)+' mm Sicherheit. Brett auf '+de(ber.unten)+' mm unterbauen.');
  else add('kopf','Kopf','ok',de(luft)+' mm über den Leisten');
  if(!pts.length)return{zeilen:Z,bereich:ber,H:0,stufe:stufe(Z),luft,abstand:g};
  /* Druck auf dem Brett */
  const rand=o.bg/2-R-o.bw/2;
  if(rand<0)add('brett','Brett','bad',de(-rand)+' mm über der Kante','Der Druck passt nicht aufs Brett. Kleiner drucken oder Brett ab '+de(Math.ceil((R+o.bw/2+o.rand)*2/10)*10)+' mm.');
  else if(rand<o.rand)add('brett','Brett','warn',de(rand)+' mm bis zur Kante','Unter '+de(o.rand)+' mm. Am 14.12. liefen zwei Drucke über den Rand.');
  else add('brett','Brett','ok',de(rand)+' mm Rand frei');
  /* Arm: Reichweite oben und Nähe zum Sockel */
  const L=lage(o.mitte),nah=Math.min(...P.map(p=>Math.hypot(...L.zuRob(p.x,p.y))));let st=null;
  if(UR[o.sys]){const e=erreicht(o.sys,L,P,H,B,oo);
    if(!e){const m=maxHoehe(pts,Object.assign({},oo,{proben:P,brett:B}));
      add('arm','Arm','bad',m>0?'nur bis '+de(m)+' mm':'kommt nicht hin',ber.oben!=null&&ber.oben<B?'Brett auf höchstens '+de(ber.oben)+' mm senken.':m>0?'Niedriger drucken, Eimer tiefer oder näher an den Roboter.':'Druckmitte prüfen: '+de(L.ab)+' mm vom Sockel.')}
    else if(nah<250)add('arm','Arm','bad',de(nah)+' mm am Sockel','Zu nah: Kartusche und Arm treffen sich. Weiter weg vom Roboter.');
    else{st=e.streck;const res=ber.oben!=null?ber.oben-B:0;add('arm','Arm',res<20||e.streck>.96?'warn':'ok',de(res)+' mm Reserve oben',res<20||e.streck>.96?'Fast gestreckt. In Grasshopper die Simulation ansehen.':'')}}
  else{const r=Math.max(...P.map(p=>Math.hypot(...L.zuRob(p.x,p.y))));add('arm','Arm',r>(o.reach||1000)?'bad':'warn',de(r)+' mm vom Sockel','Für dieses System nur der Abstand geprüft, keine Höhe.')}
  return{zeilen:Z,bereich:ber,H,R,rand,luft,abstand:g,streck:st,stufe:stufe(Z)}}
/* mess = Rechnung passt, aber das Brett ist noch nicht gemessen */
const stufe=Z=>['bad','warn','mess'].find(k=>Z.some(z=>z.st===k))||'ok';

/* ---------- 6 Kartusche ---------- */
/* nutzbares Volumen einer Füllung in ml */
export const fuellung=(d,l,rest)=>Math.PI/4*d*d*l*(1-rest/100)/1000;
/* Ton bis zu jedem Punkt in ml: Weg × Schichthöhe × Wulstbreite (Rechteck, also eher zu viel als zu wenig) */
export function verbrauch(pts,lh,bw){const V=new Float64Array(pts.length);let v=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];v+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)*lh*bw/1000;V[i]=v}return V}
/* Wann nachfüllen: immer am Ende einer ganzen Schicht, bevor die nächste nicht mehr reicht. start = Füllstand 0..1 */
export function nachfuellen(pts,V,nutz,start=1){const n=pts.length,W=[];if(!n||!(nutz>0))return{wechsel:W,kartuschen:0,schichten:0,gesamt:0,zuGross:false,cap0:0};
  const A=[0];for(let i=1;i<n;i++)if(pts[i].s!==pts[i-1].s)A.push(i);
  const cap0=nutz*start;let cap=cap0,von=0,gross=false;   // von = Volumen beim letzten Füllen
  A.forEach((i0,k)=>{const i1=k+1<A.length?A[k+1]-1:n-1,vor=i0?V[i0-1]:0,ende=V[i1];
    if(ende-von>cap+1e-9){if(vor-von>0||cap<nutz-1e-9){W.push({nachSchicht:k,punkt:i0,hoehe:i0?pts[i0-1].z:0,rest:Math.max(0,cap-(vor-von)),bis:vor});von=vor;cap=nutz}
      if(ende-von>nutz+1e-9)gross=true}});
  const vorher=W.length&&W[0].nachSchicht===0?1:0;   // vor dem Start füllen ist keine zusätzliche Kartusche
  return{wechsel:W,vorher,kartuschen:W.length+1-vorher,schichten:A.length,gesamt:V[n-1],zuGross:gross,cap0}}
/* Füllstand 0..1 an Punkt i, dazu welche Füllung läuft und wie viele Schichten bis zum nächsten Nachfüllen */
export function stand(N,V,nutz,i){let von=0,cap=N.cap0,nr=1-(N.vorher||0),naechst=null;for(const w of N.wechsel){if(i>=w.punkt){von=w.bis;cap=nutz;nr++}else{naechst=w;break}}
  return{f:Math.max(0,Math.min(1,(cap-(V[i]-von))/nutz)),nr,naechst}}

/* ---------- 7 Wulst ---------- */
export const REF={bar:7.1,duese:6,tempo:11,schicht:1.8,breite:6.5};
export const TONF={weich:1.18,mittel:1,fest:.86};
/* Tonfluss in mm³/s, geeicht am Druck vom 14.12.; kal = Faktor aus deinem Wulst-Foto.
   Die Schnecke fördert, darum wirken Druck und Düse hier nur einfach (Annahme, nicht gemessen). */
export const fluss=(bar,duese,ton,kal=1)=>REF.tempo*REF.schicht*REF.breite*Math.max(0,bar-.8)/(REF.bar-.8)*(duese/REF.duese)*(TONF[ton]||1)*kal;
export const breite=(Q,v,lh)=>Q/(Math.max(.1,v)*Math.max(.1,lh));
/* Nachstellen: Tempo wirkt direkt (Breite ~ 1/Tempo), Druck über den Fluss. Je Durchgang höchstens ±30 %, wie im Ton-Modell vom 14.12. */
export function nachstellen(ist,soll,v,bar){const f=ist/soll,g=Math.max(1/1.3,Math.min(1.3,f)),begrenzt=Math.abs(g-f)>1e-6;
  return{f,begrenzt,tempo:Math.round(v*g*2)/2,bar:Math.round((.8+(bar-.8)/g)*10)/10}}
