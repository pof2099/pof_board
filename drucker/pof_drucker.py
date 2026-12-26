#!/usr/bin/env python3
"""pof Drucker-Brücke für den Bambu Lab X2D (LAN-Modus).

Läuft im Hintergrund auf dem Mac unter http://127.0.0.1:8788 und verbindet die pof App mit dem Drucker:
  App -> STL -> Projekt mit deinem Profil "pof Vase 0.20mm X2D" -> Bambu Studio slict -> Upload (FTPS) -> Druckstart (MQTT)
Der Drucker muss im selben Netz wie der Mac sein (z. B. beide im iPhone-Hotspot), mit "LAN-Modus" + "Entwicklermodus" an.
Zugangscode, IP und Seriennummer trägst du einmal auf http://127.0.0.1:8788/einrichten ein. Sie bleiben nur auf diesem Mac.
Nur Python-Standardbibliothek, nichts zu installieren."""
import json, os, sys, ssl, socket, struct, threading, time, zipfile, subprocess, ftplib, base64, re, io, traceback, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

VERSION = '2026.12.26'
PORT = 8788
WOLKE = 'https://bvsjsqdebwnfdqietxbd.supabase.co/functions/v1/drucker'
APIKEY = 'sb_publishable_Ni3cuJH-V8UmzQKZoGkfFw_9uvDAm-L'
UPDATE_URL = 'https://pof2099.github.io/pof_board/drucker/pof_drucker.py'
WOLKE_STAND = {'erlaubt': None, 'fehler': None, 'zeit': 0}
KAMERA = {'zeit': None, 'fehler': None}
HIER = os.path.dirname(os.path.abspath(__file__))
DATEN = os.path.expanduser('~/Library/Application Support/pof/drucker')
os.makedirs(DATEN, exist_ok=True)
CFG_PFAD = os.path.join(DATEN, 'drucker.json')
AUFTRAEGE = os.path.join(DATEN, 'auftraege')
os.makedirs(AUFTRAEGE, exist_ok=True)
LOG = os.path.join(DATEN, 'log.txt')
STUDIO = '/Applications/BambuStudio.app/Contents/MacOS/BambuStudio'
GEFUNDEN = {}          # per SSDP gefundene Drucker: serial -> {ip, name, modell, zeit}
JOB = {'id': None, 'stufe': 'frei', 'text': '', 'fehler': None, 'datei': None, 'zeit': 0}

def log(*a):
    s = time.strftime('%Y-%m-%d %H:%M:%S ') + ' '.join(str(x) for x in a)
    print(s, flush=True)
    try:
        with open(LOG, 'a') as f: f.write(s + '\n')
    except Exception: pass

def cfg():
    try:
        with open(CFG_PFAD) as f: return json.load(f)
    except Exception: return {}

def cfg_speichern(c):
    tmp = CFG_PFAD + '.tmp'
    with open(tmp, 'w') as f: json.dump(c, f, indent=1)
    os.chmod(tmp, 0o600); os.replace(tmp, CFG_PFAD)

# ---------------------------------------------------------------- Drucker im Netz finden (SSDP, UDP 2021)
def ssdp_lauschen():
    for port in (2021, 1990):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try: s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEPORT, 1)
            except Exception: pass
            s.bind(('', port))
            threading.Thread(target=_ssdp_loop, args=(s,), daemon=True).start()
        except Exception as e:
            log('SSDP', port, 'nicht möglich:', e)

def _ssdp_loop(s):
    while True:
        try:
            data, addr = s.recvfrom(4096)
            t = data.decode('utf-8', 'replace')
            if 'bambulab' not in t.lower(): continue
            h = {}
            for z in t.split('\r\n'):
                if ':' in z: k, v = z.split(':', 1); h[k.strip().lower()] = v.strip()
            ser = h.get('usn', '')
            if not ser: continue
            GEFUNDEN[ser] = {'ip': addr[0], 'gemeldet': h.get('location', ''), 'von': addr[0], 'port': s.getsockname()[1], 'name': h.get('devname.bambu.com', ''),
                             'modell': h.get('devmodel.bambu.com', ''), 'zeit': time.time()}
        except Exception:
            time.sleep(1)

# ---------------------------------------------------------------- MQTT (minimal, TLS, Port 8883)
def _vlen(n):
    out = b''
    while True:
        d = n % 128; n //= 128
        out += bytes([d | (128 if n else 0)])
        if not n: return out

def _str(s):
    b = s.encode(); return struct.pack('!H', len(b)) + b

class Mqtt:
    def __init__(self, ip, code, serial):
        self.serial = serial
        ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
        raw = socket.create_connection((ip, 8883), timeout=6)
        self.s = ctx.wrap_socket(raw, server_hostname=ip)
        var = _str('MQTT') + bytes([4, 0xC2]) + struct.pack('!H', 60)
        pay = _str('pof' + uuid.uuid4().hex[:8]) + _str('bblp') + _str(code)
        self.s.sendall(b'\x10' + _vlen(len(var + pay)) + var + pay)
        typ, body = self.lesen()
        if typ != 0x20 or len(body) < 2 or body[1] != 0:
            raise RuntimeError('Drucker lehnt ab (Code %s): %s' % (body[1] if len(body) > 1 else '?', {4: 'Zugangscode falsch', 5: 'nicht erlaubt – Entwicklermodus aus?'}.get(body[1] if len(body) > 1 else 0, 'Zugangscode oder Entwicklermodus prüfen')))
        top = 'device/%s/report' % serial
        sub = struct.pack('!H', 1) + _str(top) + b'\x00'
        self.s.sendall(b'\x82' + _vlen(len(sub)) + sub)

    def lesen(self):
        k = self.s.recv(1)
        if not k: raise RuntimeError('Verbindung zu')
        n, m = 0, 1
        while True:
            b = self.s.recv(1)[0]; n += (b & 127) * m; m *= 128
            if not b & 128: break
        body = b''
        while len(body) < n:
            c = self.s.recv(n - len(body))
            if not c: raise RuntimeError('Verbindung zu')
            body += c
        return k[0] & 0xF0, body

    def senden(self, obj):
        top = _str('device/%s/request' % self.serial)
        pay = json.dumps(obj).encode()
        self.s.sendall(b'\x30' + _vlen(len(top) + len(pay)) + top + pay)

    def bericht(self, sek=6):
        """Wartet auf einen Statusbericht mit 'print'-Daten."""
        self.senden({'pushing': {'sequence_id': '0', 'command': 'pushall'}})
        ende = time.time() + sek; st = {}
        self.s.settimeout(1.5)
        while time.time() < ende:
            try: typ, body = self.lesen()
            except socket.timeout: continue
            if typ != 0x30: continue
            tl = struct.unpack('!H', body[:2])[0]
            try: d = json.loads(body[2 + tl:])
            except Exception: continue
            p = d.get('print') or {}
            st.update({k: v for k, v in p.items() if not isinstance(v, (dict, list)) or k in ('hms', 'ams', 'device', 'vt_tray', 'upgrade_state')})
            if 'gcode_state' in st: return st
        return st

    def zu(self):
        try: self.s.sendall(b'\xe0\x00'); self.s.close()
        except Exception: pass

