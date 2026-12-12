import json,math
from collections import defaultdict
bb=json.load(open('/tmp/bb.json'))
ln={}
for r in json.loads(open('/tmp/tidy/len.json').read()): ln[r['id']]=r
seen=set();
for a in bb:
    k=(a['p'],a['id'])
    if k in seen: a['id']=a['id']+'#2'
    seen.add(k)
DRAW={'path','arrow','ellipse','rect'}
def realbox(a):
    x0,y0,x1,y1=a['bb']
    if a['t'] in ('note','text','todo') and a['id'].split('#')[0] in ln:
        r=ln[a['id'].split('#')[0]];w=x1-x0
        cpl=max(10,(w-26)/7.6);lines=math.ceil(r['n']/cpl)+r['nl']
        h=46+lines*21
        if a['k']=='frage': h+=110
        if a['t']=='todo': h=max(h,60+r['nlist']*30)
        y1=max(y1,y0+h)
    return [x0,y0,x1,y1]
out={}
for P in sorted(set(a['p'] for a in bb)):
    its=[dict(a,box=realbox(a)) for a in bb if a['p']==P]
    its=[a for a in its if not a['id'].startswith('claude-h-')]
    n=len(its);par=list(range(n))
    def f(i):
        while par[i]!=i: par[i]=par[par[i]];i=par[i]
        return i
    def u(i,j): par[f(i)]=f(j)
    def ov(A,B,m=0): return A[0]-m<B[2] and B[0]-m<A[2] and A[1]-m<B[3] and B[1]-m<A[3]
    for i,a in enumerate(its):
        for j,b in enumerate(its):
            if j<=i: continue
            da=a['t'] in DRAW and a['b']=='pof'; db=b['t'] in DRAW and b['b']=='pof'
            if (da or db) and ov(a['box'],b['box'],40): u(i,j)
            elif a['b']=='pof' and b['b']=='pof' and 'image' in (a['t'],b['t']) and ov(a['box'],b['box'],-20): u(i,j)
    cl=defaultdict(list)
    for i in range(n): cl[f(i)].append(its[i])
    # reine Zeichnungs-Gruppen an die nächste Gruppe hängen (bis 250 px)
    def gbx(g): return [min(x['box'][0] for x in g),min(x['box'][1] for x in g),max(x['box'][2] for x in g),max(x['box'][3] for x in g)]
    def dist(A,B):
        dx=max(0,max(A[0],B[0])-min(A[2],B[2]));dy=max(0,max(A[1],B[1])-min(A[3],B[3]));return math.hypot(dx,dy)
    idx={id(x):i for i,x in enumerate(its)}
    for r,g in list(cl.items()):
        if all(x['t'] in DRAW for x in g):
            A=gbx(g);best=None
            for r2,g2 in cl.items():
                if r2==r or all(x['t'] in DRAW for x in g2): continue
                dd=dist(A,gbx(g2))
                if dd<250 and (best is None or dd<best[0]): best=(dd,r2)
            if best: u(idx[id(g[0])],idx[id(cl[best[1]][0])])
    cl=defaultdict(list)
    for i in range(n): cl[f(i)].append(its[i])
    mine=[];claude=[]
    for g in cl.values():
        (mine if any(x['b']!='claude' for x in g) else claude).append(g)
    def gb(g): return [min(x['box'][0] for x in g),min(x['box'][1] for x in g),max(x['box'][2] for x in g),max(x['box'][3] for x in g)]
    def gt(g): 
        t=[x['at'] for x in g if x['at']]; return min(t) if t else 0
    mine.sort(key=lambda g:(gt(g),gb(g)[1],gb(g)[0]))
    moves={}; heads=[]
    GAP=60; MAXW=2000 if P!='tasks/allgemein' else 2600
    x=0;y=120;rowh=0;wmax=0
    heads.append(('claude-h-pof','Deine Einträge',0,0,'#1b1a18'))
    for g in mine:
        b=gb(g);w=b[2]-b[0];h=b[3]-b[1]
        if x>0 and x+w>MAXW: x=0;y+=rowh+GAP;rowh=0
        for it in g: moves[it['id']]=(x-b[0],y-b[1])
        x+=w+GAP;rowh=max(rowh,h);wmax=max(wmax,x)
    lefth=y+rowh
    # Claude: offene Fragen, beantwortete Fragen, Ergebnisse neueste zuerst
    def ck(g):
        a=g[0];
        if a['k']=='frage' and not a['ans']: o=0
        elif a['k']=='frage': o=2
        else: o=1
        return (o,-a['at'])
    claude.sort(key=ck)
    cx=wmax+200;X0=cx;yy=120;colw=0;CH=max(lefth,2600)
    heads.append(('claude-h-cl','Antworten von Claude (offene Fragen oben)',cx,0,'#3d6fd1'))
    for g in claude:
        b=gb(g);w=b[2]-b[0];h=b[3]-b[1]
        if yy>120 and yy+h>CH: cx+=colw+50;yy=120;colw=0
        for it in g: moves[it['id']]=(cx-b[0],yy-b[1])
        yy+=h+40;colw=max(colw,w)
    out[P]={'moves':moves,'heads':heads,'n':len(its),'groups':len(mine),'claude':len(claude)}
    # preview
    from PIL import Image,ImageDraw
    allb=[]
    for it in its:
        dx,dy=moves[it['id']];bx=it['box'];allb.append([bx[0]+dx,bx[1]+dy,bx[2]+dx,bx[3]+dy,it])
    X1=max(b[2] for b in allb);Y1=max(b[3] for b in allb)
    s=1400/max(X1,Y1);im=Image.new('RGB',(int(X1*s)+20,int(Y1*s)+20),'white');d=ImageDraw.Draw(im)
    col={'image':'#88a','path':'#000','arrow':'#c33','note':'#ec5','text':'#999','todo':'#5a5','ellipse':'#c33','rect':'#c33'}
    for x0,y0,x1,y1,it in allb:
        c='#7af' if it['b']=='claude' else col.get(it['t'],'#ccc')
        d.rectangle([x0*s+10,y0*s+10,x1*s+10,y1*s+10],outline=c,width=2)
    im.save('/tmp/tidy/'+P.split('/')[1]+'.png')
    print(P,out[P]['n'],'gruppen',len(mine),'claude',len(claude),'größe',int(X1),int(Y1))
json.dump(out,open('/tmp/tidy/out.json','w'))
