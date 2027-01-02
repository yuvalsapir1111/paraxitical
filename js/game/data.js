// PARAXITICAL — content and balance data.
// Everything tunable lives here or in TUNE (the dev panel edits TUNE live).

export const DEV_BUILD = true; // set false for release: hides the dev tuning panel

// Live tuning values. The Dev Tool (js/dev/dev.js) edits these in place.
export const TUNE = {
  difficulty: 1,      // global multiplier on enemy HP, damage and count
  enemyStats: 1,      // enemy HP and damage
  enemyCount: 1,      // enemies per wave
  startLE: 1000,      // life essence at run start
  upkeep: 10,         // LE per in-game year while possessing (8 until December 29, when a strong Will and some traits added a quarter on average)
  cooldowns: 1,       // multiplier on spell cooldowns
  aging: 1,           // years per mission multiplier
  wagerMult: 1,       // multiplier on wager payouts
  contractsAt: 3,     // fights finished before the Lord offers contracts (the hard kind 2 fights later, and the vow)
  blows: 0.75,        // how hard blows land on the body (the player has no dodge: this is what one gave, a blow in four)
  xpGain: 1,
  gameSpeed: 1,
  gore: 1,            // amount of blood and gibs
};
export const TUNE_DEFAULTS = { ...TUNE };

export const TUNE_SPEC = [
  ['difficulty', 'Global difficulty', 0.25, 3, 0.05, 'x'],
  ['enemyStats', 'Enemy HP and damage', 0.25, 3, 0.05, 'x'],
  ['enemyCount', 'Enemy count per wave', 0.5, 3, 0.05, 'x'],
  ['startLE', 'Starting life essence', 200, 5000, 50, ''],
  ['upkeep', 'Upkeep per year (LE)', 0, 50, 1, ''],
  ['cooldowns', 'Spell cooldowns', 0, 3, 0.05, 'x'],
  ['aging', 'Aging speed (years per mission)', 0.25, 3, 0.05, 'x'],
  ['wagerMult', 'Wager multipliers', 0.5, 3, 0.05, 'x'],
  ['contractsAt', 'Fights before contracts', 0, 20, 1, ''],
  ['blows', 'Damage the body takes', 0.25, 2, 0.05, 'x'],
  ['xpGain', 'Worm XP gain', 0.5, 10, 0.1, 'x'],
  ['gameSpeed', 'Game speed', 0.1, 3, 0.05, 'x'],
  ['gore', 'Gore amount', 0, 3, 0.1, 'x'],
];

// The crowd (December 30, Yuval). How many foes on foot may strike the body at the same time: `young` in the opening and in the first jobs of every
// run, because a worm with one or two gifts can't hold off three. blows: how hard the blows of foes land (not of a Great One). On one line the body
// wastes no steps, so they were 1.4, then 1.15 when foes stood two abreast and went round (December 25); with three who strike and others who throw they
// are lighter again: over 21 kinds of played-out fights, 40 of each, a job costs about what it did
export const CROWD = { strikers: 3, young: 2, youngJobs: 5, blows: 0.98 };
export const RULES = {
  runYears: 270,               // (250 until December 30: every job takes more years since then, and there are as many jobs in a run as before)
  yearStep: 60,                // jobs and great ones are one point more dangerous for every so many years of the run (55 until then)
  refundRate: 0.4,             // LE back when leaving a host in town
  satDecayPerYear: 1.0,
  titheEvery: 40,              // (old) every N satisfaction gained → tithe; replaced by boons
  boonFirst: 90,               // the first gift of a run, so that one comes before the first great one
  boonEvery: 130,              // and then every N favour gained, the Lord offers a choice of boons (90 until December 30, Ofek: fewer of them)
  titheLE: 70,
  lePerKill: 1,
  wagerReturnBonus: 0.2,       // LE profit on a won wager (on top of the stake)
  focusMax: 100,
  focusRegen: 14,              // per second
};

// Three things tell one body from another, and its years (December 29; Wits, Will and the special traits are gone). Raw 3 to 20, shown as 1 to 10
export const STAT_KEYS = ['might', 'vigor', 'grace'];
// a stat as the player reads it, from 1 to 10
export const mark = (v) => Math.max(1, Math.min(10, Math.round(v / 2)));
// What a body costs (December 30, Ofek): only what is written on it. Every point of its three numbers and every year it has left, so a body
// that is better never costs less. less: keeps the average price, and how far prices spread, what they were when a world and a dice roll set them
export const BODY_PRICE = { point: 20, year: 5, less: 387, min: 60 };
export const bodyPrice = (points, years, age) => Math.max(BODY_PRICE.min, Math.round(BODY_PRICE.point * points * stageOf(age).mul / STAGES[0].mul + BODY_PRICE.year * years - BODY_PRICE.less));

// ---------- the three stages of a body's life (January 1, Ofek) ----------
// Always the same ages for every body: from 20, from 40, from 60. mul: what its Power and Health are worth then; its Attack Speed moves much less.
// Its price weighs its three numbers the same way (bodyPrice), so a body in its prime costs more than an old one with the same numbers
export const STAGES = [
  { id: 'prime', name: 'Prime', from: 20, mul: 1.1, ages: '20 to 40', color: '#ffd873' },
  { id: 'elder', name: 'Elder', from: 40, mul: 0.95, ages: '40 to 60', color: '#e09a5a' },
  { id: 'withered', name: 'Withered', from: 60, mul: 0.85, ages: '60 and up', color: '#c98a8a' },
];
export const stageOf = (age) => STAGES[age >= STAGES[2].from ? 2 : age >= STAGES[1].from ? 1 : 0];
// a body for sale is most often young, `from` to `to`; this share of them is past 40 already, with at least `left` years to go. All together they start at 28 on average
export const YOUNG = { from: 20, to: 30 };
export const OLDER = { share: 0.15, left: 14 };
// how old a body looks, 0 to 1: young until the end of its prime, and worn out a little after 60
export const ageLook = (age) => Math.min(1, Math.max(0, (age - 34) / 32));

// ---------- Worlds ----------
// like: what its bodies are better and worse at (added to each body's stats, and shown on its gate). life: the ages they die at, first and last
// (about a fifth shorter since December 30, Ofek: a run goes through more bodies. 2 years more since January 1, when the youngest body became 20 and not 16. 70 on average since later that day, and every world reaches 60: Ofek wants the last stage to be seen)
// palette: sky top, sky bottom, fog, ground, stone, accent (moon / light)
export const WORLDS = [
  {
    id: 'oruth', name: 'Oruth', epithet: 'The Bell-Cities', like: { might: 4 }, life: [63, 79], tier: 2,
    palette: { skyTop: 0x0b0f0e, skyBot: 0x26302c, fog: 0x1b2420, ground: 0x2f3532, stone: 0x4a5250, accent: 0x9fd3a8, cloth: 0x5a2020 },
    style: 'spires', boss: 'bellAbbot',
    lore: 'Towers of black bells ring every hour for a god that is not yours.',
  },
  {
    id: 'vhal', name: 'Vhal Marrow', epithet: 'The Bone Marshes', like: { vigor: 4 }, life: [58, 69], tier: 1,
    palette: { skyTop: 0x080b0a, skyBot: 0x1f2b22, fog: 0x18241c, ground: 0x263023, stone: 0x3a4436, accent: 0x7fbf8a, cloth: 0x3e5b4a },
    style: 'marsh', boss: 'motherHooks',
    lore: 'Stilt-villages over black water, where the drowned are fished up and eaten.',
  },
  {
    id: 'celest', name: 'Celestine Rot', epithet: 'The Rotting Choir', like: { vigor: -3 }, life: [69, 87], tier: 3,
    palette: { skyTop: 0x0d0c10, skyBot: 0x2b2830, fog: 0x221f26, ground: 0x302c33, stone: 0x56505a, accent: 0xc9c2b0, cloth: 0x6b1a1a },
    style: 'cathedral', boss: 'choirColossus',
    lore: 'An ancient choir sings without breath. Its singers rot but never stop.',
  },
  {
    id: 'kharn', name: 'Kharn Ash', epithet: 'The Iron Steppe', like: { might: 4, grace: 4 }, life: [57, 67], tier: 2,
    palette: { skyTop: 0x100b0a, skyBot: 0x3a2622, fog: 0x2a1c18, ground: 0x33282a, stone: 0x4d4040, accent: 0xd06a4a, cloth: 0x8e1b1b },
    style: 'steppe', boss: 'rivalParasite',
    lore: 'Ash-plains of horse-lords who burn their dead and their living.',
  },
  {
    id: 'ysmere', name: 'Ysmere', epithet: 'The Drowned Abbeys', like: { grace: -3 }, life: [67, 84], tier: 3,
    palette: { skyTop: 0x070b0d, skyBot: 0x1c2a2e, fog: 0x15222a, ground: 0x223036, stone: 0x3d4b52, accent: 0x8fc7c0, cloth: 0x2a3e44 },
    style: 'abbey', boss: 'motherHooks',
    lore: 'Abbeys half sunk in a grey sea. The monks breathe water now.',
  },
  {
    id: 'gallow', name: 'Gallow Reach', epithet: 'The Hanging Woods', like: { vigor: 4, grace: 4 }, life: [61, 75], tier: 1,
    palette: { skyTop: 0x0a0c09, skyBot: 0x262b1f, fog: 0x1d2118, ground: 0x2a2e22, stone: 0x434838, accent: 0xb5c46a, cloth: 0x4b3a20 },
    style: 'woods', boss: 'choirColossus',
    lore: 'Every tree bears a hanged man. Some of them still kick.',
  },
  {
    id: 'sepulch', name: 'Sepulchra', epithet: 'The City of Tombs', like: { vigor: -3 }, life: [66, 82], tier: 2,
    palette: { skyTop: 0x0c0a0c, skyBot: 0x2a2228, fog: 0x1f1a1e, ground: 0x2d282a, stone: 0x544a4e, accent: 0xd89a9a, cloth: 0x5a2030 },
    style: 'tombs', boss: 'bellAbbot',
    lore: 'A city where the dead outnumber the living a thousand to one, and vote.',
  },
];