# ---------------------------------------------------------------- FTPS (implizit, Port 990)
class ImplizitFTPS(ftplib.FTP_TLS):
    def __init__(self, *a, **k):
        super().__init__(*a, **k); self._sock = None
    @property
    def sock(self): return self._sock
    @sock.setter
    def sock(self, v):
        if v is not None and not isinstance(v, ssl.SSLSocket):
            v = self.context.wrap_socket(v, server_hostname=self.host)
        self._sock = v
    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(conn, server_hostname=self.host, session=self.sock.session)
        return conn, size

def hochladen(ip, code, pfad, name):
    """Lädt die Datei per FTPS hoch, schließt die TLS-Verbindung sauber ab und prüft danach die Größe."""
    groesse = os.path.getsize(pfad)
    for versuch in (1, 2, 3):
        ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
        f = ImplizitFTPS(context=ctx, timeout=60)
        try:
            f.connect(ip, 990); f.login('bblp', code); f.prot_p(); f.voidcmd('TYPE I')
            conn = f.transfercmd('STOR ' + name)
            with open(pfad, 'rb') as d:
                while True:
                    b = d.read(65536)
                    if not b: break
                    conn.sendall(b)
            try:
                conn.settimeout(15); conn.unwrap()      # TLS sauber beenden, sonst meldet der Drucker 426
            except Exception as e: log('TLS-Abschluss:', e)
            conn.close()
            try: antwort = f.voidresp(); log('FTP:', antwort)
            except Exception as e: log('FTP Antwort:', e)
            try: dort = f.size(name)
            except Exception as e: dort = None; log('SIZE ging nicht:', e)
            try: f.quit()
            except Exception: pass
            if dort is None or int(dort) == groesse:
                log('Upload ok (%s Bytes, Versuch %d)' % (groesse, versuch)); return
            log('Upload unvollständig: %s von %s Bytes, Versuch %d' % (dort, groesse, versuch))
        except Exception as e:
            log('Upload-Fehler Versuch %d: %s' % (versuch, e))
            try: f.close()
            except Exception: pass
        time.sleep(3)
    raise RuntimeError('Datei kam nicht vollständig beim Drucker an')

# ---------------------------------------------------------------- STL -> 3MF-Projekt mit deinem X2D-Profil
def stl_lesen(b):
    if len(b) > 84 and 84 + struct.unpack('<I', b[80:84])[0] * 50 == len(b):
        n = struct.unpack('<I', b[80:84])[0]; tris = []
        for i in range(n):
            o = 84 + i * 50 + 12
            tris.append(struct.unpack('<9f', b[o:o + 36]))
        return tris
    tris, cur = [], []
    for z in b.decode('utf-8', 'replace').splitlines():
        z = z.strip()
        if z.startswith('vertex'):
            cur.extend(float(x) for x in z.split()[1:4])
            if len(cur) == 9: tris.append(tuple(cur)); cur = []
    return tris

def mesh_xml(tris, mitte=None):
    idx, V, F = {}, [], []
    for t in tris:
        f = []
        for k in range(3):
            p = (round(t[k * 3], 4), round(t[k * 3 + 1], 4), round(t[k * 3 + 2], 4))
            i = idx.get(p)
            if i is None: i = idx[p] = len(V); V.append(p)
            f.append(i)
        if f[0] != f[1] and f[1] != f[2] and f[0] != f[2]: F.append(f)
    xs = [v[0] for v in V]; ys = [v[1] for v in V]; zs = [v[2] for v in V]
    cx, cy, cz = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2
    if mitte: cx, cy, cz = mitte
    h = max(zs) - min(zs)
    out = io.StringIO()
    out.write('   <mesh>\n    <vertices>\n')
    for x, y, z in V: out.write('     <vertex x="%.4f" y="%.4f" z="%.4f"/>\n' % (x - cx, y - cy, z - cz))
    out.write('    </vertices>\n    <triangles>\n')
    for a, b, c in F: out.write('     <triangle v1="%d" v2="%d" v3="%d"/>\n' % (a, b, c))
    out.write('    </triangles>\n   </mesh>\n')
    return out.getvalue(), h, len(F), (max(xs) - min(xs), max(ys) - min(ys))

NS = 'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p"'

# Oberflächen-Optionen aus dem Maker Space (nur diese Schlüssel, nur wenn sie im X2D-Profil vorkommen)
OPT_ERLAUBT = {'layer_height', 'precise_outer_wall', 'wall_generator', 'wall_sequence', 'seam_position', 'seam_slope_type', 'ironing_type', 'ironing_pattern',
               'fuzzy_skin', 'fuzzy_skin_thickness', 'fuzzy_skin_point_distance', 'top_surface_pattern', 'bottom_surface_pattern', 'top_shell_layers',
               'outer_wall_speed', 'elefant_foot_compensation', 'wall_loops', 'sparse_infill_density'}
