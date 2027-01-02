# PARAXITICAL — Game Design Document

**Phase:** Prototype
**Last meaningful update:** 2026-12-30 (a won run ends on a screen of its own, and the great ones die limp, in their second bodies; a front line of three and a second row that throws; three lands with 25 foes of their own, voted by the team; a film for each great one; shields, a new slot, and three new weapons) · 2026-12-27 (a new story, told by the Lord's own voice in a film: his children betrayed him; the bells are gone) · 2026-12-25 (an opening anyone can follow without reading: YOU, HOLD, THROW, a giant to beat; throwing with Grasp from the start; the first town opens one place at a time)

A dark-ages roguelike for the browser. You are a parasitic worm: possess a host, take missions for
an eldritch Lord, wager your life essence on hunts, and learn gesture spells. When your host dies of
age or wounds, find a new one. See the [README](../README.md) for controls and how to run it.

## Story

**Design (agreed)** - The worm serves the Lord for three reasons at once:
- **It has no choice.** Fail the Lord and the worm is doomed (essence at zero means eternal torment).
- **It's part of a grand plan.** Each Decree is one piece of something larger the Lord is building, and
  the player should feel that piece matter.
- **Impressing the Lord earns boons.** Doing well is rewarded with gifts from the Lord.

**Boons (agreed)** - When favour crosses a threshold, the Lord appears and offers a **choice of gifts**
(proposal: 3). The player picks one. This replaces the silent tithe as the main reward for favour. Candidate gifts: a relic
(the existing `RELICS` in `js/game/data.js`), an essence windfall, years taken off the host's age.

**Built** - The tithe is gone (`addSat`, `boonOffers`, `takeBoon` in `js/game/game.js`; `BOONS` in `js/game/data.js`; `boonChoice` in
`js/ui/ui.js`).
- The first at 90 favour (`RULES.boonFirst`), then every 130 (`RULES.boonEvery`; 90 until December 30), a boon becomes pending and the payout lines say "The Lord is pleased".
- Back in town, before any lesson cards, the eye opens: "CHOOSE ONE GIFT." There are three cards and the
  player must take one. The screen repeats if more than one boon is pending.
- Each card has a window with the gift itself in it, lit and moving (`js/ui/giftscenes.js`): a bowl of
  green fire, a worm reading in a forbidden book, and one scene for each relic. Under it stands what it changes, now and after
  (45 ➜ 70). The chosen card is sealed with wax and the other two fall to ash. (December 26)
- The cards:
  - A relic the run doesn't have yet, if any are left.
  - Green Fire (90 + 30 per boon taken, plus a little per year of essence).
  - Forbidden Lore (25 + 15 per boon taken of worm XP).

### The story the game tells (December 27; it replaces the three bells of December 25)
Yuval: "the story must be made precise". One thread from the first minute to the last, a few words at a time:

**In short:** the Lord made worms out of his own soul and sent them into the world. Three of them grew strong in the bodies they took and turned his
power against him. Without the parts of his soul that lie in their hearts he fades to nothing. You are the last loyal one: kill the three, rip
the hearts out, and be the herald of his new world. (Yuval's text and voice. Players did not understand what the game wants of them, so
all of it is told at the start.)

1. **The film** (a minute, `js/tutorial/film.js`): the Lord says all of this himself and names the three. "Go, worm! And find your host." With these words
   his Eye goes from the film into the sky of the game's own field and weeps the worm there.
2. **You are a worm**, his tear. A giant breaks your first body, and its name lands on the screen: THE MOTHER OF HOOKS, THE FIRST TRAITOR. A mage saves you. "Who are you?" "The Eye sent me." "Now go. Kill the worms of your three traitor brothers."
3. **KILL THE 3 TRAITORS** (`goalScene`, before December 28 BEAT ALL 3): the film's big picture, alive. The Eye fills the storm; the three step out of the dark one by one in
   front of it, each with a green light beating deep in the chest, where the worm is; the Eye turns to rage.
   "RIP MY SOUL OUT OF THEIR HEARTS." Then the first is lit: the one that broke the player's body. It waits for a click.
4. **The Lord** (the Eye) speaks after three fights, about 7 seconds: "I AM FADING, MY SON." "270 YEARS TO KILL ALL 3." (`soulScene`; a click skips it).
5. **Each of them that dies**: the player's body cuts its belly open, pulls the worm out and holds it up, and the Lord draws it into the Eye in a green
   beam (`js/battle/harvest.js`, see "A great one's death"). At home the worm then flies
   back into the Eye (`soulHome`): "TWO MORE.", "ONE MORE.", and after the last, just before the end screen, "I AM WHOLE AGAIN."
   The one that has died hangs there limp, in the body it had changed into, and falls in a heap when the worm is torn out; the ones before it lie as they
   fell (December 30, Yuval: the first forms, standing there dead, looked stiff).
6. **The end** answers the start. Won: "The Lord has his whole soul back, and you are the herald of the new world that is to come." Out of time:
   his traitor children still hold his soul, and he takes the worm back to burn forever (`won` and `lost` of each Decree in `js/game/data.js`).

**The sign of it, everywhere:** a worm curled into a ring, glowing green and beating like a heart: in the film, over the mage's
words, beside the years in fights and in town (one for each traitor, struck out when it is dead). It took the place of the three bells.
**The worm is inside them, always** (December 27, Yuval): only the film shows it in their chests. Everywhere else (a boss's entrance, the fight, the giant of the
opening, KILL THE 3 TRAITORS) no worm is seen on them until the player cuts it out. It hung on their chests in the fights for a day, and that is gone.
**A film for each of the three** (December 29, Yuval's words and voice; `js/ui/bossfilm.js`, made in `tools/film/falls`): some 22 seconds in which the Lord tells who that
child of his was. Each shows the child in its first shape, then how it became what it is, and ends with it sending every kind of foe of its land at the player.
- **The Mother of Hooks:** a young woman the worm lived in; a mob with torches strings her up on the quay and throws her into the sea. In the deep the worm's power changes her:
  arms that end in hooks tear out of her back, and she rises with the drowned behind her.
- **The Flesh Colossus:** the frailest worm, on the floor of an abbey, takes the body of a thin, kind monk. He preaches, and his shadow grows; the brothers come to him one by one, and he
  swallows them all. Then he spits them out, bugs first.
- **The Bell Abbot:** the child the Eye held in its own light, who turned from it. He takes the body of the Pope at his altar, and the prayers that rose to the Lord he draws to himself: the
  tiara falls, a bell comes down over his head, and the crosses turn upside down. His knights march.

It plays when its great one's land opens (December 29, Yuval; for a few hours it played before the fight): the next time the player opens the map of jobs. The Mother's film comes with the
first map, the Colossus' after she has fallen, the Abbot's after him. Then the map opens, the fallen one is struck out and the body walks into the new land. Once in a profile; Skip, Esc, Enter
or Space ends it. The great one's own job on the map has "Watch her story" beside its Fight button, for whoever wants it again. The Rival has no film. No film (an old browser, no network): the map just opens.

Rules that keep it straight:
- **What the great ones look like** (sculpted anew on December 27, Ofek; `tools/bosses`): The Mother of Hooks, hair over a gaunt face, a halo of
  hooks, four more arms that end in hooks, a skirt of dead heads and hands; The Flesh Colossus, a heap of singing faces with organ pipes on its
  back and monks in its robe; the Bell Abbot, his head inside a bell with a crown of candles, in a bishop's cope; the Rival, a knight whose own
  worm has burst out of his back and does the looking. Their extra arms, pipes and worm sway while they stand and swing with the blow. Nothing
  about how they fight has changed. The film, the menus and KILL THE 3 TRAITORS show the same bodies.
- **One name per great one, everywhere:** The Mother of Hooks, The Flesh Colossus (The Choir Colossus until December 27: the film's voice calls him so),
  The Bell Abbot, The Rival. The Decrees used to call them something else on the board and the Goal page ("The Hook-Choir").
- **A great one dies once.** The weaker ones in Hard jobs and in the Tower are announced as "THE SHADE OF" it: they carry no worm, and killing them gives the Lord nothing back.
- **Only the first Decree is this story** (The Three Traitors, once Silence the Bells). The other two keep their own goals: no worms in the chests, no scenes.
- **The Bell Abbot keeps his bell.** It is his head, his weapon and his name; it only no longer burns the Lord.
- **Every run says its goal.** A run without the opening starts with who speaks, that Decree's goal (`speech`) and the years.
- **The second Decree is Three Crowned Skulls**, because three are taken (it was "Seven"). The Rival is another master's worm in every Decree.

## Player experience

Young players are in the target audience: the tutorial has been tuned from child-persona playtests
(commits `74e6d99`, `cfeecad`). A player should feel that they *command* their spells, and
that they can repeat a gesture on purpose rather than land it once by luck.

**Full screen** (December 18): a small button in the top-right corner of every screen, the F key, and a
"Full screen" toggle in Settings all switch it (`toggleFullscreen` / `initFullscreen` in `js/ui/ui.js`). The HUD's
top-right parts sit 102px in from the edge to leave the buttons room; a click on it never starts a cast.

**Main menu and pause** (December 30, Ofek; `js/ui/pause.js`): one more small button stands beside it. In town it is a
house and goes to the main menu: the run is saved, and Continue comes back to the same town with the same jobs on the
board. In a fight it is two bars (also Esc or P) and stops everything: the music's volume, Resume, and Forfeit, which asks
once more. **A fight given up is a fight lost**: the body dies and the bet is gone, exactly as in a defeat, and Second Chance
is not offered. No Forfeit in the tutorial and the practice yards, and no pause during films, entrances and endings.
In the statistics a given-up fight is a lost one with `killed_by: forfeit`.

## Mechanics and progression

### Learning a spell

**Design (agreed)** - When the player unlocks a spell, a short training scene follows right
away. The scene is built for that spell and shows what it can do. It makes sure the player
can cast it **several times** (not just once) and shows how it **affects different enemy types**
(for example light foes that can be lifted vs. heavy ones that can't).

- The player **can leave at any time**, but the scene should pull them toward finishing the
  practice (for example, by showing progress toward the goal and by not leading with an exit).
- **The in-fight tip still appears** in the next battles, even after training, so the gesture gets
  reinforced under pressure.
- **Passing** takes 3 successful casts. Practice is safe: the host can't die and no years pass.

**Current behaviour** - The spell is bought in the Cathedral, which shows a small looping scene and a
one-line gesture description (`js/ui/ui.js` spell details, `js/ui/spellscenes.js`). Teaching happens in the
next live battle: a one-or-two-word hint, a ghost gesture over the nearest enemy, the spell icon
pulsing and the world slowed to 40% (`js/ui/ui.js` `tutorialHint`, `js/battle/combat.js` update loop).

### The advanced yard: heavy into heavy

**Built** - `TRAINING.heavyHurl` in `js/game/data.js`; steps in `updateTraining` and chaining in `endTraining`/`nextTraining` in
`js/main.js`; counted in the thrown-body collision in `js/battle/combat.js`.
- It opens straight after a yard is passed once Grasp and Ground are both owned. On the usual path that is right after
  the Ground yard. The Lord says "NOW, A HARDER LESSON." and then "ONLY A HEAVY CAN DROP A HEAVY. SMASH ONE DOWN, LIFT IT,
  THROW IT AT THE OTHERS."
- The yard holds three heavies. The hint follows the step the player is on: "SWIPE DOWN" (no heavy grounded),
  "HOLD the fallen big one", then "THROW it at another big one".
- A heavy knocked down by a thrown heavy shows "HEAVY DOWN". Each throw counts once, and 2 complete the yard.
- It can be replayed from the Cathedral: the Grasp and Ground pages show "Practice: Heavy into heavy".

### The Rend yard: Ground, then Rend (December 30, asked by Ofek)

- With Ground owned, the Rend yard holds three big foes and shows three steps on the foe itself: "SWIPE DOWN", "HOLD + SHAKE", "SHAKE!". Two big foes torn to pieces complete it.
  In the hand they lose health as in a real fight: about three shakes each.
- A worm that has Rend without Ground (a run saved before Rend came after Ground) gets the plain yard with small foes. (`TRAINING.rend.big` in `js/game/data.js`)

### Cooldowns

**Design (agreed)** - The game must explain that spells go on cooldown. A playtester didn't
understand why a spell wouldn't cast again.

**No recharge in the practice yards (December 24, Ofek).** The yards used to teach the cooldown by making the player wait. But a
player who misses while learning a gift was only left waiting to try again, so nothing recharges there any more.
Instead, the first time a player casts too early in a fight, the world stops for 1.6 s and the wait stands large in the middle
("3 more seconds"). It shows once per profile (`meta.seenTips.cooldown`).

**Current behaviour** - After that first time, casting too early says how long is left where the gift was drawn, a big number over
"more seconds", and shakes its icon in the row (`js/ui/hud.js` `onCooldown`). It replaced a draining clock with the gift's
picture, which players did not read as time (December 30, Ofek). The README and tutorial never mention cooldowns.

**Grasp and Rend each spend only themselves (December 24, Ofek; Hurl joined Grasp on December 27).** Both begin by lifting a foe,
and each has its own 5 s recharge. Nothing is spent while the body is held. When it is let go, only what was done starts to recharge:

| Done in the hold | Spends |
|---|---|
| Lifted and let go, slammed, thrown, or the grip slipped | Grasp |
| Torn, any number of times | Rend |
| Torn, then thrown | Both |
| A bare tap | Nothing |

- **Picking up is Grasp's (December 25, Omer).** While Grasp recharges nothing can be lifted, even with Rend ready; the click shows
  Grasp's clock.
- **A heavy foe can only be lifted off its feet (December 25, Omer):** pinned by Ground, knocked down (by a hurled heavy), or in the air
  (Vortex, Smite). Before, one under 35% health or briefly stunned (a keg, a bell toll, a saw stroke) could be lifted too, so hurling
  bodies into a Templar soon made it liftable with nothing to show why. Rule: `grabbable()` in `js/battle/parts.js`.
- The lengths are `cd` in `SPELLS` (`js/game/data.js`), the rule is in `js/battle/grab.js`.

### Grasp only when it is meant (December 30, asked by Ofek)

- **Holding still is Grasp, moving is drawing.** Once the worm has any drawn gift (or Boil), a foe is lifted after the button has stayed down on it for 0.16 s
  with the mouse almost still (14 px). A mouse that runs off sooner is drawing, and never lifts the foe under it. With only Grasp and Rend the lift is at once, as before,
  so the opening did not change. (`LIFT` in `js/battle/input.js`)
- A straight drag off a foe that was too quick to be a grip, and is no shape, says "HOLD IT FIRST". "TOO HEAVY" no longer shows when a drawing starts on a heavy foe.
- **A foe that dies in the hand stays in the hand** until the player lets go or the time is up, and can still be slammed or thrown. It used to fall out at once (after the
  first slam, a blood line, a blow), which looked like a grip that lets go by itself. A body that goes to pieces is let go.
- What still ends a hold early, on purpose: the player's own body dies, a great one's scene, and the Rival, who breaks or steals the grip.

### Grasp: one gift, two paths (December 27)

**Built** - Hurl is no longer a gift. Grasp is lifting *and* throwing, with one icon in the fight and one recharge, and it is made
stronger along two paths. They are bought apart, in any order, and both can be mastered:

| Path | 1 | 2 | 3 |
|---|---|---|---|
| **Throw** (what Hurl was) | Throws fly 50% harder, 40 XP | Throws hurt 50% more (slams 30%), 330 XP | Thrown foes explode, 760 XP |
| **Grip** (Grasp's own tiers) | Grab 3 foes at once, 280 XP | Grab 6 foes at once, 660 XP | |

- Measured on one same flick into a foe: 33 damage with no Throw level, then 48, 72 and 112.
- In the Cathedral the two paths hang at Grasp's sides, and its page has a price for each. **Throw is the first thing a new worm
  can pay for** (40 XP). Ground and Blink come straight after Grasp (since December 30).
- The numbers are `THROW` in `js/game/data.js`; the level bought is `run.throwLv` (0 to 3). For the worm's level, the jobs' danger and
  their strength it counts exactly as Hurl did, so nothing got harder or easier.
- A run saved before keeps every Hurl level it had, as Throw levels.
- Grasp's lesson ends when the foe is thrown or slammed, not when it is lifted. Its practice yard asks for that too, and there is
  no Hurl yard any more.
- The contract "flinging other foes into them" is offered from the first Throw level, as it was with Hurl.
- **Only a heavy can knock down a heavy.** A thrown light foe hits a heavy one, deals damage and stops there. A heavy that was
  grounded first can be lifted, and thrown it knocks heavies down too. This is taught in the advanced yard, right after Ground.

### The wager: contracts

**Design (agreed)** - A wager is a **contract**: the player bets essence on a challenge inside the
fight, not just on winning it. Every bet is about the worm's own gifts: a number of style kills, or a vow about how the gifts are used.
The bet changes how the player plays that fight.

- **Challenges must be realistic.** A contract only asks for what this player can do right now. It uses
  spells they own, and foes and objects that actually appear in this mission. (No "kill with Smite" before Smite is
  learned, and no "throw a Templar" without Ground.)
- **Host and worm are one.** Any kill counts toward a contract, whether the host's blade made it or a spell did.
- **Style contracts** are specific requests about *how* to kill, for example "kill 3 foes by flinging
  other foes into them". If the mission is won but the request isn't met, **the stake is lost**. Surviving
  alone doesn't win a style contract.
- Every kill already records its cause in the code (`crash`, `impact`, `spikes`, `rend`, `sever`,
  `vortex`, `leech`, `boil`, `smite`, `puppet`, `melee` in `js/battle/combat.js`). Draft requests, each offered only once
  its spell is owned:
  - Grasp: "Slam 3 foes into the ground" (impact)
  - Grasp, with a Throw level: "Kill 3 foes by flinging other foes into them" (crash)
  - Ground: "Kill 2 foes on bone spikes" (spikes)
  - Rend: "Tear 2 foes apart" (rend)
  - Sever: "Cut 3 foes with one slash"
  - Vortex / Boil / Smite: "Kill N foes with ..." in the same pattern
  - Summon Thrall (id `puppet`): "Let your thralls kill N foes". Every foe a thrall fells counts, with its blade or its burst
  - Ground + Grasp (after the advanced tutorial): "Knock a heavy down with a thrown heavy"
- **Contract cards.** Before a mission, the Lord offers a few contracts of varying difficulty. A harder
  contract costs a bigger stake and pays more. The player picks one (or none). There's no separate amount to choose.
- *(Proposed)* Bets no longer add generic extra foes or scale enemy stats. The contract supplies the
  difficulty (a vow, or a demanding request).

**Built** - The stake slider and its tiers are gone (`makeContracts`/`contractMet` in `js/game/game.js`, `CONTRACT_STYLES` and
`CONTRACT_KINDS` in `js/game/data.js`, cards in `panelMissions`, counting in `contractKill` in `js/battle/combat.js`).
- **Where they are picked (December 24):** the board shows only the jobs. A click on a job opens its own page with its cards and the
  Fight button. Before contracts exist, the click sets out at once.
- Each mission offers up to three cards, plus "No bet". The stake is fixed by the card and paid when the fight starts.
  - **Request** (once 3 fights of the run are behind the player; `contractsAt` in the Dev Tool's sliders): a style kill. Stake is 35% of the mission's
    essence reward (min 15). Pays stake +60% and favour ×1.5.
  - **Hard request** (2 fights later): the same kind of request with more kills. Stake 70% (min 30). Pays +100% and favour ×2.
  - **Vow** (with the Hard request; `makeVow`, `VOWS`): one of three, about how the gifts are used. Stake 70% (min 30). Pays +100% and favour ×2, like the Hard request.
    - *Win without using a gift*: one of the two gifts this worm has used the most in this run (`run.casts`). Needs at least 3 gifts that kill.
      The gift still works in the fight, with a red line across it: using it once loses the bet, so it is there for whoever would rather live.
    - *Kill with 3 or 4 different gifts*: needs as many gifts that kill, and at least 8 foes (10 for 4 gifts). 4 only once the worm has 7 such gifts. The body's own blade doesn't count.
    - *Kill 3 or 4 foes within 2 seconds*: never more than half of the widest wave. 4 only with Sever or Smite, which kill a crowd.
  - *(Until January 1, 2027 the third card was an **Elite**: a much stronger foe in the last wave, +140% and favour ×2.5. Dropped by Ofek after a playtest:
    far too much essence for how easy it was. The elite foe itself still guards the Tower's relic floors, `ELITE` in `js/game/data.js`.)*
- **Realistic:**
  - A request is offered only when its spells are owned.
  - Hurl requests also need a wave with at least 2 foes.
  - **The count is measured, not guessed (January 2, 2027, Ofek: a bet wanted 6 kills with one gift where about 8 foes stood; the old rule asked for 6 of 13, and for 3 of 4 in a small job).** Each gift has its own `reach` in
    `CONTRACT_STYLES`: the share of a fight's foes that die by it when the whole fight goes into it. A Request asks for about a third of that (2 to 4),
    a Hard request for a little over half of it (3 to 7), and never for more than 30% / 35% of all the foes. A card that can't be done in this fight is not offered,
    so a very small job may have no bet, or only a vow. Heavy foes count for half where the foe is held in the hand first (slam, fling, rend).
  - Measured over 184 simulated fights, by a player who used only that gift and could not die, with gifts of the first tier. Share of the foes killed: Sever 80%, Vortex (caught) 60%, Rend 55%,
    Slam 50%, Smite 45%, Boil 40%, Ground 30%, Thrall 30%, Fling 17%, Leech 14%. Until then every gift was asked for 25% and 45%.
    The same player could do 81% of the old Requests and 60% of the old Hard ones; of the new ones 98% and all.
    Then it played 130 new fights with the cards the game really offers: all 110 requests were won, and 16 of 20 vows (kinds and burst).
  - What a bet costs and pays has not changed. Hard requests are easier to win now: *playtest* whether they pay too much.
- **No generic extra foes and no stat scaling** from betting any more.
- In the fight, the bottom-right line tracks the contract ("Slam 4 foes to death 2 / 4"). Each counted kill shows
  "2 / 4", then "BET WON".
- **A won fight with an unmet contract loses the stake.** The payout screen reads "Bet Lost", the reel lands on ×0.
  A death loses the stake as before.

### The hamlet market (replaces the Smith's upgrades)

**Design (agreed)** - Late in a run there are too many options. The Smith's rank-based upgrades are replaced by a
**sword-and-sandals style market**: the player buys **weapons, armour and potions**. Stats live inside the
items, and the numbers stay **hidden**: a heavier maul or a better mail coat simply is stronger. Buying means choosing
an item, not stacking percentages.

- **Slots:** weapon, helmet, pauldrons, chestplate, leggings, footwear, shield (December 29), charm (December 30), plus potions. Each piece is unique, carries
  the stats the Smith used to sell (damage, health, armour, swing speed, speed, thorns, lifesteal, cleave, crit, reach,
  slower aging, plague cure) and **appears on the host**.
- **At the counter**, the host stands beside the stall **wearing the selected item** over what it already wears.
  **Built:** this is the actual in-game body, not a portrait (`js/ui/shopview.js`, a small live 3D view built with the
  same `makeHostBody` as battle).
  - It breathes in its idle pose, and now and then swings its weapon. Picking a new weapon plays a swing at once.
  - It shows the painted frames once that art exists, and until then the puppet with drawn-on gear.
- **The Cathedral stays as it is for now** (spells, spell tiers and passives, paid with XP).
- **The strongest weapons are sold only after great ones have fallen** (December 27, see [the fixes from two new players' feedback](#fixes-from-two-new-players-feedback-december-27)).
- **Gear is lost when the host dies.** Every new host starts fresh. A host late in life, with more essence and
  better gear, is the one that can take on harder missions. *(Creator's current vision. Revisit after more
  playtesting.)*

**Built** - The Smith is replaced by the Market (`panelMarket` in `js/ui/ui.js`, `GEAR` in `js/game/data.js`, rules in `js/game/game.js`
`buyGear`/`gearStat`). 27 pieces and 4 potions across 7 stalls (30 pieces to buy and 3 potions since December 29). Each shows a picture, its name
and up/down marks, never numbers. Buying puts the piece on at once and throws away what it replaces. A potion lasts the next
mission. (The Tonic, which cured Plague-Touched, left with the traits on December 29.)

**The shops are an armourer's wall (December 26)** - The goods hang on iron hooks or stand on a shelf, with a price tag; what the body has
on carries a wax seal, and the body stands in a stone niche wearing what is picked. The pictures are photographs of the same 3D models
the body wears (`assets/ui/gear`). After changing a model, or adding a piece, take them again with `tools/menu-art/` (serve the project and open
`/tools/menu-art/`; a click on a picture saves it). The wood, iron, vellum, hide and stone the menus are made of come from there too (`assets/ui/tex`,
the `--t-…` names in `css/base.css`). The iron corners of the shop's frame are a picture of their own (`corners.webp`), not a whole sheet of iron with its middle cut out:
one player's computer drew that sheet whole, over the goods (January 1).
- **What a piece does is a number (December 30, Ofek):** under each price, how much the piece adds to Power, Health, Attack Speed and Armour or takes from them (green or red),
  and under the host the same with words. They are the numbers of the body's own page, worked out on the body that is worn (`Game.gearGives`), against nothing in that place.
  A special effect (Stronger gifts, Blocks blows) is a word, with its share in percent where it has one. Before, there were only arrows with words.

**Three sellers, not seven stalls (creator's call)** - The town has three shops (`SELLERS` in `js/game/data.js`):
- **The Weaponsmith** (the forge, left half of the smithy) sells weapons. It opens in the opening, after the second fight.
- **The Armourer** (the right half of the smithy) sells all armour, with a tab for each kind: helmets, pauldrons, chestplates, leggings, footwear, shields. Each tab is one fixed drawing, no words (`js/ui/gearicons.js`; December 30, Ofek); the name shows when the mouse rests on one.
  It opens as soon as the first weapon is bought.
- **The Apothecary** (the stall left of the Cathedral) sells potions, and charms for the neck since December 30. It opens with the rest of the town, when the opening is over.
No shop explains itself with a card (December 24): the opening shows the first two with a hand, and the rest work the same way.

**Shields and three weapons (December 29, Yuval's wish, picked by Omer)** - Armour is close to its limit (the heaviest set takes 43% off a
blow, the game stops at 60%), so a shield does not add armour: it **stops a whole blow**, with a clang, sparks and the word BLOCKED.
It is worn on the left arm beside any weapon, the big ones too, and dies with the body like the rest.

| Piece | Price | What it does | Sold |
|---|---|---|---|
| Barrel Lid | 120 | Stops the first blow of every wave | from the start |
| Templar Shield | 400 | Stops a blow, ready again after 8 s, and guards from bosses | the Tower, floor 3 |
| Bell Shield | 1200 | Stops a blow, ready again after 6 s, and the clang stuns foes nearby | after the first great one |
| Flagellant's Flail | 600 | Ignores armour, gilding, the Reliquary Beetle's shell and the shields of the Helmsman and the Gatekeeper; +25% damage, swings 10% slower | after the first great one |
| Hollow Staff | 700 | Gifts hurt 20% more; the body's own blows 15% less | after the first great one |
| Drowned Hook | 950 | +35% damage; every 3rd blow drags in the light foe that stands farthest and hurts it; one foe a swing | after the first great one |

- **It stops blows only:** the teeth of bugs, a puddle or a grip that goes on hurting do not use it up.
- **On the body** (`SHIELD_FIT` in `js/sculpt/dress25.js`; December 30, Yuval): a shield sits outside the arm, over any sleeve or plate, about a third bigger than its first size, and grows with the body.
- **A Great One's blow is halved, not stopped.** The Guard's own block (the first blow of a wave) comes before the shield's, so a Guard has both.
- **Prices (Omer):** weak pieces 100 to 350, medium 350 to 750, high up to 1500 for the really good ones. The six pieces under 100 were raised:
  Wool Breeches, Gladiator Sandals and Leather Cap 100, Padded Pauldrons 110, Gambeson 120, Hobnail Boots 130. Potions stay at 35 to 40: one lasts one mission.
- **The danger shown on a mission knows them** (`readiness` in `js/game/game.js`): blocked blows, stronger gifts and the flail count.
- **Checked by the computer:** fights the body plays out alone. Against a bare body, early on the lid saves about a tenth of the health lost, the Templar
  Shield a fifth and the Bell Shield a third. The code is `js/battle/shield.js`, the numbers `GEAR`, `BLOCK` and `DRAG` in `js/game/data.js`.

**More gear, charms and relics (December 30, Omer's cards)** - 11 more pieces to wear or hold, five charms, two potions and three relics. The goods hang cheapest first;
more than eight in one tab turn over like a page (the weapons).

| Piece | Price | What it does | Sold |
|---|---|---|---|
| Gravedigger's Spade | 300 | Twice the damage to a foe on the ground or held there (not to a great one) | from the start |
| Twin Knives | 450 | One in each hand: 30% faster, +12% critical hits, a little weaker, shorter reach. With a shield on, only one is held | Weaponsmith ◆ |
| Abbey Clapper | 1300 | +50% damage; every 4th blow that lands stuns foes nearby for 1.2 s | Weaponsmith ◆◆ |
| Candle Crown | 420 | Gifts hurt 12% more | from the start |
| Crow Mask | 450 | +12% critical hits, a little armour, light | Armourer ◆ |
| Raven Mantle | 380 | Faster blows and steps, light | from the start |
| Executioner's Harness | 900 | +35% damage and faster blows, no armour at all, light | Armourer ◆◆ |
| Wolf Hide | 200 | Faster steps and blows, light | from the start |
| Templar Cuisses | 650 | The most health and armour on the legs, guards from bosses, heavy | the Tower, floor 7 |
| Butcher's Boots | 380 | Heals a little with every hit | from the start |
| Drowned Mirror | 600 | A shield that stops no blows: every 3 s it sends a shot back at whoever shot it, 2.5 times as hard | Armourer ◆◆ |
| Wormwood, Quicksilver | 40 | Potions: gifts hurt 25% more; gifts recharge 20% faster | Apothecary ◆, ◆◆ |

- **Heavy and light armour (Yuval's card).** Every heavy piece takes 3% off attack speed and walking speed, every light piece adds 3% (`WEIGHT` in `js/game/data.js`; a piece
  with a number of its own keeps it). A full heavy set swings about a fifth of a blow a second slower than none, a full light set about a fifth faster. The shop says Heavy or Light under the price.
- **Charms** hang round the neck, one at a time, and are lost with the body like the rest. They do what no other gear does: the Grave Nail (250: Ground holds 60% longer), the
  Hanged Man's Rope (300: throws hurt 30% more), the Black Candle (500: gifts +25%, but the body ages 20% faster), the Jarred Leech (700: a kill with a gift heals 3%) and the Cracked Bell
  (1500: a kill with a gift takes a second off every gift's wait).
- **The three special charms are opened by the Tower (Yuval):** come down alive from floor 5, 10 or 15, and the Candle, the Leech or the Bell is for sale from then on, in every later run too
  (`Game.towerCharms`, `meta.charms`). The page of the prize shows them. The best floor itself is never shown.
- **Three more relics**, kept for the whole run: Ferryman's Coin (+15% essence from missions), Moth-Wing (gifts recharge 10% faster), Gallows-Hand (thrown foes are hurt 20% more). Numbers in `RELIC`.
- **The danger shown on a mission knows all of them** (`readiness`). None of the new goods was checked for balance by real players yet.

**The sellers can be built up (December 30, Yuval: "you upgrade the buildings you like")** - A golden plate at the top of each shop builds it up, twice: for 300 essence, then for 800
(`UPGRADE` in `js/game/data.js`, `Game.buildSeller`). It **stays in every later life and run** (`meta.sellers`).
- Each step brings new goods (the ◆ and ◆◆ above, on the wall from the start but dark) and makes everything there cheaper: 5%, then 10%. Nothing that was for sale before was put behind it.
- The second step asks for a great one killed, in any run: how well a life went opens it.
- **The town shows it.** The first step puts a striped awning, lanterns and more goods before the shop, and a ◆ on its name. The second raises a sword as tall as the house on the forge,
  a gilded helm on the Armourer's roof, or a man-sized glass of glowing green beside the Apothecary, with gilding and braziers. It rises when the shop's page is closed.
  They are modelled in `tools/blender/hamlet.py` (`GROWN`), baked in the town's own light with `sets.py townup` into `set_townup.bin`, and only downloaded once something is built (`placeGrown` in `js/world/set25.js`).
- While the first run is still teaching, neither the plate nor the goods behind it are shown, so the opening's shops look as they did.

**The town in 3D (December 16)** - The hamlet is now a 3D scene built from the town painting (`buildTown3D` in
`js/world/scenes.js`), with the same places in the same order: the Black Well, the Mission Board, the Apothecary, the
Cathedral under the Lord's eye, the Weaponsmith's forge, the Armourer's stall (a sculpted Templar on display), and
the chained Tower (the Scriptorium was removed on December 18) on its crag. You click the buildings themselves; their places and labels are worked
out from where each building falls on screen, and a hovered building glows. The painting below is the classic look
(`?look=classic`).

**The town picture (built)** - Where each place sits on the painting is now data (`assets/town/*-layout.json`, chosen by
`town_layout` in `assets/manifest.json`). Until the new painting exists, the current one has small hanging signs (crossed
swords, helmet, flask) drawn by the game, so the three sellers read apart.
- The full brief for the new painting is in [town-art-spec.md](town-art-spec.md), and its layout file is ready.
- Open the game with `?townspots` to see every click area outlined while lining a painting up. Gear counts toward
the host's strength when missions scale. In battle, the bought weapon shows (the puppet already draws each weapon kind) and a
bought helmet switches the puppet to its helmed head. Other pieces don't show in battle yet (see the question about gear art).

**Before (for reference)** - The Smith sold 9 upgrades with 17 ranks in total (`UPGRADES` in `js/game/data.js`): +15% damage,
+15% health, -10% damage taken, +15% attack speed, slower aging, a plague cure, thorns, lifesteal and an extra
target per swing. They're paid with essence and lost when the host dies. With the Cathedral (10 gifts × 3 tiers, Grasp's Throw path, 6 passives
with 17 ranks) and 4 advisors (the advisors are out of the game since December 16), a late run offers about 60 purchases in two currencies.

### Guiding progression

**Design (agreed)** - The biggest guidance problem is the **first 1–2 missions**: players don't understand the
tutorial. Later (around mission 4), players need to be **told when to push a harder difficulty** and **when
they may be ready for the first boss**, instead of finding out by dying.

**Readiness (agreed)** - Mission posters show danger **relative to the current host**, not as an absolute number:
for example green (you'll manage), amber (a real fight), red (this will likely kill you). The same applies to the Decree boss poster,
so a player can see when they're ready to push a harder tier or take on the first boss. The estimate has to account for
this host's stats, owned spells and gear. Today's `power()` counts only spells, passives and Smith ranks.

**Built** - `Game.readiness(m)` in `js/game/game.js` runs a rough duel on paper. For each wave it compares how long the host
lasts (health, armour, lifesteal against the three hardest-hitting foes) with how long the host takes to clear the wave.
Clearing speed counts damage, swing speed, cleave and crit, times a spell factor: +0.4 per owned spell, +0.15 per tier and
a little per passive. The worst wave decides the result. Bosses count at 80% health, and the Tower's elite is added to its wave.
- Thresholds (`READY` in `js/game/game.js`): a ratio of 1.4 or more shows green "You'll manage". 0.65 or more shows amber
  "A real fight". Below that shows red "Likely death".
- A line under the posters gives advice:
  - When the Decree is up: "Not ready for the Great One" or "You may be ready".
  - Otherwise, whether this host is strong enough for Hard jobs.
- Checked on paper: at mission 5 with a fresh host, Easy is green, Medium amber and Hard red. After buying about 400
  essence of gear by mission 8, Hard and boss jobs move into amber.
- *Playtest:* the thresholds are guesses. Note whether players who take an amber job survive it, and whether a green job
  ever kills them.

**What new players miss in missions 1–2 (observed):**
- That spells have **cooldowns** (see Cooldowns above).
- That **dragging the mouse aimlessly does nothing**. Spells only happen on a foe or as a drawn gesture.
- What the **rewards on the payout screen** mean (XP, essence, favour, years).
- The **plot**: why they're doing any of this. It should be more exciting and clear.

### The payout screen

**Design (agreed)** - Rewards are **taught one at a time**, each one **alongside where the player uses it**.

*(Since December 24 the opening shows one reward after each of its fights: essence, then XP. The usual payout shows all of them.)*

**One plain screen after every fight (December 27, Ofek)** - see "One plain victory screen" below (`results` in `js/ui/results.js`). The framed cells, the
life essence total and the stamp are gone. With a stake on the table the reel still spins first, to ×0, the skull or the Lord's multiplier.

**Built** - In the first run, the payout shows XP from mission 1 (when the Cathedral opens), essence from mission 2
(the Market) and favour from mission 4 (the goal). A reward shown for the first time is outlined, with a line saying where it goes.
The town already points at the newly opened building. Later runs show all three.

### The opening cutscene

**Design (agreed)** - The opening is a mission that gets **completely overrun**. When all seems lost, a
**high-level caster** arrives and saves the player. The **Lord's eye floats above him**, marking him as another of
the Lord's casters and not an enemy.

*(Since December 24 this scene ends the opening's **first** fight, see [the opening](#the-opening-dec-24): about 14 seconds, four gifts, one line. He doesn't heal the body: it is dead, and three new ones fall from the sky.)*

**Remade December 16 (your brief)** - The saviour scene now happens at the **end of the first level**, not before it.
*(Replaced on December 25 by the scene in `js/tutorial/giant.js`, see [the opening for everyone](#the-opening-for-everyone-dec-25).)* Built in `js/tutorial/rescue.js` (`rescueDue`, `startRescue`, `updateRescue`), triggered from the first fight in `js/main.js`.
- **The first level plays normally**, with its lessons (watch, move, hold, drop, rest, clear them).
- **The ambush:** when the last wave is out and at most one foe still stands, "AMBUSH". Ten foes far beyond the body
  (Templars and brutes with red eyes, three times the damage) pour in from both sides: "TOO MANY". The host cannot die.
- **The fall:** after about 7 seconds, or when health drops low, the body falls to the ground ("YOUR HOST IS FALLING").
  The worm can do nothing, a heartbeat thuds and the screen slowly turns red. A Skip button appears.
- **The beam:** a green beam falls from the sky beside the body, and the Lord's caster (the Lord's eye over his head)
  descends in it. When he lands, a shockwave throws nearby foes down and the red clears: "ONE OF THE LORD'S OWN".
- **The purge, every blow a different high gift**, each named over his head: Smite, Vortex, Sever, Boil, Puppet (a foe
  turns on the others), Leech, Ground, then **Wrath**: every foe still standing is struck down from the sky in turn.
- **The heal:** he walks to the fallen body, leans over it, and a green "+100 HP" rises above it. The body gets up.
- **His words, in a speech bubble:** "YOU WILL ONE DAY BE AS STRONG AS ME, WORM." then "FOR NOW, BIDE YOUR TIME."
- **To town:** the two walk off together, the screen fades to black, and the body arrives in the hamlet. There is no
  results screen; the mission counts as won. In the hamlet the Lord says "SERVE ME, WORM. GROW GREAT, AS HE DID." and
  "FAIL ME, AND YOUR GREEN FIRE GOES OUT. FOREVER.", then the usual cards follow.
- It plays once per tutorial run (`meta.introSeen`). In the 2.5D look the saviour wears the Crown of Thorns, Templar plate,
  spiked pauldrons, chausses and sabatons.
- The old pre-fight version (`rescueIntro`) is removed.

**Current behaviour (missions)** - Missions offered: mission 1 is a single small chapel job, Easy + Medium until mission 5, then
Easy + Medium + Hard (`makeMissions` in `js/game/game.js`). Difficulty is shown as skulls: Easy 1, Medium 2, Hard 3, a great one 4
(December 30, Yuval; before, one for each point of difficulty, up to 10, which stuck out of the card). The number behind it rises with the
player's power (`power()`: spells, passives, Smith ranks) and with years passed, but nothing tells the player whether *this
host* is ready for it. A Decree boss appears once favour reaches 50 / 140 / 260. That threshold is about favour,
not strength, so it can appear before the player is ready.

### Feedback for strokes that do nothing

**Design (agreed)** - A mouse stroke that casts nothing gives a **visible fizzle**: the trail turns grey,
breaks up and hisses. Players can see that aimless dragging does nothing.

**Built** - `trailFizzle` in `js/ui/ui.js`, checked after every stroke in `pointerUp` (`js/battle/combat.js`). A cast
blocked by a cooldown says how many seconds are left instead. Note: straight swipes (Ground, Leech, Sever) only count if drawn in under
0.52 s (`classifyStroke`). A slow swipe now fizzles visibly, which may show whether that limit is too strict for young players.

### The Cursed Reliquary (December 23, on its own branch, waiting for Omer's review)

**The look.** A lost 1980s dark-fantasy film, shot with handmade puppets and real candlelight. Everything is old, heavy
and touched by hand; warm candles stand against cold blue fog; colours are muted browns, bone and dried-blood red.
**Green belongs to magic only**: the worm, the Lord's Eye and the gifts. Film grain, a soft glow and slightly faded
colour lie over everything, and fighters keep a bright side and a cold edge so a fight stays readable.

- All bodies, armour, weapons, props, the arenas, the hamlet and the Lord's window are modelled by scripts in
  Blender 5.3.1 (`tools/blender/`). The light of each place is baked into its model.
- Hosts age in front of the player: hair greys, skin pales, old wounds show. The faces on the cards and in the fight are
  photographs of the 3D bodies.
- The Lord is one huge living Eye behind smoke and leaded glass. It follows the mouse.
- The live game's look is on `main`. `?look=classic` still opens the older 2D look.

**The camera: looking into the box.** A fight is a small film set seen from the front and a little above. The camera
follows the host and steps back when the fight spreads. Since December 25 (Yuval: too high, a bit closer) it looks down at 13 degrees
instead of 24 (`BOX.pitch` in `js/engine/render.js`) and stands nearer (`BATTLE_ZOOM` 0.92, was 0.76). It still steps back and looks up
while a body is held or thrown, for a great one, and for a crowd that is spread out, so an upward throw stays in the picture.

**One straight line (December 24, asked for by Omer: easier to understand and play).** Nobody steps into or out of the screen any
more. The host, every foe, the great ones, the saviour, thrown bodies, stones, kegs and spells are all on one line that runs left
and right (28 m wide: `ARENA` and `LANE` in `js/battle/parts.js`). Things still fly up and fall down. What follows from it:
- A gift is aimed left and right only: a shape drawn anywhere above or below a foe finds it. A throw along the ground meets
  everyone in its way.
- Foes fight two abreast and go round the host (see Crowds). Small foes walk on past a great one that stands between them and the host.
- Stones and kegs on the ground are drawn a step behind the line, so fighters walk past them and never through them. Lifted, they
  come onto it.
- A Vortex carries bodies to and fro through its whirlpool.
- The worm outside a body crawls left and right too, and climbs over a body that lies in its way.
- The host wastes no steps walking round a crowd, which made fights about half as costly in simulated runs. The blows of foes (not
  of great ones) landed 1.4 times harder to make up for it (`CROWD.blows`; 1.15 since December 25, 0.98 since December 30, see Crowds). Health lost in the same fight, in full bars, before
  and after: 8 foes, body alone 1.03 and 1.08; 8 foes with gifts 0.36 and 0.33; 16 foes with gifts 1.15 and 0.92.

**The mouse, and nothing else (December 24, Ofek).** The host walks and strikes by itself; the player only uses the worm's gifts.
The steering keys and the dodge that came with this look on December 23 were taken out: the whole point of the game is that you are
the mind and not the body. What a dodge used to save (one blow in four) is now taken off every blow instead (`TUNE.blows` 0.75,
"Damage the body takes" in the Dev Tool), so the fights and the danger colours stay as hard as they were fitted. Cocoon, the one gift
that had a key, now closes by itself on the blow that would have killed the body (since December 28 it is Second Chance, and it asks first: see
[the powers that are always on](#the-powers-that-are-always-on-december-28-ofek)).

**Crowds (new).** Three melee foes strike at a time, two in the opening and in the first five jobs of a run (`CROWD` in `js/game/data.js`); the others wait.
**A front line of three, and a second row that throws (December 30, Yuval).** With three on one side, two stand in front, one in each file, and the
third strikes from between them, half a step behind, reaching over their shoulders (`MOVE.midBehind`, `midReach`). Those who wait stand a little closer. In a
crowd some of them throw what they have (see [the foes' tricks](#enemies-three-peoples-december-29-voted-by-the-team)): only while they wait, only from less than 4 m,
at half a blow, held up over the shoulder for 0.75 s first, one thrower at a time with 3 s between throws, and twice in a life. A shield stops a
throw. The blows of all foes but great ones are lighter for it (`CROWD.blows` 0.98, was 1.15): over 21 kinds of simulated fight, 25 to 40 of each, before and after,
the health lost is the same (19.7 bars in all, 19.6 now). The danger label counts the third striker for 0.7 of a foe and a throwing second row for 0.35,
which is what they were worth in those fights.
**Two abreast, and round the back (December 25, Yuval: they stood in one long queue).** Foes on foot stand in two files, shoulder to
shoulder: one is drawn half a metre in front of the line and the other half a metre behind it (`MOVE.shoulder`). When one side has
three more foes near the host than the other, one of them walks round behind the host and attacks its back (`MOVE.roundMore`), one at a time.
It is only drawn that way: every body still stands on the one line, so gifts, throws and hits work exactly as before, and a body that
is lifted or flying comes back onto the line. With foes on both sides more blows land, so each one was made lighter (1.15,
was 1.4): over eight kinds of simulated fight, 20 of each, the health lost stays the same (12.9 bars in all, 12.7 before).
A foe about to strike flares warm for a blink. Great Ones ignore the limit. Some foes climb out of the ground. This
answers the tester note about groups that killed the host too fast.

**Essence is life.** The fight's essence counter now says YOUR LIFE, and How to Play says it is the worm's life and its
only money (testers did not understand why a run ended at 0).

**Joined with the five-minute opening (December 23, asked for by Omer: the look and 3D from here, the gameplay from Ofek's branch).**
Where the two changed the same thing, the opening's gameplay stays and is filmed by the tilted camera. What was decided:
- The old tutorial fights are gone.
- The worm on the floor is wet flesh lit from inside instead of pure light, and the lens sinks to the floor for the crawl, the
  old body's death and the choice of three (`NEAR` in `js/tutorial/opening.js`). Light from the sky is a soft shaft.
- A great one's entrance starts and stops nearer the middle (this field is smaller) and the lens steps back and looks up, so a
  giant is seen whole when it roars.
- **A wider view and real throws (December 24, Omer's playtest: too close to throw anyone into the air).** The fight camera stood
  about a third further back (`BATTLE_ZOOM` 0.76; nearer again since December 25, but it steps back for a throw) and looks higher while a body is held or flying. A flick up now sends the body
  up to about 7 m, straight above, and down again inside the field; before, it hit the back wall. The flick is read as the fastest
  tenth of a second before letting go, so a cursor stopped by the edge of the screen still throws.
- The end-of-run gallery is shown before the Lord's real Eye, darkened behind the words; the drawn eye is hidden there. (A won run has a screen of its own: "The end of a run".)

**Speed.** The goal is 60 fps on a laptop. Auto graphics lowers the picture's resolution as soon as a fight runs under
52 fps, goes to Medium below 30, and drops shadows and glow only if that is still too slow. **F2** shows a frame counter; adding **`?bench`** to the address plays a
fight in all seven worlds and shows a table.

### The player character's look

**Design (agreed)**
- The host must **not** be built from separate limbs like the enemies. It should be **one solid painted figure**.
  The possession cutscene, which zooms in 2.4× on the host, currently shows the cut-out pieces falling apart
  (green and red fragments on an empty field).
- **Each host type should look different** (Guard, Pilgrim, Bell-Ringer, Butcher, Monk, Hunter, Widow, Squire,
  Gravedigger, Hedge-Witch).
- **Armour and weapons bought in the market appear on the character** and change how it looks.
- **Animation is frame-by-frame** (option B, chosen over a single rigid figure with gear layers, and over keeping the
  puppet in battle). Each host type is drawn in a set of poses (idle, walk, attack, hurt, …) and played as a
  sprite sheet. This looks best and costs the most art: every gear look has to exist in every pose.
- **Shared bodies.** Host types share **3 body builds** (lean, broad, robed) and differ by head, colours and
  portrait.
- **Every armour piece shows on its own (updated with the market rework).** It replaces the old "3 looks per build"
  plan. Each of the 19 pieces (head, shoulders, chest, legs, feet) is painted as its own transparent sheet over the
  body, in every frame. The game stacks the worn pieces, and so the market's helm, pauldrons, chest, legs and boots
  can each be seen. **Weapons** are one picture each, held at a per-frame hand point. The exact list of sheets,
  colours and poses is in [host-art-spec.md](host-art-spec.md).

**Painted art is in (Gemini sheets, December 2026).**
- All three builds play painted frame-by-frame bodies, with nearly every armour piece and all 8 weapons painted in.
- The cut-out puppet is now only the fallback.
- What is still borrowed or missing is listed in [host-art-spec.md](host-art-spec.md).
- **Weapons held in the hand (December 16):** 22 of the 24 per-build weapon sheets are in. Each weapon follows the
  body's own hand frame by frame (swings with the arm, rises in the wind-up, drops on death); Gemini's painted hands
  were removed because they looked wrong. Only `lean` and `robed` longsword use the older sheet. The player graphics
  are to be recreated completely later. Status is in [weapon-art-ask.md](weapon-art-ask.md). Art is loaded with
  `?v=` from `manifest.json` (`v`), so bump it when a sheet is replaced under the same name.
- **Painted enemies load fast:** the cut-out enemy sheets are WebP now (2 MB instead of 27 MB of PNG; the PNGs stay
  as the source), and a fight waits for them (at most 15 s) instead of starting with the 3D bodies.

**Built (engine side)**
- `js/art/hostart.js` plays layered frame sheets from `assets/hosts/`: body, then feet, legs, chest, shoulders, head,
  then the near arm, the pieces' front parts, and the weapon.
- The older whole-body sheets (rags, mail, plate) still work as a fallback.
- It was checked in a headless browser with placeholder sheets.
- `tools/host-sheet-tool.html` is the artist's checker. It shows layer toggles, plays the animations, draws feet and
  head guides, shows onion skin, sets hand points by clicking, and checks each sheet.
- Until sheets exist, the **puppet wears the gear** (`js/art/gearlook.js`):
  - The chestpiece and leggings repaint the puppet's own body with a pattern for each kind: quilt, chain, plate,
    barbs or splints.
  - Pauldrons and boots are drawn on.
  - The helmet replaces the head.
- The possession close-up shows the host type's portrait instead of zooming into the cut-out pieces.

### Hit and spell effects (built, December 15)

Playtesters asked for hit upgrades to show. Sprite effects from Kenney's free Particle Pack (CC0, 16 sprites in
`assets/vfx/kenney-particles.webp`) now sit on top of the blood and rings (`sprite`, `hitFx` and the others in `js/engine/fx.js`).
- **Every blow shows how hard the body hits.** `hostEffective().dmgBoost` (Whetted Steel ranks, weapon damage, Berserker)
  picks one of four looks: a pale arc for a plain body (below ×1.2), gold for ×1.2 or more, orange with a burst for
  ×1.5 or more, and a big flare with a shockwave ring for ×1.9 or more. Critical hits add a white star and sparks.
  Cleave hits past the first use the plain look.
- **The host getting hit:** a red claw mark.
- **Thrown bodies, heavy-into-heavy slams, Ground and stomps:** a hit flash and dust puffs sized to the impact.
- **Smite:** three flickering textured bolts, a lightning web and a green glow at the foot, plus dust.
- **Powder kegs (`kegFx`, `fuseFx`):** a thrown keg trails black smoke and fuse sparks. When it bursts: a short flash,
  four fireballs that tumble outward, 14 embers, 8 flames that keep burning on the ground for 2-3 seconds, and a column
  of 11 black smoke puffs that rises, leans and spreads for about 3 seconds. Second atlas `assets/vfx/kenney-fire-smoke.webp`
  (Kenney Smoke Particles, CC0, colour; plus white flames from the Particle Pack), quantized to 74 KB.
- **Blood (Kenney Splat Pack, CC0, `assets/vfx/kenney-splats.webp`):** ground stains are now 16 splat shapes in five
  reds instead of plain circles, stretched front-to-back because the camera sees the ground at a low angle. Every hit
  throws a spray of splats the way the blow went, sized by damage (`bloodSpray`). Bodies that burst (Vortex, Boil, big
  impacts, Smite, a torso split by a throw) leave a red mist cloud with big splats (`bloodMist`). A corpse that stays on
  the ground bleeds a pool that spreads over 3-5 seconds (`bloodPool`, 24 at most). A host under 35% health drips blood
  as it fights, faster the lower it gets.
- **Armoured foes (`metalSparkFx`):** a melee blow on a foe with armour above 0.2 (the Templar) throws a white-hot
  glint, a golden glow and 10-17 sparks that mostly bounce back toward the host and fall under gravity. A blow that
  glances off a bug's carapace (SHELL) sparks too.
- **Vortex:** two counter-spinning swirls for the spell's duration. **Every cast:** a green glint where the gift lands.
- **Big hits on the host:** a blow worth 10% of the host's health or more also flashes the edges of the screen red
  (`#hurt-big`), stronger for bigger blows.
- **Drawing a spell:** the worm cursor gathers a green halo and three orbiting motes, brighter the longer the stroke.
- **Grasp:** a green glow on each held body and motes running along the tendril. **A throw:** a green streak behind a
  body thrown fast, longer at higher speed.
- **Leech:** red drops run along the sagging blood line into the host and flash red when they arrive.
- **Boil:** steam puffs and bubble rings rise from the victim, faster as it nears bursting.
- **Possession:** a green worm-light burst (flash, ring, 18 rays) when the eyes turn green in a new body.
- **Very heavy foes only** (bosses and anything at scale 1.3 or more, such as the Unholy Templar): dust at each footstep, a
  small camera shake on boss steps, and a flattened shock ring with dust where their blows land.
- **Bosses:** dark smoke spirals into them while they wind up a special (red for the Rival Parasite), and their death
  is a flash, three shock rings, a burst, dust and a cloud of blood.
- **A great one's entrance (December 23, `js/battle/entrance.js`):** the fight waits and the music drops low. Black bars close in,
  the camera finds the boss as it walks in with heavy steps, it roars, its name lands and its song comes back at full strength (the song
  plays from the first wave of its fight on: December 29, Yuval). Then its health bar fills and the fight goes on. About 4 seconds, 3 for a great one met before; a click,
  Space, Enter or Esc skips it. Nothing can be hurt meanwhile, and a held body is let go. The tutorial's great ones don't do this.
- **A great one's death (December 27, `js/battle/harvest.js`):** the last blow ends the fight. The boss reels, sinks to its knees
  (every foe still standing drops dead with it), and falls on its back. The player's body leaps onto it, drives its weapon in, cuts
  the belly open, reaches in, pulls twice and tears out a long worm. It holds the worm up; the Eye of the Lord opens above, a green
  beam comes down, and the worm is drawn up it and swallowed. "DEVOURED", then the victory, with the body standing on the giant.
  - About 9 seconds. The first click (or Space, Enter, Esc) only shows "CLICK AGAIN TO SKIP", because the player is still clicking
    from the fight; the second goes to the victory. Nothing can hurt the body meanwhile.
  - It plays for every boss of a Decree, the Rival Parasite too (its worm is red). The weaker great ones of Hard jobs and the
    Tower, the tutorial's giant and the classic look keep the quick burst.
  - It falls by its own weight (December 30, Yuval: the bodies looked stiff, and wings still beat): `js/battle/fall.js` tries out a few falls of the ragdoll in
    a hundredth of a second and plays the first that ends on its back with the belly free. From then on the limbs are loose and the trunk is held, and every
    stab and tug jolts it. What the second bodies have besides limbs (wings, hair, tail, hem) goes limp in `layDead` (`js/sculpt/second.js`), and the lights
    inside them go out (`dim` in `js/sculpt/dress25.js`).
  - The wound, the worm (a rope with weight) and the beam are in `js/battle/harvestparts.js`. The cut follows the shape of whatever
    body has fallen, so a new boss needs nothing of its own; `BELLY` in `harvest.js` moves the cut if it lands badly.
- **What a great one turns into (December 30, Yuval's designs, `js/battle/phase2.js`):** at half its health a boss of a Decree changes its body
  and its whole way of fighting. No blow is so hard that it skips this: the health stops at half. Three steps:
  1. **A small cutscene of 7 to 8.5 seconds, filmed from close by** (December 30, Yuval: "show what is happening to the boss"; before, 2.5 to 6 seconds in the fight's own picture). The fight
     holds its breath, the camera leaves its box and cuts from one picture to the next (`js/battle/turnfilm.js`), on the clock of the song, which breaks off and slams back in. What it says stands large
     over the lower bar. *The Mother:* she bleeds and looks up; throws her hooks into the yards; leaps; opens her arms on the bow; and with the slam the sea rushes into her. *The Colossus:* its faces cry
     out; strands of flesh come up out of the floor and wind round it; the two halves of the cocoon shut on its last face; its heart starts to beat inside. *The Abbot:* the blow has rung his bell; he
     grips it and breaks it; holds up his cross; drives it in, seen from the side; twists it, and burns from inside; and the Prince opens his wings. The Mother's and the Colossus' return is
     filmed the same way (4 seconds: her hair rises and her eyes light up; the cocoon tears and the wings open). Whoever stands between the camera and the great one is not drawn for that picture.
     The first click only shows "CLICK AGAIN TO SKIP", the second skips. A little quicker for a great one met before (not the Abbot, whose words are recorded).
  2. **Out of reach.** Nothing can hurt it ("UNTOUCHABLE") while 7 to 10 of its people come. It is over when they are dead, after 5 to 7 seconds at the
     soonest and 13 to 15 at the latest.
  3. **The second body**, a sculpt of its own (`tools/bosses/second.py`), quicker, with new attacks. Every one is drawn on the floor before it lands.
  - **The Mother of Hooks** leaps on her chains onto the ship behind the fight and drinks the sea: green strands run from the water into her while her children come.
    Then her hair rises, her eyes and veins light up green, and she leaps back. *The tide:* a wave runs along the whole field and drags the body with it; Blink goes through it, and it
    throws her own people about too. *The reaping:* all her hooks at once, in front of her and sometimes behind, and they pull the body in. *The hooks:* five of them drop out of the dark, one after another,
    each where a ring shows. *The haul:* her old hook on a chain, now seen in time.
    **Easier to read (December 30, Ofek):** where she is about to strike is red on the floor, because green is the player's own colour. While her children come, the strands and sparks round her are few, thin and dark
    (the film keeps all of them). One line of text, "KILL HER CHILDREN": no names of new foes, no tip about Blink, no "THE TIDE".
    **Fewer at once (December 30, Ofek):** at most 5 of her children stand on the field together (it was 9); still 10 in all, the next one comes as soon as there is room, and each strikes
    40% harder. In simulated fights her children cost the body about as much health as before. From here to the end of the fight a small green arrow and a green edge mark the player's body.
    (`atOnce`, `hard` and `mark` of `SECOND` in `js/battle/phase2.js`)
  - **The Flesh Colossus** closes into a cocoon that beats like a heart. It tears open and a larval butterfly comes out, with faces all over its wings. It hangs in the air, where the player's
    own weapon cannot reach it. **Ground brings it down; so do hard blows** (something thrown, Smite, Sever) that take 5.5% of its health within 3 seconds. It then lies on the floor for 4.6 seconds and takes half as much again. *The sweep:* from
    one end of the field to the other, sometimes there and back. *The dust:* three clouds off its wings that slow and choke. *The grubs:* they rain out of its belly (nobody eats these).
  - **The Bell Abbot** breaks the bell on his head on the words of his song, drives his cross into his breast, twists it, and at the slam he is a black and red demon prince. He circles over the
    fight spitting fire, and comes down. *The leap:* up out of sight; a red circle follows the body, stands still for 0.6 seconds, and there he lands. **Blink out of it** and he is stuck for 1.9 seconds, open to
    blows. Ground catches him on the way up. *The claws:* three strokes, each a step further. *The breath:* fire along the ground, with coals after it. *The spitting:* four balls of fire.
    The rule of his bell (only thrown things hurt him) ends with the bell; thrown things still hurt him the most.
  - **Tougher against strong players:** the second bodies feel 42 to 60% of a blow, and whatever a single blow takes above 3.5% of their health counts only a third. In fights played by a
    bot the second half lasts about 30 seconds, against 10 to 16 before.
  - **Not for** the weaker great ones of Hard jobs and the Tower, the tutorial's, the classic look, and the Rival Parasite (his campaigns are not finished): there the old rage stays (`bossPhase2`).
- **The souls of the dead (December 27, `js/battle/gather.js`):** a won fight ends with the body raising its free hand. A blue-green
  soul with a hollow face peels out of every corpse, hangs over it, drifts across the field and is drawn into the palm. Each one adds
  what that foe was worth to a life essence counter over the hand, on a note higher than the last, and they come quicker and quicker.
  With the last one the hand closes in a burst of light, and the victory board follows, which opens on the same number and adds the rest to it (see *The souls and the board agree*, January 2).
  - 4 to 6 seconds. A click, Space, Enter or Esc makes the rest rush in; the first second ignores clicks left over from the fight.
  - More than 18 dead (12 on Low graphics) share souls. In the Tower the counter is the Tower's pot. In the opening's second fight
    the souls are the purse for the first weapon.
  - Not after a great one of a Decree (it has the worm's ending), not when the body died, and not in the classic look.
- **Levels:** missions titled Burning, Siege, Fall of or Storming (and sieges) have embers rising and ash falling;
  every other level has low drifting mist.
- **Lanterns** flicker unevenly, sputter now and then, sway, and the first four in a scene throw a real point light
  that flickers with them.
- **Unlocks:** a band of light sweeps across a newly bought spell, spell tier, passive, gear piece or building, and
  loops across the power-unlock popup icon and the coached town hotspot.

Sources checked (December 15): FXElements sells stock video footage (a few free categories need an account). Video
is too heavy for a browser game, and committing the files to a public repository would redistribute them, which stock
licenses usually forbid (not checked in detail). ActionVFX, also a stock footage shop, refused the request (rate limit). LottieFiles animations are flat UI
cartoons that clash with the inked style. effect.kitlangton.com is about the TypeScript "Effect" programming library,
not visual effects. On the GitHub "visual-effects" topic, the browser libraries (vfx-js, party-js) are DOM and
post-processing effects, not game particles. three.quarks (MIT) is a full particle engine, but its versions for
three.js 0.170 are older (0.16), and the pooled sprites above cover what the game needs. Kenney's Smoke Particles
pack (CC0) now supplies the keg fire and smoke.

### The tutorial choice (built, December 15)

*(Replaced on December 23 by [the opening](#the-opening-dec-24).)*

Every new run starts with a popup, "THE TUTORIAL", with **Play the tutorial** (the big button) and **Skip tutorial**
(`tutorialChoice` in `js/ui/ui.js`, `startRun` in `js/main.js`). Playing clears everything the tutorial remembers
(`Game.resetTutorial`: the story, picture cards, yards, gesture counts), so the whole tutorial plays again from the
start: the story at the first mission, the scripted first fight, the lessons and the step-by-step hamlet. Skipping
starts a normal run with 15 XP and turns off the first-time pictures in fights (`meta.skipLessons`). Before this, the
tutorial played only until the first run was won or reached 6 missions, and could not be replayed.

### PARAXITICAL: the name, the title and the gifts' new look (December 16)

- **The name** is now **PARAXITICAL** everywhere the player sees it (tab title, loading screen, title, HUD, the
  launcher `Play PARAXITICAL.bat`). Save keys keep their old `hostbound_*` names, so existing saves still load.
- **The title screen is alive** (`js/battle/menufight.js`): behind the menu a silent fight never stops. A worm-ridden body in
  fine armour holds the middle of an arena, foes walk in from both sides a few at a time (sometimes a heavy one), and
  the worm draws its own gifts as real strokes through the real gesture reader: Hurl, Slam, Rend, Ground, Vortex,
  Leech, Sever, Smite, Boil and Summon Thrall, one every 1.6-3.2 s. It uses its own game object that never saves, a stub
  interface (no HUD, no words in the world), no sound at all (`AUDIO.hush`), a barely shaking camera, and a fresh
  arena in the next land every 150 s. The menu sits on the left over a dark fade; the fight plays on the right. It
  stops the moment the game leaves the title.
- **Loading screens**: the boot screen has a turning double ring around the Eye, the green-lettered name, a thin
  moving bar and lines that change while it loads ("Flesh is cheap.", "The Eye opens."). The same ring shows as a
  short veil while enemies or 3D models are still loading before a fight (`ui.loading`).
- **The gifts, in the 3D look** (replaced on December 29, see [the new looks](#december-29-the-gifts-new-looks-ofek-and-yuval)) (`js/engine/fx.js`, a new spell atlas `assets/vfx/kenney-spells.webp` from Kenney's Particle
  Pack, CC0; the other links checked earlier are paid or video libraries): every cast shows a turning sigil where it
  takes hold; Grasp snaps a ring shut and lays a seven-point circle under the body, with crackles while held; Hurl
  throws a crescent of force and lands with a shock band; Rend tears red crescents; Ground drops a column of light and
  burns a five-point circle and a scorch into the floor; Vortex turns a dark aura with a spinning sigil and arcs at
  its rim; Leech marks each drained body with a red sigil and the host glows as it drinks; Smite marks its spot with a
  circle, then strikes with textured bolts, side arcs and a scorched ring; Sever flares along its seam; Boil glows like
  a coal before it bursts in a red flare and a ring of steam; thralls glow green (December 29; a puppet used to carry a green sigil).
  Floor marks are textured planes lying on the ground (`floorFx`), the rest pooled sprites.

### Playtest fixes (December 16)

From a playtest: players did not know the tutorial was part of their real run, did not notice practice, bought the
wrong weapon and did not understand an old-age death. Fixed with as little new text as possible:

- **The choice** now reads "PARAXITICAL · The tutorial is played inside your real run", with **Play with tutorial** and
  **Play without tutorial**.
- **Tutorial badge** (`tutBadge` in `js/ui/ui.js`): a "TUTORIAL" tag in the top-left for the whole tutorial, one diamond
  per mission (`Game.TUT_END` = 8), and a **Skip ▸** button with a Skip / Keep learning confirm
  (`App.skipTutorial`, `Game.endTutorial(true)`). After mission 8 a full-screen **TUTORIAL COMPLETE** beat says
  everything is open and the run goes on (`tutorialComplete`, called from `showNews`).
- **First-run shop**: it always opens on the best buy. Every other piece and tab is blacked out and refuses clicks.
  A glowing arrow points at the best buy, then at the buy button, and the purse lights up. After buying the close
  button pulses. The long guide text is gone.
- **Practice yard** (`startTraining`): the host stands still and never attacks (`battle.hostPassive`), the dummies
  stand in fixed slots, never move or hurt, and cannot die (hp topped up). Only the gift being practised (plus Grasp
  for Rend) is shown and usable; the others are hidden (`.tr-off`). "PRACTICE" flashes at the start.
- **No recharge in the yard** (December 24): every try can follow the last one at once. "AGAIN!" shows after the first cast.
  A second Ground on a foe still pinned (a stomp) counts too. The red cooldown scene (`cooldownLesson` in
  `js/ui/hud.js`) used to play here; it now plays once, in the first fight where a gift is cast too early.
- **Old age**: the results screen shows a red line, "☠ {host} died of old age" (or the other cause), even on a win,
  and the Lord says "FIND A NEW BODY." in the tutorial.

### The first run, step by step

*(Replaced on December 24 by [the opening](#the-opening-dec-24). It used to open one place per return to the hamlet over eight
missions, each with a picture card.)*

### Difficulty and prices (December 15, second pass)

A player beat the whole decree in under 50 of the 250 years, so the run was made longer and growth dearer. The basic
tier of everything stays cheap; everything past it costs much more.

- **Favour for the great ones** is about 1.75× what it was: The Three Traitors 90 / 250 / 460, Three Crowned Skulls
  100 / 280 / 500, Drown the Saints 110 / 310 / 550. Favour fades 1.0 a year (was 0.6). A boon comes every 90 favour
  (was 60).
- **Spells:** learning a gift costs the same as before. Deepening it is priced from the gift's own cost:
  tier 2 = 250 + 2× its cost, tier 3 = 600 + 4× its cost (`tierPrice` in `js/game/data.js`). For example, Grasp is 280 /
  660, Leech 530 / 1160 and Smite 890 / 1880 (the flat prices were 120 / 260).
- **Passives and host upgrades:** the first rank keeps its price; rank 2 costs 3× and rank 3 costs 6× the first.
- **Gear:** pieces up to 100 essence keep their price; pieces above that cost 1.6× more. The cleaver is 150, so the
  tutorial's first essence can still buy a weapon. The top pieces are now long goals: Gravel Maul 870, Blood-Drinker
  730, Templar Longsword 625, Great Helm 585.

### Leech (reworked December 15)

An upward swipe hooks a **blood line** into the foes it passes and into the ones around them (within 5 m, nearest first;
since December 26, before that only those under the swipe). **Never more than 4 lines at a time**: more looked crowded. All
numbers are in `LEECH`, `js/game/data.js`:

| Tier | Time | Heal a second, per line | A foe dies on a line |
|---|---|---|---|
| 1 | 7 s | 1% of full health | +10 health, only the first 2 of each swipe |
| 2 | 9 s | 1.4% | the same |
| 3 | 9 s | 1.4% | the same, and every death gives 5 essence and sends its line to the nearest free foe (7 m) |

- **The burst** (`leechBurst` in `js/battle/spells.js`) comes however the foe dies: by any gift, by the body's blade or by another foe. Two
  deaths at the same moment add up to one number. It never goes above full health.
- A line drains its foe a little every half second. It breaks when the foe dies or is more than 16 m away. A new swipe renews the lines of
  the foes it takes again and lets go of the others. Recharge 10 s.
- **How strong it is now**, in simulated Hard jobs with an ordinary player's hand (30 to 75 fights each, so roughly), before December 26 ➜
  now: 5 gifts won 5% ➜ 28%, 7 gifts 61% ➜ 88%, all gifts with Leech at tier 3 90% ➜ 97%. The danger colour counts Leech for more
  (`Game.GIFT_DPS`, 2.8 ➜ 5.5).
- *Playtest:* does a young worm with Leech find Hard jobs too easy now? Is it a must?

### Smite (reworked December 15)

A zigzag calls the Eye's green lightning. A thin column of light marks the spot for about 0.4 s, then the strike
lands. It comes with jagged bolts, a burst of light, a long hit-stop, a camera punch and a heavy shake. It deals 55–85
damage, more at the centre, and 40 to bosses.
- **Foes it kills** are blown apart upward, with limbs and organs flying.
- **Survivors** are thrown high into the air, lose a limb (heavies half the time), and are stunned for 1.8 s (2.8 s
  at tier 2).
- **Green fire** licks the ground for a moment after the strike.
- **Tiers:** tier 2 widens the strike; tier 3 adds two more strikes either side.

### Vortex: a control spell (December 15)

The Vortex lifts foes and holds them helpless, spinning and stunned, so the host and other spells can finish them.
- It grinds only about 5 damage a second.
- Bodies spinning in it don't crash-damage each other any more. That collision damage was what made it so deadly.
  A body thrown into the whirl still crashes as normal.
- It shreds only corpses.
- On release, foes drop out stunned for 1.4 s (2 s at tier 2).
- Tier 3's burst deals 20 damage and stuns everyone near for 2.5 s.
- Its contract now asks to *catch* foes in the Vortex instead of killing them with it.
- **It catches only whom the whirl touches** (December 30, Yuval; `VORTEX` in `js/game/data.js`): 1.1 × its radius (3.6, then 5). It was 1.6 ×, far outside
  what was drawn. Tier 3's burst reaches 1.25 × (it was 1.8 ×), and its ring is drawn at that size.

### Lord's boons: at most one per win

Favour can cross several boon marks in one mission. Only one boon is offered per win, and none while one is still
waiting to be taken. The leftover favour carries over to the next win.

### Cathedral layout

The skill tree, the selected gift and the passives fit on one screen with no scrolling. The passives are a
column on the right (since December 28 each has a drawn sign and one short line: [the powers that are always on](#the-powers-that-are-always-on-december-28-ofek)).

### Enemies: three peoples (December 29, voted by the team)

Every great one has a people of its own, and a foe is only ever met in its land. The foes from before (militia, bowman, flagellant, ghoul,
Templar, brute and the four bug-humans) are gone from the game: from the jobs, the tower, the practice yards, the opening, the menu and
what a great one calls. The Rival has no people: his jobs mix ten of the three.

Built in `ENEMIES`, `PEOPLE`, `foeOf` (`js/game/data.js`), `js/battle/foes.js` (what each does) and `js/battle/vermin.js` (the bugs of the Colossus).
The sculpts are in `tools/foes`.

- **Roles, not names.** Every wave, yard and scene asks for a role: `soldier` (the crowd), `shooter`, `fast`, `big` (a heavy that strikes hard),
  `tough` (a heavy that stands), `flyer`. Whoever has that role in this land comes, and two of the same role take turns.
- **Their numbers are close to those of the foes they replace,** so the balance of the jobs is the old one. What is new is what they do.
- **A trick is shown first and strikes later** (about half a second to a second). Whoever is grabbed, thrown, stunned or grounded in between never
  gets to it. Only one foe at a time does one. There are none in the opening, nor in the first three jobs of a first run.
- **Flyers** join after 5 jobs, or with the years; the first time exactly one comes. At most 1 in a wave (2 from year 80). They hover out of the sword's
  reach and swoop low now and then: that is when the body can hit them. The gifts reach them at any height.
- The first of each kind in a run is named ("NEW FOE: ...", `nameFoe`).

| The Drowned Shore | Role | What it does |
|---|---|---|
| Shackled | soldier | Its chain can catch the legs: the body is slower for a moment. Waiting, it throws a broken link of it. In front, it whirls the ball on its chain over its head and brings it down: a hard, slowing blow. |
| Netted | soldier | Throws its net: whoever is caught can't move for a second. |
| Cannoneer | shooter | A cannonball that bursts, and hurts other foes too. |
| Drowned Preacher | fast | Whips a tentacle from 3 m and pulls the body in. |
| Anchor-Hand | big | Brings the anchor down; its chain drags the body to him. |
| Boatswain | big | His claw holds the body until a gift strikes him. |
| Helmsman | tough | Blocks blades with the ship's wheel. The ghost of his drowned ship's wheel rolls out over the ground and back to him, and strikes both ways; strike him down in between and it is gone. |
| Sister Medusa | flyer | Marks a place on the ground and strikes it with a cold spark, which slows. |

| The Swallowed Abbey | Role | What it does |
|---|---|---|
| Maggot Novice | soldier | Bursts when it dies: three grubs bite until they are stepped on, or die by themselves. Waiting, it throws a handful of maggots: a weak hit, and two of them bite. In front, it throws up a stream of bile and maggots, and leaves a puddle. |
| Half-Eaten Monk | soldier | Heals by what it bites off. Waiting, it throws a gnawed bone. In front, he leaps at the body and bites three times, healing with each; a gift tears him off. |
| Three Throats | shooter | Three globs of bile, which leave puddles that hurt and slow. |
| Praying Mantis | fast | Waits, then leaps about 4 m. Opens both blades wide, steps in and shuts them like shears. |
| Reliquary Beetle | big | Its shell turns blades from the front; charges through its own people, and is dazed if it misses. |
| Two Deacons | tough | Strikes twice. Below half its health it goes into a frenzy. The litany: arms up, a song, then four light blows, left and right, that drive the body back. |
| Moth Abbess | flyer | A cloud of dust that hurts and slows. It never covers the player's view. |

| The See of the False God | Role | What it does |
|---|---|---|
| Gilded Saint | soldier | The first blow with a blade only cracks its gilding. Waiting, it throws a golden plate. In front, his halo flares: whoever stands close is blinded for 0.7 s. |
| Coal Deacon | shooter | Swings burning coals out of his censer; they keep burning on the ground. |
| Psalm Bowman | shooter | Every third shot is three arrows. |
| Bell-Head | fast | A cross on its back. About half of them open the fight by running in with it and smashing it down, more than twice as hard. Later it beats on its own bell, and the sound deafens whoever is close for half a second. |
| Unholy Templar | big | Splits the ground in front of him. |
| Fallen Seraph | big | Five burning feathers fall round the body, each place shown before. Its wing knocks back. |
| Stone Saint | tough | Blades only chip it; a crash cracks it. It stomps, and the ground shakes. |
| Gatekeeper | tough | A gate for a shield; slams it into the body. |
| Gargoyle | flyer | Spits molten lead. When it swoops it crashes, and lies on the ground for a moment. |
| Bone Angel | flyer | The last trumpet: a ring of sound that throws the body back. |

**Flyers hit about as hard as a soldier (December 30, Yuval).** Medusa 10 every 2.2 s (was 7 every 2.6), Moth Abbess 9 every 2.9 s (6, 3.4), Gargoyle 10 every
2.9 s (8, 3.0), Bone Angel 10 every 2.4 s (7, 2.9).

**The vermin of the Flesh Colossus.** Bugs live in all his mouths and crawl over him all the time. Two times out of three, instead of his hymn, he
bends down and spits out eight of them (twelve in his second half). They run at the body and bite. Any strike near them kills them, and so
does a click on one. After about six seconds those that live run back, climb into a mouth and are eaten: each gives him 1.7% of his health
(`VERMIN`). He still eats the dead, as before.

**The Flesh Colossus is a real fight now (January 1, 2027, Ofek).** A playtester beat the second great one with 82% of the body's health left. In The Three Traitors his health
went from ×1.2 to ×1.7 and his damage from ×1.25 to ×2.4 (`hp`, `dmg` of his step in `DECREES`, `js/game/data.js`). In ten or so fights played by a bot (a small number), a strong body ended with
about 90% of its health before and 10 to 50% after; an average one with 50 to 60% before and 10 to 60% after, and some of them now die. His shades, and the other campaigns, are as they were.

### Battle props

Kegs and stones stand along the back and front of the floor, and bodies walk round them. (In the classic look they stand
a step nearer the camera, `PropBody.zOff`.)

### Playtest fixes (Omer and שבו, December 13 and 15)

| Feedback | What changed |
|---|---|
| Dying early in the first run unlocked every building at once | The first run only counts as done once it was won or reached 6 missions (`endRun` in `js/game/game.js`). Until then the next run is the guided one again, without replaying the story. Since the tutorial choice, every run asks instead. |
| Sounds repeated when opening a menu like the Weaponsmith | Each click played its sound twice (the global click sound plus the button's own), and the shop redrawing under a still cursor played the hover tick again. Clicks now play one sound; the hover tick follows what is under the cursor, not the page element, and waits 250 ms after a click. |
| Stones mostly could not be lifted | Stones and kegs are drawn a step toward the camera, but the click was tested against where they stand. Clicks now aim at the drawn prop, a click on a prop beats a foe walking behind it, and a lifted prop moves into the fighters' plane so what it seems to hit is what it hits. |
| Passing the mouse over the Cathedral tree changed the chosen gift | A gift is chosen by clicking only. |
| Players thought they controlled the attacks, not that they must copy gestures | Before the first fight, three cards, one idea each: 1 THE BODY FIGHTS BY ITSELF, 2 YOU ARE THE WORM INSIDE (your mouse draws spells), 3 COPY THE GREEN SHAPE (`howHost`, `howWorm`, `howCopy`). |
| The opening looked like the real game | See "The opening cutscene": film bars, a STORY label, no input, then NOW IT'S YOUR TURN. |
| The lift tip came back for several runs, and its hand covered the foes | Once per profile, smaller, above the foe's head. |
| A new parasite appeared, but not what it does | A small note at the bottom right, UNLOCKED, with what the player did for it (`unlockNote`). The next run's parasite choice opens on it, marked NEW, and tells the rest. |
| Years left: seen, not understood | A TIME IS THE PRICE card after the first mission (every job spends years, the body ages, at 0 the Lord ends the run). The HUD adds "to kill the 3 great ones", and the counters explain it on hover. Posters say "years pass". |
| Cathedral passives too small to notice | Bigger text in a gold-framed column. Passives the player can afford right now glow. |
| Hard came too early for one tester, never mattered to the other | Hard jobs open once the run has won 3 medium jobs and bought 3 upgrades (gear, host upgrades or passives). They then stay open, and pay more (×5.5 instead of ×4). The board shows progress toward both (`Game.hardOpen`). Runs saved before this keep their hard jobs. |
| GROUND IT unlock | Learning Ground shows a big card: "Now you can lift heavy enemies." Its description says the same. |
| Lord's contracts text too small | Bigger cards and text. |
| A black flashing box around one character | Waiting for the tester to name the character. |

### Fixes and cuts (December 16)

| Feedback | What changed |
|---|---|
| A player with graphics acceleration on got the "WebGL is off" screen and could not play | The boot no longer runs its own WebGL test and blocks the game. The game just starts; only if the 3D view really cannot be made does a screen appear, with real steps (restart Chrome fully, check `chrome://gpu`, or use Edge or Firefox). If the browser loses the 3D view mid-game, a Reload overlay appears instead of a frozen screen. |
| In the opening story the rescuer flies, caught by his own magic | The champion is never hit by his own Vortex, Sever, thrown kegs or crash impacts. |
| A thrown stone does no damage | A stone dropped or tossed without Hurl now hurts the foe it lands on (at least 14 damage, more when faster). A dropped keg bursts. Thrown stones already did damage. |
| The bestiary is not important | Removed from the Scriptorium. |
| The advisors are not relevant for now | The Advisor Shrine is removed from the town, the menu, the body choice and the tutorial cards (`Game.HIDDEN`). It may return later at the body choice. The Eye Swarm parasite now unlocks by wearing 8 hosts in one run. |
| Body cards show too many stats | A card shows only the stats (and lifespan) that are above or below average; average ones are left off. A body with nothing unusual reads "An ordinary body". The advisor buttons on the cards are gone with the advisors. |
| New town painting | In the game: `assets/town/hamlet3.jpg` with `hamlet3-layout.json`. Separate Weaponsmith and Armourer, the chained Tower on its crag, no shrine or bestiary. |

**Danger rating** (`Game.readiness`): since December 18 it adds up the damage of the whole mission, because health
carries from wave to wave (only 10% comes back between waves). It used to rate only the single worst wave, so a long
mission (the Great One's) could say "You may be ready" for a host that then died before the boss came. The board now
says "ready" only on green, "a close fight" on amber.

**Host stuck at the edge** (December 18 playtest): after a grab the host could keep walking at the edge of the field,
chasing a foe it could not reach. Now a foe the host chases for 2.5 seconds without closing in is skipped for 4 seconds
and pulled back inside the field, a body let go mid-air always falls, and the host's walk stays inside the field.

**HINTS LIE card removed** (December 18, player's request): the card that popped up on the body choice after
mission 6 is gone, and so are the lies themselves: with the advisors removed there is no way to learn the truth, so
whispers are always true now (`Game.gate('lies')` returns false; the Some whispers lie legend is hidden with it).
The Eye Swarm parasite, whose perk was true whispers, now sees two hidden stats of every body instead, and Deep Scry
only reveals stats (Deep Scry is gone since December 28).

**Last chance body** (December 18 playtest: a player with 266 essence faced bodies at 312–330 and was stuck). When no
body on offer is fully affordable, the Go button becomes "Last chance: give all N": the worm pays everything it has for
a body whose price it can at least half pay (`Game.lastChance`, `Game.possess`). If not even half of any world's rough
body price can be paid, the run is lost at the world choice (`Game.canAffordAny`, before: within 40 essence, or under 100).

**December 18 playtest, second round:**
- **Favour bar:** bigger in the fight HUD (420 px wide). The results screen has a favour row (what was won, a bar that grows from
  before to after the mission, the great one's face), then says "GREAT ONE UNLOCKED: The Hook-Choir" when the goal is reached, or how many more jobs she hides for
  (the line "Next unlock..." is gone since December 24: the bar and the face at its end say it) (`rep.satBefore`, `results` in `js/ui/results.js`).
- **Bodies stuck in the air:** two thrown bodies could knock each other up again and again and hang out of reach (it
  locked a practice yard). Now the body that knocked another can't be knocked straight back for 0.6 s, a body already
  knocked twice in one flight is only hurt, and anything aloft over 4 s drops (bodies held by a Vortex excepted).
- **Slower opening:** the first fight's instructions stay up longer (YOUR BODY FIGHTS ON ITS OWN at least 4 s, YOU ARE
  THE WORM at least 3.5 s, CLEAR THEM 4 s), and the Lord's typed lines run at 50 ms a letter and stay 4 s.
- **Bigger ambush:** 16 foes instead of 10, with Locust-Children, Mantis-Penitents, a Wasp-Cantor and a Carapace
  Brother, and two Great Ones (the Choir Colossus and the Bell Abbot) with 30 health, so the caster's blows kill them
  at once. They show no banner or boss bar, give no XP and don't count as bosses slain. Bug-men met in the ambush
  still get their NEW FOE moment in a real fight later.
- **Town labels in the wrong places:** they were pushed toward the middle of the screen, because their fit-to-screen
  step measured them while the town was still zooming in (`fitLabels` now uses layout sizes), and they were placed only
  once, before the camera settled (they now follow the buildings, `relayoutTown3D` from `updateTown`).
- **The Scriptorium is gone** from the 3D town; the Goal button in the bottom bar opens the same goal page.
- **Bets explained** *(since December 26 it opens by itself the first time a job offers contracts, once per profile; after that only with the "?")*: "Want to bet?",
  with a real card on the board as the example. Since December 28 (Ofek: the old box was signs and numbers with no word next to them) it is three
  steps that come in one after the other: **You pay** 15; **Do this in the fight**, with the gift filmed in the real game over the request's own words;
  **You did it** (get 24) or **You didn't** (get 0). Under them: "You can always fight without a bet" (`explainContracts` in `js/ui/panels.js`).
- **On the screen a contract is called a bet** everywhere (December 28; there were two words for one thing): "No bet", "Bet won", "Bet lost". The cards say
  "Pay 15 · Get 24" and "×1.5 favour". In the code and in this document it is still a contract. Nothing in what a bet costs or pays has changed.
- **Lifespan always shown:** it was hidden (†?) until the Mourner told it, and the Mourner left with the advisors.
  Every body now shows the age it dies at on its card, age bar and host page (`knowsFate` is true from the start, and
  for bodies in older saves).

### Graphics quality and download size (Dec 18)
- **Settings → Graphics: Auto / High / Medium / Low**, saved in the browser (`js/engine/gfx.js`). Low: no antialiasing, 0.8× resolution (at most 1× the screen), no shadows, no bloom or grade pass, one lantern light in town instead of four, under half the blood, sprites and gibs, less ambient ash and mist, no film grain or blur filters in the menus. Switching takes effect at once (antialiasing on the next load).
- **Auto** starts on Low when the computer looks weak (2 or fewer cores, 2 GB or less memory, or software rendering), and drops to Low by itself after about 6 seconds of a fight below 30 fps, with a toast saying so.
- **Smaller download:** the 3D look no longer fetches the old 2D body paintings (host sheets and puppets, about 9 MB); they still load with `?look=classic`. Portraits, boss and enemy paintings and backgrounds are WebP (portraits at 768 px): 45 MB of PNG became 1.4 MB. A first fight now downloads about 8 MB instead of 21 MB, and the title shows in about half the time.

### Code layout (Dec 18)
- The code is grouped by feature for three people working at once: `js/engine`, `js/game`, `js/battle`, `js/world`, `js/ui`, `js/tutorial`, `js/art`, `js/sculpt`, and one stylesheet per feature in `css/`. The Battle, UI and App classes are each split into feature files joined with `js/engine/mixin.js`. The map is in `CONTRIBUTING.md`. Nothing a player sees changed.

### The basics tutorial: three fights, and the town explains itself (Dec 19)
*(Replaced on December 23 by [the opening](#the-opening-dec-24).)*

From Amit's playtest (19.12): the tutorial was too long, it wasn't clear that someone comes to save you, and the XP was
easy to miss. Chosen by Omer. This replaces the old first run (one scripted fight with the rescue at its end, then 8
missions of a step-by-step town with yards and picture cards). It sits next to Yuval's 3-minute plan
([tutorial-3min-plan.md](tutorial-3min-plan.md)) and covers part of it.
- **The first run** (`startRun` → pick a body → possession) goes straight into **three short tutorial fights**, back to
  back with no results screen in between (`js/tutorial/firstfight.js`). A card comes before each: "TUTORIAL 1 / 3 · THE
  WORM" with three pips (`lessonCard` in `js/ui/lessons.js`). In every one the body can't fall below 30% health.
  1. **The worm:** the body fights on its own (watch), you are the worm (move the mouse), hold a foe, lift it and let go,
     the gift must rest, then grab again and clear three foes.
  2. **Throw:** the Lord lends **Hurl** for good. A slowed trace lesson on the first foe ("THROW IT"), then "THROW ONE
     INTO ANOTHER" until two more throws (or 22 s), then a wave with one knight: "big ones are too heavy to lift: your
     body fights those".
  3. **On your own:** two small waves of light foes with no prompts. As the last foe is about to fall, the swarm comes
     ("TOO MANY TO BEAT"), the body falls, **"THE LORD SENDS HELP"** shows as the green beam comes down, and the Lord's
     great caster saves the body (`js/tutorial/rescue.js`, unchanged otherwise, still skippable from the fall).
- After the third fight the tutorial is over: **the whole town is open** (`Game.TUT_END` = 3), Grasp and Hurl count as
  practised (no yards), then the Lord's lines, TUTORIAL COMPLETE and the goal card (kill 3 great ones).
- **Each place explains itself the first time it is opened** (`js/ui/stations.js`): Mission Board (jobs, years, danger,
  then the years card), Cathedral (XP buys new gifts), Armourer, Weaponsmith, Apothecary, the host card (bodies age), the
  Goal (the 3 great ones) and the Black Well (leaving a body). Until then the place's label shows a green **NEW** tag.
  Once per profile (`meta.seenTips.station_<id>`); a new tutorial run shows them again. Skipping the tutorial keeps them.
- The badge (TUTORIAL, 3 pips, Skip) shows during the tutorial fights too; Skip in a fight counts it as won and goes to
  the town.
- **XP is big:** the Cathedral shows it in a glowing box (52 px number, "spend it to learn new gifts"). On the payout it is one of the large rows.
- **Gesture lessons only ask for a gift the fight allows** (`Teacher.usable`, `guess` in `js/tutorial/teach.js`). Bug from
  Amit's playtest: in the Leech practice yard, two missed swipes made the hint ask for HOLD (Grasp), which is switched off
  in that yard. Now a yard's hint is always its own gift, and near-miss words only name allowed gifts.
- **No forced lesson in a fight** (December 28, Ofek): a player who bought a gift and said "not now" to its practice yard used to
  have the next fight slowed to 18% under "SMITE · DRAW A Z" until the gift was cast. Now its path is drawn on a foe for 4 s, once
  ever, with no sign, and the fight goes on at its own speed (`Teacher.update`). Whoever wants to learn slowly has the yard. The
  path with its words still comes after two misses in a row or 8 s without a cast, and leaves at the next click.
- **Recharges keep real time in slow motion** (Dec 20, Rotem's playtest): while the opening or a heavy foe's picture slows the world, gift
  cooldowns still count down at normal speed (`cdDt` in `Battle.update`). Before, a missed try at 18% speed made Grasp's
  5 s recharge last about 28 s. In the three tutorial fights every recharge is also halved (`cdMul`).
- **Less text, bigger text** (Dec 20, Nitzan's playtest: "too much text, didn't read anything" and "too small"):
  every tutorial prompt is one line of about 6 words at 46px (no small second line); lesson cards show only
  "Tutorial n / 3" and the title. The story is a 2-line card before fight 1 ("You are a worm that rides bodies for the
  Lord. / Kill his 3 enemies, or your green fire goes out."), skipped by a click, gone after 6 s. During the tutorial
  the gold-path hint comes after 5 s of being stuck (8 s later in the game).
- **Whoever knows the magic is left alone (December 30, Yuval).** In a fight the gold path never shows for a gift that is known (five casts without help),
  never at all once three gifts are known or a great one is dead, and at most three times for each gift. Settings has a switch, Magic hints. Practice yards always show theirs.

### Playtest fixes round (Dec 22)
From the Dec 20-22 playtests (sheet rows 99-116). Chosen by Yuval; the rest wait (see the sheet).
- **Forgiving gestures, quietly.** A drawn shape is read strictly first (`js/battle/strokes.js`). If that fails, or names a gift the
  player doesn't own, a looser read picks the closest shape the player *can* cast: a two-thirds circle is a Vortex, a slow or
  slanted swipe is still Ground, a loose spiral is Summon Thrall. Nothing on screen says it was corrected. A scribble still casts nothing.
  The strict circle also eased a little (250°, ends within 55% of its size).
- **Thrown stones.** Tested: a stone hurts on every throw, however often it is reused. What failed was a slow throw: with Hurl
  learned, a stone moving under 7 units/s landed on a foe for 0. Now any stone that lands on a foe hurts it, as it already did
  without Hurl. So no "spent" stones: they never stop working.
- **A swing that has begun at an archer always lands (December 25, Omer).** Shooters still walk backwards the whole time, but they used to step
  out of a blow that was already on its way (`backingOff` in `js/battle/combat.js`). Not when the archer is lifted or thrown away meanwhile.
- **Stuck fighters.** A long simulated fight found two: a Bowman backed against the wall walked into it forever and never shot,
  and a *coward* host at low health walked into the wall instead of fighting. Both now turn and fight. Fighters walking into
  another's back step onto another lane and go round it; the host walks round foes it isn't fighting and under flyers.
- **Town names are buttons.** Clicking a place's name opens it, and hovering the name lights the building.
- **Readable text.** Dark backing behind the town names and verbs, the place name, toasts, battle hints and floating words.
- **Contract.** "Kill N foes on bone spikes" was offered with plain Ground (Bone spikes is its 2nd tier). Replaced by
  "Kill N pinned foes": any kill of a foe still pinned by Ground counts.
- **Cards wait for a click.** Explanation cards (old age, the Tower, years, the goal...) no longer move on after 7 seconds,
  and a click in their first 0.35 s is ignored.

### A body per class, and a guided first pick (Dec 22)
- **Every class has its own 3D body**, matching its painted portrait (js/sculpt/hosts.js): the bald Butcher in a bloodied apron, the old Gravedigger in a floppy hat and red scarf, the Guard in a kettle helm, mail and red cape, the long-haired Hunter in a wolf-fur mantle, the tonsured Monk with a rope belt and rosary, the hooded gaunt Pilgrim with a wooden cross, the Bell-Ringer with a bandaged head, rope coil and bell, the young Squire in a red tabard with a gold cross, the Widow in a black veil and red scarf, and the pale red-haired Hedge-Witch in a grey hood. Faces differ too (jaw, nose, brow, beard, hair, skin).
- All share the base host's proportions, so every bought armour piece still fits. A class's hat or hood is a separate part, left off when a helmet is bought.
- The class bodies are baked (assets/models/host_*.bin, about 3 MB together) and load in the background after the rest; until one arrives the host wears the base body.
- **Tutorial body pick** (gone since December 23: the opening now gives the first body and lets the player choose the second): in a tutorial run the first card is always a strong Guard (might 16+, vigor 17+, age 18–21, lives well past the world's lifespan, Iron Hide, priced within reach). It glows and is marked "Take this one"; the other two are darkened (still pickable). The new player takes it without weighing stats they do not yet understand.

### Polish pass: sound, feel, look, speed (Dec 22)

**Sound.** Effects are now recorded sounds layered over the old synthesis, not synthesis alone. The bank is in
`assets/sfx/` (262 short mono Ogg takes, about 1.8 MB, all CC0). Its sources are Kenney, OpenGameArt (artisticdude,
EZduzziteh, Independent.nu, rubberduck) and Freesound; credits are in `assets/sfx/LICENSE.txt`, and
`index.json` lists the takes per sound.
- A sound never plays the same take twice running, and its pitch varies a little.
- Each sound is panned to where it happens on the field. Off-screen sounds are a little quieter.
- Each sound has a limit on how many copies can start at once, so a crowd fight doesn't turn into a wall of noise.
- Big moments (smite, keg, boss roar, deaths, victory) push the music down for a moment.
- Below 30% health, the whole mix goes dull behind a closing low-pass.
- The mix ends in a glue compressor and then a limiter.
- New sounds: footfalls of the heaviest foes, cries from foes as they attack and die, bodies falling, arrows
  landing, a war horn per wave, a cooldown-ready chime, a thunder smite, a keg explosion, and bone cracks on crits.
- `?sfx=classic` plays the old all-synth effects, for comparing.

**Feel.**
- Camera shake is smooth layered noise instead of per-frame jitter, and big shakes roll the view slightly.
- Blows give a sprung kick of the view in the direction of the hit.
- Every melee hit has a beat of hit-stop: 0.04 s, 0.065 s on a kill, 0.085 s on a crit. Heavy blows on the host
  stop the world for 0.06 s.
- Damage numbers pop with a springy swell and arc sideways.

**Look (High graphics).** The grade pass adds two effects:
- Big blows split the colours outward and flare the frame for a moment.
- Near death, the colour drains and the edges of sight darken red.

**Speed.**
- Particle sprites are drawn as instanced batches: at most 16 draw calls, instead of one per sprite (up to 520).
  `?sprites=classic` keeps the old way.
- Rings and lines are pooled, and so are the damage-number elements.
- Bodies that have lain still for 2.5 s stop casting shadows.
- Past 20 corpses, the oldest sink into the ground instead of popping out of sight.
- High caps rendering at about 4.2 million pixels.
- On Auto, a slow fight first lowers the resolution in steps, down to 70%, and only then drops to Low.
- Measured on the stress test: about 20% less CPU time per frame than `main`.

### Playtest fixes with the polish pass (Dec 22)
- **Heavy foes grow with the worm.** The worm's level is every gift learned, plus every spell tier and passive rank
  bought; a new run is level 1. Every heavy foe scales with it:
  - At level 1 they have 60% health, 35% of their armour and 80% of their damage.
  - They reach full strength at level 5.
  - Below level 5, a wave holds at most one heavy foe.
  - Below level 3, the first wave of a several-wave job holds none.
  - The readiness estimate counts the same numbers.
- **Stones strike from the grip.** A held stone or keg swept into a foe tears free and flies on along the same line,
  at least as fast as a hurl. A keg bursts. A stone crashes for hurled-stone damage, and the grab ends.
- **Hosts never run.** The Coward trait is gone, and saved hosts lose it on load. With no foe in reach, a host now
  holds its ground facing the nearest foe; before, it walked back to the left of the field, which looked like fleeing.

### Performance pass (December 24): twice the frame rate, the same picture

Measured on a laptop with Intel UHD 620 graphics, High, 1920x1080, a fight with four extra foes: 15 to 27 frames a second;
the title 12 to 32. Every screen, boss and enemy was visited before and after, on High and Low.
- **The film** (`js/sculpt/post.js`) took over half of each frame. The glow is now added inside the grade instead of in a pass
  of its own, and the grade smooths the edges itself (FXAA) instead of drawing everything twice. Low is unchanged.
- **Preparing the graphics programs** (`js/engine/warm.js`): 17 of them belonged to the old look and were never drawn with, yet
  stopped the title for seconds. The list now holds only what is drawn, and starts while the models download. A new kind of
  material needs a sample in that list. To see a shader's errors, open the game with `?shaders`.
- **No waiting for the graphics card:** the check for a black picture reads the frame when it is ready, and the shop keeps
  its figure's programs between visits.
- **Removed:** the first 3D hamlet (`buildTown`), the Smith's panel, the bestiary page, the Tower's old door and the styles
  nothing used. `?look=classic` still works.

### Performance pass (December 22): smoother fights, half the download, the same picture

The rule was that nothing may look different. Ten fixed scenes (seven arenas, ten hosts, cut-up bodies, the hamlet) were
rendered before and after and compared pixel by pixel: only single pixels on outlines and one flickering lantern differ.

**In a fight** (measured on High with 12 foes; Low in brackets): draw calls 643 to 151 (482 to 102), triangles about half,
the game's own work per frame 7.0 to 4.4 ms (6.0 to 3.3).
- **One mesh per body** (`js/sculpt/fuse.js`): a fighter was about 30 draws, now 3. The vertex shader poses the parts.
- **Lighter outline and shadow** (`tools/art3d/low.mjs`): both use 30% of the body's triangles, a sixth of a pixel off at
  most. The painted surface keeps them all.
- **Merged scenery** (`js/world/batch.js`): still pieces of an arena or the hamlet become a few big ones. Anything that moves
  must be marked with `live()`. What stands behind a painted backdrop is not drawn.
- **Glows and blob shadows in one draw each** (`js/engine/swarm.js`), only live blood is drawn, one full-screen pass fewer.
- **The page:** the film grain layer is no longer four screens big, and the HUD and trail canvas are only written when they change.

**No more freezes:** cutting the first limb sculpted its stump on the spot (up to 157 ms); stumps are now baked in `props.bin`.
Shaders are prepared ahead of time (`js/engine/warm.js`; changed on December 24, below).

**Loading** (what a visitor downloads): 10.3 MB to 5.8 MB, and 2.5 MB of models instead of 6.3 before a first fight.
- Models are coded with meshoptimizer (`js/sculpt/pack.js`), checked triangle by triangle to be identical. Bosses load last; a boss fight waits for them.
- three.js is one minified file served with the game (`js/lib/three.js`, built from `tools/vendor/three-entry.js`). The effect pictures are lossless WebP.
- **Repeat visits** (`sw.js`): the browser keeps the files, so the game asks the server for about 9 small ones instead of 111.
  Updates still arrive at once, because every script and model carries a fingerprint. "Reset the game" clears the store.

**Bugs found on the way, fixed:** one invalid pixel on a cut limb could turn much of the screen black through the bloom; old blocky
body parts showed through the sculpt on hosts with the spine leech or eye swarm.

**Same day, after a play report:** the Host panel's portrait filled the whole window and the game looked stuck. One stylesheet
(`css/town.css`) had not downloaded. A stylesheet that fails is now asked for again and the loading screen waits for it
(`index.html`), and `sw.js` retries a dropped download twice.

**XP to spend (December 22):** while the worm has enough XP for anything in the Cathedral (a new gift, a spell tier or a passive),
the Cathedral flashes gold in town with a tag, "New gift ready" or "Upgrade ready", and its button glows. It stops when nothing
there can be bought (`xpReady` in `js/game/game.js`, `flashCathedral` in `js/ui/town.js`).

### Drawing help and danger rating (December 22, evening)
**Stronger autocorrect** (`js/battle/strokes.js`): a stroke is evened out and smoothed, every shape gets a score, and the best
one the player can cast wins. There are no exact limits on time, length or angle any more, so slow, shaky, rushed and small
drawings work. On about 36,000 made-up sloppy strokes the meant spell came out 97% of the time (78% before); clicks and twitches
still cast nothing. Between two close readings the gift that is off its cooldown wins.
**Aim help** (`js/battle/input.js`): a swipe that touches nobody takes the nearest foe within 200 px; Vortex and Smite drawn over
empty ground slide to the nearest foe; a Sever that would pass over everybody is moved onto the nearest one. Summon Thrall
needs no target at all (December 29).

**Danger rating** (`Game.readiness`, replaces the formulas above): the body's blows and the worm's gifts are now added up. The gifts
used to multiply the body's damage, so the body decided nearly everything. The formula was fitted to about 660 fights the game
played by itself. On the same job, a weak or a strong body moves the rating 2.8x (was 5.7x), and two gifts or all of them 3.3x
(was 2.4x). `READY`: green from 1.6, amber from 0.8. In those fights green lost the body about 1 time in 12, amber about every
second time, red 19 times in 20.
**Mission difficulty follows the worm only** (`Game.power`): gear no longer makes jobs harder (1500 essence of gear used to add 2.5).
Each gift now adds 0.4 (was 0.3) and each passive rank 0.12 (was 0.1).
- *Decided December 24:* Hard jobs were always red. They are jobs of attrition now, see "Hard jobs are won by lasting".

### The opening for everyone (Dec 25)
Omer, December 25: "the tutorial should be clear for anyone, even a 5 year old kid", about three minutes, little text. It replaces
the order of December 24 below. Code: `js/tutorial/opening.js` (the script), `js/tutorial/coach.js` (the pictures and the YOU arrow),
`js/tutorial/giant.js`, `js/tutorial/crawl.js`, the town in `Game.SLOW` / `Game.openNext`.

**It teaches four things and nothing else:** you are the worm, HOLD and THROW, beat all three giants, and powers are bought. No power is given in it (December 28, Ofek):
it ends when the player has bought the first one, Ground, with XP that is just enough for it.

| Step | What the player does | Words on screen |
|---|---|---|
| The film | Nothing: 65 seconds, once in a run, with a Skip. The Lord tells the story in his own voice, with every line written under the picture: the Eye, the three traitors by name with his worm in each chest, and the new world. It ends on the Eye, wide open and about to weep: the storm round it draws in, the game's own field comes out, and the Eye takes its place in that sky (December 28, Ofek) (December 27, Yuval, `js/tutorial/film.js`, made with `tools/film/sons`). It follows the volume settings. It is fetched only for a player who has not finished the opening yet, while the title is up, and plays while it loads |
| The tear | Nothing. The film's Eye hangs in the sky over the field and weeps, while its voice says the last words: the tear grows at its lower lid with the worm curled up in it, under the YOU arrow, falls and bursts, and the worm lies there (December 28, Ofek). After a skip the same happens with the game's own Eye: "GO, WORM! AND FIND YOUR HOST." If there is no film, the Eye tells the story first in four short lines, and a click goes on to the next (`js/tutorial/tear.js`) |
| Crawl | The worm follows the mouse to the body on the floor and waits beside it: only a click sends it in, and a ghost of a pointer shows that (December 27, Ofek). An arrow over it, from here to the end of the opening, but not while its body lies dead and the mage has not come yet (December 28, Ofek) | YOU |
| Fight 1 | The body fights alone for 4.5 seconds and kills nobody. The world all but stops: a mouse is drawn on a foe with its button held down, then the way to a second foe. Six foes, two at a time | HOLD, THROW!, AGAIN! |
| The giant and the mage | The player fights a swarm that can't be held, falls for good, and is saved by a mage who lends them three of the highest powers, one after the other, and throws them three new bodies: a click takes one. A little over a minute, see [below the table](#the-opening-for-everyone-dec-25) | THE MOTHER OF HOOKS. USE MY POWER. DRAW A Z! SMITE. DRAW A CIRCLE! VORTEX. SLASH! SEVER. THAT BODY IS DEAD. TAKE A NEW ONE. WHO ARE YOU? THE EYE SENT ME. ONE DAY, YOU WILL BE AS STRONG AS ME. BUT NOW... GO. KILL THE WORMS OF YOUR THREE TRAITOR BROTHERS. |
| Fight 2 | At once, in the same body: four foes gather, too many for one throw, and the mouse is drawn on a powder keg: one throw of it ends all four (December 27, `kegBeat`). Their fire flies into the purse | HOLD, THROW! |
| Weapons | One place is lit in town. At the door of the first shop, once: a whole life. A body of 20 buys gear while its candle burns; at 40 it is an Elder and its numbers drop, at 60 it is Withered and they drop more; then body and gear turn to ash, a tombstone rises, and the worm crawls into a new one of 20, bare, with an empty purse (`lifeTale`, January 1, Ofek). Then a hand shows two clicks | WEAPONS. EVERY FIGHT, YOUR BODY GROWS OLD. AT 40 IT GROWS WEAKER. AT 60 IT WITHERS. YOUR GEAR DIES WITH YOUR BODY. DON'T SPEND IT ALL. |
| The goal | The three traitors in front of the Eye, which fills the sky: they come out of the dark one by one, a green light beating in each chest, and the Eye turns to rage (December 28, Ofek: pictures of the film's own shot in layers, `assets/story`; no lightning in them and no threads to the Eye). It waits for a click | KILL THE 3 TRAITORS. RIP MY SOUL OUT OF THEIR HEARTS |
| The first power | One place is lit in town, the Cathedral, and there is no FIGHT until it has been used. The worm has 90 XP, exactly the price of Ground; the rest of the tree is dark, and a hand points at the price. Closing the page changes nothing: the Cathedral is still the only place. Then the window every new gift gets: it can be drawn there, and two buttons, Practice or Not now. Whatever the answer, the tutorial is over (December 28, Ofek, `openingPower`, `learned`) | BUY YOUR FIRST POWER. YOU HAVE 90 XP. BUY. NOW YOU: SWIPE DOWN. PRACTICE. NOT NOW |
| The town | One button is lit and it starts the first real fight | FIGHT |

- **The giant and the mage (December 25; Omer's own story, the second version).** The body stays where it killed its last foe. (1) The giant walks in
  from the left edge of the picture and stops 7.5 units away; its name lands on the screen, the first one the film named (December 27). (2) It raises the dead out of the ground, a few more each time. The player still
  plays and every throw kills, but it is never enough: no blow can end the body in the first 6 seconds, after 9 it falls quickly.
  (3) The worm crawls out, away from the giant; the swarm shrinks back from its light, then closes in. (4) Before they reach it a mage comes
  down in a beam and throws them back. USE MY POWER: a taste of what the worm may become one day (December 28, Ofek; it replaces
  the random storm of clicks of December 27; `js/tutorial/show.js`). Three of the highest gifts, one after the other, each made with the hand exactly as later in the
  game, and each the end of a whole crowd: **Smite** (DRAW A Z: the Eye opens over seven or more,
  looks down, and its lightning takes them all at once; December 29, Ofek: it was Boil before), **Vortex**
  (DRAW A CIRCLE: the green whirl lifts eight or more and tears them up in the air) and **Sever** (SLASH: a line of light across the whole picture;
  half a second nobody moves, then everybody falls apart). A crowd gathers, a mouse is drawn on it that shows what the hand does, and the name
  lands with the blow. Nothing of it is kept and it pays nothing: the three wait in the Cathedral at their usual price. This Smite is the only
  lightning in the tutorial (`FX.noBolts`, `storm` in show.js lets it through). A wrong shape fizzles and is shown again; only the shape that was asked for counts
  (`drawnRight` in `js/battle/strokes.js`, also in the try-it window of a new gift; December 30, Yuval). After two wrong tries the way is shown bigger and slower. Whoever does nothing, or only
  clicks, or has missed four times, sees the mage do it himself after seven seconds. The giant
  runs off to the left. (5) "That body is dead": the first body burns to ash, a wave of his light sweeps
  the field clean, and three others fall out of the sky: "Take a new one" (December 27, Ofek; Omer agreed). Over each hangs a tag with who it
  was, Power, Health and Speed as a bar and a number from 1 to 10, its best one in gold, and how many years it has left. The tags never cover each
  other, however narrow the window (`placeTags`). The mouse stays visible; one click on a body or its tag, and the worm
  crawls into it by itself. On each of the three a mouse clicks where it stands, with a ring that closes in and opens, all together: no body is favoured and nothing looks like a drag (January 2, Omer and Ofek). (6) The Lord's big Eye opens behind
  him, before the trees, so that nothing cuts it, and he answers in four short lines, one at a time, with time to hear and read each (about 14 seconds): the Eye sent
  him, one day you will be as strong as he is, but now... go and kill the worms of the three traitor brothers. Then he is gone in a flash. (The small Eye that hung over
  his head is gone: December 27, Ofek.)
  **Nothing in it may jump:** whoever comes walks, rises, falls or crawls into the picture. The crowd can't push the lying body or the mage, and his
  spells can't touch him or the giant. The giant gets away because KILL THE 3 TRAITORS shows it again, and that time it is the player's. The player
  keeps the new body. **The choice changes nothing about how fast the game goes:** all three are 20 years old with 64 to live, carry a plain
  starting weapon, and are worth what the first body was (blows a second x damage x health within 2.5%): `Game.newBodies`. Butcher: Power.
  Guard: Health. Squire: Speed.
- **Nobody passes by watching, and nobody loses by it.** In these two fights the body only pushes; every kill is the player's. The body
  can't fall below half (the swarm above is the one exception, and it can't be lost for good). The first throw has to be a real one: a click alone only shakes the picture. After 4 seconds of nothing the picture comes back.
- **A small flick is enough** in these fights, and it finds a foe (`easyThrow`). Hardly any wait between two throws.
- **Two voices, and no narrator:** the Lord's in the film, and the mage's (December 29): old, low and cold, he says his own seven lines while they stand on the screen (`SFX.mage`, `assets/sfx/mage_*.ogg`).
  Every other word, the instructions too, is only written (December 27, Ofek). The Bell Abbot still speaks in his own fight.
- **The first run's town opens slowly:** at most one new place each time the player comes home, and only when there is a reason:
  Armour after 1 fight, the map with its choice of jobs after 2 (before that FIGHT starts the easiest job), the three worms and the years after 3 (the favour one win later),
  Potions after 4, Body after 5, the Tower after 6. Learn is open from the start, since the opening ends in it (December 28), The Well when the body gets old. Then "THE TOWN IS YOURS".
- **Your body** has a soft green edge all over it during the opening, under the YOU arrow. No circle of light around it (December 25, Omer).
- **The Lord's gifts** (CHOOSE ONE GIFT) are big cards: about 430 units wide, 38 for the name, 30 for the text.
- **A shop's first visit** in that town has the same hand as the opening's: one click on a simple piece, one on its price (`Game.OPENING`: cleaver,
  gambeson, Blood Cup). It never points at a piece the body already has or can't pay for, but at the first one that can be bought.
- **Moved out of the opening** and shown when it comes: the Cathedral, armour, old age, The Black Well, contracts.
- **Short names in town, for every run:** Fight, Learn, Weapons, Armour, Potions, Body, Goal, The Well, Tower.
- **Throwing belongs to Grasp from the first second, in every run.** A stronger throw is bought in the Cathedral (see [Grasp](#grasp-one-gift-two-paths-december-27)).
- **Skip and reload:** Skip before fight 2 starts a normal run with the usual body choice; after it, the player keeps the body and the whole town
  is open. A reload goes on from the last step.
- **How to play** is six pictures and a button that plays the opening again.
- **Measured** with a script that plays fast: under two minutes. A person is expected to need two to three; not yet tested with new players.

### The opening (Dec 24)
*(Replaced on December 25 by [the opening for everyone](#the-opening-for-everyone-dec-25). Still true: how the run starts from the top, contracts, heavy foes, New Game and Reset Memory. The bells of this older version are gone since December 27.)*

First built on December 23 on the model of Swords and Sandals: you play from the first second, and the town opens as you go.
Ofek's playtest of that version: far too much XP, too many text boxes, contracts too early; "a new player should not be swallowed
by text and lose interest". This is the order he asked for. Code: `js/tutorial/opening.js` (the script; the fights in `FIGHT`, the
pay in `Game.OPENING`), `js/tutorial/crawl.js` (the worm on the floor), `js/tutorial/rescue.js` (the saviour), `js/ui/story.js`.

| Step | What the player does | What it teaches |
|---|---|---|
| Crawl | You are a worm. Click the body on the floor; it gets up | Who you are: the worm, not the body |
| Fight 1 | "THE BODY FIGHTS BY ITSELF / You can help it with the worm's spells", the moment the body stands (December 27, Ofek). It walks up to a foe and hits it alone | The body fights by itself |
| Grasp | The world stops. A card: "Lift a foe with your mind", a looping scene, and three mouse pictures that light up in time with it: hold, lift, let go. Only then does the gift appear on the bar, and you do it | What the first power is and how it is used |
| The saviour | A swarm beats the body to death; one of the Lord's own ends the swarm and says one line | What this worm may become |
| New body | Three fall from the sky, free and old, five years left each | Strong or tough; how long a body has |
| Fight 2 | The Mission Board, with one job on it. Pays essence | Jobs pay and cost years |
| Shops | The Weaponsmith, then the Armourer. A hand points at one piece, then at its price: two clicks each | Buying |
| Fight 3 | With both on. Pays XP; its bar fills up to the first gift | What XP is for |
| Cathedral | One gift, Hurl. One click learns it | Learning |
| Practice | Straight into the yard: throw three times | Using it |
| Old age | The body ages to its end in front of you | Bodies die, the worm goes on |
| New body | Three real ones, each with its price | The first real choice |
| The Black Well | One small scene: out of an old body, through the well, into a new one, 40% back | Leaving before it dies |
| The bells | Three bells burn the Lord's eye; the three who ring them; the years left | The goal of the run |
| The town | "THE TOWN IS YOURS". Everything is open, and the run starts | |

- **The pay is exactly the next step's price.** Fight 2 brings the purse to 230: a cleaver (150), a gambeson (60) and 20 over. Fight 3
  pays 40 XP, Hurl's cost, and leaves 0. Kills, upkeep and favour count for nothing in the opening.
- **Then the run starts from the top** (`Game.beginRun`): year 0, no XP, no favour, 1,000 essence less the price of the body, like a
  run of the first version of the game. Only that body and Hurl are kept.
- **Contracts wait** until three fights of the run are done, one kind at a time (see [the wager](#the-wager-contracts)). Passives appear in the
  Cathedral after three fights of a player's first run.
- **Text:** two sentences from the Lord, one from the saviour, one on the Grasp card; the rest is one to four words. Everything readable from New Game to
  the open town, item names included, is about 200 different words. Gone from the rest of the game too: the card on every door, the board's advice
  line, the contracts box, the new-foe lore, the sentences on the payout and in the shops. What they said is on a hover.
- **Later gifts are shown when they come.** Until the player has once lifted a heavy foe, a weight shows over the one they reach
  for (over all of them while Ground is ready). The first times it is refused the world slows and a picture shows what does work: a light foe,
  thrown into the heavy one (`heavyAnswer`, December 27; it ends for good once done, and what the throw does is as before). Ground, in the Cathedral, is drawn as weight → knock down → throw. The first heavy a worm with Ground meets is where
  it is taught: "GROUND · SWIPE DOWN". While that heavy lies there a small picture on it shows hold and throw, once a fight and with no sign over the fight (`heavyTeach`). The
  fight doesn't slow down for it (December 28, a tester: "in the middle of a fight it decided to do a tutorial"), and lifting a heavy in a practice yard counts.
- **One plain victory screen** (`results`, December 27, Ofek): the fire, the XP, the years of the body and the favour, large, one after the other. It came
  for the first three jobs and is now the screen after every fight, won or lost. On a first run the favour is left out until
  the Lord has told of the years (see the counters below). A contract's stake still spins the reel first. What a job pays has not changed.
- **Essence and XP are explained at the first victory** (Yuval, December 27; `PAY_TOLD` in `js/ui/results.js`): the first time a new player sees the board after
  a won job, it stops at the fire: LIFE ESSENCE, your money (buys gear and new bodies) and your life (if it runs out, you die). A click, and it stops at the XP: spend it
  in the Cathedral on new spells and upgrades. Once per profile, and not for a player who skipped the tutorial. Unlock notes wait until it is over.
- **The counters come one at a time** (December 28, a tester: "many currencies, no idea what they do"). First run only: the essence, with the words
  YOUR LIFE in town and in every fight; XP at the first victory; the three worms and the years when the Lord tells of them; the favour at the first
  win after that, when the victory board stops at it and says what it is for (win jobs, and a full bar brings the next boss). Until then no
  screen counts favour (`Game.countsFavour`). Below 200 essence the purse in town turns red.
- **Nothing that explains closes by itself** (December 28): the candle, the gear, the Lord's years and KILL THE 3 TRAITORS wait for a click, like the picture cards since
  December 22. When everything has been said, the hand in the corner beats.
- **A body is a candle, and its gear dies with it:** one scene since January 1 (`lifeTale`), see [the three stages](#january-1-the-three-stages-of-a-bodys-life-ofek). It waits for a click.
- **No choice screens first.** Play goes straight to the worm. The world and body screens come later in the run, and from the
  second run on they come first, as before.
- **Guidance:** one arrow over one building; only the places the step needs are open. The shops can be walked past: the Fight button is there.
- **Nothing to lose yet:** the body can't fall below 30% in these fights (until the swarm, which nobody survives).
- **Skip tutorial** is in the corner from the moment the worm lies on the ground (the fight waits while it asks). Not before: it stood exactly where
  the film's own Skip is, and a second click there threw the whole tutorial away (Omer, December 28). It asks "Skip the whole tutorial?", and the green
  button keeps learning. New Game offers the tutorial first until one run has been finished. Before the second new body it starts a normal run;
  after it, the run starts with everything open. A reload goes on from the last step.
- **Seeing it again:** New Game plays the opening only for a player who has never finished or skipped it. **Reset Memory** on
  the title (press twice) forgets the player: the run, unlocks and lessons, so the next New Game starts with the opening.
  Settings → Play it again shows it without erasing unlocks.
- **The bells came back** when a great one died (until December 27; now its worm goes home, see [the story](#the-story-the-game-tells-december-27-it-replaces-the-three-bells-of-december-25)).
- **Measured** with a script that plays fast and reads nothing: two and a half minutes. A person is expected to need about five;
  not yet tested with new players.
- **Fixed on the way:** a second press while a foe was held left the first foe hanging in the air for good, and the fight could not end.
  Practice targets thrown off the screen now walk back to their place.

### The logo (Dec 23)
`assets/ui/logo.webp` (with its glow) is on the title and loading screens. `logo-small.webp` (no rays) is in the corner of the
town, the world map and the fights (`BRAND` in `js/ui/common.js`) and on the run picture. `icon.png` (the X with the eye) is the
browser tab. All three were cut from one 1600×900 picture and have see-through backgrounds.

## Hard jobs are won by lasting (December 24)

Yuval: a strong worm should be able to win a Hard job, but it should stay dangerous: attrition instead of pure damage.
Before this a Hard job cost about six full health bars in simulated fights, whatever the worm knew.

- **Many small waves.** 5 or 6 instead of 3 or 4 (2 or 3 when a Great One ends the job). Foes have 30% less health and hit
  20% harder (`MISSION_TIERS.hard` in `js/game/data.js`). A job takes about two minutes, a Medium one about one.
- **Wounds stay open.** The 10% heal between waves is gone on Hard jobs.
- **Only the worm mends the body.** Each foe killed by a gift or a thrall gives back 3% of full health (`ATTRITION.mend`); the
  body's own blade gives nothing. A Great One has no crowd to feed on: every tenth of its health torn off by gifts gives 6%.
- **The Great One of a Hard job is weaker** (55% health, about three quarters of the damage; 40% and 63% since December 26, see below). Those of the Decree are unchanged.
- **A young worm is kept out.** A Hard job is never below difficulty 6. Pay is about the same as before.
- The poster says "Long fight · gift kills heal", and the first wave repeats it. The Tower keeps its old high floors (`MISSION_TIERS.tower`).
- **The danger colour was fitted again**, because the box arena and the dodge changed every fight: about 2000 simulated fights
  with an ordinary player's hand. Green lost the body 1 time in 50, amber 4 in 10, red 9 in 10. Each gift now has its own weight
  (`Game.GIFT_DPS`): Vortex and Sever count for most, because they take a crowd at once.

| Worm, in a body geared for its time | Medium won | Hard won | Hard poster |
|---|---|---|---|
| 5 gifts | about 80% | under 10% | mostly red |
| 7 gifts | about 95% | about 63% | mostly amber |
| 9 gifts and up | about 90% | about 80% | mostly amber |

Hard jobs that end with a Great One are not in the table: they are harder. The simulated hand does not know the great ones' tricks.

- *Playtest:* do players notice that gift kills heal? Is two minutes too long? Is Sever or Vortex a must on Hard jobs?

## Great ones, Rend and the board (December 24)

Asked for by Yuval after a run where killing the Mother of Hooks unlocked the next great one at once.

**Pacing.** Favour toward a great one is now counted from the death of the one before it (`Game.bossGoal` in
`js/game/game.js`), so her own reward no longer pays for the next. At least 3 other jobs must also be won in between
(`Game.BOSS_JOBS`). From the death of the Mother, Medium jobs alone take 4-5, a mix of Easy and Medium about 7, and Hard jobs
or doubled contracts 3. When the favour is there but the jobs are not, the town, the goal and the results say how many jobs
are left. Older saves count the jobs already won from the chronicle.

**The limit on favour** (December 29). Each great one has a `cap` next to its `sat` in `DECREES`: the most favour that jobs can pay
before it is dead. The Three Traitors 120 / 250 / 320, Three Crowned Skulls 130 / 260 / 330, Drown the Saints 140 / 270 / 340.
Before it, a player could put the great one off and collect a gift for every 90 favour without end. Simulated runs, gifts taken
before each of The Three Traitors (Medium jobs):

| | First | Second | Third |
|---|---|---|---|
| Going as soon as it is found | 1 | 5 | 10 |
| 10 jobs more before each, no limit | 4 | 12 | 23 |
| 10 jobs more before each, with the limit | 1 | 5 | 11 |

Jobs still pay essence and XP at the limit, and a great one's own death always pays its favour in full. Full favour does not fade with
the years of the job, so the great one stays found. The results screen says "The Lord's favour is full. Kill ... to earn more", the
town's favour sign says Full, and the posters on the map show the favour a job will really pay.

**Strength.** Each step of a Decree has its own `hp` and `dmg` (`DECREES` in `js/game/data.js`), and from the second on the
great one uses its ability more often, its ability hurts more and it calls three helpers instead of two. Health bars lost
to each boss by a simulated player who cannot die and knows none of the boss tricks (two foes, then the boss):

| Decree | First | Second | Third |
|---|---|---|---|
| The Three Traitors | Mother 1.6 | Colossus 2.8 | Abbot 3.8 |
| Three Crowned Skulls | Abbot 1.8 | Rival 2.5 | Colossus 3.6 |
| Drown the Saints | Rival 0.8 | Mother 2.6 | Colossus 3.7 |

The numbers compare the bosses with each other. They do not say how often a person wins, so the third ones need a playtest.

**Rend.** A foe killed by Rend bursts: every part flies its own way, with its insides, a red cloud and a pool of blood
(`tornApart` in `js/battle/combat.js`). Nothing is left in the grip.

**The jobs** run from the easiest on the left to the hardest on the right. The great one's poster shows four skulls, one
more than the hardest job.

**The map (December 25, Yuval's request) took the place of the mission board** (`js/ui/worldmap.js`, `css/map.css`). FIGHT opens it.
- One road leads from home through the three great ones of the decree. Favour is distance on it: the body's face stands where
  its favour has brought it, and the road behind it glows green. The next time the map is opened after a won job, it walks there.
- The jobs are places on side paths around the body, with everything the posters told: tier, name, picture, skulls, danger for this
  body, years, essence, favour and XP. Pointing at one shows in gold how far along the road it would take you.
- A great one is a place on the road. She is dim until she can be fought, then burns red and is entered there. A dead one is
  crossed out in red. The ones further on lie in fog, without a name. After the first, the pips under her name are the jobs still
  to be won before she stops hiding (`Game.BOSS_JOBS`).
- **There are always three jobs**, also when a great one can be fought: until the Hard ones open, a second Medium takes their place
  (`Game.makeMissions`). What Hard still needs stands beside them.
- A click opens the job's page, with the way back and FIGHT (since December 26 for the first jobs too, which used to set out at once).
- In a first run the map opens when the board did (after 2 fights). Favour in numbers waits until the Lord has told of it.

**The map is three lands (December 29, Yuval's request)** (`js/ui/mapland.js` draws the sheet, `ZONES` in `js/game/data.js` says what each land is).
- Each great one has a land of its own, and the map is three sheets sewn together: the Mother of Hooks has **the Drowned Shore** (wet
  sailcloth, a sand spit in the sea, wrecks, hooks, arms out of the water), the Flesh Colossus **the Swallowed Abbey** (skin with veins,
  mouths, eyes, hands, trees that grow faces), the Bell Abbot **the See of the False God** (a gilded page, churches, bells, crosses turned
  over). In the other decrees the Rival has a land too, **the Rival's Burrow** (burnt earth, holes). The lands lie in the order of the decree.
- The jobs always lie in the land the body stands in, on slips of paper. That land opens wider at the bottom to hold them.
- **A job is fought in its land.** The three jobs of a map go round the land's places, and their names and lines belong to it.
  A great one, and its shade, is always met in its own lair. The tutorial, the tower and jobs in old saves keep the world's arena.

**The map is calm (December 30, Yuval's request).** The road, the great one and the jobs come first.
- A land has only a few things of its own now, large and faint and low on the sheet: two wrecks and the arms on the shore, two mouths and
  five hands in the abbey, three chapels and four crosses in the See. Nothing is sown beside the road or round the jobs. Its colour, its
  landmark and its name still say whose it is. The compass is gone.
- The lands the body is not in lie in shadow. The stretch of road up to the next great one is the strongest line on the sheet.
- The face on the road says "You". A dead great one loses its name and keeps the red cross.
- **A job's picture says what kind of job it is** (`posterPic` in `js/ui/icons.js`): a burning house (purge), a crowd (horde), a horned beast
  (hunt), a shut gate (siege), a priest before a red moon (ritual), and a crowned stranger for the shade of a great one. The three
  jobs of a map are always of three kinds. One drawing for each kind, in the ink and on the paper of its land; the same one is on the job's page.
  Only a great one's own job shows its face.

| Land | Places of its jobs | Lair |
|---|---|---|
| The Drowned Shore | the wreck beach (new), Vhal Marrow's bone marsh, Ysmere's drowned abbey | under the bow of the ship she was hung from, low in the water, a ring with a hook over it (new) |
| The Swallowed Abbey | the swallowed cloister (new), the orchard of hands (new), Sepulchra's tombs | the altar that is a mouth, between ribs (new) |
| The See of the False God | the templars' gate (new), Oruth's bell-city, Celestine's rotting choir | the belfry: throne, rose window, bells (new) |
| The Rival's Burrow | Kharn's iron steppe, Gallow Reach's hanging woods | the iron steppe |

- Signs that say whose land it is: a hook through a ring (sea), a cross in an open mouth with rays (flesh), the inverted cross (church).
  Green stays for magic only.
- **Stones and powder kegs are made of their land** (`tools/blender/landprops.py`; they play as before). Sea: black wet stone with
  barnacles and wrack, a cask that was under water, bound with rope, her sign nailed to it. Flesh: meat grown over abbey stone, a
  face that is still being swallowed, a cask hooped with ribs that has a mouth. Church: a column drum, the struck-off head of a
  saint, a corner of the altar, a gilded cask with the inverted cross and candles on its lid. Everywhere else: plain boulders and
  the skull keg. Each place also tints them to its own light (`LAND_AIR` in `js/sculpt/dress25.js`).
- The Mother of Hooks throws and holds with a real chain now: iron links and a great hook at its end (`Chain` in `js/battle/parts.js`).
- **Each land has its own people:** see [three peoples](#enemies-three-peoples-december-29-voted-by-the-team).

### Music: six songs in place of the generated track (December 25)

The drone, choir and war drums that the code used to play are gone. Six finished songs (made by Yuval with Suno) take their places:

| Where | Song |
|---|---|
| Title, choice of world and body | Main menu theme; goes on from where it was left |
| Town | City theme; goes on from where it was left |
| Every fight, the practice yard, the Tower | "Flesh Is a Leash"; each fight starts from another of four places in it, and it builds up with the waves (January 2) |
| Mother of Hooks, Flesh Colossus, Bell Abbot | A song each, from the first wave of their fight on; low while they walk in, and back with the roar (December 29, Yuval; before, it started with the roar) |
| The Rival | No song yet: the fight's, from its loudest part |
| The run is lost | The menu theme, slowly rising and muffled, as if from under the ground |

- **A great one at half health turns its song** (`turnMusic`, called from `bossPhase2`): it breaks off, falls quiet for about four
  seconds and slams back in. For the Colossus the shout comes first, then about five seconds of quiet, and the heaviest part loops to the end.
  The Abbot speaks into his: "SILENCE!" at once, "I AM YOUR GOD NOW" after two seconds (both also as words over him), his bell
  strikes with the slam, and he laughs over it (`abbotSpeaks` in `js/battle/bosses.js`). He stops if he dies first, and the Lord,
  who speaks at every other great one's half health, keeps quiet here.
  What he does meanwhile follows the same clock (`scene_bellAbbot` in `js/battle/phase2.js`).
- **The great ones' songs are about 3 dB louder (December 30, Yuval):** 1.1 in place of 0.78. All three are equally loud. The song is still held low while the great one walks in.
- **Files:** `assets/music` (mp3, about 4 MB a song, fetched only when needed), made from the finished songs by `tools/music/build_music.py`,
  which also holds the loop points. `js/engine/music.js` plays them a few seconds at a time; `MUSIC` in `js/engine/audio.js` says which song goes where
  and how loud.
- **Never silent (December 25):** a download that fails or stalls for 10 seconds is asked for again until it comes; the town's song is
  fetched while a world is chosen; coming from the menu it starts from the top, and it never resumes past its end or in its near-silent stretch.
- **Mix:** a fight's song sits about 6 LUFS under the sounds of a busy fight, a great one's about 3.

### Bodies die of age, and nothing about them is hidden (December 25)

- **No time limit on a body.** A body used to wither after 15 real minutes of play, in town too, whatever its age. That rule is gone: a
  body dies in battle or of old age, at the lifespan on its card. The clock on the wall no longer matters.
- **Traits, Luck and Will** were shown here too, until December 29: [three numbers](#a-body-is-three-numbers-and-the-crypt-december-29-ofek) took their place.
- The "ill-suited" kind of job is no longer mentioned: nothing in the rules used it.
- **No secret early deaths.** About one body in seven used to have a heart that burst before its time. That is gone.
- With nothing left to reveal, the two things that revealed stats now find stronger bodies at no extra price: **Deep Scry** gives each new body
  +1 Power and +1 Health per rank, and the **Eye Swarm** gives +3 Power (its host still has 20% less health).
  (Since December 28 Deep Scry is Strong Arms, which works on the body the worm is in: [the powers that are always on](#the-powers-that-are-always-on-december-28-ofek).)

### Bodies, blood and iron (December 26)
Ofek picked 11 of 12 proposals, each shown as a before/after film. The rules, damage and pace of a fight are the same; only what is seen changed.
- **Bodies move like bodies** (`js/battle/motion.js`): weight goes from foot to foot, a blow uses the hips, the back and a step, and whoever is struck
  recoils from the side the blow came from. The dead fall by their own weight, and lie where they fell (`js/battle/ragdoll.js`).
- **The worm of the opening is one living skin** (`js/tutorial/wormbody.js`): it crawls in a wave, rears its head and leaves slime.
- **Blood and flesh** (`js/engine/flesh.js`): blood pulls into strings, drops and meat are round and wet, bone has marrow. The sausages stay, on purpose.
- **Ground raises old bones** out of the cracked floor, and damage numbers fly off in an arc.
- **The Tower's door shows the bet** (`panelTower`): the floors light up, and beside them grow the prize and the years it costs; below, what is
  left when the body leaves alive, and when it dies (all of it crossed out, and the Tower closed for 5 years).
- **Speed:** cut parts and dropped weapons stop casting a shadow once they lie still, as bodies already did. A frame takes about as long as before.
- **Every button is a plate of iron** (`.btn` in `css/base.css`), and the settings are pulled and pressed: Gore and Graphics are three plates each.
- **The body's own page hangs on the armourer's wall too** (`panelHost`, drawn in `js/ui/bodypage.js`): the live body in its niche with what it wears
  hung around it, a candle that burns down as it ages (a scratch in the wax for every ten years, gone at the age it dies), and a flask as full as each
  stat is high. Under each flask stands what the stat does in battle, with everything worn counted in: damage, health, critical, blows a second, and
  what the body's will costs a year.

### Twelve small fixes from the playtests (December 26)
- **The Colossus eats one body at a time.** It used to begin the same meal again every frame, which piled the sound on itself.
- **"Slam foes to death"** also counts the foes that die under the one slammed.
- **A great one on a Hard job is only a shade** (`mission.shade`): 40% health and 63% of the damage, and it always pays less essence, favour and XP
  than the next great one on the road would (60% of it, `SHADE` in `js/game/data.js`). The map and the job's page say so.
- **The first Hard job, and the first shade, are asked about** (`warnHard` in `js/ui/panels.js`): the waves, wounds that stay open, whether this body will
  likely die, and a way back. Once each per profile.
- **Every place on the map opens the job's page first.** Nothing sets out on one click.
- **Volume:** a slider for the whole game under the title menu, and Game, Music and Effects volume in Settings. All are remembered.
- **A second potion says what it replaces**, under the buy button.
- **The passives light up** when the worm can pay for one of them and for nothing in the tree.
- **"Years left"** at the top of the town.
- **The contracts explain themselves once**, the first time a job offers them.
- **BOSS on the Tower's button** when the next floor has one.
- **Unlocks say what the player did**, in a small note at the bottom right (`unlockNote` in `js/ui/results.js`, December 27; it was a full-screen
  card). It comes at the moment that earned it, in the middle of a fight too, never stops the game, and leaves by itself after six seconds. Several come one
  after the other. The end of the run lists all of them with the reason. Rends and puppets used to be counted twice after a job, so the real price was half of
  what was written. They are counted once now, and the text says the real number: 50 rends (was "100") and 20 puppets (was "40"; since December 29 it is 30 thralls, ten casts).
- **New Game offers the tutorial** again to whoever has played it.

### The Tower's practice climb (December 30)

- Four tries came before it, all by December 30: the tour in words ("all just text"), a film of 18 seconds ("it doesn't explain the actual buttons"), a practice climb with a sentence or two at each step
  ("way too much text... but the idea to actually guide through clicking is really nice", Omer), and one with 10 clicks and four clips of film ("very laggy, really long, and still doesn't explain the point", Ofek).
- So the first time the door is opened the player **climbs once for practice, on the Tower's own pages** (`js/ui/towerlesson.js`): **5 clicks, at most four short words each**, about ten seconds. One point:
  *climb for a bigger prize, or leave and keep what you have*. Climb (five floors light up, the prize counts up, the relic is won), the body's health falls, Climb badly hurt: died, all lost. Then the very
  same moment again, and Leave: all of it is kept.
- **Nothing is at stake**: the run is not touched, the pages get numbers of their own (`panelTower(true)`, the last argument of `towerBreak`). A click beside the lit thing only shakes it, so there is no wrong way.
- **Smooth**: no film, the 3D town behind stands still while it plays (`App.still`), and only opacity and transforms move. (The old glow had the whole screen painted again on every frame.)
- Once per profile (`meta.seenTips.towerLesson`), Skip or Esc ends it, **▶** beside the name plays it again.
- **After every floor the choice is two pictures**: Leave (keep it all, how much) and Climb (what the next floor adds, what is lost by dying). A body that would die of old age on the next floor is told so on
  the Climb picture. The door's two outcomes are the same two pictures, and every sign says what it is under the pointer.

### A reason to climb the Tower (December 30)

- **The next relic is known by name before the climb** (`towerGoal`): the Tower's door shows it large with what it does ("Bell-Shard: Spells deal +15% damage. Floor 5"), the town's sign says it, and after every floor the
  Climb picture says how many floors are left to it. The order is drawn once per run (`run.towerOrder`); a relic the worm already has is passed over.
- Leaving alive keeps the floor, so the relic comes nearer with every climb.
- **When no relic is left, its floor pays double essence.** (Before, it paid no more than its neighbours.) No other number of the Tower changed.

### A won bet (December 30)

- **Until the reel lands the board doesn't say how the bet went** (the title is "Your bet"); the reel still shows ×0 among the rest.
- Then the board is struck, "Bet Won" is stamped on it in gold, rays turn behind it, and "Returned" counts up from the stake; the profit stands over it. Drops of essence burst out of the reel over the whole screen
  and **every one of them is sucked into the essence sign of the first row** (`js/ui/drops.js`), whose number grows with each. None fades or falls away.
- Three strengths, by what the bet multiplies: ×1.5, ×2, ×2.5 and up. A click hurries it to the end (the drops still all go in); with reduced motion in the system nothing flies. A lost bet looks as it did (`js/ui/results.js`, `css/results.css`).

### Seven small fixes from the Backlog (December 27)

- **The Tower goes on from where you left.** Leaving alive keeps the floor for the rest of the run (`run.towerAt`); the next climb begins one floor above it and pays
  only for the new floors. A death changes nothing. Whoever has reached the top begins from the door again, and "Start from floor 1" is always there for a weak body.
- **The Tower sends only great ones this run has already beaten** (`towerBosses`). Before the first of them, the relic floors are guarded by an elite foe, and the button says ELITE.
- **"This may be the body's last job"**: the job's page says it when the body would die of old age at the end of the job, with a button to change body. The Tower says it before
  each floor too. (`lastJob` in `js/game/game.js`)
- **The body fights by itself** is said once, the moment the first body stands: "THE BODY FIGHTS BY ITSELF / You can help it with the worm's spells".
- **A click is not a hold.** For a worm that has Boil, Grasp lifts after the button has stayed down 0.16 s. (Since December 30 this holds for every worm with a drawn gift: see *Grasp only when it is meant*.)
- **"Draw a ..." is drawn by the player.** The window after learning a drawn gift reads the shape as a fight does: green line, bell and YES! when it is right, a grey line and
  a dry hiss when it is not. Skip is always there. Grasp, Hurl, Rend and Boil are only shown, as before.
- **A won run shows what is still to play**: the other Decrees and the sleeping parasites, each with what opens it.
- **Leech: the blood of a foe that dies on a line flies into the body** (`bloodFlight` in `js/battle/spells.js`). Only a picture: the health comes at once.

### Fixes from two new players' feedback (December 27)

Two players' notes: too much at once, the strongest weapon bought at the start, drawing is the best part and it comes too late, and keys that do nothing.

- **The strong weapons wait for the great ones** (`after` in `GEAR`, `Game.gearLocked`). The purse after the opening (900) used to buy the Gravel Maul (870) at once.
  Now the Cleaver and the Pike are always for sale, the Longsword and the Blood-Drinker after the first great one, the Maul after the second. They hang on the wall
  from the start, dark, with one of the Lord's worms for each great one that must fall. Weapons only; armour and potions are as before. A new run begins again from none.
- **A purchase that leaves less than 200 essence asks first** (`Game.THIN_PURSE`): essence is the worm's life, and what buys the next body.
- **The opening taught drawing** for one day: after the keg the worm got Ground for free and drew it over two foes. Since December 28 (Ofek) it is not given but
  bought, as the last step: the opening pays the 90 XP that Ground costs (`Game.payForGift`) and the player spends them. What a run starts with is the same as with the free one.
  Whoever skips after the second fight gets the 90 XP and may spend them on anything. Smite comes after Leech, as always.
- **The first run's choice of a body is simple** (`Game.simplePick`, `vesselSimple` in `js/ui/chart.js`): no world to pick, the same three tombs
  as always, without the way back to the worlds. The bodies come from the cheapest world that can be paid for. One line says why the player is here. From the second run on: the worlds first.
- **A movement key shows a mouse:** PLAY WITH THE MOUSE, "The body walks and fights by itself". Three times at most (`movesByKey` in `js/main.js`).

### How a body dies of old age (December 27)

- **After its last won fight** (a job or a Tower floor) the body gets tired, lets its weapon fall, sits down, looks up once, lies down and dies. The worm bursts out of its
  chest, tastes the air and is taken up into the sky by a green light. Then the Lord says **"THIS HOST HAS WITHERED."** and the results follow. 8.6 seconds; a click, Space, Enter or
  Esc skips it.
- **The movement is a Blender scene**, `tools/blender/wither.py` (Blender 5.3.1, the same kit the bodies were sculpted with): control points with keys, limbs by IK, every joint
  written to `assets/anim/wither.json`. All hosts have the same proportions, so one animation fits them all, with whatever they wear. To change it, edit `KEYS` there and run it again.
- **The game plays it** in `js/battle/wither.js`: blood, dust, light, the slowing heart, the camera. The body turns so that it doesn't lie down on a boulder or a corpse.
  The classic look (`?look=classic`) skips the scene.

### How a body dies in a fight (December 27)

- **At 0 HP** the last blow throws the body off its feet, away from whoever struck it (a blow from behind spins it round). It is slammed on the floor, slides, coughs blood
  twice, and the green in its eyes gutters and goes out. From there it is the same as a death of old age: the worm bursts out of the chest and is taken up into the sky.
  7 seconds; a click or Space, Enter, Esc skips it after 1.8 (not sooner, so that a click meant for the fight does not). Then the results, as before.
- Same tools: scene `fall` in `tools/blender/wither.py` -> `assets/anim/fall.json`, played by `js/battle/wither.js`. The fight round it goes on; whoever is left steps back and looks on
  (`Battle.standBack`). The body lands where there is room. The giant's lesson and the classic look keep their own deaths.
- **The player's body has green eyes** while the worm is in it (3D look). The tail of green beads out of the ear is gone: it looked like a row of eyes.

## Boil by health, Medium graphics and the fight that never went on (December 27)

- **Boil:** one click for every 15 health the foe has left (more with a stronger worm), at least 3 and at most 8, each within
  0.7 s of the one before (`BOIL` in `js/game/data.js`). The body itself shows how near it is (see below). A full count always kills,
  heavy foes too. A heavy foe that only caught it from a neighbour (tier 2) takes 90 damage, as before. Bosses can't be boiled by clicks.
- **How boiling looks:** no number. Every click makes the whole body redder; then smoke rises off it; after the last click it
  writhes and strikes nobody, its skin swells in hot blisters and bubbles break round it, and after 1.6 seconds it bursts in steam.
  Left alone, it cools down again. One value, `e.heat` 0..1, drives it all (`simmer` in `js/battle/spells.js`, `uHeat` in
  `js/sculpt/look.js`, `boilFx` in `js/engine/fx.js`), with bubbling and a hiss that quicken with it.
- **Medium graphics:** Auto goes High, then Medium, and Low only if Medium is still under 30 fps for 6 seconds. Medium keeps
  the shadows, the glow and the film's colours, and gives up pixels, shadow sharpness (drawn every second frame) and a third
  of the particles. It can be chosen in Settings.
- **The opening's first fight could stop for good.** A player who threw the first two foes before the lesson began was left
  in the "watch" step, and nobody else ever came. Now a throw before the lesson counts as the lesson, and a foe that dies
  any other way is replaced.
- **Nothing waits without end:** a download that doesn't answer is tried three times (`js/engine/load.js`), the giant is
  downloaded first, and its scene goes on after 25 seconds even without its model.
- **A press that is cut off** (a system gesture on a tablet, another window) lets go of whatever is held.

### The gifts, filmed (December 27)

**Built** - the small window on a gift's page in the Cathedral shows the gift in the real game: a silent film of 3 to 5 seconds,
round and round, of the worm casting it on foes (Leech drinks three and their blood flies home, three thralls climb out and fight, a Templar
is smashed down and then thrown). One film per gift, in `assets/clips/` (webm, and mp4 for browsers without it), fetched only when
its page opens. If a film cannot be shown, the old drawing takes its place.

- **When a gift's look changes, film it again:** `node tools/clips/capture.js <out dir> <gift>` with the game served locally, then
  copy the two files to `assets/clips/`. The foes and the hand's strokes for each gift are the `CLIPS` table in that script.
- Filming found a fault in reading strokes: about 1 in 30 **perfectly straight** swipes was read as nothing (a rounding error in
  `measure`, `js/battle/strokes.js`). None is lost now; crooked strokes read exactly as before.

## Playtests are filmed, if the player agrees (December 28, Ofek)

On every visit, before the menu can be used, a box asks: HELP US IMPROVE THE GAME. May we record the game while you play? Only this game, no
camera, no microphone; only we watch it; you can stop at any moment. YES, RECORD or NO, JUST PLAY. After Yes the player writes a name, which only the team sees, next to the film; START, and
the browser asks once more. Whoever says No writes nothing. No sound is kept, and the game is the same whatever the answer. While it films, a
small REC sign with a Stop button stands in the top right corner (in an open shop only REC). Asked in Chrome and Edge on a computer; phones,
Firefox and Safari cannot film a single tab, so nobody is asked there. The team's `?dev` link never asks.
Code: `js/ui/record.js`. Where the films go and how to watch them: [tools/playtest](../tools/playtest/README.md).

## The powers that are always on (December 28, Ofek)
The passives were heavy to read and hard to tell apart, and two of them could not be felt: Thrift of Rot saved about 5 essence on a medium job, and
Embalm's first rank changed nothing on jobs of one to five years, because the years are rounded. All six were made simple. The prices, how many times each
can be bought and what a purchase counts for in the difficulty (`power()`, 0.12) are as before.

| Now | Was | Each purchase | Times |
|---|---|---|---|
| **Tough Body** | Fleshward | +10% health (shown as the number this body gets) | 3 |
| **Strong Arms** | Deep Scry (+1 Power and +1 Health, only on the next body) | +10% damage, at once | 3 |
| **Long Life** | Embalm (10% slower aging) | the body lives 5 years longer, at once, and so does every body after it | 3 |
| **Quick Spells** | Quick Mind | 12% off every recharge | 3 |
| **Second Chance** | Cocoon | once a fight a fallen body can come back at half health for 80 essence; the second purchase makes it 40 | 2 |
| **Last Meal** | Thrift of Rot (15% off the upkeep) | the worm gets 50 essence out of a body that dies, in a fight or of old age | 3 |

- **The column** (`js/ui/passives.js`) is headed *Always on: No matter which body you are in*. A power is a drawn green sign, a name and one short line that says what the next purchase
  gives. The worm's life is the green flame of the counter at the top, never a word. The price is a green button when there is enough XP for it.
- **Second Chance asks.** The body falls, the fight stops, and two buttons wait: *Yes* with its price, or *No*, and the body dies as it always did. For the
  first half second no click counts, so one meant for a foe can't answer. Nothing is asked when the worm can't pay and stay alive. A Twin Soul, which is free,
  answers before it.
- **Last Meal never gives more than the body cost,** or cheap bodies would be bought only to die in. The opening's body was free and gives the whole meal.
  Leaving a body in the town gives no meal. The results and the end of a tower climb say what it gave.
- Runs saved before keep every rank they bought, under the new names (`OLD_PASSIVES` in `js/game/data.js`).
- *Playtest:* is Last Meal bought before a body is old, or only at its end? Do players answer No to Second Chance, and when?

## December 28: Achievements, the other parasites

- **Nothing speaks of the other parasites before the first traitor of a profile is dead** (`Game.achOpen`): no button, no count on the
  title, no note, no hint on a lost run, and nothing done before that moment counts. A visit of 15 to 20 minutes never meets them.
- After it an **Achievements** button stands last in the town's bar, and glows until its first visit. It stays for every later game.
- The page (`js/ui/achievements.js`) says in one line how it works (do a task, finish the game won or lost, play again as it), then six
  tasks with a bar each, and the power and the price of the parasite each one wakes. The tasks and the powers themselves did not change;
  every game counts from zero.
- **Another parasite can be chosen only after a game that has ended**, won or lost. New Game over an unfinished one keeps its worm.
  The choice shows one worm large with its power, the seven of them in a row below, and the goal (the Decree) when more than one is open.
- **Each parasite has a body of its own** (`js/tutorial/wormskins.js`): a beating heart on its back, a clawed hand for a head, a crown, a
  spine of bone, a belly of eggs, a skin of eyes. It is seen wherever the player's worm already was: crawling, and leaving a dead body.

## December 30: Dev Mode on the main menu
A switch at the top right of the main menu (Ofek). It is **off** until somebody turns it on, and this computer remembers it. Only
when it is on does the DEV TOOL button appear. Off also takes back every cheat and puts the sliders at their own values. The
switch itself is there where the Dev Tool always was: on our own computers, and on the live site only with `?dev`.

## December 28: the Dev Tool's Arena

- **ARENA** in the Dev Tool opens a field with all ten gifts, no recharge, and six foes that stand still and never wear down (a torn one is replaced).
  Level 1, 2 or 3 of every gift from the bar on top. Leaving puts the run, the body and the profile back: nothing done in it counts.

## December 28: Blink, the tenth gift (Ofek)
- **Draw a V.** The body stands at once where the V's tip is, and its green shadow stays where it was. It is for getting away, and for holding
  a crowd in one place for Smite or Vortex.
- **Only the foes nearer to the shadow than to the body go for the shadow.** This is asked every frame: the others, and whoever the body comes
  back to, strike the body as always. A Great One is never fooled, but its blow can be left behind.
- **The body goes on fighting by itself** (decided by Ofek): after the jump it walks back to the nearest foe, also while the shadow still stands.
- **15 s to recharge.** The shadow stands 2 s; at the second tier 2.5 s; at the third it also bursts at the end, 20 damage within 2.6 m.
- **120 XP, straight after Grasp** (it was 260 after Leech and Ground until December 30; see *The order of the gifts* below).
- It is only bought: tomes give the gifts they always gave. The recharge gets shorter with Quick Spells, like every gift.
- Checked in the real fight code (six foes that never die, 45 s, four runs each): the body loses 8.0 health a second without Blink, and 7.7, 7.5
  and 7.1 with its three tiers. About five of the six stand near the shadow while it lasts.
- Numbers: `BLINK` in `js/game/data.js`. Code: `js/battle/blink.js`; the V is read in `js/battle/strokes.js`.

## The order of the gifts: price and strength go together (December 30, Ofek)
Blink moved up to the first row, and the rest was set to match: along each branch, the deeper a gift hangs, the more it costs.
Each gift was measured alone at its first level, in the real fight code: the same five foes, always filled up, 46 seconds, cast whenever it was ready, two or three fights each.
The number is the health the body lost for every 100 health the foes lost, so lower is better; with no gift at all it is 30.

| Gift | Price before | Price now | Before | Now | What changed |
|---|---|---|---|---|---|
| Ground | 90 | 90 | 16 | 16 | |
| Blink | 260 | 120 | 28 | 28 | Its place and price. It was the weakest, so it was not weakened; what it is for is leaving a great one's blow behind, which this doesn't count |
| Leech | 140 | 140 | 15 | 15 | |
| Rend | 160 | 160 | 23 | 23 | |
| Vortex | 220 | 240 | 19 | 19 | |
| Smite | 320 | 280 | 22 | 20 | 75 to 110 damage (was 55 to 85), 3.2 m wide at level 1 (2.8), back in 12 s (14) |
| Sever | 280 | 320 | 9 | 9 | The strongest one, and it cost less than Smite |
| Boil | 300 | 340 | 23 | 15 | Back in 7 s (10) |
| Summon Thrall | 450 | 530 | 15 | 12 | They hit 60% harder at every level, back in 25 s (20 until December 30, 17 for one day: they were almost always there; December 31, Ofek) |

- **Rend comes only after Ground** (Ofek): a heavy foe has to be grounded before it can be lifted and torn. Sever follows Rend, so it is one step deeper too.
- **The other branch is Blink, then Leech, then Smite** (Ofek). So the tree has two ways out of Grasp: Ground, which opens Rend and Vortex, and Blink. A saved run keeps what it already has.
- **All ten together still cost 2235 XP**, so a worm that learns everything gets there as fast as before. The price of a level follows the gift's own price (`tierPrice`), as always.
- The danger shown on a job counts Smite, Boil and Summon Thrall for a little more (`Game.GIFT_DPS`).
- **A price is written in plain upright figures**, green when there is XP for it, and stays readable on a gift that is still closed. Throw and Grip show theirs too.
- *Playtest:* does anybody buy Blink before the first great one, and do they use it against the great one's big blows?

## A body is three numbers, and the crypt (December 29, Ofek)

A new player should look at three bodies and say within seconds which one they want, and why.

- **Three numbers:** Power, Health and Attack Speed (`might`, `vigor`, `grace`; `STAT_KEYS` in `js/game/data.js`), written from 1 to 10 (the game counts to 20).
  Luck and Will are gone. So are the special traits, the plague and its Tonic, and what was left of the advisors.
- **As hard as before, on average.** What Luck, Will and the traits did on average went into the other numbers: over thousands of rolled bodies damage, toughness,
  price and the number of jobs in a body are the same within about 2%. Extreme bodies, very weak or very strong, are rarer. A year costs 10 essence, whatever the body.
- **The price is what is written on the body (December 30, Ofek):** 20 essence for every point of its three numbers, 5 for every year it has left, less 387 (325 until [January 1](#january-1-longer-lives-ofek)), and never
  under 60 (`BODY_PRICE`, `bodyPrice` in `js/game/data.js`). A body that is better never costs less. Before, the world set most of it, a dice roll moved it by up to 100, and
  Attack Speed and the years hardly counted: a body at least as good in everything was the cheaper one 27 times in 100. The average (241) and the spread stayed. The world's
  gate shows what its bodies cost on average (`roughPrice`). What the Eye Swarm and Long Life add to a body stays free.
- What each class can do (`CLASSES`: the Hunter dodges, the Butcher rages) still works in fights. No page says so.
- **The crypt** (`js/ui/crypt.js`): the two choices and the body's own page are one dark 3D room, seen from three sides. Its stones are sculpted once and baked
  (`js/sculpt/crypt.js`, `assets/models/crypt.bin`, `node bake.mjs crypt`). The worm on its floor is the parasite that is played.
  - **The world** (`js/ui/gates.js`): three gates, each with its place seen through it (`assets/ui/worlds`, photographs of the arenas), how old its bodies get, and an
    arrow up or down for what they are better or worse at.
  - **The body** (`js/ui/tombs.js`): three bodies on their tombs, the numbers cut into the stone, the best of each in gold, and a button with the price under each. BUY: the worm
    leaps into the chest and the body sits up with green eyes. Not one of the three can be paid for, but one is worth no more than twice the purse: Give all.
  - **The body's own page** (`js/ui/bodyroom.js`): damage a hit, health, hits a second and, with armour on, the damage it blocks. Its life is a candle as tall as the years left.
    The kind of parasite is named only when it is not Vermis.
- The classic look (`?look=classic`) keeps its cards and flasks, with the same three numbers.

## December 29: Summon Thrall (it was Puppet)
- **Draw a spiral anywhere: three thralls climb out of the ground and fight beside the body.** It needs no foe under it, and no foe alive.
  Puppet turned one foe, so it was worth nothing against a lone Great One.
- **Who they are:** the last three bodies the worm wore in this run, long dead, green-eyed and glowing. A young worm that has worn fewer
  gets nameless dead. They are not the foes just killed.
- **How long:** 10 s, 12 s, 14 s by tier, with 25 s to recharge (20 until December 30), so there is always a gap without them. Tier 2 makes them hit 25% harder. At tier 3
  they burst when their time ends: 25 damage within 2.6 m, on foes only. Drawing it again sends the old three back under, so there are never more than three.
- **The player can't hurt them.** They live in a list of their own (`battle.thralls`), never among the foes: no gift, throw, click, keg, spike or
  meteor of the player's touches them. Foes and enemy arrows can kill them. They stop with everything else while a Great One walks in, and leave when it dies.
- **Pointing:** hold the mouse button still on a foe and the thralls go for it. Otherwise each picks its own foe, and they spread out.
- **The Crown** keeps its price on the body (20% weaker) and now gives "Thralls stay 50% longer". It gave twice the time and 40% less recharge, which
  would have made three helpers permanent. Its task is 30 thralls (ten casts).
- **The contract** counts every foe a thrall fells. The old one missed the puppet's own blows, and only its death blast counted.
- **Weak on purpose.** A thrall is about as strong as a common foe of that fight, with 30% more health. Checked in the real fight code (three waves, 16 foes, a weak body with no other
  gift, 5-6 fights each):

  | Year 0 | Fight lasts | Health lost | Kills by thralls |
  |---|---|---|---|
  | No gift | 117 s | 681 | - |
  | Tier 1, 10 s | 77 s | 219 | 6 of 16 |
  | Tier 2, 12 s | 68 s | 167 | 9 |
  | Tier 3, 14 s | 56 s | 107 | 12 |
  | Sever tier 1, to compare | 42 s | 172 | - |

  One tier 3 cast takes 6-24% of a Great One's health.
- In the code and in saves its id is still `puppet`, so old runs keep it. Numbers: `THRALL` in `js/game/data.js`. Code: `js/battle/thralls.js`.

## December 29: The guiding light (Omer)

For players who forgot how a gift is cast. In any fight, resting the mouse on a gift in the row at the bottom plays a small gold
light right above it, which draws the move over and over, with its words under it ("DRAW A CIRCLE").

- The fight never stops or slows: foes can still strike while the player looks.
- It works for all ten gifts, also while one recharges. Grasp and Rend show the button going down first; Boil shows fast clicks.
- It goes when the mouse leaves the icon, and it is off while the button is down or a foe is held, so drawing or throwing
  across the row lights nothing. It comes after a tenth of a second, so passing over the row doesn't flash.
- Gold, because the player's own drawing is green. A lesson's dotted shape on a foe hides while the light is on.
- The playtest log counts it (`move_light`, with the gift): the gifts looked up most are the ones players forget.
- Code: `js/tutorial/movelight.js`; the moves are the same `GESTURE` list the lessons use (`js/tutorial/teach.js`).

## December 29: the gifts' new looks (Ofek and Yuval)

Only the pictures changed: damage, timing, reach, recharge and prices are what they were. Every look was voted on by the group. Green is
force, red is blood and fire, and a gift must be easy to see in a full fight at the battle's own zoom. No worm arms or tentacles.

| Gift | What the player sees |
| --- | --- |
| Grasp | Hoops of runes close round the body and the beam from the hand holds it; a throw leaves a trail and lands in a ring |
| Ground | A ghost church bell falls, stops on the foe's head and fades; its circle and the bone spikes are on the floor |
| Rend | Four red circles open in the air, their hooked chains catch the body and pull it to pieces |
| Vortex | The worm's own mouth opens in the ground: turning teeth and a waving tongue. Level 3 ends in a wider wave |
| Leech | A chalice over the body fills with the blood that runs along the lines, then the body drinks it |
| Sever | The picture itself cracks along the cut and slides like broken glass. At level 3 the cut hangs in the air while it goes on cutting |
| Smite | An eye opens high above, looks down, then strikes with lightning inside its green beam |
| Boil | A skull over the foe's head fills with fire at every click, drops on it, and one great skull of fire goes up |
| Blink | Two gothic doors: the body goes in at one and out at the other, and a shadow is left behind |

Summon Thrall was not touched. Every cast turns a rune ring at the hand.
- **Where:** one file per gift in `js/engine/spellfx/`, with what they share in `kit.js`. `?look=classic` keeps the old effects.
- **Every effect must clean up:** `live` and `play` (`kit.js`) throw it away when it ends, when its foe is taken off the field and when
  the fight is cleared. A new material needs a sample in the `parts` of its file (`ready.js` hands them to `warm.js`).
- **Bright arenas:** the chalice and the eye have a soft dark patch behind them (`shade` in `kit.js`), or candles and gold swallow them. Try a
  new look in the brightest arena (`belfry`) and in a dark one.
- **Low graphics** has no picture pass to crack, so Sever draws its cracks along the cut instead.
- The films in the Cathedral were made again (`tools/clips/capture.js`).

## Implementation gaps

### Spell teaching ends after one success
- **Intended:** the player can reliably cast a new spell and knows its effect on different foes.
- **Actual:** the first successful cast of any kind, even an accidental one, ends the lesson for
  good (`tutorialDone` in `js/ui/ui.js` marks `seenTips[id]`). There is no practice space, and teaching
  happens mid-fight with enemies attacking.
- **Player impact (creator's observation):** players manage a spell once, then can't
  pull it off a second time.
- **Status:** built, awaiting playtest. Practice yards now exist (`startTraining` in `js/main.js`, `TRAINING` in
  `js/game/data.js`). They are offered, never forced (December 17): right after every spell learned in the Cathedral (see below), on the way into town for any owned spell not yet
  practised (once per run), and before an advanced yard, a box with its name asks, with Practice and Not now (`askPractice` in `js/ui/hud.js`). Not now says the Cathedral's Practice button can run it any time. Passing takes 3 clean casts.
  **After every purchase (December 28, Ofek):** the window that shows the new gift's gesture has two buttons, Practice and Not now, each time a gift
  is bought, the first one of the tutorial too (`spellDemo` in `js/ui/tower.js`, `learned` in `js/tutorial/practice.js`). Practice goes straight to
  that gift's yard and then to town; Not now goes back to the tree. It no longer closes by itself. Making a gift stronger asks nothing.
  **Combined practice (December 18):** gifts waiting for their yard on the way into town are offered in one box ("Hurl and Vortex")
  and practised one after another in a single session (`startPractice`; the bar reads "PRACTICE 1/2 · HURL").
  An advanced yard that the session unlocks joins the end of it. A **Skip** button is on the bar from the
  first second and ends the whole session (it used to be "Later", shown only after 25 seconds). Nothing recharges in the yard. In-fight tips show until a spell has worked once in a real
  fight, then never again on that profile (`meta.tipCasts`; it was 3 times until playtesters found the tip
  coming back run after run). The green hand floats small, just above the foe's head, so it never hides the foe.

### Cooldowns are explained once
- **Player impact (observed):** a player didn't understand that spells are on a cooldown.
- **Status:** built. The first early cast in a fight says ON COOLDOWN, once per profile; later ones show only the clock icon.

## The end of a run

**A run that is won (December 30, `js/ui/victory.js`; Yuval: "more thematic").** The player's own body, in what it wore at the end, stands in 3D before the whole Eye
in its green light: THE LORD IS WHOLE (THE LORD IS PLEASED for the other two Decrees), and under it its name, "the first of his heralds". Then, one after the other: the three
great ones, each struck out as its worm goes home, with the year it fell; the run in numbers that count up (years, slain, bodies, the most kills in a row, the most in one
fight, the oldest body); the bodies; the new worms, given like prizes; and what is still to play (how to open it is in its tip). A click shows all of it at once. The shared
picture of a won run is that same stage. `topCombo`, `topKills` and `fell` in the run's stats are for this screen; what a run saved before it does not have is left out.
**The last film** (words and voice by Yuval, December 30; 57 s, cut to the recording): it takes the place of the third worm's way home, before this screen, and can be watched again from it
(`startWinFilm` in `js/ui/bossfilm.js`, `tools/film/js/film/win.js`). After the last words the picture goes out and out, until the whole world is seen; black creeps over it from where the Eye hangs, a glowing green
shell closes round it, and it opens like the Eye (Yuval's idea; `tools/film/js/film/world.js`). When it cannot play, the third worm goes home as before.

**Built (December 23, `js/ui/gallery.js`)** - The end screen shows every body the worm wore, one by one: portrait (greyed by age),
name, how it ended and at what age, foes slain and years ridden. The body still worn at the end is the last one. **Bloodiest** and
**Longest ridden** are marked. **Save picture** and **Copy picture** make one image of the run (the last 8 bodies, the Decree, the
year and the game's address) to send to a friend. It is made in the browser and nothing is uploaded.

## December 30: what players do, in Mixpanel (Ofek)
The game counts a few moments, so the team can see where new players stop, which fights are lost and what is bought. They are in the Mixpanel
project PARAXITICAL (US). Nothing in the game changes.

| Event | When | What comes with it |
| --- | --- | --- |
| `game_open`, `leave` | The page opens or closes | phone or computer, first visit or not; the screen the player left from, after how many seconds |
| `run_start`, `run_end` | A run begins or ends | with the opening or not; won or not, why, jobs, bosses, bodies, years |
| `opening_step`, `opening_skip`, `opening_done` | The tutorial | the step, and how many seconds the player was in the one before |
| `tutorial_move` | A move works for the first time in the tutorial | which: hold, throw, keg, smite, vortex, sever |
| `town_first` | The tutorial's fights are done and the player is in town for the first time | after how many seconds |
| `body_taken`, `body_lost` | A new body is chosen, a body dies (in the tutorial too) | kind, price, age, how it died, whether it was chosen after a death |
| `fight_start`, `fight_end` | Every job, boss and Tower floor | place, difficulty, won or not, seconds, kills, health left, how often each gift was used, strokes that failed |
| `fight_left` | The page closes in the middle of a fight | the same as `fight_end`, so far |
| `buy_weapon`, `buy_shield`, `buy_armour`, `buy_potion`, `buy_passive` | Something is bought | which one, price, what is left in the purse; a passive: its level |
| `bought` | A gift, a gift's level or an upgrade is bought | which one, level, price |

**Too easy or too hard** (all in `fight_end`; `fight_start` has what is known before the fight):
- `feel`: `too_easy` (won, never under 70% health), `fair`, `close` (won, but under 30% at some point), `lost`. `expected`: what the game itself promised on the
  map (`safe`, `fight`, `deadly`), and `odds`, the number behind it. `safe` that is often `lost` is too hard; `deadly` that is `too_easy` is too easy.
- Where: `place`, `tier`, `boss`, `floor`, `jobs_done`; `wave` of `waves` where a body fell; `boss_left`, the health a great one had left (100: it never came).
- Because of whom: `worst_foe` (did the most harm), `killed_by`, `harm` (% of full health lost in all), `hits`, `lowest_health`.
- How strong the player was: `health_max`, `age`, `gifts`, `gift_levels`, `weapon`, `purse`.

- **Anonymous:** a player is a random number made up by their browser. No name, no address, nothing typed. **Settings > Anonymous statistics** turns it off,
  and so does a browser that asks not to be tracked.
- **Never counted:** a game on our own computers, `?dev`, the speed test, scripted browsers, and the fight behind the title.
- **Code:** `js/engine/stats.js` (the game), `tools/playtest/stats.mjs` (our door on Cloudflare, which holds the token). A new event has to be added to the
  list in both.

## After Meirav's review (December 30)
Yuval's answers to ten small points of a playtest, and what was built:
- **The worm of the opening:** with one body on the floor, a click anywhere on the screen sends the worm into it. With several, it goes to the nearest,
  which is lit before the click (`crawlClick`, `js/tutorial/crawl.js`).
- **A new run starts with 160 XP for whoever has ever killed a great one** (`Game.beatOne`): enough for Ground or Blink. Everybody else starts with 15, as before.
- **Fewer gifts in a first run.** Grasp, Ground, Blink, Leech, Rend and Vortex can be learned from the start. Smite, Sever, Boil and Summon Thrall wait until the
  first great one is dead (`late` in `SKILL_TREE`, `Game.giftWaits`); no tome gives them earlier either. From the second run on, everything is open.
- **The arena shakes and stones fall** (`js/battle/quake.js`, numbers in `QUAKE`). Only while a great one lives and fewer than three stones and kegs are left: dust and
  a ring on the floor show for 1.25 seconds where each stone will come down, never on the player's body or on the great one. They are loose masonry: a hard throw breaks them, so the next
  quake has something to bring.
- **Practice again.** A finished yard asks: Practice again, or Done (Next, when another gift waits). On the Learn page the button says Practice again too.
- **The worm feels its hits** (`wormHit`, `js/ui/trail.js`): the cursor jolts and flares when a gift hurts somebody, more for a big hit, with a ring for a kill. Many hits at once tire it, so a crowd
  never makes it shake without an end. The shake setting also turns the jolt down.
- **Not changed:** the Rend gesture, the numbers of the Bell Abbot (he got a second body instead, and so did the other two), and the second campaign, which is not finished. **The Tower** keeps no record of the best floor: it will unlock special
  loot in the city (necklaces, charms) once such things are in the game.

## December 30: fewer gifts, shorter lives, and fights that grow with a strong body (cards by Ofek and Yuval)
Whole runs were played on paper (the game's own rules, 120 to 200 runs of each kind of player), and jobs were played out in the real fight code by a scripted hand.
- **Stolen Years is gone**, and gifts come less often: the first at 90 favour, so that one still comes before the first great one, then every 130. About 8 in a won run (it was 9 to 10).
  When all nine relics are taken there are two cards instead of three. A run saved before loads as it was.
- **Bodies live about a fifth shorter** (`life` in `WORLDS`): a body on offer has about 32 years left, it was 42. The opening's bodies die at 54 (64). Because the price follows
  the years left, a body also costs about 45 essence less.
- **A job takes more years:** easy 2 (1 or 2), medium 4 (3 or 4), hard 6 to 7 (5 to 7), a great one 8 to 9 with its extra year (7 to 9).
- **A run has 270 years** (250), and the danger grows a little slower with the years (`RULES.yearStep`), so there are as many jobs in a run as before.
  Runs that are won use at least 3 bodies about 95 times in 100 (it was 54 to 84), and are won about as often as before.
- **Fights grow with a strong body** (`STRONG` in `js/game/data.js`, `Game.growFor`). Only after the first great one is dead, and never on an easy job. The game's own danger number
  (`readiness`: body, gear and worm) says how strong the player is for this very job. What is over a fair fight is caught up with by 40%, in up to ten steps: up to two more foes in each
  wave, then every foe 4% tougher and 5% harder a step. Each step pays 3% more essence and XP. A great one grows only for a body far above it.
  - Played out, a strong body's lowest health on a medium job: land 2 from 75% to 58%, land 3 from 53% to 45%. It lost 1 or 2 of 15 to 18 such jobs, and none before.
  - A weak body gets exactly the same jobs as before. *(Since January 1 every body meets foes 5% tougher there, see [the three stages](#january-1-the-three-stages-of-a-bodys-life-ofek).)*
- **An arrow shows that a move can be made stronger**, in a first run only (`Game.upgradeToShow`): first over Throw, as soon as there are 40 XP and no new gift to learn (nothing else on the
  page answers until it is bought, but the page can be closed), later once over the first next level that can be paid for. Then one line: "Every move has levels. Come back with more XP".
- *Playtest:* does a strong player notice the harder jobs as a challenge or as a punishment? Does changing bodies feel like a choice?


## December 31: the coward, blood, the Eye, the weather and the boss's mark (Yuval)

- **The last small enemy loses his nerve** (`js/battle/coward.js`). In the last wave, when one light melee foe is all that is left and nobody
  else is to come, he drops what he holds, shakes for about 1.7 seconds, and then runs for the edge with his hands over his head. The body lets him
  be; whether he gets away is up to the worm. Every gift still works on him and one touch kills him, which is a normal kill. If he gets away the
  fight is won all the same, but he is no kill and leaves no essence. Not big foes, shooters, flyers, elites or great ones; never in a boss
  fight, in the opening or in earlier waves. If he is the last kill an open bet still needs, he stays and shakes, and after 7 seconds the body finishes it.
- **Blood stays on the body.** The more it kills in a fight, the redder its weapon and arms, then its chest, then the rest, least the head. Full
  after 16 kills. It follows the Gore setting: less on the middle one, none when off. The town and every new fight show the body clean
  (one more number in the body's own program, `uGore` in `js/sculpt/look.js`, and no more drawing).
- **The Eye over the town grows with the Lord** (`townEye` in `js/world/hamlet25.js`). No great one dead: half shut and dim. One: open, with a
  little green round it. Two: wide open and larger, its green light on the clouds and the roofs. The first time back in town after a great
  one it shuts for a moment and opens to its new size in about two seconds, once no page or scene covers it (`run.eye` remembers it). It blocks no clicks.
- **Weather** (`js/world/weather.js`). An arena is as it was, or under thick fog, rain or a red dusk. It is only a look and changes nothing in
  the fight. A job gets its weather when the map is made, and an arena never has the same one twice in a row (`run.sky`). Rain only under
  open sky; the Cloister, the Sepulchre and the Cathedral get fog or red light instead, and what is red already gets no dusk (`SKIES` in `js/game/data.js`). The lairs of
  the great ones, the opening and practice have none. The rain has a very quiet sound, far under the music (`RAIN` in `js/engine/audio.js`). The rain is one thing more to draw, about a third as much of it on Low; the rest are numbers that
  the sets' program reads. The fog lies behind the fighters, so they are as easy to see.
- **A mark on the boss's bar.** A small skull at half of the bar of every great one that changes there. Its eyes glow green once he is under
  60%, and it cracks in two when he changes. A shade, which never changes, has none.

## January 1: the three stages of a body's life (Ofek)
Before, a body grew weaker by how much of its own life was behind it, and nothing said so. Now the ages are the same for every body (`STAGES` in `js/game/data.js`):

| Stage | Ages | Power and Health |
| --- | --- | --- |
| **Prime** | 20 to 40 | +10% |
| **Elder** | 40 to 60 | −5% |
| **Withered** | 60 and up | −15% |

Attack Speed moves much less (about 5% from first to last). The Bone Splint halves what age takes, Bone-Splint Greaves ease it, and neither touches what the prime gives.
- **The price counts it:** the body's three numbers are weighed by its stage, and the years it has left are added as before. With the same numbers and years, an Elder costs about 45
  less than a body in its prime, and a Withered one about 75 less. What a body in its prime costs did not change.
- **Older bodies are for sale:** where people live long enough, one body in four is past 40, always with at least 14 years left. The youngest is 20 (it was 16), and every world's people
  live 2 years longer to make up for it.
- (The ages of death and the share of older bodies changed later that day: see [longer lives](#january-1-longer-lives-ofek).)
- **A short life is a strong one:** in Vhal Marrow and Kharn Ash most bodies die in their prime or soon after it. In Celestine Rot they live through all three stages.
- **The lesson** (`lifeTale` in `js/ui/story.js`) shows a whole life in one scene, in place of the two there were (`bodyTale`, `gearTale`). The body in it lives to 70, so that all three stages are seen,
  and the numbers are the player's own body's.
- **Where the stage is seen** (`stageTag` in `js/ui/stage.js`, a candle that burns lower in each): on the tombs and the tags when a body is chosen, in town, on the body's page, in a fight,
  on the results (the plate jumps when a new stage begins), and in How to Play. Not on the main menu's Continue (Ofek). A body looks old by its age too, not by how near its end is.
- **The fights give a part of it back (Ofek):** the stages alone made the game easier, as bodies are stronger for most of their lives. Once the first great one is dead, every foe of a medium or
  hard job and of a great one's own job has 5% more health and a 5% harder blow (`HARDER` in `js/game/data.js`, `Game.hardenFor`), added after `STRONG` so that it is not swallowed by it. Easy jobs,
  everything before the first great one, the Tower and the Colossus himself did not change. The Bell Abbot of The Three Traitors has 10% more health and his damage went from ×1.1 to ×1.2.
  - By the game's own danger number, over whole lives of 40, 57 and 72 years: a medium job costs a body 11 to 14% less than before January 1 with the stages alone, and 2 to 5% less with this; a hard one
    about 20% less, and about 10% less with this.
  - The Abbot, played by a bot, 8 fights each (a small number): a strong body ended with 58% of its health before, 63% with the stages alone, 58% now. An average body won 1, 3 and 2 of 8.
- *Playtest:* is a cheap old body ever worth it? Are the worlds of short lives too good now?

## January 1: a reason to go into the Tower (Ofek)

Players said there is no reason to use the Tower: it is enough to go on with the story. Three real players each tried it once, left after one to three floors and never came back. So now it is
**the place to get ready in when the story gets hard**. Nobody has to reach its top.

- **The Templar's arms are sold only to whoever has come down alive from their floor** (`tower` in `GEAR`, `Game.towerGear`, `run.towerTop`): the Shield from floor 3, the Plate from 5, the Cuisses from 7, the
  Great Helm from 9, the Longsword from 10. They cost what they did. They are opened **again in every run**; the three charms stay open for good, as before.
- **They are made for the great ones** (`ward`, `bane`): each of the four pieces of armour takes 12% off a great one's blows (48% for all four), the sword hurts it 25% more. The shop says "Guards from bosses".
- **Dying in the Tower did not change**: the body dies, the prize is lost and the Tower closes for 5 years. Letting the body live was tried and left out for now (Ofek).
- **It pays more essence**: 40 + 18 for each floor (was 25 + 14, `TOWER.le`). XP did not change.
- **A year in the Tower takes no favour** (`towerYear`). Before, getting ready there could close the way to a great one that was already open.
- **The Bell Abbot of The Three Traitors is tougher**: health ×1.4 (was ×1.1), damage ×1.45 (was ×1.2). The Colossus did not change: for a body without the Templar's arms he already is a wall.
- **The job's page of a great one shows the way**: when this body isn't ready for it, the next piece and a button to the Tower (`Game.towerHelp`). The door shows the next piece beside the next relic, and where on the
  Tower each piece hangs; the town's sign and the Climb picture name whatever is nearest (`towerAims`).
- **Measured by a bot** that goes to a great one as soon as it can, as people do (fast games: what each fight costs is drawn from about 580 real fights the bot played, so these are estimates): see the table.

  | Won the run | Before, no Tower | Before, with | Now, no Tower | Now, with |
  |---|---|---|---|---|
  | Weak (150 games a cell) | 35% | 40% | 34% | 48% |
  | Middling (130) | 73% | 87% | 66% | 93% |
  | Good (90) | 96% | 100% | 96% | 97% |

- **Four complete games with real fights** (a middling bot, the armour still at 15% a piece, and a body that lived through a lost climb): the two that used the Tower lost no fight against a great one; the two that didn't lost 12 and 17 of them before they won.
  Both bodies in the Templar's arms left the Abbot almost unhurt, so he may be too easy for them.

- *Playtest:* do people go back into the Tower after losing to a great one? Is the Abbot fair without it?

## January 1: longer lives (Ofek)
So that the last stage of a life is seen too, bodies live to **70 on average** (it was 57), and start at **28** (also 28 before, but with more of them past 30).

| World | Die at | Before |
| --- | --- | --- |
| Kharn Ash | 57 to 67 | 35 to 47 |
| Vhal Marrow | 58 to 69 | 36 to 49 |
| Gallow Reach | 61 to 75 | 43 to 59 |
| Oruth | 63 to 79 | 49 to 66 |
| Sepulchra | 66 to 82 | 58 to 77 |
| Ysmere | 67 to 84 | 60 to 79 |
| Celestine Rot | 69 to 87 | 63 to 84 |

- **Every world can reach 60** now, so the worlds are nearer to each other than they were. Their order did not change, and the life icon is judged against the new ages (`lifeLevel`).
- **A body for sale is 20 to 30** (`YOUNG`), and 15 in 100 are past 40 (`OLDER`, it was 25 in 100). The opening's bodies die at 70 (it was 54).
- **The average price stays** (about 180): a body has about 42 years left and not 30, so what is taken off the price went from 325 to 387. What a year of life costs did not change.
- **This goes back on "Bodies live about a fifth shorter" of December 30**: a strong player goes through fewer bodies.
- **Measured by a bot** (fast games, 90 to 150 a cell, so a few points are chance). In brackets, before:

  | | Won, no Tower | Won, with | Games where a body reached 60, no Tower | with |
  |---|---|---|---|---|
  | Weak | 36% (43) | 49% (53) | 34% (24) | 39% (22) |
  | Middling | 68% (76) | 96% (89) | 60% (19) | 74% (18) |
  | Good | 100% (96) | 100% (99) | 71% (37) | 90% (38) |

- *Playtest:* most bodies still die in a fight long before 60. Is the last stage seen often enough?

## January 2: how a fight looks and sounds (Ofek)
Nothing here changes difficulty, damage, prices or timing.
- **Full screen shows as much of the fight as a window does** (`WIDE` and `lens` in `js/engine/render.js`; Omer's card of December 31). A browser window is wider for its height than the
  full screen, so full screen used to cut about 13% off the width of the field (14.5 in place of 16.7 steps on a 16:9 screen), and foes at the edges with it. Now the width is the same in both: bodies keep their size,
  and full screen adds sky and floor. Close-ups, the crypt and the town are framed as before.
- **A great one's bar keeps a pale mark of what it just lost**, which drains after half a second, like the body's own bar.
- **A fight's song builds up with its waves** (`riseMusic` and `RISE` in `js/engine/audio.js`): the first wave is softer and less bright, every wave opens it more, and the last one plays it as loud and full as before.
  It is never louder than it was. A fight of one wave, the opening, the practice yards and the great ones' own songs play in full from the start.
- *Playtest:* is the build-up noticed, and is the first wave too quiet?

## January 2: every foe strikes in its own way, and a quicker Grasp (Yuval)
- **Grasp lifts in 0.2 s** (it took 0.4 s or more). Before, a grip began after 0.17 s, but the body stayed on the floor until the mouse moved, and a press that slid more than 14 px never became a grip at all.
  Now a hand that rests on a foe grips it after 0.12 s, the body leaves the floor by itself and is up at 0.2 s, and a press that slid a little and then stopped on the foe (`slid`, `stop`) is a grip too.
  A hand that is already moving still has 0.16 s to become a drawing, and so has the second click of Boil: *Grasp only when it is meant* (December 30) holds as before. Numbers: `LIFT` in `js/battle/input.js`.
- **Seven new tricks** for the foes met most (`own` in `ENEMIES`, `SKILL` in `js/battle/foes.js`; the tables of the three peoples say what each does). Those who had only something to throw while they waited now have a trick
  for when they stand in front, and the Helmsman no longer shares one with the Gatekeeper. A foe's first trick comes sooner, since most of them die young.
- **Every foe on foot has a plain blow of its own** (`BLOW` in `js/battle/motion.js`), some with a sound of their own: the Beetle tosses its horn, the Boatswain shuts his claw, the Seraph turns and the wing comes round. Only the look: every blow lands when it did.
- **Measured** in the same 24 fights of each land with nobody at the mouse: about 5.4 tricks in a fight instead of 3.2, and the body loses about as much as before (the tricks of the strongest were made 10 to 15% weaker for it).
- *Playtest:* is it told at a glance who does what, and is anything caught by a drawing that was not meant as a grip?

## January 2: the souls and the board agree (Omer's card, Yuval's go-ahead)
The hand closed on +150 and the board then said +350, with no word about the difference. Nothing was miscounted: the hand counts only what the dead were worth,
and the board showed one sum of everything. Now it shows what the sum is made of (`sums` in `js/ui/results.js`).
- The fire's row opens on the number the hand closed on, and the rest is added to it in sight. A line under it stays: "26 souls, +121 job, −40 for 4 years of life". The bet, Last Meal and Second Chance are named there too, when there are any.
  After a bet that was won the row opens with everything but the bet, which its own drops bring in.
- **The body's upkeep** (about 10 essence a year, taken when a job is won) was never shown anywhere. It is on that line now. The amount did not change.
- **In the Tower** the pot opens on the hand's number too, and the floor's prize is added to it.
- No price, pay or reward was changed.

## Open questions and playtests
- **The 3-minute tutorial** (built on December 25, see [the opening for everyone](#the-opening-for-everyone-dec-25); still to be tested with three new players) - the next big goal: the whole first-run tutorial in 2 to 3 minutes, teaching only three things (you are the worm; grab a foe and fling it; win, get paid, the body ages). Everything else is taught the first time it appears. The plan may simplify mechanics: grab-and-fling as one verb, more forgiving gestures, cooldowns shown by the icon only. Decided (16.12): A + B + C (grab-and-fling as one verb, more forgiving gestures, cooldowns shown by the icon only); click-to-cast waits for a playtest; the saviour scene is cut to about 15 s (the full one moves to the menu); the whole town opens after the tutorial; Hurl is folded into Grasp. See [tutorial-3min-plan.md](tutorial-3min-plan.md).

- **The 3D update (the 2.5D remake of the in-game graphics)** - every body, weapon, prop and boss is rebuilt as a sculpted 3D model with dismemberment, in front of the painted backdrops, and this is now the game's look (December 16). Every enemy kind (militia, archer, zealot, ghoul, Templar, brute, the four bug-men) and all four bosses are sculpted; kegs and boulders too. The town painting is rebuilt as a 3D hamlet whose buildings are the click targets. Shadows, bloom, a colour grade and a closer battle camera. Painted portraits stay on cards and menus; every bought weapon and armour piece shows on the 3D host. `?look=classic` brings back the old look. See [25d-remake-plan.md](25d-remake-plan.md).

- **Training scene content per spell** - which foes and setup each spell's scene uses to show its effect
  on different enemies.
- **Boon list and thresholds** - which gifts are offered and how often. The tithe it replaces fires every 40 favour
  for +70 essence (`addSat` in `js/game/game.js`, `RULES` in `js/game/data.js`).
- **The grand plan** - what the Lord is building, and how each Decree hints at it.
- **Gear in battle** - every piece is unique and should show on the host. With frame-by-frame art, that means each
  piece needs drawing in every pose. *(Under discussion.)*
- **Character art** - painting the sheets in [host-art-spec.md](host-art-spec.md). Until they exist, the game falls
  back to the current puppet.
- **Playtest: readiness colours** - watch whether players around mission 4 still pick red missions and die, and
  whether the colour matches how hard the fight felt.
- **Advanced tutorial** - what else belongs in it besides "only heavies drop heavies" (it plays
  right after Ground is learned).
- **Contract tuning** - how many cards to offer (proposal: 3), stake and payout per difficulty, and whether
  rewards are essence, favour or both.
- **Market items** - how the Smith's special effects (anti-aging,
  thorns, lifesteal, cleave) map onto items or potions, and how many items are on sale at once.
- **Playtest: gear lost on host death** - watch whether players stop buying gear late in a host's life, or
  whether they use a well-equipped host to take Hard missions as intended.
