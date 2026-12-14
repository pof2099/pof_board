/* pof Maker Space · Stapel-Kern: Bausteine (Profil r(z,θ)) und der Körper-Erzeuger. Gemeinsam für Stapel-Studio und Schachbrett (Figuren aus Stapel-Bausteinen). */
import {runForm} from './knoten.js';
/* ---------- Bausteine: Profil r(z,θ) ---------- */
export const TYPES={
 kugel:{n:'Kugel',d:56,h:48,ic:'<circle cx="16" cy="16" r="11"/>'},
 halb:{n:'Halbkugel',d:56,h:26,ic:'<path d="M5 12h22a11 11 0 0 1-22 0z"/>'},
 sechs:{n:'Sechseck',d:56,h:30,ic:'<path d="M9 9h14l5 7-5 7H9l-5-7z"/>'},
 diamant:{n:'Diamant',d:56,h:36,ic:'<path d="M5 13l5-6h12l5 6-11 12z"/>'},
 kegel:{n:'Kegel',d:56,h:44,ic:'<path d="M7 26h18l-4-20h-10z"/>'},
 trichter:{n:'Trichter',d:56,h:36,ic:'<path d="M5 6h22l-7 20h-8z"/>'},
 rippe:{n:'Rippen',d:44,h:70,ic:'<path d="M9 5v22M13 5v22M17 5v22M21 5v22"/>'},
 welle:{n:'Welle',d:44,h:80,ic:'<path d="M11 4c-4 4 4 6 0 10s4 6 0 10M21 4c4 4-4 6 0 10s-4 6 0 10"/>'},
 twist:{n:'Twist',d:40,h:90,ic:'<path d="M10 5l12 6M10 11l12 6M10 17l12 6M10 23l12 4"/>'},
 perlen:{n:'Perlen',d:40,h:84,ic:'<circle cx="16" cy="8" r="4"/><circle cx="16" cy="16" r="4"/><circle cx="16" cy="24" r="4"/>'},
 sanduhr:{n:'Sanduhr',d:50,h:60,ic:'<path d="M8 5h16c0 8-6 9-6 11s6 3 6 11H8c0-8 6-9 6-11s-6-3-6-11z"/>'},
 stachel:{n:'Stacheln',d:60,h:50,ic:'<path d="M6 10l3 3 3-3 3 3 3-3 3 3 3-3 3 3v10H6z"/>'},
 quader:{n:'Quader',d:44,h:60,ic:'<rect x="9" y="5" width="14" height="22"/>'},
 scheibe:{n:'Scheibe',d:70,h:8,ic:'<rect x="4" y="13" width="24" height="6" rx="2"/>'},
 zylinder:{n:'Zylinder',d:46,h:50,ic:'<ellipse cx="16" cy="7" rx="9" ry="3"/><path d="M7 7v18c0 2 4 3 9 3s9-1 9-3V7"/>'},
 glocke:{n:'Glocke',d:62,h:52,ic:'<path d="M12 6h8c0 6 6 10 7 20H5c1-10 7-14 7-20z"/>'},
 pilz:{n:'Pilz',d:66,h:40,ic:'<path d="M4 15c0-6 5-10 12-10s12 4 12 10z"/><path d="M12 15v11h8V15"/>'},
 zickzack:{n:'Zickzack',d:44,h:80,ic:'<path d="M10 4l12 4-12 4 12 4-12 4 12 4"/>'},
 rillen:{n:'Rillen',d:52,h:46,ic:'<path d="M6 8h20M6 13h20M6 18h20M6 23h20"/>'},
 schirm:{n:'Schirm gerippt',d:200,h:150,lamp:1,ic:'<path d="M12 6h8l9 18H3z"/><path d="M10 10l-3 13M16 6v18M22 10l3 13"/>'},
 schirmw:{n:'Schirm Welle',d:220,h:140,lamp:1,ic:'<path d="M12 6h8c2 6 6 8 9 18H3c3-10 7-12 9-18z"/>'},
 fassung:{n:'Fassung E27',d:56,h:34,ic:'<rect x="9" y="10" width="14" height="14" rx="3"/><path d="M16 4v6"/>'},
 wuerfel:{n:'Würfel',d:46,h:42,ic:'<rect x="7" y="7" width="18" height="18" rx="4"/>'},
};
export const poly=(t,n)=>{const a=2*Math.PI/n,m=((t%a)+a)%a;return Math.cos(Math.PI/n)/Math.cos(m-a/2)};
export function rad(p,z,t){const R=p.d/2,h=p.h,f=z/h;
  switch(p.t){
  case 'kugel':{const c=h/2,rr=Math.max(0,R*R-(z-c)*(z-c));return Math.sqrt(rr)}
  case 'halb':{const u=(h-z)/h;return R*Math.sqrt(Math.max(0,1-u*u*0.84))}
  case 'sechs':return R*poly(t,6);
  case 'quader':return R*poly(t+Math.PI/4,4)*0.75;
  case 'diamant':{const k=0.42,r=f<k?0.6+0.4*f/k:1-0.38*(f-k)/(1-k);return R*r*poly(t,8)}
  case 'kegel':return R*(1-0.45*f);
  case 'trichter':return R*(0.55+0.45*f);
  case 'rippe':return R*(1+0.055*Math.pow(Math.abs(Math.cos(t*12)),0.7)-0.03);
  case 'welle':return R*(0.8+0.2*Math.cos(2*Math.PI*f*3));
  case 'twist':{const tw=p.h/45;return R*(0.78+0.22*Math.pow(Math.abs(Math.cos(2*t+Math.PI*f*tw*2)),0.8))}
  case 'perlen':{const k=Math.max(2,Math.round(h/(p.d*0.62)));const s=Math.abs(Math.sin(Math.PI*f*k));return R*(0.6+0.4*Math.sqrt(s))}
  case 'sanduhr':{const u=2*f-1;return R*(0.52+0.48*u*u)}
  case 'stachel':{const rows=Math.max(3,Math.round(h/9)),row=Math.floor(f*rows),ph=(row%2)*Math.PI/12;
    const a=Math.max(0,Math.cos(12*(t+ph))),b=Math.sin(Math.PI*((f*rows)%1));return R*(0.86+0.16*Math.pow(a,3)*b)}
  case 'scheibe':{const e=Math.min(z,h-z);return R-Math.max(0,1.6-e)*0.8}
  case 'zylinder':{const e=Math.min(z,h-z);return R-Math.max(0,1.2-e)*0.6}
  case 'glocke':{const u=1-f;return R*(0.42+0.58*Math.pow(u,1.6))+R*0.06*Math.sin(Math.PI*f)}
  case 'pilz':{return f<0.45?R*0.42:R*(0.42+0.58*Math.sqrt(Math.max(0,1-Math.pow((f-0.45)/0.55*1.0,2)))*Math.min(1,(f-0.45)*8))}
  case 'zickzack':{const k=Math.max(2,Math.round(h/(p.d*0.55)));const u=(f*k)%1;return R*(0.62+0.38*(1-Math.abs(2*u-1)))}
  case 'rillen':{const k=Math.max(3,Math.round(h/7));return R*(0.9+0.1*Math.abs(Math.cos(Math.PI*f*k)))}
  case 'schirm':{const u=f;return R*(0.36+0.64*u)*(1+0.05*Math.pow(Math.abs(Math.cos(t*16)),0.6))}
  case 'schirmw':{const u=f;return R*(0.34+0.66*Math.pow(u,0.8))+R*0.04*Math.sin(t*10+u*6)}
  case 'fassung':{const e=Math.min(z,h-z);return R-Math.max(0,1.2-e)*0.6}
  case 'wuerfel':{const n=poly(t+Math.PI/4,4);const c=Math.min(n,1.18);return R*0.8*c}
  }return R}
