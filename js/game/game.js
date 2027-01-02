// PARAXITICAL — run logic: worlds, hosts, missions, wagers, aging, the Decree, unlocks, saves.
import { stat } from '../engine/stats.js';
import { MISSION_TIERS, SHADE, STRONG, HARDER, ATTRITION, TUNE, RULES, WORLDS, STAT_KEYS, mark, bodyPrice, stageOf, YOUNG, OLDER, NAMES_FIRST, NAMES_LAST, OMENS, ENEMIES, PEOPLE, foesOf, landAt, MISSION_TYPES, ZONES, SKIES, MISSION_TEXTS,
  BOSS_MISSION_TEXTS, BOSSES, SPELLS, THROW, TOME_SPELLS, PASSIVES, OLD_PASSIVES, UPGRADES, PARASITES, DECREES, tierPrice, SKILL_TREE, TOWER, RELICS, RELIC, GEAR, SELLERS, UPGRADE, STARTER_WEAPON, CONTRACT_STYLES, CONTRACT_KINDS, VOWS, ELITE, BOONS, CROWD } from './data.js';

const R = Math.random;
// readiness thresholds on Game.readiness().ratio: green at or above safe, amber at or above fight, else red
// (from the played-out fights, December 24: see the note on readiness() below)
export const READY = { safe: 2, fight: 0.7 };
const pick = (a) => a[Math.floor(R() * a.length)];
const randi = (a, b) => a + Math.floor(R() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const META_KEY = 'hostbound_meta_v1', RUN_KEY = 'hostbound_run_v1';

// what each kind of body tends toward, and the one thing anyone can see at a glance
const ARCH_STATS = {
  guard: { might: 3, vigor: 2, grace: -2 },
  pilgrim: { vigor: 3, might: -2 },
  ringer: { vigor: 2, grace: -2 },
  butcher: { might: 4, vigor: 1, grace: -2 },
  monk: { might: -2, grace: -1 },
  hunter: { grace: 4, vigor: 1 },
  widow: { might: -3 },
  squire: { grace: 2, might: 1, vigor: 1 },
  gravedigger: { vigor: 3, might: 1, grace: -1 },
  witch: { vigor: -2, might: -2 },
};
export class Game {
  constructor() {
    this.meta = this.loadMeta();
    this.run = null;
    this.host = null;
    this.world = WORLDS[0];
    this.ui = null;
    this.devAllSpells = false;
    this.devNoCd = false;
  }

  // ---------- meta (persists between runs) ----------
  loadMeta() {
    const def = { parasites: ['vermis'], decrees: ['bells'], runs: 0, wins: 0, tutorialDone: false, bestYear: 0, lastUnlocks: [], seenTips: {}, bossesSeen: [], trained: {}, tipCasts: {} };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(META_KEY) || '{}')); } catch (e) { return def; }
  }
  saveMeta() { localStorage.setItem(META_KEY, JSON.stringify(this.meta)); }
  saveRun() {
    if (!this.run) { localStorage.removeItem(RUN_KEY); return; }
    localStorage.setItem(RUN_KEY, JSON.stringify({ run: this.run, host: this.host, worldId: this.world?.id }));
  }
  // forget this player (Reset Memory on the title): the run, everything unlocked and learned. The page is loaded again
  // right after, so nothing may be written back on the way out. Graphics settings belong to the computer and stay
  forget() {
    this.saveRun = this.saveMeta = () => {};
    for (const k of [RUN_KEY, META_KEY, 'hostbound_log']) localStorage.removeItem(k);
  }
  hasSavedRun() { return !!localStorage.getItem(RUN_KEY); }
  loadRun() {
    try {
      const s = JSON.parse(localStorage.getItem(RUN_KEY));
      if (!s || !s.run || !s.run.spells) return false; // missing or from a much older version
      if (!s.host && !(s.run.missionsDone > 0 || s.run.hostsUsed > 0)) return false; // between two bodies is fine: the run goes on at the choice of the next
      this.run = s.run; this.host = s.host; this.world = WORLDS.find(w => w.id === s.worldId) || WORLDS[0];
      // what bodies had until December 29 and have no more: Luck, Will, the special traits (the plague among them) and the advisors' secrets
      for (const h of [this.host, ...(this.run.graveyard || [])]) if (h) for (const k of ['traits', 'revealedTraits', 'knowsFate', 'knowsPast', 'knowsAffinity', 'cured', 'fate']) delete h[k];
      if (this.run.tutorial && this.run.op !== 3) { this.run.tutorial = false; this.meta.tutorialDone = true; this.saveMeta(); } // saved in the middle of an older opening: everything is simply open
      // Hurl was a gift of its own until December 27: now it is Grasp's Throw path, with every level that was bought
      if ('hurl' in this.run.spells) { this.run.throwLv = Math.max(this.run.throwLv || 0, this.run.spells.hurl || 0); delete this.run.spells.hurl; }
      const P = this.run.passives = this.run.passives || {}; // the always-on powers under their old names (December 28)
      for (const [was, now] of Object.entries(OLD_PASSIVES)) if (was in P) { P[now] = Math.min(PASSIVES[now].max, (P[now] || 0) + P[was]); delete P[was]; }
      this.giveYears();
      if (this.run.mediumWins == null) this.run.hardOpen = true; // a run saved before hard jobs were gated keeps them
      if (this.run.decreeStep > 0 && this.run.jobsSinceBoss == null) { // saved before the jobs between great ones were counted: count them in the chronicle
        const L = this.run.log || [], i = L.findIndex(l => l.text.startsWith('Decree fulfilled'));
        this.run.jobsSinceBoss = Math.max(0, (i < 0 ? L : L.slice(0, i)).filter(l => / won "/.test(l.text)).length - 1); // (one of them is the great one's own)
      }
      return true;
    } catch (e) { return false; }
  }
  clearRun() { this.run = null; this.host = null; localStorage.removeItem(RUN_KEY); }

  // ---------- run ----------
  // forget what the opening has already shown, so playing it again shows all of it (lessons, yards, cards)
  resetTutorial() {
    const m = this.meta;
    m.seenTips = {}; m.trained = {}; m.tipCasts = {}; m.gestures = {}; m.skipLessons = false;
    this.saveMeta();
  }
  // tutorial: the run begins with the opening (js/tutorial/opening.js), already inside a body, with almost no essence.
  // The worm itself is as weak as in any other run: it can grab, and nothing else
  newRun(parasite = 'vermis', decreeId = 'bells', tutorial = true) {
    const first = !!tutorial;
    this.run = {
      parasite, decreeId, decreeStep: 0,
      year: 0, le: first ? Game.OPENING.le : TUNE.startLE, sat: 0, satPeak: 0, titheMark: 0, boonMark: 0, boonsPending: 0, boonsTaken: 0,
      xp: first ? 0 : this.beatOne() ? 160 : 15, xpTotal: 0, // whoever has killed a great one before starts with a real first gift: Ground or Blink (December 30, Yuval)
      throwLv: 0, // Grasp's Throw path (THROW in data.js)
      spells: { grasp: 1 }, // the worm wakes able to grab; every other gift is learned in the Cathedral with XP
      passives: {},
      missionsDone: 0, hostsUsed: 0, tutorial: first, op: first ? 3 : 0, mediumWins: 0, upgradesBought: 0, hardOpen: false,
      stats: Game.freshStats(),
      log: [],
      tomesFound: 0,
    };
    this.host = null;
    if (first) this.possess(this.openingBody());
    this.saveRun();
    return this.run;
  }
  static freshStats() { return { rends: 0, puppets: 0, kills: 0, wagerProfit: 0, fastWin: false, oldAge: 0, bosses: 0, hosts: [], topCombo: 0, topKills: 0, fell: [] }; } // (the last three, for the victory screen: js/ui/victory.js; fell: the year each great one died)
  best(st) { const s = this.run.stats; s.topCombo = Math.max(s.topCombo || 0, st.maxCombo || 0); s.topKills = Math.max(s.topKills || 0, st.kills || 0); }
  get decree() { return DECREES.find(d => d.id === this.run.decreeId) || DECREES[0]; }
  parasiteMods() { return PARASITES[this.run?.parasite || 'vermis'].mods || {}; }
  count(ev, props) { stat(ev, props); } // for the team's numbers (js/engine/stats.js)
  log(text) { this.run.log.unshift({ year: Math.floor(this.run.year), text }); if (this.run.log.length > 60) this.run.log.pop(); }

  // Learning curve gates.
  gate(what) {
    const r = this.run;
    if (r.tutorial) return false; // no bets and no great ones in the opening
    // contracts come after a few plain fights, one kind at a time: a Request, then the hard one and the vow (December 24)
    const at = { wager: 0, sacrifice: 2, covenant: 4 }[what];
    return at == null || r.missionsDone >= TUNE.contractsAt + at;
  }

  // ---------- worlds ----------
  offerWorlds() { return shuffle(WORLDS).slice(0, 3).map(w => ({ id: w.id, cost: this.roughPrice(w) })); }
  // what a body of this world costs on average (17: the three numbers of an average body together, before what the world is better or worse at)
  roughPrice(w) {
    const life = (w.life[0] + w.life[1]) / 2, points = 17 + Object.values(w.like).reduce((a, n) => a + n, 0) / 2, last = life - OLDER.left;
    const price = (age) => bodyPrice(points, life - age, age), young = price((YOUNG.from + YOUNG.to) / 2), old = last >= 40 ? OLDER.share : 0;
    return Math.round((young * (1 - old) + (old && price((40 + last) / 2) * old)) / 10) * 10;
  }

  // ---------- host candidates ----------
  makeCandidates(offer) {
    const w = WORLDS.find(x => x.id === offer.id);
    const out = [];
    const archetypes = shuffle(['guard', 'pilgrim', 'ringer', 'butcher', 'monk', 'hunter', 'widow', 'squire', 'gravedigger', 'witch']);
    for (let i = 0; i < 3; i++) {
      const stats = {};
      const arche = archetypes[i], tend = ARCH_STATS[arche] || {};
      // (6 to 13 until December 29: the one more is what the special traits were worth to a body on average)
      for (const k of STAT_KEYS) stats[k] = clamp(randi(7, 14) + (tend[k] || 0) + (w.like[k] ? w.like[k] + randi(-1, 1) : 0), 3, 20);
      const lifespan = randi(w.life[0], w.life[1]);
      const old = lifespan - OLDER.left >= 40 && Math.random() < OLDER.share;
      const age = old ? randi(40, lifespan - OLDER.left) : randi(YOUNG.from, YOUNG.to);
      const cost = bodyPrice(STAT_KEYS.reduce((a, k) => a + mark(stats[k]), 0), lifespan - age, age);
      const types = Object.keys(MISSION_TYPES);
      const best = pick(types); let worst = pick(types); while (worst === best) worst = pick(types);

      out.push({
        name: pick(NAMES_FIRST) + ' ' + pick(NAMES_LAST),
        title: { guard: 'The Guard', pilgrim: 'The Pilgrim', ringer: 'The Bell-Ringer', butcher: 'The Butcher', monk: 'The Monk', hunter: 'The Hunter', widow: 'The Widow', squire: 'The Squire', gravedigger: 'The Gravedigger', witch: 'The Hedge-Witch' }[arche],
        archetype: arche,
        worldId: w.id, age, startAge: age, lifespan, stats, cost,
        omen: pick(OMENS),
        affinity: { best, worst },
        plunder: 0, upgrades: {}, look: randi(0, 63), weapon: pick(['sword', 'axe', 'sword', 'spear']),
        missions: 0, kills: 0, possessedYear: 0,
        past: makePast(arche, w),
      });
    }
    // the Eye Swarm's sight finds stronger bodies, at no extra price (every stat is shown, so there is nothing left to reveal)
    const sight = this.parasiteMods().bodyMight || 0;
    for (const h of out) { h.stats.might = Math.min(20, h.stats.might + sight); this.giveYears(h); }
    return out;
  }

  // ---------- the opening's bodies and its pay (js/tutorial/opening.js) ----------
  // The purse starts almost empty. The fire of the second fight fills it with just enough for one weapon and the run after it:
  // what is left then is what a run has left after its first body (startLE less a good body's price)
  static OPENING = { le: 60, world: 'gallow', weapon: 'cleaver', armour: 'gambeson', potion: 'bloodCup', pay: TUNE.startLE - 250 + GEAR.cleaver.cost - 60, gift: 'ground' };
  // the opening is over: year 0, no favour, nothing counted. What stays is the body, its weapon and what is left in the purse
  beginRun() {
    const r = this.run, h = this.host;
    Object.assign(r, { year: 0, sat: 0, satPeak: 0, titheMark: 0, boonMark: 0, boonsPending: 0, boonsTaken: 0, xp: 0, xpTotal: 0,
      missionsDone: 0, hostsUsed: 1, mediumWins: 0, upgradesBought: 0, hardOpen: false, stats: Game.freshStats(), log: [], tomesFound: 0 });
    if (h) { Object.assign(h, { age: h.startAge, possessedYear: 0, missions: 0, kills: 0 }); this.log(`Possessed ${h.name}, ${h.title.toLowerCase()} of ${this.world.name}, aged ${h.age}.`); }
  }
  scriptedBody(archetype, o) {
    const c = this.makeCandidates({ id: Game.OPENING.world, cost: 100 })[0], w = WORLDS.find(x => x.id === c.worldId);
    const title = { guard: 'The Guard', butcher: 'The Butcher', squire: 'The Squire', gravedigger: 'The Gravedigger' }[archetype];
    Object.assign(c, { archetype, title, past: makePast(archetype, w), startAge: o.age, first: true }, o);
    c.stats = { might: 10, vigor: 10, grace: 9, ...o.stats };
    return c;
  }
  // the opening's first body: the swarm breaks it for good. No foe of the opening wears anything like its wide hat
  openingBody() { return this.scriptedBody('gravedigger', { age: 20, lifespan: 70, cost: 0, stats: { might: 15, vigor: 16 } }); }
  // the three the mage throws down in its place: the player takes one, and the real run begins with it (js/tutorial/giant.js). As young as the
  // first, and each worth the same as it was (blows x health within 3%): what one has more of, it has less of something else
  newBodies() {
    return [['butcher', { might: 17, vigor: 14 }, 'axe'], ['guard', { might: 13, vigor: 18 }, 'sword'], ['squire', { might: 13, vigor: 15, grace: 13 }, 'spear']]
      .map(([kind, stats, weapon]) => { const c = this.scriptedBody(kind, { age: 20, lifespan: 70, cost: 0, stats, weapon }); this.gearOf(c); return c; });
  }

  // Last chance (December 18 playtest: a player was stuck with too little essence for any body): when no body on offer is
  // fully affordable, the worm may give everything it has for one whose price it can at least half pay.
  lastChance(cand, cands) {
    const le = this.run.le;
    return le < cand.cost && le >= Math.ceil(cand.cost * 0.5) && !(cands || []).some(c => le >= c.cost);
  }
  possess(cand, cands) {
    if (this.run.le < cand.cost && !this.lastChance(cand, cands)) return false;
    this.run.le = Math.max(0, this.run.le - cand.cost);
    this.host = cand;
    this.giveYears(); this.host.possessedYear = this.run.year;
    this.host.hp = null;
    this.world = WORLDS.find(w => w.id === cand.worldId);
    this.run.hostsUsed++;
    this.log(`Possessed ${cand.name}, ${cand.title.toLowerCase()} of ${this.world.name}, aged ${cand.age}.`);
    this.count('body_taken', { body: cand.archetype, cost: cand.cost, age: cand.age, world: cand.worldId, purse_left: this.run.le, number: this.run.hostsUsed, after_death: this.run.hostsUsed > 1 });
    this.saveRun();
    return true;
  }

  // ---------- effective host numbers ----------
  // the stage of its life (STAGES in data.js). What age takes away is halved by a bone splint, and eased by gear; what the prime gives is not
  ageMul(h = this.host) {
    const m = stageOf(h.age).mul; if (m >= 1) return m;
    return 1 - (1 - m) * (h.upgrades?.splint ? 0.5 : 1) * (1 - Math.min(0.5, this.gearStat('ageSlow', h)));
  }
  hostEffective(h = this.host) {
    const s = h.stats, up = h.upgrades, mods = this.parasiteMods();
    const am = this.ageMul(h);
    const hs = mods.hostStats || 1;
    const might = s.might * hs, vigor = s.vigor * hs, grace = s.grace * (0.5 + am * 0.5) * hs;
    const gs = (k) => this.gearStat(k, h); // what the host is wearing (and drank), see GEAR in data.js
    let dmg = am * (7 + might * 1.25) * // (the stage counts on the whole of both, so that the percent written on it is what the body really gains or loses)
      (1 + 0.15 * (up.blade || 0) + gs('dmg')) * (mods.melee || 1);
    const arms = 1 + PASSIVES.strongArms.each * this.passive('strongArms'); dmg *= arms;
    let hpMax = am * (55 + vigor * 8.5) * (1 + 0.15 * (up.mail || 0) + gs('hp')) * (1 + PASSIVES.toughBody.each * this.passive('toughBody')) * (mods.hostHp || 1);
    if (this.run.relics?.includes("ashHeart")) hpMax *= 1.15;
    let atkSpeed = (0.75 + grace * 0.035) * Math.max(0.3, 1 + 0.15 * (up.draught || 0) + gs('atk')) * (mods.haste || 1);
    const move = (2.6 + grace * 0.12) * (mods.haste ? 1.3 : 1) * Math.max(0.5, 1 + gs('move'));
    const dmgTaken = Math.max(0.4, 1 - 0.1 * (up.scar || 0) - gs('guard'));
    return {
      thorns: 0.25 * (up.thorns || 0) + gs('thorns'), lifesteal: 0.05 * (up.cup || 0) + gs('lifesteal'), ward: Math.min(0.5, gs('ward')), bane: gs('bane'),
      dmg, dmgBoost: (1 + 0.15 * (up.blade || 0) + gs('dmg')) * arms, hpMax: Math.round(hpMax), atkSpeed, move, range: 1.7 + gs('reach'), crit: 0.12 * hs + (this.run.relics?.includes('rivalEye') ? 0.08 : 0) + gs('crit'), cleave: Math.max(1, 1 + Math.floor(might * am / 9) + (up.banner || 0) + gs('cleave')),
      sunder: gs('sunder') > 0, gift: gs('gift'), drag: gs('drag'), shield: GEAR[this.gearOf(h).shield] || null,
      dmgTaken, cdMul: (h.archetype === "monk" ? 0.75 : 1) * (1 - PASSIVES.quickSpells.each * this.passive('quickSpells')) * (1 - Math.min(0.5, gs('quick'))) * (this.hasRelic('mothWing') ? 1 - RELIC.mothWing : 1),
      ...Object.fromEntries(['down', 'nail', 'feed', 'haste', 'peal'].map(k => [k, gs(k)])), hurl: (1 + gs('hurl')) * (this.hasRelic('gallowsHand') ? 1 + RELIC.gallowsHand : 1),
    };
  }

  hasRelic(k) { return !!this.run.relics?.includes(k); }
  upkeepPerYear() {
    const h = this.host;
    let u = TUNE.upkeep * (h.first ? 0.8 : 1) * (this.parasiteMods().upkeep || 1); // (the bodies of the opening cost less to keep, as they always did)
    if (h.age / h.lifespan > 0.62) u *= 1.4;
    return u;
  }
  agingMul() {
    let k = TUNE.aging * (this.parasiteMods().aging || 1);
    if (this.run.relics?.includes('saintBone')) k *= 0.85;
    return k * (1 + this.gearStat('ages')); // (the Black Candle)
  }

  // ---------- missions ----------
  // how strong the worm has grown: missions keep pace, so no tier stays safe forever. Only the worm counts: before
  // December 22 the body's gear counted too, so 1000 essence of gear made every job as much harder as five new gifts did
  power() {
    const r = this.run;
    const spells = [...Object.values(r.spells), r.throwLv || 0].reduce((a, t) => a + (t > 0 ? 1 + (t - 1) * 0.5 : 0), 0);
    const passives = Object.values(r.passives).reduce((a, n) => a + n, 0);
    return Math.max(0, spells - 1) * 0.4 + passives * 0.12;
  }
  // the worm's level: every gift learned and every tier and passive rank bought (a new run is 1: Grasp alone)
  wormLevel() {
    const r = this.run;
    return [...Object.values(r.spells || {}), r.throwLv || 0].reduce((a, t) => a + Math.max(0, t || 0), 0) + Object.values(r.passives || {}).reduce((a, n) => a + (n || 0), 0);
  }
  // heavy foes grow with the worm: a young worm meets them softer, with thinner
  // armour, and never more than one a wave. 0 = a new worm, 1 = level 5 and up (December 22 playtest: armoured foes
  // were nearly unkillable before level 3 to 5, and two in a wave meant death)
  heavyK() { return clamp((this.wormLevel() - 1) / 4, 0, 1); }
  static heavyScale(k) { return { hp: 0.6 + 0.4 * k, armor: 0.35 + 0.65 * k, dmg: 0.8 + 0.2 * k }; }

  // ---------- readiness: how dangerous a mission is for THIS host ----------
  // A duel on paper: how much health the mission costs. Two fighters share the killing, and they add up: the body's own
  // blows (stats, age, gear) and the worm's gifts, whose damage has nothing to do with the body. The gifts also hold foes
  // off, so fewer blows land. (Before December 22 the gifts only multiplied the body's blows: a strong worm in a weak
  // body was shown far more danger than there was.) The numbers were fitted again on December 24, after the box arena
  // arrived, to about 2000 fights the game played out by itself with an ordinary player's hand (a gift about every second
  // when one is ready, one blow in four dodged; the dodge is gone since, and TUNE.blows takes the same quarter off every blow). Enemy numbers mirror Battle.enemyStats / spawnBoss.
  // ratio = 1 / the share of max health lost at the worst point: under 1 the host should die.
  // what each gift is worth in those fights: Vortex and Sever, which take a whole crowd at once, carry a strong worm
  static GIFT_DPS = { grasp: 9.5, throw: 4, ground: 2.2, leech: 5.5, rend: 2, vortex: 24, smite: 7, sever: 15.5, boil: 5.5, puppet: 7, blink: 1 }; // (Blink hardly hurts anybody)
  // what the worm itself brings to a fight: damage a second, and the share of blows its grip lets through
  wormForce(e = this.hostEffective()) {
    const r = this.run, own = [...Object.entries(r.spells), ['throw', r.throwLv || 0]].filter(([, t]) => t > 0);
    const mul = (this.parasiteMods().spellDmg || 1) * (this.host?.archetype === 'witch' ? 1.25 : 1) * (r.relics?.includes('bellShard') ? 1.15 : 1) * (1 + (e.gift || 0));
    const force = own.reduce((a, [g, t]) => a + (Game.GIFT_DPS[g] || 4) * (1 + (t - 1) * 0.3) * (g === 'grasp' || g === 'throw' ? e.hurl : g === 'ground' ? 1 + e.nail / 2 : 1), 0) * (e.haste ? 1.15 : 1); // (a death every five or six seconds takes about a seventh off the waits)
    return { dps: force * mul / e.cdMul, through: 1 / (1 + 0.072 * force) };
  }
  // how many foes strike at a time (CROWD): fewer in the opening and in the first jobs of a run
  strikers() { const r = this.run; return r.tutorial || r.missionsDone < CROWD.youngJobs ? CROWD.young : CROWD.strikers; }
  // may foes do anything but strike (SKILL in js/battle/foes.js)? Not in the opening, and in a first run not in its first fights
  foesTricky() { const r = this.run; return !r.tutorial && (!r.slow || r.missionsDone >= 3); }
  readiness(m) {
    const r = this.run, e = this.hostEffective(), worm = this.wormForce(e);
    const dps = 0.93 * e.dmg * e.atkSpeed * (1 + (e.cleave - 1) * 0.25) * (1 + e.crit) + worm.dps;
    const yearF = 1 + r.year / RULES.runYears * 1.3, diffF = 0.9 + m.difficulty * 0.15;
    const k = TUNE.difficulty * TUNE.enemyStats * yearF * diffF;
    const H = Game.heavyScale(this.heavyK());
    const foe = (t) => { const d = ENEMIES[t], hv = d.weight === 'heavy'; return { far: d.ranged || d.flying, hp: d.hp * k * (m.hpMul || 1) * (hv ? H.hp : 1) / (1 - (d.armor || 0) * (hv ? H.armor : 1) * (e.sunder ? 0 : 0.5)), blow: d.dmg * (0.8 + 0.35 * k) * (m.dmgMul || 1) * (hv ? H.dmg : 1), dps: d.dmg * (0.8 + 0.35 * k) * (m.dmgMul || 1) * (hv ? H.dmg : 1) / d.cd }; };
    const waves = m.waves.map(w => w.map(foe)), sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
    if (m.elite) { const f = foe(m.elite); waves[Math.max(0, m.waves.length - 1)]?.push({ far: f.far, hp: f.hp * ELITE.hpMul, blow: f.blow * ELITE.dmgMul, dps: f.dps * ELITE.dmgMul }); }
    const dodge = this.host.archetype === 'hunter' ? 0.75 : 1;
    const taken = 1.13 * TUNE.blows / 0.75 * e.dmgTaken * (1 - Math.min(0.5, (e.lifesteal + e.feed) * 3)) * dodge * worm.through / Math.max(0.1, dps) / e.hpMax;
    // wounds carry over between waves, so the whole mission adds up; on a job of attrition the worm's kills close some
    const mend = m.attrition ? ATTRITION.mend * 0.19 * worm.dps / dps : 0;
    let lost = 0, peak = 0; const S3 = this.strikers(), crowd = S3 > 2 ? 2.7 : this.foesTricky() ? 2.35 : 2;
    // a shield takes whole blows away: one when the wave begins, and one more each time it is up again (js/battle/shield.js)
    const S = e.shield?.stats.block ? e.shield : null, shots = e.shield?.stats.mirror ? 0.4 : 1, stopped = (blow, hp, k = 1) => (S ? (1 + (S.every ? hp / Math.max(0.1, dps) / S.every : 0)) * blow * k * TUNE.blows * e.dmgTaken * worm.through / e.hpMax : 0);
    const fight = (incoming, hp, kills, blow, k) => { const raw = incoming * hp * taken; lost = Math.max(0, lost + Math.max(raw * 0.55, raw - stopped(blow, hp, k)) - mend * kills); peak = Math.max(peak, lost); };
    for (const w of waves) {
      if (!w.length) continue;
      // two or three foes strike at a time (CROWD) while the others wait, and some throw (in played-out fights the third counts for 0.7, and a second row that throws for a third of a foe); bows and flyers keep shooting over them
      const near = w.filter(f => !f.far), n = near.length;
      const blows = n ? 0.34 * CROWD.blows / 1.15 * sum(near, f => f.dps) / n * (n > 2 ? crowd : n) * Math.pow(Math.max(1, n / S3), 0.27) : 0;
      fight(blows + 0.05 * shots * sum(w.filter(f => f.far), f => f.dps), sum(w, f => f.hp), w.length, sum(w, f => f.blow) / w.length);
    }
    if (m.boss && BOSSES[m.boss]) { // a great one shrugs off most gifts and never waits its turn: its health counts many times over
      const d = BOSSES[m.boss], kb = TUNE.difficulty * TUNE.enemyStats * (1 + r.year / RULES.runYears * 0.9) * (0.85 + m.difficulty * 0.08), bk = m.bossK || 1, own = 1 - worm.dps / Math.max(0.1, dps), hit = d.dmg * (0.6 + 0.4 * kb) * (m.bossDmg || 1) * (1 - e.ward); // (the Templar's arms)
      fight(hit / d.cd, d.hp * kb * bk * 13.3 / (1 + e.bane * own), 20, hit, 0.5 / 13.3);
    }
    const ratio = peak <= 0 ? 9 : 1 / peak;
    const level = ratio >= READY.safe ? 'safe' : ratio >= READY.fight ? 'fight' : 'deadly';
    return { ratio, level };
  }
  // the land the body stands in: the one of the great one it is on its way to
  zone() { const S = this.decree.steps; return ZONES[S[Math.min(this.run.decreeStep, S.length - 1)].boss]; }
  // where a job is fought. The three of a map go round the places of their land, so no two beside each other look the same
  placeFor(o) {
    if (o.place) return o.place;
    if (this.run.tutorial) return this.world.id; // (the opening's own scenes are set there)
    if (o.boss) return ZONES[o.boss].lair;
    const P = this.zone().places, i = this._place = (this._place ?? Math.floor(R() * P.length)) + 1; return P[i % P.length];
  }
  // the weather a job is fought in (js/world/weather.js): only a look. Never the one its arena had the last time (run.sky). A great one's lair and the opening have none
  skyFor(place, o = {}) { return this.run.tutorial || o.boss || o.small ? 'clear' : pick((SKIES[place] || ['clear']).filter((s, _, L) => L.length < 2 || s !== this.run.sky?.[place])); }
  skyNow(m, place) { // as it is fought. Another job may have been there since the map was made
    if (m.boss || !SKIES[place]) return 'clear';
    const last = (this.run.sky ||= {})[place]; let s = m.sky || 'clear'; if (s === last && m.sky) s = this.skyFor(place);
    return (this.run.sky[place] = s);
  }
  makeMissions() {
    const r = this.run, w = this.world, near = this.decree.steps[Math.min(r.decreeStep, this.decree.steps.length - 1)].boss;
    const out = [];
    const yearD = 1 + r.year / RULES.yearStep;
    // always three jobs: an easy, a medium and a hard one, or a second medium until the hard ones open (December 25)
    const base = yearD + this.power();
    const tiers = !this.hardOpen() ? ['easy', 'medium', 'medium'] : ['easy', 'medium', 'hard'];
    const types = shuffle(Object.keys(MISSION_TYPES));
    tiers.forEach((tier, i) => {
      const T = MISSION_TIERS[tier];
      const d = clamp(Math.round((base + T.dOff) * 2) / 2, T.min || 1, 10);
      const bossOk = tier === 'hard' && this.gate('boss') && d >= 3 && R() < 0.3;
      if (bossOk) out.push(this.makeMission({ type: types[i], tier, difficulty: d, boss: near, text: BOSS_MISSION_TEXTS[near] }));
      else out.push(this.makeMission({ type: types[i], tier, difficulty: d }));
    });
    // from the easiest on the left to the hardest on the right; the great one is not among them, it has its own place on the map
    const step = this.decree.steps[r.decreeStep];
    if (step && this.bossGoal().ready && this.gate('decree')) {
      out.push(this.makeMission({ decree: true, step, boss: step.boss, name: step.name, text: step.text, difficulty: this.decreeDanger() }));
    }
    for (const m of out) { this.growFor(m); this.hardenFor(m); }
    return out;
  }
  // a job, or a great one, for a body that has grown strong (STRONG in data.js). It is weighed when the board is laid out
  growFor(m) {
    const S = STRONG;
    if (this.run.tutorial || !this.host || this.run.decreeStep < S.from || !S[m.tier]) return;
    const easy = S[m.tier], was = this.readiness(m).ratio;
    if (was <= easy) return;
    const aim = easy * Math.pow(was / easy, 1 - S.share), W = m.waves, full = W.map(w => w.length + S.foes);
    let n = 0;
    while (n < S.most && this.readiness(m).ratio > aim) {
      const i = m.decree ? -1 : W.map((w, k) => k).filter(k => W[k].length && W[k].length < full[k]).sort((a, b) => W[a].length - W[b].length)[0] ?? -1;
      if (i >= 0) { const L = W[i].filter(t => !ENEMIES[t].flying); W[i].push(pick(L.length ? L : foesOf(m.land, 'soldier'))); }
      else { m.hpMul *= 1 + S.hp; m.dmgMul *= 1 + S.dmg; if (m.boss) { m.bossK *= 1 + S.hp; m.bossDmg *= 1 + S.dmg; } }
      n++;
    }
    m.grown = n; m.reward = Math.round(m.reward * (1 + S.pay * n)); m.xpBonus = Math.round(m.xpBonus * (1 + S.pay * n));
  }
  // after the first great one its foes (not the great one itself) are a little tougher (HARDER in data.js)
  hardenFor(m) {
    if (this.run.tutorial || this.run.decreeStep < HARDER.from || m.tier === 'easy') return;
    m.hpMul *= 1 + HARDER.hp; m.dmgMul *= 1 + HARDER.dmg;
  }
  decreeDanger() { const r = this.run; return 3 + r.decreeStep * 1.5 + (1 + r.year / RULES.yearStep) * 0.4; } // how dangerous the next great one's own mission is
  // The way to the next great one. Favour is counted from the death of the last one, and at least BOSS_JOBS jobs must be won
  // in between: before December 24 her own reward (about 160) paid for the whole way to the next.
  static BOSS_JOBS = 3;
  bossGoal() {
    const r = this.run, S = this.decree.steps, s = S[Math.min(r.decreeStep, S.length - 1)];
    const have = Math.max(0, r.sat - (r.favBase || 0)), need = s.sat;
    const jobs = r.decreeStep > 0 ? Math.max(0, Game.BOSS_JOBS - (r.jobsSinceBoss ?? Game.BOSS_JOBS)) : 0;
    const cap = Math.max(need, s.cap || Infinity), room = Math.max(0, cap - have); // room: what jobs may still pay before this great one is dead
    return { have, need, jobs, cap, room, full: !room, step: s, frac: Math.min(1, have / need), ready: have >= need && !jobs };
  }

  makeMission(o) {
    const r = this.run, w = this.world;
    const type = o.type || (o.boss ? 'purge' : 'purge');
    const T = MISSION_TYPES[type];
    const d = o.difficulty;
    const TT = MISSION_TIERS[o.tier || (o.decree ? "decree" : "medium")];
    const span = (o.boss && TT.bossWaves) || TT.waves, waveCount = o.small ? 1 : randi(span[0], span[1]);
    // only the people of the land the job is in (PEOPLE, ENEMIES in data.js). The first great one's own, in the opening
    const place = this.placeFor(o), land = r.tutorial ? this.decree.steps[0].boss : o.boss || landAt(place), mix = {};
    for (const [role, w] of Object.entries(T.mix)) for (const k of foesOf(land, role)) mix[k] = w / foesOf(land, role).length;
    // what flies joins last: after some jobs, or years. The first time exactly one comes (see below); then they slowly grow in number
    const newFlyers = [], since = Math.max((r.missionsDone - Game.FLY_AT) * 3, r.year + d * 4 - 40);
    if (since >= 0) for (const k of foesOf(land, 'flyer')) { if (r.metFoes?.[k]) mix[k] = 0.9 * Math.min(1.2, 0.4 + since / 50) / foesOf(land, 'flyer').length; else newFlyers.push(k); }
    const waves = [];
    const lvl = this.wormLevel(), heavyCap = lvl < 5 ? 1 : 99;
    for (let i = 0; i < waveCount; i++) {
      let budget = (3.6 + d * 1.5 + r.year / 48 + i * (TT.grow ?? 1.4)) * TUNE.enemyCount * Math.sqrt(TUNE.difficulty) * Math.sqrt(T.countMul || 1) * (TT.size || 1);
      if (o.small) budget = 3;
      if (o.boss) budget *= 0.6;
      const list = [];
      let guard = 0;
      while (budget > 0.5 && guard++ < 60) {
        // flyers come few at a time: at most 2 in a wave (1 before year 80)
        const flyCap = r.year >= 80 ? 2 : 1;
        // a young worm: one heavy foe a wave at most, and none in the first wave below level 3
        const heavyOk = (k) => ENEMIES[k].weight !== 'heavy' || (list.filter(t => ENEMIES[t].weight === 'heavy').length < heavyCap && !(lvl < 3 && i === 0 && waveCount > 1));
        const tpe = weighted(mix, (k) => ENEMIES[k] && heavyOk(k) && !(ENEMIES[k].flying && list.filter(t => ENEMIES[t].flying).length >= flyCap) && (!r.tutorial || ENEMIES[k].weight === 'light'));
        if (!tpe) break;
        const cost = ENEMIES[tpe].cost ?? (ENEMIES[tpe].weight === 'heavy' ? 3 : 1);
        list.push(tpe); budget -= cost;
      }
      waves.push(list);
    }
    // one that flies and was never met before: it joins the last wave, alone of its kind
    if (newFlyers.length && !o.small && !r.tutorial) { const last = waves[waves.length - 1]; if (last.length > 1) last.pop(); last.push(newFlyers[0]); }
    // the longer and deadlier the job, the more it pays: reward, favour and XP all follow tier, danger and years
    const shade = o.tier === 'hard' && !!o.boss && !o.decree;
    const years = o.small ? 1 : randi(TT.years[0], TT.years[1]) + (o.boss && !shade ? 1 : 0);
    const yearsF = 0.8 + years * 0.1;
    let reward = Math.round((16 + d * 10) * TT.mul * yearsF + (o.boss ? 60 : 0));
    let xpBonus = Math.round((5 + d * 3) * TT.mul + (o.boss ? 25 : 0));
    let satBase = Math.round((4 + d * 3) * TT.mul * yearsF + (o.boss ? 22 : 0) + (o.decree ? 30 : 0));
    // the shade of a great one is weaker than the real one, and always pays less than the next real one would (December 26)
    if (shade) {
      const D = MISSION_TIERS.decree, dd = this.decreeDanger(), yf = 0.8 + D.years[0] * 0.1, P = SHADE.pay;
      reward = Math.round(((16 + dd * 10) * D.mul * yf + 60) * P); xpBonus = Math.round(((5 + dd * 3) * D.mul + 25) * P);
      satBase = Math.round(((4 + dd * 3) * D.mul * yf + 52) * P);
    }
    const Z = r.tutorial ? null : this.zone(), text = o.text || pick(Z?.texts[type] || MISSION_TEXTS[type]);
    const title = o.name || titleFor(type, Z);
    return {
      id: Math.random().toString(36).slice(2), place, sky: this.skyFor(place, o), land, type, typeLabel: T.label, title, text, difficulty: d,
      dangerLo: Math.max(1, Math.round(d) - 1), dangerHi: Math.round(d) + 1,
      tier: o.decree ? "decree" : (o.tier || "medium"), tierLabel: TT.label, reward, xpBonus,
      waves, boss: o.boss || null, shade, decree: !!o.decree, years, satBase,
      plunder: Math.round(reward / 1.5), tomeChance: 0,
      hpMul: (T.hpMul || 1) * (TT.hp || 1), dmgMul: TT.dmg || 1, attrition: !!TT.attrition, bossK: o.step?.hp || (o.boss && TT.bossK) || 1, bossDmg: o.step?.dmg || Math.sqrt((o.boss && TT.bossK) || 1), escort: o.step && r.decreeStep > 0 ? 3 : 2,
    };
  }

  // ---------- the Tower: floor after floor, a year a floor, the pot is lost with the host ----------
  static TOWER_YEAR = 10; static TOWER_SHUT = 5;
  towerWait() { const r = this.run; return Math.max(0, Math.ceil(Math.max(Game.TOWER_YEAR - r.year, (r.towerShutUntil || 0) - r.year))); }
  towerOpen() { return this.towerWait() === 0; }
  // a climb goes on from the highest floor the worm has walked out of alive in this run (December 27). A death changes nothing: only what was
  // left alive counts. Whoever has been to the top begins again from the door, and a weak body may choose to (fresh)
  towerFrom() { const n = this.run.towerAt || 0; return n >= TOWER.floors ? 0 : n; }
  startTower(fresh = false) {
    this.run.tower = { floor: fresh ? 0 : this.towerFrom(), le: 0, xp: 0, relics: [], hpFrac: 1 };
    return this.towerFloor();
  }
  towerFloor() {
    const t = this.run.tower, n = t.floor + 1;
    const relicFloor = n % TOWER.relicEvery === 0;
    const bosses = this.towerBosses();
    const boss = relicFloor && bosses.length ? pick(bosses) : null;
    const m = this.makeMission({ type: 'purge', tier: n < 6 ? 'easy' : n < 12 ? 'medium' : 'tower', difficulty: 1 + this.power() + n * 0.45, boss, place: boss ? null : this.world.id, name: `The Tower — floor ${n}` });
    m.waves = m.waves.slice(0, relicFloor || n < 8 ? 1 : 2);
    m.tower = n; m.years = 1;
    if (relicFloor && !m.boss) m.elite = strongest(m.waves.flat());
    return m;
  }
  // the great ones the Tower may send: only those this run has already beaten on the road (December 27: a player met one there
  // before its time and died at once). Before the first of them, a relic is guarded by an elite foe instead
  towerBosses() { return [...new Set(this.decree.steps.slice(0, this.run.decreeStep).map(s => s.boss))].filter(k => BOSSES[k]); }
  // would winning this job be the body's last? (it dies of old age when the job's years are over)
  yearsOf(m) { return Math.max(1, Math.round(m.years * this.agingMul())); }
  lastJob(m) { return this.host.age + (m.tower ? m.years : this.yearsOf(m)) >= this.host.lifespan; }
  // which relic waits on which floor is known from the start, so there is something to climb for (December 30): one order for the whole run, without what the worm already has
  towerRelics() { const r = this.run, all = shuffle(Object.keys(RELICS)), old = r.towerOrder || [], order = r.towerOrder = [...old, ...all.filter(k => !old.includes(k))]; return order.filter(k => !(r.relics || []).includes(k) && !(r.tower?.relics || []).includes(k)); }
  // the pot each floor pays into, for a climb that stands on the floor `from`. relic: which one. When none is left, its floor pays double essence
  towerPrize(n, from = this.run.tower?.floor ?? this.towerFrom()) {
    const E = TOWER.relicEvery, at = n % E === 0, relic = at && this.towerRelics()[n / E - Math.floor(from / E) - 1] || null;
    return { le: Math.round(TOWER.le[0] + n * TOWER.le[1]) * (at && !relic ? 2 : 1), xp: Math.round(8 + n * 4), relic };
  }
  // the next relic on the way up: { relic, floor }, or null
  towerGoal(from = this.run.tower?.floor ?? this.towerFrom()) { const E = TOWER.relicEvery, floor = (Math.floor(from / E) + 1) * E, relic = floor <= TOWER.floors && this.towerRelics()[0]; return relic ? { relic, floor } : null; }
  finishTowerFloor(mission, battle) {
    const r = this.run, h = this.host, t = r.tower, st = battle.stats;
    const won = battle.result?.win;
    const rep = { tower: true, won, floor: mission.tower, hostDied: false };
    r.stats.kills += st.kills; h.kills += st.kills; this.best(st);
    if (won) {
      const p = this.towerPrize(mission.tower);
      t.le += p.le + st.le; rep.prize = p.le; t.xp += p.xp + Math.round(st.xp * TUNE.xpGain);
      if (p.relic) { t.relics.push(p.relic); rep.relic = p.relic; }
      t.floor = mission.tower;
      t.hpFrac = Math.min(1, battle.host.hp / battle.host.hpMax + 0.2); // a breath between floors
      this.towerYear();
      if (h.age >= h.lifespan) { rep.hostDied = true; rep.cause = 'age'; }
    } else { rep.hostDied = true; rep.cause = 'battle'; }
    if (rep.hostDied) { rep.lost = { ...t }; r.tower = null; rep.lost.meal = this.endHost(rep.cause); r.towerShutUntil = r.year + Game.TOWER_SHUT; rep.shut = Game.TOWER_SHUT; }
    this.checkUnlocks();
    rep.runEnd = this.checkRunEnd(rep);
    this.saveRun();
    return rep;
  }
  // a year in the Tower takes no favour: who goes in to get ready for a great one still finds it when they come out
  towerYear() { const r = this.run, sat = r.sat, base = r.favBase; this.passYears(1); r.sat = sat; r.favBase = base; }
  cashOutTower() {
    const r = this.run, t = r.tower;
    if (!t) return null;
    r.le += t.le; r.xp += t.xp; r.xpTotal += t.xp;
    r.relics = [...(r.relics || []), ...t.relics];
    t.opened = [...this.towerGear(t.floor), ...this.towerCharms(t.floor)]; // (before towerAt moves: it asks what was open until now)
    r.towerAt = t.floor >= TOWER.floors ? 0 : Math.max(this.towerFrom(), t.floor);
    r.tower = null;
    this.saveRun();
    return t;
  }

  // ---------- wager contracts ----------
  // Before a fight the Lord offers a few contracts. Each costs a fixed stake and asks for something the worm can do now:
  // a kind of kill with a spell it owns, enough foes in the mission to do it, or a vow about how the gifts are used.
  // Harder cards (more kills, a vow) cost more and pay more. Cards open as the hamlet's tutorial opens them.
  makeContracts(m) {
    if (!this.gate('wager') || !m || m.decree && m.boss) return [];
    const r = this.run, owned = (s) => (r.spells[s] || 0) > 0;
    const foes = m.waves.reduce((n, w) => n + w.length, 0), widest = Math.max(...m.waves.map(w => w.length));
    const styles = CONTRACT_STYLES.filter(c => c.needs.every(owned) && (r.throwLv || 0) >= (c.throwLv || 0) && (!c.minWave || widest >= c.minWave));
    const reward = Math.round(m.reward ?? m.plunder * 1.5);
    const price = (k) => Math.max(CONTRACT_KINDS[k].min, Math.round(reward * CONTRACT_KINDS[k].stake / 5) * 5);
    const card = (kind, extra) => { const K = CONTRACT_KINDS[kind], stake = price(kind); return { kind, name: K.name, stake, profit: Math.round(stake * K.win), fav: K.fav, ...extra }; };
    // how many kills a card may ask for in this fight; 0: too few foes for it, so it is not offered (January 2, Ofek: it could ask for 6 of 13, or 3 of 4)
    const big = m.waves.flat().filter(t => ENEMIES[t]?.weight === 'heavy').length;
    const count = (c, kind) => { const K = CONTRACT_KINDS[kind], f = c.lift ? foes - big / 2 : foes, can = f * c.reach;
      const n = Math.min(K.max, Math.round(f * K.top), Math.max(K.least, Math.round(can * K.ask))); return n >= K.least && n <= can * 0.8 ? n : 0; };
    const out = [], used = new Set();
    const styleCard = (kind) => {
      const pool = styles.filter(c => !used.has(c.id) && count(c, kind)); if (!pool.length) return;
      const c = pick(pool), n = count(c, kind); used.add(c.id);
      out.push(card(kind, { style: c.id, cause: c.cause, n, text: c.text(n), verb: c.verb, icon: c.icon }));
    };
    styleCard('style');
    if (this.gate('sacrifice')) styleCard('hard');
    if (this.gate('covenant') || this.gate('sacrifice') && !m.boss) {
      const v = this.makeVow(foes, widest); if (v) out.push(card('vow', v));
    }
    return out;
  }
  // the vow: one that this worm can keep in this fight, or none (VOWS in js/game/data.js; kept or broken in js/battle/combat.js)
  makeVow(foes, widest) {
    const r = this.run, mine = VOWS.killers.filter(s => r.spells[s] > 0), pool = [];
    if (mine.length >= 3) {
      // one of the two gifts it has used the most; before it has used any, the ones it put the most into
      const used = (s) => (r.casts?.[s] || 0) * 10 + r.spells[s], s = pick(mine.slice().sort((a, b) => used(b) - used(a)).slice(0, 2));
      pool.push({ vow: 'without', spell: s, icon: s, text: `Win without using ${SPELLS[s].short || SPELLS[s].name}` });
      const K = VOWS.kinds, n = Math.max(K.min, Math.min(K.max, mine.length - K.spare, Math.floor(foes / K.foes)));
      if (foes >= n * K.foes) pool.push({ vow: 'kinds', n, icons: mine.slice(0, 3), text: `Kill with ${n} different gifts` });
    }
    const n = Math.min(VOWS.burst.crowd.some(s => r.spells[s] > 0) ? VOWS.burst.max : VOWS.burst.min, Math.floor(widest / 2)); // (they don't all stand in reach at once)
    if (n >= VOWS.burst.min) pool.push({ vow: 'burst', n, text: `Kill ${n} foes within ${VOWS.burst.secs} seconds` });
    return pool.length ? pick(pool) : null;
  }
  // was the bet won? (stake back + profit)
  contractMet(c, battle) { const b = battle.contract; return !!c && !!battle.result?.win && (c.vow === 'without' ? !b?.broken : (b?.got || 0) >= c.n); }

  // ---------- mission results ----------
  // Applies the outcome; returns a report for the results screen.
  finishMission(mission, contract, battle) {
    const r = this.run, h = this.host, st = battle.stats;
    const won = battle.result?.win;
    const stake = contract?.stake || 0, met = this.contractMet(contract, battle);
    const rep = { won, mission, stake, contract, contractMet: met, lines: [], unlocks: [], tome: null, hostDied: false, cause: null, satGain: 0, leDelta: 0 };
    rep.satBefore = this.run.sat; rep.stepBefore = this.run.decreeStep; // for the favour bar on the results screen
    const tier = met ? { name: contract.name, mult: contract.fav } : null;
    r.missionsDone++;
    if (won && mission.tier === 'medium') r.mediumWins = (r.mediumWins || 0) + 1;
    if (h.potion) { rep.potion = h.potion; h.potion = null; }
    r.stats.kills += st.kills; this.best(st); // (rends and puppets are counted as they happen, in js/battle)
    h.kills += st.kills;
    h.missions++;
    // XP (half on defeat)
    const xp = Math.round(st.xp * TUNE.xpGain * (won ? 1 : 0.5));
    r.xp += xp; r.xpTotal += xp;
    rep.lines.push(['Worm XP', '+' + xp]); rep.xp = xp;
    // LE harvested from kills
    r.le += st.le; rep.leDelta += st.le;
    rep.lines.push(['Essence harvested from the dead', '+' + st.le + ' LE']);
    rep.harvest = st.le; rep.tier = tier;
    if (won) {
      // satisfaction
      let sat = mission.satBase + Math.round(st.style * 0.5);
      rep.satRaw = sat;
      if (tier) sat = Math.round(sat * (1 + (tier.mult - 1) * TUNE.wagerMult));
      if (h.affinity.best === mission.type) sat = Math.round(sat * 1.1);
      if (r.relics?.includes('choirTongue')) sat = Math.round(sat * 1.2);
      // jobs pay no more than the great one's cap; its own death always pays in full
      const { room } = this.bossGoal();
      if (!mission.decree && sat >= room) { sat = room; rep.favFull = true; }
      this.addSat(sat, rep);
      rep.satGain = sat;
      rep.lines.push(['The Lord\'s satisfaction', '+' + sat + (tier ? ` (${tier.name} x${tier.mult})` : '')]);
      if (tier) {
        const profit = Math.round(contract.profit * TUNE.wagerMult);
        r.le += stake + profit; rep.leDelta += profit;
        r.stats.wagerProfit += profit;
        rep.lines.push(['Bet won', `+${stake + profit} LE`]);
        rep.wagerReturn = stake + profit; rep.profit = profit;
      } else if (contract) {
        rep.lines.push(['Bet lost', `-${stake} LE`]); rep.leDelta -= stake; rep.broken = true;
      }
      const coin = Math.round((mission.reward ?? mission.plunder * 1.5) * (this.hasRelic('ferryCoin') ? 1 + RELIC.ferryCoin : 1)); r.le += coin; rep.leDelta += coin;
      if (mission.xpBonus) { r.xp += mission.xpBonus; r.xpTotal += mission.xpBonus; rep.xp = (rep.xp || 0) + mission.xpBonus; }
      rep.lines.push(['Mission reward', '+' + coin + ' LE']);
      rep.reward = coin;
      if (battle.t < 40) r.stats.fastWin = true;
      if (st.bossKilled) r.stats.bosses++;
      // tome
      if (R() < mission.tomeChance) {
        const locked = TOME_SPELLS.filter(s => !r.spells[s] && !this.giftWaits(s));
        if (locked.length) {
          const s = pick(locked);
          r.spells[s] = 1; r.tomesFound++;
          rep.tome = s;
          this.log(`Found a forbidden tome: ${SPELLS[s].name}.`);
        }
      }
      if (mission.decree) {
        rep.giftsOpen = Object.keys(SKILL_TREE).some(s => this.giftWaits(s)); this.openAchievements(); (r.stats.fell ||= [])[r.decreeStep] = Math.max(1, Math.floor(r.year)); r.decreeStep++; r.favBase = r.sat; r.jobsSinceBoss = 0;
        this.log(`An enemy of the Lord is dead: ${mission.title}.`);
        if (r.decreeStep >= this.decree.steps.length) rep.runWon = true;
      }
      if (!mission.decree && r.jobsSinceBoss != null) r.jobsSinceBoss++;
      this.log(`${h.name} won "${mission.title}" (${st.kills} slain).`);
    } else {
      if (stake > 0) rep.lines.push(['Wager lost', `-${stake} LE`]);
      rep.leDelta -= stake;
      rep.hostDied = true; rep.cause = 'battle';
      this.log(`${h.name} died in "${mission.title}".`);
    }
    // time passes
    const years = won ? this.yearsOf(mission) : 0;
    if (won) this.passYears(years, rep);
    if (rep.favFull) r.sat = rep.satBefore + rep.satGain; // full favour does not fade with the job's years: it stays full, and the great one stays found
    else { rep.lines.push(['The worm crawls free', '']); }
    rep.years = years;
    // a body that has lived its whole life dies of old age, and of nothing else outside a fight
    if (won && !rep.hostDied && h.age >= h.lifespan) { rep.hostDied = true; rep.cause = 'age'; r.stats.oldAge++; }
    if (rep.hostDied) rep.meal = this.endHost(rep.cause);
    this.checkUnlocks();
    rep.runEnd = this.checkRunEnd(rep);
    this.saveRun();
    return rep;
  }

  addSat(n, rep) {
    const r = this.run;
    r.sat += n;
    r.satPeak = Math.max(r.satPeak, r.sat);
    // impress the Lord and it offers a boon (chosen in town, see boonOffers / takeBoon)
    r.boonMark = r.boonMark ?? r.titheMark ?? 0;
    if (r.boonsPending > 1) r.boonsPending = 1; // (older saves could stack several)
    // at most one boon per mission, and never more than one waiting: extra favour carries to the next win
    const every = r.boonMark ? RULES.boonEvery : RULES.boonFirst;
    if (r.sat >= r.boonMark + every && !(r.boonsPending > 0) && !rep?.boon) {
      r.boonMark += every;
      r.boonsPending = (r.boonsPending || 0) + 1;
      if (rep) { rep.lines.push(['The Lord is pleased', 'a boon awaits']); rep.boon = true; }
    }
  }
  // a relic when one is left, green fire and lore
  boonOffers() {
    const r = this.run, n = r.boonsTaken || 0;
    const free = Object.keys(RELICS).filter(k => !(r.relics || []).includes(k));
    const out = [];
    if (free.length) out.push({ kind: 'relic', relic: pick(free) });
    for (const k of shuffle(['essence', 'xp'])) out.push({ kind: k, amount: BOONS[k].amount(n, r.year) });
    return out;
  }
  takeBoon(b) {
    const r = this.run;
    if (!b || !(r.boonsPending > 0)) return false;
    if (r.boonsPending > 1) r.boonsPending = 1;
    r.boonsPending--; r.boonsTaken = (r.boonsTaken || 0) + 1;
    if (b.kind === 'relic') r.relics = [...(r.relics || []), b.relic];
    else if (b.kind === 'essence') r.le += b.amount;
    else if (b.kind === 'xp') { r.xp += b.amount; r.xpTotal += b.amount; }
    this.log(`The Lord granted a boon: ${b.kind === 'relic' ? RELICS[b.relic].name : BOONS[b.kind].name}.`);
    this.saveRun();
    return true;
  }

  passYears(years, rep) {
    const r = this.run, h = this.host;
    const up = this.upkeepPerYear();
    const cost = Math.round(up * years);
    r.le -= cost;
    r.year += years;
    h.age += years;
    const decay = RULES.satDecayPerYear * years;
    r.sat = Math.max(0, r.sat - decay);
    if (r.favBase > r.sat) r.favBase = r.sat;
    if (rep) {
      rep.keep = cost; // (shown on the board, or the sum would not add up: js/ui/results.js)
      rep.lines.push([`${years} year${years === 1 ? " passes" : "s pass"}`, `${h.name} is now ${h.age}`]);
      rep.lines.push(['Upkeep to ride the host', `-${cost} LE`]);
    }
  }

  // what is remembered of a body once the worm is out of it (the goal page, the gallery at the end of the run)
  bodyRecord(h, cause) { return { name: h.name, title: h.title, archetype: h.archetype, world: h.worldId, from: h.possessedYear, to: Math.floor(this.run.year), age: h.age, lifespan: h.lifespan, cause, kills: h.kills }; }
  endHost(cause) {
    const h = this.host;
    if (!h) return;
    this.run.stats.hosts.push(this.bodyRecord(h, cause));
    const causeText = { battle: 'died in battle', age: 'died of old age', left: 'was abandoned' }[cause] || 'died';
    this.log(`${h.name} ${causeText} at ${h.age}.`); this.count('body_lost', { cause, body: h.archetype, age: h.age, jobs: h.missions, kills: h.kills });
    const meal = cause === 'left' ? 0 : this.mealOf(h);
    this.run.le += meal;
    this.host = null;
    return meal;
  }

  leaveHost() {
    const h = this.host;
    const refund = Math.round(h.cost * RULES.refundRate);
    this.run.le += refund;
    this.endHost('left'); this.checkUnlocks();
    this.saveRun();
    return refund;
  }

  checkRunEnd(rep) {
    const r = this.run;
    if (rep?.runWon) return { win: true, cause: 'decree' };
    if (r.le <= 0) return { win: false, cause: 'starved' };
    if (r.year >= RULES.runYears) return { win: false, cause: 'time' };
    return null;
  }
  // When choosing a new host: can we afford any?
  // a player's first run picks its next body from three simple cards, with no world to choose first (December 27 playtest: too much at once)
  simplePick() { return !this.meta.runs; }
  // the world those three come from: the cheapest one whose bodies can all be paid for, or else at least one, or half of one.
  // null: nothing here can be bought, and the full choice of worlds decides
  simpleOffer(offers) {
    const L = offers.slice().sort((a, b) => a.cost - b.cost).map(offer => ({ offer, cands: this.makeCandidates(offer) })), le = this.run.le;
    return L.find(o => o.cands.every(c => c.cost <= le)) || L.find(o => o.cands.some(c => c.cost <= le)) || L.find(o => o.cands.some(c => this.lastChance(c, o.cands))) || null;
  }
  canAffordAny(offers) { return offers.some(o => this.run.le >= Math.ceil(o.cost * 0.5)); } // half a body's price buys a last chance

  // ---------- the opening: the hamlet opens one place at a time ----------
  // the opening's next step, and the only places it needs. null = the opening is over
  openStep() {
    const r = this.run; if (!r?.tutorial) return null;
    const n = r.missionsDone || 0;
    return n < 2 ? ['crawl', 'fight2'][n] : !r.tut?.weaponsmith ? 'weapon' : r.tut.goal ? 'power' : 'goal';
  }
  static OPEN_AT = { weapon: ['weaponsmith'], power: ['worm'] };
  // the opening pays exactly what its one power costs, so that the player buys it and is not just given it (December 28, Ofek)
  payForGift() { const r = this.run, s = Game.OPENING.gift; if (!r.spells[s]) r.xp = Math.max(r.xp, SKILL_TREE[s].cost); }
  // After the opening the first run's town opens slowly: at most one new place each time the player comes home, and only when
  // there is a reason to go there. In this order, the first one whose time has come. `board`: the Mission Board with its
  // choices (before it, FIGHT starts the easiest job at once); `ledger`: the three hearts and the years (favour one win later: countsFavour).
  static SLOW = [
    ['worm', (g) => g.xpBuys()], // the first gift, or a stronger throw, can be paid for
    ['leave', (g) => g.host.age / g.host.lifespan > 0.62 || g.run.missionsDone >= 7],  // the body is getting old
    ['armourer', (g) => g.run.missionsDone >= 1], ['board', (g) => g.run.missionsDone >= 2], ['ledger', (g) => g.run.missionsDone >= 3],
    ['apothecary', (g) => g.run.missionsDone >= 4], ['host', (g) => g.run.missionsDone >= 5], ['tower', (g) => g.run.missionsDone >= 6 && g.towerWait() === 0 || g.run.missionsDone >= 9],
  ];
  // called on the way home. Returns what has just opened, 'all' when that was the last of it, or null
  openNext() {
    const r = this.run; if (!r?.slow || r.openedAt === r.missionsDone) return null;
    const left = Game.SLOW.filter(([id]) => !r.open.includes(id)), next = left.find(([, when]) => when(this));
    if (!left.length) { r.slow = false; r.fresh = null; this.saveRun(); return 'all'; }
    if (!next) return null;
    r.openedAt = r.missionsDone; r.open.push(next[0]); r.fresh = next[0]; this.saveRun();
    return next[0];
  }
  isOpen(id) {
    if (id === 'achievements') return !this.run.tutorial && this.achOpen();
    if (this.run.slow) return this.run.open.includes(id);
    const step = this.openStep(); if (!step) return true;
    return !!Game.OPEN_AT[step]?.includes(id);
  }
  // favour is counted aloud only once the victory board has said what it is: at the first win after the Lord told of the years
  // (js/ui/results.js), so that the two never come up together. Later runs show it from the start
  countsFavour() { return !this.run?.slow || !!this.run.favTold; }
  static FLY_AT = 5; // jobs done before anything flies (or year 40, sooner on harder jobs)
  endTutorial(skipped = false) {
    const r = this.run; if (!r) return;
    this.beginRun();
    r.tutorial = false; r.tutSkipped = skipped;
    if (!skipped) Object.assign(r, { slow: true, open: ['missions', 'weaponsmith', 'worm'], fresh: null, openedAt: 0 }); // the town opens one place at a time
    this.meta.tutorialDone = true; if (skipped) this.meta.skipLessons = true;
    this.saveMeta(); this.saveRun();
  }
  // newly opened things are pointed at until the player has used them once
  needsCoach(id) { const r = this.run; if (r?.slow) return r.fresh === id; return !!r?.tutorial && this.isOpen(id) && !(r.tut && r.tut[id]); }
  touch(id) {
    const r = this.run; if (r?.slow && r.fresh === id) { r.fresh = null; this.saveRun(); }
    if (!r?.tutorial) return;
    r.tut = r.tut || {};
    if (!r.tut[id]) { r.tut[id] = true; this.saveRun(); }
  }

  // ---------- worm progression ----------
  // Until the first great one is dead, a first run has six gifts to learn and the other four wait (December 30, Meirav: too many attacks at once)
  giftWaits(s) { return !!SKILL_TREE[s].late && !this.meta.runs && !this.achOpen(); }
  // skill tree: can this gift be learned now? 'owned' | 'ready' | 'poor' (needs XP) | 'locked' (needs a gift above it) | 'later' (giftWaits)
  skillState(s) {
    const r = this.run, n = SKILL_TREE[s];
    if (r.spells[s] > 0) return 'owned';
    if (this.giftWaits(s)) return 'later';
    if (!n.req.every(q => r.spells[q] > 0)) return 'locked';
    return r.xp >= n.cost ? 'ready' : 'poor';
  }
  learnSpell(s) {
    if (this.skillState(s) !== 'ready') return false;
    this.run.xp -= SKILL_TREE[s].cost; this.run.spells[s] = 1;
    this.log(`The worm learns ${SPELLS[s].name}.`); this.count('bought', { what: 'gift', id: s, level: 1, cost: SKILL_TREE[s].cost });
    this.saveRun(); return true;
  }
  tierCost(spell) {
    const t = this.run.spells[spell] || 0;
    return t >= 3 ? null : tierPrice(SKILL_TREE[spell]?.cost || 100, t);
  }
  upgradeSpell(spell) {
    const c = this.tierCost(spell);
    if (c == null || !this.run.spells[spell] || this.run.xp < c) return false;
    this.run.xp -= c; this.run.spells[spell]++; this.levelled('gift'); this.count('bought', { what: 'gift', id: spell, level: this.run.spells[spell], cost: c });
    this.saveRun(); return true;
  }
  // Grasp's second path: a stronger throw. It costs what Hurl did as a gift
  throwCost() { const t = this.run.throwLv || 0; return t >= 3 ? null : t ? tierPrice(THROW.cost, t) : THROW.cost; }
  upgradeThrow() {
    const c = this.throwCost();
    if (c == null || !this.run.spells.grasp || this.run.xp < c) return false;
    this.run.xp -= c; this.run.throwLv = (this.run.throwLv || 0) + 1; this.levelled(this.run.throwLv > 1 ? 'gift' : 'throw'); this.count('bought', { what: 'gift', id: 'throw', level: this.run.throwLv, cost: c });
    this.saveRun(); return true;
  }
  // how many times an always-on power has been bought
  passive(id) { return this.run?.passives?.[id] || 0; }
  // Long Life: its years are added to the body itself, so whatever counts to its death counts them too (h.given: how many it already has)
  giveYears(h = this.host) {
    if (!h) return;
    const years = PASSIVES.longLife.each * this.passive('longLife');
    h.lifespan += years - (h.given || 0); h.given = years;
  }
  // Last Meal: what the worm eats out of a body that dies under it. Never more than the body cost, or cheap ones would be
  // bought only to die in (the opening's bodies were free, and there is one of them in a run: they give the whole meal)
  mealOf(h = this.host) { return Math.min(PASSIVES.lastMeal.each * this.passive('lastMeal'), h?.cost || Infinity); }
  passiveCost(id) {
    const rank = this.passive(id), p = PASSIVES[id];
    return rank >= p.max ? null : p.cost[rank];
  }
  // passives wait until a first-time player has met the gifts: a few fights into the first run
  passivesOpen() { const r = this.run; return !!r && !r.tutorial && (this.meta.runs > 0 || r.missionsDone >= 3); }
  // what the worm's XP can buy in the Cathedral right now: 'gift' (a new spell), 'upgrade' (a tier or a passive) or null
  xpReady() { return this.run && this.isOpen('worm') ? this.xpBuys() : null; }
  xpBuys() {
    const r = this.run;
    const spells = Object.keys(SKILL_TREE);
    if (spells.some(s => this.skillState(s) === 'ready')) return 'gift';
    const can = (c) => c != null && r.xp >= c;
    return can(this.throwCost()) || spells.some(s => r.spells[s] > 0 && can(this.tierCost(s))) || (this.passivesOpen() && Object.keys(PASSIVES).some(p => can(this.passiveCost(p)))) ? 'upgrade' : null;
  }
  // The upgrade a new player is shown (December 30, Ofek), only once there is XP for it: first the stronger throw, which is cheap, and later the
  // first next level of a gift. 'throw', the id of a gift, or null when both were bought or this is not a first run. meta.levelled: what was bought
  upgradeToShow() {
    const r = this.run, m = this.meta, L = m.levelled || {};
    if (!r || r.tutorial || m.runs) return null;
    if (!L.throw && !r.throwLv) return r.xp >= this.throwCost() ? 'throw' : null;
    if (L.gift || Object.values(r.spells).some(t => t > 1) || r.throwLv > 1) return null;
    const cost = (s) => (s === 'throw' ? this.throwCost() : this.tierCost(s)) ?? Infinity;
    return ['throw', ...Object.keys(r.spells).filter(s => r.spells[s] > 0)].filter(s => cost(s) <= r.xp).sort((a, b) => cost(a) - cost(b))[0] || null;
  }
  levelled(what) { const m = this.meta; if (m.levelled?.[what]) return; m.levelled = { ...m.levelled, [what]: true }; this.saveMeta(); }
  buyPassive(id) {
    const c = this.passiveCost(id);
    if (c == null || this.run.xp < c) return false;
    this.run.xp -= c; this.run.passives[id] = this.passive(id) + 1; this.count('buy_passive', { id, level: this.passive(id), cost: c });
    if (id === 'longLife') this.giveYears();
    this.run.upgradesBought = (this.run.upgradesBought || 0) + 1;
    this.saveRun(); return true;
  }
  // ---------- the market: gear worn by the host ----------
  gearOf(h = this.host) {
    if (!h) return {};
    if (!h.gear) h.gear = { weapon: STARTER_WEAPON[h.weapon] || 'rustSword' };
    return h.gear;
  }
  // equipped pieces plus the potion waiting for the next mission
  gearItems(h = this.host) { const g = this.gearOf(h); return [...Object.values(g), h?.potion].filter(id => id && GEAR[id]).map(id => GEAR[id]); }
  gearStat(k, h = this.host) { return this.gearItems(h).reduce((a, it) => a + (it.stats[k] || 0), 0); }
  // what a piece adds to the four numbers of the body's page, or takes from them, on this very body: with it and with nothing in its place.
  // The same rounding as on that page, so what the shop says is what the page shows (December 30, Ofek)
  gearGives(id) {
    const h = this.host, it = GEAR[id], gear = this.gearOf(h), out = {};
    const page = (on) => {
      this.host = it.slot === 'potion' ? { ...h, potion: on } : { ...h, gear: { ...gear, [it.slot]: on } };
      const e = this.hostEffective(); return { dmg: Math.round(e.dmg), hp: e.hpMax, atk: Math.round(e.atkSpeed.toFixed(2) * 100), guard: Math.round((1 - e.dmgTaken) * 100) };
    };
    try { const a = page(null), b = page(id); for (const k in a) if (b[k] !== a[k]) out[k] = b[k] - a[k]; } finally { this.host = h; }
    return out;
  }
  // the strong weapons wait for the great ones, or the first purse buys the best of them at once and nothing is left to want
  // (December 27 playtest). How many great ones it takes, or 0 when it is for sale
  gearLocked(id) { const n = GEAR[id]?.after || 0; return n > this.run.decreeStep ? n : 0; }
  // why a piece is not for sale, or null when it is: { boss: how many must die }, { lv: how far its seller must be built up } or { tower: the
  // floor to come down from alive }. The last two are kept in the profile, so they stay open in every later run
  gearShut(id) {
    const it = GEAR[id], boss = this.gearLocked(id); if (!it) return null;
    if (it.lv > this.sellerLv(this.sellerOf(it.slot))) return { lv: it.lv };
    if (it.tower && !(it.slot === 'charm' && this.meta.charms?.includes(id)) && !(this.towerTop() >= it.tower)) return { tower: it.tower };
    return boss ? { boss } : null;
  }
  // the special charms: whoever comes down alive from high enough finds them at the Apothecary from then on (December 30, Yuval). Returns the new ones
  towerCharms(floor) {
    const own = this.meta.charms = this.meta.charms || [], out = Object.keys(GEAR).filter(id => GEAR[id].slot === 'charm' && GEAR[id].tower && GEAR[id].tower <= floor && !own.includes(id));
    if (out.length) { own.push(...out); this.saveMeta(); } return out;
  }
  // the Templar's arms: sold from the floor the worm has come down from alive in this run. towerGear opens what a climb to `floor` has earned and returns the new ones
  towerTop() { return Math.max(this.run.towerTop || 0, this.run.towerAt || 0); } // (towerAt starts over at the top)
  towerGear(floor) {
    const was = this.towerTop(); this.run.towerTop = Math.max(was, floor);
    return Object.keys(GEAR).filter(id => GEAR[id].slot !== 'charm' && GEAR[id].tower > was && GEAR[id].tower <= floor).sort((a, b) => GEAR[a].tower - GEAR[b].tower);
  }
  // the next piece on the way up from `from`: { id, floor }, or null
  towerNext(from = this.run.tower?.floor ?? this.towerFrom()) { const top = Math.max(this.towerTop(), from), id = Object.keys(GEAR).filter(k => GEAR[k].tower > top && GEAR[k].slot !== 'charm').sort((a, b) => GEAR[a].tower - GEAR[b].tower)[0]; return id ? { id, floor: GEAR[id].tower } : null; }
  // what there is to climb for from the floor `from`, the nearest first: a piece of the Templar's arms { id, floor } and a relic { relic, floor }
  towerAims(from = this.run.tower?.floor ?? this.towerFrom()) { return [this.towerNext(from), this.towerGoal(from)].filter(Boolean).sort((a, b) => a.floor - b.floor); }
  // a great one this body is not ready for: the next of the Templar's arms, or null (the job's page shows the way to it)
  towerHelp(m) { return m.decree && m.boss && !this.run.tutorial && this.isOpen('tower') && this.towerOpen() && this.readiness(m).level !== 'safe' ? this.towerNext(this.towerFrom()) : null; }
  // ---------- the sellers, built up with life essence. It is kept in the profile, not in the run ----------
  sellerOf(slot) { return Object.keys(SELLERS).find(k => SELLERS[k].slots.includes(slot)); }
  sellerLv(s) { return this.meta.sellers?.[s] || 0; }
  gearCost(id) { const it = GEAR[id], n = this.sellerLv(this.sellerOf(it.slot)); return Math.round(it.cost * (1 - (n ? UPGRADE[n - 1].off : 0))); }
  // the next step of a seller, or null when it is finished: { lv, cost, off, shut: a great one must die first }. Not offered while the first run is still teaching
  sellerNext(s) { const n = this.sellerLv(s), U = UPGRADE[n]; return !U || this.run.tutorial || this.run.slow ? null : { lv: n + 1, cost: U.cost, off: U.off, shut: !!U.deed && !(this.beatOne() || this.run.decreeStep > 0) }; }
  buildSeller(s) {
    const U = this.sellerNext(s); if (!U || U.shut || this.run.le < U.cost) return false;
    this.run.le -= U.cost; (this.meta.sellers = this.meta.sellers || {})[s] = U.lv; this.count('build_seller', { seller: s, level: U.lv, cost: U.cost, purse_left: this.run.le });
    this.saveMeta(); this.saveRun(); return true;
  }
  // less than this after buying: hardly the price of another body, so the shop asks first. The purse in town turns red under it too
  static THIN_PURSE = 200; // (100 until December 28, Omer)
  thinPurse(cost) { const left = this.run.le - cost; return this.run.le >= Game.THIN_PURSE && left < Game.THIN_PURSE; }
  // buy and put on at once; the piece it replaces is thrown away. Potions wait for the next mission.
  buyGear(id) {
    const it = GEAR[id], h = this.host, cost = it && this.gearCost(id);
    if (!it || !h || this.run.le < cost || this.gearShut(id)) return false;
    const g = this.gearOf(h);
    if (it.slot === 'potion') {
      if (h.potion === id) return false; h.potion = id;
    } else {
      if (g[it.slot] === id) return false;
      g[it.slot] = id;
      if (it.kind) h.weapon = it.kind;
      this.run.upgradesBought = (this.run.upgradesBought || 0) + 1;
    }
    this.run.le -= cost; this.count({ weapon: 'buy_weapon', shield: 'buy_shield', charm: 'buy_charm', potion: 'buy_potion' }[it.slot] || 'buy_armour', { id, slot: it.slot, cost, purse_left: this.run.le, opening: !!this.run.tutorial });
    this.saveRun(); return true;
  }

  upgradeCost(id) {
    const rank = this.host.upgrades[id] || 0;
    const u = UPGRADES[id];
    return rank >= u.max ? null : u.cost[rank];
  }
  buyUpgrade(id) {
    const c = this.upgradeCost(id);
    if (c == null || this.run.le < c) return false;
    this.run.le -= c; this.host.upgrades[id] = (this.host.upgrades[id] || 0) + 1; this.count('bought', { what: 'upgrade', id, level: this.host.upgrades[id], cost: c });
    this.run.upgradesBought = (this.run.upgradesBought || 0) + 1;
    this.saveRun(); return true;
  }

  // Hard jobs open once the worm has shown it can take them: 3 medium jobs won and 3 upgrades bought
  // (gear, host upgrades or Cathedral passives). Once open they stay open for the run.
  static HARD_NEEDS = { medium: 3, upgrades: 3 };
  hardOpen() {
    const r = this.run; if (!r) return false;
    if (!r.hardOpen && (r.mediumWins || 0) >= Game.HARD_NEEDS.medium && (r.upgradesBought || 0) >= Game.HARD_NEEDS.upgrades) r.hardOpen = true;
    return !!r.hardOpen;
  }

  // ---------- unlocks ----------
  // The other parasites and their tasks are for whoever stays: until the first traitor of a profile is dead they don't exist, no screen
  // speaks of them and nothing counts (December 28, Ofek). (A profile that had won one before that rule keeps it.)
  achOpen() { return this.beatOne() || this.run?.decreeStep > 0; }
  // a great one was killed in this profile, in this run or in one before it
  beatOne() { const m = this.meta; return !!(m.achievements || m.wins > 0 || m.parasites.length > 1); }
  openAchievements() {
    if (this.achOpen()) return;
    const s = this.run.stats; this.meta.achievements = true; this.saveMeta();
    s.fastWin = false; this.run.achFrom = { ...s, hosts: s.hosts.length }; // what was done before is not counted
  }
  // what this run has done for the tasks
  achStats() {
    const s = this.run.stats, from = this.run.achFrom || {}, n = (k) => (s[k] || 0) - (from[k] || 0);
    return { rends: n('rends'), puppets: n('puppets'), wagerProfit: n('wagerProfit'), oldAge: n('oldAge'), fastWin: !!s.fastWin, hosts: s.hosts.length - (from.hosts || 0) };
  }
  // New Game over a game that is not finished goes on with its worm: another one is chosen only after an end, won or lost
  unfinishedWorm() { try { const id = JSON.parse(localStorage.getItem(RUN_KEY))?.run?.parasite; return PARASITES[id] ? id : null; } catch (e) { return null; } }
  // New parasites are the profile's as soon as their task is done, in the middle of a run too. They wait in
  // run.unlockNews until the note in the corner has told of them (App.tellUnlocks).
  checkUnlocks() {
    const r = this.run, m = this.meta; if (!this.achOpen()) return;
    const now = this.achStats(), won = Object.keys(PARASITES).filter(id => !m.parasites.includes(id) && PARASITES[id].count?.(now) >= PARASITES[id].of);
    if (!won.length) return;
    m.parasites.push(...won); m.newParasites = [...(m.newParasites || []), ...won]; this.saveMeta();
    r.unlocked = [...(r.unlocked || []), ...won]; r.unlockNews = [...(r.unlockNews || []), ...won];
  }
  takeUnlocks(save = true) { const r = this.run, n = r?.unlockNews || []; if (n.length) { r.unlockNews = []; if (save) this.saveRun(); } return n; } // (a fight is never saved half way)

  // ---------- end of run ----------
  endRun(result) {
    const r = this.run, s = r.stats, m = this.meta;
    this.checkUnlocks();
    const unlocks = r.unlocked || []; // everything this run has unlocked, also what was already told on the way
    m.runs++; if (r.decreeStep > 0) m.achievements = true; // (a run saved before the tasks were hidden)
    if (result.win) m.wins++;
    // dying early does not skip the lessons: the next run opens the hamlet one place at a time again,
    // until a first run has got far enough to have seen every building (or won)
    if (result.win || !r.tutorial) m.tutorialDone = true;
    const dec = [];
    if (m.wins >= 1 && !m.decrees.includes('skulls')) { m.decrees.push('skulls'); dec.push('skulls'); }
    if (m.runs >= 3 && !m.decrees.includes('saints')) { m.decrees.push('saints'); dec.push('saints'); }
    m.bestYear = Math.max(m.bestYear, Math.floor(r.year));
    m.lastUnlocks = unlocks;
    this.saveMeta();
    // every body of the run, the one still worn included (kept apart from stats.hosts, which the Eye Swarm unlock counts)
    const bodies = [...(s.hosts || []), ...(this.host ? [this.bodyRecord(this.host, result.win ? 'stands' : 'lord')] : [])];
    const summary = { result, unlocks, untold: this.takeUnlocks(), decrees: dec, run: r, bodies };
    this.clearRun();
    return summary;
  }
}

const strongest = (types) => types.filter(t => ENEMIES[t]).sort((a, b) => ENEMIES[b].hp - ENEMIES[a].hp)[0] || PEOPLE.bellAbbot[0];
function weighted(obj, filter) {
  const keys = Object.keys(obj).filter(k => !filter || filter(k));
  if (!keys.length) return null;
  let tot = 0; for (const k of keys) tot += obj[k];
  let x = Math.random() * tot;
  for (const k of keys) { x -= obj[k]; if (x <= 0) return k; }
  return keys[0];
}

function titleFor(type, zone) {
  const A = { purge: ['The Burning of', 'The Cleansing of', 'The Purge of'], horde: ['The Endless Tide at', 'The Swarm at', 'The Tide of'] , hunt: ['The Hunt in', 'Beast of', 'The Thing in'], siege: ['Siege of', 'The Fall of', 'The Storming of'], ritual: ['The Choir of', 'Rites at', 'The Vigil of'] }[type];
  const B = ['the Drowned Abbey', 'Bell-Tower Wake', 'the Ash Procession', 'Saint Orrin\'s Gate', 'the Low Chapel', 'Gallows Hill', 'the Ossuary', 'the Tithe-Barn', 'Black Mill', 'the Weeping Bridge', 'the Charnel Fields', 'the Pilgrim Road', 'Hollow Cross'];
  return pick(A) + ' ' + pick(zone?.names || B);
}

function makePast(arche, w) {
  const P = {
    guard: ['Stood forty winters on the wall of ' + w.name + '.', 'Once let a beggar die at the gate, and still dreams of it.'],
    pilgrim: ['Walked from the coast to the black shrine barefoot.', 'Seeks a saint who answers. You will do.'],
    ringer: ['Has rung the bells since childhood. Deaf in one ear.', 'Rang the death-knell for their own family.'],
    butcher: ['Can open a pig in one stroke. Has opened men too.', 'Sold meat no one asked questions about.'],
    monk: ['Took a vow of silence after the fire.', 'Copied forbidden books by candlelight.'],
    hunter: ['Tracks wolves through the snow for coin.', 'Lost two fingers to something that was not a wolf.'],
    widow: ['Buried three husbands. Mourned one.', 'Keeps a knife under the pillow and uses it.'],
    squire: ['Served a knight who died a coward.', 'Wants glory more than air.'],
    gravedigger: ['Knows every corpse in the parish by name.', 'Has dug their own grave, just in case.'],
    witch: ['Brews draughts for the sick and the cruel alike.', 'Was burned once. Survived.'],
  }[arche] || ['Nobody remembers their past.'];
  return pick(P);
}
