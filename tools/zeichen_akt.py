"""Zeichen für Aktivitäten (Städte und Gruppen), mit demselben Strich wie tools/zeichen.py: Dach, Ring, Stiel, Haken des pof-Logos.
Aufruf: python3 tools/zeichen_akt.py          schreibt den Block ZEICHEN in aktivitaeten/index.html
        python3 tools/zeichen_akt.py bogen    <datei.html>   legt alle Zeichen auf einen Bogen, zum Ansehen"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zeichen as z
from zeichen import L, K, A, R, P
STADT = {
 'alle':         [R(10, 35, 6.2), R(25, 11, 6.2), R(39, 33, 6.2), L((13, 29), (21, 17)), L((29, 16), (36, 27)), L((17, 36), (32, 35))],   # Orte, verbunden
 'braunschweig': [L((3, 45), (45, 45)), L((14, 44), (14.6, 29)), L((33, 44), (33, 27)), L((15, 28), (24, 26), (34, 25)), R(13, 17, 5.2), R(13, 17, 10.4), L((34, 25), (42, 20), (39, 10), (45, 3))],   # der Löwe auf dem Sockel, mit Mähne
 'berlin':       [L((24, 1), (24, 13)), R(24, 19.5, 6.4), L((22, 26), (20, 45)), L((26.4, 26), (28.6, 45)), L((8, 45.5), (40, 45.5))],   # Fernsehturm
 'potsdam':      [L((5, 45), (13, 38), (16, 27), (16, 15), (20, 6), (28, 6), (32, 15), (32, 27), (35, 38), (43, 45)), L((17, 18), (31, 18)), L((17, 27), (31, 27)), L((15, 36), (33, 36))],   # Einsteinturm
 'muenchen':     [L((8, 45), (8, 19)), L((20, 45), (20, 19)), A(14, 17, 7, 178, 362, 8.5), L((14, 8), (14, 3)), L((28, 45), (28, 19)), L((40, 45), (40, 19)), A(34, 17, 7, 178, 362, 8.5), L((34, 8), (34, 3))],   # Frauenkirche
 'hannover':     [L((3, 45), (45, 45)), L((10, 44), (10, 21)), L((38, 44), (38, 21)), A(24, 21, 14, 178, 362, 14.5), L((10, 21), (38, 21)), L((19.5, 43), (19.5, 27)), L((28.5, 43), (28.5, 27))],   # Anzeiger-Hochhaus
 'reise':        [K((5, 15), (43, 15), (43, 43), (5, 43), (5, 14)), A(24, 14.5, 8, 180, 360, 9.5), L((5, 29), (43, 29)), L((24, 25), (24, 33))],   # Koffer
 'merk':         [L((30, 6), (15, 6), (5, 17), (6, 32), (18, 43), (33, 41), (43, 29), (41, 15), (31, 6), (20, 3)), P(24, 24)],   # Fettstift um das eine Bild
}
GRUPPE = {
 'bau':   [K((2, 21), (24, 4), (46, 21)), L((9, 22), (9, 45)), L((39, 22), (39, 45)), L((24, 24), (24, 45)), L((3, 45), (45, 45))],
 'kunst': [K((4, 7), (44, 7), (44, 41), (4, 41), (4, 6)), R(24, 24, 9)],
 'musik': [R(14, 37, 7.4), L((21.5, 36), (21.5, 4)), L((21.5, 4), (32, 9), (40, 17), (37, 28))],
 'film':  [R(9, 24, 6.4), L((15, 20), (45, 6)), L((15, 28), (45, 42)), L((45, 6), (45, 42))],
 'machen': [K((5, 17), (25, 3), (32, 13), (12, 27), (4.4, 16)), L((21, 20), (41, 46))],   # Hammer
 'raus':  [R(33, 13, 7), L((2, 43), (12, 27), (21, 33), (31, 25), (46, 43))],
 'spd':   [L((24, 15), (20, 13), (23, 9), (30, 11), (30, 19), (21, 21), (14, 15), (18, 6), (28, 3), (36, 10), (35, 20), (26, 26), (16, 24)), L((25, 27), (24, 46)), L((24, 39), (34, 31), (37, 37), (25, 43))],   # Rose
 'frei':  [K((4, 11), (44, 11), (44, 19), (39, 24), (44, 29), (44, 37), (4, 37), (4, 29), (9, 24), (4, 19), (4, 10)), R(24, 24, 6)],   # Karte, auf der eine Null steht
 'leute': [R(14, 15, 7.2), R(35, 18, 6), L((3, 45), (5, 33), (14, 28), (23, 33), (25, 45)), L((29, 33), (36, 30), (44, 34), (46, 45))],
}
RING = {'merkring': [L((33, 5), (17, 4), (5, 13), (4, 30), (15, 43), (33, 44), (45, 33), (44, 15), (31, 4), (18, 2))]}   # Schlinge um einen Tag
z.Z = dict(STADT, **GRUPPE, **RING)
ZAHL = r'-?(?:\d+\.?\d*|\.\d+)'
def mitte(d):                 # zeichen.py setzt alles links bündig; hier stehen die Zeichen über ihrem Namen, also in die Mitte rücken
    T = re.findall(r'[MQLZ]|a[^MQLZ]*|' + ZAHL, d); X = []; n = 0
    for t in T:
        if t in 'MQLZ' or t[0] == 'a': n = 0; continue
        if n % 2 == 0: X.append(float(t))
        n += 1
    dx = 24 - (min(X) + max(X)) / 2; o = ''; n = 0
    for t in T:
        if t in 'MQLZ' or t[0] == 'a': o += t; n = 0; continue
        v = z.F(float(t) + (dx if n % 2 == 0 else 0)); o += ('' if n == 0 else ' ') + v; n += 1
    return z.kurz(o)
def alle(): return {k: mitte(z.zeichen(k)) for k in z.Z}
if __name__ == '__main__':
    Q = alle()
    if sys.argv[1:2] == ['bogen']:
        h = '<meta charset=utf-8><style>body{margin:0;background:#0a0a0a;color:#f2f2ef;font:500 15px "Geist",Helvetica;padding:30px;width:1180px}div{display:inline-block;width:140px;margin:0 0 26px}svg{width:96px;height:96px;display:block;margin-bottom:8px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.k svg{width:30px;height:30px}</style>'
        h += ''.join(f'<div><svg viewBox="0 0 48 48"><path d="{v}"/></svg>{k}</div>' for k, v in Q.items()) + '<hr>' + ''.join(f'<div class=k><svg viewBox="0 0 48 48"><path d="{v}"/></svg>{k}</div>' for k, v in Q.items())
        open(sys.argv[2], 'w').write(h); sys.exit()
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'aktivitaeten', 'index.html'); s = open(f, encoding='utf-8').read()
    neu = '/*ZEICHEN*/{' + ','.join(f"{k}:'{v}'" for k, v in Q.items()) + '}/*ENDE*/'; s2, n = re.subn(r'/\*ZEICHEN\*/\{.*?\}/\*ENDE\*/', lambda _: neu, s, flags=re.S)
    if n != 1: sys.exit('Block ZEICHEN in aktivitaeten/index.html nicht gefunden')
    open(f, 'w', encoding='utf-8').write(s2); print(len(Q), 'Zeichen,', len(neu), 'Bytes')
