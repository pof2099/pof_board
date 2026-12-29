"""Fallentest: sucht Stellen, an denen man in einer Unter-App hängen bleibt (pofs Notiz vom 13.12.: „Ich bin gefangen und komme nicht zurück“).
Bedient jede Seite am Handy wie eine Person, die alles antippt: jeder sichtbare Knopf wird einmal gedrückt. Geht etwas über der Seite auf
(Blatt, Dialog, großes Bild, Vollbild), muss der Zurück-Knopf der App 1. sichtbar und frei sein und 2. genau diese eine Ebene schließen.
Der Daumentest prüft nur Öffnen und Schließen der Bereiche selbst, der Selbsttest nur, ob sie laden.
Aufruf: python3 -m http.server 8769 &  dann  python3 tools/fallentest.py [seite/ …]   (alle Seiten: etwa 15 Minuten, einzelne je 1 Minute)
Ausgabe: JSON {seiten, knoepfe, ebenen, fehler, funde:[[seite, knopf, was]]}"""
import json, os, re, sys, time
from playwright.sync_api import sync_playwright
BASE = os.environ.get('POF_BASE', 'http://localhost:8769/')
SEITEN = ['aktivitaeten/','store/','web/','news/','karte/','protokolle/','posten/','instagram/','finanzen/','uni/','todo/','mail/','vorschlaege/','profil/','einstellungen/','social/','drucker/','roboter/','boards/#kp','modellbau/','lernen/','lernkarten/','kalender/','verlauf/','feedback/','cockpit/','desktop/',
          'maker/','maker/auftraege.html','maker/bibliothek.html','maker/lampenfuss.html','maker/pinnwand.html','maker/schilder.html','maker/kippt.html','maker/klemmen.html','maker/druckbahn.html','maker/desk.html','maker/ringe.html']
N = int(time.time() * 1000); T = 864e5; TAG = time.strftime('%Y-%m-%d'); BILD = '../web/t/d/03_venedig_farbe-01.jpg'
def D(p, d): return {'path': p, 'col': p.split('/')[0], 'doc_id': p.split('/', 1)[1], 'data': d, 'version': 1, 'deleted': False, 'updated_at': '2026-01-01T00:00:00Z'}
DOCS = [D('aktivitaeten/liste', {'stand': TAG, 'items': [{'id': 'a1', 'titel': 'Konzert', 'was': 'Test', 'stadt': 'Berlin', 'ort': 'Saal', 'grp': 'musik', 'gut': 3, 'top': 'Test', 'link': 'https://example.org/', 'termine': [{'tag': time.strftime('%Y-%m-%d', time.localtime(time.time() + 86400 * 9)), 'von': '20:00'}]},
    {'id': 'a2', 'titel': 'Ausstellung', 'was': 'Test', 'stadt': 'Potsdam', 'ort': 'Haus', 'grp': 'kunst', 'gut': 2, 'link': 'https://example.org/', 'lauf': {'bis': time.strftime('%Y-%m-%d', time.localtime(time.time() + 86400 * 20))}},
    {'id': 'a3', 'titel': 'Lauf', 'was': 'Test', 'stadt': 'Braunschweig', 'ort': 'Park', 'grp': 'raus', 'gut': 2, 'preis': 0, 'link': 'https://example.org/', 'woche': {'tag': 6, 'von': '09:00'}}]}),
        D('tasks/demo', {'num': 1, 'title': 'Test', 'items': [{'id': 'n1', 'type': 'note', 'text': 'Hallo', 'x': 0, 'y': 0, 'by': 'pof'}], 'todos': []}),
        D('protokolle/liste', {'list': [{'id': f'p{i}', 'titel': f'Arbeit {i}', 'datum': TAG, 'von': '10:00', 'bis': '11:00', 'bereich': 'App', 'md': '## Kurz\n- fertig\n\n## Offen bei dir\n- ansehen'} for i in range(3)]}),
        D('karte/projekte', {'ts': N, 'list': [{'id': 'a', 't': 'Ort A', 'y': 'SoSe 24', 'ort': 'Goslar', 'lat': 51.9061, 'lng': 10.4294}, {'id': 'b', 't': 'Ort B', 'y': 'WiSe 25/26', 'ort': ''}]}),
        D('news/feed', {'ts': N, 'quellen': [], 'welt': [{'r': 'Europa', 'sum': 'Ruhig.'}], 'items': [{'t': f'Meldung {i}', 'q': 'Quelle', 'url': 'https://example.org/', 'fach': 'Architektur', 'prio': 1, 'tabs': ['heute'], 'z': 'Ein Satz.', 'warum': 'Darum.', 'datum': 'heute', 'at': N} for i in range(8)]}),
        D('uni/wettbewerbe', {'ts': N, 'list': [{'name': 'Preis', 'fach': 'Kunst', 'wer': 'alle', 'frist': 'bald', 'bis': N + 20 * T, 'empfehlung': 'ja', 'prio': 1, 'url': 'https://example.org/'}]}),
        D('todo/liste', {'items': [{'id': 't1', 'g': 'du', 't': 'Etwas tun', 'done': False, 'prio': 1}, {'id': 't2', 'g': 'mac', 't': 'Etwas bauen', 'done': False, 'prio': 2}]}),
        D('insta/plan', {'ts': N, 'gepostet': 0, 'vor': [], 'konten': {}, 'slots': [{'u': BILD, 'hi': BILD, 't': 'Foto', 'text': ''}] + [None] * 11}),
        D('maker/auftraege', {'auf': [{'id': 'o1', 'p': 20, 'at': N, 'st': 'offen', 'name': 'Schild', 'kunde': 'Test'}], 'lager': []}),
        D('claude/vorschlaege', {'ts': N, 'list': [{'id': 'v1', 'bereich': 'App', 'titel': 'Idee', 'kurz': 'Kurz.', 'vorschlag': 'Lang.', 'warum': 'Weil.', 'prio': 1, 'status': 'neu', 'at': N, 'ts': N}]})]