OPT_WERTE = {'wall_generator': {'classic', 'arachne'}, 'wall_sequence': {'inner wall/outer wall', 'outer wall/inner wall', 'inner-outer-inner wall'},
             'seam_position': {'aligned', 'nearest', 'back', 'random'}, 'seam_slope_type': {'none', 'external', 'all'},
             'ironing_type': {'no ironing', 'top', 'topmost', 'solid'}, 'ironing_pattern': {'zig-zag', 'concentric'},
             'fuzzy_skin': {'none', 'external', 'all', 'allwalls'},
             'top_surface_pattern': {'monotonic', 'monotonicline', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'},
             'bottom_surface_pattern': {'monotonic', 'rectilinear', 'alignedrectilinear', 'concentric', 'hilbertcurve', 'archimedeanchords', 'octagramspiral'},
             'precise_outer_wall': {'0', '1'}, 'sparse_infill_density': {'%d%%' % x for x in range(0, 101, 5)}}
OPT_ZAHL = {'layer_height': (0.06, 0.32), 'fuzzy_skin_thickness': (0.05, 0.6), 'fuzzy_skin_point_distance': (0.2, 2.0), 'top_shell_layers': (1, 12),
            'outer_wall_speed': (20, 300), 'elefant_foot_compensation': (0, 0.5), 'wall_loops': (1, 8)}

def opt_anwenden(einst, opt, modus):
    """Übernimmt geprüfte Oberflächen-Optionen in die Projekteinstellungen. Gibt die wirklich gesetzten Schlüssel zurück."""
    gesetzt = {}
    for k, v in (opt or {}).items():
        if k not in OPT_ERLAUBT or k not in einst: continue
        v = str(v)
        if k in OPT_WERTE and v not in OPT_WERTE[k]: continue
        if k in OPT_ZAHL:
            try: x = float(v)
            except Exception: continue
            lo, hi = OPT_ZAHL[k]
            if not (lo <= x <= hi): continue
        alt = einst[k]
        einst[k] = [v] * len(alt) if isinstance(alt, list) else v
        gesetzt[k] = v
    if 'layer_height' in gesetzt and modus != 'vase':
        pass
    return gesetzt

def projekt_bauen(teile, modus, filament, ziel, opt=None):
    """teile: [(name, stl_bytes, meta)] – meta: {'slot': 1..4, 'gruppe': 'x'}. Teile mit gleicher Gruppe werden EIN Objekt aus mehreren Farbteilen.
    Baut ein Bambu-Projekt (.3mf) mit den X2D-Einstellungen aus vorlagen/."""
    vp = os.path.join(HIER, 'vorlagen', 'x2d_einstellungen.config')
    if not os.path.exists(vp): vp = os.path.join(HIER, '..', 'vorlagen', 'x2d_einstellungen.config')
    with open(vp) as f: einst = json.load(f)
    if modus != 'vase':
        einst.update({'spiral_mode': '0', 'spiral_mode_smooth': '0', 'sparse_infill_density': '15%',
                      'top_shell_layers': '5', 'bottom_shell_layers': '3', 'wall_loops': '2', 'outer_wall_line_width': '0.42'})
    elif all(t[0].startswith('pof_lampe') for t in teile):
        einst['bottom_shell_layers'] = '0'   # Lampenschirm: eine Wand, unten offen
    JOB['opt_gesetzt'] = opt_anwenden(einst, opt, modus)
    # Objekte bilden: pro Gruppe eines, sonst je Teil eines
    objekte, ordnung = {}, []
    for i, t in enumerate(teile):
        name, stl = t[0], t[1]; meta = t[2] if len(t) > 2 and t[2] else {}
        g = meta.get('gruppe') or ('_einzel%d' % i)
        if g not in objekte: objekte[g] = []; ordnung.append(g)
        objekte[g].append((name, stl_lesen(stl), meta))
    # Farbe -> Extruder-Nummer (in Reihenfolge des ersten Auftretens); ein Teil ohne Slot nimmt den Standard
    extr, amsmap = {}, []
    def extruder_fuer(slot):
        slot = int(slot or 0) or None
        if slot not in extr:
            extr[slot] = len(extr) + 1; amsmap.append((slot - 1) if slot else None)
        return extr[slot]
    obj_files, res, build, ms, breiten, comp_id = {}, [], [], [], [], 0
    for gi, g in enumerate(ordnung):
        teilliste = objekte[g]
        alle = [v for (_, tris, _) in teilliste for v in tris]
        xs = [c for tr in alle for c in (tr[0], tr[3], tr[6])]; ys = [c for tr in alle for c in (tr[1], tr[4], tr[7])]; zs = [c for tr in alle for c in (tr[2], tr[5], tr[8])]
        mitte = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2)
        h = max(zs) - min(zs); bw = max(xs) - min(xs); bt = max(ys) - min(ys)
        wid = 100 + gi
        comps, parts = [], []
        for (name, tris, meta) in teilliste:
            comp_id += 1; oid = comp_id
            mx, _h, nf, _ = mesh_xml(tris, mitte)
            obj_files['3D/Objects/object_%d.model' % oid] = ('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" %s>\n'
                ' <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n  <object id="%d" p:UUID="%s" type="model">\n%s  </object>\n </resources>\n <build/>\n</model>\n'
                % (NS, oid, str(uuid.uuid4()), mx))
            comps.append('    <component p:path="/3D/Objects/object_%d.model" objectid="%d" p:UUID="%s" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>\n' % (oid, oid, str(uuid.uuid4())))
            nm = re.sub(r'[<>&"]', '', name)[:60] or 'pof'
            ex = extruder_fuer(meta.get('slot') if (meta or {}).get('slot') else None) if len(teilliste) > 1 or (meta or {}).get('slot') else extruder_fuer(None)
            parts.append((oid, nm, nf, ex))
        res.append('  <object id="%d" p:UUID="%s" type="model">\n   <components>\n%s   </components>\n  </object>\n' % (wid, str(uuid.uuid4()), ''.join(comps)))
        build.append((wid, h)); breiten.append(bw)
        onm = re.sub(r'[<>&"]', '', parts[0][1])[:60]
        pxml = ''.join('    <part id="%d" subtype="normal_part">\n      <metadata key="name" value="%s"/>\n      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>\n'
                       '      <metadata key="extruder" value="%d"/>\n'
                       '      <metadata key="source_file" value="%s.stl"/>\n      <metadata key="source_object_id" value="0"/>\n      <metadata key="source_volume_id" value="0"/>\n'
                       '      <metadata key="source_offset_x" value="0"/>\n      <metadata key="source_offset_y" value="0"/>\n      <metadata key="source_offset_z" value="%.4f"/>\n'
                       '    </part>\n' % (oid, nm, ex, nm, h / 2) for (oid, nm, nf, ex) in parts)
        ms.append('  <object id="%d">\n    <metadata key="name" value="%s"/>\n    <metadata key="extruder" value="%d"/>\n    <metadata face_count="%d"/>\n%s  </object>\n'
                  % (wid, onm, parts[0][3], sum(p[2] for p in parts), pxml))
    JOB['ams_map'] = amsmap; JOB['objekte'] = len(ordnung)   # ein Objekt liegt schon in der Bettmitte, dann nicht anordnen lassen
    # nebeneinander auf die Platte legen (Bambu Studio ordnet danach noch selbst an)
    gesamt = sum(breiten) + 8 * (len(breiten) - 1); x = 128 - gesamt / 2
    items, inst = [], []
    for (wid, h), bw in zip(build, breiten):
        cx = x + bw / 2; x += bw + 8
        items.append('  <item objectid="%d" p:UUID="%s" transform="1 0 0 0 1 0 0 0 1 %.3f 128 %.4f" printable="1"/>\n' % (wid, str(uuid.uuid4()), cx, h / 2))
        inst.append('    <model_instance>\n      <metadata key="object_id" value="%d"/>\n      <metadata key="instance_id" value="0"/>\n      <metadata key="identify_id" value="%d"/>\n    </model_instance>\n' % (wid, 300 + wid))
    haupt = ('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" %s>\n <metadata name="Application">BambuStudio-02.07.01.62</metadata>\n'
             ' <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n%s </resources>\n <build p:UUID="%s">\n%s </build>\n</model>\n'
             % (NS, ''.join(res), str(uuid.uuid4()), ''.join(items)))
    msc = ('<?xml version="1.0" encoding="UTF-8"?>\n<config>\n%s  <plate>\n    <metadata key="plater_id" value="1"/>\n    <metadata key="plater_name" value=""/>\n'
           '    <metadata key="locked" value="false"/>\n%s  </plate>\n</config>\n' % (''.join(ms), ''.join(inst)))
    rels = '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n' + \
           ''.join(' <Relationship Target="/%s" Id="rel-%d" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n' % (p, i + 1) for i, p in enumerate(obj_files)) + '</Relationships>\n'
    with zipfile.ZipFile(ziel, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n'
                   ' <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n'
                   ' <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n'
                   ' <Default Extension="png" ContentType="image/png"/>\n <Default Extension="gcode" ContentType="text/x.gcode"/>\n</Types>\n')
        z.writestr('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n'
                   ' <Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>\n')
        z.writestr('3D/3dmodel.model', haupt)
        z.writestr('3D/_rels/3dmodel.model.rels', rels)
        for p, t in obj_files.items(): z.writestr(p, t)
        z.writestr('Metadata/model_settings.config', msc)
        z.writestr('Metadata/project_settings.config', json.dumps(einst, indent=4))
    return ziel