/* Ein geschlossener Körper mit Löchern unten/oben (Pin, Kerze, Kabel). Einheiten mm. */
export function gravurMaske(txt,R){const N=480,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,N,N);
  g.translate(N,0);g.scale(-1,1);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';const Z=String(txt).split('\n').slice(0,2);let fs=N*0.34;
  g.font='700 '+fs+'px Helvetica,Arial,sans-serif';while(Math.max(...Z.map(t=>g.measureText(t).width))>N*0.86&&fs>20){fs-=4;g.font='700 '+fs+'px Helvetica,Arial,sans-serif'}
  Z.forEach((t,i)=>g.fillText(t,N/2,N/2+(i-(Z.length-1)/2)*fs*1.05));const d=g.getImageData(0,0,N,N).data;
  return (x,y)=>{const u=Math.round((x/R*0.5+0.5)*N),v=Math.round((0.5-y/R*0.5)*N);if(u<0||v<0||u>=N||v>=N)return false;return d[(v*N+u)*4]>127}}
export function solid(p,NT,NZ,bot,top){
  const V=[],F=[],h=p.h,minR=Math.max(bot.r,top.r)+2.2;
  const ring=(z,rf)=>{const s=V.length/3;for(let j=0;j<NT;j++){const t=j/NT*2*Math.PI;const r=rf(z,t);V.push(r*Math.cos(t),r*Math.sin(t),z)}return s};
  const outer=(z,t)=>{let r;if(p.nodes&&p.nodes.length){const R0=p.d/2,st=runForm(p.nodes,{r:R0,u:t/(2*Math.PI),f:z/h,H:h});r=rad(p,z,st.u*2*Math.PI)+(st.r-R0)}else r=p.rf?p.rf(z,t):rad(p,z,t);const inHole=(bot.r&&z<=bot.d+1)||(top.r&&z>=h-top.d-1);if(inHole)r=Math.max(r,minR);return Math.max(r,0.6)};
  const ZS=p.zs||Array.from({length:NZ+1},(_,i)=>h*i/NZ);NZ=ZS.length-1;const rows=[];for(let i=0;i<=NZ;i++)rows.push(ring(ZS[i],outer));
  const q=(a,b,c,d)=>F.push(a,b,c,a,c,d);
  for(let i=0;i<NZ;i++)for(let j=0;j<NT;j++){const j2=(j+1)%NT;q(rows[i]+j,rows[i]+j2,rows[i+1]+j2,rows[i+1]+j)}
  const circ=(z,r)=>ring(z,()=>r),cen=(z)=>{V.push(0,0,z);return V.length/3-1};
  const through=bot.r&&top.r&&bot.r===top.r&&bot.d+top.d>=h;
  function cap(O,zc,hole,s,noBottom,Jfixed){const tri=[];const T=(a,b,c)=>tri.push(a,b,c);
    if(!hole.r){const C=cen(zc);for(let j=0;j<NT;j++){const j2=(j+1)%NT;T(O+j,O+j2,C)}}
    else{const I=circ(zc,hole.r);for(let j=0;j<NT;j++){const j2=(j+1)%NT;T(O+j,O+j2,I+j2);T(O+j,I+j2,I+j)}
      if(!noBottom){const J=Jfixed!=null?Jfixed:circ(zc-s*hole.d,hole.r);for(let j=0;j<NT;j++){const j2=(j+1)%NT;T(I+j,I+j2,J+j2);T(I+j,J+j2,J+j)}
        if(Jfixed==null){const C=cen(zc-s*hole.d);for(let j=0;j<NT;j++){const j2=(j+1)%NT;T(J+j,J+j2,C)}}}
      if(Jfixed!=null)return {tri,I}}
    if(s<0)for(let k=0;k<tri.length;k+=3){const a=tri[k];tri[k]=tri[k+1];tri[k+1]=a}
    F.push(...tri);return {I:null}}
  if(through){ // Kabel-/Stabloch ganz durch
    const tri=[];const T=(a,b,c)=>tri.push(a,b,c);const O=rows[NZ],I=circ(h,top.r),J=circ(0,top.r),Ob=rows[0];
    for(let j=0;j<NT;j++){const j2=(j+1)%NT;T(O+j,O+j2,I+j2);T(O+j,I+j2,I+j);T(I+j,I+j2,J+j2);T(I+j,J+j2,J+j);T(Ob+j2,Ob+j,J+j);T(Ob+j2,J+j,J+j2)}
    F.push(...tri)}
  else{cap(rows[NZ],h,top,1);
    if(p.g&&!bot.r){/* Gravur: Boden als feines Raster, Schrift 0,6 mm vertieft, von unten lesbar (wie bei den Vasen) */
      let mr=1e9;for(let j=0;j<NT;j++)mr=Math.min(mr,Math.hypot(V[(rows[0]+j)*3],V[(rows[0]+j)*3+1]));
      const GM=gravurMaske(p.g,mr*0.62),NR=Math.max(24,Math.round(mr/0.45)),ring0=V.length/3;
      for(let k=1;k<NR;k++){const fk=k/NR;for(let j=0;j<NT;j++){const a=(rows[0]+j)*3,x=V[a]*fk,y=V[a+1]*fk;V.push(x,y,GM(x,y)?0.6:0)}}
      const rid=(k,j)=>k===NR?rows[0]+(j%NT):ring0+(k-1)*NT+(j%NT);const cb=V.length/3;V.push(0,0,GM(0,0)?0.6:0);
      for(let j=0;j<NT;j++)F.push(cb,rid(1,j+1),rid(1,j));
      for(let k=1;k<NR;k++)for(let j=0;j<NT;j++){const A=rid(k,j),B=rid(k,j+1),C=rid(k+1,j+1),D=rid(k+1,j);F.push(A,C,B,A,D,C)}
    }else cap(rows[0],0,bot,-1)}
  return {V:new Float32Array(V),F:new Uint32Array(F)}}