def api(route):
    op = (re.search(r'op=([a-z_]+)', route.request.url) or [None, ''])[1]
    if op == 'list': route.fulfill(json={'docs': [] if 'since' in (route.request.post_data or '') else DOCS, 'now': '2026-01-01T00:00:01Z'})
    elif op == 'ping': route.fulfill(json={'ok': True, 'role': 'pof', 'name': 'pof'})
    elif op == 'sign': route.fulfill(json={'urls': {}})
    else: route.fulfill(json={'ok': True, 'version': 2, 'updated_at': '2026-01-01T00:00:02Z', 'data': {}})
# Was liegt groß über der Seite? (fest oder schwebend, mindestens ein gutes Viertel des Schirms, wirklich obenauf)
DECK = """()=>{const W=innerWidth,H=innerHeight,R=[],nm=e=>e.id?'#'+e.id:'.'+String(e.className&&e.className.baseVal!=null?e.className.baseVal:e.className).trim().split(/\\s+/).slice(0,2).join('.');
 for(const e of document.body.querySelectorAll('*')){const s=getComputedStyle(e);if(s.position!=='fixed'&&s.position!=='absolute'||s.visibility==='hidden'||s.display==='none'||+s.opacity<.4||s.pointerEvents==='none')continue;
  const r=e.getBoundingClientRect(),w=Math.min(W,r.right)-Math.max(0,r.left),h=Math.min(H,r.bottom)-Math.max(0,r.top);if(w<=0||h<=0||w*h<W*H*.28||e.closest('[data-nozoom],figure'))continue;
  const o=document.elementFromPoint(Math.min(W-1,Math.max(0,r.left)+w/2),Math.min(H-1,Math.max(0,r.top)+h/2));if(o&&(o===e||e.contains(o)))R.push(nm(e))}return [...new Set(R)]}"""
