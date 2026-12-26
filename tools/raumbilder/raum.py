"""Raumbilder für „An der Wand“ im Shop: blender -b --factory-startup -P raum.py -- hell|warm|dunkel <ausgabe-stamm>   (oder bauen.sh)
Maßstab: Wand (y = 0) genau 500 Pixel je Meter bei 1600 × 1200, sichtbar 3,2 × 2,4 m, Oberkante 2,2 m. Kamera auf 1,45 m, das ist die Mitte des Prints:
Alle Fluchtlinien (Dielen, Sideboard) laufen auf das Foto zu. Im Bereich der Prints (±0,55 m, 0,90 bis 2,00 m) steht nichts und liegt kein Fensterschatten."""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector, Matrix
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from gemeinsam import E, lin, licht, netz, neu, nur_schatten, rechnen, welt
ART, AUS = sys.argv[sys.argv.index('--') + 1:][:2]; TEX = E('TEX', HIER + '/tex')
WOHNEN = E('WOHNEN', os.path.expanduser('~/Desktop/Claude/1_Architektur/Staffage/Shop/07_Wohnen/export/obj'))                       # nur lesen
D, HK = 6.5, 1.45                                                                                    # Kamera: Abstand zur Wand, Höhe
STIL = {
    'hell':   dict(wand=(236, 236, 233), sockel=(241, 241, 239), metall=(38, 37, 36), schirm=(238, 235, 228), glanz=.42, himmel=(.97, .985, 1), sonne=(1, .955, .87),
                   buch=[(190, 189, 184), (238, 237, 233), (160, 112, 98), (92, 98, 102)]),
    'warm':   dict(wand=(228, 221, 207), sockel=(236, 230, 220), metall=(44, 38, 33), schirm=(240, 226, 200), glanz=.36, himmel=(1, .985, .965), sonne=(1, .92, .81),
                   buch=[(116, 104, 90), (228, 219, 204), (146, 90, 70), (200, 180, 148)]),
    'dunkel': dict(wand=(80, 92, 84), sockel=(78, 90, 82), metall=(30, 29, 28), schirm=(214, 204, 186), glanz=.38, himmel=(.98, .99, 1), sonne=(1, .93, .82),
                   buch=[(92, 86, 78), (206, 199, 186), (128, 78, 64), (62, 66, 66)])}[ART]
sc = neu(); col = sc.collection