export const NAMES_FIRST = ['Aldric', 'Bertil', 'Cael', 'Dagny', 'Edda', 'Fenwick', 'Gisla', 'Hrothgar', 'Isolde', 'Jory', 'Kettil', 'Lioba', 'Marek', 'Nessa', 'Osric', 'Petra', 'Quill', 'Rowan', 'Sigrun', 'Tobin', 'Ulla', 'Vaclav', 'Wynn', 'Ysolt', 'Brannoc', 'Ciaran', 'Morwen', 'Thane', 'Agna', 'Ebbe'];
export const NAMES_LAST = ['the Tanner', 'of the Ditch', 'Ashborn', 'Crowe', 'the Younger', 'Half-Hand', 'Mudfoot', 'the Pious', 'Greymantle', 'Bellwright', 'the Drowned', 'Gallowsby', 'Hookjaw', 'the Quiet', 'Saltmarrow', 'Thornwood', 'the Lame', 'Blackwater', 'Candlewick', 'of Nine Graves'];

export const OMENS = [
  'A crow followed the birth-cart for three days.',
  'Born during an eclipse, with a caul over the face.',
  'Survived a winter alone in a well.',
  'Kills rats with bare hands. Laughs while doing it.',
  'Has never once been seen to sleep.',
  'Sings to the dead in the ossuary.',
  'Was struck by lightning and kept walking.',
  'Their mother died cursing their name.',
  'Dogs will not go near them.',
  'Wears a saint\'s finger on a cord.',
  'Has a twin who was never found.',
  'Drinks more than any three men.',
  'Bears a brand they will not explain.',
  'Once carried an ox out of a fire.',
  'Speaks in their sleep in a tongue no one knows.',
];

// ---------- Host classes: every kind of body has one gift of its own ----------
export const CLASSES = {
  butcher:     { name: 'Rage',         icon: 'rage',   desc: 'Below 30% health: +50% damage.' },
  gravedigger: { name: 'Grave-Robber', icon: 'coin',   desc: '+50% essence from every kill.' },
  hunter:      { name: 'Nimble',       icon: 'dodge',  desc: 'Dodges 25% of blows.' },
  guard:       { name: 'Shield',       icon: 'shield', desc: 'Blocks the first blow of every wave.' },
  pilgrim:     { name: 'Faith',        icon: 'faith',  desc: 'Slowly heals during battle.' },
  ringer:      { name: 'Toll',         icon: 'bell',   desc: 'Every 6th blow rings out and stuns nearby foes.' },
  monk:        { name: 'Focus',        icon: 'focus',  desc: 'Spells recharge 25% faster.' },
  widow:       { name: 'Mercy',        icon: 'mercy',  desc: 'Instantly kills foes below 15% health.' },
  squire:      { name: 'Glory',        icon: 'glory',  desc: 'Attacks faster as the carnage grows (up to +40%).' },
  witch:       { name: 'Hex',          icon: 'hex',    desc: 'Spells deal +25% damage.' },
};

// ---------- The Tower: twenty floors, relics on every fifth (kept only if you cash out) ----------
// le: what the n-th floor pays, le[0] + n * le[1]. It is the place to come for essence (January 1, Ofek: nobody had a reason to go in)
export const TOWER = { floors: 20, relicEvery: 5, le: [40, 18] };
export const RELICS = {
  bellShard:   { name: 'Bell-Shard',   icon: 'bell',      desc: 'Spells deal +15% damage.' },
  hookChain:   { name: 'Hook-Chain',   icon: 'will',      desc: 'Grasp holds 3 seconds longer.' },
  choirTongue: { name: 'Choir-Tongue', icon: 'favour',    desc: '+20% favour from missions.' },
  rivalEye:    { name: "Rival's Eye",  icon: 'wits',      desc: '+8% critical chance for every host.' },
  ashHeart:    { name: 'Ash-Heart',    icon: 'vigor',     desc: 'Every host has +15% health.' },
  saintBone:   { name: 'Saint-Bone',   icon: 'hourglass', desc: 'Hosts age 15% slower.' },
  // (December 30, Omer: more things that last the whole run. The numbers are in RELIC, below)
  ferryCoin:   { name: "Ferryman's Coin", icon: 'essence', desc: '+15% essence from missions.' },
  mothWing:    { name: 'Moth-Wing',    icon: 'speed',     desc: 'Spells recharge 10% faster.' },
  gallowsHand: { name: 'Gallows-Hand', icon: 'might',     desc: 'Thrown foes are hurt 20% more.' },
};
export const RELIC = { ferryCoin: 0.15, mothWing: 0.1, gallowsHand: 0.2 };
// ---------- Enemies ----------
// Three great ones, three peoples (December 29, voted by the team). A foe is only ever met in the land of its own great one (`zone`), or at the
// Rival's, who steals from all three. The sculpts are in tools/foes, what each does besides its plain blow in js/battle/foes.js.
// role: what it is for in a fight. Every wave, practice yard and scene asks for roles, never for names (foeOf, below)
//   soldier: the crowd   shooter: from afar   fast: gets to you first   big: a heavy that strikes hard   tough: a heavy that stands   flyer: in the air
// weight: light (can be grabbed), heavy (must be grounded, knocked down or in the air), colossal (bosses)
// skill: its own trick (SKILL), shot: what it shoots (SHOTS), blow: how it swings (js/battle/motion.js). cost: its share of a wave (1 for a light one, 3 for a heavy)
// guard: how often its shield turns a blade from the front. stone: blades only chip it, a crash cracks it
export const ENEMIES = {
  // the Mother of Hooks: everybody who ever drowned
  sea_shackled:  { name: 'Shackled',         zone: 'motherHooks', role: 'soldier', hp: 42,  dmg: 6,  speed: 2.0, range: 1.5, cd: 1.25, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  blow: 'chain', trait: 'tangle', skill: 'link', own: 'whirl', voice: 'ogre' },
  sea_netted:    { name: 'Netted',           zone: 'motherHooks', role: 'soldier', hp: 36,  dmg: 6,  speed: 2.4, range: 1.6, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  blow: 'thrust', skill: 'net', voice: 'ogre' },
  sea_cannon:    { name: 'Cannoneer',        zone: 'motherHooks', role: 'shooter', hp: 30,  dmg: 9,  speed: 1.7, range: 9,   cd: 3.4,  weight: 'light', xp: 4, plunder: 2, scale: 1.0,  ranged: true, shot: 'cannon', voice: 'ogre' },
  sea_octopus:   { name: 'Drowned Preacher', zone: 'motherHooks', role: 'fast',    hp: 30,  dmg: 7,  speed: 3.8, range: 1.7, cd: 0.95, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  skill: 'lash', blow: 'whip', voice: 'shade' },
  sea_anchor:    { name: 'Anchor-Hand',      zone: 'motherHooks', role: 'big',     hp: 155, dmg: 17, speed: 1.4, range: 2.1, cd: 2.0,  weight: 'heavy', xp: 9, plunder: 6, scale: 1.3,  armor: 0.1, skill: 'anchor', blow: 'heave', voice: 'giant' },
  sea_crab:      { name: 'Boatswain',        zone: 'motherHooks', role: 'big',     hp: 160, dmg: 16, speed: 1.3, range: 2.0, cd: 2.0,  weight: 'heavy', xp: 9, plunder: 6, scale: 1.3,  armor: 0.15, blow: 'pinch', skill: 'grip', voice: 'giant' },
  sea_helmsman:  { name: 'Helmsman',         zone: 'motherHooks', role: 'tough',   hp: 115, dmg: 12, speed: 1.6, range: 1.7, cd: 1.5,  weight: 'heavy', xp: 8, plunder: 6, scale: 1.12, armor: 0.25, guard: 0.45, skill: 'wheel', blow: 'wheel', voice: 'ogre' },
  sea_jelly:     { name: 'Sister Medusa',    zone: 'motherHooks', role: 'flyer',   hp: 40,  dmg: 10, speed: 2.2, range: 7,   cd: 2.2,  weight: 'light', xp: 6, plunder: 3, scale: 1.0,  cost: 3, ranged: true, flying: true, blow: 'rake', shot: 'spark', voice: 'shade' },
  // the Flesh Colossus: what crawls out of him
  flesh_maggot:  { name: 'Maggot Novice',    zone: 'choirColossus', role: 'soldier', hp: 40,  dmg: 6,  speed: 2.1, range: 1.4, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  blow: 'butt', trait: 'burst', skill: 'grubs', own: 'spew', voice: 'beast' },
  flesh_half:    { name: 'Half-Eaten Monk',  zone: 'choirColossus', role: 'soldier', hp: 38,  dmg: 6,  speed: 2.3, range: 1.5, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  blow: 'gnash', trait: 'feed', skill: 'bone', own: 'gnaw', voice: 'ogre' },
  flesh_throats: { name: 'Three Throats',    zone: 'choirColossus', role: 'shooter', hp: 30,  dmg: 6,  speed: 1.9, range: 9,   cd: 2.7,  weight: 'light', xp: 4, plunder: 2, scale: 1.0,  ranged: true, shot: 'bile', voice: 'beast' },
  flesh_mantis:  { name: 'Praying Mantis',   zone: 'choirColossus', role: 'fast',    hp: 56,  dmg: 11, speed: 3.0, range: 1.9, cd: 1.2,  weight: 'light', xp: 5, plunder: 3, scale: 1.1,  cost: 1.6, armor: 0.1, blow: 'scythe', lunge: true, own: 'scissor', voice: 'beast' },
  flesh_beetle:  { name: 'Reliquary Beetle', zone: 'choirColossus', role: 'big',     hp: 170, dmg: 17, speed: 1.2, range: 1.8, cd: 2.0,  weight: 'heavy', xp: 10, plunder: 7, scale: 1.3, cost: 3.3, armor: 0.1, blow: 'horn', shell: true, skill: 'ram', voice: 'beast' },
  flesh_twins:   { name: 'Two Deacons',      zone: 'choirColossus', role: 'tough',   hp: 135, dmg: 10, speed: 1.6, range: 1.7, cd: 1.5,  weight: 'heavy', xp: 8, plunder: 6, scale: 1.12, armor: 0.3, trait: 'twice', skill: 'litany', blow: 'pair', voice: 'ogre' },
  flesh_moth:    { name: 'Moth Abbess',      zone: 'choirColossus', role: 'flyer',   hp: 42,  dmg: 9,  speed: 2.6, range: 8,   cd: 2.9,  weight: 'light', xp: 6, plunder: 3, scale: 1.0,  cost: 3, ranged: true, flying: true, blow: 'rake', shot: 'dust', voice: 'bite' },
  // the Bell Abbot: his church
  church_saint:  { name: 'Gilded Saint',     zone: 'bellAbbot', role: 'soldier', hp: 38,  dmg: 6,  speed: 2.3, range: 1.7, cd: 1.2,  weight: 'light', xp: 3, plunder: 3, scale: 1.0,  trait: 'gilt', skill: 'plate', blow: 'palm', own: 'glory', voice: 'shade' },
  church_censer: { name: 'Coal Deacon',      zone: 'bellAbbot', role: 'shooter', hp: 30,  dmg: 6,  speed: 1.9, range: 8,   cd: 2.7,  weight: 'light', xp: 4, plunder: 2, scale: 1.0,  ranged: true, shot: 'coals', voice: 'ogre' },
  church_bowman: { name: 'Psalm Bowman',     zone: 'bellAbbot', role: 'shooter', hp: 28,  dmg: 5,  speed: 2.0, range: 9,   cd: 2.3,  weight: 'light', xp: 3, plunder: 2, scale: 0.98, weapon: 'bow', ranged: true, shot: 'psalm', voice: 'ogre' },
  church_bellhead: { name: 'Bell-Head',      zone: 'bellAbbot', role: 'fast',    hp: 28,  dmg: 8,  speed: 4.1, range: 1.3, cd: 0.85, weight: 'light', xp: 3, plunder: 1, scale: 0.98, skill: 'cross', blow: 'clang', own: 'toll', voice: 'shade' },
  church_templar: { name: 'Unholy Templar',  zone: 'bellAbbot', role: 'big',     hp: 160, dmg: 18, speed: 1.4, range: 2.1, cd: 1.9,  weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, cost: 3.2, armor: 0.25, skill: 'quake', blow: 'great', voice: 'giant' },
  church_seraph: { name: 'Fallen Seraph',    zone: 'bellAbbot', role: 'big',     hp: 170, dmg: 16, speed: 1.4, range: 2.2, cd: 2.0,  weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, cost: 3.3, armor: 0.15, skill: 'feathers', blow: 'wing', voice: 'giant' },
  church_stone:  { name: 'Stone Saint',      zone: 'bellAbbot', role: 'tough',   hp: 190, dmg: 16, speed: 1.0, range: 2.1, cd: 2.2,  weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, cost: 3.3, armor: 0.15, blow: 'rake', stone: true, bloodless: true, skill: 'stomp', voice: 'giant' },
  church_gate:   { name: 'Gatekeeper',       zone: 'bellAbbot', role: 'tough',   hp: 135, dmg: 14, speed: 1.3, range: 2.1, cd: 1.9,  weight: 'heavy', xp: 10, plunder: 7, scale: 1.3,  cost: 3.2, armor: 0.25, guard: 0.65, skill: 'bash', blow: 'gate', voice: 'giant' },
  church_gargoyle: { name: 'Gargoyle',       zone: 'bellAbbot', role: 'flyer',   hp: 54,  dmg: 10, speed: 2.4, range: 7,   cd: 2.9,  weight: 'light', xp: 6, plunder: 3, scale: 1.0,  cost: 3, ranged: true, flying: true, dive: true, stone: true, bloodless: true, blow: 'rake', shot: 'lead', voice: 'beast' },
  church_angel:  { name: 'Bone Angel',       zone: 'bellAbbot', role: 'flyer',   hp: 40,  dmg: 10, speed: 2.6, range: 8,   cd: 2.4,  weight: 'light', xp: 6, plunder: 3, scale: 1.0,  cost: 3, ranged: true, flying: true, blow: 'rake', shot: 'horn', voice: 'shade' },
};
for (const d of Object.values(ENEMIES)) d.armor ??= 0;

