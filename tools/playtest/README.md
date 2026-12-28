# Playtest films

Whoever opens the game is asked, on every visit, if the game's own picture may be recorded (`js/ui/record.js`, `css/record.css`).
After Yes the player writes a name, then the browser asks too. The film goes to a private store on Netlify, and the team watches it there.

- **Play:** https://yuvalsapir1111.github.io/paraxitical/ (`?dev` never asks)
- **Watch:** https://paraxitical-playtest.netlify.app, with the team's password

What is kept: the name the player wrote, the picture of this one tab, when it began and how long it is. No sound, no camera, no microphone, no address.
Chrome and Edge on a computer only: phones, Firefox and Safari cannot film a single tab, so nobody is asked there.
A film ends after an hour. 300 films at most are kept: then nobody can record until some are deleted on the viewing page.

| File | What it does |
|---|---|
| `core.mjs` | the store's two doors: the game may only add, the team may watch and delete |
| `netlify/functions/` | the same two doors on Netlify, with a limit on how often each may be used |
| `site/` | the viewing page |
| `local.mjs` | the store on your own computer, for trying it out |

**Try it here:** `node tools/playtest/local.mjs`, then open the game with `?rec` (http://127.0.0.1:8765/?rec).

**The password** is the variable `PLAYTEST_KEY` (12 letters or more) in the Netlify site's settings, never in the code. A new
password works only after the next deploy.

**Deploy** (from Ofek's Netlify account): in a copy of this folder, `npm install`, then
`npx netlify-cli deploy --prod --no-build --dir site --functions netlify/functions --site <site id>`.

The free plan has 300 credits a month: a deploy costs 15, watching a 20-minute film about 3. When they run out, every site
of that account stops until the next month. The game itself is not there and goes on.
