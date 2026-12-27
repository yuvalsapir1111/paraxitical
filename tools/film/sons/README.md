# The Lord's children: the opening film without bells (a draft for review, not used by the game)

About 68 seconds. The words are Yuval's. The picture is `../js/film/sons.js`, filmed with the game's own engine; the voice is a
free text-to-speech model made lower and put in a great room; the effects are the game's own bank (`assets/sfx`).

1. Copy the game to a folder, copy `tools/film/js/film` into its `js`, and serve it on port 8797.
2. `node shoot.js still out 5,20,55` for stills; `W=1280 node shoot.js run frames 0 1628 3 0 auto` for the frames (run it with
   offsets 0, 1 and 2 at once: each takes every third frame). Playwright is needed.
3. In this folder: `python say.py` (needs `kokoro-onnx`, with `kokoro-v1.0.onnx` saved as `k.onnx` and `voices-v1.0.bin` as `v.bin`),
   `python lord.py`, `python mix.py` (writes `sons.wav`), `python subs.py` (writes `sons.ass`; it uses the font Cinzel).
4. `ffmpeg -framerate 24 -i frames/%04d.jpg -i sons.wav -vf ass=sons.ass -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac out.mp4`

`cues.json` says when each line is spoken and what is written on the screen. To use a real voice, replace the `lord_*.wav` files.
