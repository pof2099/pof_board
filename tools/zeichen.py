"""Zeichen der App aus den vier Strichen des pof-Logos: Dach (langer Querstrich), Ring (o), Stiel (p), Haken (f).
Jedes Zeichen ist eine Handvoll Mittellinien im 48er Raster. Sie bekommen die Neigung des Logos (Querstriche steigen nach rechts,
Stiele lehnen) und das leichte Zittern einer Hand; der Zufall hängt nur am Namen, gleiche Eingabe = gleiches Ergebnis.
Gezeichnet wird mit einer Strichstärke (CSS .ico .z). Aufruf: python3 tools/zeichen.py  -> schreibt die Pfade in index.html (Block ZEICHEN)."""
import math, random, re, sys
SX, SY = .085, -.058          # Neigung, am Logo gemessen
def cr(P, n=10):              # weiche Linie durch die Punkte
    if len(P) == 2: (x, y), (u, v) = P; return [(x + (u - x) * i / n, y + (v - y) * i / n) for i in range(n + 1)]
    Q = [(2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1])] + list(P) + [(2 * P[-1][0] - P[-2][0], 2 * P[-1][1] - P[-2][1])]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(n): t = k / n; o.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return o + [tuple(P[-1])]
def L(*p): return ('l', cr([tuple(q) for q in p]))                            # Strich, weich durch die Punkte
def K(*p): return ('k', [cr([a, b], 6) for a, b in zip(p, p[1:])])            # Strich mit echten Ecken
def H(*t): return ('k', [cr([tuple(q) for q in u]) for u in t])                 # gebogene Seiten, spitze Ecken (Horn)
def A(cx, cy, r, a0, a1, ry=None):                                            # Bogen in Grad, 0 = rechts, im Uhrzeigersinn
    n = max(8, int(abs(a1 - a0) / 12)); ry = ry or r; return ('l', [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)])
