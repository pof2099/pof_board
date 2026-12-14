"""Klicktest: bedient die App mit echten Klicks (Rechner + Handy).
Teil A: Leiste/Kacheln – von jedem Bereich in jeden anderen, Zurück aus jeder Position.
Teil B: jede Unterseite – jeden sichtbaren Knopf/Reiter einmal klicken.
Prüft: JS-Fehler, seitliches Rutschen, tote Klicks, kaputte Bilder, zu kleine Tippflächen, schwacher Kontrast, verdeckte Knöpfe.
Aufruf: python3 -m http.server 8769 &  dann  python3 tools/klicktest.py [A|B|AB] [ausgabeordner]"""
import json, re, sys, time, os
from playwright.sync_api import sync_playwright
BASE='http://localhost:8769/'; TEIL=(sys.argv[1] if len(sys.argv)>1 else 'AB'); OUT=(sys.argv[2] if len(sys.argv)>2 else '/tmp/kt')
os.makedirs(OUT,exist_ok=True); MAXK=int(os.environ.get('KT_MAX','40')); NUR=os.environ.get('KT_GERAET','')
src=open(os.path.join(os.path.dirname(__file__),'selbsttest.py'),encoding='utf-8').read()
PAGES=eval(re.search(r"PAGES = (\[.*?\])\n",src).group(1)); DOCS=eval(re.search(r"DOCS = (\[.*?\])\n",src).group(1).replace('False','False'))
IGNORE=re.compile(r'ERR_CONNECTION_REFUSED|Failed to load resource|ERR_NAME_NOT_RESOLVED|net::|Content-Security-Policy|Content Security Policy|favicon|keine Verbindung')
GEFAHR=re.compile(r'lösch|abmeld|logout|drucken|druck starten|jetzt drucken|senden|kaufen|bezahl|zurücksetz|entfern|leeren|stopp|abbrech.*druck|install|teilen|share|export|download|herunterladen|stl|foto|kopier|mikro|aufnahme|sprechen|kamera|scan|vollbild|reel|\.zip|pdf|zip',re.I)
def api(route):
    u=route.request.url; op=(re.search(r'op=([a-z_]+)',u) or [None,''])[1]
    if op=='list': route.fulfill(json={'docs':[] if 'since' in (route.request.post_data or '') else DOCS,'now':'2026-01-01T00:00:01Z'}); return
    if op=='ping': route.fulfill(json={'ok':True,'role':'pof','name':'pof'}); return
    if op=='sign': route.fulfill(json={'urls':{}}); return
    route.fulfill(json={'ok':True,'version':2,'updated_at':'2026-01-01T00:00:02Z','data':{}})
PRUEF="""()=>{const r=[];const W=innerWidth,H=innerHeight;
 if(document.documentElement.scrollWidth>W+2)r.push('rutscht seitlich ('+document.documentElement.scrollWidth+'>'+W+')');
 document.querySelectorAll('img').forEach(i=>{if(i.complete&&i.naturalWidth===0&&i.src&&!i.src.startsWith('data:')&&i.offsetParent)r.push('Bild kaputt: '+i.src.split('/').slice(-2).join('/'))});
 const vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05&&b.bottom>0&&b.top<H&&b.right>0&&b.left<W};
 const lum=c=>{const m=c.match(/[\\d.]+/g);if(!m)return null;const a=m.length>3?+m[3]:1;const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return{l:.2126*f(+m[0])+.7152*f(+m[1])+.0722*f(+m[2]),a}};
 const bg=e=>{while(e){const s=getComputedStyle(e);if(s.backgroundImage!=='none')return null;const c=lum(s.backgroundColor);if(c&&c.a>.9)return c.l;e=e.parentElement}return lum(getComputedStyle(document.documentElement).backgroundColor)?.l??1};
 const seen=new Set();
 document.querySelectorAll('button,a,[role=tab],[role=button],label,p,h1,h2,h3,span,li,small,summary,div').forEach(e=>{if(!vis(e))return;
   const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();if(own.length<2)return;
   const s=getComputedStyle(e);const f=lum(s.color);const b=bg(e);if(!f||b==null||f.a<.5)return;
   const cr=(Math.max(f.l,b)+.05)/(Math.min(f.l,b)+.05);const k=own.slice(0,30);
   if(cr<2.2&&!seen.has(k)){seen.add(k);r.push('Kontrast '+cr.toFixed(1)+': „'+k+'“')}
   const bb=e.getBoundingClientRect();if((bb.right>W+4||bb.left<-4)&&bb.width<W*1.5&&!seen.has('x'+k)){seen.add('x'+k);let p=e,sc=false;while(p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){sc=true;break}}if(!sc)r.push('ragt aus dem Bild: „'+k+'“')}});
 if(W<500)document.querySelectorAll('button,a,[role=tab],[role=button],input[type=checkbox],select').forEach(e=>{if(!vis(e))return;const b=e.getBoundingClientRect();if(e.hasAttribute('data-ver'))return;if((b.width<26||b.height<26)&&!seen.has('k'+e.textContent.trim().slice(0,20)+e.className)){seen.add('k'+e.textContent.trim().slice(0,20)+e.className);
   if(e.closest('p,li,.note,small')&&e.tagName==='A')return;r.push('Tippfläche klein ('+Math.round(b.width)+'×'+Math.round(b.height)+'): „'+(e.textContent.trim().slice(0,24)||e.getAttribute('aria-label')||e.title||e.className||e.tagName)+'“')}});
 return r.slice(0,25)}"""