KNOEPFE = """()=>{window.__kn=[...document.querySelectorAll('button,[role=button],summary,a[href="#"],[onclick]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>8&&r.height>8&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled&&!e.closest('[hidden]')&&r.left<innerWidth&&r.right>0});return window.__kn.map(e=>(e.textContent.trim()||e.getAttribute('aria-label')||e.title||e.id||'').replace(/\\s+/g,' ').slice(0,40))}"""
DRUECK = """i=>{const e=window.__kn&&window.__kn[i];if(!e||!e.isConnected)return false;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),o=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!(o&&(o===e||e.contains(o)||o.contains(e))))return false;e.click();return true}"""
ZURUECK = """()=>{const b=document.getElementById('wovBack'),r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y),s=getComputedStyle(b);return {x,y,da:r.width>0&&s.visibility!=='hidden'&&+s.opacity>.1,frei:!!o&&(o===b||b.contains(o)),durch:o?(o.id||String(o.className)||o.tagName):''}}"""
OFFEN = "()=>document.getElementById('wov').classList.contains('on')"; NICHT = re.compile(r'^(PDF|Teilen$|Herunterladen|STL|CSV|Abmelden|Laden)|Rhino-Ansicht')
def pruefe(c, u):
    funde = []; ebenen = 0; pg = c.new_page(); pg.on('dialog', lambda d: d.dismiss()); pg.goto(BASE + 'index.html'); pg.wait_for_timeout(2200)
    def rahmen(): return next((f for f in pg.frames if f.parent_frame == pg.main_frame and f.url.startswith(BASE)), None) if pg.evaluate(OFFEN) else None
    def auf():
        pg.evaluate("()=>{if(document.getElementById('wov').classList.contains('on'))pofCloseWeb()}"); pg.wait_for_timeout(800); pg.evaluate("u=>pofOpenWeb(u)", u); pg.wait_for_timeout(2400); f = rahmen(); f.evaluate(KNOEPFE); return f
    f = auf(); namen = f.evaluate(KNOEPFE); grund = set(f.evaluate(DECK))
    for i, t in enumerate(namen[:60]):
        if NICHT.search(t): continue
        try:
            f = rahmen() or auf(); wo = f.url.split('?')[0]
            if not f.evaluate(DRUECK, i): continue
            pg.wait_for_timeout(650); f = rahmen()
            if pg.evaluate("()=>!!document.fullscreenElement"): pg.evaluate("()=>document.exitFullscreen()"); auf(); continue   # echtes Vollbild beendet das Gerät selbst
            if f is None: continue
            if f.url.split('?')[0] != wo: f = auf(); continue
            neu = [x for x in f.evaluate(DECK) if x not in grund]
            if not neu: continue
            ebenen += 1; z = pg.evaluate(ZURUECK); was = ', '.join(neu)[:60]
            if not (z['da'] and z['frei']): funde.append([u, t, f'Zurück {"fehlt" if not z["da"] else "verdeckt von " + z["durch"][:30]} über {was}'])
            else:
                pg.touchscreen.tap(z['x'], z['y']); pg.wait_for_timeout(900); f = rahmen()
                if f is None: funde.append([u, t, f'Zurück schließt {was} und die ganze Unter-App'])
                elif [x for x in neu if x in f.evaluate(DECK)]: funde.append([u, t, f'{was} bleibt nach Zurück offen'])
            auf()
        except Exception as e:
            funde.append([u, t, 'Test: ' + str(e)[:100].replace('\n', ' ')])
            try: auf()
            except Exception: break
    pg.close(); return len(namen), ebenen, funde
if __name__ == '__main__':
    aus = {'seiten': 0, 'knoepfe': 0, 'ebenen': 0, 'fehler': 0, 'funde': []}
    with sync_playwright() as p:
        b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        c.add_init_script("try{for(const [k,v] of Object.entries({pof_key:'selbsttest-xxxxxxxxxxxxxxxx',pofSelten:'aus',pofKarteIntro1:'1',pofMakerTour3:'1',pofNewsPrefs:'{\"gesehen\":1}'}))if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}")
        c.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.continue_() if r.request.method == 'GET' and re.match(r'https://(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)/', r.request.url) else r.abort()); c.route('**/functions/v1/**', api)
        for u in sys.argv[1:] or SEITEN:
            k, e, f = pruefe(c, u); aus['seiten'] += 1; aus['knoepfe'] += k; aus['ebenen'] += e; aus['funde'] += f
        b.close()
    aus['fehler'] = len(aus['funde']); print(json.dumps(aus, ensure_ascii=False, indent=1))