def slicen(projekt, ziel):
    if not os.path.exists(STUDIO): raise RuntimeError('Bambu Studio nicht gefunden (/Applications/BambuStudio.app)')
    ordner = os.path.dirname(ziel)
    cmd = [STUDIO, '--slice', '0', '--arrange', '0' if JOB.get('objekte') == 1 and len(JOB.get('ams_map') or []) < 2 else '1', '--allow-newer-file', '--outputdir', ordner, '--export-3mf', os.path.basename(ziel), projekt]
    log('Slicen:', ' '.join(cmd))
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900, cwd=ordner)
    if r.returncode != 0 or not os.path.exists(ziel):
        # manche Versionen kennen --allow-newer-file nicht
        cmd = [STUDIO, '--slice', '0', '--arrange', '0' if JOB.get('objekte') == 1 and len(JOB.get('ams_map') or []) < 2 else '1', '--outputdir', ordner, '--export-3mf', os.path.basename(ziel), projekt]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=900, cwd=ordner)
    if not os.path.exists(ziel):
        log('Slicer-Ausgabe:', (r.stdout or '')[-1500:], (r.stderr or '')[-1500:])
        raise RuntimeError('Slicen hat nicht geklappt (Code %s)' % r.returncode)
    with zipfile.ZipFile(ziel) as z:
        if 'Metadata/plate_1.gcode' not in z.namelist(): raise RuntimeError('Kein G-Code im Ergebnis')
        info = z.read('Metadata/slice_info.config').decode('utf-8', 'replace') if 'Metadata/slice_info.config' in z.namelist() else ''
    pred = re.search(r'key="prediction" value="(\d+)"', info); gew = re.search(r'key="weight" value="([\d.]+)"', info)
    try:
        JOB['slice_details'] = {'filament': re.findall(r'<filament [^>]*>', info)[:4], 'nozzle': re.findall(r'<nozzle [^>]*>', info)[:2], 'warn': re.findall(r'<warning [^>]*>', info)[:6],
                                'maps': re.findall(r'key="filament_maps" value="([^"]*)"', info)[:1]}
    except Exception: pass
    return {'sekunden': int(pred.group(1)) if pred else None, 'gramm': float(gew.group(1)) if gew else None}

def druck_starten(c, name, url_art=0, md5=''):
    m = Mqtt(c['ip'], c['code'], c['serial'])
    try:
        url = ('ftp://%s' if url_art == 0 else 'file:///sdcard/%s') % name
        cmd = {'print': {'sequence_id': str(int(time.time()) % 100000), 'command': 'project_file', 'param': 'Metadata/plate_1.gcode',
                         'project_id': '0', 'profile_id': '0', 'task_id': '0', 'subtask_id': '0', 'subtask_name': name.replace('.gcode.3mf', ''),
                         'url': url, 'md5': md5, 'timelapse': False, 'bed_type': 'auto', 'bed_levelling': True, 'flow_cali': False,
                         'vibration_cali': False, 'layer_inspect': False, 'use_ams': bool(c.get('ams', True)),
                         'ams_mapping': [(m if m is not None else int(c.get('slot', 1)) - 1) for m in (JOB.get('ams_map') or [None])] if c.get('ams', True) else [],
                         'ams_mapping2': [{'ams_id': 0, 'slot_id': (m if m is not None else int(c.get('slot', 1)) - 1)} for m in (JOB.get('ams_map') or [None])] if c.get('ams', True) else []}}
        m.senden(cmd); log('Druckbefehl gesendet:', url)
        time.sleep(8)
        return m.bericht(8)
    finally:
        m.zu()

def auftrag(teile, modus, filament, name, slot=None, wolke_id=None, opt=None, trocken=False):
    JOB['wolke'] = wolke_id
    c = cfg()
    if slot: c['slot'] = int(slot)
    try:
        stufe(stufe='projekt', text='Projekt mit deinem X2D-Profil bauen …', fehler=None, zeit=time.time())
        stamm = re.sub(r'[^A-Za-z0-9_-]+', '_', name)[:40] or 'pof'
        stamm = time.strftime('%m%d_%H%M_') + stamm
        projekt = projekt_bauen(teile, modus, filament, os.path.join(AUFTRAEGE, stamm + '.3mf'), opt)
        stufe(stufe='slicen', text='Bambu Studio slict (1–3 Minuten) …')
        fertig = os.path.join(AUFTRAEGE, stamm + '.gcode.3mf')
        try:
            info = slicen(projekt, fertig)
        except Exception as e:
            log('Slicen im Hintergrund ging nicht:', e)
            subprocess.run(['open', '-a', 'BambuStudio', projekt])
            stufe(stufe='fertig', text='Automatisch slicen ging nicht. Das Projekt (mit deinem X2D-Profil) ist in Bambu Studio offen: dort „Slicen“ und „Drucken“.')
            return
        stufe(datei=fertig, info=info)
        if trocken:
            stufe(stufe='fertig', text='Probe-Slicen ok (nicht gedruckt): %s Min., %s g, Optionen: %s, Warnungen: %s' % (round((info.get('sekunden') or 0) / 60), info.get('gramm'), JOB.get('opt_gesetzt'), (JOB.get('slice_details') or {}).get('warn')))
            return
        if not (c.get('ip') and c.get('code') and c.get('serial')):
            subprocess.run(['open', '-a', 'BambuStudio', fertig])
            stufe(stufe='fertig', text='Druckfertig. Drucker ist noch nicht eingerichtet, deshalb in Bambu Studio geöffnet: dort auf „Drucken“.')
            return
        stufe(stufe='hochladen', text='An den Drucker schicken …')
        hochladen(c['ip'], c['code'], fertig, stamm + '.gcode.3mf')
        stufe(stufe='starten', text='Druck starten …')
        import hashlib
        with zipfile.ZipFile(fertig) as z:
            md5 = z.read('Metadata/plate_1.gcode.md5').decode().strip() if 'Metadata/plate_1.gcode.md5' in z.namelist() else hashlib.md5(z.read('Metadata/plate_1.gcode')).hexdigest().upper()
        st = druck_starten(c, stamm + '.gcode.3mf', 0, md5)
        if str(st.get('gcode_state', '')).upper() in ('IDLE', 'FINISH', 'FAILED', '') or st.get('print_error'):
            log('Start mit ftp:// nicht erkannt (%s), zweiter Versuch mit file:///sdcard/' % st.get('gcode_state'))
            st = druck_starten(c, stamm + '.gcode.3mf', 1, md5)
        z = str(st.get('gcode_state', '')).upper()
        if z in ('PREPARE', 'RUNNING', 'SLICING', 'PAUSE'):
            stufe(stufe='laeuft', text='Druck läuft ✓', status=st)
        else:
            subprocess.run(['open', '-a', 'BambuStudio', fertig])
            stufe(stufe='fertig', text='Hochgeladen, aber der Drucker hat nicht selbst gestartet (Status %s). In Bambu Studio geöffnet: dort „Drucken“.' % (z or '?'), status=st)
    except Exception as e:
        log('Fehler:', traceback.format_exc())
        stufe(stufe='fehler', fehler=str(e), text='Fehler: %s' % e)


