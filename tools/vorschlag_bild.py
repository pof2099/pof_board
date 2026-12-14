#!/usr/bin/env python3
"""Skizzen-Bilder für Vorschläge: python3 tools/vorschlag_bild.py daten.json
daten.json = [{"id":"v364","bereich":"Maker Space","titel":"…","zeilen":["…","…","…"],"knopf":"…","punkte":[0,1,0]}]
Schreibt vorschlaege/bilder/<id>.jpg (800x500, dunkle Karte wie die vorhandenen)."""
import json, sys, os, html
from playwright.sync_api import sync_playwright
HIER = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HIER, '..', 'vorschlaege', 'bilder')
CSS = """*{box-sizing:border-box}body{margin:0;width:800px;height:500px;background:#0b0b0b;font:16px/1.4 Inter,-apple-system,system-ui,sans-serif;color:#ededed;display:flex;align-items:center;justify-content:center}
.k{width:700px;height:420px;border:1px solid #2a2a2a;border-radius:26px;background:#141414;padding:26px 22px;position:relative}
.b{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8a;margin:0 0 4px 0}.t{font-size:26px;font-weight:650;letter-spacing:-.02em;margin:0 0 14px}
.z{border:1px solid #2a2a2a;border-radius:14px;background:#101010;padding:12px 16px;margin:0 0 9px;display:flex;justify-content:space-between;align-items:center;font-weight:550;font-size:16px}
.p{width:14px;height:14px;border-radius:50%;background:#444;flex:none}.p.g{background:#3fd68a}.p.y{background:#f3b544}.p.r{background:#ff5a5f}.p.a{background:#d2462f}
.f{position:absolute;left:22px;bottom:22px;display:flex;align-items:center;gap:14px}.kn{background:#fff;color:#000;border-radius:99px;padding:10px 18px;font-weight:600}.h{color:#8a8a8a;font-size:14px}
.v{position:absolute;right:24px;top:20px;color:#6e6e6e;font-size:13px}"""
def karte(d):
    zs = ''.join('<div class="z"><span>%s</span><span class="p %s"></span></div>' % (html.escape(z), ['', 'g', 'y', 'r', 'a'][(d.get('punkte') or [0]*9)[i] if i < len(d.get('punkte') or []) else 0]) for i, z in enumerate(d['zeilen']))
    return '<style>%s</style><div class="k"><div class="v">Vorschlag · %s</div><p class="b">%s</p><h1 class="t">%s</h1>%s<div class="f"><span class="kn">%s</span><span class="h">Vorschlag – nur eine Skizze</span></div></div>' % (CSS, html.escape(d['bereich']), html.escape(d['bereich']), html.escape(d['titel']), zs, html.escape(d.get('knopf', 'Ansehen')))
def main(p):
    L = json.load(open(p, encoding='utf-8')); os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 800, 'height': 500})
        for d in L:
            pg.set_content(karte(d)); pg.screenshot(path=os.path.join(OUT, d['id'] + '.jpg'), type='jpeg', quality=85); print(d['id'])
        b.close()
if __name__ == '__main__': main(sys.argv[1])
