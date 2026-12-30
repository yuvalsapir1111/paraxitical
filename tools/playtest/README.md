# Playtest films

Whoever opens the game is asked, on every visit, if the game's own picture may be recorded (`js/ui/record.js`, `css/record.css`).
After Yes the player writes a name, then the browser asks too. The film goes to a private store on Cloudflare, and the team watches it there.

- **Play:** https://yuvalsapir1111.github.io/paraxitical/ (`?dev` never asks)
- **Watch:** https://paraxitical-playtest.paraxitical.workers.dev, with the team's password

What is kept: the name the player wrote, the picture of this one tab, when it began and how long it is. No sound, no camera, no microphone, no address.
Chrome and Edge on a computer only: phones, Firefox and Safari cannot film a single tab, so nobody is asked there.
A film ends after an hour. At most 300 films or 9 GB are kept (about 65 films of 20 minutes): then nobody can record until some are deleted on the
viewing page.

| File | What it does |
|---|---|
| `core.mjs` | the store's two doors: the game may only add, the team may watch and delete |
| `worker.mjs`, `wrangler.jsonc` | the same two doors on Cloudflare, with a rough limit on how often each may be used |
| `schema.sql` | the list of the films (D1 database); the pictures are in a private R2 bucket |
| `site/` | the viewing page. `mend.js` puts a film in order before it is shown: most players just close the tab, and that film ends in the middle of a picture |
| `local.mjs` | the store on your own computer, for trying it out |
| `stats.mjs` | not about films: the game's anonymous counts on their way to Mixpanel (see below) |

**Try it here:** `node tools/playtest/local.mjs`, then open the game with `?rec` (http://127.0.0.1:8765/?rec).

**Deploy** (from Ofek's Cloudflare account), in this folder: `npx wrangler deploy`. It costs nothing.

**The password** is the secret `PLAYTEST_KEY` (12 letters or more), never in the code. To change it: `npx wrangler secret put PLAYTEST_KEY`, and type it
when it asks. It works at once.

**Money:** watching is free. Cloudflare keeps 10 GB for nothing, and the store stops recording at 9 GB, before anything would cost.

## The counts for Mixpanel

`js/engine/stats.js` counts a few moments of the game (the list is in `docs/game-design.md`) and sends them to `/api/stats` here. This door checks them,
adds the project's token and passes them on to Mixpanel, without the player's address.

- **The token** is the secret `MIXPANEL_TOKEN`, never in the code: `npx wrangler secret put MIXPANEL_TOKEN`, and paste the **Project Token** when it asks
  (Mixpanel: Settings > Project > Overview > Access Keys). Without it the door answers 503 and the game stops counting for that visit.
- **Try it here:** `node tools/playtest/local.mjs`, then open the game with `?stats`. The counts are printed, and nothing goes to Mixpanel.
