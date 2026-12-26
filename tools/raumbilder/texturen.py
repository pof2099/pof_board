"""Holz für die Raumbilder, gerechnet statt geladen: Jedes Brett ist ein Schnitt durch einen gedachten Stamm (Abstand zur Achse = Jahresringe).
Dazu die Vorderseite der Gutschein-Karte mit einem Foto von pof, ganz und unverändert.
python texturen.py <ausgabeordner> <foto.jpg>   ->  front_*.png, deck_*.png, boden_*.png, dielen.json, karte.png"""
import os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
AUS, FOTO = sys.argv[1:3]; os.makedirs(AUS, exist_ok=True)


def rausch(h, w, zv, zu, seed, okt=1, p=.5):
    """weiches Rauschen (Streuung 1): zv × zu Zellen, bikubisch vergrößert"""
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); a, s = 1., 0.
    for o in range(okt):
        gv, gu = max(1, int(round(zv * 2 ** o))), max(1, int(round(zu * 2 ** o)))
        g = r.standard_normal((min(gv, h) + 3, min(gu, w) + 3)).astype(np.float32)
        M = np.float32([[(g.shape[1] - 3) / w, 0, 1.], [0, (g.shape[0] - 3) / h, 1.]])
        out += a * cv2.warpAffine(g, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT); s += a * a; a *= p
    return out / np.sqrt(s)


def brett(L, B, px, seed, schnitt='rift', ring=.0026, pore=1., welle=1., band=1.):
    """Ein Brett: L lang (waagerecht), B breit. Gibt (m, ton): m 0..1 Zeichnung (1 = dunkle Pore), ton = Grundton des Brettes."""
    r = np.random.default_rng(seed); w, h = int(round(L * px)), int(round(B * px))
    u = (np.arange(w, dtype=np.float32) + .5)[None] / px; v = ((np.arange(h, dtype=np.float32) + .5) / px - B / 2)[:, None]
    if schnitt == 'fladen': s0, t0 = r.uniform(-.25, .25) * B, r.uniform(.028, .055)
    else: s0, t0 = r.choice([-1, 1]) * r.uniform(.16, .26), r.uniform(.02, .06)
    lang = lambda sd, je, a: a * rausch(1, w, 1, max(1, L * je), sd)          # langsames Schwanken der Achse entlang des Brettes
    s = s0 + lang(seed + 1, .9, .010 * welle) + lang(seed + 2, 4, .0011 * welle); t = t0 + r.uniform(-.012, .012) * (u - L / 2) + lang(seed + 3, 1.1, .012 * welle)
    R = np.sqrt((v - s) ** 2 + t ** 2) + .00045 * welle * rausch(h, w, B * 45, L * 3, seed + 4, 2) + .00016 * rausch(h, w, B * 260, L * 9, seed + 5)
    br = ring * np.exp(.33 * r.standard_normal(400)) * (1 + .35 * np.sin(np.arange(400) / 9. + r.uniform(0, 6)))     # Ringe verschieden breit, in Gruppen
    g = np.concatenate([[0], np.cumsum(br)]); ph = np.interp(R, g, np.arange(401)).astype(np.float32); k = np.clip(ph.astype(int), 0, 399); f = ph - k
    ton_ring = r.standard_normal(400).astype(np.float32)[k]
    frueh = np.clip(1 - f / .42, 0, 1) ** .8 * np.clip(f / .05, 0, 1)            # Frühholz: grobe Poren am Anfang des Rings
    st = rausch(h, w, B / .0009, L / .034, seed + 6); st2 = rausch(h, w, B / .0008, L / .13, seed + 7); fein = rausch(h, w, B / .0011, L / .30, seed + 8)
    poren = np.clip(.5 + .55 * st + .45 * st2, 0, 1.4)
    m = pore * (.62 * frueh * poren + .09 * np.clip(st - .55, 0, 1.5)) + .085 * band * ton_ring + .075 * fein + .10 * f * (1 - frueh)
    m += .07 * band * rausch(h, w, B * 7, L * 1.6, seed + 9, 2) + (.10 * (band - 1) * np.clip(rausch(h, w, B * 22, L * .8, seed + 10), -1, 2) if band > 1 else 0)                         # ruhige Bänder längs, keine Flecken
    return m.astype(np.float32), float(r.standard_normal())


def lin(c): c = np.asarray(c, np.float32) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def farbe(m, ton, hell, dunkel, streu=.03, rot=0.):
    a, b = lin(hell), lin(dunkel); x = np.clip(m, 0, 1)[..., None]
    c = a * (1 - x) + b * x; c = c * np.exp(streu * ton) * np.exp(np.float32([1, .35, -.4]) * rot)
    return c


def speichern(n, c): cv2.imwrite(os.path.join(AUS, n), (srgb(c)[..., ::-1] * 255 + np.random.default_rng(1).uniform(-.5, .5, c.shape) + .5).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 3])


