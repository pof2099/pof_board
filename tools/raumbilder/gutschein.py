"""Bild zum Geschenkgutschein (store/img/gutschein.jpg, 1200 × 900): kleiner Abzug auf rotem Umschlag, Fensterlicht von links wie in den Räumen.
blender -b --factory-startup -P gutschein.py -- <ausgabe-stamm>   (oder bauen.sh). Maße in dm."""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from gemeinsam import E, lin, licht, netz, neu, nur_schatten, rechnen, welt
AUS = sys.argv[sys.argv.index('--') + 1:][0]; TEX = E('TEX', HIER + '/tex'); sc = neu(); col = sc.collection


def mat(n, farbe=None, bild=None, rauh=.8, spec=.25, korn=0.):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rauh; b.inputs['Specular IOR Level'].default_value = spec
    if farbe: b.inputs['Base Color'].default_value = (*lin(farbe), 1)
    if bild: i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(TEX, bild)); i.interpolation = 'Cubic'; t.links.new(i.outputs[0], b.inputs['Base Color'])
    if korn:
        no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60; no.inputs['Detail'].default_value = 5; tc = t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Object'], no.inputs['Vector'])
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = korn; bu.inputs['Distance'].default_value = .004; t.links.new(no.outputs['Fac'], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    return m


def blatt(n, w, h, dick, ms, biegung=0., nx=48, ny=36, ort=(0, 0, 0), dreh=0., form=None):
    """Papier: Raster mit leichter Wölbung (Ränder heben sich), Dicke über Solidify"""
    bm = bmesh.new(); L = bm.loops.layers.uv.new('uv')
    if form: vs = [bm.verts.new((x, y, 0)) for x, y in form]; bm.faces.new(vs)
    else:
        g = [[bm.verts.new((w * (i / nx - .5), h * (j / ny - .5), 0)) for i in range(nx + 1)] for j in range(ny + 1)]
        for j in range(ny):
            for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    for f in bm.faces:
        for l in f.loops: l[L].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    for v in bm.verts: v.co.z = biegung * ((v.co.x / (w / 2)) ** 2 * .8 + (v.co.y / (h / 2)) ** 2 * .2 + .25 * (v.co.x / (w / 2)) * (v.co.y / (h / 2)))
    bm.normal_update(); o = netz(n, bm, ms, 25)
    s = o.modifiers.new('dick', 'SOLIDIFY'); s.thickness = dick; s.offset = 1; s.use_even_offset = True; o.location = ort; o.rotation_euler = (0, 0, math.radians(dreh)); return o


tisch = mat('tisch', (218, 214, 206), rauh=.9, spec=.15, korn=.22); rot = mat('umschlag', (205, 58, 42), rauh=.75, spec=.25, korn=.10)
karte = mat('karte', bild='karte.png', rauh=.55, spec=.3)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12); netz('tisch', bm, [tisch], 0).pass_index = 1
UW, UH, ux, uy, ud = 1.66, 1.30, .17, -.10, 8.5
blatt('umschlag', UW, UH, .009, [rot], 0, ort=(ux, uy, .001), dreh=ud)
for form, z in (([(-UW / 2 + .02, -UH / 2 + .012), (UW / 2 - .02, -UH / 2 + .012), (.10, .02), (-.10, .02)], .0102), ([(-UW / 2 + .012, UH / 2 - .012), (-.14, -.13), (-.09, -.165), (.09, -.165), (.14, -.13), (UW / 2 - .012, UH / 2 - .012)], .0135)):
    blatt('lasche', UW, UH, .0026, [rot], 0, ort=(ux, uy, z), dreh=ud, form=form)
blatt('karte', 1.50, 1.20, .0042, [karte], .024, ort=(-.10, .07, .0185), dreh=-4.0)


f = licht('fenster', 'AREA', 'fenster', shape='RECTANGLE', size=3.2, size_y=2.6, energy=330, color=(1, .985, .97)); f.location = (-4.2, 2.6, 2.9); f.rotation_euler = (Vector((.1, 0, 0)) - f.location).to_track_quat('-Z', 'Y').to_euler()
d = Vector((1.0, -.62, -.62)).normalized(); s = licht('sonne', 'SUN', 'sonne', energy=3, angle=math.radians(1.6), color=(1, .94, .85)); s.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
gz = 4.0; ver = d * (gz / -d.z); bm = bmesh.new()                                                     # Fensterkreuz: Felder auf dem Tisch angeben, zur Sonne hin auf 40 cm Höhe schieben
xs, ys = [-30, -1.75, -.70, -.61, .42, 30], [-30, -1.6, -.12, -.03, 1.35, 30]; dr = Matrix.Rotation(math.radians(-24), 3, 'Z')
for i in range(5):
    for j in range(5):
        if i in (1, 3) and j in (1, 3): continue
        bm.faces.new([bm.verts.new(dr @ Vector((x, y, 0)) - ver) for x, y in ((xs[i], ys[j]), (xs[i + 1], ys[j]), (xs[i + 1], ys[j + 1]), (xs[i], ys[j + 1]))])
g = netz('gobo', bm, [], 0); nur_schatten(g)
c = bpy.data.collections.new('ohne_gobo'); c.objects.link(g); f.light_linking.blocker_collection = c; c.collection_objects[0].light_linking.link_state = 'EXCLUDE'                              # das Fensterkreuz wirft nur Sonnenschatten
welt((1, .99, .98))
c = bpy.data.cameras.new('kamera'); cam = bpy.data.objects.new('kamera', c); col.objects.link(cam); sc.camera = cam; cam.location = (.02, 0, 14); c.sensor_width = 36; c.lens = 36 * 14 / 2.62
rechnen(AUS, E('BREITE', 1200), E('SPP', 700), .005)