export const BOSSES = {
  bellAbbot: {
    name: 'The Bell Abbot', title: 'Keeper of the Last Bell', hp: 1100, dmg: 20, speed: 1.0, range: 2.6, cd: 2.2, scale: 2.3, xp: 80,
    desc: 'Its bell stuns the host and breaks your grip. Only thrown bodies can crack the bell.',
    hint: 'Throw enemies into the bell.',
  },
  motherHooks: {
    name: 'The Mother of Hooks', title: 'She Who Reels the Drowned', hp: 950, dmg: 15, speed: 1.2, range: 3, cd: 2.0, scale: 2.1, xp: 80,
    desc: 'Chains bind her to her brood and make her untouchable. Her hooks drag the host in.',
    hint: 'Sever the chains with a fast slash, or kill the brood.',
  },
  choirColossus: {
    name: 'The Flesh Colossus', title: 'A Thousand Fused Monks', hp: 1400, dmg: 22, speed: 0.8, range: 2.8, cd: 2.6, scale: 2.6, xp: 90,
    desc: 'It swallowed a monastery, and vermin live in all its mouths. It spits them out, and eats them back to heal.',
    hint: 'Kill the vermin before it eats them back.',
  },
  rivalParasite: {
    name: 'The Rival', title: 'Another Worm, Another Master', hp: 1000, dmg: 16, speed: 2.2, range: 2.0, cd: 1.3, scale: 1.5, xp: 90,
    desc: 'A champion ridden by another parasite. It throws its own minions and steals your grip.',
    hint: 'Ground it while it casts, and out-throw it.',
  },
};

// ---------- Missions ----------
// how hard a job is: difficulty offset, waves, years it takes and how much it pays
export const MISSION_TIERS = {
  easy:   { label: "Easy",   dOff: -0.5, waves: [1, 2], years: [2, 2], mul: 1, size: 0.6 },
  medium: { label: "Medium", dOff: 1,    waves: [2, 3], years: [4, 4], mul: 2.2, size: 0.9 },
  // earned (see Game.hardOpen), so it pays well. A job of attrition since December 24: many small waves, see ATTRITION
  hard:   { label: "Hard",   dOff: 3.5, min: 6, waves: [5, 6], bossWaves: [2, 3], years: [6, 7], mul: 5, size: 0.9, grow: 0.5, hp: 0.7, dmg: 1.2, bossK: 0.4, attrition: true },
  decree: { label: "Decree", dOff: 3,    waves: [3, 4], years: [7, 8], mul: 4.5, size: 1.2 },
  tower:  { label: "Tower",  dOff: 0,    waves: [3, 4], years: [1, 1], mul: 5.5, size: 1.15 }, // the high floors of the Tower
};
// The shade of a great one, met on a hard job (December 26): bossK above is its health, and it pays this share of what the
// next great one would pay (Game.makeMission)
export const SHADE = { pay: 0.6 };
// The fights grow with whoever has grown strong (December 30, Yuval). Once `from` great ones are dead, a job (never an easy one) and a great one
// look at how this very body, its gear and its worm would do in them (Game.readiness: 2 and more is "you'll manage"). What is over the number of its kind
// (medium, hard, decree: what a fair fight reads as there, in played-out fights) is caught up with by the share `share` and no more, so whatever
// the player buys still helps. Nobody under it meets anything harder.
// It grows step by step: one more foe in a wave (`foes` a wave at most), then every foe a little tougher and harder (`hp`, `dmg` a step). most: steps
// pay: how much more essence and XP a step brings
export const STRONG = { from: 1, medium: 2, hard: 3, decree: 1.3, share: 0.4, foes: 2, hp: 0.04, dmg: 0.05, most: 10, pay: 0.03 };
// A body in its prime is a tenth stronger than bodies were before January 1 (STAGES), so once `from` great ones are dead every foe of a medium job, a hard one
// and a great one's own is a little tougher. Added after STRONG has looked at the job: added before it, STRONG would only have grown less. Never easy jobs
export const HARDER = { from: 1, hp: 0.05, dmg: 0.05 };
// Hard jobs wear the body down instead of out-hitting it: nothing heals between waves, and only the worm mends the wounds.
// mend: the share of full health each foe gives back when a gift (or a thrall) kills it, not the body's own blade
export const ATTRITION = { mend: 0.03 };
// mix: how many of each role, from the people of the land the job is in
export const MISSION_TYPES = {
  purge:  { label: 'Purge',  waves: [2, 3], mix: { soldier: 5, shooter: 2, fast: 3, tough: 1.8, big: 1.5 } },
  horde:  { label: 'Horde',  waves: [3, 3], mix: { soldier: 5, fast: 4 }, countMul: 1.5, hpMul: 0.7 },
  hunt:   { label: 'Hunt',   waves: [2, 2], mix: { big: 2, tough: 2, soldier: 1 }, countMul: 0.6 },
  siege:  { label: 'Siege',  waves: [2, 3], mix: { shooter: 3, tough: 2, soldier: 2 } },
  ritual: { label: 'Ritual', waves: [2, 3], mix: { fast: 4, soldier: 2, shooter: 1 } },
};

// The map is three lands, one for each great one (December 29, Yuval's request). places: the film sets its jobs are fought in, lair: where
// the great one itself is met (js/world/set25.js loads them, tools/blender/sets.py and lairs.py make them). names: what its jobs are called after
export const ZONES = {
  motherHooks: {
    name: 'The Drowned Shore', lair: 'hooks', places: ['wreck', 'vhal', 'ysmere'],
    names: ['Hangman\'s Shoal', 'the Drowned Abbey', 'Hook Harbour', 'the Black Tide', 'Saint Orrin\'s Wreck', 'the Net-Menders\' Quay', 'Low Water', 'the Salt Graves', 'Gaff Island', 'the Sunken Chapel'],
    texts: {
      purge: ['The fishermen here pray to a hook. Stop them praying.', 'A ship came home with nobody alive on it. Somebody is unloading it.'],
      horde: ['The tide went out. What it left behind is walking.', 'Everyone who drowned this winter is coming up the beach.'],
      hunt: ['Something heavy drags its chain along the shore at night.', 'It pulled a whole boat under. Find it.'],
      siege: ['They hold the wreck, and they have made its guns work.', 'The harbour is shut with chains. Break in.'],
      ritual: ['They hang people from the bow and sing until the water answers.', 'Lights under the water. Somebody is calling them up.'],
    },
  },
  choirColossus: {
    name: 'The Swallowed Abbey', lair: 'maw', places: ['cloister', 'orchard', 'sepulch'],
    names: ['the Swallowed Cloister', 'the Orchard of Hands', 'the Red Refectory', 'the Breathing Dormitory', 'Saint Maw\'s Well', 'the Chewed Chapel', 'the Monks\' Garden', 'the Soft Stair', 'the Hungry Gate', 'the Warm Cellar'],
    texts: {
      purge: ['The walls of this abbey are warm. Cut until they are cold.', 'The last monks still set the table. For him.'],
      horde: ['The abbey is empty. Everyone who lived in it is outside.', 'He coughed, and they came crawling out.'],
      hunt: ['Something heavy walks the orchard at night.', 'A piece of him came loose, and it is hungry too.'],
      siege: ['They wait behind the cloister wall, and the wall waits with them.', 'Every door of this abbey has teeth. Go in anyway.'],
      ritual: ['They kneel in front of a mouth and climb in, one by one.', 'The evening prayer has not stopped for a year.'],
    },
  },
  bellAbbot: {
    name: 'The See of the False God', lair: 'belfry', places: ['gate', 'oruth', 'celest'],
    names: ['Bell-Tower Wake', 'the Abbot\'s Square', 'the Templars\' Gate', 'the Low Chapel', 'the Pilgrim Road', 'the Turned Cross', 'the Gilded Nave', 'Saint Nobody\'s Shrine', 'the Tithe-Barn', 'the Hall of Bells'],
    texts: {
      purge: ['They pray to an abbot here, and not to me.', 'His priests sell places in a heaven that he made up.'],
      horde: ['The bell rang, and the whole city is walking to it.', 'A mob with torches. A great many torches.'],
      hunt: ['His best knights are looking for you. Be found.', 'One of his templars has never lost. Ruin him.'],
      siege: ['The templars have shut the gate of the square.', 'Take the walled chapel. They have bows.'],
      ritual: ['They turn the crosses over and kneel. Interrupt them.', 'Bells ring with no ringer. The faithful follow the sound.'],
    },
  },
  rivalParasite: {
    name: 'The Rival\'s Burrow', lair: 'kharn', places: ['kharn', 'gallow'],
    names: ['Gallows Hill', 'the Ash Procession', 'the Charnel Fields', 'Black Mill', 'Hollow Cross', 'the Burnt Camp'], texts: {},
  },
};

