"""Builds armour, weapons and props (see build.py).  python tools/blender/build_gear.py gear|weapons|props|props_<land> [--shot] [--save]"""
import sys, os, glob, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, build as b, kit, gear, people, cast
from mathutils import Matrix


def ao(parts, at=None, dist=.18):
    O = []
    for i, (n, M) in enumerate(parts.items()): O.append(b.obj(n, M, None, at(n, i) if at else (0, 0, 3. * i)))
    bpy.context.view_layer.update()
    for (n, M), a, o in zip(parts.items(), b.bake_ao(O, dist), O):
        M['c'] = np.clip(M['c'] * (.35 + .65 * np.clip(a, 0, 1) ** .9)[:, None], 0, 1); lin = np.where(M['c'] <= .04045, M['c'] / 12.92, ((M['c'] + .055) / 1.055) ** 2.4); o.data.attributes['Col'].data.foreach_set('color', np.c_[lin, np.ones(len(lin))].astype(np.float32).ravel())
    return O


if __name__ == '__main__':
    k = sys.argv[1]; b.fresh(); os.makedirs(b.OUT + '/blend', exist_ok=True); parts = {}
    if k == 'gear':
        for i, G in gear.pieces().items():
            for n, M in b.sculpt(G, .009).items(): parts[f'{i}/{n}'] = M
    elif k == 'weapons':
        for w in gear.WEAPONS: parts[w] = b.finish(kit.relax(gear.weapon(w).mesh(.0055 if w in ('spear', 'pike', 'staff', 'censer', 'maul') else .0045), 1), w)
    elif k.startswith('props_'):  # the rocks and kegs of one land
        import landprops
        for n, S, res in landprops.pieces(k[6:]): parts[n] = b.finish(kit.relax(S.mesh(res), 1), n)
    else:
        parts['keg'] = b.finish(kit.relax(gear.keg().mesh(.009), 1), 'keg')
        for i in range(4): parts[f'rock{i}'] = b.finish(gear.rock(i).mesh(.034), 'rock')
        rs = set()  # one stump per limb thickness in the cast (js/sculpt/dress25.js capRadius)
        for f in glob.glob(b.OUT + '/raw/*.json'):
            sp = json.load(open(f))['meta'].get('sp')
            if sp: rs |= {round(1.1 * q + 1e-9, 3) for q in (sp['arm'][0], sp['leg'][0], sp['neck'] * 1.3, sp['belly'][0])}
        for r in sorted(rs): parts['cap:%.3f' % r] = b.finish(gear.cap(r).mesh(r / 11), 'cap')
    root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(root); root.matrix_world = b.TURN
    ao(parts); b.dump(k, parts, {}); print(k, len(parts), 'verts', sum(len(m['v']) for m in parts.values()), flush=True)
    if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=b.OUT + f'/blend/{k}.blend', compress=True)
