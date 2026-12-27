# Three Tolls, the film before the opening

`assets/film/three-tolls.mp4`: 16.9 s, 1920x1080, 30 fps, filmed with the game's own engine, sets and great ones; played by `js/tutorial/film.js`. The story, the cuts and the three blows (4.60, 8.40, 12.70 s) follow a first film by Astra. It ends on the Eye, open and wet; the tear is the game's own (`js/tutorial/tear.js`).

- `js/film/tolls.js`: the stages, the lens and the light, everything as a function of time. `moves.js`: poses, cameras, lights. `props.js`: bell, beam, chains, sparks, fog. `eye.js`: the Eye. `rig.js`: arms that reach.
- To film again: copy `js/film` into the `js` folder of a copy of the game and serve that copy on port 8797; then, here: `node tt.mjs run frames 0 507 auto` (about eight minutes, needs Chrome), `python sound/sound.py`, `bash sound/encode.sh frames tolls.wav ../../assets/film/three-tolls.mp4`. `node tt.mjs still look 4.6,8.4` takes single pictures.
- If the last picture changes, tell `film.js` where the iris is in it (`IRIS`).
- Sounds: the game's own CC0 bank (`assets/sfx`); the organ chord is made in `sound.py`.