// Whose people are met where. The Rival has none of his own: he has stolen some from each of his betters
export const PEOPLE = { motherHooks: [], choirColossus: [], bellAbbot: [], rivalParasite: ['sea_shackled', 'flesh_half', 'church_saint', 'church_bowman', 'sea_octopus', 'church_bellhead', 'sea_anchor', 'church_templar', 'flesh_twins', 'flesh_moth'] };
for (const [k, d] of Object.entries(ENEMIES)) PEOPLE[d.zone].push(k);
// the weathers an arena knows (js/world/weather.js). Rain only under open sky; what is red already gets no red dusk
export const SKIES = { wreck: ['clear', 'fog', 'rain', 'dusk'], vhal: ['clear', 'fog', 'rain', 'dusk'], ysmere: ['clear', 'fog', 'rain', 'dusk'], cloister: ['clear', 'fog'], orchard: ['clear', 'fog', 'rain'], sepulch: ['clear', 'fog', 'dusk'],
  gate: ['clear', 'fog', 'rain', 'dusk'], oruth: ['clear', 'fog', 'rain', 'dusk'], celest: ['clear', 'fog', 'dusk'], kharn: ['clear', 'fog', 'rain'], gallow: ['clear', 'fog', 'rain', 'dusk'] };
export const landAt = (place) => Object.keys(ZONES).find(k => ZONES[k].lair === place || ZONES[k].places.includes(place)) || 'bellAbbot';
export const foesOf = (land, role) => PEOPLE[land].filter(k => ENEMIES[k].role === role);
// one of a role: the i-th of its kinds (they take turns), or any of them
export function foeOf(land, role, i = Math.floor(Math.random() * 9)) { const L = foesOf(land, role); return L[i % L.length] || PEOPLE[land][0]; }

export const MISSION_TEXTS = {
  purge: [
    'The tithe-collectors have not returned from the lower wards.',
    'Burn the heretic miller and anyone who defends him.',
    'A village refused the Lord\'s name. Remind them.',
    'Clear the pilgrim road of those who walk it.',
    'Someone has been lighting candles in the wrong order.',
  ],
  horde: [
    'A procession that never ends is coming down the hill.',
    'The plague pits have opened. Something crawls out.',
    'The graveyard is emptying itself.',
    'A mob with torches. A great many torches.',
  ],
  hunt: [
    'The baron\'s sons went hunting. Now they are being hunted.',
    'Something heavy walks the orchard at night.',
    'The ox-men of the quarry have stopped working.',
    'Find what crushed the watch-house.',
  ],
  siege: [
    'Take the walled chapel. They have bows.',
    'A fortified mill guards the river crossing.',
    'The templars have barricaded the bridge.',
    'Storm the tithe-barn. It is full of soldiers.',
  ],
  ritual: [
    'Bells ring with no ringer in the drowned abbey.',
    'The wells taste of copper. Find the singers below.',
    'Lights in the ossuary at night.',
    'A saint\'s corpse walks, and the faithful follow.',
  ],
};

// a great one met on a Hard job is only its shade: the real one dies once, on its Decree's own mission
export const BOSS_MISSION_TEXTS = {
  bellAbbot: 'The great bell tolls for you. A shade of its keeper walks here.',
  motherHooks: 'Fishermen pull up bodies with hooks in them. Her shade is near.',
  choirColossus: 'A shade of the fused monks walks here, still singing.',
  rivalParasite: 'A shade of the Rival wears a champion here. It knows you are coming.',
};

// ---------- Spells ----------
export const SPELLS = {
  // Grasp and Rend share one hold, and each has its own recharge (js/battle/grab.js). Grasp is lifting and throwing, and it
  // is made stronger along two paths, bought apart: Grip (its tiers: how many foes at once) and Throw (THROW below)
  grasp:  { name: 'Grasp',  gesture: 'Hold, flick, let go', cd: 5, hold: 6, icon: '✋', desc: 'Grab a foe and throw it.',       tiers: ['Grab 1 foe', 'Grab 3 foes at once', 'Grab 6 foes at once'] },
  ground: { name: 'Ground', gesture: 'Swipe down on a foe', cd: 6,  icon: '⤓', desc: 'Smash a foe into the ground. Now you can lift heavy enemies: ground one, then grab it while it is down.',   tiers: ['Smash', 'Bone spikes', 'Spike field'] },
  vortex: { name: 'Vortex', gesture: 'Draw a circle',       cd: 16, icon: '◎', desc: 'A whirl that lifts foes and holds them helpless. They drop out stunned.', tiers: ['Whirl', 'Bigger, longer whirl', 'Whirl bursts, stunning all'] },
  rend:   { name: 'Rend',   gesture: 'Hold + shake',        cd: 5,  icon: '⚔', desc: 'Tear a held foe apart.',     tiers: ['Tear', 'Blood spray', 'One shake splits'] },
  leech:  { name: 'Leech',  gesture: 'Swipe up',            cd: 10, icon: '⤒', desc: 'Blood lines drain a whole group and feed your body. The first two that die on a line give you a burst of health.', tiers: ['4 foes, 7s. The first 2 deaths: +10 health each', '9s, the lines heal more', 'A death gives fire, and its line leaps on'] },
  sever:  { name: 'Sever',  gesture: 'Slash',               cd: 9,  icon: '⟋', desc: 'Cut every foe on a line.',       tiers: ['Cut', 'Double cut', 'Burning cut'] },
  boil:   { name: 'Boil',   gesture: 'Click fast',          cd: 7,  icon: '✺', desc: 'Click a foe until it pops. The healthier it is, the more clicks.',      tiers: ['Boil', 'Boil spreads', 'Pops hit all'] },
  smite:  { name: 'Smite',  gesture: 'Draw a zigzag',       cd: 12, icon: 'ϟ', desc: 'The Eye\'s green lightning blasts foes apart and throws the rest into the air.', tiers: ['Strike', 'Wider strike, longer stun', 'Three strikes'] },
  puppet: { name: 'Summon Thrall', short: 'Thrall', gesture: 'Draw a spiral', cd: 25, icon: '꩜', desc: 'Your old bodies rise and fight beside you. Draw it anywhere. You can\'t hurt them.', tiers: ['3 thralls for 10s', '12s, they hit harder', '14s, they burst at the end'] },
  blink:  { name: 'Blink',  gesture: 'Draw a V',            cd: 15, icon: 'V', desc: 'Stand somewhere else at once: at the tip of the V. Your shadow stays behind, and the foes nearer to it than to you strike it instead.', tiers: ['A shadow for 2s', 'The shadow stays 2.5s', 'The shadow bursts'] },
};
// Grasp's Throw path, once a gift of its own (Hurl, until December 27). run.throwLv 0..3; 0 = the throw every worm has.
// By level: how fast a body flies (share of the flick), what a crash or a landing hurts, and what a slam hurts; the third level also explodes
export const THROW = { name: 'Throw', cost: 40, speed: [0.65, 1, 1, 1], least: [10, 14, 14, 14], hurt: [1, 1, 1.5, 1.5], slam: [1, 1, 1.3, 1.3],
  tiers: ['Throws fly 50% harder', 'Throws hurt 50% more', 'Thrown foes explode'] };