funde=[]; stat={'klicks':0,'wege':0,'seiten':0}
def F(wo,g,t):
    d={'wo':wo,'geraet':g,'text':t}
    if d not in funde: funde.append(d)
with sync_playwright() as p:
    b=p.chromium.launch()
    for mob in (False,True):
        g='Handy' if mob else 'Rechner'
        if NUR and NUR!=g: continue
        c=b.new_context(viewport={'width':390,'height':844} if mob else {'width':1366,'height':860},is_mobile=mob,has_touch=mob,device_scale_factor=1)
        c.add_init_script("try{localStorage.setItem('pof_key','selbsttest-xxxxxxxxxxxxxxxx');localStorage.setItem('pofRailGruppen','alle');localStorage.setItem('pofSelten','aus')}catch(e){}")
        c.route(re.compile(r'^https?://(?!localhost)'),lambda r:r.abort())
        c.route('**/functions/v1/**',api)
        if 'A' in TEIL:
            pg=c.new_page(); errs=[]
            pg.on('pageerror',lambda e:IGNORE.search(str(e)) or errs.append('JS: '+str(e)[:200]))
            pg.on('console',lambda m:m.type=='error' and not IGNORE.search(m.text) and errs.append('Konsole: '+m.text[:200]))
            pg.on('dialog',lambda d:d.dismiss())
            pg.goto(BASE+'index.html'); pg.wait_for_timeout(3000)
            zust="()=>{const w=document.getElementById('wov');const on=!!(w&&w.classList.contains('on'));let p='';try{p=on?document.getElementById('wovF').contentWindow.location.pathname:''}catch(e){};return (document.body.classList.contains('is-home')?'home':'')+'|'+(on?p:'')+'|'+document.body.className.replace(/is-home|drawer|listv/g,'').trim()}"
            def heim():
                pg.evaluate("()=>{window.pofCloseWeb&&pofCloseWeb();window.pofHome.go('home')}"); pg.wait_for_timeout(350)
            if not mob:
                keys=pg.evaluate("()=>[...document.querySelectorAll('#rail .ri')].filter(b=>b.offsetParent&&!['out','people'].includes(b.dataset.k)).map(b=>b.dataset.k)")
                # jeder Bereich einzeln: Klick, Prüfung, Bild, Zurück
                for k in keys:
                    heim(); n0=len(errs)
                    pg.click(f'#rail .ri[data-k="{k}"]'); pg.wait_for_timeout(1500); stat['klicks']+=1
                    z=pg.evaluate(zust)
                    if z.startswith('home||'): F('Leiste → '+k,g,'Klick tut nichts (bleibt auf Start)')
                    cur=pg.evaluate(f"()=>document.querySelector('#rail .ri[data-k=\"{k}\"]').getAttribute('aria-current')")
                    if cur!='true': F('Leiste → '+k,g,'Bereich ist in der Leiste nicht markiert')
                    for t in pg.evaluate(PRUEF): F('App: '+k,g,t)
                    fr=next((f for f in pg.frames if f!=pg.main_frame and f.url.startswith(BASE)),None)
                    if fr and '|/' in z:
                        try:
                            for t in fr.evaluate(PRUEF): F('App: '+k+' (Fenster)',g,t)
                            # Zurück-Knopf verdeckt Bedienelemente?
                            bb=pg.evaluate("()=>{const r=document.getElementById('wovBack').getBoundingClientRect(),f=document.getElementById('wovF').getBoundingClientRect();return{x:r.left-f.left,y:r.top-f.top,w:r.width,h:r.height}}")
                            v=fr.evaluate("""b=>{const out=[];document.querySelectorAll('button,a,input,select,[role=tab],h1').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.height&&r.left<b.x+b.w&&r.right>b.x&&r.top<b.y+b.h&&r.bottom>b.y&&getComputedStyle(e).visibility!=='hidden')out.push((e.textContent.trim().slice(0,24)||e.tagName))});return out.slice(0,3)}""",bb)
                            if v: F('App: '+k,g,'Zurück-Knopf verdeckt: '+', '.join(v))
                        except Exception as e: F('App: '+k,g,'Fenster nicht prüfbar: '+str(e)[:80])
                    pg.screenshot(path=f'{OUT}/A_{g}_{k}.png')
                    for t in errs[n0:]: F('App: '+k,g,t)
                    # Zurück
                    if pg.evaluate("()=>document.getElementById('wov').classList.contains('on')"):
                        try: pg.click('#wovBack',timeout=3000); pg.wait_for_timeout(700); stat['klicks']+=1
                        except Exception as e: F('App: '+k,g,'Zurück-Knopf nicht klickbar: '+str(e)[:90])
                        if pg.evaluate("()=>document.getElementById('wov').classList.contains('on')"): F('App: '+k,g,'Zurück schließt das Fenster nicht')
                # von jedem in jeden
                for a in (keys if os.environ.get('KT_WEGE','1')=='1' else []):
                    for z2 in keys:
                        if a==z2: continue
                        n0=len(errs)
                        try:
                            pg.click(f'#rail .ri[data-k="{a}"]',timeout=4000); pg.wait_for_timeout(260)
                            pg.click(f'#rail .ri[data-k="{z2}"]',timeout=4000); pg.wait_for_timeout(420); stat['klicks']+=2; stat['wege']+=1
                            cur=pg.evaluate("()=>[...document.querySelectorAll('#rail .ri[aria-current=true]')].map(b=>b.dataset.k).join(',')")
                            if cur!=z2:
                                pg.wait_for_timeout(900); cur=pg.evaluate("()=>[...document.querySelectorAll('#rail .ri[aria-current=true]')].map(b=>b.dataset.k).join(',')")
                                if cur!=z2: F(f'Weg {a} → {z2}',g,f'landet falsch (markiert: {cur or "nichts"})')
                        except Exception as e: F(f'Weg {a} → {z2}',g,'Klick hängt: '+str(e)[:100]); heim()
                        for t in errs[n0:]: F(f'Weg {a} → {z2}',g,t)
            else:
                heim(); pg.screenshot(path=f'{OUT}/A_{g}_home.png',full_page=False)
                for t in pg.evaluate(PRUEF): F('Start',g,t)
                keys=pg.evaluate("()=>[...new Set([...document.querySelectorAll('#home [data-k]')].filter(b=>b.offsetParent&&!['out','people','home','new'].includes(b.dataset.k)).map(b=>b.dataset.k))]")
                for k in keys:
                    heim(); n0=len(errs)
                    try:
                        loc=pg.locator(f'#home [data-k="{k}"]').first; loc.scroll_into_view_if_needed(timeout=3000); loc.tap(timeout=4000); stat['klicks']+=1
                    except Exception as e: F('Start → '+k,g,'Kachel nicht tippbar: '+str(e)[:110]); continue
                    pg.wait_for_timeout(1500); z=pg.evaluate(zust)
                    if z.startswith('home||'): F('Start → '+k,g,'Tipp tut nichts (bleibt auf Start)')
                    for t in pg.evaluate(PRUEF): F('App: '+k,g,t)
                    fr=next((f for f in pg.frames if f!=pg.main_frame and f.url.startswith(BASE)),None)
                    if fr and '|/' in z:
                        try:
                            for t in fr.evaluate(PRUEF): F('App: '+k+' (Fenster)',g,t)
                            bb=pg.evaluate("()=>{const r=document.getElementById('wovBack').getBoundingClientRect(),f=document.getElementById('wovF').getBoundingClientRect();return{x:r.left-f.left,y:r.top-f.top,w:r.width,h:r.height}}")
                            v=fr.evaluate("""b=>{const out=[];document.querySelectorAll('button,a,input,select,[role=tab],h1').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.height&&r.left<b.x+b.w&&r.right>b.x&&r.top<b.y+b.h&&r.bottom>b.y&&getComputedStyle(e).visibility!=='hidden')out.push((e.textContent.trim().slice(0,24)||e.tagName))});return out.slice(0,3)}""",bb)
                            if v: F('App: '+k,g,'Zurück-Knopf verdeckt: '+', '.join(v))
                        except Exception as e: pass
                    pg.screenshot(path=f'{OUT}/A_{g}_{k}.png')
                    for t in errs[n0:]: F('App: '+k,g,t)
                    # zurück zur Startseite über sichtbare Bedienung
                    if pg.evaluate("()=>document.getElementById('wov').classList.contains('on')"):
                        try: pg.locator('#wovBack').tap(timeout=3000); pg.wait_for_timeout(700); stat['klicks']+=1
                        except Exception as e: F('App: '+k,g,'Zurück-Knopf nicht tippbar: '+str(e)[:90])
                        if pg.evaluate("()=>document.getElementById('wov').classList.contains('on')"): F('App: '+k,g,'Zurück schließt das Fenster nicht')
                    else:
                        hb=pg.evaluate("()=>{const c=[...document.querySelectorAll('.navb [data-k=home],.navb button,.navb a')].filter(e=>e.offsetParent);return c.length?(c[0].textContent.trim()||c[0].getAttribute('aria-label')||c[0].className):''}")
                        if hb=='' : F('App: '+k,g,'Kein sichtbarer Weg zurück zur Startseite')
            pg.close()
        if 'B' in TEIL:
            for u in PAGES:
                q=c.new_page(); e2=[]
                q.on('pageerror',lambda e:IGNORE.search(str(e)) or e2.append('JS: '+str(e)[:200]))
                q.on('console',lambda m:m.type=='error' and not IGNORE.search(m.text) and e2.append('Konsole: '+m.text[:200]))
                q.on('dialog',lambda d:d.dismiss())
                try: q.goto(BASE+u,wait_until='domcontentloaded',timeout=20000); q.wait_for_timeout(1500)
                except Exception as e: F(u,g,'lädt nicht: '+str(e)[:80]); q.close(); continue
                stat['seiten']+=1
                for t in q.evaluate(PRUEF): F(u,g,t)
                q.screenshot(path=f"{OUT}/B_{g}_{re.sub(r'[^a-z0-9]+','_',u)}.png")
                url0=q.url
                SEL="button,[role=tab],[role=button],summary,.tab,.chip,.seg>*"
                cnt=q.evaluate("s=>{let i=0;document.querySelectorAll(s).forEach(e=>{e.dataset.kt=i++});return i}",SEL)
                for i in range(min(cnt,MAXK)):
                    info=q.evaluate("""i=>{const e=document.querySelector('[data-kt="'+i+'"]');if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);
                      if(!b.width||!b.height||s.visibility==='hidden'||e.disabled||e.closest('[hidden]'))return null;return (e.textContent.trim().slice(0,40)+' '+(e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+e.id+' '+e.className).trim()}""",i)
                    if not info or GEFAHR.search(info): continue
                    n0=len(e2)
                    try:
                        loc=q.locator(f'[data-kt="{i}"]').first; loc.scroll_into_view_if_needed(timeout=800)
                        (loc.tap if mob else loc.click)(timeout=1200); stat['klicks']+=1; q.wait_for_timeout(120)
                    except Exception as e:
                        m=str(e); 
                        if 'intercepts pointer events' in m:
                            w=re.search(r'<([a-z]+[^>]{0,90})>?[^\n]*intercepts',m); F(u,g,'Knopf „'+info[:30]+'“ ist verdeckt'+(' von <'+w.group(1)+'>' if w else ''))
                        continue
                    for t in e2[n0:]: F(u,g,'nach Klick „'+info[:30]+'“ → '+t)
                    if q.url.split('#')[0]!=url0.split('#')[0]:
                        try: q.goto(url0,wait_until='domcontentloaded'); q.wait_for_timeout(900); q.evaluate("s=>{let i=0;document.querySelectorAll(s).forEach(e=>{e.dataset.kt=i++})}",SEL)
                        except Exception: break
                    if q.evaluate("document.documentElement.scrollWidth>innerWidth+2"): F(u,g,'rutscht seitlich nach Klick „'+info[:30]+'“')
                    q.keyboard.press('Escape'); q.evaluate("()=>{const i=document.getElementById('pofInfo');i&&i.remove()}")
                try:
                    for t in q.evaluate(PRUEF): F(u,g,'(nach Durchklicken) '+t)
                except Exception: pass
                q.close()
                json.dump({'stat':stat,'fehler':len(funde),'funde':funde},open(f'{OUT}/ergebnis_{TEIL}{NUR}.json','w'),ensure_ascii=False,indent=1)
        c.close()
    b.close()
json.dump({'stat':stat,'fehler':len(funde),'funde':funde},open(f'{OUT}/ergebnis_{TEIL}{NUR}.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(stat),len(funde))
