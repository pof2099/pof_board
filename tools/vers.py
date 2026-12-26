"""Version eines Bereichs erhöhen: python3 tools/vers.py <bereich> "Text"   (erhöht v, trägt oben ins Log ein, erhöht den sw.js-Cache, schreibt vorrat.json für „ohne Netz“ neu)"""
import re, sys, datetime, subprocess
k, text = sys.argv[1], sys.argv[2]
f = 'versions.js'; s = open(f, encoding='utf-8').read()
m = re.search(r"(\n %s:\{n:'[^']*',v:)(\d+)(,log:\[)" % re.escape(k), s)
if not m: sys.exit('Bereich nicht gefunden: ' + k)
v = int(m.group(2)) + 1; d = datetime.date.today().strftime('%m-%d')
ent = "['v%d','%s','%s']," % (v, d, text.replace("'", "’"))
s = s[:m.start()] + m.group(1) + str(v) + m.group(3) + ent + s[m.end():]
open(f, 'w', encoding='utf-8').write(s)
w = open('sw.js', encoding='utf-8').read()
w2 = re.sub(r"(const C=')([^']*?)(\d+)(')", lambda x: x.group(1) + x.group(2) + str(int(x.group(3)) + 1) + x.group(4), w, 1)
if w2 == w: print('sw.js: Cache-Name nicht erkannt, bitte von Hand erhöhen')
open('sw.js', 'w', encoding='utf-8').write(w2)
print(k, 'v%d' % v)
subprocess.run([sys.executable, 'tools/offline.py'])
