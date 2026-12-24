"""PARAXITICAL, The Cursed Reliquary: builds the models in Blender 5.3.1 and writes them for the game.
  python tools/blender/build.py [names...] [--shot]      (pip install bpy==5.3.1 numpy scipy scikit-image)
Each body is sculpted, assembled in a rest pose, gets its soft contact shadows baked in by Cycles, and is saved as
a .blend (OUT/blend) and as raw parts (OUT/raw), which tools/blender/pack.mjs packs into assets/models/*.bin."""
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, addon_utils
from mathutils import Matrix, Vector
import kit, people
from kit import rgb, smooth, noise, fbm, PAT
OUT = os.environ.get('OUT', '/tmp/w/art')
RES = .0085


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True
    s.world = bpy.data.worlds.new('w'); return s


TURN = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # sculpt space (y up) -> Blender (z up)


def obj(name, M, parent=None, at=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); me.vertices.add(len(M['v'])); me.vertices.foreach_set('co', M['v'].astype(np.float32).ravel())
    f = M['f'].astype(np.int32); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    lin = np.where(M['c'] <= .04045, M['c'] / 12.92, ((M['c'] + .055) / 1.055) ** 2.4); a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[lin, np.ones(len(lin))].astype(np.float32).ravel())
    p = me.attributes.new('pattern', 'INT', 'POINT'); p.data.foreach_set('value', M['p'].astype(np.int32)); me.materials.append(material())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = parent; o.location = at; o.rotation_mode = 'XYZ'; o.rotation_euler = rot; return o