def stufe(**kw):
    JOB.update(**kw)
    if JOB.get('wolke'):
        try: wolke('melden', {'id': JOB['wolke'], 'stufe': JOB.get('stufe'), 'text': JOB.get('text', ''), 'info': JOB.get('info')})
        except Exception as e: log('melden:', e)

def wolke(op, body=None, sek=40):
    c = cfg()
    r = subprocess.run(['curl', '-s', '-m', str(sek), '-X', 'POST', WOLKE + '?op=' + op, '-H', 'content-type: application/json',
                        '-H', 'x-drucker-token: ' + c['token'], '--data-binary', '@-'], input=json.dumps(body or {}).encode(), capture_output=True, timeout=sek + 5)
    return json.loads(r.stdout.decode() or '{}')

def laden(url, ziel):
    subprocess.run(['curl', '-s', '-f', '-m', '300', '-H', 'apikey: ' + APIKEY, '-o', ziel, url], check=True, timeout=320)
    with open(ziel, 'rb') as f: return f.read()

def befehl_senden(b):
    c = cfg(); m = Mqtt(c['ip'], c['code'], c['serial'])
    try:
        if b in ('pause', 'resume', 'stop'): m.senden({'print': {'sequence_id': '0', 'command': b, 'param': ''}})
        elif b in ('licht_an', 'licht_aus'):
            m.senden({'system': {'sequence_id': '0', 'command': 'ledctrl', 'led_node': 'chamber_light', 'led_mode': 'on' if b == 'licht_an' else 'off',
                                 'led_on_time': 500, 'led_off_time': 500, 'loop_times': 0, 'interval_time': 0}})
        log('Befehl:', b)
    finally: m.zu()

FELDER = ('gcode_state', 'mc_percent', 'mc_remaining_time', 'subtask_name', 'layer_num', 'total_layer_num', 'nozzle_temper', 'nozzle_target_temper',
          'bed_temper', 'bed_target_temper', 'chamber_temper', 'print_error', 'spd_lvl', 'wifi_signal', 'gcode_file')

def drucker_status():
    c = cfg()
    if not (c.get('ip') and c.get('code') and c.get('serial')): return {'online': False, 'grund': 'nicht eingerichtet'}
    try:
        m = Mqtt(c['ip'], c['code'], c['serial'])
        try: st = m.bericht(6)
        finally: m.zu()
        aus = {'online': True, 'druck': {k: st.get(k) for k in FELDER}, 'ip': c['ip'], 'hms': st.get('hms') or [], 'mc_print_error_code': st.get('mc_print_error_code'), 'fail_reason': st.get('fail_reason')}
        try:
            faecher = []
            for a in ((st.get('ams') or {}).get('ams') or []):
                for t in a.get('tray') or []:
                    faecher.append({'ams': a.get('id'), 'fach': int(t.get('id', 0)) + 1, 'typ': t.get('tray_type'), 'farbe': t.get('tray_color'), 'name': t.get('tray_sub_brands'), 'rest': t.get('remain')})
            aus['faecher'] = faecher; aus['aussen'] = {k: (st.get('vt_tray') or {}).get(k) for k in ('tray_type', 'tray_color')}
            aus['geraet'] = st.get('device')
        except Exception as e: aus['faecher_fehler'] = str(e)
        return aus
    except Exception as e:
        return {'online': False, 'grund': str(e)[:160], 'ip': c.get('ip')}


def ffmpeg_pfad():
    import shutil
    for p in (shutil.which('ffmpeg'), '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', os.path.join(DATEN, 'ffmpeg')):
        if p and os.path.exists(p): return p
    return None

FF_INSTALL = {'laeuft': False, 'versucht': 0}
def ffmpeg_besorgen():
    """Holt ffmpeg über Homebrew, falls es fehlt (einmal pro Stunde versuchen)."""
    if FF_INSTALL['laeuft'] or time.time() - FF_INSTALL['versucht'] < 3600: return
    brew = next((b for b in ('/opt/homebrew/bin/brew', '/usr/local/bin/brew') if os.path.exists(b)), None)
    FF_INSTALL['versucht'] = time.time()
    if not brew:
        KAMERA['fehler'] = 'Für die Kamera fehlt ffmpeg (und Homebrew ist nicht installiert).'; return
    def lauf():
        FF_INSTALL['laeuft'] = True; KAMERA['fehler'] = 'Kamera wird eingerichtet (ffmpeg wird installiert) …'
        try:
            r = subprocess.run([brew, 'install', 'ffmpeg'], capture_output=True, text=True, timeout=1800)
            log('brew install ffmpeg:', r.returncode, (r.stderr or '')[-400:])
            KAMERA['fehler'] = None if ffmpeg_pfad() else 'ffmpeg-Installation ging nicht.'
        finally: FF_INSTALL['laeuft'] = False
    threading.Thread(target=lauf, daemon=True).start()

def foto():
    """Ein Bild von der Druckerkamera (RTSPS Port 322) holen und in die Cloud legen."""
    c = cfg(); ff = ffmpeg_pfad()
    if not ff: ffmpeg_besorgen(); return False
    ziel = os.path.join(DATEN, 'kamera.jpg')
    url = 'rtsps://bblp:%s@%s:322/streaming/live/1' % (c['code'], c['ip'])
    try:
        r = subprocess.run([ff, '-hide_banner', '-loglevel', 'error', '-rtsp_transport', 'tcp', '-i', url, '-frames:v', '1', '-q:v', '4', '-y', ziel],
                           capture_output=True, text=True, timeout=30)
        if r.returncode != 0 or not os.path.exists(ziel):
            KAMERA['fehler'] = 'Kamera antwortet nicht (am Drucker „LAN-Liveview“ an?): ' + (r.stderr or '')[-160:].replace(c['code'], '***'); return False
        u = wolke('kamera_hoch')
        if not u.get('url'): KAMERA['fehler'] = 'Upload-Link fehlt'; return False
        subprocess.run(['curl', '-s', '-f', '-m', '60', '-X', 'PUT', '-H', 'apikey: ' + APIKEY, '-H', 'content-type: image/jpeg', '-H', 'x-upsert: true',
                        '--data-binary', '@' + ziel, u['url']], check=True, timeout=70)
        KAMERA.update(zeit=int(time.time() * 1000), fehler=None); return True
    except Exception as e:
        KAMERA['fehler'] = 'Kamera: ' + str(e)[:160].replace(c.get('code', '-'), '***'); return False


