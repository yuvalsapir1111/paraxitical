# HOSTBOUND: the tutorial, rebuilt

A step-by-step plan to replace the current first-run teaching with one built on the research in
[tutorial-research.md](tutorial-research.md). Nothing here is built yet. When it is, move each part into
[game-design.md](game-design.md) and tick it off.

> **16.12:** the first-run parts of this plan are being replaced by [tutorial-3min-plan.md](tutorial-3min-plan.md) (the whole tutorial in 2 to 3 minutes). Parts D-G (later spells, unlocks, run 2) still apply.

## The one rule

**A lesson never ends until the player has done the thing themselves and could see they caused it.**

Every playtest failure so far came from the game *showing* something when the player needed to *do* it:
- the host attacking, read as "I am attacking";
- a hand drawing a shape, read as "the game is doing it";
- a powerful opening, read as "this is the game".

Four supporting rules:
1. **One new idea at a time**, at the moment it is needed, then a real use of it straight away.
2. **Two words on screen**, never a paragraph. Pictures and motion carry the rest.
3. **The player's stroke drives the lesson.** Slow time, wait, continue on success. No timers that move on without them.
4. **Spread it out.** The first run teaches four verbs. Everything else is taught the first time it appears, in any run.

## What success looks like (targets for playtests)

| Check | Target |
|---|---|
| After the first fight, "What do you control, and what happens by itself?" | 8 of 8 testers answer correctly without help |
| "Was the opening the real game?" | 8 of 8 say no |
| "How do you cast a spell?" | 8 of 8 can say and show it |
| Time from the first lesson prompt to the first successful Grasp | Under 20 seconds median |
| Share of Grasps made with no hint showing, in fight 2 | Over 80% |
| Clicks on foes that form no gesture, in fight 1 | Falls to near zero after the lesson |
| Players who reach the third return to town | 90% |

---

## Part A: remove or replace

| Current piece | Decision | Why |
|---|---|---|
| The three cards before the first fight (body / worm / copy) | **Remove.** Each idea becomes a playable beat in the first fight (Part C). | Text that isn't used straight away is forgotten. |
| The green hand ghost (`tutorialHint`, `gestureSVG` demo) | **Replace** with the trace ghost (Part B1). | Pointing hands make people follow, not learn. |
| "Once per profile" hint rule | **Replace** with "show until done, re-show on struggle" (Part B2). | Core gestures may need a second showing. |
| HOW TO PLAY and KILL 3 BOSSES cards after the story | **Move.** The goal is shown on the first payout as a picture: the Lord's track with one stone lit. | The goal matters after the first win, not before the first fight. |
| TIME IS THE PRICE card | **Replace** with the years tick on the first payout (Part C, step 7). | Felt, not read. |
| The long Lord speech after the opening (4 lines) | **Cut to 2 lines.** | The story stays; the reading drops. |
| Practice yards with a 3-cast goal | **Keep**, rebuilt on the trace lesson. "Later" stays. | They work; they need the new teaching inside. |
| Advanced yard (heavy into heavy) | **Keep.** | Already one idea, already playable. |
| Building-by-building unlock (`TUT_OPEN`) | **Keep the order**, change how each one is introduced (Part D). | The pacing is right; the cards are not. |
| Unlock popups (parasites, Ground) | **Keep**, shorten to name + one verb, and add a first use (Part E). | Popups explain; use teaches. |

---

## Part B: new systems to build first (the toolkit)

Everything in Parts C–F uses these, so build them first.

