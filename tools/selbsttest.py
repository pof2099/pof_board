"""Selbsttest der pof-App: klickt alle Bereiche und Unterseiten am Handy und Rechner durch.
Mit Argument webkit läuft derselbe Test im Safari-Motor (iPhone, Mac-App).
Aufruf (im Repo): python3 -m http.server 8769 &  dann  python3 tools/selbsttest.py
Ausgabe: JSON {ts, seiten, fehler, funde:[{wo,geraet,text}]} – Claude schreibt das in docs 'claude/test'."""
import json, re, sys, time
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8769/'
MODES = ['auf','chat','todo','mail','frag','vor','bib','stat','rh','ls','maker','uni','news','karte','screen','modellbau','robot','web','shop','prof','people','geld','insta']
PAGES = ['web/','store/','roboter/','karte/','uni/','modellbau/','desktop/','profil/','einstellungen/','vorschlaege/','news/','mail/','todo/','aktivitaeten/','maker/','maker/vasen.html','maker/nichtplanar.html','maker/lampenfuss.html','maker/stapel.html','maker/feuerzeug.html','maker/pinnwand.html','maker/desk.html','maker/auftraege.html','maker/schachbrett.html','maker/ringe.html','maker/armbaender.html','finanzen/','instagram/','maker/kippt.html','maker/gelaender.html','maker/druckbahn.html','maker/klemmen.html','maker/giesskanne.html','maker/schalter.html','maker/schilder.html','maker/topfset.html','maker/ersatzteile.html','social/','posten/','protokolle/','kalender/','lernen/','lernkarten/','drucker/','verlauf/','feedback/','cockpit/','boards/']
DOCS = [{'path':'tasks/demo','col':'tasks','doc_id':'demo','data':{'num':1,'title':'Test','items':[{'id':'n1','type':'note','text':'Hallo','x':0,'y':0,'by':'pof'}],'todos':[]},'version':1,'deleted':False,'updated_at':'2026-01-01T00:00:00Z'}]
IGNORE = re.compile(r'ERR_CONNECTION_REFUSED|Failed to load resource|ERR_NAME_NOT_RESOLVED|net::')
def api(route):
    u = route.request.url; op = (re.search(r'op=([a-z_]+)', u) or [None, ''])[1]
    if op == 'list': route.fulfill(json={'docs': [] if 'since' in (route.request.post_data or '') else DOCS, 'now': '2026-01-01T00:00:01Z'}); return
    if op == 'ping': route.fulfill(json={'ok': True, 'role': 'pof', 'name': 'pof'}); return
    if op == 'sign': route.fulfill(json={'urls': {}}); return
    route.fulfill(json={'ok': True, 'version': 2, 'updated_at': '2026-01-01T00:00:02Z', 'data': {}})
funde = []; n = 0
with sync_playwright() as p:
    # Motor: chromium (Standard) oder webkit (= Safari, iPhone und die Mac-App „pof Board“). Aufruf: python3 tools/selbsttest.py webkit
    eng = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
    b = getattr(p, eng).launch()
    for mob in (False, True):
        g = 'Handy' if mob else 'Rechner'
        c = b.new_context(viewport={'width': 390, 'height': 844} if mob else {'width': 1366, 'height': 860}, is_mobile=mob, has_touch=mob)
        c.add_init_script("try{localStorage.setItem('pof_key','selbsttest-xxxxxxxxxxxxxxxx')}catch(e){}")
        # Mac-App nachstellen (WKWebView mit Brücke pofNative), nur im Safari-Motor am Rechner
        if eng == 'webkit' and not mob: c.add_init_script("window.pofNative={app:'mac',haptic(){},dictate(){},spiegel(){},spiegelUrl(){},spiegelListe:null,orbRaus(){}}")
        c.route('**/functions/v1/board*', api)
        pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and not IGNORE.search(m.text) and errs.append(m.text[:200]))
        pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2500)
        for m in MODES:
            k = len(errs)
            try: pg.evaluate("m=>{window.pofCloseWeb&&pofCloseWeb();window.pofHome.go(m)}", m); pg.wait_for_timeout(800)
            except Exception as e: errs.append(str(e)[:150])
            for t in errs[k:]: funde.append({'wo': 'App: ' + m, 'geraet': g, 'text': t})
            n += 1
        for u in PAGES:
            q = c.new_page(); e2 = []
            q.on('pageerror', lambda e: e2.append(str(e)[:200]))
            q.on('console', lambda m: m.type == 'error' and not IGNORE.search(m.text) and e2.append(m.text[:200]))
            try: q.goto(BASE + u, wait_until='domcontentloaded', timeout=20000); q.wait_for_timeout(1800)
            except Exception as e: e2.append('lädt nicht: ' + str(e)[:80])
            if q.evaluate("document.documentElement.scrollWidth>innerWidth+2"): e2.append('rutscht seitlich (zu breit)')
            for t in e2: funde.append({'wo': u, 'geraet': g, 'text': t})
            n += 1; q.close()
        c.close()
    b.close()
# Website-Bilder dürfen keinen weißen Rand haben (Ursache-Fix, siehe tools/web_bilder.py)
import subprocess, os
r = subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'web_bilder.py'), 'pruefen'], capture_output=True, text=True)
if r.returncode: funde.append({'wo': 'Website-Bilder', 'geraet': '-', 'text': 'Weißer Rand: ' + r.stdout.strip().split('\n')[0][:120]}); n += 1
# Liste für „ohne Netz“ aktuell? (siehe tools/offline.py)
try:
    if subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'offline.py'), 'pruefen'], capture_output=True).returncode: funde.append({'wo': 'Ohne Netz', 'geraet': '-', 'text': 'vorrat.json ist veraltet: python3 tools/offline.py'}); n += 1
except NameError: pass
print(json.dumps({'ts': int(time.time()*1000), 'seiten': n, 'fehler': len(funde), 'funde': funde[:40]}, ensure_ascii=False))
