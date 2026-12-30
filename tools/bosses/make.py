import sys, os, pickle, importlib, studio
MOD = dict(bellAbbot='abbot', motherHooks='mother', choirColossus='colossus', rivalParasite='rival', bellAbbot2='second', choirColossus2='second', motherHooks2='mother')
lite = '--lite' in sys.argv; w = [a for a in sys.argv if a.startswith('--worker=')]
for n in [a for a in sys.argv[1:] if a[:2] != '--']:
    fn = getattr(importlib.import_module(MOD[n]), n)
    if w:
        k, of = map(int, w[0][9:].split('/')); B = fn(); os.makedirs('raw', exist_ok=True)
        pickle.dump(studio.carve(B, studio.share(B, k, of), .0076, 1.9 if lite else 1., set(B.opts.get('lit', {}))), open('raw/%s.part%d' % (n, k), 'wb'))
    else: studio.build(n, fn, 'raw', lite=lite)
