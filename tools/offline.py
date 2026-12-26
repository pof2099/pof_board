"""Liste für „ohne Netz“: vorrat.json sagt der App, was sie im Hintergrund auf das Gerät legt (vorrat.js).
  python3 tools/offline.py          schreibt vorrat.json neu (vor jedem Veröffentlichen; tools/vers.py ruft es selbst auf)
  python3 tools/offline.py pruefen  sagt, ob die Liste noch stimmt (Rückgabe 1 = Seiten oder Skripte veraltet)
seiten = alle Seiten, Skripte, Stile, kleine Daten und Schriften, summen = ihre Prüfsummen in derselben Reihenfolge, nr = Nummer dieser Liste. fremd = Bibliotheken mit fester Nummer. gross = nur im WLAN und nur für pof: Lernkarten,
KP-Board samt großen Bildern, Vorschaubilder der anderen Boards, Modellbau-Daten, kleine Fotos der Seiten (Website, Shop, Posten, Verlauf), je [Pfad, Bytes, Prüfsumme]: ändert sich die Prüfsumme, wird neu geladen.
Prüfsummen, weil GitHub nach jedem Veröffentlichen allen Dateien eine neue Marke gibt: Nach einem Update holt das Gerät nur, was wirklich anders ist."""
import hashlib, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
NICHT = {'.git', '.github', 'archiv', 'ios', 'supabase', 'tools', 'docs', 'tests', 'node_modules'}
ART = ('.html', '.js', '.css', '.json', '.webmanifest', '.woff2')
OHNE = re.compile(r'^(vorrat\.json|sw\.js|index\.html|finanzen/partner\.html|package.*\.json)$')   # Start liegt schon in sw.js, der Rest ist nicht Teil der App
FREMD = re.compile(r'https://(?:cdn\.jsdelivr\.net/npm/(?:@[\w.-]+/)?[\w.-]+@\d+\.\d+\.\d+/|cdnjs\.cloudflare\.com/ajax/libs/[\w.-]+/\d[\d.]*/)[\w./@+-]*')
SCHWER = re.compile(r'rhino3dm|model-viewer|\+esm')   # nur auf Wunsch: Rhino-Leser, AR im Shop
def lies(p): return open(p, encoding='utf-8', errors='replace').read()
def summe(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()[:10]   # rechnen sw.js und vorrat.js genauso
def bau():
    S, F, D3 = [], set(), set()
    for d, ds, fs in os.walk('.'):
        ds[:] = sorted(x for x in ds if x not in NICHT)
        for f in sorted(fs):
            p = os.path.relpath(os.path.join(d, f), '.')
            if not f.endswith(ART) or OHNE.match(p): continue
            if f.endswith('.json') and os.path.getsize(p) > 300e3: continue
            S.append(p[:-10] if p.endswith('/index.html') else p)
            if f.endswith(('.html', '.js')):
                t = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', lies(p)); F |= {u for u in FREMD.findall(t) if not u.endswith('/') and not SCHWER.search(u)}
                # Zusätze zu three.js: Die Nummer steht in der Seite; ein Skript ohne eigene nimmt die der Seiten im selben Ordner
                nr = lambda x: set(re.findall(r'https://cdn\.jsdelivr\.net/npm/three@[\d.]+/', x))
                for a in re.findall(r"three/addons/([\w./-]+\.js)", t): D3 |= {b + 'examples/jsm/' + a for b in nr(t) or set().union(*[nr(lies(os.path.join(d, x))) for x in fs if x.endswith('.html')])}
    t = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', lies('index.html')); F |= {u for u in FREMD.findall(t) if not u.endswith('/') and not SCHWER.search(u)}
    if any('manifold.js' in u for u in F): F |= {u.replace('manifold.js', 'manifold.wasm') for u in F if u.endswith('manifold.js')}
    eig = lambda p: [p, os.path.getsize(p), summe(p)]
    def boards(b, gross):
        L = []
        for e in json.load(open(f'boards/{b}.json', encoding='utf-8'))['bilder']:
            for x in (e, e.get('vor')):
                if not isinstance(x, dict): continue
                for k in (('lo', 'hi') if gross else ('lo',)):
                    p = os.path.normpath('boards/' + x[k]) if x.get(k) else ''
                    if p and os.path.exists(p) and p not in L: L.append(p)
        return L
    kp = boards('kp', True); rest = [p for b in ('zeichnungen', 'grafiken', 'modelle', 'tagebuch') for p in boards(b, False) if p not in kp]
    # Kleine Fotos: auf Website, Shop, Social und Post-Planer je Projekt eins, dazu Verlauf, Posten und die Titel im Shop
    fo = []
    for p in json.load(open('web/projects.json', encoding='utf-8')):
        n = ([p['c'][0] + '.' + p['c'][1]] if p.get('c') else []) + ([p['i'][0][0] + '.jpg'] if p.get('i') else []); fo += [q for q in ('web/t/' + x for x in n) if os.path.exists(q)]
    for d, wahl in (('verlauf/tage', ''), ('posten/daumen', ''), ('claude_bilder', ''), ('social/bilder', ''), ('store/img', '_01_|gutschein'), ('web/t/zeichnungen', '')):
        for a, _, fs in os.walk(d): fo += [os.path.join(a, f) for f in sorted(fs) if re.search(wahl, f) and re.search(r'\.(jpe?g|png|webp)$', f) and os.path.getsize(os.path.join(a, f)) < 400e3]
    G = {'karten': [eig('lernkarten/' + f) for f in sorted(os.listdir('lernkarten')) if f.endswith('.json')], 'kp': [eig(p) for p in kp], 'boards': [eig(p) for p in dict.fromkeys(rest)], 'modell': [eig('modellbau/daten/' + f) for f in sorted(os.listdir('modellbau/daten'))], 'fotos': [eig(p) for p in dict.fromkeys(fo)]}
    S += [f for f in re.findall(r"'([^']+)'", re.search(r'FILES=\[(.*?)\]', lies('sw.js')).group(1)) if f not in S and f != './' and not OHNE.match(f)]   # Zeichen fürs Handy
    S = sorted(S); H = [summe(p + 'index.html' if p.endswith('/') else p) for p in S]
    return {'nr': hashlib.sha256('\n'.join(S + H).encode()).hexdigest()[:10], 'seiten': S, 'summen': H, 'fremd': sorted(F | D3), 'gross': G}
if __name__ == '__main__':
    neu = json.dumps(bau(), ensure_ascii=False, separators=(',', ':')) + '\n'; alt = lies('vorrat.json') if os.path.exists('vorrat.json') else ''
    if sys.argv[1:] == ['pruefen']:
        a, n = json.loads(alt or '{}'), json.loads(neu)
        if any(a.get(k) != n[k] for k in ('seiten', 'summen', 'fremd')): print('vorrat.json ist veraltet: python3 tools/offline.py'); sys.exit(1)
        print('vorrat.json stimmt' if a == n else 'vorrat.json stimmt, neue Bilder stehen noch nicht drin: python3 tools/offline.py'); sys.exit(0)
    open('vorrat.json', 'w', encoding='utf-8').write(neu); J = json.loads(neu)
    print(len(J['seiten']), 'Dateien der App', round(sum(os.path.getsize(p + 'index.html' if p.endswith('/') else p) for p in J['seiten']) / 1e6, 2), 'MB,', len(J['fremd']), 'Bibliotheken, groß:', ', '.join(f"{k} {len(v)} ({sum(x[1] for x in v) / 1e6:.1f} MB)" for k, v in J['gross'].items()))
