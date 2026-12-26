"""Mischt die vier Lichter eines Raumbilds und entwickelt es: python mischen.py <stamm> <art> <ziel.jpg|png> [KEY=wert …]"""
import os, sys
import cv2, numpy as np
from PIL import Image
ST, ART, ZIEL = sys.argv[1:4]; K = dict(x.split('=') for x in sys.argv[4:])
MISCH = {'hell':   dict(fenster=.72, sonne=.74, welt=.90, lampe=0., ev=0., warm=-.022),
         'warm':   dict(fenster=.84, sonne=.95, welt=.78, lampe=0., ev=.03, warm=-.006, gruen=.012),
         'dunkel': dict(fenster=.92, sonne=.9, welt=.66, lampe=0., ev=.12, warm=0.),
         'gutschein': dict(fenster=.62, sonne=.50, welt=.46, lampe=0., ev=0., warm=0.)}[ART]
Q = {'dunkel': 91, 'gutschein': 86}.get(ART, 88)
MISCH.update({k: float(v) for k, v in K.items() if k in MISCH})
Z = np.load(ST + '.npz'); L = {n: Z[n].astype(np.float32) for n in ('fenster', 'sonne', 'welt', 'lampe')}
h_, w_ = Z['index'].shape[:2]; f_ = w_ / 1600


def rausch(zelle, seed, sx=1., sy=1.):
    r = np.random.default_rng(seed); gh, gw = int(h_ / (zelle * f_ * sy)) + 4, int(w_ / (zelle * f_ * sx)) + 4
    M = np.float32([[1 / (zelle * f_ * sx), 0, 1], [0, 1 / (zelle * f_ * sy), 1]]); return cv2.warpAffine(r.standard_normal((gh, gw)).astype(np.float32), M, (w_, h_), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)


# Putz: Relief aus feinem Korn (3 bis 12 mm), beleuchtet von links oben. Streiflicht vom Fenster zeichnet es, das Raumlicht kaum.
KORN = float(K.get('korn', .008 if ART == 'gutschein' else .016)); hoehe = 1.0 * rausch(1.7, 11) * 1.7 + .8 * rausch(3.2, 12) * 3.2 + .5 * rausch(6.5, 13) * 6.5
rel = -(np.gradient(hoehe, axis=1) * .85 + np.gradient(hoehe, axis=0) * .5); rel /= rel.std(); rel = np.clip(rel, -2.6, 2.6)
wand = cv2.GaussianBlur((np.abs(Z['index'][..., :1].astype(np.float32) - 1) < .5).astype(np.float32), (0, 0), .7)[..., None] if KORN else 0
hart = (np.abs(Z['index'][..., :1].astype(np.float32) - 1) < .5).astype(np.float32); G = lambda x: cv2.GaussianBlur(x, (0, 0), 30 * f_).reshape(h_, w_, -1); Y = np.float32([.2126, .7152, .0722])
for n, a in (('fenster', 1.), ('sonne', 1.5), ('welt', .3), ('lampe', .6)):
    x = np.nan_to_num(L[n]); y = np.maximum((x * Y).sum(-1, keepdims=True), 1e-6); farb = G(x * hart) / np.maximum(G(y * hart), 1e-6)      # Farbton der Wand glätten: keine rötlichen und grünlichen Flecken aus dem Entrauscher
    x = x * (1 - hart) + y * farb * hart; L[n] = x * (1 + KORN * a * rel[..., None] * wand)
c = sum(np.nan_to_num(L[n]) * MISCH[n] for n in L)
if 'zeig' in K:
    for n in L: print(n, [round(float(np.median(L[n][int(y * c.shape[0]), int(x * c.shape[1])])), 3) for x, y in ((.1, .3), (.5, .3), (.9, .3), (.5, .8), (.05, .96))])
c = c * 2 ** MISCH['ev'] * np.float32([1 + MISCH['warm'], 1 + MISCH.get('gruen', 0.), 1 - MISCH['warm']])


def kurve(x, weiss=float(K.get('weiss', 2.6)), a=float(K.get('schulter', .72))):
    """gerade bis a, darüber weiche Schulter bis 1 bei x = weiss; Farbton bleibt (Kurve auf die hellste Komponente, etwas Entsättigung oben)"""
    m = np.maximum(x.max(-1, keepdims=True), 1e-6); s = (1 - a); t = np.clip((m - a) / (weiss - a), 0, 1); y = np.where(m <= a, m, a + s * (1 - (1 - t) ** ((weiss - a) / s)))
    z = x * (y / m); e = np.clip((m - a) / (weiss - a), 0, 1) * .5; return z * (1 - e) + z.max(-1, keepdims=True) * e


c = kurve(np.clip(c, 0, None)); s = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
k = float(K.get('kontrast', 0)); s = s + k * (s - .5) * s * (1 - s) * 4 if k else s
sch = float(K.get('scharf', .35)); s = s + sch * (s - cv2.GaussianBlur(s, (0, 0), .9 * f_)) if sch else s
out = (s * 255 + np.random.default_rng(3).uniform(-.8, .8, s.shape)).clip(0, 255).round().astype(np.uint8); im = Image.fromarray(out)
if ZIEL.endswith('.jpg'):                                                                              # Farbe feiner gerastert als Helligkeit: sonst Farbstufen auf der glatten Wand
    import io
    t = lambda q: (lambda b: (im.resize((64, 64)).save(b, 'JPEG', quality=q), b.seek(0), Image.open(b).quantization)[2])(io.BytesIO()); im.save(ZIEL, qtables=[t(int(K.get('q', Q)))[0], t(int(K.get('qf', 95)))[1]], optimize=True, progressive=True, subsampling=int(K.get('sub', 2)))
else: im.save(ZIEL)
print(ZIEL, im.size, os.path.getsize(ZIEL) // 1000, 'KB')
