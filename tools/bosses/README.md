# The great ones, sculpted in code

The Bell Abbot (`abbot.py`), the Mother of Hooks (`mother.py`), the Choir Colossus (`colossus.py`) and the Rival Parasite (`rival.py`). `second.py` holds what the Abbot and the Colossus turn into at half their health (`bellAbbot2`, `choirColossus2`), with the parts that belong to no body: the pieces of the bell, the cross, the two halves of the cocoon. The Mother's second body (`motherHooks2`) is in `mother.py`. `studio.py` holds the clay, the surfaces and the baked shadows, `crowd.py` the faces and the screaming heads. Needs Python 3 with NumPy and SciPy, and Node.

From this folder, for one of them (a few minutes, on all cores):

    python make.py motherHooks
    node ../blender/pack.mjs "$PWD/raw" motherHooks

The second line writes `assets/models/motherHooks.bin` and its line in `index.json`, with about 30,000 vertices (`BOSS=56000` before it: more). `--lite` after the name sculpts quickly and coarsely, to look at a pose. How the parts move is in `js/sculpt/dress25.js` (`stirParts`), and for the second bodies in `js/sculpt/second.js`. The pictures in the menus are `assets/bosses/*3d.webp`; the classic look (`?look=classic`) keeps its paintings.