// Leech. By tier: how long the lines last (s) and the share of the body's health each gives a second. foes: the most lines at any
// moment; burst: the health a foe gives when it dies on a line, bursts: how many foes of one swipe give it; reach: how far around
// the swipe it takes them (m); leap: how far a line jumps
export const LEECH = { foes: 4, time: [7, 9, 9], sip: [0.01, 0.014, 0.014], burst: 10, bursts: 2, reach: 5, leap: 7, essence: 5 };
// Vortex, by tier: how big the whirl is (m). reach: whom it takes, burst: how far the third tier's end reaches (both times that size)
export const VORTEX = { radius: [3.6, 5, 5], reach: 1.1, burst: 1.25 };
// Smite, by tier: how wide the strike is (m). dmg: what it does at its edge, near: how much more in its middle; boss: to a great one
export const SMITE = { radius: [3.2, 3.8, 3.8], dmg: 75, near: 35, boss: 40 };
// Boil: one click for every `per` health, between min and max clicks, each within `gap` seconds of the last (js/battle/input.js)
// `clicked`: how hot (0..1) the last click leaves the body; the rest of the way to bursting it goes by itself
export const BOIL = { per: 15, min: 3, max: 8, gap: 0.7, clicked: 0.6 };
// Blink (js/battle/blink.js). By tier: how long the shadow stays (s). burst, reach: what the third tier's burst hurts, and how far (m);
// least: the shortest jump (m)
export const BLINK = { secs: [2, 2.5, 2.5], burst: 20, reach: 2.6, least: 1.5 };
// Summon Thrall (js/battle/thralls.js; its id is still `puppet`, so that saved runs keep it). n: how many rise. By tier: how long they stay (s)
// and how hard they hit. hp and dmg are shares of what a common foe of the same fight has. burst, reach: the third tier's burst, each (m)
export const THRALL = { n: 3, secs: [10, 12, 14], dmg: [1.6, 2, 2], hp: 1.3, speed: 3.6, burst: 25, reach: 2.6, glow: 0.28 };
export const SPELL_ORDER = ['grasp', 'ground', 'vortex', 'rend', 'leech', 'sever', 'boil', 'smite', 'puppet', 'blink'];
export const TOME_SPELLS = ['vortex', 'rend', 'boil', 'sever', 'puppet', 'leech', 'smite']; // (Blink is only bought: a tome gives what it always gave)
export const TIER_COST = [0, 120, 260]; // (old flat prices; see tierPrice)
// deepening a gift costs far more than learning it: tier 2 = 250 + 2× its cost, tier 3 = 600 + 4× its cost
export const tierPrice = (learnCost, tier) => tier === 1 ? 250 + 2 * learnCost : 600 + 4 * learnCost;
// every gift is learned with worm XP in the Cathedral; each needs the ones above it. late: in a first run only once a great one is dead (giftWaits in game.js)
// Along each branch, the deeper a gift, the more it costs (their strength was measured, December 30: docs/game-design.md). All ten together cost what they did, 2235 XP
export const SKILL_TREE = {
  grasp:  { cost: 15,  req: [],                pos: [1.5, 0] },
  ground: { cost: 90,  req: ["grasp"],         pos: [2.5, 1] },
  rend:   { cost: 160, req: ["ground"],        pos: [3, 2] },
  vortex: { cost: 240, req: ["ground"],        pos: [2, 2] },
  leech:  { cost: 140, req: ["blink"],         pos: [0, 2] },
  smite:  { cost: 280, req: ["leech"],         pos: [0, 3], late: true },
  sever:  { cost: 320, req: ["rend"],          pos: [3, 3], late: true },
  boil:   { cost: 340, req: ["vortex"],        pos: [2, 3], late: true },
  puppet: { cost: 530, req: ["sever", "boil"], pos: [1, 3], late: true },
  blink:  { cost: 120, req: ["grasp"],         pos: [0, 1] }, // among the first ones, before the first great one (December 30, Ofek; it was 260 after Leech and Ground)
};

// The powers that are always on: bought with XP beside the tree, they work with no gesture and stay with the worm for the whole run.
// each: what one purchase adds. What the player reads about them, and their signs: js/ui/passives.js
export const PASSIVES = {
  toughBody:    { name: 'Tough Body',    max: 3, cost: [50, 150, 300], each: 0.1 },  // the body's health
  strongArms:   { name: 'Strong Arms',   max: 3, cost: [40, 120, 240], each: 0.1 },  // the body's damage
  longLife:     { name: 'Long Life',     max: 3, cost: [60, 180, 360], each: 5 },    // years added to the body's life, at once
  quickSpells:  { name: 'Quick Spells',  max: 3, cost: [40, 120, 240], each: 0.12 }, // off every cooldown
  secondChance: { name: 'Second Chance', max: 2, cost: [70, 210], price: [80, 40], health: 0.5 }, // once a fight, and the essence it takes
  lastMeal:     { name: 'Last Meal',     max: 3, cost: [50, 150, 300], each: 50 },   // essence out of a body that dies
};
// what they were called until December 28, for the runs saved before: every rank that was bought stays bought, at the same price
export const OLD_PASSIVES = { fleshward: 'toughBody', deepScry: 'strongArms', embalm: 'longLife', focusWell: 'quickSpells', cocoon: 'secondChance', thrift: 'lastMeal' };

// ---------- Town upgrades (paid with life essence; die with the host) ----------
export const UPGRADES = {
  blade:  { name: 'Whetted Steel', max: 3, cost: [40, 120, 240], desc: '+15% damage per rank.' },
  mail:   { name: 'Chain and Plate', max: 3, cost: [40, 120, 240], desc: '+15% health per rank.' },
  scar:   { name: 'Scar Ritual', max: 2, cost: [75, 225], desc: '-10% damage taken per rank.' },
  draught:{ name: 'Black Draught', max: 2, cost: [60, 180], desc: '+15% attack speed per rank.' },
  splint: { name: 'Bone Splint', max: 1, cost: [100], desc: 'Halves the decline of old age.' },
  thorns: { name: 'Barbed Mail', max: 2, cost: [70, 210], desc: 'Attackers take 25% of the damage back per rank.' },
  cup:    { name: 'Blood Cup', max: 2, cost: [80, 240], desc: 'The host heals 5% of the damage it deals per rank.' },
  banner: { name: 'War Banner', max: 1, cost: [120], desc: 'Each swing strikes one more enemy.' },
};

// ---------- Parasites (unlockable characters) ----------
// task: what wakes it (the Achievements page), done when count(Game.achStats()) reaches `of`. good, bad: its mods in a few words
export const PARASITES = {
  vermis: {
    name: 'Vermis', where: 'The skull', style: 'Balanced; full telekinesis kit.',
    good: 'The worm you know', bad: '', mods: {},
  },
  heartwyrm: {
    name: 'Heartwyrm', where: 'Buried in the chest', style: 'Hosts age 30% slower and upkeep is 30% cheaper. Spells deal 20% less.',
    task: 'Let a body die of old age', count: (s) => s.oldAge, of: 1, good: 'Bodies age 30% slower', bad: 'Spells 20% weaker',
    did: 'A body of yours lived its whole life and died of old age.', mods: { aging: 0.7, upkeep: 0.7, spellDmg: 0.8 },
  },
  graftedHand: {
    name: 'The Grafted Hand', where: 'Replaces a hand', style: 'Host melee +30%. Grasp and Rend cost half. Vortex is weaker.',
    task: 'Rend 50 foes', count: (s) => s.rends, of: 50, good: 'Your body hits 30% harder', bad: 'Vortex 40% weaker',
    did: 'You tore 50 foes apart in one run.', mods: { melee: 1.3, graspCost: 0.5, rendCost: 0.5, vortexDmg: 0.6 },
  },
  crown: {
    name: 'The Crown', where: 'Replaces the whole head', style: 'Thralls stay half as long again. A body costs 10% less to keep. Host stats -20%.',
    task: 'Raise 30 thralls', count: (s) => s.puppets, of: 30, good: 'Thralls stay 50% longer', bad: 'Your body is 20% weaker',
    did: 'You raised 30 thralls in one run.', mods: { upkeep: 0.9, thrallDur: 1.5, hostStats: 0.8 },
  },
  spineLeech: {
    name: 'Spine Leech', where: 'Coiled around the spine', style: 'Host moves and attacks 50% faster, but ages 40% faster.',
    task: 'Win a fight in 40 seconds', count: (s) => +s.fastWin, of: 1, good: 'Your body is 50% faster', bad: 'Bodies age 40% faster',
    did: 'You won a job in under 40 seconds.', mods: { haste: 1.5, aging: 1.4 },
  },
  gutMother: {
    name: 'Gut Mother', where: 'Nested in the stomach', style: 'Host heals from kills and each kill gives +2 LE. Vortex spews harder.',
    task: 'Win 400 from bets', count: (s) => s.wagerProfit, of: 400, good: 'Every kill heals your body', bad: '',
    did: 'You won 400 essence from bets in one run.', mods: { killHeal: 4, killLE: 2, vortexDmg: 1.25 },
  },
  eyeSwarm: {
    name: 'Eye Swarm', where: 'Behind the eyes', style: 'Finds stronger bodies: +3 Power on every one. Host health -20%.',
    task: 'Use 8 bodies', count: (s) => s.hosts, of: 8, good: 'You find stronger bodies', bad: 'Your body has 20% less health',
    did: 'You wore out 8 bodies in one run.', mods: { bodyMight: 3, hostHp: 0.8 },
  },
};
export const PARASITE_ORDER = ['vermis', 'heartwyrm', 'graftedHand', 'crown', 'spineLeech', 'gutMother', 'eyeSwarm'];

// ---------- Decrees ----------
// cap: the most favour jobs can pay before that great one is dead, so that waiting and farming buys no endless gifts (December 29).
// A usual run comes to the great one just under it. Raise a cap to let players prepare longer; never put it below sat.
// sat: the favour to earn for each great one, counted from the death of the one before (see Game.bossGoal). hp, dmg: how much
// stronger it is than its own numbers below; set so that the second and third of a Decree are
// each a clear step up from the last (the Abbot and the Colossus are harder by themselves than the Rival)
// name: the great one's own name, the same everywhere the player meets it. speech: the Lord says it when the run starts.
// won, lost: how the end of the run tells it (js/ui/results.js). kin: what it is to the Lord, over its name when it walks in
export const DECREES = [
  {
    id: 'bells', name: 'The Three Traitors', // (the id is older than the story: saved runs know it by this name)
    speech: 'MY CHILDREN BETRAYED ME. RIP MY SOUL OUT OF THEIR HEARTS.',
    won: 'The Lord has his whole soul back, and you are the herald of the new world that is to come.', lost: 'his traitor children still hold his soul',
    steps: [
      { sat: 90, cap: 120,  boss: 'motherHooks',   name: 'The Mother of Hooks', kin: 'THE FIRST TRAITOR', text: 'The Lord\'s first daughter, drowned and changed. Rip his soul out of her heart.' },
      { sat: 200, cap: 250, hp: 1.7, dmg: 2.4, boss: 'choirColossus', name: 'The Flesh Colossus', kin: 'THE SECOND TRAITOR', text: 'The Lord\'s frailest son. He swallowed a whole monastery. Cut the heart out of it.' },
      { sat: 260, cap: 320, hp: 1.4, dmg: 1.45, boss: 'bellAbbot',     name: 'The Bell Abbot', kin: 'THE LAST TRAITOR', text: 'The Lord\'s favourite son, who calls himself a god. Tear out his heart.' },
    ],
  },
  {
    id: 'skulls', name: 'Three Crowned Skulls',
    speech: 'THREE ENEMIES WEAR CROWNS. BRING ME THEIR SKULLS.',
    won: 'The Lord has all three crowned skulls, and nobody else dares to wear a crown.', lost: 'they still wear their crowns',
    unlock: 'Win one run.', did: 'You won a run.',
    steps: [
      { sat: 100, cap: 130, hp: 0.7, dmg: 0.7, boss: 'bellAbbot',     name: 'The Bell Abbot', text: 'Take the skull of the bell-crowned abbot.' },
      { sat: 210, cap: 260, hp: 2.2, dmg: 2, boss: 'rivalParasite', name: 'The Rival', text: 'Another master\'s worm wears a crown. Take its skull.' },
      { sat: 270, cap: 330, hp: 1.35, dmg: 1.5, boss: 'choirColossus', name: 'The Flesh Colossus', text: 'Tear the crowns from the fused choir.' },
    ],
  },
  {
    id: 'saints', name: 'Drown the Saints',
    speech: 'THREE FALSE SAINTS PRAY AGAINST ME. DROWN THEM ALL.',
    won: 'The three false saints are drowned. Nobody is left to pray against the Lord.', lost: 'the false saints still pray',
    unlock: 'Finish three runs.', did: 'You finished three runs.',
    steps: [
      { sat: 110, cap: 140, hp: 1.3, dmg: 1.2, boss: 'rivalParasite', name: 'The Rival', text: 'A rival wears a saint. Peel it off.' },
      { sat: 220, cap: 270, hp: 1.35, dmg: 1.4, boss: 'motherHooks',   name: 'The Mother of Hooks', text: 'She drags the faithful under. Drag her up.' },
      { sat: 280, cap: 340, hp: 1.35, dmg: 1.5, boss: 'choirColossus', name: 'The Flesh Colossus', text: 'End the choir that sings beneath the sea.' },
    ],
  },
];

