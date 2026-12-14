"""Setzt die Content-Security-Policy + Rahmenschutz in alle HTML-Seiten (idempotent). Aufruf im Repo: python3 tools/csp_einbauen.py"""
import glob, re, os
CSP = ("default-src 'self'; "
 "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; "
 "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; "
 "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net; "
 "img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; "
 "connect-src 'self' data: blob: http://127.0.0.1:* http://localhost:* https://bvsjsqdebwnfdqietxbd.supabase.co https://nominatim.openstreetmap.org https://de.wikipedia.org https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; "
 "worker-src 'self' blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'")
def tag(f, src):
    # Nur Seiten mit manifold-3d (Emscripten) brauchen unsafe-eval; alle anderen bleiben streng.
    c = CSP.replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'") if 'manifold' in src else CSP
    return '<!-- CSP --><meta http-equiv="Content-Security-Policy" content="' + c + '">'
BUST = '<!-- RAHMEN --><script>try{if(top!==self){var _o=top.location.origin}}catch(e){document.documentElement.innerHTML=""}</script>'
n = 0
for f in glob.glob('**/*.html', recursive=True):
    if f.startswith(('archiv/', 'tools/', 'node_modules/')): continue
    s = open(f, encoding='utf-8').read()
    if '<!-- CSP -->' in s: neu = re.sub(r'<!-- CSP --><meta[^>]*>', lambda m: tag(f, s), s, count=1)
    else:
        m = re.search(r'<head[^>]*>', s, re.I)
        if not m: print('kein <head>:', f); continue
        c = re.search(r'<meta[^>]+charset[^>]*>', s[:3000], re.I)  # charset muss in den ersten 1024 Bytes bleiben
        pos = c.end() if c else m.end()
        neu = s[:pos] + '\n' + tag(f, s) + '\n' + (BUST if '<!-- RAHMEN -->' not in s else '') + s[pos:]
    if neu != s: open(f, 'w', encoding='utf-8').write(neu); n += 1
print(n, 'Seiten')
