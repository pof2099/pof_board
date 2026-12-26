/* pof Roboter: Schnitt durch Tisch, Brett, Druck und Arm. Maßstäblich, aus denselben Zahlen wie die Prüfung.
   schnitt(el,d)  zeichnet die Übersicht und gibt lauf(i) zurück (Arm und Füllstand mitführen)
   detail(el,d)   zeichnet die Stelle an der Düse bei der ersten Schicht, größer */
import {KOPF,lage,arm,glieder,UR,GIER} from './pruefung.js';
const TON='#b06f4d',f=x=>x.toFixed(1),de=(x,n=0)=>(Math.round(x*10**n)/10**n).toLocaleString('de-DE',{maximumFractionDigits:n});
/* Teile des Kopfs in der Zeichenebene (Tiefe weg vom Roboter = y der Seite) */
function kopfEbene(L){const cg=Math.cos(GIER),sg=Math.sin(GIER),cw=Math.cos(L.w),sw=Math.sin(L.w),y=p=>{const bx=cg*p[0]-sg*p[1],by=sg*p[0]+cg*p[1];return sw*bx+cw*by};
  return KOPF.teile.map(t=>({n:t.n,r:t.r,a:[y(t.a),t.a[2]],b:[y(t.b),t.b[2]]}))}
const rohr=(x1,y1,x2,y2,w,fl,st,extra='')=>`<g ${extra} stroke-linecap="round"><path d="M${f(x1)} ${f(y1)}L${f(x2+.01)} ${f(y2)}" stroke="${st}" stroke-width="${f(w)}"/><path d="M${f(x1)} ${f(y1)}L${f(x2+.01)} ${f(y2)}" stroke="${fl}" stroke-width="${f(Math.max(.5,w-2))}"/></g>`;
const flach=s=>s.replace('stroke-linecap="round"','stroke-linecap="butt"');
const defs=id=>`<defs><pattern id="${id}h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="var(--faint)" stroke-width="1"/></pattern></defs>`;
const STIL='font:400 10.5px var(--rand);letter-spacing:.02em';
const text=(x,y,t,o={})=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${o.a||'start'}" fill="${o.c||'var(--edge)'}" style="${STIL}${o.h?';paint-order:stroke;stroke:var(--card);stroke-width:4px;stroke-linejoin:round':''}">${t}</text>`;
/* Maßkette senkrecht mit Schrägstrichen, wie im Plan */
const mass=(x,y1,y2,c='var(--edge)')=>`<path d="M${f(x)} ${f(y1)}V${f(y2)}M${f(x-3)} ${f(y1+3)}L${f(x+3)} ${f(y1-3)}M${f(x-3)} ${f(y2+3)}L${f(x+3)} ${f(y2-3)}" stroke="${c}" stroke-width="1" fill="none"/>`;
/* Schnitt durch die Wand: wo die Bahn die Mittelebene kreuzt */
function wand(pts){const W=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(a.s!==b.s||(a.x<0)===(b.x<0))continue;const t=a.x/(a.x-b.x);W.push([a.y+t*(b.y-a.y),a.z+t*(b.z-a.z)])}return W}
/* Farbe je Prüfzeile */
const rot=(pr,id)=>pr.zeilen.some(z=>z.id===id&&z.st==='bad');

