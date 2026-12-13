#!/usr/bin/env python3
"""Baut verlauf/verlauf.json aus der Git-Geschichte: je Tag Änderungen, Code-Zeilen, Arbeitszeit mit Claude
und eine grobe Schätzung, wie lange ein Mensch früher gebraucht hätte. Neu ausführen: python3 tools/verlauf.py"""
import subprocess, json, os, collections, datetime
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZEILEN_PRO_STUNDE = 25   # Annahme: fertiger Code inkl. Planen, Gestalten, Testen – grob, keine Messung
log = subprocess.run(['git', '-C', R, 'log', '--reverse', '--numstat', '--date=format:%Y-%m-%d %H:%M', '--pretty=@@%ad|%s'], capture_output=True, text=True).stdout
tage = collections.OrderedDict(); cur = None
for z in log.splitlines():
    if z.startswith('@@'):
        ad, msg = z[2:].split('|', 1); d, t = ad.split(' ')
        cur = {'t': t, 'msg': msg, 'z': 0}; tage.setdefault(d, []).append(cur)
    elif z.strip() and cur is not None:
        a = z.split('\t')
        if len(a) == 3 and a[0] != '-' and a[2].rsplit('.', 1)[-1] in ('html', 'js', 'ts', 'css', 'py', 'md', 'swift', 'sh', 'command'):
            cur['z'] += int(a[0])
out = []
for d, cs in tage.items():
    mins = [int(c['t'][:2]) * 60 + int(c['t'][3:]) for c in cs]
    arbeit = 0; start = prev = mins[0]
    for m in mins[1:]:
        if m - prev > 45: arbeit += prev - start + 20; start = m
        prev = m
    arbeit += prev - start + 20
    zeilen = sum(c['z'] for c in cs)
    bild = 'tage/%s.jpg' % d
    out.append({'tag': d, 'aenderungen': len(cs), 'zeilen': zeilen, 'mitClaudeStd': round(arbeit / 60, 1),
                'frueherStd': round(zeilen / ZEILEN_PRO_STUNDE), 'bild': bild if os.path.exists(os.path.join(R, 'verlauf', bild)) else None,
                'handy': ('tage/%s-handy.jpg' % d) if os.path.exists(os.path.join(R, 'verlauf', 'tage', '%s-handy.jpg' % d)) else None,
                'liste': [{'t': c['t'], 'msg': c['msg']} for c in cs if not c['msg'].lower().startswith(('cache v', 'initial commit', 'merge'))]})
json.dump({'stand': datetime.datetime.now().isoformat(timespec='minutes'), 'annahme': ZEILEN_PRO_STUNDE, 'tage': out}, open(os.path.join(R, 'verlauf', 'verlauf.json'), 'w'), ensure_ascii=False, indent=1)
print(sum(t['zeilen'] for t in out), 'Zeilen,', sum(t['mitClaudeStd'] for t in out), 'h mit Claude,', sum(t['frueherStd'] for t in out), 'h früher')
