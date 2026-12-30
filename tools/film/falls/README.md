# The three falls: the film of each great one, played when its land opens on the map (`assets/film/mother.mp4`, `colossus.mp4`, `abbot.mp4`)

About 22 seconds each, 1280x720, 24 fps, played by `js/ui/bossfilm.js`. The words and the voice are Yuval's (December 29; the recordings are not in the
repository, ask Yuval for them). Each shows what the voice says: the child in its first shape, how it fell, and the great one sending every kind of foe of its land.

- `../js/film/falls.js`: what the three share (the people and foes, how they walk and stand, light, water, bugs, one frame of film).
- `../js/film/fall_mother.js`, `fall_colossus.js`, `fall_abbot.js`: one film each, shot by shot. A shot is a function of the time alone, so any frame can be taken by itself.
- `../../foes/folk.py`: the people who are only in these films (the young woman, the monk, two brothers, the Pope).

1. Copy the game to a folder, copy `tools/film/js/film` into its `js`, and serve it on port 8797.
2. The films' people: in `tools/foes`, `python make.py film_maiden film_monk film_brotherA film_brotherB film_pope`, then `OUT=<that copy>/assets/models BODY=60000 node
   tools/blender/pack.mjs tools/foes/raw film_maiden film_monk film_brotherA film_brotherB film_pope` (`BODY=110000` for the maiden, who is seen from close by). The game itself does not need them.
3. `node shoot.js still mother out/s 1,5,9` for stills; `W=1280 node shoot.js run mother frames 0 518 3 0 auto` for the frames (offsets 0, 1 and 2 at once: each takes
   every third frame). The Mother has 518 frames, the Colossus 538, the Abbot 521.
4. `python mix.py mother <the voice> mother.wav`: the voice, 0.6 s into the film, over the great one's own song and effects out of the game's bank.
5. `ffmpeg -framerate 24 -i frames/%04d.jpg -i mother.wav -c:v libx264 -preset veryslow -crf 25 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart -shortest mother.mp4`

The words under the picture are written by the game (`FILMS` in `js/ui/bossfilm.js`). When a recording changes, change their times, and the shots' (`shots` in each film), with it.

## The last film (`../js/film/win.js`, December 30)

When the third of them is dead: 57 s, 1368 frames, `run win frames 0 1368 4 0 auto` (offsets 0 to 3); its people are all in the game already. The great ones in it are the second bodies, dead
(`js/battle/fall.js`, the same falls as in the fight). `python mix.py win <the voice> win.wav` mixes it over the menu's song; the voice starts half a second in. When the recording changes, set the lengths of the shots (`shots`),
the sounds (`mix.py`) and the words (`FILMS.win` in `js/ui/bossfilm.js`) to it. A shot that only moves need not be filmed again: move it by whole pictures (1/24 s), give it the `clock` it was
filmed at, and rename its frames.

Several processes film the same shot, each its own pictures, so a body must come out the same in every one of them, or it trembles from picture to picture: what is built with chance in it goes through `same()`
(`../js/film/sons.js`), which builds it twice and keeps the second. The last picture, the world that opens, is a shader of its own (`../js/film/world.js`).

## The clips of the Tower's practice climb (`assets/film/tower-*.mp4`, December 30; no longer in the game: the climb is shorter without them)

Filmed the same way (`../js/film/tower.js`, once played by `js/ui/towerlesson.js`), with people the game already has, so step 2 is not needed. No voice, and it runs 1.15 times faster than its shots are written:
`SPEED=1.15 W=1280 node shoot.js run tower frames 0 440 3 0 auto` (offsets 0, 1, 2) and `python mix.py tower - tower.wav`. The game used four pieces of it, cut with `-ss <from> -t <length>` before both
inputs of the ffmpeg line above, the sound faded out over the last 0.25 s: win 2.375 + 2.6, up 5.083 + 3.5, leave 11.25 + 2.55, die 13.875 + 4.2.
The two pictures `assets/ui/tower-leave.webp` and `tower-die.webp` are the stills at 15.2 and 18.25.
