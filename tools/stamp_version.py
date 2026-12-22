# Stamps every script and stylesheet in index.html with a fingerprint of its contents, so a browser never mixes a
# freshly downloaded file with an old cached one after an update (that mix stops the game from starting, which showed
# up in Chrome: it keeps cached scripts longer than Edge).
#
# Run it before every commit that changes js/ or css/:   python3 tools/stamp_version.py
# It rewrites the import map between the HB-VERSIONS markers in index.html, and the ?v= on main.js and each css/ file.
import hashlib, json, os, re, sys

ADDONS = ['postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/ShaderPass', 'postprocessing/UnrealBloomPass', 'utils/BufferGeometryUtils']
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')

def fp(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]

def main():
    # every module under js/, sub-folders included (js/sculpt/...), as paths relative to js/
    js = sorted(os.path.relpath(os.path.join(d, f), os.path.join(ROOT, 'js')).replace(os.sep, '/')
                for d, _, fs in os.walk(os.path.join(ROOT, 'js')) for f in fs if f.endswith('.js'))
    THREE = f'./js/lib/three.js?v={fp("js/lib/three.js")}'
    imports = {
        'three': THREE, # three.js and its add-ons are one file (tools/vendor/three-entry.js)
        **{f'three/addons/{a}.js': THREE for a in ADDONS},
    }
    # every game module, addressed the way the modules import each other (./data.js from js/ resolves to ./js/game/data.js)
    for f in js:
        imports[f'./js/{f}'] = f'./js/{f}?v={fp("js/" + f)}'
    block = '<script type="importmap">\n' + json.dumps({'imports': imports}, indent=1) + '\n</script>'
    # ask for every script at once, instead of finding them one import at a time
    block += ''.join(f'\n<link rel="modulepreload" href="{u}">' for u in dict.fromkeys([THREE, *(imports[f'./js/{f}'] for f in js)]))
    html = open(INDEX, encoding='utf-8').read()
    html, n = re.subn(r'<!-- HB-VERSIONS -->.*?<!-- /HB-VERSIONS -->',
                      f'<!-- HB-VERSIONS -->\n{block}\n<!-- /HB-VERSIONS -->', html, flags=re.S)
    if n != 1:
        sys.exit('index.html has no <!-- HB-VERSIONS --> block')
    html = re.sub(r'src="js/main\.js(\?v=[0-9a-f]+)?"', f'src="js/main.js?v={fp("js/main.js")}"', html)
    # every stylesheet in css/, linked from index.html
    html = re.sub(r'href="(css/[\w-]+\.css)(\?v=[0-9a-f]+)?"', lambda m: f'href="{m.group(1)}?v={fp(m.group(1))}"', html)
    open(INDEX, 'w', encoding='utf-8').write(html)
    print(f'stamped {len(js)} scripts and the stylesheets')

if __name__ == '__main__':
    main()
