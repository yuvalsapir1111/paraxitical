# The Lord's children: the film before the opening (`assets/film/opening.mp4`)

67 seconds, of which the game shows 65: at the flash where the tear lands (64.85 s, `END` in `js/tutorial/film.js`) its own field takes over. The words are Yuval's, and so is the recorded voice (`voice.mp3`: not in the repository, ask Yuval for it). The
picture is `../js/film/sons.js`, filmed with the game's own engine; the effects are the game's own bank (`assets/sfx`).

1. Copy the game to a folder, copy `tools/film/js/film` into its `js`, and serve it on port 8797.
2. `node shoot.js still out 5,20,55` for stills; `WARP=warp.json W=1280 node shoot.js run frames 0 1606 3 0 auto` for the frames (run
   it with offsets 0, 1 and 2 at once: each takes every third frame). Playwright is needed.
3. In this folder, with `voice.mp3` in it: `python mix.py` (writes `sons.wav`), `python subs.py` (writes `sons.ass`; font: Cinzel).
4. For the game, without written words (the game writes them itself, sharp at any size: `SAID` in `js/tutorial/film.js`):
   `ffmpeg -framerate 24 -i frames/%04d.jpg -i sons.wav -c:v libx264 -preset veryslow -crf 25 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart opening.mp4`
   To watch it by itself, add `-vf ass=sons.ass`.

`warp.json` says how each shot is stretched so that it fits the voice, and `cues.json` when each line is spoken in the recording. When it
changes, change `SAID` with it.
