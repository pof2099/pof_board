r"""Boards aufräumen (Dauer-Aufgabe „tidy“). Rechnet neue Plätze aus, schreibt nichts in die Datenbank.
Links „Deine Einträge“ nach Zeit, darunter „Teilweise fertig“ (Stand „teilweise: …“). Rechts Claudes Antworten: offene Fragen zuerst; ab 8 Antworten
aus mehreren Bereichen je Bereich eigene Spalten, immer in derselben Reihenfolge (v430), das Neueste oben. Erledigtes (in der App ausgeblendet) liegt darunter.

Eingabe /tmp/bb.json: das Ergebnis dieser Abfrage (json_agg über alle Zeilen). Die ältere Form mit /tmp/tidy/len.json geht weiter, dann ohne Bereiche.
  WITH r AS (SELECT key id, value#>>'{}' st FROM docs, jsonb_each(data->'ids') WHERE path='claude/register')
  SELECT d.path p, i->>'id' id, coalesce(i->>'type','note') t, coalesce(i->>'by','pof') b, coalesce(i->>'kind','') k, coalesce(i->>'answer','')<>'' ans, coalesce(i->>'at',i->>'ts','0')::bigint at,
    coalesce(r.st,'') st, i->'archiv' arch, left(concat_ws(' ',i->>'bereich',i->>'wollte',i->>'text'),200) tx, length(coalesce(i->>'text','')) n,
    length(regexp_replace(coalesce(i->>'text',''),'[^\n]','','g')) nl, coalesce(jsonb_array_length(i->'list'),0) nlist,
    CASE i->>'type' WHEN 'path' THEN (SELECT jsonb_build_array(min((q->>0)::float),min((q->>1)::float),max((q->>0)::float),max((q->>1)::float)) FROM jsonb_array_elements(i->'pts') q)
      WHEN 'arrow' THEN jsonb_build_array(least((i->>'x1')::float,(i->>'x2')::float),least((i->>'y1')::float,(i->>'y2')::float),greatest((i->>'x1')::float,(i->>'x2')::float),greatest((i->>'y1')::float,(i->>'y2')::float))
      ELSE jsonb_build_array((i->>'x')::float,(i->>'y')::float,(i->>'x')::float+coalesce((i->>'w')::float,220),(i->>'y')::float+coalesce((i->>'h')::float,60)) END bb
  FROM docs d CROSS JOIN jsonb_array_elements(d.data->'items') i LEFT JOIN r ON r.id=CASE WHEN i->>'kind'='frage' AND i->>'by'='claude' THEN 'a:'||(i->>'id') ELSE i->>'id' END
  WHERE d.path LIKE 'tasks/%' AND NOT d.deleted AND coalesce(d.data->>'archived','')<>'true'
Ausgabe /tmp/tidy/out.json je Board: moves {id:[dx,dy]} auf x/y (bei Strichen auf alle Punkte, bei Pfeilen auf beide Enden) und heads [id,Text,x,y,Farbe,Breite].
Beim Eintragen: Sicherung nach backup/boards-<Zeit>, alle Texte mit id „claude-h-…“ durch die neuen heads ersetzen, Rest unverändert. Vorschau: /tmp/tidy/<Board>.png."""
import json,math,os,re
from collections import defaultdict
os.makedirs('/tmp/tidy',exist_ok=True)
bb=json.load(open('/tmp/bb.json'))
ln={r['id']:r for r in bb if 'nl' in r}
if not ln:
    for r in json.loads(open('/tmp/tidy/len.json').read()): ln[r['id']]=r
# Bereich einer Antwort: das früheste Stichwort am Anfang; ein Feld „bereich“ am Zettel geht vor. Dieselbe Liste steht in index.html (BEREICHE).
BEREICHE=[('Shop',r'shop|etsy|kasse|warenkorb|stripe|paypal|versand|finanz|gewerbe|steuer|umsatz|prints'),('Website',r'website|webseite|instagram|post-planer|social|threads|tiktok|youtube|\breels?\b'),
  ('Maker',r'maker|vase|lampe|drucker|3d-druck|pinnwand|stapel|robot|x2d|bambu|filament|feuerzeug|g-code'),('Studium',r'studium|wettbewerb|\buni\b|newsletter|karte\b|modell|laser|rhino|entwurf|\bkp\b|master|lern|biblio|bücher|\bbuch\b|zitat'),
  ('App',r'profil|iphone|design|logo\b|kugel|mausrad|\bleute\b|konten|mails|to-do|übersicht|feedback|sprachnachricht|claude-app|agenten|speicher')]
