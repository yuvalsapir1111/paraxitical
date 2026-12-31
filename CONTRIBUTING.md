# Working on PARAXITICAL together

`main` is the live game: every push to `main` goes to https://yuvalsapir1111.github.io/paraxitical/ within a few
minutes. So nobody works on `main` directly. Each task gets its own short branch, and it reaches `main` through a
pull request.

## One-time setup (each person)

1. Get invited: Yuval adds you under the repo's Settings → Collaborators. Accept the email invite.
2. Install [Git](https://git-scm.com/downloads) and [Python 3](https://www.python.org/downloads/) (tick "Add to PATH").
3. Clone the game and turn on the shared commit hook:

```bash
git clone https://github.com/yuvalsapir1111/paraxitical.git
```

```bash
cd paraxitical
```

```bash
git config core.hooksPath .githooks
```

The hook re-stamps `index.html` on every commit that touches `js/` or `css/` (see "The version stamp" below).

Run the game with `Play PARAXITICAL.bat`, or `python3 -m http.server 8765` and open http://localhost:8765/.

## Every task

1. Start from the newest `main`:

```bash
git switch main
```

```bash
git pull
```

2. Make a branch named after the task (short, lowercase, dashes), for example `boss-hp-tuning` or `town-signs`:

```bash
git switch -c boss-hp-tuning
```

3. Work, commit often, and push the branch (the first push needs `-u`):

```bash
git add -A
```

```bash
git commit -m "Lower the Bell Abbot's HP in the ambush"
```

```bash
git push -u origin boss-hp-tuning
```

4. On GitHub, open a **pull request** from your branch into `main`. Fill in the template: what changed and how to test it.
5. Another person plays it, or at least reads it, then presses **Squash and merge**. It goes live.
6. Delete the branch (GitHub offers a button) and start the next task from step 1.

Keep branches small: one feature or fix, merged within a day or two. Long branches are what cause painful conflicts.

## Staying in sync

Pull `main` into your branch at least once a day, and always before opening a pull request:

```bash
git pull origin main
```

If Git reports a **conflict**, open the listed files, keep the right lines between the `<<<<<<<` / `>>>>>>>`
markers, delete the markers, then `git add` the files and `git commit`.

## The version stamp (index.html)

`tools/stamp_version.py` writes a fingerprint of every script into `index.html`, so players' browsers never mix old
and new files. The hook runs it for you. Because every branch changes those lines, `index.html` often conflicts.
That conflict is always safe to fix the same way:

```bash
git checkout --theirs index.html
```

```bash
python3 tools/stamp_version.py
```

```bash
git add index.html
```

Then finish the merge with `git commit`. (On Windows, use `python` or `py` if `python3` is not found.)

## Where things are

The code is grouped by feature. Each file starts with a comment saying what it does, and long files are divided by
`// ---------- section ----------` titles.

```
index.html            the page: loads the stylesheets and js/main.js
js/
  main.js             the App: boot, moving from screen to screen, the frame loop, input routing
  app-shared.js       constants the App's files share
  engine/             renderer (render.js), Low/High graphics (gfx.js), sound (audio.js), songs (music.js),
                      generated textures,
                      blood and shared effects (fx.js), the looks of the gifts, one file each (spellfx/),
                      mixin.js (lets one class live in several files)
  game/               the rules: data.js (every number, spell, enemy, item, world) and game.js (a run: money,
                      missions, hosts, ageing, favour, saving)
  battle/             a fight. combat.js is its core (setup, update loop, host, enemies, damage, thrown bodies);
                      grab.js, spells.js, thralls.js (Summon Thrall: the three helpers), bosses.js, entrance.js (a boss walks in), coward.js (the last small foe runs away; the blood on the body), phase2.js (what a boss turns into at half its health, and how it fights then), turnfilm.js (the camera of those scenes: `film(T, t, cuts, end)`), harvest.js and harvestparts.js (a boss dies and its worm is cut out), fall.js (how a dead boss falls: a ragdoll that is tried out first), gather.js (the souls of the dead come to the hand after a won fight), soul.js (the Lord's worm tears itself out of a dead traitor, where harvest.js cannot play), input.js and moves.js (who strikes,
                      who circles) add to the same Battle class; parts.js has
                      Actor/PropBody/Ribbon; strokes.js reads drawn gestures; actors.js builds bodies; foes.js what
                      each enemy does besides its plain blow (shots, tricks, traits); vermin.js the bugs of the Flesh Colossus; menufight.js the silent fight behind the title
  world/              scenes.js: the arenas and the 3D town; weather.js: fog, rain and red dusk over an arena; set25.js: the film sets made in Blender, their flames, mist
                      and sky, and the Lord's Eye; hamlet25.js: the clickable places of the hamlet
  ui/                 every screen. ui.js is the core (title, Settings, How to Play); setup.js (run start, the
                      Lord, boons), lessons.js, chart.js (worlds and bodies), town.js, panels.js (jobs and contracts,
                      shops, host and worm sheets), tower.js, hud.js (fight HUD), trail.js, worldmap.js (the map: the road to the great ones and the jobs on it), mapland.js (the drawing under it: a land for each great one), results.js, drops.js (essence bursts out of one thing and is sucked into another), gallery.js (the bodies at the end of a run), victory.js (the end of a won run: the player's body before the Eye), story.js (the picture scenes: the three traitors, spoils, old age), bossfilm.js (the film of each great one, when its land opens on the map, and the last one, when the run is won: `assets/film`), stations.js (each town place's first-visit intro) add to the
                      same UI class; common.js has shared helpers; icons, glyphs, portraits, doll, shopview and
                      spellscenes draw pictures
  tutorial/           film.js (plays the film before the opening), tear.js (the worm falls out of the Lord's Eye),
                      opening.js (the first five minutes, step by step), crawl.js (the worm on the floor), giant.js (the
                      giant and the mage after the first fight), show.js (the mage's three powers in the player's hand), teach.js (lessons in a fight), movelight.js (the mouse rests on a gift in a fight: a light draws its move), practice.js (the practice yard)
  art/                loaders for painted art (portraits, backgrounds; the 2D bodies of the classic look)
  sculpt/             the 3D models: sculpting, baking, the look (also used by tools/art3d)
  dev/                the Dev Tool: the DEV TOOL button in the top right corner (on this computer always, on the live
                      site only with ?dev). Give essence, XP, favour and gifts, jump to a boss or a step of the
                      opening, reset the game. Tuning sliders at its end
                      speed.js: the frame counter (F2) and the ?bench test
css/                  one stylesheet per feature, loaded in this order: base, title, chart, town, map, tower, battle,
                      tutorial, results, dev, shared (base first; shared last, because its rules must win)
assets/               art, models, sounds; ui/ has the game's logo
docs/                 game-design.md (the GDD) and the art and tutorial specs
tools/                playtest/ (the players' films: where they are kept and watched), stamp_version.py, art helpers, blender/ (every model and film set of the 3D look: Python scripts for
                      Blender 5.3.1, then `node tools/blender/pack.mjs`), art3d (the older bake tool)
```

**A class in several files.** `Battle`, `UI` and `App` are each split by feature: a file like `js/battle/spells.js`
holds `class BattleSpells { castGround() {...} ... }`, and the main file adds those methods to the real class with
`mixin(Battle, BattleSpells, ...)`. Inside them `this` is the battle (or the UI, or the App) as usual. A method
name must be unique across the parts; `mixin` stops the game with an error if two parts define the same one.

**Adding a feature:** put it in the folder it belongs to. If it adds methods to the battle or the UI, either add
them to the matching part, or make a new part file and add it to the `mixin(...)` line. New styles go in the
matching `css/` file. A brand-new stylesheet also needs a `<link>` in `index.html`.

## Who works where

Split the work by area and say on Trello what you are on. Two people editing the same file at the same time is
the main source of conflicts.

| Area | Folders |
| --- | --- |
| Fights, spells, enemies, bosses | `js/battle/`, `js/engine/fx.js`, `js/engine/spellfx/`, `css/battle.css` |
| Town, shops, menus, HUD | `js/ui/`, `js/world/`, `css/town.css`, `css/title.css`, `css/chart.css` |
| Run rules, economy, missions, data | `js/game/` |
| Tutorial and opening | `js/tutorial/`, `css/tutorial.css` |
| 3D models and art | `js/sculpt/`, `js/art/`, `tools/art3d/`, `assets/` |

## The automatic check

Every pull request runs a check on GitHub (the `check` workflow): every script must parse, and `index.html` must be
stamped, and no script may use a name it never imports or defines (`eslint.config.mjs`). A red ✗ on the pull
request means one of those failed; the log says which file and line.

## Also keep up to date

- `docs/game-design.md`: when a rule, system or number players feel changes.
- Trello (board "OYO Studios"): one card per task, with your name on it.