def R(cx, cy, r, ry=None): n = 30; ry = ry or r * 1.07; return ('r', [(cx + r * math.cos(2 * math.pi * i / n - 2), cy + ry * math.sin(2 * math.pi * i / n - 2)) for i in range(n)])
def P(cx, cy): return ('p', (cx, cy))                                         # Punkt
SPI = [(24 + (1.2 + 18.5 * t) * math.cos(-1.1 + t * 4.3 * math.pi), 24 + (1.2 + 18.5 * t) * math.sin(-1.1 + t * 4.3 * math.pi)) for t in [i / 60 for i in range(61)]]
Z = {
 'todo':      [L((6, 25), (12, 30), (17, 41), (27, 21), (43, 6))],                                            # Haken: abgehakt
 'akt':       [R(24, 9, 6.4), L((4, 15), (14, 24), (24, 25), (34, 22), (44, 11)), K((9, 45), (24, 26), (39, 45))],   # einer mit Schwung, Arme hoch
 'cockpit':   [L((3, 10), (45, 10)), L((10, 10), (10, 41)), L((24, 10), (24, 35)), L((38, 10), (38, 41))],    # drei Chats unter einem Dach
 'mail':      [L((4, 11), (44, 11)), K((7, 19), (24, 39), (41, 19))],                                         # die Klappe
 'prot':      [R(24, 17, 11), L((5, 41), (43, 41))],                                                          # Bild und Unterschrift
 'stat':      [R(13, 13, 6.6), R(35, 13, 6.6), R(13, 35, 6.6), R(35, 35, 6.6)],                               # alles auf einen Blick
 'auf':       [L((4, 17), (44, 17)), L((4, 32), (44, 32)), L((16, 4), (16, 44)), L((32, 4), (32, 44))],       # Aufgabe #41
 'chat':      [('l', [(6, 44), (10, 40), (12.5, 35)] + A(26, 21, 16.5, 141, 141 + 322, 16)[1])],              # ein Ring, der spricht
 'frag':      [L((12, 14), (16, 7), (25, 4), (34, 9), (33, 19), (25, 25), (23, 33)), P(23, 43)],              # Haken und Punkt
 'vor':       [R(24, 33, 8.5), L((24, 17), (24, 4)), L((11, 22), (3, 13)), L((37, 22), (45, 13))],            # Einfall
 'fb':        [R(11, 24, 7), A(9, 24, 21, -47, 47), A(9, 24, 34, -40, 40)],                                   # Stimme
 'rh':        [H([(3, 42), (11, 35), (14, 22)], [(14, 22), (17, 31), (19, 38)], [(19, 38), (33, 25), (39, 4)], [(39, 4), (40, 24), (45, 42)])],   # zwei Hörner in einem Zug
 'ls':        [L((39, 43), (43, 26), (34, 13), (18, 12)), R(10, 13, 7)],                                      # Haken zurück zum Ring
 'maker':     [L((6, 42), (24, 42), (37, 42), (43, 37.5), (37, 32.7), (24, 32), (12, 32), (6, 27.5), (12, 22.5), (24, 22), (37, 22), (43, 17), (37, 12), (24, 11.5), (7, 11.5))],   # eine Druckbahn, Lage auf Lage
 'drucker':   [K((13, 5), (24, 20), (35, 5)), L((10, 30), (38, 30)), L((3, 42), (45, 42))],                   # Düse über den Lagen
 'robot':     [L((4, 44), (26, 44)), L((15, 44), (17, 27)), R(18, 19, 7), L((25, 16), (40, 8), (44, 21))],    # Arm mit Gelenk
 'modellbau': [L((3, 42), (11, 20), (24, 8), (37, 20), (45, 42)), L((15, 42), (19, 30), (25, 25), (31, 30), (34, 42))],   # Höhenlinien
 'uni':       [K((3, 22), (24, 5), (45, 22)), R(24, 34, 9)],                                                  # einer unter dem Giebel
 'kpb':       [L((3, 8), (45, 8)), L((14, 8), (14, 45)), L((14, 32), (35, 8))],                               # Stütze, Träger, Strebe
 'lern':      [L((3, 41), (17, 39), (31, 27), (33, 11), (24, 4), (15, 11), (19, 29), (31, 40), (45, 39))],    # Schleife: nochmal
 'news':      [L((3, 9), (45, 9)), R(13, 31, 9), L((30, 25), (45, 25)), L((30, 38), (41, 38))],               # Schlagzeile, Bild, Text
 'bib':       [L((9, 5), (9, 38)), L((20, 11), (20, 38)), L((29, 9), (41, 37)), L((3, 44), (45, 44))],        # Bücher
 'karte':     [L((4, 43), (17, 43), (27, 38), (25, 30), (14, 26), (10, 18), (17, 12), (27, 12)), R(36, 12, 8)],   # Weg zum Ort
 'web':       [R(24, 25, 15), L((1, 25), (47, 25))],                                                          # sein Ball mit Bahn
 'shop':      [L((3, 6), (45, 6)), L((24, 6), (24, 20)), R(24, 33, 11.5)],                                      # etwas hängt zum Verkauf
 'posten':    [L((11, 3), (11, 45)), K((11, 6), (43, 16), (11, 27))],                                         # Fahne hissen
 'insta':     [P(9, 12), P(24, 12), P(39, 12), P(9, 33), R(24, 33, 8.5), P(39, 33)],                          # der Tag, der dran ist
 'social':    [P(5, 40), R(17, 33, 6.6), R(36, 22, 11)],                                                 # wird größer
 'geld':      [A(28, 24, 17, -46, -314), L((2, 19), (28, 19)), L((2, 29), (26, 29))],                         # Euro
 'prof':      [R(27, 18, 13), L((12, 6), (13, 46))],                                                          # das p
 'zeit':      [('l', SPI)],                                                                                   # Jahresring
 'screen':    [L((3, 26), (12, 13), (24, 9), (36, 13), (45, 26)), R(24, 31, 9)],                              # Lid und Auge
 'people':    [L((3, 9), (45, 9)), R(13, 31, 9.5), R(35, 31, 9.5)],                                           # zwei unter einem Dach
 'einst':     [L((3, 14), (23, 14)), R(31, 14, 7), L((39, 14), (45, 14)), L((3, 35), (8, 35)), R(16, 35, 7), L((24, 35), (45, 35))],   # Regler
 'out':       [A(21, 24, 17, -62, -298), L((21, 24), (45, 24)), K((36, 15), (45.5, 24), (37, 33))],           # aus dem Ring hinaus
}
def neig(p): x, y = p; return (x + SX * (y - 24), y + SY * (x - 24))
def rausch(rnd, amp, lam): k = [(amp * a, 2 * math.pi / (lam * f), rnd.random() * 6.283) for a, f in ((.75, 1), (.35, .43))]; return lambda s: sum(a * math.sin(w * s + p) for a, w, p in k)
def gleich(P, d):             # gleichmäßig abtasten, Enden bleiben
    n = max(2, round(sum(math.dist(a, b) for a, b in zip(P, P[1:])) / d)); g = sum(math.dist(a, b) for a, b in zip(P, P[1:])); o = [P[0]]; s = 0; ziel = g / n
    for a, b in zip(P, P[1:]):
        l = math.dist(a, b)
        while l and s + l >= ziel - 1e-9 and len(o) < n: t = (ziel - s) / l; o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); ziel += g / n
        s += l
    return o + [P[-1]]
