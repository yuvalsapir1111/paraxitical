"""PARAXITICAL: how a body dies, two scenes. Animated in Blender 5.3.1 on the game's own host, written for the game to play.
  python tools/blender/wither.py [--scene wither|fall] [--shot t t t...] [--save] [--res .012]     (pip install bpy==5.3.1 numpy scipy scikit-image)
wither (old age): it gets tired, sits down, looks up once, lies down and dies; the worm bursts out of the chest and is taken up into the sky.
fall (killed in a fight): the last blow throws it off its feet, it is slammed on the floor, coughs blood, its eyes go out; the rest is the same.
The scene holds a few control empties (hips, chest, head, hands, feet, the worm's four knots). They carry the animation: move
their keys in Blender or in KEYS below. The limbs follow by IK, are baked onto the joints, and every joint's turn is written to
assets/anim/<scene>.json, thirty times a second. All the hosts have the same proportions, so one animation fits them all.
Space: the sculpts' own (x ahead, y up, z the near side), feet at 0. The game plays it in js/battle/wither.js."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Matrix, Vector, Quaternion, Euler
import build as b, cast, gear, kit
HERE = os.path.dirname(os.path.abspath(__file__)); FPS = 30; END = 8.6
# what happens when: the game hangs its sounds, blood and light on these
MARKS = dict(drop=1.5, sit=2.02, lie=4.12, still=4.5, heave1=4.95, heave2=5.3, burst=5.75, beam=6.55, up=7.0, gone=8.0)
S, M = MARKS['sit'], MARKS

# control: [(second, (x, y, z), how it goes to the next key)] ; turns are (x, y, z) in radians: z + leans back, y + turns to the far side
KEYS = {
  'hips': [(0, (0, .905, 0)), (.5, (-.02, .885, .01)), (.95, (-.03, .83, .0)), (1.2, (-.05, .835, -.02)), (1.55, (-.17, .6, 0)), (S, (-.36, .135, 0), 'hit'), (S + .1, (-.36, .16, 0)), (S + .22, (-.36, .135, 0)),
           (3.3, (-.36, .135, 0)), (M['lie'], (-.4, .15, 0)), (M['heave1'] - .06, (-.4, .15, 0)), (M['heave1'] + .05, (-.4, .19, 0)), (M['heave1'] + .2, (-.4, .15, 0)), (M['heave2'] - .06, (-.4, .15, 0)), (M['heave2'] + .06, (-.4, .23, .01)),
           (M['heave2'] + .2, (-.4, .165, 0)), (M['burst'], (-.4, .27, 0)), (M['burst'] + .3, (-.4, .145, 0), 'hit'), (M['burst'] + .38, (-.4, .16, 0)), (M['burst'] + .5, (-.4, .15, 0)), (END, (-.4, .15, 0))],
  'hips.turn': [(0, (0, .2, 0)), (.95, (.03, .12, -.12)), (1.55, (0, .1, -.35)), (S, (0, .08, .62)), (S + .15, (0, .08, .78)), (3.3, (0, .08, .72)), (M['lie'], (0, .05, 1.5)), (END, (0, .05, 1.52))],
  'chest.turn': [(0, (0, 0, -.12)), (.5, (.02, .05, -.3)), (.95, (.05, .1, -.42)), (1.2, (-.04, .05, -.36)), (1.55, (0, .1, -.55)), (S, (0, .05, -.95), 'hit'), (S + .16, (0, .03, -1.32)), (S + .5, (0, .03, -1.18)), (2.75, (0, .03, -1.2)), (3.25, (0, -.02, -.72)),
           (3.7, (0, 0, -.5)), (M['lie'], (0, 0, -.02), 'hit'), (M['lie'] + .1, (0, 0, -.1)), (M['lie'] + .24, (0, 0, 0)), (M['heave1'] - .06, (0, 0, .0)), (M['heave1'] + .05, (0, .05, .1)), (M['heave1'] + .2, (0, 0, 0)), (M['heave2'] - .06, (0, 0, 0)), (M['heave2'] + .06, (0, -.08, .16)), (M['heave2'] + .2, (0, 0, .03)),
           (M['burst'], (0, 0, .24)), (M['burst'] + .28, (0, 0, -.04), 'hit'), (M['burst'] + .42, (0, 0, .02)), (END, (0, 0, .02))],
  'head.turn': [(0, (0, -.15, -.05)), (.55, (0, -.05, -.4)), (1.2, (.06, 0, -.45)), (1.55, (0, 0, -.2)), (S + .06, (0, 0, .1)), (S + .22, (.05, .1, -.62)), (2.65, (.05, .08, -.55)), (3.2, (0, -.1, .62)), (3.6, (0, -.1, .6)), (M['lie'] - .12, (0, -.05, -.25), 'hit'), (M['lie'] + .04, (0, .05, .16)), (M['lie'] + .16, (0, -.1, .02)), (M['still'] + .1, (-.12, -.5, .0)),
           (M['heave1'], (-.1, -.45, 0)), (M['heave1'] + .08, (0, -.3, -.12)), (M['heave1'] + .26, (-.1, -.45, 0)), (M['heave2'] + .07, (0, -.2, -.2)), (M['heave2'] + .2, (0, -.2, 0)), (M['burst'], (0, -.1, .12)), (M['burst'] + .3, (-.1, -.4, 0), 'hit'), (M['burst'] + .42, (-.13, -.6, .05)), (END, (-.13, -.65, .03))],
  # hands (the wrist) and feet (the ankle)
  'handN': [(0, (.22, .86, .3)), (.55, (.14, .74, .33)), (1.05, (.13, .7, .32)), (1.55, (-.3, .42, .44)), (S - .12, (-.62, .09, .42), 'hit'), (S + .3, (-.6, .07, .42)), (2.35, (-.4, .25, .4)), (2.75, (.1, .42, .24)), (3.45, (.1, .43, .24)), (3.8, (-.35, .3, .42)), (M['lie'] + .02, (-.72, .06, .52), 'hit'), (M['lie'] + .1, (-.72, .1, .52)), (M['lie'] + .2, (-.72, .08, .53)),
            (M['heave1'], (-.72, .08, .53)), (M['heave1'] + .08, (-.66, .16, .52)), (M['heave1'] + .24, (-.7, .085, .54)), (M['heave2'] + .08, (-.62, .24, .5)), (M['heave2'] + .24, (-.7, .085, .55)), (M['burst'], (-.6, .34, .52)), (M['burst'] + .3, (-.78, .085, .58), 'hit'), (END, (-.78, .085, .58))],
  'handF': [(0, (.24, .8, -.3)), (.55, (.16, .66, -.34)), (1.05, (.14, .6, -.36)), (M['drop'], (.05, .3, -.42)), (S - .1, (-.12, .1, -.44)), (S + .3, (-.14, .08, -.42)), (3.4, (-.15, .08, -.42)), (M['lie'], (-.98, .07, -.56), 'hit'), (M['lie'] + .1, (-.98, .11, -.56)), (M['lie'] + .2, (-.98, .1, -.57)),
            (M['heave1'], (-.98, .1, -.57)), (M['heave1'] + .08, (-.94, .15, -.55)), (M['heave1'] + .24, (-.98, .1, -.57)), (M['burst'], (-.9, .3, -.5)), (M['burst'] + .32, (-1.0, .1, -.6), 'hit'), (END, (-1.0, .1, -.6))],
  'footN': [(0, (.15, .075, .11)), (.98, (.15, .075, .11)), (1.12, (.2, .13, .12)), (1.28, (.26, .075, .13)), (S, (.26, .075, .14)), (S + .2, (.27, .075, .14)), (3.5, (.27, .075, .14)), (M['lie'], (.46, .065, .15)), (M['still'], (.47, .065, .17)), (M['heave1'], (.47, .065, .17)), (M['heave1'] + .08, (.465, .075, .17)), (M['heave1'] + .22, (.47, .06, .18)),
            (M['burst'], (.47, .09, .17)), (M['burst'] + .3, (.47, .055, .2), 'hit'), (END, (.47, .055, .2))],
  'footF': [(0, (-.13, .075, -.11)), (.55, (-.13, .075, -.11)), (.72, (-.02, .13, -.12)), (.9, (.08, .075, -.13)), (S, (.1, .075, -.14)), (S + .5, (.3, .07, -.15)), (3.5, (.32, .07, -.15)), (M['lie'], (.46, .06, -.16)), (END, (.47, .055, -.2))],
  # where the knees and the elbows point
  'kneeN': [(0, (.9, .6, .2)), (S, (.2, 1.4, .35)), (3.6, (.2, 1.4, .35)), (M['still'], (.1, 1.2, .75)), (M['burst'] + .3, (.1, .8, 1.1)), (END, (.1, .8, 1.1))],
  'kneeF': [(0, (.9, .6, -.2)), (S, (.2, 1.4, -.35)), (3.6, (.2, 1.4, -.35)), (END, (.1, 1.0, -.9))],
  'elbowN': [(0, (-.8, .8, .5)), (S, (-1.2, .5, .9)), (M['lie'], (-1.0, .2, 1.4)), (END, (-1.0, .2, 1.4))],
  'elbowF': [(0, (-.8, .8, -.5)), (S, (-1.0, .5, -.9)), (M['lie'], (-1.1, .2, -1.4)), (END, (-1.1, .2, -1.4))],
  # the worm: four knots of a curve, tail to head. It bursts out sideways, arches over the body, tastes the air, feels the light and is drawn up into it
  'worm0': [(M['burst'], (-.8, .16, 0)), (M['up'] + .1, (-.8, .16, 0), 'in'), (M['up'] + .4, (-.78, .7, 0)), (M['gone'], (-.7, 4.6, 0)), (END, (-.7, 8, 0))],
  'worm1': [(M['burst'], (-.8, .24, 0)), (M['burst'] + .2, (-.92, .58, .04)), (M['burst'] + .45, (-.86, .56, .12)), (6.4, (-.97, .52, .1)), (M['beam'] + .25, (-.7, .58, 0)), (M['up'] + .1, (-.8, .85, 0), 'in'), (M['up'] + .4, (-.72, 1.4, 0)), (M['gone'], (-.7, 5.2, 0)), (END, (-.7, 8.6, 0))],
  'worm2': [(M['burst'], (-.8, .3, 0)), (M['burst'] + .2, (-.62, 1.02, .06)), (M['burst'] + .45, (-.44, .86, .26)), (6.4, (-.58, .82, .3)), (M['beam'] + .25, (-.96, .92, .04)), (M['up'] + .1, (-.68, 1.35, 0), 'in'), (M['up'] + .4, (-.72, 2.0, 0)), (M['gone'], (-.7, 5.8, 0)), (END, (-.7, 9.2, 0))],
  'worm3': [(M['burst'], (-.79, .36, 0)), (M['burst'] + .16, (-.24, 1.16, .06)), (M['burst'] + .4, (-.02, .5, .46)), (6.25, (-.16, .56, .52)), (6.45, (-.08, .68, .5)), (M['beam'] + .1, (-.3, .92, .3)), (M['beam'] + .35, (-.74, 1.3, .02)), (M['up'] + .1, (-.72, 1.8, 0), 'in'), (M['up'] + .4, (-.7, 2.55, 0)), (M['gone'], (-.7, 6.4, 0)), (END, (-.7, 9.8, 0))],
}
# ---- killed in a fight. It faces the blow and flies backward; 'travel' is how far ahead of its last resting place it is (the game moves the body by it)
FALL = dict(drop=.05, slam=.55, slam2=.92, cough1=1.55, cough2=2.15, dim=2.55, still=2.95); DT = 3.4 - M['heave1']; FALL.update({k: round(v + DT, 3) for k, v in M.items() if k in ('heave1', 'heave2', 'burst', 'beam', 'up', 'gone')}); F = FALL
FALLKEYS = {
  'travel': [(0, (3.4, 0, 0), 'lin'), (F['slam'], (.75, 0, 0)), (F['slam2'], (.18, 0, 0)), (1.25, (0, 0, 0)), (END + DT, (0, 0, 0))],
  'hips': [(0, (0, .905, 0)), (.06, (-.02, .93, 0)), (.24, (-.15, 1.2, 0)), (.4, (-.3, 1.02, 0)), (F['slam'], (-.4, .17, 0), 'hit'), (.62, (-.4, .15, 0)), (.77, (-.4, .46, 0)), (F['slam2'], (-.4, .15, 0), 'hit'), (1.0, (-.4, .19, 0)), (1.08, (-.4, .15, 0)), (F['cough1'] - .06, (-.4, .15, 0)), (F['cough1'] + .07, (-.4, .175, 0)), (F['cough1'] + .26, (-.4, .15, 0))],
  'hips.turn': [(0, (0, .15, -.1)), (.12, (0, .1, .25)), (.35, (0, .06, 1.1)), (F['slam'], (0, .05, 1.8)), (.65, (0, .05, 1.72)), (.8, (.06, .05, 1.42)), (F['slam2'], (0, .05, 1.52)), (F['cough1'], (0, .05, 1.5))],
  'chest.turn': [(0, (0, 0, -.1)), (.09, (.05, .1, -.75)), (.3, (.05, .05, -.55)), (F['slam'], (0, 0, .1), 'hit'), (.65, (0, 0, -.32)), (.78, (0, .04, -.2)), (F['slam2'], (0, 0, .02), 'hit'), (1.0, (0, 0, -.1)), (1.1, (0, 0, 0)), (F['cough1'] - .07, (0, 0, .04)), (F['cough1'] + .06, (0, .06, -.52)), (F['cough1'] + .3, (0, 0, -.04)), (F['cough2'] - .06, (0, 0, .03)), (F['cough2'] + .06, (0, .05, -.34)), (F['cough2'] + .3, (0, 0, 0))],
  'head.turn': [(0, (0, -.1, 0)), (.07, (0, .15, .65)), (.26, (0, .05, -.6)), (F['slam'] - .02, (0, 0, -.5)), (F['slam'] + .05, (0, 0, .4), 'hit'), (.76, (0, .05, -.3)), (F['slam2'] + .03, (0, -.15, .1), 'hit'), (1.2, (-.05, -.3, .04)), (F['cough1'] - .07, (-.05, -.3, .1)), (F['cough1'] + .06, (0, -.4, -.55)), (F['cough1'] + .32, (-.05, -.7, .02)), (F['cough2'] - .06, (-.05, -.75, .04)), (F['cough2'] + .06, (0, -.7, -.36)), (F['cough2'] + .3, (-.08, -1.05, 0)), (F['dim'], (-.08, -1.1, -.02)), (F['still'], (-.1, -1.18, -.02)), (F['still'] + .16, (-.14, -1.32, .02))],
  'handN': [(0, (.22, .86, .3)), (.1, (.36, 1.15, .36)), (.3, (.5, 1.75, .5)), (F['slam'], (-.1, 1.1, .7)), (.7, (-.7, .08, .55), 'hit'), (.8, (-.66, .28, .52)), (F['slam2'] + .04, (-.72, .08, .53), 'hit'), (F['cough1'], (-.72, .08, .53)), (F['cough1'] + .08, (-.64, .13, .53)), (F['cough1'] + .28, (-.7, .08, .54)), (F['cough2'] + .06, (-.66, .12, .53)), (F['cough2'] + .24, (-.7, .08, .54)), (F['still'], (-.7, .08, .54))],
  'handF': [(0, (.24, .8, -.3)), (.1, (.32, 1.18, -.4)), (.3, (.45, 1.65, -.55)), (F['slam'], (-.25, 1.1, -.7)), (.68, (-.98, .08, -.56), 'hit'), (.8, (-.95, .28, -.55)), (F['slam2'] + .05, (-.98, .1, -.57), 'hit'), (1.3, (-.98, .1, -.57)), (F['cough1'] + .12, (-.75, .42, -.38)), (F['cough2'] - .05, (-.68, .43, -.1)), (F['cough2'] + .06, (-.64, .52, -.1)), (F['dim'], (-.68, .42, -.1)), (F['still'] - .22, (-.7, .41, -.14)), (F['still'], (-.95, .08, -.56), 'hit'), (F['still'] + .1, (-.96, .13, -.56)), (F['still'] + .2, (-.98, .1, -.57))],
  'footN': [(0, (.15, .075, .11)), (.08, (.2, .12, .11)), (.3, (.42, .72, .14)), (F['slam'], (.32, .94, .16)), (.76, (.48, .5, .18)), (F['slam2'] + .03, (.47, .06, .17), 'hit'), (1.03, (.45, .12, .17)), (1.12, (.47, .065, .17)), (F['cough1'], (.47, .065, .17)), (F['cough1'] + .08, (.47, .075, .17)), (F['cough1'] + .3, (.47, .065, .17))],
  'footF': [(0, (-.13, .075, -.11)), (.08, (-.08, .1, -.11)), (.3, (.3, .5, -.14)), (F['slam'], (.38, .74, -.18)), (.74, (.48, .4, -.18)), (F['slam2'] - .05, (.47, .06, -.18), 'hit'), (F['slam2'] + .06, (.45, .11, -.18)), (F['slam2'] + .15, (.47, .06, -.18))],
  'kneeN': [(0, (.9, .6, .2)), (F['slam'], (.2, 1.9, .35)), (F['slam2'], (.1, 1.2, .7)), (F['still'], (.1, 1.18, .78))],
  'kneeF': [(0, (.9, .6, -.2)), (F['slam'], (.2, 1.9, -.35)), (F['slam2'], (.1, 1.25, -.55)), (F['still'], (.15, 1.25, -.55))],
  'elbowN': [(0, (-.8, .8, .5)), (.3, (-.6, .6, 1.0)), (F['slam2'], (-1.0, .2, 1.4))],
  'elbowF': [(0, (-.8, .8, -.5)), (.3, (-.6, .6, -1.0)), (F['slam2'], (-1.1, .2, -1.4))],
}
for n, ks in KEYS.items(): FALLKEYS.setdefault(n, []).extend((k[0] + DT, *k[1:]) for k in ks if k[0] > M['heave1'] - .1)  # from the first heave on it is the same scene, the worm above all
SCENE = sys.argv[sys.argv.index('--scene') + 1] if '--scene' in sys.argv else 'wither'
if SCENE == 'fall': KEYS, MARKS, M, END = FALLKEYS, FALL, FALL, round(END + DT, 3)
JOINTS = ['pelvis', 'torso', 'head', 'uaN', 'faN', 'uaF', 'faF', 'thN', 'shN', 'thF', 'shF']


def curves(o):
    a = o.animation_data; return a.action.layers[0].strips[0].channelbag(a.action_slot).fcurves


def controls(root):
    """the empties that carry the animation, each with its keys on real curves"""
    C = {}
    for n, ks in KEYS.items():
        e = bpy.data.objects.new('CTRL_' + n, None); bpy.context.collection.objects.link(e); e.parent = root; e.empty_display_size = .06; e.empty_display_type = 'ARROWS' if '.' in n else 'SPHERE'; C[n] = e
        path = 'rotation_euler' if '.' in n else 'location'
        for k in ks: setattr(e, path, k[1]); e.keyframe_insert(path, frame=k[0] * FPS)
        for f in curves(e):
            for p, k in zip(f.keyframe_points, ks):
                p.handle_left_type = p.handle_right_type = 'AUTO_CLAMPED'; how = k[2] if len(k) > 2 else ''
                if how == 'lin': p.interpolation = 'LINEAR'
                if how == 'in': p.interpolation = 'QUAD'; p.easing = 'EASE_IN'
            for i, k in enumerate(ks):  # a thing that lands: it comes in fast and stops dead
                if len(k) > 2 and k[2] == 'hit' and i: q = f.keyframe_points[i - 1]; q.interpolation = 'QUAD'; q.easing = 'EASE_IN'
            f.update()
    return C


def hinge(up, low, back):
    """the turn of the upper bone (its rest points down) whose hinge bends toward the lower one"""
    y = -up.normalized(); z = (low.cross(up) if back else up.cross(low)).normalized(); x = y.cross(z).normalized(); z = x.cross(y); return Matrix((x, y, z)).transposed()


def limb(shoulder, target, pole, l1, l2, back):
    d = target - shoulder; L = min(max(d.length, abs(l1 - l2) + .02), (l1 + l2) * .995); d.normalize(); p = pole - shoulder; p = p - d * p.dot(d); p.normalize()
    a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(1e-6, l1 * l1 - a * a)); m = d * a + p * h; e = d * L - m
    k = math.acos(max(-1, min(1, m.normalized().dot(e.normalized())))); return hinge(m, e, back), (-k if back else k)


def bake(sp, J, C):
    """controls -> joints, a key on every frame"""
    s = bpy.context.scene; F = round(END * FPS); last = {}; Q = {n: [] for n in JOINTS}; hips = []; worm = []; travel = []; hand = sp['fa'] + .02
    for n in JOINTS: J[n].rotation_mode = 'QUATERNION'
    for f in range(F + 1):
        s.frame_set(f); t = f / FPS; at = lambda n: C[n].location.copy(); turn = lambda n: C[n].rotation_euler.to_matrix()
        alive = 1 - min(1, max(0, (t - M['still'] + .6) / .5)); br = math.sin(t * 5.2) * alive  # it pants, less and less
        P = at('hips'); Rp = turn('hips.turn'); Rt = Rp @ Euler((0, 0, br * .035), 'XYZ').to_matrix() @ turn('chest.turn'); Rh = Rt @ Euler((0, 0, -br * .03), 'XYZ').to_matrix() @ turn('head.turn')
        chest = P + Rp @ Vector((0, .06, 0)); R = dict(pelvis=Rp, torso=Rp.inverted() @ Rt, head=Rt.inverted() @ Rh)
        for u, fo, side, h, e in (('uaN', 'faN', 1, 'handN', 'elbowN'), ('uaF', 'faF', -1, 'handF', 'elbowF')):
            sh = chest + Rt @ Vector((-.01, .4, side * sp['sw'])); Ru, k = limb(sh, at(h), at(e), sp['ua'], hand, False); R[u] = Rt.inverted() @ Ru; R[fo] = Euler((0, 0, k), 'XYZ').to_matrix()
        for th, sh_, side, ft, kn in (('thN', 'shN', 1, 'footN', 'kneeN'), ('thF', 'shF', -1, 'footF', 'kneeF')):
            hp = P + Rp @ Vector((0, -.03, side * sp['hw'])); Ru, k = limb(hp, at(ft), at(kn), sp['th'], sp['sh'], True); R[th] = Rp.inverted() @ Ru; R[sh_] = Euler((0, 0, k), 'XYZ').to_matrix()
        for n in JOINTS:
            q = R[n].to_quaternion()
            if n in last and q.dot(last[n]) < 0: q.negate()
            last[n] = q; Q[n].append(q.copy()); J[n].rotation_quaternion = q; J[n].keyframe_insert('rotation_quaternion', frame=f)
        go = at('travel').x if 'travel' in C else 0; travel.append(go); J['pelvis'].location = P + Vector((go, 0, 0)); J['pelvis'].keyframe_insert('location', frame=f); hips.append(P)
        if f >= int(M['burst'] * FPS + .5): worm.append([at(f'worm{i}') for i in range(4)])
    return Q, hips, worm, travel


def spine(k, t, n=14):
    """evenly spaced points along the worm, head first: the curve through its knots, writhing, and in the light a corkscrew"""
    c = [k[0] * 2 - k[1], *k, k[3] * 2 - k[2]]; pts = []
    for i in range(3):
        a, b_, c_, d = c[i:i + 4]
        for j in range(24): u = j / 24; pts.append(.5 * (2 * b_ + (c_ - a) * u + (2 * a - 5 * b_ + 4 * c_ - d) * u * u + (3 * b_ - a - 3 * c_ + d) * u ** 3))
    pts.append(k[3]); pts = np.array([p[:] for p in pts])[::-1]; q = np.linspace(0, 1, len(pts)); env = np.minimum(1, q * 5) * np.minimum(1, (1 - q) * 4); out = min(1, max(0, (t - M['burst']) / .4)); lift = min(1, max(0, (t - M['up'] + .15) / .5)); hold = 1 - lift
    T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; S_ = np.cross(T, [0, 0, 1.]); S_ /= np.linalg.norm(S_, axis=1)[:, None] + 1e-9; U = np.cross(T, S_); a = q * (7 + 5 * lift) + t * (7 + 7 * lift); r = env * out * (.055 + .1 * lift)
    pts = pts + S_ * (r * np.sin(a))[:, None] + U * (r * np.cos(a) * (.6 + .4 * lift))[:, None]; pts[-1] = k[0][:]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, s[-1], n), s, pts[:, i]) for i in range(3)], 1), s[-1]


LEN, FAT = 2.1, .098  # how long and how thick it is (js/battle/wither.js has the same numbers)


def paint(o, col, rough):
    m = bpy.data.materials.new('wet'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = rough; o.data.materials.append(m)
    if col is None: n = m.node_tree.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'Col'; m.node_tree.links.new(n.outputs['Color'], p.inputs['Base Color'])
    else: p.inputs['Base Color'].default_value = (*(kit.rgb(col) ** 2.2), 1)
    return p


def worm_mesh(root, worm):
    """the worm for the renders, a copy of the game's own (js/tutorial/wormbody.js): rings of muscle, keyed as shapes, a mouth of hooks, two feelers"""
    N, R = 120, 16; tube = []; s0 = int(M['burst'] * FPS + .5); ang = np.arange(R) / R * 2 * np.pi; head = bpy.data.objects.new('wormhead', None); bpy.context.collection.objects.link(head); head.parent = root; head.rotation_mode = 'QUATERNION'; hid = [head]
    for i, k in enumerate(worm):
        t = (s0 + i) / FPS; L, l = spine(k, t, N); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; S_ = np.cross(T, [0, 0, 1.]); S_ /= np.linalg.norm(S_, axis=1)[:, None] + 1e-9; U = np.cross(T, S_)
        s = np.linspace(0, l, N); q = s / LEN; nose = np.minimum(1, s / .1); belt = (s > .42) & (s < .6); r = FAT * np.sqrt(nose * (2 - nose)) * (.35 + .65 * np.clip(1 - q, 0, 1) ** .55) * np.where(belt, 1.1, .84 + .16 * np.sqrt(np.abs(np.sin(s * 42)))); r[-1] = 0
        tube.append((L[:, None] + r[:, None, None] * (np.cos(ang)[None, :, None] * S_[:, None] + np.sin(ang)[None, :, None] * U[:, None])).reshape(-1, 3))
        head.location = L[0]; head.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(Vector(L[0] - L[4])); head.scale = (FAT / .215,) * 3
        for c in ('location', 'rotation_quaternion', 'scale'): head.keyframe_insert(c, frame=s0 + i)
    f = [(i * R + m, i * R + (m + 1) % R, (i + 1) * R + (m + 1) % R, (i + 1) * R + m) for i in range(N - 1) for m in range(R)]
    me = bpy.data.meshes.new('worm'); me.from_pydata(tube[0].tolist(), [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); o = bpy.data.objects.new('worm', me); bpy.context.collection.objects.link(o); o.parent = root; hid.append(o)
    s = np.linspace(0, LEN, N)[:, None, None]; seam = np.sqrt(np.abs(np.sin(s * 42))); pale, flesh, dark, pink = (kit.rgb(c) ** 2.2 for c in (0xb08a70, 0x7a4f3c, 0x2a1410, 0x8a3428)); up = (np.sin(ang) * -.5 + .5)[None, :, None]
    c = pale + (flesh - pale) * (.3 + up * .6); c = c + (dark - c) * ((1 - seam) * .7 + .15 * up); c = np.where((s > .42) & (s < .6), c * .4 + pink * .6, c); a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.broadcast_to(c, (N, R, 3)), np.ones((N, R, 1))], 2).astype(np.float32).ravel()); paint(o, None, .22)
    o.shape_key_add(name='Basis')
    for i, v in enumerate(tube):
        k = o.shape_key_add(name=f'f{i}'); k.data.foreach_set('co', v.astype(np.float32).ravel())
        for d, w in ((-1, 0), (0, 1), (1, 0)): k.value = w; k.keyframe_insert('value', frame=s0 + i + d)
    def add(col, at, rot, scale):
        q = bpy.context.object; q.parent = head; q.location = at; q.rotation_euler = rot; q.scale = scale; paint(q, col, .35); hid.append(q)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.12, segments=16, ring_count=12); add(0x1a0606, (.02, 0, 0), (0, 0, 0), (.5, 1, 1))
    for i in range(9): w = i / 9 * math.tau; bpy.ops.mesh.primitive_cone_add(radius1=.022, depth=.13, vertices=8); add(0xd9cba4, (.09, math.cos(w) * .12, math.sin(w) * .12), Vector((0, 0, 1)).rotation_difference(Vector((1, -math.cos(w) * .5, -math.sin(w) * .5))).to_euler(), (1, 1, 1))
    for z in (1, -1): bpy.ops.mesh.primitive_cone_add(radius1=.024, depth=.4, vertices=8); add(0x7a5a44, (.04, .2, .16 * z), Vector((0, 0, 1)).rotation_difference(Vector((.75, .5, .45 * z))).to_euler(), (1, 1, 1))
    for q in hid:
        for fr, h in ((0, True), (s0 - 1, True), (s0, False)): q.hide_render = q.hide_viewport = h; q.keyframe_insert('hide_render', frame=fr); q.keyframe_insert('hide_viewport', frame=fr)