def furnier(L, B, blatt, px, seed, hell, dunkel, **kw):
    """Furnier aus liegenden Blättern, jedes etwas anders im Ton, Fuge kaum sichtbar"""
    out = []; y = 0; i = 0; r = np.random.default_rng(seed)
    while y < B - 1e-6:
        b = min(blatt * r.uniform(.9, 1.1), B - y); b = B - y if B - y - b < .04 else b
        m, t = brett(L, b, px, seed + 31 * i, 'rift', **kw); out.append(farbe(m, t, hell, dunkel, .022)); y += b; i += 1
    c = np.concatenate(out, 0); return cv2.resize(c, (int(L * px), int(round(B * px))), interpolation=cv2.INTER_AREA)


def boden(px, seed, hell, dunkel, X=3.6, Y=1.8, breit=.142, streu=.06, rot=.007, **kw):
    """Dielen laufen auf den Betrachter zu (Y). Gibt Farbe und die Liste der Dielen (x0, x1, Stoß y) für die Geometrie."""
    H, W = int(Y * px), int(X * px); c = np.zeros((H, W, 3), np.float32); r = np.random.default_rng(seed); L = []; n = int(np.ceil(X / breit)); alt = -9
    for i in range(n):
        x0, x1 = i * breit, min(X, (i + 1) * breit)
        stoss = r.uniform(.08, Y - .1) if r.random() < .42 else -1.                     # manche Dielen haben im Bild einen Stoß
        if stoss > 0 and abs(stoss - alt) < .18: stoss = (stoss + .55) % (Y - .1)
        alt = stoss if stoss > 0 else alt
        teile = [(0., Y)] if stoss < 0 else [(0., stoss), (stoss, Y)]
        for j, (a, b) in enumerate(teile):
            m, t = brett(b - a + .02, breit + .003, px, seed + 97 * i + 13 * j, 'fladen' if r.random() < .38 else 'rift', **kw)
            f = farbe(m, t, hell, dunkel, streu, rot * float(r.standard_normal())).transpose(1, 0, 2)
            xa, xb, ya, yb = int(round(x0 * px)), min(W, int(round((i + 1) * breit * px))), int(round(a * px)), min(H, int(round(b * px)))
            c[ya:yb, xa:xb] = f[:yb - ya, :xb - xa]
        L.append((x0, x1, stoss))
    return c, L


def karte(foto, ziel, mm=12):
    """Ein kleiner Abzug mit Rand, 150 × 120 mm, mm Pixel je Millimeter"""
    B, H = 150 * mm, 120 * mm; im = Image.new('RGB', (B, H), (250, 249, 246)); d = ImageDraw.Draw(im); f = Image.open(foto).convert('RGB'); w = 134 * mm; h = round(w * f.height / f.width); im.paste(f.resize((w, h), Image.LANCZOS), (8 * mm, 8 * mm))
    T = lambda g: ImageFont.truetype('/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf', round(g * mm)); y = 8 * mm + h + (H - 8 * mm - h) * .625
    d.text((8 * mm - 4, y), 'gutschein', font=T(13.5), fill=(216, 58, 42), anchor='ls')
    f2, tinte, x = T(8.2), (28, 28, 27), B - 8 * mm                                                     # Punkt und Euro-Zeichen fehlen in der Schrift: Punkte gezeichnet, „euro“ ausgeschrieben
    for w_ in ('100 euro', None, '50', None, '25'):
        if w_ is None: x -= 2.6 * mm; r = .52 * mm; d.ellipse((x - 2 * r, y - 2.95 * mm - r, x, y - 2.95 * mm + r), fill=tinte); x -= 2 * r + 2.6 * mm; continue
        d.text((x, y), w_, font=f2, fill=tinte, anchor='rs'); x -= d.textlength(w_, font=f2)
    im.save(ziel)


if __name__ == '__main__':
    import json
    S = {'hell':   dict(front=((229, 214, 191), (182, 158, 127)), boden=((217, 202, 179), (164, 140, 111)), ring=.0026),
         'warm':   dict(front=((133, 92, 64), (58, 37, 26)),      boden=((190, 152, 110), (126, 88, 56)),  ring=.0036, pore=.72, band=1.7),
         'dunkel': dict(front=((52, 46, 42), (20, 18, 17)),       boden=((118, 88, 64), (62, 43, 31)),     ring=.0026)}
    D = {}
    for i, (n, s) in enumerate(S.items()):
        speichern(f'front_{n}.png', furnier(1.84, .50, .17, 1500, 100 + 1000 * i, *s['front'], ring=s['ring'], pore=s.get('pore', 1.), band=s.get('band', 1.)))
        speichern(f'deck_{n}.png', furnier(1.84, .46, .23, 1500, 500 + 1000 * i, *s['front'], ring=s['ring'], pore=s.get('pore', 1.), band=s.get('band', 1.)))
        c, L = boden(1200, 700 + 1000 * i, *s['boden']); speichern(f'boden_{n}.png', c); D[n] = L
    json.dump(D, open(os.path.join(AUS, 'dielen.json'), 'w'))
    karte(FOTO, os.path.join(AUS, 'karte.png'))