// The lord's voice lines.
export const LORD = {
  intro: ['I AM HUNGRY.', 'YOU ARE MY MOUTH.', 'DO NOT DISAPPOINT ME, WORM.'],
  pleased: ['GOOD.', 'MORE!', 'YES!', 'SWEET.'],
  displeased: ['SLOW.', 'FASTER!', 'WEAK.', 'BORED.'],
  hostDied: ['A BROKEN TOOL.', 'FIND ANOTHER.', 'FLESH IS CHEAP. YOU ARE NOT.'],
  tithe: ['TAKE THIS. CONTINUE.', 'A CRUMB, FOR A GOOD WORM.'],
  teach: {
    grasp: 'REACH OUT WITH YOUR MIND, WORM. HOLD THEM.',
    ground: 'STRIKE DOWN WITH A SWIFT STROKE. PRESS THEM INTO THE EARTH.',
    wager: 'WAGER YOUR ESSENCE ON A MISSION. WIN, AND MY PLEASURE MULTIPLIES.',
    aging: 'YOUR HOST AGES WITH EVERY MISSION. LEAVE IT BEFORE IT ROTS, OR RIDE IT INTO THE GRAVE.',
    vortex: 'DRAW A CIRCLE. HOLD THEM HELPLESS, THEN FINISH THEM.',
    boss: 'A GREAT ONE STANDS IN MY WAY. BREAK IT.',
    tome: 'A FORBIDDEN TOME. READ IT. LEARN.',
  },
};

// ---------- Spell training: a safe little arena right after a gift is learned ----------
// goal: clean casts needed to pass · foes: who stands in the yard, by role (kept topped up) · say: the Lord's one line
// Heavy foes are there on purpose, so the player sees what the gift does (and doesn't do) to them.
export const TRAINING = {
  grasp:  { goal: 3, foes: ['fast', 'soldier', 'fast', 'soldier', 'tough'], say: 'HOLD ONE, THEN THROW IT INTO THE OTHERS. THE BIG ONE IS TOO HEAVY.' },
  ground: { goal: 3, foes: ['tough', 'soldier', 'big'], say: 'SMASH THEM DOWN. EVEN THE BIG ONES.' },
  // big: with that other gift owned too, the yard is about big foes and goes step by step: Ground, hold, shake (December 30, Ofek). goal: how many torn to pieces
  rend:   { goal: 3, foes: ['soldier', 'fast', 'soldier', 'fast'], say: 'HOLD ONE, THEN SHAKE IT APART.',
    big: { with: 'ground', steps: true, goal: 2, foes: ['big', 'tough', 'big'], say: 'SMASH A BIG ONE DOWN. THEN TEAR IT APART.' } },
  vortex: { goal: 3, foes: ['soldier', 'fast', 'fast', 'soldier', 'tough'], say: 'DRAW A CIRCLE WHERE THEY CROWD.' },
  leech:  { goal: 3, foes: ['soldier', 'fast', 'tough'], say: 'SWIPE UP THROUGH THEM. DRINK.' },
  sever:  { goal: 3, foes: ['soldier', 'fast', 'soldier', 'fast'], say: 'SLASH THROUGH A LINE OF THEM.' },
  boil:   { goal: 3, foes: ['soldier', 'tough', 'fast'], say: 'CLICK ONE FAST UNTIL IT BOILS. BIG ONES TAKE MORE.' },
  smite:  { goal: 3, foes: ['soldier', 'fast', 'shooter', 'tough'], say: 'DRAW A ZIGZAG OVER THEM.' },
  puppet: { goal: 3, foes: ['soldier', 'tough', 'fast', 'soldier'], say: 'DRAW A SPIRAL ANYWHERE. THE DEAD WILL FIGHT FOR YOU.' },
  blink:  { goal: 3, foes: ['soldier', 'fast', 'soldier', 'fast'], say: 'YOU LAND AT ITS TIP. THEY STRIKE YOUR SHADOW.' },
  // advanced yards: not a gift of their own, they join gifts together. Offered once every gift in needs is owned.
  heavyHurl: { goal: 2, name: 'Heavy into heavy', icon: 'throw', needs: ['grasp', 'ground'], foes: ['tough', 'big', 'tough'],
    say: 'ONLY A HEAVY CAN DROP A HEAVY. SMASH ONE DOWN, LIFT IT, THROW IT AT THE OTHERS.' },
};
export const trainName = (id) => TRAINING[id]?.name || SPELLS[id]?.name || id;