# ---------------------------------------------------------------- Mac-Sicherheitscheck (nur lesen, feste Befehle, keine Werte von Geheimnissen)
MUSTER = {'supabase_secret': r'sb_secret_[A-Za-z0-9_\-]{10,}', 'service_role_jwt': r'eyJ[A-Za-z0-9_\-]{20,}\.eyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}',
          'privater_schluessel': r'-----BEGIN [A-Z ]*PRIVATE KEY-----', 'stripe_live': r'sk_live_[A-Za-z0-9]{10,}', 'github_token': r'gh[pousr]_[A-Za-z0-9]{30,}',
          'zugangscode_wort': r'(?i)(access.?code|zugangscode|passwort|password)\s*[:=]\s*\S{6,}'}

def _run(cmd, t=15):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=t)
        return (r.stdout + r.stderr).strip()[:400]
    except Exception as e: return 'fehler: ' + str(e)[:80]

def sicherheitscheck():
    """Liest Einstellungen aus und sucht Dateinamen mit Geheimnissen. Ändert nichts außer Dateirechten der eigenen Brücken-Daten (chmod 600)."""
    out = {'zeit': int(time.time() * 1000), 'macos': _run(['sw_vers', '-productVersion'])}
    out['filevault'] = _run(['fdesetup', 'status']).split('\n')[0]
    fw = '/usr/libexec/ApplicationFirewall/socketfilterfw'
    out['firewall'] = _run([fw, '--getglobalstate']).split('\n')[0]
    out['tarnmodus'] = _run([fw, '--getstealthmode']).split('\n')[0]
    out['gatekeeper'] = _run(['spctl', '--status'])
    out['sip'] = _run(['csrutil', 'status'])
    out['auto_login'] = _run(['defaults', 'read', '/Library/Preferences/com.apple.loginwindow', 'autoLoginUser']) or 'aus'
    out['bildschirmsperre'] = {'askForPassword': _run(['defaults', 'read', 'com.apple.screensaver', 'askForPassword']), 'askForPasswordDelay': _run(['defaults', 'read', 'com.apple.screensaver', 'askForPasswordDelay'])}
    out['auto_updates'] = _run(['defaults', 'read', '/Library/Preferences/com.apple.SoftwareUpdate', 'AutomaticCheckEnabled'])
    # offene Ports (nur Prozessname und Port, von außen erreichbar = nicht 127.0.0.1)
    lst = _run(['lsof', '-nP', '-iTCP', '-sTCP:LISTEN'], 20)
    offen = []
    for z in lst.splitlines()[1:]:
        p = z.split()
        if len(p) >= 9 and not p[8].startswith(('127.0.0.1', '[::1]', 'localhost')): offen.append(p[0] + ' ' + p[8])
    out['offene_ports_extern'] = offen[:20]
    out['ssh_an'] = any(x.endswith(':22') for x in offen)
    # Rechte der Brücken-Daten
    try:
        os.chmod(DATEN, 0o700)
        for n in os.listdir(DATEN):
            pf = os.path.join(DATEN, n)
            if os.path.isfile(pf): os.chmod(pf, 0o600)
        out['bruecke_rechte'] = oct(os.stat(CFG_PFAD).st_mode & 0o777) if os.path.exists(CFG_PFAD) else 'keine'
    except Exception as e: out['bruecke_rechte'] = 'fehler: ' + str(e)[:60]
    # Geheimnis-Suche: nur Pfad + Art, nie der Wert
    funde = []; home = os.path.expanduser('~'); n_dat = 0
    for wurzel in ('Desktop', 'Downloads', 'Documents'):
        for d, ds, fs in os.walk(os.path.join(home, wurzel)):
            ds[:] = [x for x in ds if not x.startswith('.') and x not in ('node_modules', 'Library', '.git', 'venv')]
            for fn in fs:
                pf = os.path.join(d, fn)
                try:
                    if os.path.getsize(pf) > 400000 or not fn.lower().endswith(('.txt', '.md', '.py', '.js', '.json', '.env', '.html', '.ts', '.sh', '.csv', '.yml', '.yaml', '.cfg', '.ini', '.rtf', '.command')): continue
                    n_dat += 1
                    with open(pf, 'r', errors='ignore') as fh: t = fh.read()
                    for art, mu in MUSTER.items():
                        if re.search(mu, t): funde.append({'datei': pf.replace(home, '~'), 'art': art, 'rechte': oct(os.stat(pf).st_mode & 0o777)})
                except Exception: pass
            if n_dat > 6000: break
    out['geheimnis_funde'] = funde[:40]; out['geprueft_dateien'] = n_dat
    return out

def selbst_update():
    try:
        r = subprocess.run(['curl', '-s', '-f', '-m', '30', UPDATE_URL + '?t=%d' % time.time()], capture_output=True, timeout=40)
        neu = r.stdout.decode('utf-8')
        mv = re.search(r"^VERSION = '([^']+)'", neu, re.M)
        nr = lambda v: [int(x) for x in re.findall(r'\d+', v)]
        if not mv or nr(mv.group(1)) <= nr(VERSION): return
        # Nur eine vollständig geladene Datei einspielen: Eine halbe kann gültiges Python sein und würde die Brücke für immer abschalten
        if r.returncode != 0 or not neu.rstrip().endswith('.serve_forever()'): log('Update nur halb geladen, später nochmal'); return
        compile(neu, 'pof_drucker.py', 'exec')
        pfad = os.path.abspath(__file__); tmp = pfad + '.neu'
        with open(tmp, 'w') as f: f.write(neu)
        os.replace(tmp, pfad); log('Update auf', mv.group(1), '– starte neu')
        os._exit(0)
    except Exception as e:
        log('Update-Prüfung:', e)

