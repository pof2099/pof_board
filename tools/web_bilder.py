"""Website-Bilder prüfen: weiße Ränder, feine helle Randlinien, Titelbilder, Maße.
  python3 tools/web_bilder.py pruefen     -> Liste der Fehler (Exit 1, wenn welche da sind)
  python3 tools/web_bilder.py kuerzen     -> schneidet Ränder und Linien in img/ UND t/ gleich ab und passt projects.json an
Ursache der früheren Fehler: Ausschnitte wurden nach festen Maßen/Mitte gemacht. Scans haben aber weiße Filmränder und PDF-Seiten haben
Papierränder. Jetzt wird der echte Inhalt gesucht: Randzeilen/-spalten, die (fast) ganz reinweiß sind, fliegen raus.
Natürlicher heller Himmel zählt nicht (der ist nie reinweiß in der ganzen Zeile).
26.12.2026: Dazu kam der „ganz kleine dünne weiße Rand“. 140 Fotos hatten außen eine einzige graue Pixelzeile (beim Verkleinern mit Weiß verrechnet).
Auf Schwarz sieht man sie, im verkleinerten Prüfbild nicht. Darum wird der Rand jetzt in voller Auflösung gemessen.
Titelbilder (Feld c): Freisteller müssen ganz im Bild liegen, ohne weißen Streifen, hellen Saum und lose Krümel.
Dazu die einzelnen Bilder der Architektur (arch.json) und die Größe der drehbaren Modelle (Feld m)."""
import json, os, sys
import numpy as np
from PIL import Image, JpegImagePlugin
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
def linien(f):
    """Feine helle Linie ganz außen: wie viele Pixel oben, unten, links, rechts weg müssen (0 = sauber)"""
    g = np.asarray(Image.open(f).convert('L')).astype(np.float32); aus = []
    for a in (g, g[::-1], g.T, g.T[::-1]):
        innen = a[6:11].mean(axis=0); n = 0
        for t in range(6):
            if len(a) > 40 and ((a[t] - innen) > 18).mean() > 0.8 and a[t].mean() > innen.mean() + 30: n = t + 1
            else: break
        aus.append(n if n < 5 else 0)                         # breiter: kein Saum, sondern Bildinhalt
    return aus