def bereich(tx):
    t=re.sub(r'\s+',' ',re.sub(r'\([^)]*\)|\[startseite\]',' ',(tx or '').lower()))[:110]
    f=[(m.start(),n) for n,m in ((n,re.search(p,t)) for n,p in BEREICHE) if m]; return min(f,key=lambda x:x[0])[1] if f else 'App'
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
    # Stand aus dem Register: Erledigtes blendet die App aus, „teilweise“ kommt in eine eigene Gruppe
    st=lambda x:x.get('st') or ''
    def weg(g): L=[x for x in g if x['t'] not in DRAW]; return bool(L) and all(x.get('arch') is True or (x.get('arch') is not False and st(x).startswith('erledigt')) for x in L)
    halb=lambda g:any(st(x).startswith('teilweise') for x in g)
    moves={}; heads=[]
    GAP=60; MAXW=2000 if P!='tasks/allgemein' else 2600
    wmax=0
    def reihen(gs,y):
        global wmax
        x=0;rowh=0
        for g in gs:
            b=gb(g);w=b[2]-b[0];h=b[3]-b[1]
            if x>0 and x+w>MAXW: x=0;y+=rowh+GAP;rowh=0
            for it in g: moves[it['id']]=(x-b[0],y-b[1])
            x+=w+GAP;rowh=max(rowh,h);wmax=max(wmax,x)
        return y+rowh
    heads.append(('claude-h-pof','Deine Einträge',0,0,'#1b1a18',900))
    lefth=reihen([g for g in mine if not weg(g) and not halb(g)],120)
    teil=[g for g in mine if halb(g) and not weg(g)]
    if teil: heads.append(('claude-h-teil','Teilweise fertig',0,lefth+160,'#1b1a18',900)); lefth=reihen(teil,lefth+280)
    # Claude: offene Fragen, beantwortete Fragen, Ergebnisse neueste zuerst
    def ck(g):
        a=g[0];
        if a['k']=='frage' and not a['ans']: o=0
        elif a['k']=='frage': o=2
        else: o=1
        return (o,-a['at'])
    claude.sort(key=ck)
    cx=wmax+200;X0=cx;CH=max(lefth,2600);tief=0
    def spalten(gs,cx,CH,top=120):
        global tief
        yy=top;colw=0
        for g in gs:
            b=gb(g);w=b[2]-b[0];h=b[3]-b[1]
            if yy>top and yy+h>CH: cx+=colw+50;yy=top;colw=0
            for it in g: moves[it['id']]=(cx-b[0],yy-b[1])
            yy+=h+40;colw=max(colw,w);tief=max(tief,yy)
        return cx+colw
    frei=[g for g in claude if not weg(g)];offen=[g for g in frei if ck(g)[0]==0]
    ber=lambda g:bereich(' '.join(x.get('tx') or '' for x in g if x['t'] not in DRAW))
    nach={n:[g for g in frei if g not in offen and ber(g)==n] for n,_ in BEREICHE};nach={n:L for n,L in nach.items() if L}
    if len(frei)>7 and len(nach)>1:   # je Bereich eigene Spalten nebeneinander, Überschrift darüber
        heads.append(('claude-h-cl','Antworten von Claude',cx,0,'#3d6fd1',900))
        for n,L in ([('Offene Fragen',offen)] if offen else [])+list(nach.items()):
            heads.append(('claude-h-'+n.split()[0].lower(),n,cx,70,'#3d6fd1',340)); cx=spalten(L,cx,2600)+140
    else:
        heads.append(('claude-h-cl','Antworten von Claude (offene Fragen oben)',cx,0,'#3d6fd1',900)); spalten(frei,cx,CH)
    unten=max(lefth,tief)+600   # Erledigtes unter allem anderen: stört nicht, „Archiv“ in der App zeigt es
    reihen([g for g in mine if weg(g)],unten); spalten([g for g in claude if weg(g)],X0,unten+2600,unten)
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
        c='#ddd' if weg([it]) else '#7af' if it['b']=='claude' else '#b7a' if halb([it]) else col.get(it['t'],'#ccc')
        d.rectangle([x0*s+10,y0*s+10,x1*s+10,y1*s+10],outline=c,width=2)
    for k,t,x,y,c,w in heads: d.text((x*s+10,y*s+2),t,fill='#c33')
    im.save('/tmp/tidy/'+P.split('/')[1]+'.png')
    print(P,out[P]['n'],'gruppen',len(mine),'claude',len(claude),'größe',int(X1),int(Y1))
json.dump(out,open('/tmp/tidy/out.json','w'))