def wolke_schleife():
    c = cfg()
    if not c.get('token'):
        import secrets
        c['token'] = secrets.token_hex(32); cfg_speichern(c)
    letzter_status, letztes_update, letzte_anmeldung = 0, 0, 0
    threading.Thread(target=lambda: (time.sleep(20), foto()), daemon=True).start()
    while True:
        try:
            if WOLKE_STAND['erlaubt'] is not True:
                if time.time() - letzte_anmeldung > 10:
                    letzte_anmeldung = time.time()
                    r = wolke('anmelden', {'name': socket.gethostname().replace('.local', '')})
                    WOLKE_STAND.update(erlaubt=bool(r.get('erlaubt')), fehler=r.get('fehler'), zeit=time.time())
                time.sleep(3); continue
            r = wolke('abholen')
            WOLKE_STAND.update(erlaubt=r.get('erlaubt', True), fehler=r.get('fehler'), zeit=time.time())
            for b in r.get('befehle') or []:
                if b == 'foto': threading.Thread(target=lambda: (foto(), wolke('melden', {'status': {**WOLKE_STAND.get('letzter', {}), 'kamera_zeit': KAMERA['zeit'], 'kamera_fehler': KAMERA['fehler']}})), daemon=True).start(); continue
                if b == 'update': letztes_update = 0; continue
                if b == 'ffmpeg': FF_INSTALL['versucht'] = 0; ffmpeg_besorgen(); continue
                if b == 'sicherheitscheck':
                    threading.Thread(target=lambda: wolke('melden', {'sicherheit': sicherheitscheck()}), daemon=True).start(); continue
                try: befehl_senden(b)
                except Exception as e: log('Befehl', b, 'ging nicht:', e)
                letzter_status = 0
            a = r.get('auftrag')
            if a and JOB['stufe'] not in ('projekt', 'slicen', 'hochladen', 'starten'):
                JOB.update(id=a['id'], wolke=a['id'], stufe='projekt', text='Lade Modell …', fehler=None, status=None, info=None)
                threading.Thread(target=foto, daemon=True).start()
                try:
                    teile = []
                    for i, t in enumerate(a.get('teile') or []):
                        teile.append((t.get('name') or 'teil', laden(t['url'], os.path.join(AUFTRAEGE, 'dl_%d.stl' % i)), {'slot': t.get('slot'), 'gruppe': t.get('gruppe')}))
                    threading.Thread(target=auftrag, args=(teile, a.get('modus', 'normal'), 1, a.get('name', 'pof'), a.get('slot'), a['id'], a.get('opt') or {}, bool(a.get('trocken'))), daemon=True).start()
                except Exception as e:
                    stufe(stufe='fehler', fehler=str(e), text='Modell konnte nicht geladen werden: %s' % e)
            laeuft = JOB['stufe'] in ('laeuft',) or str((WOLKE_STAND.get('druck') or {}).get('gcode_state', '')).upper() in ('RUNNING', 'PREPARE', 'PAUSE')
            if time.time() - letzter_status > (8 if laeuft else 40):
                letzter_status = time.time()
                st = drucker_status(); st['bruecke'] = VERSION; st['auftrag'] = {k: JOB.get(k) for k in ('id', 'stufe', 'text', 'info')}
                if laeuft and st.get('online') and (not KAMERA['zeit'] or time.time() * 1000 - KAMERA['zeit'] > 60e3): foto()
                st['kamera_zeit'] = KAMERA['zeit']; st['kamera_fehler'] = KAMERA['fehler']; st['ffmpeg'] = bool(ffmpeg_pfad())
                try:
                    with open(LOG) as f: st['log'] = [z.replace(cfg().get('code', '-'), '***')[:300] for z in f.read().splitlines()[-25:]]
                except Exception: pass
                st['letzter_slice'] = JOB.get('slice_details')
                WOLKE_STAND['letzter'] = st
                WOLKE_STAND['druck'] = st.get('druck')
                wolke('melden', {'status': st})
            if time.time() - letztes_update > 1800 and JOB['stufe'] not in ('projekt', 'slicen', 'hochladen', 'starten'):
                letztes_update = time.time(); selbst_update()
        except Exception as e:
            WOLKE_STAND.update(fehler=str(e)[:200]); log('Wolke:', e)
            time.sleep(10)
        time.sleep(4)

def status():
    c = cfg(); out = {'bruecke': 1, 'eingerichtet': bool(c.get('ip') and c.get('code') and c.get('serial')),
                     'studio': os.path.exists(STUDIO), 'gefunden': [{'serial': k, **v} for k, v in GEFUNDEN.items()],
                     'auftrag': {k: v for k, v in JOB.items() if k != 'datei'}, 'wolke': WOLKE_STAND.get('erlaubt'), 'version': VERSION}
    if out['eingerichtet']:
        out['drucker'] = {'ip': c['ip'], 'name': c.get('name', 'X2D')}
        try:
            m = Mqtt(c['ip'], c['code'], c['serial'])
            try: st = m.bericht(6)
            finally: m.zu()
            out['online'] = True
            out['druck'] = {k: st.get(k) for k in ('gcode_state', 'mc_percent', 'mc_remaining_time', 'subtask_name', 'layer_num', 'total_layer_num', 'nozzle_temper', 'bed_temper', 'chamber_temper', 'print_error')}
        except Exception as e:
            out['online'] = False; out['grund'] = str(e)
    return out

def _tcp(ip, port, t=2.5):
    a = time.time(); s = socket.socket(); s.settimeout(t)
    try:
        s.connect((ip, port)); return 'offen %dms' % ((time.time() - a) * 1000)
    except socket.timeout: return 'keine Antwort'
    except Exception as e: return 'abgelehnt (%s)' % e.__class__.__name__
    finally: s.close()

def netz_diagnose(ip=None):
    out = {'mac': '', 'gefunden': [{'serial': k, **v} for k, v in GEFUNDEN.items()]}
    try: out['mac'] = subprocess.run(['/sbin/ifconfig'], capture_output=True, text=True, timeout=5).stdout
    except Exception as e: out['mac'] = str(e)
    out['mac'] = '\n'.join(z.strip() for z in out['mac'].splitlines() if z.strip().startswith(('inet ', 'en', 'bridge', 'utun')) and 'inet6' not in z)[:2500]
    ziele = set([ip] if ip else [])
    ziele |= {v.get('ip') for v in GEFUNDEN.values()} | {v.get('von') for v in GEFUNDEN.values()} | {cfg().get('ip')}
    out['test'] = {z: {p: _tcp(z, p) for p in (8883, 990, 322)} for z in ziele if z}
    return out

