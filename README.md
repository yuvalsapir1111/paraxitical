# PARAXITICAL

A dark-ages roguelike for the browser (Three.js, painted cel-shaded art). You are a parasitic worm:
possess a host, take missions for an eldritch Lord, and wager your life essence on every hunt.

**Play it:** https://yuvalsapir1111.github.io/paraxitical/ (Chrome or Edge, mouse, sound on)

Each run you pick a world and a vessel to possess, then work from a small hamlet. Missions come in
Easy, Medium and Hard: harder jobs pay more essence, favour and XP, but cost your host more years.
Stake essence before a hunt to multiply the payout, or lose it. Spend XP in the Cathedral's skill
tree to learn new gesture spells. When your host dies of age or wounds, find a new one.

## Working on it together

See [CONTRIBUTING.md](CONTRIBUTING.md): one branch per task, merged into `main` (the live site) by pull request.
It also has a map of the code: `js/` and `css/` are grouped by feature (battle, ui, town, tutorial...).

## Run it locally

Double-click `Play PARAXITICAL.bat`, or run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1
```

Then open http://localhost:8765/ in Chrome or Edge. The game needs internet the first time,
because Three.js and the fonts load from a CDN. Opening `index.html` directly from the folder won't work.

## Controls

Spells are cast with mouse gestures on enemies. The first run teaches each one as you learn it.

| Spell | Gesture |
| --- | --- |
| Grasp | Click and hold an enemy, drag it, flick and let go to throw it, or drive it down to slam |
| Ground | Swipe down fast on an enemy |
| Others | Shown with a glowing guide the first time you use them |

Esc pauses. Enter or Space skips the payout count after a mission.

## Before every commit that changes code

Run `python3 tools/stamp_version.py`. It stamps each script and stylesheet in `index.html` with a fingerprint of
its contents, so a browser that cached an older version never mixes old and new files. That mix stopped the game from
starting in Chrome after updates, while Edge, with nothing cached, worked.

## Credits

- Particle sprites (hit flashes, sparks, lightning, smoke, swirls): [Particle Pack](https://kenney.nl/assets/particle-pack) by Kenney, CC0. Packed into `assets/vfx/kenney-particles.png`; license in `assets/vfx/`.
- Spell sprites (sigils, halos, auras, arcs, long bolts, crescents, scorch): [Particle Pack](https://kenney.nl/assets/particle-pack) by Kenney, CC0. Packed into `assets/vfx/kenney-spells.png`.
- Fire, explosion and smoke sprites for powder kegs: [Smoke Particles](https://kenney.nl/assets/smoke-particles) by Kenney, CC0, plus flames from the Particle Pack. Packed into `assets/vfx/kenney-fire-smoke.png`.
- Blood splat shapes for ground stains, sprays and pools: [Splat Pack](https://kenney.nl/assets/splat-pack) by Kenney, CC0. Packed into `assets/vfx/kenney-splats.png`.
