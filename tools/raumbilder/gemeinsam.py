"""Gemeinsames für raum.py und gutschein.py (läuft in Blender 4): Netze, Lichter in Gruppen, Rechnen. Jede Lichtgruppe kommt als eigenes Bild
in eine npz-Datei, gemischt und entwickelt wird erst in mischen.py: Licht ändern, ohne neu zu rechnen."""
import bpy, glob, math, os
import numpy as np
GRUPPEN = ('fenster', 'sonne', 'welt', 'lampe')
E = lambda k, d: type(d)(os.environ.get(k, d))
lin = lambda c: tuple((x / 255 / 12.92 if x / 255 <= .04045 else ((x / 255 + .055) / 1.055) ** 2.4) for x in c)


def neu():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    for n in GRUPPEN: sc.view_layers[0].lightgroups.add(name=n)
    return sc


def netz(n, bm, ms, winkel=40):
    me = bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); [me.materials.append(m) for m in ms]
    if winkel: me.shade_smooth(); me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(winkel)
    return o


def nur_schatten(o): o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = o.visible_volume_scatter = False


def licht(n, typ, gruppe, **kw):
    l = bpy.data.lights.new(n, typ); o = bpy.data.objects.new(n, l); bpy.context.scene.collection.objects.link(o); o.lightgroup = gruppe
    for k, v in kw.items(): setattr(l, k, v)
    return o


def welt(farbe, verlauf=None):
    w = bpy.data.worlds.new('welt'); w.use_nodes = True; bpy.context.scene.world = w; w.lightgroup = 'welt'; w.cycles.sampling_method = 'NONE'; t = w.node_tree; bg = t.nodes['Background']; bg.inputs[0].default_value = (*farbe, 1)
    if verlauf:                                                                                       # oben heller als unten
        tc, sx, mr = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeMapRange'); t.links.new(tc.outputs['Generated'], sx.inputs[0]); t.links.new(sx.outputs['Z'], mr.inputs['Value'])
        for k, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), verlauf): mr.inputs[k].default_value = v
        t.links.new(mr.outputs[0], bg.inputs['Strength'])


def rechnen(aus, breite, proben, schwelle=.004):
    """Cycles auf der Grafikkarte, 4:3. Schreibt <aus>.npz mit einem Bild je Lichtgruppe (linear) und dem Objekt-Index (1 = Wand)."""
    sc = bpy.context.scene; vl = sc.view_layers[0]; r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = breite, breite * 3 // 4; cy = sc.cycles
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'; cy.samples = proben; cy.use_adaptive_sampling = True; cy.adaptive_threshold = schwelle; cy.use_denoising = False; cy.filter_width = 1.35; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False
    cy.max_bounces = 7; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.transmission_bounces = 5; vl.cycles.denoising_store_passes = True; vl.use_pass_object_index = True
    sc.use_nodes = True; t = sc.node_tree; t.nodes.clear(); rl = t.nodes.new('CompositorNodeRLayers'); t.links.new(rl.outputs['Image'], t.nodes.new('CompositorNodeComposite').inputs[0]); aus = os.path.abspath(aus); kurz = os.path.basename(aus)
    fo = t.nodes.new('CompositorNodeOutputFile'); fo.base_path = os.path.dirname(aus); fo.format.file_format = 'OPEN_EXR'; fo.format.color_depth = '16'; fo.format.exr_codec = 'ZIP'; fo.file_slots.clear()
    for n in GRUPPEN:
        dn = t.nodes.new('CompositorNodeDenoise'); dn.prefilter = 'ACCURATE'; t.links.new(rl.outputs['Combined_' + n], dn.inputs['Image']); t.links.new(rl.outputs['Denoising Normal'], dn.inputs['Normal']); t.links.new(rl.outputs['Denoising Albedo'], dn.inputs['Albedo'])
        fo.file_slots.new(f'{kurz}_{n}_'); t.links.new(dn.outputs[0], fo.inputs[-1])
    fo.file_slots.new(f'{kurz}_index_'); t.links.new(rl.outputs['IndexOB'], fo.inputs[-1]); sc.frame_current = 0; bpy.ops.render.render(write_still=False); z = {}
    for f in glob.glob(aus + '_*_0000.exr'):
        i = bpy.data.images.load(f); i.colorspace_settings.name = 'Linear Rec.709'; q = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(q)
        z[os.path.basename(f)[len(kurz) + 1:-9]] = q.reshape(i.size[1], i.size[0], 4)[::-1, :, :3].astype(np.float16); os.remove(f)
    np.savez(aus + '.npz', **z); print('FERTIG', kurz, breite, proben)
