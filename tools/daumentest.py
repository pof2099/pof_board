"""Daumentest: bedient die App am Handy wie eine Person mit dem Daumen (echte Touch-Ereignisse statt Klicks per Skript).
Für jeden Bereich: von der Startseite öffnen, prüfen ob der Zurück-Knopf sichtbar, groß genug und nicht verdeckt ist,
einmal antippen, dann noch einmal öffnen und vom linken Rand wischen. Unterseiten (Maker-Werkzeuge) mit einer Ebene dazwischen.
Danach muss man immer wieder auf der Startseite stehen. Misst auch, wie lange ein Bereich bis zum ersten Bild braucht.
Aufruf: python3 -m http.server 8769 &  dann  python3 tools/daumentest.py [bereich …]"""
import re, sys, time, json
from playwright.sync_api import sync_playwright
sys.path.insert(0, __file__.rsplit('/', 1)[0])
src = open(__file__.rsplit('/', 1)[0] + '/klicktest.py', encoding='utf-8').read()
import os
BASE = os.environ.get('POF_BASE', 'http://localhost:8769/')
DOCS = [{'path':'tasks/demo','col':'tasks','doc_id':'demo','data':{'num':1,'title':'Test','items':[{'id':'n1','type':'note','text':'Hallo','x':0,'y':0,'by':'pof'}],'todos':[]},'version':1,'deleted':False,'updated_at':'2026-01-01T00:00:00Z'}]
def api(route):
    u = route.request.url; op = (re.search(r'op=([a-z_]+)', u) or [None, ''])[1]
    if op == 'list': route.fulfill(json={'docs': [] if 'since' in (route.request.post_data or '') else DOCS, 'now': '2026-01-01T00:00:01Z'}); return
    if op == 'ping': route.fulfill(json={'ok': True, 'role': 'pof', 'name': 'pof'}); return
    if op == 'sign': route.fulfill(json={'urls': {}}); return
    route.fulfill(json={'ok': True, 'version': 2, 'updated_at': '2026-01-01T00:00:02Z', 'data': {}})
UNTER = ['maker/vasen.html','maker/pinnwand.html','maker/stapel.html','maker/feuerzeug.html','maker/desk.html','maker/lampenfuss.html','maker/nichtplanar.html','maker/schachbrett.html','maker/ringe.html','maker/giesskanne.html','maker/gelaender.html','maker/druckbahn.html','maker/auftraege.html','maker/bibliothek.html']
ZU = "()=>{const w=document.getElementById('wov');return {wov:w.classList.contains('on'),home:document.body.classList.contains('is-home'),cls:document.body.className}}"
KNOPF = """()=>{const w=document.getElementById('wov'),on=w.classList.contains('on');const b=document.getElementById(document.getElementById('pp').classList.contains('on')?'ppClose':on?'wovBack':'navBack');if(!b)return {fehlt:1};
 const r=b.getBoundingClientRect(),s=getComputedStyle(b);if(!r.width||s.visibility==='hidden'||s.display==='none'||+s.opacity<.1)return {fehlt:1};
 const x=r.left+r.width/2,y=r.top+r.height/2,e=document.elementFromPoint(x,y);return {x,y,w:r.width,h:r.height,frei:!!e&&(e===b||b.contains(e)),durch:e&&(e.id||e.className||e.tagName)+''}}"""