// ---------- The market (replaces the Smith's ranks): gear is worn by the host and rots with it ----------
// Numbers stay hidden from the player: a stall shows the piece, a line of words and up/down marks.
// stats: dmg / hp / atk / move are fractions added to the host's multiplier (0.2 = +20%), guard cuts damage taken,
// thorns returns damage, lifesteal heals from hits, cleave adds foes per swing, crit adds crit chance, reach adds range,
// ageSlow eases the decline of old age, sunder strikes through armour and shells, gift makes the worm's gifts hit harder, drag pulls the
// farthest light foe in with every drag-th blow, block stops whole blows (BLOCK, js/battle/shield.js), toll: the block rings and stuns.
// down hurts foes on the ground more, nail makes Ground hold longer, hurl makes thrown foes hurt more, ages makes the body older faster,
// ward takes that share off a great one's blows, bane hurts a great one more (the Templar's arms, from the Tower).
// feed heals a share of the health for each foe a gift kills, haste takes seconds off every gift for each foe a gift kills, quick makes the
// gifts recharge faster, mirror sends shots back, peal: every so many blows ring out and stun (js/battle/shield.js).
// weight: heavy armour slows the body and light armour quickens it (WEIGHT, below). lv: how far its seller must be built up before it is
// sold (UPGRADE). tower: the floor of the Tower to come down from alive before it is sold: a charm once, in any run (Game.towerCharms), and the
// Templar's arms in every run anew (run.towerTop).
// look: how the piece is drawn on the host.
export const GEAR_SLOTS = [
  ['weapon', 'Weapons'], ['head', 'Helmets'], ['shoulders', 'Pauldrons'], ['chest', 'Chestplates'], ['legs', 'Leggings'], ['feet', 'Footwear'], ['shield', 'Shields'], ['charm', 'Charms'], ['potion', 'Potions'],
];
// the town has three sellers; each one keeps some of the slots above as tabs inside its shop
export const SELLERS = {
  weaponsmith: { name: 'The Weaponsmith', short: 'Weapons', icon: '⚔', verb: 'Arm the host', sub: 'Steel for', slots: ['weapon'] },
  armourer:    { name: 'The Armourer', short: 'Armour', icon: '⛨', verb: 'Armour the host', sub: 'Iron and leather for', slots: ['head', 'shoulders', 'chest', 'legs', 'feet', 'shield'] },
  apothecary:  { name: 'The Apothecary', short: 'Potions', icon: '⚗', verb: 'Drink for one mission', sub: 'Draughts for', slots: ['potion', 'charm'] },
};
export const GEAR = {
  // weapons: kind is what the host swings in battle; after: how many great ones must be dead before it is sold (Game.gearLocked)
  rustSword:  { slot: 'weapon', kind: 'sword', name: 'Rusted Sword', cost: 0, starter: true, desc: 'Whatever the body was holding.', stats: {}, look: { blade: '#8a8478', hilt: '#5a4632' } },
  woodAxe:    { slot: 'weapon', kind: 'axe', name: 'Woodsman\'s Axe', cost: 0, starter: true, desc: 'Notched from honest work.', stats: {}, look: { blade: '#7d7a72', hilt: '#6b4a2a' } },
  oldSpear:   { slot: 'weapon', kind: 'spear', name: 'Old Spear', cost: 0, starter: true, desc: 'A long stick with a point.', stats: { reach: 0.4 }, look: { blade: '#8a8478', hilt: '#6b4a2a' } },
  cleaver:    { slot: 'weapon', kind: 'axe', name: 'Butcher\'s Cleaver', cost: 150, desc: 'Heavy and square. Bites deep.', stats: { dmg: 0.2 }, look: { blade: '#a9a59a', hilt: '#3e2a1c', wide: true } },
  pike:       { slot: 'weapon', kind: 'spear', name: 'Pilgrim\'s Pike', cost: 250, desc: 'Keeps them at a distance.', stats: { dmg: 0.12, reach: 0.7 }, look: { blade: '#b8b4aa', hilt: '#4b3520', tassel: '#7a1e1e' } },
  flail:      { slot: 'weapon', kind: 'flail', name: 'Flagellant\'s Flail', cost: 600, after: 1, desc: 'The ball goes round any plate, and round any shell.', stats: { sunder: 1, dmg: 0.25, atk: -0.1 }, look: { blade: '#5e5a52', hilt: '#4b3520' } },
  longsword:  { slot: 'weapon', kind: 'sword', name: 'Templar Longsword', cost: 625, tower: 10, desc: 'Fine steel. Finds the gaps in armour.', stats: { dmg: 0.3, crit: 0.05, bane: 0.25 }, look: { blade: '#d6d4cc', hilt: '#b89a52', long: true } },
  hollowStaff: { slot: 'weapon', kind: 'staff', name: 'Hollow Staff', cost: 700, after: 1, desc: 'Nothing in it but room for the worm. A poor thing to hit with.', stats: { gift: 0.2, dmg: -0.15 }, look: { blade: '#4b3520', hilt: '#4b3520' } },
  bloodDrinker: { slot: 'weapon', kind: 'sword', name: 'The Blood-Drinker', cost: 730, after: 1, desc: 'Every cut it makes feeds the one who holds it.', stats: { dmg: 0.2, lifesteal: 0.06 }, look: { blade: '#5a0d10', hilt: '#2a1a14', veins: '#c43a3a' } },
  maul:       { slot: 'weapon', kind: 'maul', name: 'Gravel Maul', cost: 870, after: 2, desc: 'Slow. Hits everyone standing near.', stats: { dmg: 0.45, atk: -0.15, cleave: 1 }, look: { blade: '#5e5a52', hilt: '#4b3520' } },
  drownedHook: { slot: 'weapon', kind: 'hook', name: 'Drowned Hook', cost: 950, after: 1, desc: 'Every third blow fetches whoever stands farthest.', stats: { dmg: 0.35, drag: 3, cleave: -9 }, look: { blade: '#5d6a6a', hilt: '#4b3520' } },
  spade:      { slot: 'weapon', kind: 'maul', name: 'Gravedigger\'s Spade', cost: 300, desc: 'Whoever lies down is as good as buried.', stats: { dmg: 0.05, down: 1 }, look: { blade: '#5e5a52', hilt: '#4b3520' } },
  twinKnives: { slot: 'weapon', kind: 'sword', name: 'Twin Knives', cost: 450, lv: 1, desc: 'Two short blades that never rest.', stats: { atk: 0.3, crit: 0.12, dmg: -0.05, reach: -0.25 }, look: { blade: '#b8b4aa', hilt: '#3e2a1c' } },
  clapper:    { slot: 'weapon', kind: 'maul', name: 'Abbey Clapper', cost: 1300, lv: 2, desc: 'The tongue of a great bell. Every fourth blow is heard by all.', stats: { dmg: 0.5, atk: -0.1, peal: 4 }, look: { blade: '#6a5a38', hilt: '#4b3520' } },
  // helmets
  leatherCap: { slot: 'head', name: 'Leather Cap', cost: 100, desc: 'Better than nothing. Barely.', stats: { guard: 0.05 }, look: { kind: 'cap', c: '#6b4a2a', c2: '#4a3020' } },
  sallet:     { slot: 'head', name: 'Sallet', cost: 230, desc: 'A swept steel helm with a narrow eye-slit.', stats: { guard: 0.1 }, look: { kind: 'sallet', c: '#8f969c', c2: '#5d6368' } },
  greatHelm:  { slot: 'head', name: 'Great Helm', cost: 585, tower: 9, desc: 'A bucket of iron. Blows ring off it; so does sight.', stats: { guard: 0.15, move: -0.05, ward: 0.12 }, look: { kind: 'great', c: '#7d848a', c2: '#b89a52' } },
  thornCrown: { slot: 'head', name: 'Crown of Thorns', cost: 495, desc: 'Whoever strikes the wearer bleeds too.', stats: { guard: 0.05, thorns: 0.15 }, look: { kind: 'thorns', c: '#3a2a1a', c2: '#7a1e1e' } },
  candleCrown: { slot: 'head', name: 'Candle Crown', cost: 420, desc: 'The worm likes the warmth. The wax runs into the eyes.', stats: { gift: 0.12 }, look: { kind: 'cap', c: '#d8c79c', c2: '#4a3020' } },
  crowMask:   { slot: 'head', name: 'Crow Mask', cost: 450, lv: 1, desc: 'A plague doctor\'s beak. It sees where to cut.', stats: { guard: 0.03, crit: 0.12 }, look: { kind: 'cap', c: '#2a2420', c2: '#4a3020' } },
  // pauldrons
  paddedPauldrons: { slot: 'shoulders', name: 'Padded Pauldrons', cost: 110, desc: 'Quilted wool. Soaks a little.', stats: { hp: 0.08 }, look: { kind: 'padded', c: '#7a6a52', c2: '#5a4a38' } },
  ironPauldrons:   { slot: 'shoulders', name: 'Iron Pauldrons', cost: 270, desc: 'Layered plates over each shoulder.', stats: { hp: 0.1, guard: 0.05 }, look: { kind: 'plates', c: '#8a9198', c2: '#5d6368' } },
  spikedPauldrons: { slot: 'shoulders', name: 'Spiked Pauldrons', cost: 320, desc: 'Grab this body and regret it.', stats: { thorns: 0.25 }, look: { kind: 'spiked', c: '#4e5358', c2: '#c9c4b8' } },
  bannerPauldron:  { slot: 'shoulders', name: 'War-Banner Pauldron', cost: 545, desc: 'A rag of a banner on a pole. The swing carries further.', stats: { cleave: 1 }, look: { kind: 'banner', c: '#7d848a', c2: '#7a1e1e' } },
  ravenMantle: { slot: 'shoulders', name: 'Raven Mantle', cost: 380, desc: 'A hundred feathers. It weighs nothing.', stats: { atk: 0.08, move: 0.08 }, look: { kind: 'padded', c: '#1c1a1e', c2: '#2c2a30' } },
  // chestplates
  gambeson:   { slot: 'chest', name: 'Gambeson', cost: 120, desc: 'Thick quilted coat.', stats: { hp: 0.12 }, look: { kind: 'quilt', c: '#8a7a5e', c2: '#6a5a42' } },
  hauberk:    { slot: 'chest', name: 'Chain Hauberk', cost: 320, desc: 'Rings of iron to the thigh.', stats: { hp: 0.25 }, look: { kind: 'chain', c: '#8a9198', c2: '#4e5358' } },
  barbedMail: { slot: 'chest', name: 'Barbed Mail', cost: 625, desc: 'Chain woven with hooks. Attackers tear themselves.', stats: { hp: 0.15, thorns: 0.25 }, look: { kind: 'barbed', c: '#6e757b', c2: '#7a1e1e' } },
  templarPlate: { slot: 'chest', name: 'Templar Plate', cost: 790, tower: 5, desc: 'A breastplate with a red cross. Heavy; the arms tire.', stats: { hp: 0.35, guard: 0.1, atk: -0.1, ward: 0.12 }, look: { kind: 'plate', c: '#b4b9bd', c2: '#8e1b1b' } },
  harness:    { slot: 'chest', name: 'Executioner\'s Harness', cost: 900, lv: 2, desc: 'Straps over bare skin. It stops nothing.', stats: { dmg: 0.35, atk: 0.12 }, look: { kind: 'barbed', c: '#33241b', c2: '#6e1f1a' } },
  // leggings
  breeches:   { slot: 'legs', name: 'Wool Breeches', cost: 100, desc: 'Warm, at least.', stats: { hp: 0.05 }, look: { kind: 'cloth', c: '#4a4f4c', c2: '#343a37' } },
  chausses:   { slot: 'legs', name: 'Chain Chausses', cost: 250, desc: 'Mail for the legs.', stats: { hp: 0.1, guard: 0.05 }, look: { kind: 'chain', c: '#8a9198', c2: '#4e5358' } },
  splintGreaves: { slot: 'legs', name: 'Bone-Splint Greaves', cost: 290, desc: 'Splints of bone hold up old knees. Age weighs less.', stats: { ageSlow: 0.5 }, look: { kind: 'splint', c: '#d8cdb4', c2: '#4a3020' } },
  wolfHide:   { slot: 'legs', name: 'Wolf-Hide Leggings', cost: 200, desc: 'The legs remember how to hunt.', stats: { move: 0.1, atk: 0.06 }, look: { kind: 'cloth', c: '#6a5c4a', c2: '#3a3026' } },
  templarCuisses: { slot: 'legs', name: 'Templar Cuisses', cost: 650, tower: 7, desc: 'Plate from the belt to the knee.', stats: { hp: 0.2, guard: 0.1, ward: 0.12 }, look: { kind: 'chain', c: '#b4b9bd', c2: '#8e1b1b' } },
  // footwear
  sandals:    { slot: 'feet', name: 'Gladiator Sandals', cost: 100, desc: 'Light on the feet.', stats: { move: 0.1 }, look: { kind: 'sandals', c: '#7a5232', c2: '#4a3020' } },
  hobnails:   { slot: 'feet', name: 'Hobnail Boots', cost: 130, desc: 'Sure footing.', stats: { move: 0.05, hp: 0.05 }, look: { kind: 'boots', c: '#4a3020', c2: '#2a1a10' } },
  runners:    { slot: 'feet', name: 'Courier\'s Boots', cost: 320, desc: 'Soft soles. The whole body moves quicker.', stats: { move: 0.15, atk: 0.1 }, look: { kind: 'tall', c: '#5a3a22', c2: '#b89a52' } },
  sabatons:   { slot: 'feet', name: 'Iron Sabatons', cost: 255, desc: 'Plated feet. Planted, and slow.', stats: { guard: 0.08, move: -0.05 }, look: { kind: 'sabatons', c: '#8a9198', c2: '#5d6368' } },
  butcherBoots: { slot: 'feet', name: 'Butcher\'s Boots', cost: 380, desc: 'They have stood in blood for years, and got to like it.', stats: { lifesteal: 0.03, hp: 0.05 }, look: { kind: 'tall', c: '#3a1a16', c2: '#6e1f1a' } },
  // shields, on the left arm beside any weapon: they stop whole blows. every: seconds until it can stop the next (none: once a wave)
  barrelLid:     { slot: 'shield', name: 'Barrel Lid', cost: 120, desc: 'It smells of herring. It stops the first blow of every wave.', stats: { block: 1 }, look: { kind: 'lid', c: '#6b4a2a', c2: '#6a5240' } },
  templarShield: { slot: 'shield', name: 'Templar Shield', cost: 400, tower: 3, every: 8, desc: 'Stops a blow, and is up again after eight breaths.', stats: { block: 1, ward: 0.12 }, look: { kind: 'heater', c: '#65201a', c2: '#b0a284' } },
  bellShield:    { slot: 'shield', name: 'Bell Shield', cost: 1200, after: 1, every: 6, desc: 'Half a church bell. Whoever strikes it hears it.', stats: { block: 1, toll: 1 }, look: { kind: 'bell', c: '#8a6a38', c2: '#46564a' } },
  drownedMirror: { slot: 'shield', name: 'Drowned Mirror', cost: 600, lv: 2, every: 3, desc: 'It gives back whatever flies at it.', stats: { mirror: 1 }, look: { kind: 'heater', c: '#5d6a6a', c2: '#46564a' } },
  // charms: small cursed things on a cord round the neck. They do what no armour does, and rot with the body that wears them
  graveNail:  { slot: 'charm', name: 'Grave Nail', cost: 250, desc: 'What it pins stays pinned.', stats: { nail: 0.6 }, look: { c: '#6b3e24' } },
  hangedRope: { slot: 'charm', name: 'Hanged Man\'s Rope', cost: 300, desc: 'It knows how a body falls.', stats: { hurl: 0.3 }, look: { c: '#8f7f5c' } },
  blackCandle: { slot: 'charm', name: 'Black Candle', cost: 500, tower: 5, desc: 'The gifts burn hotter, and so does the body.', stats: { gift: 0.25, ages: 0.2 }, look: { c: '#1a1618' } },
  jarredLeech: { slot: 'charm', name: 'Jarred Leech', cost: 700, tower: 10, desc: 'It drinks when the worm kills, and shares.', stats: { feed: 0.03 }, look: { c: '#3d5a34' } },
  crackedBell: { slot: 'charm', name: 'Cracked Bell', cost: 1500, tower: 15, desc: 'Each death rings it, and the worm wakes a little sooner.', stats: { haste: 1 }, look: { c: '#77592f' } },
  // potions: drunk before the next mission, used up by it
  blackDraught: { slot: 'potion', name: 'Black Draught', cost: 35, desc: 'The body swings faster for one mission.', stats: { atk: 0.2 }, look: { c: '#1a1a1a' } },
  ironTincture: { slot: 'potion', name: 'Tincture of Iron', cost: 35, desc: 'The skin hardens for one mission.', stats: { guard: 0.15 }, look: { c: '#5d6368' } },
  bloodCup:     { slot: 'potion', name: 'Blood Cup', cost: 40, desc: 'Hits heal the body, for one mission.', stats: { lifesteal: 0.08 }, look: { c: '#8e1b1b' } },
  wormwood:     { slot: 'potion', name: 'Wormwood', cost: 40, lv: 1, desc: 'The worm wakes hungry: its gifts hit harder for one mission.', stats: { gift: 0.25 }, look: { c: '#3d6a2a' } },
  quicksilver:  { slot: 'potion', name: 'Quicksilver', cost: 40, lv: 2, desc: 'The gifts come round faster for one mission.', stats: { quick: 0.2 }, look: { c: '#a8b0b8' } },
};
// Heavy and light armour (December 30, Omer): each piece slows or quickens the blows and the steps a little, so a whole suit is felt.
// A piece that says its own number for one of the two keeps it.
export const WEIGHT = { heavy: { atk: -0.03, move: -0.03 }, light: { atk: 0.03, move: 0.03 } };
for (const [w, ids] of Object.entries({
  heavy: ['greatHelm', 'ironPauldrons', 'bannerPauldron', 'hauberk', 'barbedMail', 'templarPlate', 'templarCuisses', 'sabatons', 'bellShield'],
  light: ['leatherCap', 'crowMask', 'paddedPauldrons', 'ravenMantle', 'gambeson', 'harness', 'breeches', 'wolfHide', 'sandals', 'runners'],
})) for (const id of ids) { const it = GEAR[id]; it.weight = w; it.stats = { ...WEIGHT[w], ...it.stats }; }
// The sellers can be built up, two steps each, and stay so in every later run (December 30: Omer, with Yuval's "you upgrade the buildings
// you like"). cost: life essence. off: what everything there costs less from then on. deed: a great one must have died first, in any run.
// Each step opens the goods marked with its number (lv) and is seen on the building (tools/blender/hamlet.py, grown)
export const UPGRADE = [{ cost: 300, off: 0.05 }, { cost: 800, off: 0.1, deed: true }];
// what a stall calls each thing a piece does. The first four are the numbers of the body's page (Game.gearGives), the rest are special
export const GEAR_WORDS = { dmg: 'Power', hp: 'Health', atk: 'Attack Speed', guard: 'Armour', move: 'Walk Speed', thorns: 'Hurts attackers', lifesteal: 'Heals on hit', cleave: 'Hits more foes', crit: 'Critical hits', reach: 'Reach', ageSlow: 'Ages well', sunder: 'Ignores armour', gift: 'Stronger gifts', drag: 'Drags foes', block: 'Blocks blows', toll: 'Stuns foes', down: 'Double on the fallen', nail: 'Ground holds longer', hurl: 'Throws hurt more', ages: 'Ages faster', feed: 'Heals on gift kill', haste: 'Gift kills recharge', quick: 'Faster recharge', ward: 'Guards from bosses', bane: 'Hurts bosses', mirror: 'Sends shots back', peal: 'Every 4th blow stuns' };
// a shield that stops a blow (js/battle/shield.js): the share of a Great One's blow that still comes through, how far the Bell Shield is heard and how long it stuns
export const BLOCK = { boss: 0.5, tollR: 4.5, tollStun: 1.2 };
// the Drowned Hook's pull: how near a foe is left alone, how far the hook reaches, how fast it draws, how long the foe is dazed
// the Drowned Mirror: how much harder a shot goes back than it came. The Abbey Clapper: how far it is heard and how long it stuns
export const MIRROR = 2.5, PEAL = { r: 4.5, stun: 1.2 };
export const DRAG = { from: 2.6, to: 13, speed: 15, stun: 0.6 };
export const STARTER_WEAPON = { sword: 'rustSword', axe: 'woodAxe', spear: 'oldSpear' };