export function schnitt(el,d){const W=Math.max(260,el.clientWidth||440),L=lage(d.mitte),hat=d.pts.length>0,H=d.pr.H||0,R=d.pr.R||0,B=d.brett,u=UR[d.sys];
  /* Punkt, an dem der Arm steht: Spitze über Tisch */
  const pose=(p,dz=0)=>{if(!u)return null;const[r,t]=L.zuRob(p.x,p.y),A=arm(d.sys,r,t,B+d.nh+p.z+dz);return A.ok?glieder(d.sys,A.q):null};
  const start=hat?d.pts[0]:{x:0,y:0,z:0},obenP={x:0,y:0,z:H},hoch=[pose(start),pose(obenP,d.eimer),pose(obenP)].filter(Boolean).flatMap(g=>[g.oben[1][2],g.unten[0][2]]);
  const rechts=Math.max(d.bg/2,R)+((d.wechsel||[]).length?205:150),y0=u?-L.ab-125:-Math.max(d.bg/2,R)-120,y1=rechts,z0=-34,zk=d.pr.bereich.maxH!=null?d.pr.bereich.maxH:H+(hat?d.eimer:60),z1=Math.max(B+d.nh+zk+(u?365:60),B+d.nh+H+(hat?d.eimer:0)+30,...hoch.map(z=>z+75));
  const k=Math.min(W/(y1-y0),430/(z1-z0)),w=W,h=(z1-z0)*k,ox=(W-(y1-y0)*k)/2,X=y=>ox+(y-y0)*k,Z=z=>h-(z-z0)*k,id='s'+Math.random().toString(36).slice(2,7),S=[];
  S.push(defs(id));
  /* Grenze der Reichweite: höchste Spitze je Abstand */
  if(u&&hat){const g=[];for(let y=-L.ab+240;y<=y1-6;y+=(y1+L.ab-240)/26){let a=-1,b=1500;const[r,t]=L.zuRob(0,y);if(!arm(d.sys,r,t,B).ok&&!arm(d.sys,r,t,200).ok)continue;for(let i=0;i<11;i++){const m=(Math.max(a,0)+b)/2;arm(d.sys,r,t,m).ok?a=m:b=m}g.push([y,a])}
    if(g.length>2){S.push(`<path d="M${g.map(p=>f(X(p[0]))+' '+f(Z(p[1]))).join('L')}" fill="none" stroke="${rot(d.pr,'arm')?'var(--red)':'var(--edge)'}" stroke-width="1" stroke-dasharray="2 4"/>`);
      const e=g.find(p=>X(p[0])>W-78)||g[g.length-1];const ey=Z(B+d.nh+H+d.eimer);let gy=Math.max(11,Z(e[1])-9);if(Math.abs(gy-ey)<17)gy=ey-15;S.push(text(W,gy,'Grenze '+u.n,{a:'end',h:1}))}}
  /* Tisch */
  S.push(`<rect x="0" y="${f(Z(0))}" width="${W}" height="10" fill="url(#${id}h)"/><path d="M0 ${f(Z(0))}H${W}" stroke="var(--ink)" stroke-width="1.6"/>`);
  /* Unterbau und Brett */
  const bd=Math.min(18,Math.max(B,.1)),bx=X(-d.bg/2),bb=d.bg*k,rb=rot(d.pr,'brett')||rot(d.pr,'hoehe');
  if(B-bd>.5)S.push(`<path d="M${f(bx+8)} ${f(Z(0))}V${f(Z(B-bd))}M${f(bx+bb-8)} ${f(Z(0))}V${f(Z(B-bd))}" stroke="var(--edge)" stroke-width="1" stroke-dasharray="3 3"/>`);
  S.push(`<rect x="${f(bx)}" y="${f(Z(B))}" width="${f(bb)}" height="${f(Math.max(1.5,bd*k))}" fill="${rb?'var(--red)':'var(--ink2)'}"/>`);
  /* Druck: Wand geschnitten, noch nicht gedruckt = blass */
  let cl='';if(hat){const wb=Math.max(1.6,d.bw*k),wh=Math.max(.7,d.lh*k)+.3,D=wand(d.pts).map(p=>`M${f(X(p[0])-wb/2)} ${f(Z(B+p[1]+d.lh))}h${f(wb)}v${wh.toFixed(2)}h${f(-wb)}z`).join('');
    cl=`<clipPath id="${id}c"><rect id="${id}r" x="0" y="0" width="${W}" height="${f(h)}"/></clipPath>`;S.push(cl);
    S.push(`<path d="${D}" fill="${TON}" opacity=".3"/><path d="${D}" fill="${TON}" clip-path="url(#${id}c)"/>`);
    /* Nachfüllen: Linie quer, Beschriftung rechts, nie übereinander */
    const NW=d.wechsel||[];let ly=1e9;NW.forEach((n,i)=>{const y=Z(B+n.hoehe),t=ly-y>14&&i<9;S.push(`<path d="M${f(X(-R)-6)} ${f(y)}H${f(t?W:X(R)+8)}" stroke="var(--blue)" stroke-width="1.2"/>`);if(t){S.push(text(W,Math.abs(y-Z(B+H))<20?y+13:y-4,'Schicht '+n.nachSchicht,{c:'var(--blue)',a:'end',h:1}));ly=y}});
    const xm=X(R)+18;S.push(mass(xm,Z(B),Z(B+H)),text(xm+7,Z(B+H)+4,de(H),{h:1}));
    const ey=Z(B+d.nh+H+d.eimer);const ex=X(Math.max(R,70))+14;S.push(`<circle cx="${f(X(0))}" cy="${f(ey)}" r="3" fill="none" stroke="var(--edge)"/><path d="M${f(X(0))} ${f(ey+5)}V${f(Z(B+H)-2)}M${f(X(0)+6)} ${f(ey)}H${f(ex)}" stroke="var(--edge)" stroke-width="1" stroke-dasharray="1 4"/>`,text(ex+4,ey+3.5,'Eimer',{h:1}))}
  const teile=kopfEbene(L),t0=teile.find(t=>t.n==='Kartusche');
  S.push(`<g id="${id}a"></g>`,text(W,Z(B)+(B*k>16?10:-1),'Brett '+de(B,1),{a:'end',h:1}));
  el.innerHTML=`<svg viewBox="0 0 ${W} ${f(h)}" width="${W}" height="${f(h)}" role="img" aria-label="Schnitt: Roboterarm, Brett und Druck im Maßstab" style="display:block;max-width:100%;height:auto">${S.join('')}</svg>`;
  const G=el.querySelector('#'+id+'a'),C=el.querySelector('#'+id+'r'),rk=rot(d.pr,'kopf'),ra=rot(d.pr,'arm'),rd=rot(d.pr,'duese');
  /* Arm und Kopf an einer Stelle zeichnen */
  function lauf(p,voll=1,fertig=null){let g=pose(p),q=p;if(!g&&d.pr.bereich.maxH!=null){q=Object.assign({},p,{z:Math.min(p.z,Math.max(0,d.pr.bereich.maxH))});g=pose(q)}
    const s=[],zt=B+d.nh+q.z,py=b=>X(L.zuSeite(b[0],b[1])[1]),aF='var(--card2)',aS=ra?'var(--red)':'var(--edge)';
    if(g){const P=g.P,r=u.r;
      s.push(flach(rohr(X(-L.ab),Z(0),X(-L.ab),Z(P[1][2]+r[0]*.6),2*r[0]*k,aF,aS)));
      s.push(rohr(py(g.oben[0]),Z(g.oben[0][2]),py(g.oben[1]),Z(g.oben[1][2]),2*r[1]*k*.86,aF,aS),rohr(py(g.unten[0]),Z(g.unten[0][2]),py(g.unten[1]),Z(g.unten[1][2]),2*r[2]*k*.92,aF,aS));
      for(const[a,b]of[[g.oben[0],r[1]],[g.oben[1],r[1]*.95],[g.unten[1],r[2]]])s.push(`<circle cx="${f(py(a))}" cy="${f(Z(a[2]))}" r="${f(b*k)}" fill="${aF}" stroke="${aS}"/>`);
      s.push(rohr(py(P[4]),Z(P[4][2]),py(P[5]),Z(P[5][2]),2*r[3]*k,aF,rk?'var(--red)':aS),flach(rohr(py(P[5]),Z(P[5][2]),py(P[6]),Z(P[6][2]),2*r[3]*k,rk?'var(--red)':aF,rk?'var(--red)':aS)))}
    const T=t=>[X(q.y+t.a[0]),Z(zt+t.a[1]),X(q.y+t.b[0]),Z(zt+t.b[1])];
    for(const t of teile){const[a,b,c,e]=T(t);if(t===t0){s.push(flach(rohr(a,b,c,e,2*t.r*k,'var(--card)',rk?'var(--red)':'var(--ink)')));
        /* Ton in der Kartusche: sinkt nach unten zur Schnecke */
        const v=Math.max(0,Math.min(1,voll));if(v>.01)s.push(`<path d="M${f(a+(c-a)*.05)} ${f(b+(e-b)*.05)}L${f(a+(c-a)*(.05+.88*v))} ${f(b+(e-b)*(.05+.88*v))}" stroke="${TON}" stroke-width="${f(Math.max(2,2*t.r*k-6))}"/>`)}
      else if(t.n==='Düse')s.push(`<path d="M${f(a)} ${f(b)}L${f(c)} ${f(e)}" stroke="${rd?'var(--red)':'var(--ink)'}" stroke-width="${f(Math.max(2,2*t.r*k))}"/>`);
      else s.push(flach(rohr(a,b,c,e,Math.max(3,2*t.r*k),'var(--card)','var(--ink)')))}
    G.innerHTML=s.join('');if(C)C.setAttribute('y',f(fertig==null?0:Math.min(h,Z(B+fertig+d.lh)))),fertig==null?C.setAttribute('height',f(h)):C.setAttribute('height',f(h))}
  return{lauf}}

