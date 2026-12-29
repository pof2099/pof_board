"""Zeichnungen für die Plakate in Aktivitäten („Extrem gut“): ein Motiv je Sache, mit dem Strich des pof-Logos (tools/zeichen.py), gezeichnet im 100er Raster.
Das Ergebnis ist ein SVG-Pfad im 48er Raster. Er gehört ins Feld „bild“ des Eintrags in aktivitaeten/liste, die Seite selbst kennt keine Motive.
Aufruf: python3 tools/plakat.py                 gibt {id: pfad} als JSON aus
        python3 tools/plakat.py bogen <datei>   legt alle Plakate als Bogen ab, zum Ansehen
Neues Motiv: höchstens sieben bis zwölf Striche, ein Ding, sofort zu erkennen, nichts Kleines (unter 6 Einheiten verschwindet)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zeichen as z
from zeichen import L, K, A, R, P
welle = lambda y, a, n, x0=2, x1=98, ph=0: L(*[(x0 + (x1 - x0) * i / (n * 4), y + a * math.sin(ph + i * math.pi / 2)) for i in range(n * 4 + 1)])
kasten = lambda x, y, b, h: K((x, y), (x + b, y), (x + b, y + h), (x, y + h), (x, y))
M = {
 'po022': [K((4, 98), (4, 56), (18, 56), (18, 38), (31, 38), (31, 98)), K((38, 98), (38, 32), (45, 32), (45, 14), (52, 2), (59, 14), (59, 32), (66, 32), (66, 98)), K((73, 98), (73, 48), (84, 48), (84, 62), (97, 62), (97, 98)), L((31, 70), (38, 66)), L((66, 60), (73, 57)), L((46, 48), (58, 48)), L((46, 62), (58, 62)), L((46, 76), (58, 76)), L((10, 70), (24, 70)), L((10, 84), (24, 84)), L((80, 76), (91, 76))],   # Metropolis
 'mu006': [L((26, 98), (26, 8)), L((38, 98), (38, 18)), L((26, 30), (38, 44)), L((38, 44), (26, 58)), L((26, 58), (38, 72)), L((38, 72), (26, 86)), L((4, 18), (98, 18)), L((32, 4), (90, 18)), L((32, 4), (8, 18)), L((78, 18), (78, 50)), K((78, 50), (64, 64), (92, 64), (78, 50)), kasten(60, 66, 36, 14)],   # BAU: Kran
 'mu001': [K((3, 32), (45, 32), (43, 68), (6, 68), (3, 31)), K((55, 32), (97, 32), (94, 68), (57, 68), (55, 31)), L((45, 40), (50, 36), (55, 40)), L((12, 60), (32, 40)), L((22, 62), (38, 46)), L((66, 40), (86, 40)), L((66, 50), (86, 50)), L((66, 60), (84, 60))],   # 3-D-Brille
 'be036': [welle(12, 3, 9), welle(30, 9, 5), welle(52, 13, 3), welle(76, 9, 5, ph=1.5), welle(94, 3, 9)],   # Töne
 'x28029': [L((1, 24), (99, 20)), L((8, 12), (92, 9)), L((8, 12), (8, 24)), L((92, 9), (92, 21)), L((15, 24), (15, 92)), L((85, 22), (85, 92)), L((1, 94), (99, 94)), R(50, 46, 7), L((50, 54), (50, 74)), L((50, 74), (42, 92)), L((50, 74), (59, 92)), L((36, 58), (50, 60), (66, 48))],   # Pavillon, einer drin
 'mu017': [R(24, 27, 21), L((24, 27), (24, 7)), L((24, 27), (8, 38)), L((24, 27), (41, 37)), R(78, 27, 16), L((78, 27), (78, 12)), L((78, 27), (66, 36)), L((78, 27), (91, 35)), L((44, 33), (52, 52), (40, 62), (30, 74), (46, 84), (60, 72), (56, 58), (70, 54), (84, 66), (74, 82), (88, 95))],   # Bandspulen, das Band fällt herunter
 'po013': [L((2, 98), (14, 92), (24, 74), (29, 52), (29, 28), (36, 10), (50, 4), (64, 10), (71, 28), (71, 52), (76, 74), (86, 92), (98, 98)), L((33, 24), (67, 24)), L((37, 38), (45, 36)), L((55, 36), (63, 38)), L((37, 52), (45, 50)), L((55, 50), (63, 52)), L((35, 66), (45, 64)), L((55, 64), (65, 66)), L((42, 97), (43, 82), (50, 77), (57, 82), (58, 97))],   # Einsteinturm
 'be015': [K((50, 26), (30, 17), (3, 20), (3, 80), (30, 77), (50, 88), (50, 26)), K((50, 26), (70, 17), (97, 20), (97, 80), (70, 77), (50, 88)), kasten(12, 34, 26, 26), R(25, 47, 6), kasten(62, 34, 25, 18), L((62, 63), (87, 62))],   # Fotobuch
 'be029': [L((40, 4), (35, 24), (40, 50)), L((40, 4), (52, 7)), L((62, 9), (63, 28), (57, 50)), L((62, 9), (74, 4)), welle(56, 5, 4), welle(72, 5, 4, ph=2.4), welle(88, 5, 4)],   # Beine über Wasser
 'x28278': [K((5, 90), (5, 34), (15, 34), (15, 90)), K((22, 90), (22, 18), (32, 18), (32, 90)), K((39, 90), (39, 4), (49, 4), (49, 90)), K((56, 90), (56, 14), (66, 14), (66, 90)), K((73, 90), (73, 28), (83, 28), (83, 90)), L((1, 92), (92, 92)), L((6, 74), (14, 70)), L((23, 74), (31, 70)), L((40, 74), (48, 70)), L((57, 74), (65, 70)), L((74, 74), (82, 70))],   # Orgel
}
try:
    from plakat_mehr import MEHR; M.update(MEHR)
except ImportError: pass
def alle(): z.Z = M; return {k: z.zeichen(k) for k in M}
if __name__ == '__main__':
    Q = alle()
    if sys.argv[1:2] == ['bogen']:
        F = [('#ffd21a', '#111'), ('#f2f2ef', '#0a0a0a'), ('#161616', '#f2f2ef')]
        h = '<meta charset=utf-8><style>body{margin:0;background:#0a0a0a;padding:20px;width:1500px;font:500 13px Helvetica;color:#999;display:flex;flex-wrap:wrap;gap:14px}div{width:196px;height:230px;position:relative;overflow:hidden;border-radius:3px}svg{position:absolute;left:12px;top:26px;width:172px;height:172px;fill:none;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;stroke:currentColor;overflow:visible}</style>'
        h += ''.join(f'<div style="background:{F[n % 3][0]};color:{F[n % 3][1]}"><svg viewBox="0 0 48 48"><path d="{v}"/></svg><span style="position:absolute;left:12px;bottom:8px">{k}</span></div>' for n, (k, v) in enumerate(Q.items()))
        open(sys.argv[2], 'w').write(h); print(len(Q), 'Motive,', max(len(v) for v in Q.values()), 'Zeichen das längste'); sys.exit()
    print(json.dumps(Q))