nur = sys.argv[1:]; funde = []; zeiten = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    c.add_init_script("try{localStorage.setItem('pof_key','selbsttest-xxxxxxxxxxxxxxxx');localStorage.setItem('pofSelten','aus');localStorage.setItem('pofKarteIntro1','1')}catch(e){}")
    c.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); c.route('**/functions/v1/**', api)
    def neu():
        pg = c.new_page(); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2200); return pg, c.new_cdp_session(pg)
    pg, cdp = neu()
    def wisch():
        t = lambda k, x: cdp.send('Input.dispatchTouchEvent', {'type':k,'touchPoints':[] if k=='touchEnd' else [{'x':x,'y':470}]})
        t('touchStart', 6)
        for x in range(20, 240, 20): t('touchMove', x); pg.wait_for_timeout(12)
        t('touchEnd', 0); pg.wait_for_timeout(1300)
    def auf(k):
        pg.evaluate("()=>document.getElementById('home').scrollTo(0,0)")
        pg.evaluate("k=>{const s=document.querySelector(`#hGroups .hg[data-k='${k}']`)?.closest('.hgr'),m=s&&s.querySelector('.hmehr');if(m&&!m.hidden&&!s.classList.contains('auf'))m.click()}", k)  # „… weitere“ aufklappen
        q = pg.locator(f'#home .hg[data-k="{k}"]').first; q.scroll_into_view_if_needed(); pg.wait_for_timeout(120)
        t0 = time.time(); q.tap()
        try: pg.wait_for_function("()=>{const w=document.getElementById('wov');return !w.classList.contains('on')||!w.querySelector('.wld.on')}", timeout=9000)
        except Exception: funde.append((k, 'lädt länger als 9 s'))
        ms = int((time.time() - t0) * 1000); pg.wait_for_timeout(900); return ms
    def pruef(k, wie):
        z = pg.evaluate(ZU)
        if z['home'] and not z['wov']: return True
        funde.append((k, f'nach {wie} nicht auf der Startseite: {z["cls"]} wov={z["wov"]}')); return False
    keys = [k for k in pg.evaluate("()=>[...document.querySelectorAll('#home .hg')].map(b=>b.dataset.k)") if not nur or k in nur]
    for k in keys:
        for art in ('Knopf', 'Wischen'):
            try:
                ms = auf(k); zeiten.setdefault(k, ms)
                if art == 'Knopf':
                    i = pg.evaluate(KNOPF)
                    if i.get('fehlt'): funde.append((k, 'kein Zurück-Knopf sichtbar'))
                    elif not i['frei']: funde.append((k, 'Zurück-Knopf verdeckt von ' + str(i['durch'])[:60]))
                    elif min(i['w'], i['h']) < 34: funde.append((k, f'Zurück-Knopf klein {i["w"]:.0f}x{i["h"]:.0f}'))
                    if not i.get('fehlt'): pg.touchscreen.tap(i['x'], i['y']); pg.wait_for_timeout(1300)
                else: wisch()
                ok = pruef(k, art)
            except Exception as e: funde.append((k, art + ': ' + str(e)[:120])); ok = False
            if not ok: pg.close(); pg, cdp = neu()
    for u in (UNTER if not nur or 'unter' in nur else []):
        for art in ('Knopf', 'Wischen'):
            try:
                auf('maker'); f = pg.frame_locator('#wovF'); pg.frames[-1].evaluate("u=>{const a=[...document.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')===u);a.click()}", u.split('/')[1])
                t0 = time.time(); pg.wait_for_timeout(300)
                try: pg.wait_for_function("()=>!document.querySelector('#wov .wld.on')", timeout=9000)
                except Exception: funde.append((u, 'lädt länger als 9 s'))
                zeiten.setdefault(u, int((time.time() - t0) * 1000)); pg.wait_for_timeout(1500)
                for schritt in (1, 2):
                    if art == 'Wischen': wisch()
                    else:
                        i = pg.evaluate(KNOPF)
                        if i.get('fehlt') or not i['frei']: funde.append((u, 'Zurück fehlt/verdeckt ' + str(i)[:90])); break
                        pg.touchscreen.tap(i['x'], i['y']); pg.wait_for_timeout(1500)
                ok = pruef(u, art + ' ×2')
            except Exception as e: funde.append((u, art + ': ' + str(e)[:120])); ok = False
            if not ok: pg.close(); pg, cdp = neu()
    b.close()
print(json.dumps({'bereiche': len(zeiten), 'fehler': len(funde), 'funde': funde, 'ms': dict(sorted(zeiten.items(), key=lambda x: -x[1])[:12])}, ensure_ascii=False, indent=1))