export function detail(el,d){const W=Math.max(260,el.clientWidth||440),L=lage(d.mitte),B=d.brett,R=d.pr.R||40,yn=-R,teile=kopfEbene(L),cg=Math.cos(GIER),sg=Math.sin(GIER),
    fl=(()=>{const p=KOPF.flansch,bx=cg*p[0]-sg*p[1],by=sg*p[0]+cg*p[1];return Math.sin(L.w)*bx+Math.cos(L.w)*by})();
  const y0=Math.min(yn-172,-d.bg/2-52),y1=yn+Math.max(70,d.bw*3),tief=B<=45,z0=tief?-9:B-28,z1=Math.max(tief?d.hind+20:0,B+d.nh+KOPF.flansch[2]+22),k=W/(y1-y0),h=Math.min(250,(z1-z0)*k),X=y=>(y-y0)*k,Z=z=>h-(z-z0)*k,id='d'+Math.random().toString(36).slice(2,7),S=[defs(id)];
  const zt=B+d.nh,rk=rot(d.pr,'kopf'),rd=rot(d.pr,'duese'),rh=rot(d.pr,'hoehe'),ku=zt+d.kopf;
  if(tief)S.push(`<rect x="0" y="${f(Z(0))}" width="${W}" height="${f(9*k)}" fill="url(#${id}h)"/><path d="M0 ${f(Z(0))}H${W}" stroke="var(--ink)" stroke-width="1.6"/>`);
  /* Brett */
  const bl=X(-d.bg/2),bd=Math.min(18,Math.max(B,.1));if(bl<W)S.push(`<rect x="${f(bl)}" y="${f(Z(B))}" width="${f(W-bl+4)}" height="${f(Math.max(1.5,bd*k))}" fill="var(--raise)" stroke="${rh?'var(--red)':'var(--ink)'}" stroke-width="1.4"/>`);
  if(B-bd>.5)S.push(`<path d="M${f(bl+14)} ${f(Z(0))}V${f(Z(B-bd))}" stroke="var(--edge)" stroke-dasharray="3 3"/>`);
  /* Leiste am Tischrand: angenommen, darum gestrichelt */
  const lx=X(-d.bg/2-34),lw=26*k;if(tief)S.push(`<rect x="${f(lx)}" y="${f(Z(d.hind))}" width="${f(lw)}" height="${f(d.hind*k)}" fill="none" stroke="var(--edge)" stroke-dasharray="4 3"/>`);
  /* Wulst der ersten Schicht */
  const bw=d.bw*k,lh=d.lh*k;S.push(`<rect x="${f(X(yn)-bw/2)}" y="${f(Z(B)-lh)}" width="${f(bw)}" height="${f(lh)}" rx="${f(Math.min(bw,lh)/2)}" fill="${TON}"/>`);
  /* Handgelenk (Zylinder mit Flansch) und Kopf */
  const wx=X(yn+fl),wr=40*k,wz=Z(zt+KOPF.flansch[2]);S.push(`<rect x="${f(wx-120*k)}" y="${f(wz-wr)}" width="${f(120*k)}" height="${f(2*wr)}" rx="${f(10*k)}" fill="var(--card2)" stroke="${rk?'var(--red)':'var(--edge)'}"/><rect x="${f(wx-14*k)}" y="${f(wz-wr)}" width="${f(14*k)}" height="${f(2*wr)}" fill="${rk?'var(--red)':'var(--raise)'}" stroke="${rk?'var(--red)':'var(--edge)'}"/>`);
  S.push(`<path d="M${f(wx)} ${f(wz-wr*.86)}L${f(X(yn)-12*k)} ${f(Z(zt+142))}V${f(Z(zt+84))}L${f(wx)} ${f(wz+wr*.86)}z" fill="var(--raise)" stroke="${rk?'var(--red)':'var(--ink)'}"/>`);
  for(const t of teile){if(/Motor|Halter$|Hals|Kartusche/.test(t.n))continue;const a=X(yn+t.a[0]),b=Z(zt+t.a[1]),c=X(yn+t.b[0]),e=Z(zt+t.b[1]);
    if(t.n==='Düse')S.push(`<path d="M${f(a-2.2*k)} ${f(b)}L${f(a+2.2*k)} ${f(b)}L${f(c+4*k)} ${f(e)}L${f(c-4*k)} ${f(e)}z" fill="${rd?'var(--red)':'var(--ink)'}"/>`);
    else S.push(flach(rohr(a,b,c,e,2*t.r*k,'var(--card)',rk&&t.n!=='Halter Düse'?'var(--red)':'var(--ink)')))}
  /* Maße: Luft unter dem Kopf, Düse über Brett */
  S.push(`<path d="M${f(Math.max(0,wx-120*k-4))} ${f(Z(ku))}H${f(X(yn)-12*k-3)}" stroke="${rk?'var(--red)':'var(--edge)'}" stroke-width="1" stroke-dasharray="2 3"/>`);
  const mx=lx+lw/2,c1=rk?'var(--red)':'var(--ink2)';if(tief){if(Math.abs(Z(ku)-Z(d.hind))>4)S.push(mass(mx,Z(d.hind),Z(ku),c1));S.push(text(mx+8,(Z(d.hind)+Z(ku))/2+4,de(d.pr.luft)+' mm',{c:c1,h:1}))}else S.push(text(4,h-6,de(d.pr.luft)+' mm Luft bis zur Leiste',{c:c1}));
  const nx=X(yn)+Math.max(bw/2,6*k)+12,c2=rd?'var(--red)':'var(--ink2)';S.push(`<path d="M${f(X(yn)+3)} ${f(Z(zt))}H${f(nx+5)}" stroke="${c2}" stroke-width=".8" stroke-dasharray="2 2"/>`,mass(nx,Z(B),Z(zt),c2),text(nx+9,Math.min(Z(zt),Z(B)-5)-1,de(d.nh,1)+' mm',{c:c2,h:1}));
  if(bd*k>=12&&bl<W-90)S.push(text(W-6,Z(B-bd/2)+4,'Brett '+de(B,1),{a:'end',c:'var(--ink2)'}));
  /* links von der Leiste; reicht der Druck über sie hinaus, steht dort die Düse, dann nur das Maß */
  if(tief&&lx>78&&lx<W-40)S.push(text(lx-7,Z(0)-6,(lx<X(yn)||lx>nx+118?'Leiste ':'')+de(d.hind),{a:'end'}));
  el.innerHTML=`<svg viewBox="0 0 ${W} ${f(h)}" width="${W}" height="${f(h)}" role="img" aria-label="Detail an der Düse: Abstand zum Brett und Luft unter dem Kopf" style="display:block;max-width:100%;height:auto">${S.join('')}</svg>`}