def zitter(M, rnd, zu=False):
    q = rausch(rnd, .55, 21 if not zu else 15); s = 0; o = []; n = len(M)
    for i, p in enumerate(M):
        a, b = (M[i - 1], M[(i + 1) % n]) if zu else (M[max(0, i - 1)], M[min(n - 1, i + 1)]); k = math.dist(a, b) or 1
        if i: s += math.dist(M[i - 1], p)
        o.append((p[0] - (b[1] - a[1]) / k * q(s), p[1] + (b[0] - a[0]) / k * q(s)))
    return o
F = lambda v: ('%.1f' % v).rstrip('0').rstrip('.').replace('-0.', '-.') if abs(v) >= .05 else '0'
def kurz(s): return re.sub(r' (?=-)', '', re.sub(r'(?<![\d.])0\.', '.', s))
def offen(Q):                 # weicher Weg: Mittelpunkte als Stützpunkte
    if len(Q) < 3: return 'M%s %sL%s %s' % tuple(map(F, (*Q[0], *Q[-1])))
    m = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); o = 'M%s %s' % tuple(map(F, Q[0]))
    for i in range(1, len(Q) - 1): e = m(Q[i], Q[i + 1]) if i < len(Q) - 2 else Q[-1]; o += 'Q%s %s %s %s' % tuple(map(F, (*Q[i], *e)))
    return o
def zu(Q):
    m = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); s = m(Q[-1], Q[0]); o = 'M%s %s' % tuple(map(F, s))
    for i in range(len(Q)): o += 'Q%s %s %s %s' % tuple(map(F, (*Q[i], *m(Q[i], Q[(i + 1) % len(Q)]))))
    return o + 'Z'
def zeichen(name):
    rnd = random.Random('pof:' + name); o = ''; T = []
    for a, p in Z[name]:
        if a == 'p': T.append(('p', [neig(p)]))
        elif a == 'r': M = gleich([neig(q) for q in p] + [neig(p[0])], 5.2)[:-1]; T.append(('r', zitter(M, rnd, True)))
        elif a == 'k': Q = [[neig(q) for q in t] for t in p]; T.append(('k', [zitter(gleich(t, 8), rnd) for t in Q]))
        else: T.append(('l', zitter(gleich([neig(q) for q in p], 5.6), rnd)))
    # links bündig: jedes Zeichen beginnt an derselben Kante, senkrecht mittig
    alle = [q for a, p in T for q in (sum(p, []) if a == 'k' else p)]; x0, x1, y0, y1 = min(x for x, _ in alle), max(x for x, _ in alle), min(y for _, y in alle), max(y for _, y in alle); k = min(1, 43.2 / (x1 - x0), 43.2 / (y1 - y0)); v = lambda q: (2.4 + (q[0] - x0) * k, 24 + (q[1] - (y0 + y1) / 2) * k)
    for a, p in T:
        if a == 'p': x, y = v(p[0]); o += 'M%s %sa1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0' % (F(x - 1.1), F(y))
        elif a == 'r': o += zu([v(q) for q in p])
        elif a == 'k':
            w = [[v(q) for q in t] for t in p]
            for i in range(1, len(w)): w[i][0] = w[i - 1][-1]
            o += offen(w[0]) + ''.join(re.sub(r'^M[^QL]*', '', offen(t)) for t in w[1:])
        else: o += offen([v(q) for q in p])
    return kurz(o)
if __name__ == '__main__':
    import os; f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'index.html'); s = open(f, encoding='utf-8').read()
    neu = '/*ZEICHEN*/{' + ','.join(f"{k}:'{zeichen(k)}'" for k in Z) + '}/*ENDE*/'; s2, n = re.subn(r'/\*ZEICHEN\*/\{.*?\}/\*ENDE\*/', lambda _: neu, s, flags=re.S)
    if n != 1: sys.exit('Block ZEICHEN in index.html nicht gefunden')
    open(f, 'w', encoding='utf-8').write(s2); print(len(Z), 'Zeichen,', len(neu), 'Bytes')
