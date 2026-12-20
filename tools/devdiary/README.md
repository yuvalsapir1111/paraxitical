# PARAXITICAL dev diary video

A 2-minute dev diary that follows the game from the first 2D build (HOSTBOUND, Dec 15) to the 3D game, using the
playtest notes from the OYO Studios Playtester Log. The style matches the Iron Lotus dev diary: chapter badges,
version tags, gold captions, "The Playtest Times" quote cards, red stamps.

Two parts:

- `capture/`: records gameplay from any version of the game. The page's clock is virtual, so each frame
  is rendered at a steady 30 fps even on a slow machine or a software renderer. A scripted hand (`bot.js`) grabs,
  throws, slams, and draws Ground and Vortex through real mouse events. `music.js` records the game's own synthesized
  music (title, battle, boss).
- `remotion/`: the edit itself ([Remotion](https://www.remotion.dev)). `src/DevDiary.tsx` is the timeline and
  `src/ui.tsx` holds the look (tags, captions, quote cards, stamps, banners).

## Make the video again

1. Serve the versions you want to film, each on its own port. Use a git worktree for an old build:
   ```bash
   git worktree add ../px-v1 4c19fce      # first playable, 2D
   git worktree add ../px-2d 1d64c05      # last 2D build before the 3D update
   (cd ../px-v1 && python3 -m http.server 8767) &
   (cd ../px-2d && python3 -m http.server 8766) &
   python3 -m http.server 8765 &          # the current game, from the repo root
   ```
2. Record the clips and music (they go into `remotion/public/clips` and `remotion/public/audio`):
   ```bash
   cd tools/devdiary/capture && npm install
   node v1.js 8767 v1 /js/render.js 14
   node v1.js 8766 old2d /js/render.js 14
   node new3d.js a && node new3d.js b
   node music.js
   ```
   Then make the loudness-matched music beds the edit uses (`n_menu.wav`, `n_battle.wav`, `n_boss.wav`) plus
   `n_thud.wav` and `n_whoosh.wav`:
   ```bash
   cd ../remotion/public/audio
   for f in menu battle boss; do ffmpeg -i $f.webm -af loudnorm=I=-17:TP=-2 -ar 48000 n_$f.wav; done
   ffmpeg -f lavfi -i "aevalsrc='0.9*sin(2*PI*(45+80*exp(-t*18))*t)*exp(-t*7)+0.25*(random(0)*2-1)*exp(-t*30)':s=48000:d=1.2" -af loudnorm=I=-14:TP=-1 -ac 2 n_thud.wav
   ffmpeg -f lavfi -i "anoisesrc=c=pink:a=0.5:d=0.9,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.45,highpass=f=400,lowpass=f=5000" -af loudnorm=I=-14:TP=-1 -ac 2 -ar 48000 n_whoosh.wav
   ```
3. Put the playtester photos in `remotion/public/img/` as `pt1.jpg` and `pt2.jpg`. They are not in git. The logo, `logo.png`, is in git.
4. Render:
   ```bash
   cd ../remotion && npm install && npm run render
   ```
   If Remotion can't download its browser, add `--browser-executable=/path/to/chrome-headless-shell`.

Fonts (Oswald, Barlow Semi Condensed, Old Standard TT, Source Serif 4; all SIL Open Font License) are bundled in
`remotion/public/fonts`, so rendering needs no font downloads.