# ---------------------------------------------------------------- Material
def mat(n, farbe=None, bild=None, rauh=.6, spec=.35, bump=None, mitte=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rauh; b.inputs['Specular IOR Level'].default_value = spec
    if farbe: b.inputs['Base Color'].default_value = (*lin(farbe), 1)
    if bild:
        i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(TEX, bild)); i.interpolation = 'Cubic'; i.extension = 'EXTEND'; t.links.new(i.outputs[0], b.inputs['Base Color'])
        r = t.nodes.new('ShaderNodeMapRange'); bw = t.nodes.new('ShaderNodeRGBToBW'); t.links.new(i.outputs[0], bw.inputs[0]); t.links.new(bw.outputs[0], r.inputs['Value'])   # Poren matter als das Holz dazwischen
        r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = mitte or (.2, .6); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = min(1, rauh + .16), rauh; t.links.new(r.outputs[0], b.inputs['Roughness'])
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12; bu.inputs['Distance'].default_value = .0006; t.links.new(bw.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    return m


def putz(n, farbe, rauh=.92, kelle=.35):
    """ganz flache Spuren der Kelle im Streiflicht, nur Relief, keine Farbflecken. Das feine Korn kommt in mischen.py dazu, sonst wischt es der Entrauscher weg."""
    m = mat(n, farbe, rauh=rauh, spec=.18); t = m.node_tree; b = t.nodes['Principled BSDF']; tc = t.nodes.new('ShaderNodeTexCoord'); vor = None
    for sk, st, ab, det, streck in ((7., kelle, .0016, 2.5, (1, 1, 1.9)), (1.1, kelle * .8, .006, 1., (1, 1, 1))):
        mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = streck; mp.inputs['Rotation'].default_value = (0, math.radians(24), 0); t.links.new(tc.outputs['Object'], mp.inputs[0])
        no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = sk; no.inputs['Detail'].default_value = det; no.inputs['Roughness'].default_value = .55; t.links.new(mp.outputs[0], no.inputs['Vector'])
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = st; bu.inputs['Distance'].default_value = ab; t.links.new(no.outputs['Fac'], bu.inputs['Height'])
        if vor: t.links.new(vor.outputs[0], bu.inputs['Normal'])
        vor = bu
    t.links.new(vor.outputs[0], b.inputs['Normal']); return m


front, deck = mat('front', bild=f'front_{ART}.png', rauh=STIL['glanz']), mat('deck', bild=f'deck_{ART}.png', rauh=STIL['glanz'])
diele = mat('diele', bild=f'boden_{ART}.png', rauh=.40, spec=.4)
if ART == 'dunkel':
    for m in (front, deck):
        for n in m.node_tree.nodes:
            if n.type == 'MAP_RANGE': n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = .008, .03
wand, sockel = putz('wand', STIL['wand']), mat('sockel', STIL['sockel'], rauh=.45)
schwarz, dunkel = mat('metall', STIL['metall'], rauh=.38, spec=.5), mat('dunkel', (12, 11, 10), rauh=.9)
papier = mat('papier', (232, 226, 212), rauh=.9)


# ---------------------------------------------------------------- Geometrie
def kasten(n, p, q, ms, fase=.0012, uv=None):
    """Quader von p bis q mit gebrochener Kante. ms: ein Material oder (Seiten, oben)."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); M = [(p[i] + q[i]) / 2 for i in range(3)]; S = [q[i] - p[i] for i in range(3)]
    for v in bm.verts: v.co = Vector([v.co[i] * S[i] + M[i] for i in range(3)])
    if fase: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=fase, segments=3, profile=.5, affect='EDGES')
    L = bm.loops.layers.uv.new('uv'); ms = ms if isinstance(ms, (list, tuple)) else (ms,)
    for f in bm.faces:
        oben = abs(f.normal.z) > .72; f.material_index = 1 if oben and len(ms) > 1 else 0
        for l in f.loops: l[L].uv = uv(l.vert.co, oben) if uv else (0, 0)
    return netz(n, bm, ms)


def moebel(c, oben): return ((c.x + .92) / 1.84, 1 - (-c.y - .015) / .46 if oben else (c.z - .13) / .50)


# Wand, Sockelleiste, Dielen (einzeln, mit feiner Fase)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5)
for v in bm.verts: v.co = Vector((v.co.x * 14, 0, 1.6 + v.co.y * 3.4))
for f in bm.faces: f.normal_update()
if bm.faces[:][0].normal.y > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
netz('wand', bm, [wand], 0).pass_index = 1
kasten('sockel', (-7, -.014, .0015), (7, .002, .07), sockel, .002)
X0 = -1.8; TIEF = 1.8
for i, (x0, x1, st) in enumerate(json.load(open(TEX + '/dielen.json'))[ART]):
    for y0, y1 in ([(0, TIEF)] if st < 0 else [(0, st), (st, TIEF)]):
        kasten(f'diele{i}', (X0 + x0 + .0003, -y1 + .0003, -.012), (X0 + x1 - .0003, -y0 - .0003, 0), diele, .0011, lambda c, o: ((c.x - X0) / 3.6, 1 + c.y / TIEF))
kasten('unter', (-1.85, -1.85, -.03), (1.85, .02, -.013), dunkel, 0)
rest = mat('rest', {'hell': (200, 178, 148), 'warm': (172, 134, 94), 'dunkel': (92, 68, 50)}[ART], rauh=.5)
for p, q in (((-9, -12, -.02), (9, -1.8, -.0005)), ((-9, -1.8, -.02), (-1.8, 0, -.0005)), ((1.8, -1.8, -.02), (9, 0, -.0005))): kasten('rest', p, q, rest, 0)

# Sideboard 180 × 42 × 62: Korpus 20 mm, vier Fronten bündig, Fugen 3 mm, konische Beine
W, YV, YH, ZU, ZO, T, F = .90, -.44, -.02, .16, .62, .020, .003
holz = (front, deck)
kasten('deck', (-W, YV, ZO - T), (W, YH, ZO), holz, .0014, moebel); kasten('bodenplatte', (-W, YV, ZU), (W, YH, ZU + T), holz, .0014, moebel)
for s in (-1, 1): kasten('seite', (min(s * W, s * (W - T)), YV, ZU + T), (max(s * W, s * (W - T)), YH, ZO - T), holz, .0014, moebel)
kasten('innen', (-W + T, YV + .024, ZU + T), (W - T, YH, ZO - T), dunkel, 0)
nf = 4; bf = (2 * (W - T) - (nf + 1) * F) / nf
for i in range(nf):
    x = -W + T + F + i * (bf + F); kasten(f'tuer{i}', (x, YV + .0012, ZU + T + F), (x + bf, YV + .020, ZO - T - F), holz, .0010, moebel)


def drehen(n, prof, m, seg=64, ort=(0, 0, 0), neig=(0, 0)):
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, z)) for r, z in prof]; es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=seg, use_merge=True); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    L = bm.loops.layers.uv.new('uv')
    for f in bm.faces:
        for l in f.loops: l[L].uv = (.3 + l.vert.co.z * .5, .5 + l.vert.co.x)
    o = netz(n, bm, [m]); o.location = ort; o.rotation_euler = (neig[0], neig[1], 0); return o


for sx in (-1, 1):
    for y, k in ((-.385, 1), (-.075, -1)):
        drehen('bein', [(0, 0), (.0095, 0), (.0105, .0012), (.0165, .166), (0, .166)], front, 40, (sx * (.775 + .010), y - k * .010, 0), (-k * math.radians(3.4), -sx * math.radians(3.4)))


# Bücher: zwei Deckel, Rücken leicht rund, Buchblock 3 mm eingerückt
def buch(x, y, z, w, d, h, rot, farbe, ruecken_vorn):
    leinen = mat('leinen', farbe, rauh=.82, spec=.2); t = leinen.node_tree; no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 900; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .0004
    t.links.new(no.outputs['Fac'], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    dk = .0028; s = -1 if ruecken_vorn else 1; teile = []
    for z0 in (0, h - dk): teile.append(kasten('deckel', (-w / 2, -d / 2, z0), (w / 2, d / 2, z0 + dk), leinen, .0008))
    yr = s * d / 2; ya, yb = sorted((yr - s * .006, -yr + s * .004)); teile.append(kasten('block', (-w / 2 + .004, ya, dk), (w / 2 - .004, yb, h - dk), papier, .0006))
    bm = bmesh.new(); n = 14; reihe = []
    for i in range(n + 1):
        a_ = math.pi * i / n; reihe.append((yr + s * .0045 * math.sin(a_), h / 2 - math.cos(a_) * h / 2))
    innen = [(yr - s * .003, h - .0002), (yr - s * .003, .0002)]; P = reihe + innen
    l_ = [bm.verts.new((-w / 2, p, q)) for p, q in P]; r_ = [bm.verts.new((w / 2, p, q)) for p, q in P]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((l_[i], l_[j], r_[j], r_[i]))
    bm.faces.new(l_); bm.faces.new(r_); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); teile.append(netz('ruecken', bm, [leinen]))
    for o in teile: o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z')


z = ZO + .0002; bx, by = -.585, -.225
for (w, d, h, r, vorn, dx), f in zip(((.315, .245, .031, 1.5, True, 0), (.285, .225, .021, -2.5, False, .004), (.245, .190, .027, 2., True, -.012), (.205, .145, .014, 9., True, .006)), STIL['buch']):
    buch(bx + dx, by, z, w, d, h, r, f, vorn); z += h + .0004

# Tischleuchte: Stehleuchte W10 aus pofs Paket Wohnen, halb so groß, der Stab kürzer
vorher = set(bpy.data.objects); bpy.ops.wm.obj_import(filepath=WOHNEN + '/d064.obj', forward_axis='Y', up_axis='Z', use_split_groups=True)
LX, LY, HOCH = .69, -.20, .37
stoff = bpy.data.materials.new('schirm'); stoff.use_nodes = True; t = stoff.node_tree; t.nodes.clear()
o_, mi, di, tr = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeBsdfDiffuse'), t.nodes.new('ShaderNodeBsdfTranslucent')
for n in (di, tr): n.inputs[0].default_value = (*lin(STIL['schirm']), 1)
mi.inputs[0].default_value = .42; t.links.new(di.outputs[0], mi.inputs[1]); t.links.new(tr.outputs[0], mi.inputs[2]); t.links.new(mi.outputs[0], o_.inputs[0])
for o in [x for x in bpy.data.objects if x not in vorher]:
    if o.type != 'MESH': continue
    n = ' '.join(m.name.lower() for m in o.data.materials if m); M = o.matrix_world.copy()
    for v in o.data.vertices:
        c = M @ v.co; s = .5; zz = c.z * s if c.z < .05 else HOCH - (1.60 - c.z) * s                                      # Fuß bleibt unten, Schirm rückt herunter
        v.co = Vector((c.x * s, c.y * s, zz))
    o.matrix_world = Matrix.Translation((LX, LY, ZO + .0002)); o.data.shade_smooth(); o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(35)
    ist = 'schirm' if 'schirm' in n else 'licht' if 'leuchtmittel' in n else 'metall'; o.data.materials.clear(); o.data.materials.append(stoff if ist == 'schirm' else schwarz if ist == 'metall' else mat('birne', (250, 246, 236), rauh=.3))
    if ist == 'licht': o.visible_shadow = False


if E('PROBE', ''):                                                                                     # nur zum Vergleich: echter Rahmen an der Wand, daran wird der Schatten im Shop (CSS) abgenommen
    pw, ph, pt = [float(v) for v in E('PROBE', '').split(',')]; kasten('probe', (-pw / 2, -pt, 1.45 - ph / 2), (pw / 2, 0, 1.45 + ph / 2), mat('probe', (182, 143, 98), rauh=.5), .001)

# ---------------------------------------------------------------- Licht, je Gruppe ein eigenes Bild
def richte(o, ziel): o.rotation_euler = (Vector(ziel) - o.location).to_track_quat('-Z', 'Y').to_euler()


f = licht('fenster', 'AREA', 'fenster', shape='RECTANGLE', size=2.6, size_y=2.0, energy=210, color=STIL['himmel']); f.location = (-3.9, -2.9, 1.95); richte(f, (.2, -.1, .95))
k, m_, GX = 1.30, .92, -5.0                                             # x = GX + k·a, z = z0 − m·a (a = Abstand zur Wand)
s = licht('sonne', 'SUN', 'sonne', energy=2.2, angle=math.radians(1), color=STIL['sonne']); s.rotation_euler = Vector((k, 1, -m_)).to_track_quat('-Z', 'Y').to_euler()
xw, zw = (-1.70, -1.24, -1.155, -.70), [2.98, 3.70, 3.79, 4.46]   # Fensterfelder: x an der Wand, z im Fenster
yb = [-20] + sorted(-(x - GX) / k for x in xw) + [3]; zb = [-3] + zw + [16]; bm = bmesh.new()
for i in range(len(yb) - 1):
    for j in range(len(zb) - 1):
        if i in (1, 3) and j in (1, 3): continue
        bm.faces.new([bm.verts.new((GX, y, z_)) for y, z_ in ((yb[i], zb[j]), (yb[i + 1], zb[j]), (yb[i + 1], zb[j + 1]), (yb[i], zb[j + 1]))])
nur_schatten(netz('gobo', bm, [dunkel], 0))
welt([(1 + v) / 2 for v in STIL['himmel']], (-.4, .9, .35, 1.15))
b = licht('birne', 'POINT', 'lampe', energy=6, shadow_soft_size=.022, color=(1, .72, .44)); b.location = (LX, LY, ZO + HOCH - .078)

# ---------------------------------------------------------------- Kamera und Ausgabe
c = bpy.data.cameras.new('kamera'); cam = bpy.data.objects.new('kamera', c); col.objects.link(cam); sc.camera = cam; cam.location = (0, -D, HK); cam.rotation_euler = (math.radians(90), 0, 0)
c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * D / 3.2; c.shift_y = (1.0 - HK) / 3.2; c.clip_end = 100
rechnen(AUS, E('BREITE', 1600), E('SPP', 800))