SEITE = '''<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>pof Drucker einrichten</title>
<style>body{font:15px/1.45 -apple-system,system-ui,sans-serif;background:#0b0b0b;color:#eee;max-width:560px;margin:40px auto;padding:0 18px}h1{font-size:22px}label{display:block;margin:14px 0 4px;color:#aaa;font-size:13px}
input,select{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid #333;background:#151515;color:#fff;font:inherit}button{margin-top:18px;padding:12px 18px;border-radius:12px;border:0;background:#fff;color:#000;font:600 15px system-ui;cursor:pointer}
.k{background:#151515;border:1px solid #2a2a2a;border-radius:12px;padding:12px 14px;margin:14px 0;font-size:13.5px;color:#bbb}.ok{color:#7bd88f}.no{color:#ff8a7a}small{color:#888}</style>
<h1>pof · Drucker einrichten</h1>
<div class="k">Am X2D: <b>Einstellungen → Netzwerk</b> → <b>LAN-Modus</b> an → darunter <b>Entwicklermodus</b> an. Dort stehen auch IP, Zugangscode (8 Zeichen) und Seriennummer. Mac und Drucker müssen im selben WLAN sein (z. B. beide im iPhone-Hotspot).</div>
<div id="gef" class="k">Suche Drucker im Netz …</div>
<form id="f"><label>IP-Adresse des Druckers</label><input name="ip" placeholder="z. B. 172.20.10.4" required>
<label>Seriennummer</label><input name="serial" required><label>Zugangscode (nur hier auf dem Mac gespeichert)</label><input name="code" type="password" autocomplete="off" required>
<label>Wo steckt das Filament?</label><select name="ams"><option value="1">Im AMS</option><option value="0">Außen auf der Spulenhalterung</option></select>
<label>AMS-Fach</label><select name="slot"><option>1</option><option>2</option><option>3</option><option>4</option></select>
<button>Speichern und testen</button></form><p id="m"></p>
<script>
const f=document.getElementById('f'),m=document.getElementById('m');
fetch('/konfig').then(r=>r.json()).then(c=>{for(const k of['ip','serial'])if(c[k])f[k].value=c[k];if(c.ams!=null)f.ams.value=c.ams?'1':'0';if(c.slot)f.slot.value=c.slot;if(c.hat_code)f.code.placeholder='(gespeichert – leer lassen zum Behalten)',f.code.required=false});
async function such(){const s=await (await fetch('/status?schnell=1')).json();const g=s.gefunden||[];document.getElementById('gef').innerHTML=g.length?'Gefunden: '+g.map(d=>`<b>${d.name||d.modell||'Bambu'}</b> ${d.ip} <button type=button data-ip="${d.ip}" data-s="${d.serial}" style="margin:0 0 0 8px;padding:5px 10px">übernehmen</button>`).join('<br>'):'Noch kein Drucker im Netz gefunden. Ist er im selben WLAN?';
document.querySelectorAll('[data-ip]').forEach(b=>b.onclick=()=>{f.ip.value=b.dataset.ip;f.serial.value=b.dataset.s})}
such();setInterval(such,5000);
f.onsubmit=async e=>{e.preventDefault();m.textContent='Teste Verbindung …';const d=Object.fromEntries(new FormData(f));
const r=await (await fetch('/konfig',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})).json();
m.innerHTML=r.online?'<span class=ok>Drucker verbunden ✓ Status: '+((r.druck||{}).gcode_state||'bereit')+'.</span><br>'+(r.wolke?'<span class=ok>Mit deiner pof App verbunden ✓</span>':'<span class=no>Jetzt in der pof App im Tab „Drucker“ diesen Mac erlauben.</span>'):'<span class=no>Gespeichert, aber keine Verbindung: '+(r.grund||'?')+'</span><br><small>LAN-Modus und Entwicklermodus an? Gleiches WLAN? IP richtig?</small>'};
</script></html>'''

ERLAUBT = {'https://pof2099.github.io', 'http://127.0.0.1:%d' % PORT, 'http://localhost:%d' % PORT}

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _herkunft_ok(self):
        o = self.headers.get('Origin')
        return o is None or o in ERLAUBT
    def _kopf(self, code=200, typ='application/json'):
        self.send_response(code)
        self.send_header('Content-Type', typ)
        o = self.headers.get('Origin')
        if o in ERLAUBT: self.send_header('Access-Control-Allow-Origin', o); self.send_header('Vary', 'Origin')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
    def _json(self, obj, code=200):
        self._kopf(code); self.wfile.write(json.dumps(obj).encode())
    def do_OPTIONS(self): self._kopf(204)
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if not self._herkunft_ok(): self._json({'fehler': 'nicht erlaubt'}, 403); return
        if u.path in ('/', '/einrichten'):
            self._kopf(200, 'text/html; charset=utf-8'); self.wfile.write(SEITE.encode()); return
        if u.path == '/konfig':
            c = cfg(); self._json({'ip': c.get('ip'), 'serial': c.get('serial'), 'ams': c.get('ams', True), 'slot': c.get('slot', 1), 'hat_code': bool(c.get('code'))}); return
        if u.path == '/status':
            if q.get('schnell'):
                self._json({'bruecke': 1, 'eingerichtet': bool(cfg().get('code')), 'gefunden': [{'serial': k, **v} for k, v in GEFUNDEN.items()], 'auftrag': {k: v for k, v in JOB.items() if k != 'datei'}}); return
            self._json(status()); return
        if u.path == '/netz':
            self._json(netz_diagnose(q.get('ip', [None])[0])); return
        if u.path == '/auftrag':
            self._json({k: v for k, v in JOB.items() if k != 'datei'}); return
        if u.path == '/einrichten_oeffnen':
            subprocess.Popen(['open', 'http://127.0.0.1:%d/einrichten' % PORT]); self._json({'ok': 1}); return
        self._json({'fehler': 'unbekannt'}, 404)
    def do_POST(self):
        u = urlparse(self.path)
        if not self._herkunft_ok(): self._json({'fehler': 'nicht erlaubt'}, 403); return
        n = int(self.headers.get('Content-Length') or 0)
        if n > 400 * 1024 * 1024: self._json({'fehler': 'zu groß'}, 413); return
        body = self.rfile.read(n)
        if u.path == '/konfig':
            d = json.loads(body or b'{}'); c = cfg()
            for k in ('ip', 'serial'):
                if d.get(k): c[k] = d[k].strip()
            if d.get('code'): c['code'] = d['code'].strip()
            c['ams'] = str(d.get('ams', '1')) == '1'; c['slot'] = int(d.get('slot') or 1)
            cfg_speichern(c); log('Einrichtung gespeichert für', c.get('ip'))
            self._json(status()); return
        if u.path == '/drucken':
            if JOB['stufe'] in ('projekt', 'slicen', 'hochladen', 'starten'):
                self._json({'fehler': 'Es läuft schon ein Auftrag', 'auftrag': JOB}, 409); return
            d = json.loads(body)
            teile = [(t.get('name', 'teil'), base64.b64decode(t['stl'])) for t in d.get('teile', [])]
            if not teile: self._json({'fehler': 'keine Teile'}, 400); return
            JOB.update(id=uuid.uuid4().hex[:8], stufe='projekt', text='Auftrag angenommen', fehler=None, status=None, info=None)
            threading.Thread(target=auftrag, args=(teile, d.get('modus', 'normal'), int(d.get('filament', 1)), d.get('name', 'pof'), d.get('slot')), daemon=True).start()
            self._json({'ok': 1, 'id': JOB['id']}); return
        if u.path == '/stopp':
            c = cfg(); m = Mqtt(c['ip'], c['code'], c['serial'])
            try: m.senden({'print': {'sequence_id': '0', 'command': d if (d := json.loads(body or b'{}').get('befehl')) in ('pause', 'resume', 'stop') else 'pause'}})
            finally: m.zu()
            self._json({'ok': 1}); return
        self._json({'fehler': 'unbekannt'}, 404)

if __name__ == '__main__':
    ssdp_lauschen()
    threading.Thread(target=wolke_schleife, daemon=True).start()
    log('pof Drucker-Brücke läuft auf http://127.0.0.1:%d' % PORT)
    # Diese Zeile bleibt die letzte der Datei: selbst_update() erkennt daran, dass eine neue Fassung ganz geladen ist
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
