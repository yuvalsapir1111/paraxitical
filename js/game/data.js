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
  contractsAt: 3,     // fights finished before the Lord offers contracts (the hard kind 2 fights later, the elite 4)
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

export const RULES = {
  runYears: 250,
  refundRate: 0.4,             // LE back when leaving a host in town
  satDecayPerYear: 1.0,
  titheEvery: 40,              // (old) every N satisfaction gained → tithe; replaced by boons
  boonEvery: 90,               // every N favour gained, the Lord offers a choice of boons
  titheLE: 70,
  lePerKill: 1,
  wagerReturnBonus: 0.2,       // LE profit on a won wager (on top of the stake)
  focusMax: 100,
  focusRegen: 14,              // per second
};

// Three things tell one body from another, and its years (December 29; Wits, Will and the special traits are gone). Raw 3 to 20, shown as 1 to 10
export const STAT_KEYS = ['might', 'vigor', 'grace'];

// ---------- Worlds ----------
// like: what its bodies are better and worse at (added to each body's stats, and shown on its gate). life: the ages they die at, first and last
// palette: sky top, sky bottom, fog, ground, stone, accent (moon / light)
export const WORLDS = [
  {
    id: 'oruth', name: 'Oruth', epithet: 'The Bell-Cities', like: { might: 4 }, life: [56, 78], tier: 2,
    palette: { skyTop: 0x0b0f0e, skyBot: 0x26302c, fog: 0x1b2420, ground: 0x2f3532, stone: 0x4a5250, accent: 0x9fd3a8, cloth: 0x5a2020 },
    style: 'spires', roster: { grunt: 4, archer: 2, zealot: 2, knight: 2, brute: 1 }, boss: 'bellAbbot',
    lore: 'Towers of black bells ring every hour for a god that is not yours.',
  },
  {
    id: 'vhal', name: 'Vhal Marrow', epithet: 'The Bone Marshes', like: { vigor: 4 }, life: [37, 55], tier: 1,
    palette: { skyTop: 0x080b0a, skyBot: 0x1f2b22, fog: 0x18241c, ground: 0x263023, stone: 0x3a4436, accent: 0x7fbf8a, cloth: 0x3e5b4a },
    style: 'marsh', roster: { ghoul: 4, grunt: 3, archer: 2, brute: 2 }, boss: 'motherHooks',
    lore: 'Stilt-villages over black water, where the drowned are fished up and eaten.',
  },
  {
    id: 'celest', name: 'Celestine Rot', epithet: 'The Rotting Choir', like: { vigor: -3 }, life: [74, 100], tier: 3,
    palette: { skyTop: 0x0d0c10, skyBot: 0x2b2830, fog: 0x221f26, ground: 0x302c33, stone: 0x56505a, accent: 0xc9c2b0, cloth: 0x6b1a1a },
    style: 'cathedral', roster: { zealot: 3, grunt: 3, archer: 2, knight: 2 }, boss: 'choirColossus',
    lore: 'An ancient choir sings without breath. Its singers rot but never stop.',
  },
  {
    id: 'kharn', name: 'Kharn Ash', epithet: 'The Iron Steppe', like: { might: 4, grace: 4 }, life: [35, 53], tier: 2,
    palette: { skyTop: 0x100b0a, skyBot: 0x3a2622, fog: 0x2a1c18, ground: 0x33282a, stone: 0x4d4040, accent: 0xd06a4a, cloth: 0x8e1b1b },
    style: 'steppe', roster: { grunt: 3, zealot: 3, archer: 3, brute: 2 }, boss: 'rivalParasite',
    lore: 'Ash-plains of horse-lords who burn their dead and their living.',
  },
  {
    id: 'ysmere', name: 'Ysmere', epithet: 'The Drowned Abbeys', like: { grace: -3 }, life: [70, 94], tier: 3,
    palette: { skyTop: 0x070b0d, skyBot: 0x1c2a2e, fog: 0x15222a, ground: 0x223036, stone: 0x3d4b52, accent: 0x8fc7c0, cloth: 0x2a3e44 },
    style: 'abbey', roster: { grunt: 3, ghoul: 2, knight: 3, archer: 2 }, boss: 'motherHooks',
    lore: 'Abbeys half sunk in a grey sea. The monks breathe water now.',
  },
  {
    id: 'gallow', name: 'Gallow Reach', epithet: 'The Hanging Woods', like: { vigor: 4, grace: 4 }, life: [48, 70], tier: 1,
    palette: { skyTop: 0x0a0c09, skyBot: 0x262b1f, fog: 0x1d2118, ground: 0x2a2e22, stone: 0x434838, accent: 0xb5c46a, cloth: 0x4b3a20 },
    style: 'woods', roster: { grunt: 4, ghoul: 3, brute: 2, archer: 1 }, boss: 'choirColossus',
    lore: 'Every tree bears a hanged man. Some of them still kick.',
  },
  {
    id: 'sepulch', name: 'Sepulchra', epithet: 'The City of Tombs', like: { vigor: -3 }, life: [68, 92], tier: 2,
    palette: { skyTop: 0x0c0a0c, skyBot: 0x2a2228, fog: 0x1f1a1e, ground: 0x2d282a, stone: 0x544a4e, accent: 0xd89a9a, cloth: 0x5a2030 },
    style: 'tombs', roster: { knight: 3, zealot: 3, grunt: 2, archer: 2 }, boss: 'bellAbbot',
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
export const TOWER = { floors: 20, relicEvery: 5 };
export const RELICS = {
  bellShard:   { name: 'Bell-Shard',   icon: 'bell',      desc: 'Spells deal +15% damage.' },
  hookChain:   { name: 'Hook-Chain',   icon: 'will',      desc: 'Grasp holds 3 seconds longer.' },
  choirTongue: { name: 'Choir-Tongue', icon: 'favour',    desc: '+20% favour from missions.' },
  rivalEye:    { name: "Rival's Eye",  icon: 'wits',      desc: '+8% critical chance for every host.' },
  ashHeart:    { name: 'Ash-Heart',    icon: 'vigor',     desc: 'Every host has +15% health.' },
  saintBone:   { name: 'Saint-Bone',   icon: 'hourglass', desc: 'Hosts age 15% slower.' },
};
// ---------- Enemies ----------
// weight: light (can be grabbed), heavy (must be grounded, knocked down or in the air), colossal (bosses)
export const ENEMIES = {
  grunt:  { name: 'Militia',   hp: 40,  dmg: 6,  speed: 2.3, range: 1.5, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0, weapon: 'sword', armor: 0 },
  archer: { name: 'Bowman',    hp: 28,  dmg: 5,  speed: 2.0, range: 9,   cd: 2.3,  weight: 'light', xp: 3, plunder: 2, scale: 0.95, weapon: 'bow', armor: 0, ranged: true },
  zealot: { name: 'Flagellant',hp: 24,  dmg: 8,  speed: 4.2, range: 1.3, cd: 0.8,  weight: 'light', xp: 3, plunder: 1, scale: 0.92, weapon: 'flail', armor: 0 },
  ghoul:  { name: 'Ghoul',     hp: 30,  dmg: 7,  speed: 3.8, range: 1.2, cd: 0.9,  weight: 'light', xp: 3, plunder: 1, scale: 0.85, weapon: 'claws', armor: 0, hunch: true },
  knight: { name: 'Templar',   hp: 115, dmg: 12, speed: 1.6, range: 1.7, cd: 1.5,  weight: 'heavy', xp: 8, plunder: 6, scale: 1.12, weapon: 'sword', armor: 0.4, shield: true },
  brute:  { name: 'Brute',     hp: 150, dmg: 17, speed: 1.4, range: 1.9, cd: 1.9,  weight: 'heavy', xp: 9, plunder: 6, scale: 1.35, weapon: 'maul', armor: 0.1 },
  // late game: the bug-humans. `from` is the year they start to appear (earlier on harder jobs), `cost` their share of a wave
  locust: { name: 'Locust-Child', hp: 22, dmg: 5, speed: 4.9, range: 1.1, cd: 0.7, weight: 'light', xp: 2, plunder: 1, scale: 0.8, weapon: 'claws', armor: 0, hunch: true, from: 25, cost: 0.6, bug: true,
            lore: 'Comes in swarms. Fast and fragile.' },
  mantis: { name: 'Mantis-Penitent', hp: 75, dmg: 15, speed: 2.8, range: 1.9, cd: 1.3, weight: 'light', xp: 6, plunder: 3, scale: 1.1, weapon: 'claws', armor: 0.1, from: 45, cost: 1.6, bug: true, lunge: true,
            lore: 'Waits, then lunges across the ground with both scythes.' },
  wasp:   { name: 'Wasp-Cantor', hp: 45, dmg: 7, speed: 2.6, range: 10, cd: 2.6, weight: 'light', xp: 6, plunder: 3, scale: 0.95, weapon: 'claws', armor: 0, ranged: true, flying: true, from: 35, cost: 3, bug: true,
            lore: 'Flies out of reach and spits acid. Swoops low now and then: hit it then, or pull it down.' },
  beetle: { name: 'Carapace Brother', hp: 230, dmg: 18, speed: 1.2, range: 1.8, cd: 2.0, weight: 'heavy', xp: 12, plunder: 8, scale: 1.3, weapon: 'maul', armor: 0.2, from: 70, cost: 3.5, bug: true, shell: true,
            lore: 'Its shell turns blows from the front. Strike its back, or knock it down.' },
  // the three zones (tools/foes). Each great one has her own people: `zone` is whose they are
  sea_shackled:  { name: 'Shackled',      zone: 'motherHooks', hp: 44,  dmg: 6,  speed: 1.9, range: 1.5, cd: 1.25, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  weapon: 'none', armor: 0 },
  sea_cannon:    { name: 'Cannoneer',     zone: 'motherHooks', hp: 32,  dmg: 9,  speed: 1.7, range: 9,   cd: 3.4,  weight: 'light', xp: 4, plunder: 2, scale: 1.0,  weapon: 'none', armor: 0, ranged: true },
  sea_anchor:    { name: 'Anchor-Hand',   zone: 'motherHooks', hp: 165, dmg: 18, speed: 1.3, range: 2.1, cd: 2.1,  weight: 'heavy', xp: 9, plunder: 6, scale: 1.3,  weapon: 'none', armor: 0.1 },
  sea_octopus:   { name: 'Drowned Preacher', zone: 'motherHooks', hp: 34, dmg: 8, speed: 3.4, range: 1.9, cd: 1.0, weight: 'light', xp: 4, plunder: 2, scale: 1.0,  weapon: 'none', armor: 0 },
  sea_helmsman:  { name: 'Helmsman',      zone: 'motherHooks', hp: 115, dmg: 12, speed: 1.6, range: 1.7, cd: 1.5,  weight: 'heavy', xp: 8, plunder: 6, scale: 1.12, weapon: 'axe',  armor: 0.4 },
  sea_netted:    { name: 'Netted',        zone: 'motherHooks', hp: 36,  dmg: 6,  speed: 2.3, range: 1.6, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0,  weapon: 'none', armor: 0 },
  sea_harpooner: { name: 'Harpooner',     zone: 'motherHooks', hp: 30,  dmg: 7,  speed: 2.0, range: 9,   cd: 2.6,  weight: 'light', xp: 3, plunder: 2, scale: 1.0,  weapon: 'none', armor: 0, ranged: true },
  sea_crab:      { name: 'Boatswain',     zone: 'motherHooks', hp: 175, dmg: 17, speed: 1.3, range: 2.0, cd: 2.0,  weight: 'heavy', xp: 9, plunder: 6, scale: 1.3,  weapon: 'none', armor: 0.2 },
  sea_lamprey:   { name: 'Lamprey Child', zone: 'motherHooks', hp: 26,  dmg: 7,  speed: 4.0, range: 1.2, cd: 0.85, weight: 'light', xp: 3, plunder: 1, scale: 0.9,  weapon: 'claws', armor: 0, hunch: true },
  sea_figurehead: { name: 'Figurehead',   zone: 'motherHooks', hp: 120, dmg: 12, speed: 1.5, range: 1.9, cd: 1.6,  weight: 'heavy', xp: 8, plunder: 6, scale: 1.15, weapon: 'none', armor: 0.4 },
  flesh_maggot:  { name: 'Maggot Novice', zone: 'choirColossus', hp: 40, dmg: 6, speed: 2.0, range: 1.4, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0, weapon: 'none', armor: 0, bug: true },
  flesh_fly:     { name: 'Fly Cantor',    zone: 'choirColossus', hp: 40, dmg: 7, speed: 2.6, range: 10,  cd: 2.6,  weight: 'light', xp: 5, plunder: 3, scale: 0.95, weapon: 'none', armor: 0, ranged: true, flying: true, bug: true },
  flesh_mantis:  { name: 'Praying Mantis', zone: 'choirColossus', hp: 70, dmg: 14, speed: 2.8, range: 1.9, cd: 1.3, weight: 'light', xp: 6, plunder: 3, scale: 1.1, weapon: 'none', armor: 0.1, bug: true, lunge: true },
  flesh_beetle:  { name: 'Reliquary Beetle', zone: 'choirColossus', hp: 190, dmg: 17, speed: 1.2, range: 1.8, cd: 2.0, weight: 'heavy', xp: 10, plunder: 7, scale: 1.3, weapon: 'none', armor: 0.2, bug: true, shell: true },
  flesh_mass:    { name: 'Congregation',  zone: 'choirColossus', hp: 210, dmg: 16, speed: 1.1, range: 1.9, cd: 2.0, weight: 'heavy', xp: 10, plunder: 7, scale: 1.3, weapon: 'none', armor: 0 },
  flesh_half:    { name: 'Half-Eaten Monk', zone: 'choirColossus', hp: 38, dmg: 6, speed: 2.2, range: 1.5, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0, weapon: 'none', armor: 0 },
  flesh_throats: { name: 'Three Throats', zone: 'choirColossus', hp: 34, dmg: 6, speed: 1.9, range: 9,   cd: 2.5,  weight: 'light', xp: 4, plunder: 2, scale: 1.0, weapon: 'none', armor: 0, ranged: true },
  flesh_hands:   { name: 'Praying Hands', zone: 'choirColossus', hp: 28, dmg: 8, speed: 4.1, range: 1.3, cd: 0.85, weight: 'light', xp: 3, plunder: 1, scale: 0.95, weapon: 'claws', armor: 0, hunch: true },
  flesh_twins:   { name: 'Two Deacons',   zone: 'choirColossus', hp: 125, dmg: 12, speed: 1.6, range: 1.7, cd: 1.5, weight: 'heavy', xp: 8, plunder: 6, scale: 1.12, weapon: 'none', armor: 0.35 },
  flesh_tick:    { name: 'Communion Tick', zone: 'choirColossus', hp: 160, dmg: 13, speed: 1.4, range: 1.6, cd: 1.7, weight: 'heavy', xp: 9, plunder: 7, scale: 1.2, weapon: 'none', armor: 0, bug: true },
  church_soldier: { name: 'Bell Soldier', zone: 'bellAbbot', hp: 42, dmg: 6, speed: 2.3, range: 1.5, cd: 1.15, weight: 'light', xp: 3, plunder: 2, scale: 1.0, weapon: 'sword', armor: 0 },
  church_bowman: { name: 'Psalm Bowman',  zone: 'bellAbbot', hp: 28, dmg: 5, speed: 2.0, range: 9, cd: 2.3, weight: 'light', xp: 3, plunder: 2, scale: 0.98, weapon: 'bow', armor: 0, ranged: true },
  church_bearer: { name: 'Cross-Bearer',  zone: 'bellAbbot', hp: 28, dmg: 8, speed: 3.8, range: 1.3, cd: 0.85, weight: 'light', xp: 3, plunder: 1, scale: 0.98, weapon: 'flail', armor: 0 },
  church_templar: { name: 'Unholy Templar', zone: 'bellAbbot', hp: 185, dmg: 18, speed: 1.4, range: 2.1, cd: 1.9, weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, weapon: 'none', armor: 0.35 },
  church_saint:  { name: 'Gilded Saint',  zone: 'bellAbbot', hp: 42, dmg: 6, speed: 2.3, range: 1.7, cd: 1.2, weight: 'light', xp: 3, plunder: 3, scale: 1.0, weapon: 'none', armor: 0 },
  church_censer: { name: 'Coal Deacon',   zone: 'bellAbbot', hp: 30, dmg: 6, speed: 1.9, range: 8, cd: 2.5, weight: 'light', xp: 4, plunder: 2, scale: 1.0, weapon: 'none', armor: 0, ranged: true },
  church_bellhead: { name: 'Bell-Head',   zone: 'bellAbbot', hp: 30, dmg: 8, speed: 4.0, range: 1.3, cd: 0.85, weight: 'light', xp: 3, plunder: 1, scale: 0.98, weapon: 'none', armor: 0 },
  church_seraph: { name: 'Fallen Seraph', zone: 'bellAbbot', hp: 195, dmg: 18, speed: 1.4, range: 2.2, cd: 2.0, weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, weapon: 'none', armor: 0.3 },
  church_gate:   { name: 'Gatekeeper',    zone: 'bellAbbot', hp: 160, dmg: 15, speed: 1.3, range: 2.1, cd: 1.9, weight: 'heavy', xp: 10, plunder: 7, scale: 1.3, weapon: 'none', armor: 0.45 },
  church_stone:  { name: 'Stone Saint',   zone: 'bellAbbot', hp: 215, dmg: 17, speed: 1.0, range: 2.1, cd: 2.2, weight: 'heavy', xp: 10, plunder: 7, scale: 1.32, weapon: 'none', armor: 0.2 },
  // one of the air for every zone
  sea_ray: { name: 'Stingray Monk', zone: 'motherHooks', hp: 46, dmg: 8, speed: 3.0, range: 1.6, cd: 1.4, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, flying: true },
  sea_jelly: { name: 'Sister Medusa', zone: 'motherHooks', hp: 38, dmg: 7, speed: 2.0, range: 7, cd: 2.4, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, ranged: true, flying: true },
  flesh_moth: { name: 'Moth Abbess', zone: 'choirColossus', hp: 44, dmg: 6, speed: 2.6, range: 8, cd: 2.6, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, ranged: true, flying: true },
  flesh_cherub: { name: 'Cherub', zone: 'choirColossus', hp: 52, dmg: 7, speed: 2.2, range: 9, cd: 2.6, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, ranged: true, flying: true },
  church_gargoyle: { name: 'Gargoyle', zone: 'bellAbbot', hp: 58, dmg: 9, speed: 2.4, range: 7, cd: 2.6, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, ranged: true, flying: true },
  church_angel: { name: 'Bone Angel', zone: 'bellAbbot', hp: 42, dmg: 7, speed: 2.6, range: 8, cd: 2.6, weight: 'light', xp: 5, plunder: 3, scale: 1.0, weapon: 'none', armor: 0, ranged: true, flying: true },
};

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
    desc: 'A giant of fused singers. It eats corpses to heal.',
    hint: 'Vortex or throw the corpses away before it feeds.',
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
  easy:   { label: "Easy",   dOff: -0.5, waves: [1, 2], years: [1, 2], mul: 1, size: 0.6 },
  medium: { label: "Medium", dOff: 1,    waves: [2, 3], years: [3, 4], mul: 2.2, size: 0.9 },
  // earned (see Game.hardOpen), so it pays well. A job of attrition since December 24: many small waves, see ATTRITION
  hard:   { label: "Hard",   dOff: 3.5, min: 6, waves: [5, 6], bossWaves: [2, 3], years: [5, 7], mul: 5, size: 0.9, grow: 0.5, hp: 0.7, dmg: 1.2, bossK: 0.4, attrition: true },
  decree: { label: "Decree", dOff: 3,    waves: [3, 4], years: [6, 8], mul: 4.5, size: 1.2 },
  tower:  { label: "Tower",  dOff: 0,    waves: [3, 4], years: [1, 1], mul: 5.5, size: 1.15 }, // the high floors of the Tower
};
// The shade of a great one, met on a hard job (December 26): bossK above is its health, and it pays this share of what the
// next great one would pay (Game.makeMission)
export const SHADE = { pay: 0.6 };
// Hard jobs wear the body down instead of out-hitting it: nothing heals between waves, and only the worm mends the wounds.
// mend: the share of full health each foe gives back when a gift (or a puppet) kills it, not the body's own blade
export const ATTRITION = { mend: 0.03 };
export const MISSION_TYPES = {
  purge:  { label: 'Purge',  waves: [2, 3], mix: null },
  horde:  { label: 'Horde',  waves: [3, 3], mix: { grunt: 4, zealot: 3, ghoul: 3 }, countMul: 1.5, hpMul: 0.7 },
  hunt:   { label: 'Hunt',   waves: [2, 2], mix: { brute: 2, knight: 2, grunt: 1 }, countMul: 0.6 },
  siege:  { label: 'Siege',  waves: [2, 3], mix: { archer: 3, knight: 2, grunt: 2 } },
  ritual: { label: 'Ritual', waves: [2, 3], mix: { zealot: 4, grunt: 2, archer: 1 } },
};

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
  boil:   { name: 'Boil',   gesture: 'Click fast',          cd: 10, icon: '✺', desc: 'Click a foe until it pops. The healthier it is, the more clicks.',      tiers: ['Boil', 'Boil spreads', 'Pops hit all'] },
  smite:  { name: 'Smite',  gesture: 'Draw a zigzag',       cd: 14, icon: 'ϟ', desc: 'The Eye\'s green lightning blasts foes apart and throws the rest into the air.', tiers: ['Strike', 'Wider strike, longer stun', 'Three strikes'] },
  puppet: { name: 'Puppet', gesture: 'Draw a spiral',       cd: 20, icon: '꩜', desc: 'Make a foe fight for you.',      tiers: ['Control 1', 'Control 3', 'Puppets explode'] },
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
// Boil: one click for every `per` health, between min and max clicks, each within `gap` seconds of the last (js/battle/input.js)
// `clicked`: how hot (0..1) the last click leaves the body; the rest of the way to bursting it goes by itself
export const BOIL = { per: 15, min: 3, max: 8, gap: 0.7, clicked: 0.6 };
// Blink (js/battle/blink.js). By tier: how long the shadow stays (s). burst, reach: what the third tier's burst hurts, and how far (m);
// least: the shortest jump (m)
export const BLINK = { secs: [2, 2.5, 2.5], burst: 20, reach: 2.6, least: 1.5 };
export const SPELL_ORDER = ['grasp', 'ground', 'vortex', 'rend', 'leech', 'sever', 'boil', 'smite', 'puppet', 'blink'];
export const TOME_SPELLS = ['vortex', 'rend', 'boil', 'sever', 'puppet', 'leech', 'smite']; // (Blink is only bought: a tome gives what it always gave)
export const TIER_COST = [0, 120, 260]; // (old flat prices; see tierPrice)
// deepening a gift costs far more than learning it: tier 2 = 250 + 2× its cost, tier 3 = 600 + 4× its cost
export const tierPrice = (learnCost, tier) => tier === 1 ? 250 + 2 * learnCost : 600 + 4 * learnCost;
// every gift is learned with worm XP in the Cathedral; each needs the ones above it
export const SKILL_TREE = {
  grasp:  { cost: 15,  req: [],                pos: [1, 0] },
  ground: { cost: 90,  req: ["grasp"],         pos: [2, 1] },
  rend:   { cost: 160, req: ["grasp"],         pos: [0, 1] },
  vortex: { cost: 220, req: ["ground"],        pos: [2, 2] },
  leech:  { cost: 140, req: ["grasp"],         pos: [1, 1] },
  smite:  { cost: 320, req: ["leech"],         pos: [1, 2] },
  sever:  { cost: 280, req: ["rend"],          pos: [0, 2] },
  boil:   { cost: 300, req: ["vortex"],        pos: [2, 3] },
  puppet: { cost: 450, req: ["sever", "boil"], pos: [1, 3] },
  blink:  { cost: 260, req: ["leech", "ground"], pos: [1.5, 1.5] }, // between the columns: the rest of the tree is as it was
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
    name: 'The Crown', where: 'Replaces the whole head', style: 'Puppets last twice as long and cost less. A body costs 10% less to keep. Host stats -20%.',
    task: 'Turn 20 foes into puppets', count: (s) => s.puppets, of: 20, good: 'Puppets last twice as long', bad: 'Your body is 20% weaker',
    did: 'You made puppets of 20 foes in one run.', mods: { upkeep: 0.9, puppetDur: 2, puppetCost: 0.6, hostStats: 0.8 },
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
      { sat: 90,  boss: 'motherHooks',   name: 'The Mother of Hooks', kin: 'THE FIRST TRAITOR', text: 'The Lord\'s first daughter, drowned and changed. Rip his soul out of her heart.' },
      { sat: 200, hp: 1.2, dmg: 1.25, boss: 'choirColossus', name: 'The Flesh Colossus', kin: 'THE SECOND TRAITOR', text: 'The Lord\'s frailest son. He swallowed a whole monastery. Cut the heart out of it.' },
      { sat: 260, dmg: 1.1, boss: 'bellAbbot',     name: 'The Bell Abbot', kin: 'THE LAST TRAITOR', text: 'The Lord\'s favourite son, who calls himself a god. Tear out his heart.' },
    ],
  },
  {
    id: 'skulls', name: 'Three Crowned Skulls',
    speech: 'THREE ENEMIES WEAR CROWNS. BRING ME THEIR SKULLS.',
    won: 'The Lord has all three crowned skulls, and nobody else dares to wear a crown.', lost: 'they still wear their crowns',
    unlock: 'Win one run.', did: 'You won a run.',
    steps: [
      { sat: 100, hp: 0.7, dmg: 0.7, boss: 'bellAbbot',     name: 'The Bell Abbot', text: 'Take the skull of the bell-crowned abbot.' },
      { sat: 210, hp: 2.2, dmg: 2, boss: 'rivalParasite', name: 'The Rival', text: 'Another master\'s worm wears a crown. Take its skull.' },
      { sat: 270, hp: 1.35, dmg: 1.5, boss: 'choirColossus', name: 'The Flesh Colossus', text: 'Tear the crowns from the fused choir.' },
    ],
  },
  {
    id: 'saints', name: 'Drown the Saints',
    speech: 'THREE FALSE SAINTS PRAY AGAINST ME. DROWN THEM ALL.',
    won: 'The three false saints are drowned. Nobody is left to pray against the Lord.', lost: 'the false saints still pray',
    unlock: 'Finish three runs.', did: 'You finished three runs.',
    steps: [
      { sat: 110, hp: 1.3, dmg: 1.2, boss: 'rivalParasite', name: 'The Rival', text: 'A rival wears a saint. Peel it off.' },
      { sat: 220, hp: 1.35, dmg: 1.4, boss: 'motherHooks',   name: 'The Mother of Hooks', text: 'She drags the faithful under. Drag her up.' },
      { sat: 280, hp: 1.35, dmg: 1.5, boss: 'choirColossus', name: 'The Flesh Colossus', text: 'End the choir that sings beneath the sea.' },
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
// goal: clean casts needed to pass · foes: who stands in the yard (kept topped up) · say: the Lord's one line
// Heavy foes are there on purpose, so the player sees what the gift does (and doesn't do) to them.
export const TRAINING = {
  grasp:  { goal: 3, foes: ['ghoul', 'grunt', 'ghoul', 'grunt', 'knight'], say: 'HOLD ONE, THEN THROW IT INTO THE OTHERS. THE BIG ONE IS TOO HEAVY.' },
  ground: { goal: 3, foes: ['knight', 'grunt', 'brute'], say: 'SMASH THEM DOWN. EVEN THE BIG ONES.' },
  rend:   { goal: 3, foes: ['grunt', 'ghoul', 'grunt', 'zealot'], say: 'HOLD ONE, THEN SHAKE IT APART.' },
  vortex: { goal: 3, foes: ['grunt', 'ghoul', 'zealot', 'grunt', 'knight'], say: 'DRAW A CIRCLE WHERE THEY CROWD.' },
  leech:  { goal: 3, foes: ['grunt', 'ghoul', 'knight'], say: 'SWIPE UP THROUGH THEM. DRINK.' },
  sever:  { goal: 3, foes: ['grunt', 'ghoul', 'grunt', 'zealot'], say: 'SLASH THROUGH A LINE OF THEM.' },
  boil:   { goal: 3, foes: ['grunt', 'knight', 'ghoul'], say: 'CLICK ONE FAST UNTIL IT BOILS. BIG ONES TAKE MORE.' },
  smite:  { goal: 3, foes: ['grunt', 'ghoul', 'archer', 'knight'], say: 'DRAW A ZIGZAG OVER THEM.' },
  puppet: { goal: 3, foes: ['grunt', 'knight', 'ghoul', 'grunt'], say: 'DRAW A SPIRAL ON ONE. MAKE IT FIGHT FOR YOU.' },
  blink:  { goal: 3, foes: ['grunt', 'ghoul', 'grunt', 'zealot'], say: 'YOU LAND AT ITS TIP. THEY STRIKE YOUR SHADOW.' },
  // advanced yards: not a gift of their own, they join gifts together. Offered once every gift in needs is owned.
  heavyHurl: { goal: 2, name: 'Heavy into heavy', icon: 'throw', needs: ['grasp', 'ground'], foes: ['knight', 'brute', 'knight'],
    say: 'ONLY A HEAVY CAN DROP A HEAVY. SMASH ONE DOWN, LIFT IT, THROW IT AT THE OTHERS.' },
};
export const trainName = (id) => TRAINING[id]?.name || SPELLS[id]?.name || id;

// ---------- The market (replaces the Smith's ranks): gear is worn by the host and rots with it ----------
// Numbers stay hidden from the player: a stall shows the piece, a line of words and up/down marks.
// stats: dmg / hp / atk / move are fractions added to the host's multiplier (0.2 = +20%), guard cuts damage taken,
// thorns returns damage, lifesteal heals from hits, cleave adds foes per swing, crit adds crit chance, reach adds range,
// ageSlow eases the decline of old age, cure takes away Plague-Touched. look: how the piece is drawn on the host.
export const GEAR_SLOTS = [
  ['weapon', 'Weapons'], ['head', 'Helmets'], ['shoulders', 'Pauldrons'], ['chest', 'Chestplates'], ['legs', 'Leggings'], ['feet', 'Footwear'], ['potion', 'Potions'],
];
// the town has three sellers; each one keeps some of the slots above as tabs inside its shop
export const SELLERS = {
  weaponsmith: { name: 'The Weaponsmith', short: 'Weapons', icon: '⚔', verb: 'Arm the host', sub: 'Steel for', slots: ['weapon'] },
  armourer:    { name: 'The Armourer', short: 'Armour', icon: '⛨', verb: 'Armour the host', sub: 'Iron and leather for', slots: ['head', 'shoulders', 'chest', 'legs', 'feet'] },
  apothecary:  { name: 'The Apothecary', short: 'Potions', icon: '⚗', verb: 'Drink for one mission', sub: 'Draughts for', slots: ['potion'] },
};
export const GEAR = {
  // weapons: kind is what the host swings in battle; after: how many great ones must be dead before it is sold (Game.gearLocked)
  rustSword:  { slot: 'weapon', kind: 'sword', name: 'Rusted Sword', cost: 0, starter: true, desc: 'Whatever the body was holding.', stats: {}, look: { blade: '#8a8478', hilt: '#5a4632' } },
  woodAxe:    { slot: 'weapon', kind: 'axe', name: 'Woodsman\'s Axe', cost: 0, starter: true, desc: 'Notched from honest work.', stats: {}, look: { blade: '#7d7a72', hilt: '#6b4a2a' } },
  oldSpear:   { slot: 'weapon', kind: 'spear', name: 'Old Spear', cost: 0, starter: true, desc: 'A long stick with a point.', stats: { reach: 0.4 }, look: { blade: '#8a8478', hilt: '#6b4a2a' } },
  cleaver:    { slot: 'weapon', kind: 'axe', name: 'Butcher\'s Cleaver', cost: 150, desc: 'Heavy and square. Bites deep.', stats: { dmg: 0.2 }, look: { blade: '#a9a59a', hilt: '#3e2a1c', wide: true } },
  pike:       { slot: 'weapon', kind: 'spear', name: 'Pilgrim\'s Pike', cost: 250, desc: 'Keeps them at a distance.', stats: { dmg: 0.12, reach: 0.7 }, look: { blade: '#b8b4aa', hilt: '#4b3520', tassel: '#7a1e1e' } },
  longsword:  { slot: 'weapon', kind: 'sword', name: 'Templar Longsword', cost: 625, after: 1, desc: 'Fine steel. Finds the gaps in armour.', stats: { dmg: 0.3, crit: 0.05 }, look: { blade: '#d6d4cc', hilt: '#b89a52', long: true } },
  bloodDrinker: { slot: 'weapon', kind: 'sword', name: 'The Blood-Drinker', cost: 730, after: 1, desc: 'Every cut it makes feeds the one who holds it.', stats: { dmg: 0.2, lifesteal: 0.06 }, look: { blade: '#5a0d10', hilt: '#2a1a14', veins: '#c43a3a' } },
  maul:       { slot: 'weapon', kind: 'maul', name: 'Gravel Maul', cost: 870, after: 2, desc: 'Slow. Hits everyone standing near.', stats: { dmg: 0.45, atk: -0.15, cleave: 1 }, look: { blade: '#5e5a52', hilt: '#4b3520' } },
  // helmets
  leatherCap: { slot: 'head', name: 'Leather Cap', cost: 40, desc: 'Better than nothing. Barely.', stats: { guard: 0.05 }, look: { kind: 'cap', c: '#6b4a2a', c2: '#4a3020' } },
  sallet:     { slot: 'head', name: 'Sallet', cost: 230, desc: 'A swept steel helm with a narrow eye-slit.', stats: { guard: 0.1 }, look: { kind: 'sallet', c: '#8f969c', c2: '#5d6368' } },
  greatHelm:  { slot: 'head', name: 'Great Helm', cost: 585, desc: 'A bucket of iron. Blows ring off it; so does sight.', stats: { guard: 0.15, move: -0.05 }, look: { kind: 'great', c: '#7d848a', c2: '#b89a52' } },
  thornCrown: { slot: 'head', name: 'Crown of Thorns', cost: 495, desc: 'Whoever strikes the wearer bleeds too.', stats: { guard: 0.05, thorns: 0.15 }, look: { kind: 'thorns', c: '#3a2a1a', c2: '#7a1e1e' } },
  // pauldrons
  paddedPauldrons: { slot: 'shoulders', name: 'Padded Pauldrons', cost: 50, desc: 'Quilted wool. Soaks a little.', stats: { hp: 0.08 }, look: { kind: 'padded', c: '#7a6a52', c2: '#5a4a38' } },
  ironPauldrons:   { slot: 'shoulders', name: 'Iron Pauldrons', cost: 270, desc: 'Layered plates over each shoulder.', stats: { hp: 0.1, guard: 0.05 }, look: { kind: 'plates', c: '#8a9198', c2: '#5d6368' } },
  spikedPauldrons: { slot: 'shoulders', name: 'Spiked Pauldrons', cost: 320, desc: 'Grab this body and regret it.', stats: { thorns: 0.25 }, look: { kind: 'spiked', c: '#4e5358', c2: '#c9c4b8' } },
  bannerPauldron:  { slot: 'shoulders', name: 'War-Banner Pauldron', cost: 545, desc: 'A rag of a banner on a pole. The swing carries further.', stats: { cleave: 1 }, look: { kind: 'banner', c: '#7d848a', c2: '#7a1e1e' } },
  // chestplates
  gambeson:   { slot: 'chest', name: 'Gambeson', cost: 60, desc: 'Thick quilted coat.', stats: { hp: 0.12 }, look: { kind: 'quilt', c: '#8a7a5e', c2: '#6a5a42' } },
  hauberk:    { slot: 'chest', name: 'Chain Hauberk', cost: 320, desc: 'Rings of iron to the thigh.', stats: { hp: 0.25 }, look: { kind: 'chain', c: '#8a9198', c2: '#4e5358' } },
  barbedMail: { slot: 'chest', name: 'Barbed Mail', cost: 625, desc: 'Chain woven with hooks. Attackers tear themselves.', stats: { hp: 0.15, thorns: 0.25 }, look: { kind: 'barbed', c: '#6e757b', c2: '#7a1e1e' } },
  templarPlate: { slot: 'chest', name: 'Templar Plate', cost: 790, desc: 'A breastplate with a red cross. Heavy; the arms tire.', stats: { hp: 0.35, guard: 0.1, atk: -0.1 }, look: { kind: 'plate', c: '#b4b9bd', c2: '#8e1b1b' } },
  // leggings
  breeches:   { slot: 'legs', name: 'Wool Breeches', cost: 30, desc: 'Warm, at least.', stats: { hp: 0.05 }, look: { kind: 'cloth', c: '#4a4f4c', c2: '#343a37' } },
  chausses:   { slot: 'legs', name: 'Chain Chausses', cost: 250, desc: 'Mail for the legs.', stats: { hp: 0.1, guard: 0.05 }, look: { kind: 'chain', c: '#8a9198', c2: '#4e5358' } },
  splintGreaves: { slot: 'legs', name: 'Bone-Splint Greaves', cost: 290, desc: 'Splints of bone hold up old knees. Age weighs less.', stats: { ageSlow: 0.5 }, look: { kind: 'splint', c: '#d8cdb4', c2: '#4a3020' } },
  // footwear
  sandals:    { slot: 'feet', name: 'Gladiator Sandals', cost: 30, desc: 'Light on the feet.', stats: { move: 0.1 }, look: { kind: 'sandals', c: '#7a5232', c2: '#4a3020' } },
  hobnails:   { slot: 'feet', name: 'Hobnail Boots', cost: 60, desc: 'Sure footing.', stats: { move: 0.05, hp: 0.05 }, look: { kind: 'boots', c: '#4a3020', c2: '#2a1a10' } },
  runners:    { slot: 'feet', name: 'Courier\'s Boots', cost: 320, desc: 'Soft soles. The whole body moves quicker.', stats: { move: 0.15, atk: 0.1 }, look: { kind: 'tall', c: '#5a3a22', c2: '#b89a52' } },
  sabatons:   { slot: 'feet', name: 'Iron Sabatons', cost: 255, desc: 'Plated feet. Planted, and slow.', stats: { guard: 0.08, move: -0.05 }, look: { kind: 'sabatons', c: '#8a9198', c2: '#5d6368' } },
  // potions: drunk before the next mission, used up by it
  blackDraught: { slot: 'potion', name: 'Black Draught', cost: 35, desc: 'The body swings faster for one mission.', stats: { atk: 0.2 }, look: { c: '#1a1a1a' } },
  ironTincture: { slot: 'potion', name: 'Tincture of Iron', cost: 35, desc: 'The skin hardens for one mission.', stats: { guard: 0.15 }, look: { c: '#5d6368' } },
  bloodCup:     { slot: 'potion', name: 'Blood Cup', cost: 40, desc: 'Hits heal the body, for one mission.', stats: { lifesteal: 0.08 }, look: { c: '#8e1b1b' } },
};
// the plain-word marks a stall shows instead of numbers
export const GEAR_WORDS = { dmg: 'Damage', hp: 'Health', guard: 'Armour', atk: 'Swing speed', move: 'Speed', thorns: 'Hurts attackers', lifesteal: 'Heals on hit', cleave: 'Hits more foes', crit: 'Critical hits', reach: 'Reach', ageSlow: 'Ages well' };
export const STARTER_WEAPON = { sword: 'rustSword', axe: 'woodAxe', spear: 'oldSpear' };

// ---------- Wager contracts: the Lord offers a few bets on how a fight goes ----------
// A style contract asks for kills of one cause; it is offered only once its spells are owned.
// per: how many of the mission's foes the request may ask for (kept low so it is always possible).
export const CONTRACT_STYLES = [
  { id: 'slam',   cause: 'impact', needs: ['grasp'],          text: (n) => `Slam ${n} foes to death`, verb: 'slammed', icon: 'grasp' },
  { id: 'fling',  cause: 'crash',  needs: ['grasp'], throwLv: 1, text: (n) => `Kill ${n} foes by flinging other foes into them`, verb: 'crushed', icon: 'throw', minWave: 2 },
  // (was "Kill N foes on bone spikes", offered with plain Ground before Bone spikes are learned: December 22, Y. Meushar)
  { id: 'pin',    cause: 'pinned', needs: ['ground'],         text: (n) => `Kill ${n} pinned foes (Ground them, then finish them)`, verb: 'pinned', icon: 'ground' },
  { id: 'rend',   cause: 'rend',   needs: ['rend'],           text: (n) => `Tear ${n} foes apart`, verb: 'torn', icon: 'rend' },
  { id: 'sever',  cause: 'sever',  needs: ['sever'],          text: (n) => `Cut ${n} foes in half`, verb: 'cut', icon: 'sever' },
  { id: 'vortex', cause: 'vortex', needs: ['vortex'],         text: (n) => `Catch ${n} foes in the Vortex`, verb: 'caught', icon: 'vortex' },
  { id: 'boil',   cause: 'boil',   needs: ['boil'],           text: (n) => `Boil ${n} foes until they burst`, verb: 'boiled', icon: 'boil' },
  { id: 'leech',  cause: 'leech',  needs: ['leech'],          text: (n) => `Drain ${n} foes dry`, verb: 'drained', icon: 'leech' },
  { id: 'smite',  cause: 'smite',  needs: ['smite'],          text: (n) => `Smite ${n} foes`, verb: 'smitten', icon: 'smite' },
  { id: 'puppet', cause: 'puppet', needs: ['puppet'],         text: (n) => `Let your puppets kill ${n} foes`, verb: 'betrayed', icon: 'puppet' },
];
// three kinds of card. stake: share of the mission's essence reward; win: profit on top of the stake; fav: favour multiplier
export const CONTRACT_KINDS = {
  style:   { name: 'Request', stake: 0.35, win: 0.6, fav: 1.5, frac: 0.25, min: 15, max: 4 },
  hard:    { name: 'Hard request', stake: 0.7, win: 1.0, fav: 2, frac: 0.45, min: 30, max: 7 },
  elite:   { name: 'Elite', stake: 1.0, win: 1.4, fav: 2.5, hpMul: 3.2, dmgMul: 1.5, min: 45 },
};

// ---------- The Lord's boons: each time favour crosses RULES.boonEvery, the Lord offers three and the worm picks one ----------
// kinds: relic (one of RELICS the run lacks), essence (a windfall), youth (years off the host's age), xp (worm XP)
export const BOONS = {
  relic:   { name: 'A Relic',        icon: 'relic' },
  essence: { name: 'Green Fire',     icon: 'essence', amount: (n, year) => 90 + n * 30 + Math.round(year * 0.6) },
  youth:   { name: 'Stolen Years',   icon: 'hourglass', amount: () => 8 },
  xp:      { name: 'Forbidden Lore', icon: 'xp', amount: (n) => 25 + n * 15 },
};