### B1. The trace lesson (`TraceLesson`)
A reusable step that teaches one gesture on one foe and waits for the player's stroke.
1. **Pick the target**: the nearest suitable foe (light for Grasp, heavy for Ground, and so on).
2. **Slow time** to 15% over 0.3 s. The host freezes mid-swing; foes drift. Music ducks.
3. **Draw the ghost over the target**:
   - a dotted path in pale gold (a colour the player's green trail never uses);
   - a start dot that pulses, and an arrowhead at the end;
   - for "hold" gestures, a ring that fills while held.
   - It loops, drawing itself in about 1.2 s.
4. **Two words** above it: "TRACE IT", or the spell's verb (HOLD, FLICK, SWIPE DOWN, CIRCLE).
5. **Wait.** Nothing advances on a timer.
6. **On a stroke:**
   - **Recognised:** snap the player's trail into the clean glyph, burst, return to full speed, play the spell big. Show the spell's name in the spell's own colour.
   - **Near miss:** keep the player's stroke on screen beside the ghost for 1 s, plus a two-word fix ("CLOSE THE LOOP", "LONGER", "STRAIGHT DOWN").
   - **Clicked or did nothing useful:** a grey fizzle and a short "the body swings by itself — you DRAW" line, shown once per profile.
7. **Then ask for it once more with no ghost.** Time still slows, the words read "AGAIN", and the ghost only returns if the player stalls for 4 s. The lesson is done when the unprompted cast lands.

Done when: one data-driven function, used by the first fight, the yards and first-time-in-fight teaching.

### B2. Struggle hints, replacing profile-once tips
- The trace ghost returns in a normal fight when **either**:
  - a known gesture failed twice in a row on a foe, **or**
  - the player has not cast at all for 8 s while foes are near.
- It shows only for gestures with fewer than 5 unprompted casts on this profile.
- It disappears the moment the stroke starts.
- Track each gesture's counts in `meta.gestures[id] = { prompted, unprompted, fails }`.

### B3. "That's you" vs "that's the body"
- **The cursor becomes the worm**: a small glowing green worm sprite that wriggles and leaves the trail. The system cursor is hidden in battle.
- **Host attacks** use bone and steel colours, a thud sound and white damage numbers.
- **Worm spells** use green fire, a wet hiss and green numbers with the spell icon.
- **Clicking on a foe** never looks like an attack: the worm twitches, the stroke fizzles grey, the host does not react.

### B4. Fairer recognition
- Use several templates per gesture and ignore drawing speed. Accept looser strokes in the first run (a looser threshold while `run.tutorial`).
- **Circle vs spiral**: separate them by the number of turns (spiral needs 1.5 or more). If the two scores are close, show the near-miss hint instead of guessing.
- Log every stroke's best match and score for the telemetry in B6.

### B5. The gesture book
- Hold **Tab** (or tap the spell bar) in a fight to see every known spell as a looping ghost over a sample foe. Time slows while it is open.
- The same page opens from the Cathedral.
- It is a reference only; it never does the teaching.

### B6. Local telemetry (for playtests)
- Log events to `localStorage`: lesson start and finish, time to first success, prompted and unprompted casts, fails, near misses, circle/spiral confusions, empty clicks on foes, hint re-shows, book opens, the town step reached, and deaths.
- A hidden **Export log** button (dev menu, or Shift+L) copies the log as JSON, so a tester can paste it to you.

---

## Part C: the first ten minutes, beat by beat

### Step 0: Title
**New game** starts the story. **Continue** stays as it is.
Add **"I've played before"** under New Game. It skips Steps 1–3 and the yards, but keeps struggle hints on.

### Step 1: The story (about 40 s, skippable)
1. **Film bars** and the "THE STORY" label, as now.
2. **The ditch is overrun** for 8 s (was 10). The player has no input.
3. **The Lord's caster arrives** and casts 4 spells (drop one).
4. **The new part — the power loss, on screen.** The eye above the caster closes. The caster falls to a knee, and a small, weak green worm (you) is pulled out of his skull. It falls into the dying weak body.
   - Caption: "HIS WORM WAS GREAT. YOURS IS NOT. YET."
5. **NOW IT'S YOUR TURN** (as now).
6. **Two Lord lines**: "SERVE ME. GROW." and "FAIL ME, AND YOUR FIRE GOES OUT."

### Step 2: The first fight — "The Chapel" (playable, no town yet)
One small fight that holds the core lessons. Each beat waits for the player.

| Beat | What happens | On screen | Ends when |
|---|---|---|---|
| **2a. Hands off** | One heretic walks in. The host fights and kills it alone. The worm cursor is visible, but there is nothing to do. | "YOUR BODY FIGHTS ON ITS OWN" | The heretic dies (about 4 s) |
| **2b. You are the worm** | The cursor pulses. | "MOVE THE WORM" | The player moves the cursor across the screen |
| **2c. Grasp** | Two heretics walk in. A trace lesson (B1) runs for "hold on a foe". The lifted foe screams; its friend backs away. | "HOLD IT" | The first Grasp lands, then one unprompted Grasp |
| **2d. Drop** | The player is holding a foe. | "LIFT HIGH · LET GO" | A dropped foe hits the floor (a slam) |
| **2e. Rest** | The player grabs again too soon: the clock icon and "IT MUST REST". When ready: "NOW". | Cooldown dial on the spell icon | The next Grasp after the cooldown |
| **2f. Use it** | A small wave of 4. No prompts unless the player struggles (B2). | — | Wave cleared |

- There is no failure state: the host can't fall below 30% here.
- Payout screen: XP, and the Lord's track with the first notch ("3 GREAT ONES. KILL THEM.").

### Step 3: The hamlet, first return
- **Only the Mission Board and the Cathedral are lit.** Everything else is dark and silent (as `TUT_OPEN` does now).
- The arrow points at the **Cathedral**: "LEARN A GIFT".
- In the Cathedral, Hurl is the only affordable gift. Learning it starts the **Hurl yard** at once, built on B1: flick, then throw into a group. It ends after 2 unprompted throws.
- The arrow then points to the **Mission Board**.

### Step 4: Fights 2–3 (Easy / Medium posters)
- The first prop appears in fight 2.
- **The first time a keg is near a group**, slow time and show a trace lesson for "hold the keg, flick it". After that, kegs are just in the world.

### Step 5: Returns 2–3 (shops)
- **Weaponsmith (return 2), then Armourer (return 3)**, each introduced **by doing**: the arrow, then a BEST BUY that pays for itself.
- Buying closes the shop and shows the host wearing the piece. No card.
- **Aging is felt**: the first payout after a 4+ year job shows the portrait aging one notch, with "+4 YEARS" sliding over the hourglass.

### Step 6: Ground (around return 4)
1. **Ground** becomes affordable, and the Cathedral arrow points at it: "NOW YOU CAN LIFT THE BIG ONES".
2. Its yard:
   - Grasp a knight → "TOO HEAVY" (the player tries and fails on purpose);
   - a trace lesson for swipe-down;
   - the knight is smashed;
   - Grasp it again → success.
3. The **heavy-into-heavy yard** follows, as now.

### Step 7: Years, the goal, favour
- **Payouts tick the hourglass visibly**:
  - the number counts down;
  - the bar on the Lord's track fills toward the next Great One.
- The first time favour reaches a Great One: "A GREAT ONE CAN BE HUNTED", and the board shows its poster with a gold seal.
- If years ever fall below 60: a one-time Lord line, "TIME RUNS THIN, WORM."

### Step 8: Contracts, advisors, potions, leaving a body (returns 4–6)
- These open in the current order. Each gets a **first-use moment**, not a card:
  - **Contracts:** the first contract is free ("THE LORD STAKES THIS ONE") and very easy.
  - **Advisors:** the first question is free.
  - **Potions:** one free potion is placed in the bag.
  - **Leaving a body:** offered for the first time when the host is old ("THIS BODY IS FAILING. LEAVE IT?").
- One picture card **only** if the action can't be shown, for example "hints can lie" (advisors).

### Step 9: First death or first Great One
- **First death**: a short "DEATH TEACHES" screen.
  - What killed you, in one line.
  - The key spell you had for it, with its ghost.
  - Then the run summary.
- **First Great One killed**: the Lord's track lights a stone; "TWO MORE".

---

## Part D: later spells, in any run

- **First time a spell is owned and a fitting foe is on screen**, run one trace lesson (B1) in the fight itself, with slow time.
  (Changed December 28: no lesson and no slow time in a fight, only the path on a foe for 4 s, once. See docs/game-design.md.)
- **Order of difficulty** — taught one per fight, never two in the same fight:
  1. hold
  2. flick
  3. swipe down
  4. swipe up
  5. 5 clicks
  6. slash
  7. hold + shake
  8. circle
  9. zigzag
  10. spiral
- **Fitting foe**:
  - Sever: three in a line.
  - Vortex: a cluster.
  - Leech: the host below 60%.
  - Puppet: a brute.
- The Cathedral **Practice** button stays, for players who want the yard.

## Part E: unlocks

- **Parasite unlocked:** a short popup (name + its one change), then a **"Try it" button** that starts a 30-second yard with that parasite, so the player feels the difference.
- On the next run's parasite screen the new one is preselected and marked NEW (already built).
- **Spells, gear and boons** already follow this pattern (learn → yard, buy → wear, boon → choose).

## Part F: run 2 and later

- No story, no first-fight beats.
- **Struggle hints (B2) stay on** for every gesture below 5 unprompted casts.
- The gesture book (B5) is always there.
- If a profile hasn't played for 14+ days: one line on continue, "YOUR HANDS FORGET. HOLD TAB TO REMEMBER."

## Part G: difficulty gate (keep, refine)

- Hard jobs open after 3 medium wins and 3 upgrades (built).
- **Add**: the player has cast Grasp, Hurl and Ground unprompted at least once each this profile.
- Watch the first-hard-job win rate. If under 40%, raise the gate; if over 85%, lower it.

---

## Build order

| # | Milestone | Contents | Size |
|---|---|---|---|
| 1 | Toolkit core | B1 trace lesson, B3 worm cursor + split feedback, B6 telemetry | Large |
| 2 | First fight | Step 2 (beats 2a–2f), removing the 3 cards | Medium |
| 3 | Story | Step 1 power loss, Lord lines cut | Small |
| 4 | Hints | B2 struggle hints, `meta.gestures` | Small |
| 5 | Recognition | B4 templates, circle/spiral split, near-miss reasons | Medium |
| 6 | Yards | Hurl, Ground and the later-spell yards rebuilt on B1; Part D in-fight first casts | Medium |
| 7 | Town by doing | Steps 3, 5, 7, 8 (first-use moments, payout ticks, free first contract/advice/potion) | Medium |
| 8 | Book + returns | B5 gesture book, "I've played before", Part F | Small |
| 9 | Unlocks + gate | Part E "Try it" yard, Part G gesture check | Small |
| 10 | Playtest round | RITE rounds (below) | — |

After milestones 1–3, the core problem ("I thought I was attacking") can already be tested, so run a small playtest there before building the rest.

## Playtest protocol (RITE)

1. 5–8 players who have **never seen the game**, one at a time, thinking aloud. Don't help them.
2. Watch for:
   - clicks on foes in fight 1;
   - long stops;
   - "what do I do";
   - anything read aloud wrongly.
3. Straight after the first fight, ask the three questions in the targets table above.
4. Collect the exported telemetry log (B6).
5. Fix the top problem **between players**. Stop when 3 players in a row reach the third return with no new problem.
6. Then test the **A/B**: the trace ghost vs the old hand, measured by the share of unprompted casts in run 2.

## Open questions (for you)

1. **The worm cursor:** a tiny painted worm sprite (art ask) or a glowing drawn one (code only)?
2. **Story power loss:** do you want the worm-pulled-from-the-skull beat, or a different image of "his power is not yours"?
3. **"I've played before":** fine to offer on the title screen, or only after the first death?
4. **Slow time in real fights** for first-time spell lessons (Part D): OK, or only in yards?
