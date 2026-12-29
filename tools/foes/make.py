"""python make.py <foe...> [--lite] [--jobs=4]    sculpts foes into raw/ ; then: BODY=18000 node ../blender/pack.mjs "$PWD/raw" <foe...>"""
import sys, os, time, subprocess, json
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here); sys.path.insert(0, here)
A = [a for a in sys.argv[1:] if a[:2] != '--']; lite = '--lite' in sys.argv; jobs = int(([a[7:] for a in sys.argv if a[:7] == '--jobs='] or [4])[0])
if len(A) != 1:
    import sea, flesh, church, air
    A = A or [*sea.FOES, *flesh.FOES, *church.FOES, *air.FOES]; run = []; bad = []
    while A or run:
        while A and len(run) < jobs: n = A.pop(0); run.append((n, subprocess.Popen([sys.executable, __file__, n] + (['--lite'] if lite else []), env={**os.environ, 'OMP_NUM_THREADS': '1'}, stderr=open('raw_%s.err' % n, 'w'))))
        for n, p in list(run):
            if p.poll() is not None: run.remove((n, p)); (bad.append(n) if p.returncode else os.remove('raw_%s.err' % n))
        time.sleep(.2)
    print('failed:', bad); sys.exit(bool(bad))
from bits import *
import sea, flesh, church, air, folk # (folk: the people of the films, only when asked for by name)
n = A[0]; fn = {**sea.FOES, **flesh.FOES, **church.FOES, **air.FOES, **folk.FOLK}[n]; t = time.time(); B = fn(); lit = set(B.opts.get('lit', {})); z = 1.8 if lite else 1.
for q in [q for q in B.S if q not in B.X and not any(not (o.get('sub') or o.get('tint')) for o in B.S[q].ops)]: print('empty part', q); del B.S[q]
B.res = {**getattr(B, 'res', {}), **{q: .003 for q in lit}}
parts = carve(B, [*B.S, *[k for k in B.X if k not in B.S]], .0078, z, lit); J = place(B); t1 = time.time(); ao = shadows(parts, J, skip=lit, rays=12 if lite else 24, g=.016 if lite else .012)
for k, M in parts.items():
    if k not in lit: lo = np.where((M['p'] == PAT['skin']) & (k == 'head'), B.opts.get('face', .32), .26); M['c'] = np.clip(M['c'] * (lo + (1 - lo) * np.clip(ao[k], 0, 1) ** .9)[:, None], 0, 1)
# how long a step the robe allows (js/battle/motion.js)
STRIDE = dict(sea_octopus=.22, sea_anchor=.6, sea_helmsman=.6, flesh_maggot=.4, flesh_half=.4, flesh_throats=.4, flesh_twins=.42, church_saint=.4, church_censer=.4, church_seraph=.42, church_templar=.45, church_bellhead=.55, church_gate=.6, church_stone=.42)
if n in STRIDE: B.sp['stride'] = STRIDE[n]
B.opts.pop('face', None); os.makedirs('raw', exist_ok=True); h = dict(meta=dict(sp={**B.sp, 'skin': int(B.sp['skin'])}, opts={**B.opts, **({'weapon': B.weapon} if B.weapon else {})}), parts={})
with open('raw/' + n + '.bin', 'wb') as f:
    for k, M in parts.items():
        h['parts'][k] = dict(n=len(M['v']), t=len(M['f']), o=f.tell())
        for a in (M['v'].astype('<f4'), kit.normals(M).astype('<f4'), M['c'].astype('<f4'), M['p'].astype('<f4'), M['f'].astype('<u4')): f.write(a.tobytes())
json.dump(h, open('raw/' + n + '.json', 'w'), default=float); print(n, sum(len(M['v']) for M in parts.values()), 'verts, sculpt %.0fs shadows %.0fs' % (t1 - t, time.time() - t1), flush=True)
