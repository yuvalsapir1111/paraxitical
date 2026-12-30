# The game's films

The film before the opening is **`sons/`**: `assets/film/opening.mp4`, 67 s, 1280x720, 24 fps, played by `js/tutorial/film.js`. How to make it: `sons/README.md`.
The film of each great one, played when its land opens on the map, is **`falls/`**: `assets/film/mother.mp4`, `colossus.mp4` and `abbot.mp4`, 22 s each, played by `js/ui/bossfilm.js`. How to make them: `falls/README.md`.

The films are all shot with the game's own engine, sets and great ones, by the pictures' code in `js/film`:

- `js/film/sons.js`: the new film. `moves.js`: poses, cameras, lights. `props.js`: chains, sparks, fog. `eye.js`: the Eye. `rig.js`: arms that reach.
- `js/film/tolls.js`, `sound/`, `tt.mjs`: *Three Tolls*, the first film (three bells that burn the Eye). It told the game's old story and is no longer in the game
  (December 27); its file is in the git history (`assets/film/three-tolls.mp4`). The new film still uses its stages, props and lights.

**The three traitors in the game** (`assets/story`, the scene `threeScene` in `js/ui/story.js`): the film's big shot taken apart into layers by
`js/film/traitors.js`. Copy the game to a folder, copy `js/film` into its `js`, serve it on port 8797, and in this folder:

```
node traitors.mjs sky 1440 810 "calm=sky({pain:0,open:0.55,t:0,show:.75})" "rage=sky({pain:.9,open:.92,t:3,pup:.024})" "rage2=sky({pain:.9,open:.92,t:9,pup:.024})" "hurt=sky({pain:1,open:.2,t:5})"
node traitors.mjs boss 900 957 "m=lit(0)" "mg=glow(0)" "a=lit(1)" "ag=glow(1)" "c=lit(2)" "cg=glow(2)"
python traitors.py . ../../assets/story
```

The same three dead (`<id>-dies.webp`): the second body hangs limp from the light in its chest and falls, 20 pictures of a real fall in one strip. For each of
`motherHooks`, `choirColossus`, `bellAbbot`; the last line prints the numbers for `FALL` in `js/ui/story.js`. The copy on port 8797 needs the second bodies
(`assets/models/<id>2.bin`, from the game).

```
node dying.mjs motherHooks frames 2
python dying.py frames motherHooks ../../assets/story
```