def material():
    m = bpy.data.materials.get('reliquary')
    if m: return m
    m = bpy.data.materials.new('reliquary'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    c = n.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; p = n.new('ShaderNodeAttribute'); p.attribute_name = 'pattern'
    # metal where the pattern says mail, metal or gold; bumps so a render in Blender reads like the game
    cv = n.new('ShaderNodeValToRGB'); cv.color_ramp.interpolation = 'CONSTANT'; e = cv.color_ramp.elements; e[0].position, e[0].color = 0, (0, 0, 0, 1); e[1].position, e[1].color = .5 / 16, (1, 1, 1, 1)
    for x, v in ((1.5, 0), (3.5, 1), (4.5, 0), (13.5, 1)): q = e.new(x / 16); q.color = (v, v, v, 1)
    d = n.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = 16; l.new(p.outputs['Fac'], d.inputs[0]); l.new(d.outputs[0], cv.inputs[0]); l.new(cv.outputs[0], b.inputs['Metallic'])
    for q in e: q.color = tuple(v * .55 for v in q.color[:3]) + (1,)
    nt = n.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value = 90; bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .01; l.new(nt.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    l.new(c.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; return m


def joints(B, root):
    """empties where the game puts its joints, in the resting pose"""
    sp = B.sp; J = {}
    def j(n, par, at, rot=(0, 0, 0)): e = bpy.data.objects.new('J_' + n, None); bpy.context.collection.objects.link(e); e.parent = par; e.location = at; e.rotation_euler = rot; e.empty_display_size = .05; J[n] = e
    j('pelvis', root, (0, sp['hipY'], 0)); j('torso', J['pelvis'], (0, .06, 0)); j('head', J['torso'], (.03, .55, 0)); J['head'].scale = (sp['head'],) * 3
    for u, f, s in people.ARMS: j(u, J['torso'], (-.01, .4, s * sp['sw']), (-.16 * s, 0, .05)); j(f, J[u], (0, -sp['ua'], 0), (0, 0, .35)); j(f + 'hand', J[f], (.012, -sp['fa'] - .055 * sp['hand'], 0), (0, 0, .35))
    for t, h, s in people.LEGS: j(t, J['pelvis'], (0, -.03, s * sp['hw']), (-.04 * s, 0, 0)); j(h, J[t], (0, -sp['th'], 0), (0, 0, -.08))
    for k, (a, at) in B.opts.get('attach', {}).items(): j(k, J[a], at)
    return J


def finish(M, part):
    """age it: grime in the creases, bright worn edges on metal, mud toward the ground"""
    c, p, v = M['c'].copy(), M['p'], M['v']; k = kit.curvature(M, 2); met = (p == PAT['metal']) | (p == PAT['gold']); lea = (p == PAT['leather']) | (p == PAT['wood'])
    s = .0011; cav = smooth(0, -s, k)[:, None]; edge = smooth(s * .5, s * 1.8, k)[:, None]
    c = c * (1 - .42 * cav); c = np.where(met[:, None], c * (1 - .55 * edge) + np.array([.78, .76, .71]) * .55 * edge, c); c = np.where(lea[:, None], c * (1 + .35 * edge), c)
    if part[:2] == 'sh': m = smooth(-.24, -.46, v[:, 1] + .05 * noise(*(v * 20).T))[:, None] * .5; c = c * (1 - m) + rgb(people.C['mud']) * m
    return {**M, 'c': np.clip(c, 0, 1).astype(np.float32)}


def sculpt(B, res=RES):
    out = {}
    for n in list(B.S) + [n for n in B.X if n not in B.S]:
        ms = []
        if n in B.S and any(not (o.get('sub') or o.get('tint')) for o in B.S[n].ops): ms.append(kit.relax(B.S[n].mesh(.0052 if n in ('head', 'hat') else .0066 if n[:2] == 'fa' else res), 2))
        ms += B.X.get(n, []); out[n] = finish(kit.join(ms), n)
    return out


def bake_ao(objs, dist=.22, samples=24):
    s = bpy.context.scene; s.world.light_settings.distance = dist; s.cycles.samples = samples; s.cycles.use_denoising = False; s.render.bake.target = 'VERTEX_COLORS'
    for o in objs: a = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.bake(type='AO'); r = []
    for o in objs: v = np.zeros(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['AO'].data.foreach_get('color', v); r.append(v[::4])
    s.cycles.use_denoising = True; return r


def dump(name, parts, meta):
    d = OUT + '/raw/' + name; os.makedirs(d, exist_ok=True); h = dict(meta=meta, parts={})
    with open(d + '.bin', 'wb') as f:
        for n, M in parts.items():
            h['parts'][n] = dict(n=len(M['v']), t=len(M['f']), o=f.tell())
            for a in (M['v'].astype('<f4'), kit.normals(M).astype('<f4'), M['c'].astype('<f4'), M['p'].astype('<f4'), M['f'].astype('<u4')): f.write(a.tobytes())
    json.dump(h, open(d + '.json', 'w'), default=float)


def shot(path, tgt=(0, 0, 1), dist=6, size=(700, 900), az=50, el=12, lens=70, spp=32):
    s = bpy.context.scene
    if 'cam' not in bpy.data.objects:
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
        for n, loc, col, e, r in (('candle', (2.5, -2.2, 2.6), (1, .62, .3), 230, .5), ('fog', (-3, 2.4, 3.2), (.42, .62, 1), 260, 1.2), ('fill', (3, 3, 1.2), (.6, .55, .5), 25, 2)):
            L = bpy.data.lights.new(n, 'AREA'); L.energy, L.color, L.size = e, col, r; o = bpy.data.objects.new(n, L); s.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .025, .035, 1)
        fl = bpy.data.meshes.new('floor'); fl.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('floor', fl); s.collection.objects.link(fo); mm = bpy.data.materials.new('floor'); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.06, .05, .045, 1); fl.materials.append(mm)
    cam = s.camera; cam.data.lens = lens; a, e = math.radians(az), math.radians(el); t = Vector(tgt); cam.location = t + Vector((math.cos(a) * math.cos(e), -math.sin(a) * math.cos(e), math.sin(e))) * dist; cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = size; s.cycles.samples = spp; s.view_settings.view_transform = 'AgX'; s.render.filepath = path; bpy.ops.render.render(write_still=True)


def body(name, fn, shots=False, x=0.):
    t = time.time(); B = fn(); parts = sculpt(B); root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root); root.matrix_world = Matrix.Translation((0, x, 0)) @ TURN @ Matrix.Scale(B.sp['scale'], 4)
    J = joints(B, root); O = {n: obj(name + '_' + n, M, J[n]) for n, M in parts.items()}; bpy.context.view_layer.update()
    for (n, M), ao in zip(parts.items(), bake_ao(list(O.values()))):
        g = (.3 + .7 * np.clip(ao, 0, 1) ** .9)[:, None]; M['c'] = np.clip(M['c'] * g, 0, 1); lin = np.where(M['c'] <= .04045, M['c'] / 12.92, ((M['c'] + .055) / 1.055) ** 2.4)
        O[n].data.attributes['Col'].data.foreach_set('color', np.c_[lin, np.ones(len(lin))].astype(np.float32).ravel()); O[n].data.color_attributes.remove(O[n].data.color_attributes['AO'])
    for z in (1, -1):  # eyes, for the renders only (the game has its own)
        if B.sp['eyes']: bpy.ops.mesh.primitive_uv_sphere_add(radius=.0155, segments=16, ring_count=10); e = bpy.context.object; e.parent = J['head']; e.location = (.106, .124, .042 * z); em = bpy.data.materials.new('eye'); em.use_nodes = True; q = em.node_tree.nodes['Principled BSDF']; col = rgb(B.sp['eyes']) if B.sp['eyeGlow'] else rgb(0xcfc6ac); q.inputs['Base Color'].default_value = (*col, 1); q.inputs['Emission Color'].default_value = (*col, 1); q.inputs['Emission Strength'].default_value = 2 if B.sp['eyeGlow'] else 0; e.data.materials.append(em)
    sp = dict(B.sp); sp['skin'] = int(sp['skin']); dump(name, parts, dict(sp=sp, opts={**B.opts, **({'weapon': B.weapon} if B.weapon else {})}))
    print(name, 'verts', sum(len(M['v']) for M in parts.values()), 'time %.1f' % (time.time() - t), flush=True); return B, parts, J


if __name__ == '__main__':
    import cast
    want = [a for a in sys.argv[1:] if a[:2] != '--']; os.makedirs(OUT + '/blend', exist_ok=True); os.makedirs(OUT + '/shots', exist_ok=True)
    for n in want or cast.CAST:
        fresh(); B, P, J = body(n, cast.CAST[n]); k = B.sp['scale']
        if '--shot' in sys.argv:
            shot(OUT + f'/shots/{n}.png', (0, 0, .98 * k), 5.2 * k, (380, 520), 52, 18, 85, 12); shot(OUT + f'/shots/{n}_face.png', (.06, 0, 1.68 * k), 2.1 * k, (420, 420), 35, 6, 85, 12)
        if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=OUT + f'/blend/{n}.blend', compress=True)