def lights():
    """what the game does with light, for the renders: the green shaft from the sky"""
    L = bpy.data.lights.new('beam', 'SPOT'); L.color = (.3, 1, .42); L.spot_size = .22; L.spot_blend = .8; L.shadow_soft_size = .3; o = bpy.data.objects.new('beam', L); bpy.context.collection.objects.link(o); o.location = (-.75, 0, 9)
    for t, e in ((0, 0), (M['beam'], 0), (M['beam'] + .3, 9000), (M['gone'] - .2, 12000), (M['gone'] + .2, 0)): L.energy = e; L.keyframe_insert('energy', frame=t * FPS)


def floor_check(J, parts):
    """how far every part goes under the floor (it should lie on it, not in it): the lowest point at a few moments"""
    s = bpy.context.scene
    for t in sorted({0, *M.values(), END}):
        s.frame_set(round(t * FPS)); low = {n: min((np.array(o.matrix_world)[2, :3] @ np.array([v.co for v in o.data.vertices]).T) + o.matrix_world[2][3]) for n, o in parts.items()}; print('floor %.2f' % t, ' '.join(f'{n}:{v:+.3f}' for n, v in low.items()))


def write(Q, hips, worm, travel):
    """the game's axes: ahead is z, up is y, the near side is -x"""
    r = lambda v, k: int(round(v * k)); out = dict(fps=FPS, frames=len(hips), marks=MARKS, hips=[[r(p.x, 1e4), r(p.y, 1e4), r(p.z, 1e4)] for p in hips], turn={n: [v for q in Q[n] for v in (r(-q.z, 1e4), r(q.y, 1e4), r(q.x, 1e4), r(q.w, 1e4))] for n in JOINTS}, worm=[])
    if any(travel): out['travel'] = [r(v, 1e4) for v in travel]
    for i, k in enumerate(worm): L, l = spine(k, M['burst'] + i / FPS, 16); out['worm'].append([r(l, 1e3)] + [r(v, 1e3) for p in L for v in p])
    d = os.path.join(HERE, '../../assets/anim'); os.makedirs(d, exist_ok=True); p = os.path.join(d, SCENE + '.json'); json.dump(out, open(p, 'w'), separators=(',', ':')); print('wrote', os.path.getsize(p) // 1024, 'KB,', len(hips), 'frames,', len(worm), 'of the worm')


if __name__ == '__main__':
    A = sys.argv[1:]; s = b.fresh(); s.render.fps = FPS; s.frame_end = round(END * FPS); quick = not ({'--shot', '--save'} & set(A)); B = cast.CAST['host_guard' if '--guard' in A else 'host']()
    root = bpy.data.objects.new('host', None); bpy.context.collection.objects.link(root); root.matrix_world = b.TURN; J = b.joints(B, root); C = controls(root); Q, hips, worm, travel = bake(B.sp, J, C); write(Q, hips, worm, travel)
    for n, t in MARKS.items(): s.timeline_markers.new(n, frame=round(t * FPS))
    if quick: sys.exit()
    b.RES = float(A[A.index('--res') + 1]) if '--res' in A else .012; s.frame_set(0)
    parts = {n: b.obj('host_' + n, m, J[n]) for n, m in b.sculpt(B, b.RES).items()}; worm_mesh(root, worm); lights()
    if '--floor' in A: floor_check(J, parts)
    os.makedirs(b.OUT + '/shots', exist_ok=True); cam = dict(tgt=(-.35, 0, .72), dist=5.4, size=(480, 330), az=62, el=9, lens=62, spp=8)
    if '--shot' in A:
        for t in [float(x) for x in A[A.index('--shot') + 1:] if x.replace('.', '').isdigit()]: s.frame_set(round(t * FPS)); go = travel[round(t * FPS)]; b.shot(b.OUT + f'/shots/{SCENE[0]}_{t:05.2f}.png', **{**cam, 'tgt': (cam['tgt'][0] + go, *cam['tgt'][1:])})
    if '--save' in A: s.frame_set(round((M['burst'] + .35) * FPS)); b.shot(b.OUT + f'/shots/{SCENE}.png', **{**cam, 'size': (1280, 720)}); s.frame_set(0); bpy.ops.wm.save_as_mainfile(filepath=b.OUT + f'/blend/{SCENE}.blend', compress=True)