// ---------- Wager contracts: the Lord offers a few bets on how a fight goes ----------
// A style contract asks for kills of one cause; it is offered only once its spells are owned.
// reach: the share of a fight's foes that die this way when the whole fight goes into it (measured over 184 fights, January 2, 2027: docs/game-design.md),
// so that no card asks for more than can be done. lift: the foe is held in the hand first, so a heavy one counts for half
export const CONTRACT_STYLES = [
  { id: 'slam',    cause: 'impact',  reach: 0.50, lift: true, needs: ['grasp'], text: (n) => `Slam ${n} foes to death`, verb: 'slammed', icon: 'grasp' },
  { id: 'fling',   cause: 'crash',   reach: 0.17, lift: true, needs: ['grasp'], throwLv: 1, text: (n) => `Kill ${n} foes by flinging other foes into them`, verb: 'crushed', icon: 'throw', minWave: 2 },
  // (was "Kill N foes on bone spikes", offered with plain Ground before Bone spikes are learned: December 22, Y. Meushar)
  { id: 'pin',     cause: 'pinned',  reach: 0.30,             needs: ['ground'], text: (n) => `Kill ${n} pinned foes (Ground them, then finish them)`, verb: 'pinned', icon: 'ground' },
  { id: 'rend',    cause: 'rend',    reach: 0.55, lift: true, needs: ['rend'], text: (n) => `Tear ${n} foes apart`, verb: 'torn', icon: 'rend' },
  { id: 'sever',   cause: 'sever',   reach: 0.80,             needs: ['sever'], text: (n) => `Cut ${n} foes in half`, verb: 'cut', icon: 'sever' },
  { id: 'vortex',  cause: 'vortex',  reach: 0.60,             needs: ['vortex'], text: (n) => `Catch ${n} foes in the Vortex`, verb: 'caught', icon: 'vortex' },
  { id: 'boil',    cause: 'boil',    reach: 0.40,             needs: ['boil'], text: (n) => `Boil ${n} foes until they burst`, verb: 'boiled', icon: 'boil' },
  { id: 'leech',   cause: 'leech',   reach: 0.14,             needs: ['leech'], text: (n) => `Drain ${n} foes dry`, verb: 'drained', icon: 'leech' },
  { id: 'smite',   cause: 'smite',   reach: 0.45,             needs: ['smite'], text: (n) => `Smite ${n} foes`, verb: 'smitten', icon: 'smite' },
  { id: 'puppet',  cause: 'puppet',  reach: 0.30,             needs: ['puppet'], text: (n) => `Let your thralls kill ${n} foes`, verb: 'thralled', icon: 'puppet' },
];
// three kinds of card. stake: share of the mission's essence reward; win: profit on top of the stake; fav: favour multiplier
// ask: how much of what can be done (reach) it asks for; top: never more than this share of all the foes; least: with fewer than that it is not offered
export const CONTRACT_KINDS = {
  style:   { name: 'Request', stake: 0.35, win: 0.6, fav: 1.5, ask: 0.35, top: 0.3, least: 2, min: 15, max: 4 },
  hard:    { name: 'Hard request', stake: 0.7, win: 1.0, fav: 2, ask: 0.55, top: 0.35, least: 3, min: 30, max: 7 },
  vow:     { name: 'Vow', stake: 0.7, win: 1.0, fav: 2, min: 30 }, // about how the gifts are used: VOWS below
};
// The third card (January 1, Ofek: the elite foe paid far too much for how easy it was). Each vow is about the worm's own gifts:
// without: a gift it leans on stays unused. kinds: kills by that many different gifts. burst: that many foes dead within `secs`.
// (kinds: the 4th only with `spare` more gifts to choose from, and never fewer than `foes` foes for each. burst: the 4th only with a gift that kills a crowd)
export const VOWS = { killers: ['grasp', 'rend', 'ground', 'vortex', 'leech', 'sever', 'boil', 'smite', 'puppet'], kinds: { min: 3, max: 4, spare: 3, foes: 2.5 }, burst: { secs: 2, min: 3, max: 4, crowd: ['sever', 'smite'] } };
// whose kill it was: the gift behind each cause (a blow of Ground says so itself, `gift` in js/battle/spells.js)
export const GIFT_OF = { impact: 'grasp', crash: 'grasp', ground: 'ground', spikes: 'ground', rend: 'rend', sever: 'sever', vortex: 'vortex', boil: 'boil', leech: 'leech', smite: 'smite', puppet: 'puppet', blink: 'blink' };
// the elite foe that guards the Tower's relic floors before the first great one is beaten
export const ELITE = { hpMul: 3.2, dmgMul: 1.5 };

// ---------- The Lord's boons: each time favour crosses RULES.boonEvery, the Lord offers three and the worm picks one ----------
// kinds: relic (one of RELICS the run lacks), essence (a windfall), xp (worm XP). Stolen Years, which made the body younger, is gone (December 30, Ofek)
export const BOONS = {
  relic:   { name: 'A Relic',        icon: 'relic' },
  essence: { name: 'Green Fire',     icon: 'essence', amount: (n, year) => 90 + n * 30 + Math.round(year * 0.6) },
  xp:      { name: 'Forbidden Lore', icon: 'xp', amount: (n) => 25 + n * 15 },
};
