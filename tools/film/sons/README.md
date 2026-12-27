# The Lord's children: the opening film without bells (a draft for review, not used by the game)

About 67 seconds. The words are Yuval's, and so is the recorded voice (`voice.mp3`: not in the repository, ask Yuval for it). The
picture is `../js/film/sons.js`, filmed with the game's own engine; the effects are the game's own bank (`assets/sfx`).

1. Copy the game to a folder, copy `tools/film/js/film` into its `js`, and serve it on port 8797.
2. `node shoot.js still out 5,20,55` for stills; `WARP=warp.json W=1280 node shoot.js run frames 0 1606 3 0 auto` for the frames (run
   it with offsets 0, 1 and 2 at once: each takes every third frame). Playwright is needed.
3. In this folder, with `voice.mp3` in it: `python mix.py` (writes `sons.wav`), `python subs.py` (writes `sons.ass`; font: Cinzel).
4. `ffmpeg -framerate 24 -i frames/%04d.jpg -i sons.wav -vf ass=sons.ass -c:v libx264 -crf 22 -pix_fmt yuv420p -c:a aac out.mp4`

`warp.json` says how each shot is stretched so that it fits the voice, and `cues.json` when each line is spoken in the recording.
