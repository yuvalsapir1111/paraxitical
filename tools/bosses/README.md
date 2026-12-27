# The great ones, sculpted in code

The Bell Abbot (`abbot.py`), the Mother of Hooks (`mother.py`), the Choir Colossus (`colossus.py`) and the Rival Parasite (`rival.py`). `studio.py` holds the clay, the surfaces and the baked shadows, `crowd.py` the faces and the screaming heads. Needs Python 3 with NumPy and SciPy, and Node.

From this folder, for one of them (a few minutes, on all cores):

    python make.py motherHooks
    node ../blender/pack.mjs "$PWD/raw" motherHooks

The second line writes `assets/models/motherHooks.bin` and its line in `index.json`, with about 30,000 vertices (`BOSS=56000` before it: more). `--lite` after the name sculpts quickly and coarsely, to look at a pose. How the parts move is in `js/sculpt/dress25.js` (`stirParts`). The pictures in the menus are `assets/bosses/*3d.webp`; the classic look (`?look=classic`) keeps its paintings.
