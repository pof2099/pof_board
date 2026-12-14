"""Website-Bilder: weißen Rand finden und abschneiden – und prüfen, dass keiner mehr da ist.
  python3 tools/web_bilder.py pruefen     -> Liste der Bilder mit weißem Rand (Exit 1, wenn welche da sind)
  python3 tools/web_bilder.py kuerzen     -> schneidet den Rand in img/ UND t/ gleich ab und passt projects.json an
Ursache der früheren Fehler: Ausschnitte wurden nach festen Maßen/Mitte gemacht. Scans haben aber weiße Filmränder und PDF-Seiten haben
Papierränder. Jetzt wird der echte Inhalt gesucht: Randzeilen/-spalten, die (fast) ganz reinweiß sind, fliegen raus.
Natürlicher heller Himmel zählt nicht (der ist nie reinweiß in der ganzen Zeile)."""
import json, os, sys
import numpy as np
from PIL import Image
W = os.path.join(os.path.dirname(__file__), '..', 'web')
SCHWELLE = 250      # Grauwert, ab dem ein Pixel "Papier" ist
ANTEIL = 0.995      # so viel der Zeile muss Papier sein
MIN = 0.012         # unter 1,2 % Rand der Seite lassen wir es (Anti-Aliasing)
PAD = 0.006         # kleiner Sicherheitsabstand zum Inhalt
def baender(g):
    h, w = g.shape
    z = (g >= SCHWELLE).mean(axis=1) >= ANTEIL
    s = (g >= SCHWELLE).mean(axis=0) >= ANTEIL
    def lauf(v):
        n = 0
        for x in v:
            if x: n += 1
            else: break
        return n
    return lauf(z) / h, lauf(z[::-1]) / h, lauf(s) / w, lauf(s[::-1]) / w
def box(f):
    im = Image.open(f).convert('L'); w, h = im.size
    k = 400 / max(w, h); g = np.asarray(im.resize((max(1, int(w * k)), max(1, int(h * k)))))
    if (g >= SCHWELLE).mean() > 0.97: return None            # fast nur Weiß: kein Rand, sondern leeres Bild
    t, b, l, r = baender(g)
    t, b, l, r = [x if x >= MIN else 0 for x in (t, b, l, r)]
    if max(t, b, l, r) == 0: return None
    pad = lambda x: max(0, x - PAD) if x else 0
    t, b, l, r = pad(t), pad(b), pad(l), pad(r)
    if t + b > 0.7 or l + r > 0.7: return None                # nie mehr als 70 % wegschneiden
    return (l, t, 1 - r, 1 - b), (t, b, l, r)
def alle():
    d = json.load(open(os.path.join(W, 'projects.json'), encoding='utf-8'))
    for p in d:
        for i in p.get('i', []):
            for ext in ('.jpg', '.jpeg', '.png', '.webp'):
                f = os.path.join(W, 'img', i[0] + ext)
                if os.path.exists(f): yield p, i, f, ext; break
if __name__ == '__main__':
    modus = sys.argv[1] if len(sys.argv) > 1 else 'pruefen'
    d = json.load(open(os.path.join(W, 'projects.json'), encoding='utf-8')); n = 0; gesehen = set()
    for p, i, f, ext in alle():
        if f in gesehen: continue
        gesehen.add(f); r = box(f)
        if not r: continue
        (bx, (t, b, l, rr)) = r; n += 1
        print('%-34s oben %.0f%% unten %.0f%% links %.0f%% rechts %.0f%%' % (os.path.relpath(f, W), t * 100, b * 100, l * 100, rr * 100))
        if modus == 'kuerzen':
            for sub in ('img', 't'):
                g = f.replace(os.sep + 'img' + os.sep, os.sep + sub + os.sep)
                if not os.path.exists(g): continue
                im = Image.open(g); w, h = im.size
                c = im.crop((round(bx[0] * w), round(bx[1] * h), round(bx[2] * w), round(bx[3] * h)))
                if sub == 'img': nw, nh = c.size
                c.convert('RGB').save(g, quality=92, optimize=True) if g.lower().endswith(('.jpg', '.jpeg')) else c.save(g)
            for q in d:
                for j in q.get('i', []):
                    if j[0] == i[0]: j[1], j[2] = nw, nh
    if modus == 'kuerzen':
        json.dump(d, open(os.path.join(W, 'projects.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(n, 'Bilder mit weißem Rand')
    sys.exit(1 if (modus == 'pruefen' and n) else 0)