def titel(f, linie=False):
    """Titelbild prüfen, gibt eine Liste von Fehlern zurück. linie: Strichzeichnung (fünfter Wert in c), da sind Striche keine Krümel"""
    im = Image.open(f)
    if im.mode != 'RGBA': return ['helle Linie am Rand'] if any(linien(f)) else []
    A = np.asarray(im).astype(np.float32); a = A[..., 3]; v = a > 128; h, w = v.shape; fehler = []
    if not v.any(): return ['leer']
    if (a[0] > 40).any() or (a[-1] > 40).any() or (a[:, 0] > 40).any() or (a[:, -1] > 40).any(): fehler.append('am Bildrand abgeschnitten')
    if linie: return fehler
    g = A[..., :3].min(axis=2); weiss = v & (g >= 246)
    for name, q, s in (('senkrecht', weiss, v), ('waagerecht', weiss.T, v.T)):   # Streifen: schmal, fast ganz weiß, daneben nicht
        n = s.sum(axis=0); an = np.where(n > 0.12 * s.shape[0], q.sum(axis=0) / np.maximum(n, 1), 0); i = 0
        while i < len(an):
            if an[i] > 0.9:
                j = i
                while j < len(an) and an[j] > 0.9: j += 1
                li, re = an[max(0, i - 12):max(0, i - 3)], an[j + 3:j + 12]
                if 2 < j - i < 0.06 * len(an) and len(li) and len(re) and li.mean() < 0.3 and re.mean() < 0.3: fehler.append(f'weißer Streifen {name} bei {round(100 * i / len(an))} %')
                i = j
            else: i += 1
    # Saum: weißer Rand um ein Objekt, das selbst nicht weiß ist (Kante gegen 5 px weiter innen)
    def schrumpf(m, r):
        for _ in range(r): m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
        return m
    kante = v & ~schrumpf(v, 2); innen = schrumpf(v, 5) & ~schrumpf(v, 8)
    if innen.any() and kante.any():
        hell = (g[kante] > 235).mean() - (g[innen] > 235).mean()
        if hell > 0.2: fehler.append(f'heller Saum ({round(100 * hell)} % der Kante)')
    # Krümel: winzige lose Teile (Schriftreste, Staub)
    klein = np.asarray(im.getchannel('A').resize((w // 2, h // 2), Image.BOX)) > 100; rest = klein.copy(); fl = klein.sum(); kr = 0
    ys, xs = np.nonzero(rest); gesehen = np.zeros_like(rest)
    for y, x in zip(ys, xs):
        if gesehen[y, x]: continue
        st = [(y, x)]; gesehen[y, x] = True; n = 0
        while st:
            p, q = st.pop(); n += 1
            for d, e in ((p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)):
                if 0 <= d < rest.shape[0] and 0 <= e < rest.shape[1] and rest[d, e] and not gesehen[d, e]: gesehen[d, e] = True; st.append((d, e))
        if n < max(6, 0.0003 * fl): kr += 1
    if kr > 10: fehler.append(f'{kr} lose Krümel')
    return fehler
def speichern(im, g, neu):
    """gleiche Qualität wie vorher: dieselben Tabellen, dieselbe Farbauflösung"""
    if im.format == 'JPEG': neu.convert('RGB').save(g, qtables=im.quantization, subsampling=JpegImagePlugin.get_sampling(im), optimize=True, progressive=bool(im.info.get('progressive')))
    else: neu.save(g)
def alle():
    d = json.load(open(os.path.join(W, 'projects.json'), encoding='utf-8'))
    for p in d:
        for i in p.get('i', []):
            for ext in ('.jpg', '.jpeg', '.png', '.webp'):
                f = os.path.join(W, 'img', i[0] + ext)
                if os.path.exists(f): yield p, i, f, ext; break
            else: yield p, i, None, None
if __name__ == '__main__':
    modus = sys.argv[1] if len(sys.argv) > 1 else 'pruefen'
    d = json.load(open(os.path.join(W, 'projects.json'), encoding='utf-8')); n = m = 0; gesehen = set()
    for p, i, f, ext in alle():
        if f is None: print('fehlt:', i[0]); m += 1; continue
        if f in gesehen: continue
        gesehen.add(f); r = box(f); li = [0] * 4 if r else linien(f); w, h = Image.open(f).size
        if modus == 'pruefen' and [w, h] != list(i[1:3]): print('Maß in projects.json falsch: %s %s statt %s' % (i[0], i[1:3], [w, h])); m += 1
        if not r and not any(li): continue
        n += 1
        if r: (bx, (t, b, l, rr)) = r; print('%-34s Rand oben %.0f%% unten %.0f%% links %.0f%% rechts %.0f%%' % (os.path.relpath(f, W), t * 100, b * 100, l * 100, rr * 100))
        else: print('%-34s helle Linie oben %d unten %d links %d rechts %d px' % (os.path.relpath(f, W), *li))
        if modus == 'kuerzen':
            for sub in ('t', 'img'):
                g = f.replace(os.sep + 'img' + os.sep, os.sep + sub + os.sep)
                if not os.path.exists(g): continue
                im = Image.open(g); im.load(); gw, gh = im.size
                if r: c = im.crop((round(bx[0] * gw), round(bx[1] * gh), round(bx[2] * gw), round(bx[3] * gh)))
                else: o, u, l, rr = [(x + 1 if sub == 'img' else max(1, round((x + 1) * gw / w))) if x else 0 for x in li]; c = im.crop((l, o, gw - rr, gh - u))
                speichern(im, g, c); nw, nh = c.size
            for q in d:
                for j in q.get('i', []):
                    if j[0] == i[0]: j[1], j[2] = nw, nh
    for p in d:                                               # Titelbilder
        if not p.get('c'): continue
        c = p['c']
        for sub in ('img', 't'):
            f = os.path.join(W, sub, c[0] + '.' + c[1])
            if not os.path.exists(f): print('Titelbild fehlt:', sub, c[0]); m += 1; continue
            fe = titel(f, len(c) > 4 and c[4] == 'linie'); w, h = Image.open(f).size
            if abs(w / h / (c[2] / c[3]) - 1) > 0.01: fe.append('Format stimmt nicht mit projects.json')
            if fe: print('Titelbild %s (%s/%s): %s' % (p['t'], sub, c[0], ', '.join(fe))); m += 1
    A = os.path.join(W, 'arch.json')                          # Architektur: einzelne Zeichnungen und Fotos statt der PDF-Blätter
    for k, L in (json.load(open(A, encoding='utf-8')) if os.path.exists(A) else {}).items():
        if not any(p['id'] == k for p in d): print('arch.json: kein Projekt', k); m += 1
        for e in L:
            if e[0] != 'b': continue
            f = os.path.join(W, e[1])
            if not os.path.exists(f): print('fehlt:', e[1]); m += 1; continue
            im = Image.open(f); fe = [] if list(im.size) == e[2:4] else ['Maß in arch.json falsch, richtig ist %s x %s' % im.size]
            if e[5] == 'modell': fe += [x for x in titel(f) if x != 'am Bildrand abgeschnitten']   # Nahaufnahmen dürfen den Rand berühren
            elif e[5] == 'foto': fe += (['weißer Rand'] if box(f) else []) + (['helle Linie am Rand'] if any(linien(f)) else [])
            if fe: print('%s %s: %s' % (k, os.path.basename(f), ', '.join(fe))); m += 1
    for p in d:                                               # drehbare Modelle: laden auch am Handy zügig
        if p.get('m') and not (os.path.exists(os.path.join(W, p['m'])) and os.path.getsize(os.path.join(W, p['m'])) <= 5e6): print('Modell fehlt oder über 5 MB:', p['m']); m += 1
    if modus == 'kuerzen':
        json.dump(d, open(os.path.join(W, 'projects.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(n, 'Bilder mit weißem Rand oder heller Linie,', m, 'andere Fehler')
    sys.exit(1 if (modus == 'pruefen' and (n or m)) else 0)
