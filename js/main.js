// PARAXITICAL — boot, state machine, frame loop, input routing, town walking.
// The App runs the game's flow from screen to screen. Its practice yard and the opening (the first run's five minutes)
// live in js/tutorial/practice.js and js/tutorial/opening.js.
import * as THREE from 'three';
import { R, initRenderer, updateCamera, setView, tick, render } from './engine/render.js';
import { BATTLE_ZOOM, LOOK25 } from './sculpt/flag.js';
import { BAKED } from './sculpt/dress25.js';
import { loadSet, setNow, LORD_EYE } from './world/set25.js';
import { cryptHere, cryptComes } from './ui/crypt.js';
import { SCENE, buildArena, placeOf, buildVoid, buildTown3D, eyeOverTown, growTown, townDisplay } from './world/scenes.js';
import { FX, initFX, clearFX, updateFX, ring, blood, possessFx } from './engine/fx.js';
import { makeHostBody } from './battle/actors.js';
import { Battle } from './battle/combat.js';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';
import { ART } from './art/art.js';
import { PUPPET } from './art/puppet.js';
import { HOSTART } from './art/hostart.js';
import { initAudio, playMusic, preloadMusic, riseMusic, SFX } from './engine/audio.js';
import { RULES, WORLDS, LORD, DEV_BUILD, SPELLS, TOWER, PEOPLE, foesOf, landAt } from './game/data.js';
import { initDev } from './dev/dev.js';
import { Speed, wantsBench } from './dev/speed.js';
import { Teacher, log } from './tutorial/teach.js';
import { updateGiant } from './tutorial/giant.js';
import { Coach, youMark } from './tutorial/coach.js';
import { MoveLight } from './tutorial/movelight.js';
import { MenuFight } from './battle/menufight.js';
import { GFX } from './engine/gfx.js';
import { warmFights, warmRest, warmLow, readyScene } from './engine/warm.js';
import { portraitRoom } from './ui/portraits.js';
import { askToRecord } from './ui/record.js';
import { startStats, stat, fightStart, fightEnd } from './engine/stats.js';
import { TOWN_ZOOM, TOWN_CAMY, TOWN_LOOK, MENU_PALETTE, pick } from './app-shared.js';
import { AppPractice } from './tutorial/practice.js';
import { AppOpening } from './tutorial/opening.js';
import { preloadFilm } from './tutorial/film.js';
import { preloadTraitors } from './ui/story.js';
import { winner, stageWinner } from './ui/victory.js';
import { preloadBossFilm, landFilm, startWinFilm, preloadWinFilm } from './ui/bossfilm.js';
import { updateCrawl, crawlClick } from './tutorial/crawl.js';
import { loadWither, canWither, startWither, updateWither, skipWither } from './battle/wither.js';
import { mixin } from './engine/mixin.js';

const EYE_SHOT = LOOK25 ? { pos: [0, 3, 11.5], look: [0, 1.5, -6] } : null; // the chart and the choice of a body: before the Lord's window

class App {
  constructor() {
    this.state = 'boot';
    this.game = new Game();
    this.ui = new UI(this);
    this.game.ui = this.ui;
    this.battle = null;
    this.teach = new Teacher(this); // gesture lessons, struggle hints, the playtest log (js/tutorial/teach.js)
    this.coach = new Coach(); // the opening's pictures (js/tutorial/coach.js)
    this.moveLight = new MoveLight(this); // the mouse rests on a gift in a fight: a light draws its move (js/tutorial/movelight.js)

    this.t = 0;
    this.keys = {};
    this.music = 'menu';
  }

  // ---------- flow ----------
  title() {
    this.state = 'title';
    this.teardownTown();
    buildVoid(MENU_PALETTE);
    setView('box'); R.camZoom = 1;
    this.setMusic('menu');
    this.ui.title();
    // behind the menu, a silent fight that never ends (js/battle/menufight.js)
    this.menuFight = this.menuFight || new MenuFight(this);
    if (!this.menuFight.alive) this.menuFight.start();
    document.body.classList.add('menu-fight');
    const m = this.game.meta; if (!m.tutorialDone && !m.skipLessons) BAKED.promise?.then(preloadFilm); // a first run opens with the film
  }

  // A profile's first run is the opening (js/tutorial/opening.js): the player is put straight on the floor as a worm.
  // Later runs start at the choice of a world. opening: true = play it again (Settings), false = never (its Skip).
  startRun(parasite, decree, opening) {
    const g = this.game;
    if (opening === undefined) opening = !g.meta.tutorialDone && !g.meta.skipLessons;
    if (opening) g.resetTutorial(); else { g.meta.skipLessons = true; g.saveMeta(); }
    g.clearRun();
    stat('run_start', { opening: !!opening, run: (g.meta.runs || 0) + 1, parasite, decree: opening ? 'bells' : decree });
    this.ui.missions = this.keptJobs = null; this.news = [];
    this.ui.clear();
    if (opening) { // the story is about the three traitors, so it is always that decree
      g.newRun(parasite, 'bells', true);
      return this.startOpening();
    }
    g.newRun(parasite, decree, false);
    // who speaks, what the run is for, how long there is
    this.ui.lordSpeech([g.meta.runs ? 'AGAIN, WORM.' : 'WORM. I AM YOUR LORD.', g.decree.speech, `FIND A BODY. YOU HAVE ${RULES.runYears} YEARS.`], () => this.chart());
  }

  // ---------- run flow: continuing a run, the chart, possession, the town, setting out ----------
  continueRun() {
    if (!this.game.loadRun()) { this.game.clearRun(); return this.title(); }
    try { this._continueRun(); } catch (e) {
      console.error('saved run could not be resumed', e);
      this.game.clearRun();
      this.title();
      this.ui.toast?.('That saved run was from an older version and could not be loaded. Start a new one.', 5000);
    }
  }
  // from the town to the main menu: the run is saved, and Continue comes back to the same town with the same jobs on the board (never new ones for free)
  toMenu() {
    if (this.state !== 'town' || !this.game.host) return;
    this.game.saveRun(); this.keptJobs = this.ui.missions; this.title();
  }
  _continueRun() {
    this.ui.missions = this.keptJobs || null; this.keptJobs = null;
    const r = this.game.run;
    if (r.tutorial) return this.resumeOpening(); // a reload in the middle of the opening
    if (this.game.host) this.town(); else this.chart();
  }

  // the fight behind the title is over: before the next scene is built, or it would take that scene's camera with it
  endMenuFight() { if (!this.menuFight?.alive) return; this.menuFight.stop(); document.body.classList.remove('menu-fight'); }

  chart() {
    const g = this.game;
    this.state = 'chart';
    this.endMenuFight(); clearFX(); // (no blood or limbs of the last fight on the floor of the crypt)
    this.teardownTown();
    if (!LOOK25) buildVoid(MENU_PALETTE); // (the reliquary look has the crypt instead, js/ui/crypt.js)
    R.camZoom = 1;
    this.setMusic('menu');
    if (this.audioOn) preloadMusic('town'); // the town comes next: its song is on its way before the door opens
    this.offers = g.offerWorlds();
    if (!g.canAffordAny(this.offers)) return this.endRun({ win: false, cause: 'host' }); // not even half a body's price anywhere
    const first = g.simplePick() && g.simpleOffer(this.offers);
    if (first) return this.chooseWorld(this.offers.indexOf(first.offer), first.cands);
    this.showChart();
    // (the HINTS LIE card that popped up here was removed on December 18 at the player's request)
  }
  backToChart() { this.state = 'chart'; if (!LOOK25) buildVoid(MENU_PALETTE); this.showChart(); }
  showChart() { this.crypt({ worlds: this.offers.map(o => o.id) }, () => this.ui.chart(this.offers)); }
  // a page of the crypt opens when all that stands in it has come; a player who has gone elsewhere meanwhile is not called back
  crypt(need, open) {
    if (!LOOK25 || cryptHere(need)) return open();
    const state = this.state, n = this.cryptN = (this.cryptN || 0) + 1; this.ui.loading(true, 'Lighting the candles');
    cryptComes(need).then(() => { if (n !== this.cryptN) return; this.ui.loading(false); if (this.state === state) open(); });
  }

  // simple: the three bodies of a first run, already chosen (Game.simpleOffer)
  chooseWorld(i, simple = null) {
    const offer = this.offers[i];
    this.state = 'vessel';
    this.offer = offer;
    this.cands = simple || this.game.makeCandidates(offer);
    if (!LOOK25) buildVoid(WORLDS.find(x => x.id === offer.id).palette);
    this.crypt({ bodies: this.cands }, () => { if (simple) this.ui.vesselSimple(this.cands); else this.ui.vessel(offer, this.cands); });
    SFX.whisper();
  }

  possess(cand) {
    if (this.state === 'possess') return; // it is on its way into one already: never paid for twice
    const g = this.game;
    const last = g.lastChance(cand, this.cands), le0 = g.run.le;
    if (!g.possess(cand, this.cands)) {
      const half = (this.cands || []).some(c => g.run.le >= Math.ceil(c.cost * 0.5));
      this.ui.toast(half ? 'Not enough life essence. Pick a body you can at least half pay for.' : 'Not even half the price of any body here. Try another world.', 3200); SFX.deny(); return;
    }
    if (last) setTimeout(() => this.ui.toast(`Last chance: the worm gave all ${le0} essence for ${cand.title}`, 4000), 400);
    this.state = 'possess';
    this.ui.missions = null;
    if (LOOK25) return this.ui.leap(cand, () => { if (this.state === 'possess') this.town(true); }); // the worm leaps into its chest, and it sits up on its tomb (js/ui/tombs.js)
    // the classic look's cutscene: the body stands in the void, the worm burrows in, its eyes turn green
    buildVoid(g.world.palette);
    const b = makeHostBody(g.host, g.world, null);
    b.root.position.set(0, 0, 0); b.shadow.position.set(0, 0.03, 0);
    R.actors.add(b.root); R.actors.add(b.shadow);
    R.camTargetX = R.camX = 0; R.camZoom = 2.4; R.camY = -4; R.camLook = 4;
    // a close-up needs a solid painting: without frame art, show the host's portrait instead of the cut-out pieces
    const painted = !!b.frames;
    if (!painted) { b.root.visible = false; b.shadow.visible = false; }
    this.cut = { b, t: 0, done: false };
    SFX.possess();
    this.ui.possessText(g.host, !painted);
  }
  updatePossess(dt) {
    const c = this.cut, g = this.game; if (!c) return;
    c.t += dt;
    const b = c.b;
    const fl = c.t < 1.1 ? 'stun' : c.t < 1.6 ? 'flail' : 'idle';
    b.animate(dt, { mode: fl, facing: 1 }); b.yaw.rotation.y = -0.35;
    if (c.t > 1.1 && !c.eyes) { c.eyes = true; b.setEyes('green'); possessFx(new THREE.Vector3(0, 1.8, 0.5), 1); ring(new THREE.Vector3(0, 1.8, 0.5), 0x9dffb0, 3, 0.6, false); blood(new THREE.Vector3(0, 1.8, 0.4), 20); R.shake = 0.5; }
    b.setFlash(c.t > 1.1 && c.t < 1.5 ? 1 - (c.t - 1.1) / 0.4 : 0, 0x9dffb0);
    if (c.t > 3.0 && !c.done) {
      c.done = true;
      b.root.parent?.remove(b.root); b.shadow.parent?.remove(b.shadow);
      R.camZoom = 1; R.camY = 0; R.shot = null;
      this.cut = null;
      this.town(true);
    }
  }

  // The hamlet is a single painted screen: no walking, click a building to enter it.
  town() {
    const g = this.game;
    this.opened = g.host ? g.openNext() : null; // on a first run one more place may open today
    this.state = 'town';
    if (g.host && g.run.tutorial && !g.run.tut?.arrived) { (g.run.tut ||= {}).arrived = true; g.saveRun(); stat('town_first', { secs: Math.round(performance.now() / 1000) }); } // the opening's fights are behind
    this.teardownTown();
    clearFX();
    if (LOOK25) this.townView();
    else {
      buildVoid(g.world.palette); // cheap scene behind the painting
      R.camX = R.camTargetX = 0; R.camZoom = 1; R.camY = 0;
    }
    this.setMusic('town');
    this.ui.town();
    if (g.host && !g.run.tutorial) preloadBossFilm(this, landFilm(g)); // a land has opened: its great one's film plays when the map is opened next
    if (g.run.tower && g.host) { const t = g.run.tower; this.ui.towerBreak(null, () => this.towerEmbark(g.towerFloor()), () => { g.cashOutTower(); this.ui.towerEnd(true, t, () => this.town()); }); return; } // resume a climb after a reload
    this.showNews();
  }
  // the hamlet as a 3D scene; the places to click follow its buildings (ui.town). Also when the body's own page closes (js/ui/bodyroom.js)
  townView() {
    const g = this.game;
    buildTown3D(g.world); growTown(g.meta.sellers); this.eyeOpens();
    setView('stage'); R.camZoom = TOWN_ZOOM; R.camY = TOWN_CAMY; R.camLook = TOWN_LOOK; R.shake = 0; R.punch = R.punchTarget = 0;
    updateCamera(1);
    const knight = () => { if (this.state === 'town' && SCENE.kind === 'town3d') townDisplay(makeHostBody({ stats: { might: 13, vigor: 13, grace: 10 }, look: 1, weapon: 'sword', gear: { chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' } }, g.world, null)); }; // the armourer's goods, on a dummy
    if (BAKED.ready) knight(); else BAKED.promise?.then(knight);
  }
  // the Lord's Eye over the town is as wide as he is strong. The first time after a great one has died it opens while the player looks on:
  // not behind a film, a scene or a page (run.eye: how many were dead when the player last saw it)
  eyeOpens() {
    const r = this.game.run, n = r.decreeId === 'bells' ? r.decreeStep : 1, from = Math.min(n, r.eye ?? n);
    eyeOverTown(n, from, () => this.state === 'town' && !this.ui.panelOpen && !this.ui._story && this.fellNow == null && !document.hidden, () => { r.eye = n; this.game.saveRun(); SFX.lord?.(); });
    if (from === n) r.eye = n;
  }
  // a seller has just been built up: it rises in the town once the shop's page is closed (UI.openTab)
  townGrows(seller) { growTown(this.game.meta.sellers, seller + this.game.sellerLv(seller), () => !this.ui.panelOpen); this.ui.townMoved = true; }
  // things that used to crowd the results screen are told in town instead; the tutorial shows its rules as pictures
  showNews() {
    const news = this.news || [];
    this.news = [];
    const lines = [];
    for (const n of news) if (n.lord) lines.push(n.lord);
    // the town's own places explain themselves the first time each is opened (js/ui/stations.js)
    const toasts = news.filter(n => n.toast).map(n => n.toast);
    if (toasts.length) setTimeout(() => this.ui.toast(toasts.join(' · '), Math.max(4200, ...news.map(n => n.ms || 0))), 600);
    const boons = () => this.ui.boonChoice(() => this.maybeTrain()); // the Lord's gifts come before any lesson
    const speak = () => { if (lines.length) this.ui.lordSpeech(lines, boons); else boons(); };
    const opened = this.opened; this.opened = null;
    if (opened === 'all') this.ui.townOpen(); // the last place has opened: the town is the player's
    else if (opened) { SFX.good?.(); SFX.lord?.(); }
    if (opened === 'ledger' && this.fellNow == null) return this.ui.soulScene({}, speak); // the Lord says what the hearts and the years are
    // a great one is dead: its worm goes back to the Lord
    if (this.fellNow != null) { const fell = this.fellNow; this.fellNow = null; this.ui.soulScene({ fell }, speak); } else speak();
  }
  teardownTown() { document.getElementById('labels').innerHTML = ''; R.camLook = 4; } // the 3D hamlet looks higher (town)
  rebuildHost() { if (this.state === 'town') this.ui.refreshTown(); }
  updateTown(dt) {
    const g = this.game;
    // the labels follow the 3D buildings on screen every few frames: worked out once, they were placed for a camera that
    // had not settled yet and sat over the wrong buildings (December 18 playtest)
    if ((this.labelT = (this.labelT || 0) - dt) <= 0) { this.labelT = 0.1; this.ui.relayoutTown3D?.(); }
    if (!g.host) return;
    this.refreshT = (this.refreshT || 0) + dt;
    if (this.refreshT > 0.5) { this.refreshT = 0; this.ui.refreshTown(); }
  }

  leaveHost() {
    const g = this.game;
    const refund = g.leaveHost();
    this.ui.toast(`You crawl out. +${refund} LE`);
    SFX.possess();
    this.chart();
    this.tellUnlocks(0.6);
  }
  // what was just unlocked, and what the player did for it: a small note in the corner, over whatever is on the screen
  tellUnlocks(wait = 0) { this.ui.unlockNote(this.game.takeUnlocks(this.state !== 'battle').map(u => this.ui.parasiteNote(u)), wait); }

  // a first run's FIGHT button before the Mission Board has opened: the easiest job, straight away
  quickFight() { const ms = this.ui.missions || this.game.makeMissions(); this.ui.missions = null; this.embark(ms.find(m => m.tier === 'easy') || ms[0], null); }

  // contract: a wager card from the mission board (or null). It costs its stake up front; the fight itself is not made harder.
  // fights wait for the painted enemies: a fight that starts before they load builds the 3D bodies for good
  whenArt(fn) {
    if (LOOK25 || PUPPET.ready || this._artGaveUp) return fn();
    let done = false; const go = () => { if (done) return; done = true; this.ui.loading(false); fn(); };
    this.ui.loading(true, 'Gathering the enemy');
    PUPPET.load().then(go, go);
    setTimeout(() => { if (!done) { this._artGaveUp = true; go(); } }, 15000); // a slow line never blocks the game
  }
  // Are the models of these still on their way? Asked once for each fight (what: anything that names it): a model that cannot be had never blocks the game
  foesLate(kinds, what) { if (BAKED.hasAll(kinds) || this._foesFor === what) return false; this._foesFor = what; return true; }
  whenFoes(kinds, fn) {
    let done = false; const go = () => { if (done) return; done = true; this.ui.loading(false); fn(); };
    this.ui.loading(true, 'Shaping the flesh'); BAKED.want(kinds).then(go, go); setTimeout(go, 25000);
  }
  embark(mission, contract = null) {
    if (!LOOK25 && !PUPPET.ready) return this.whenArt(() => this.embark(mission, contract));
    if (!BAKED.ready) { this.ui.loading(true, 'Shaping the flesh'); BAKED.promise.then(() => { this.ui.loading(false); this.embark(mission, contract); }); return; } // the baked 3D models
    // a fight waits for the models of everybody in it: the people of its land, and the great one himself
    const land = mission.land || landAt(placeOf(mission, this.game.world)), cast = mission.lesson ? [...foesOf(land, 'soldier'), ...foesOf(land, 'fast')] : mission.boss ? [...PEOPLE[land], mission.boss] : PEOPLE[land];
    if (this.foesLate(cast, mission)) return this.whenFoes(cast, () => this.embark(mission, contract));
    if (mission.boss) preloadTraitors(); // (the scene after the fight)
    if (mission.decree && this.game.run.decreeId === 'bells' && this.game.run.decreeStep === this.game.decree.steps.length - 1) preloadWinFilm();
    const place = placeOf(mission, this.game.world); // the film set it is fought in
    if (LOOK25 && !setNow(place) && this._setTried !== place) { this._setTried = place; this.ui.loading(true, 'Lighting the candles'); const go = () => { this.ui.loading(false); this.embark(mission, contract); this._setTried = null; }; loadSet(place).then(go, go); return; }
    const g = this.game;
    const lesson = g.run.tutorial ? mission.lesson || 0 : 0; // one of the opening's two fights (js/tutorial/opening.js)
    if (typeof contract === 'number' || (contract && contract.stake > g.run.le)) contract = null;
    const stake = contract?.stake || 0;
    this.leBefore = g.run.le;
    if (stake > 0) { SFX.thunk(); SFX.pour(1.2); } // the stake hits the table
    g.run.le -= stake;
    this.state = 'battle';
    this.teardownTown();
    clearFX();
    buildArena(g.world, place, lesson ? 'clear' : g.skyNow(mission, place));
    setView('box'); R.camZoom = BATTLE_ZOOM; R.camY = 0;
    if (LOOK25 && !lesson && g.lastJob(mission)) loadWither(); // its last job: how a body dies of age (js/battle/wither.js)
    if (LOOK25) loadWither('fall');
    const b = this.battle = new Battle(g, mission);
    if (!lesson) b.canStage = () => !this.giant && !this.training && canWither(b, 'fall');
    this.battle.stake = stake;
    this.battle.contract = contract ? { ...contract, got: 0, broken: false } : null;
    this.mission = mission; this.stake = stake; this.contract = contract;
    this.ui.battleHUD(this.battle);
    riseMusic(lesson || b.waves.length < 2 ? 1 : 0);
    this.setMusic(mission.boss || 'battle'); // a great one's own song, from the first wave on (December 29, Yuval; before, it waited for the roar)
    this.teach.battleStart();
    if (mission.tower) this.battle.host.hp = Math.max(1, Math.round(this.battle.host.hpMax * g.run.tower.hpFrac));
    log('fight_start', { missionsDone: g.run.missionsDone, tier: mission.tier || null, lesson });
    fightStart(g, mission, place, lesson);
    if (lesson) { const O = g.constructor.OPENING; b.soulPay = { from: O.le, to: O.le + O.pay }; this.startOpeningFight(lesson); } // (what the souls of this fight are worth: openingWon)
  }
  // ---------- battle flow: each frame of a fight, and its end ----------
  updateBattle(dt) {
    const b = this.battle;
    if (this.freezeT > 0) { this.freezeT -= dt; return; } // a lesson stops the world for a moment
    b.update(dt);
    if (b.asking) this.askChance(b);
    if (this.firstFight) this.updateOpeningFight(dt);
    this.heavyTeach(dt); // until a heavy foe has once been lifted, a weight shows over the one the player reaches for (js/tutorial/opening.js)
    if (!b.entrance && !b.turning && !b.harvest) this.teach.update(dt);

    SCENE.lookAt = new THREE.Vector2(b.host.pos.x / 20, 0);
    this.ui.updateGhost(b);
    if (this.giant) updateGiant(this, dt);
    else if (this.training) this.updateTraining(dt);
    else if (b.staged) startWither(this, b, () => { this.state = 'battle'; this.finishBattle(); }, b.staged);
    else if (b.finished) this.finishBattle();
  }
  // the body is down and Second Chance could bring it back: the fight stops and asks, and No is as good an answer
  askChance(b) {
    const { src, cost } = b.asking; b.asking = null;
    if (b.result || b.harvest) { b.host.hp = Math.max(1, b.host.hp); return; } // the last foe fell in the same moment: the fight is over, and won
    b.pointerLost(); this.held = true;
    this.ui.chanceAsk(cost, (yes) => { this.held = false; if (this.battle !== b) return; if (yes) b.secondChance(cost); else b.hostDies(src); });
  }
  // ---------- the stopped fight (js/ui/pause.js) ----------
  // not while a film, an entrance, a boss's turn or the end of the fight plays, nor while something else is being asked
  canPause() {
    const b = this.battle;
    return this.state === 'battle' && !!b && !this.held && !this.intro && !(this.film && !this.film.over) && !b.result && !b.entrance && !b.turning && !b.harvest && !b.staged && !b.asking;
  }
  pause() {
    if (!this.canPause()) return;
    const b = this.battle, tower = !!this.mission?.tower;
    b.pointerLost(); this.held = true; this.paused = b;
    document.body.classList.add('paused'); document.body.classList.remove('worm-cursor');
    this.ui.pausePage({ canGiveUp: !this.game.run.tutorial && !this.training && !this.giant, cost: tower ? 'Your body dies, and the Tower keeps its prizes' : 'Your body dies', stake: this.stake || 0 },
      () => this.unpause(), () => { this.unpause(); if (this.battle === b && !b.result) { b.gaveUp = true; b.hostDies(null); } }); // a fight given up is a fight lost, with all that a loss costs
  }
  unpause() {
    if (!this.paused) return;
    this.paused = null; this.held = false; document.body.classList.remove('paused'); this.ui.pausePageOff();
  }
  finishBattle() {
    const g = this.game, b = this.battle; fightEnd(b, b.gaveUp ? { killed_by: 'forfeit' } : {});
    this.battle = null;
    if (this.mission.tower) return this.finishTower(b);
    const hostName = g.host.name;
    const before = { age: g.host.age, le: this.leBefore ?? g.run.le, step: g.run.decreeStep };
    const rep = g.finishMission(this.mission, this.contract, b);
    rep.kills = b.stats.kills; rep.creative = b.stats.creative; rep.hostName = hostName;
    rep.coin = Math.round(g.run.le - (this.leBefore ?? g.run.le));
    rep.leBefore = this.leBefore; rep.leAfter = g.run.le;
    // the opening's fights have an ending of their own
    const lesson = g.run.tutorial ? this.mission.lesson || 0 : 0;
    if (lesson && !rep.hostDied && !rep.runEnd) return this.openingWon(b);
    const fell = g.run.decreeStep > before.step && g.run.decreeId === 'bells';
    if (fell && !rep.runEnd) this.fellNow = before.step;
    // (the years are on the results screen; the body's numbers are on its own page)
    const news = this.news = this.news || [];
    for (const u of rep.unlocks) news.push({ lord: LORD.teach[u] || `I TEACH YOU ${SPELLS[u].name.toUpperCase()}.` }, { toast: `${SPELLS[u].name}: ${SPELLS[u].gesture}` });
    if (rep.tome) news.push({ lord: `${LORD.teach.tome} ${SPELLS[rep.tome].name.toUpperCase()}.` }, { toast: `${SPELLS[rep.tome].name}: ${SPELLS[rep.tome].gesture}` });
    if (rep.giftsOpen && !rep.runEnd) news.push({ toast: 'The other five gifts are open in the Cathedral', ms: 7000 });
    if (rep.cause === 'age' && canWither(b)) return startWither(this, b, () => { this.afterBattle(b, rep, before, fell, hostName); });
    this.afterBattle(b, rep, before, fell, hostName);
  }
  afterBattle(b, rep, before, fell, hostName) {
    const quiet = rep.hostDied || !!b.harvest; b.dispose(); // (a great one's song ended with it: js/battle/harvest.js)
    this.ui.missions = null;
    this.state = 'results';
    if (quiet) this.setMusic('menu');
    const after = () => {
      if (rep.runEnd && fell) { // the last worm goes back too, before the end screen: the film of it, or the scene all three have
        const end = () => this.endRun(rep.runEnd), scene = () => this.ui.soulScene({ fell: before.step }, end); this.ui.clear();
        if (!rep.runEnd.win || !startWinFilm(this, (seen) => (seen ? end() : scene()))) scene(); return;
      }
      if (rep.runEnd) return this.endRun(rep.runEnd);
      if (rep.hostDied) {
        const cause = { battle: 'FELL IN BATTLE', age: 'DIED OF OLD AGE' }[rep.cause] || 'DIED';
        this.ui.clear(); this.ui.lordSpeech(rep.cause === 'age' ? [pick(LORD.hostDied)] : [`${hostName.toUpperCase()} ${cause}.`, pick(LORD.hostDied)], () => this.chart());
      }
      else if (this.game.run.slow && rep.won && rep.years && !this.game.meta.seenTips.gearTale && !this.game.meta.seenTips.bodyTale) { this.game.meta.seenTips.gearTale = true; this.game.saveMeta(); this.ui.clear(); this.ui.lifeTale(() => this.town()); } // (told once: who skipped the lessons has not seen it at the shop)
      else this.town();
    };
    const board = () => { this.ui.results(rep, after); this.tellUnlocks(2); };
    if (rep.cause === 'age') { this.ui.clear(); this.ui.lordSpeech(['THIS HOST HAS WITHERED.'], board); } else board();
  }

  // ---------- the Tower ----------
  startTower(fresh) { this.towerEmbark(this.game.startTower(fresh)); }
  towerEmbark(m) {
    this.embark(m, 0); // which carries the body's wounds from floor to floor
  }
  finishTower(b) {
    const g = this.game, hostName = g.host.name;
    const rep = g.finishTowerFloor(this.mission, b), go = () => this.afterFloor(b, rep, hostName);
    if (rep.cause === 'age' && canWither(b)) startWither(this, b, go); else go();
  }
  afterFloor(b, rep, hostName) {
    const g = this.game;
    b.dispose();
    this.ui.missions = null;
    this.state = 'results';
    this.ui.clear();
    if (rep.hostDied) {
      this.setMusic('menu');
      const cause = { battle: 'FELL IN THE TOWER' }[rep.cause] || 'DIED IN THE TOWER', end = () => this.ui.towerEnd(false, rep.lost, () => {
        if (rep.runEnd) return this.endRun(rep.runEnd);
        if (rep.cause === 'age') this.chart(); else this.ui.lordSpeech([`${hostName.toUpperCase()} ${cause}.`], () => this.chart());
        this.tellUnlocks(0.6);
      });
      if (rep.cause === 'age') this.ui.lordSpeech(['THIS HOST HAS WITHERED.'], end); else end();
      return;
    }
    if (rep.runEnd) return this.endRun(rep.runEnd);
    const cash = () => { const t = g.cashOutTower(); SFX.pour(1.2); this.ui.towerEnd(true, t, () => this.town()); };
    if (g.run.tower.floor >= TOWER.floors) return cash();
    this.ui.towerBreak(rep, () => this.towerEmbark(g.towerFloor()), cash);
    this.tellUnlocks(0.6);
  }

  endRun(result) {
    this.state = 'runend';
    this.teardownTown();
    clearFX();
    setView('box', EYE_SHOT);
    buildVoid(result.win ? MENU_PALETTE : { ...MENU_PALETTE, skyTop: 0x120404, skyBot: 0x3a0c0c, fog: 0x2a0a0a, accent: 0xc43a3a });
    this.setMusic(result.win ? 'win' : 'torment');
    if (!result.win) SFX.torment();
    const r = this.game.run; stat('run_end', { won: !!result.win, cause: result.cause || 'won', jobs_done: r.missionsDone, bosses_dead: r.decreeStep, bodies: r.hostsUsed, years: Math.round(r.year) });
    const who = result.win && winner(this.game), summary = this.game.endRun(result); if (result.win) summary.stage = stageWinner(who);
    this.ui.runEnd(summary, () => this.title());
  }

  setMusic(m) { this.music = m; if (this.audioOn && !(this.film && !this.film.over)) playMusic(m); } // (the film has its own sound)

  // the town itself, with no shop, page or question over it. Not in the tutorial's town: Skip is its way out
  inTown() { return this.state === 'town' && !!this.game.host && !this.game.run?.tutorial && !this.ui.panelOpen && !document.body.classList.contains('in-crypt') && !document.querySelector('.tut-skip-ask, .lord'); }

  // ---------- frame ----------
  frame(dt) {
    this.t += dt;
    if (this.film?.tick(dt)) return; // the film before the opening plays, and the field behind it is ready
    this.ui.cornerButton(this.canPause() ? 'pause' : this.inTown() ? 'home' : null);
    if (this.still) { const at = innerWidth + 'x' + innerHeight; if (this.still === at) return; this.still = at; } // a page covers the scene and wants the whole machine (js/ui/towerlesson.js): one picture of it is enough, and another when the window changes
    if (this.paused) return void render(); // the fight is stopped: nothing moves, and the picture stays
    if (this.state !== 'title') this.endMenuFight();
    if (this.state !== 'battle') this.clearMarks();
    document.body.classList.toggle('worm-cursor', this.state === 'battle' && !!this.battle && !this.intro); // the cursor is the worm
    document.body.classList.toggle('eye-near', !!SCENE.eye && SCENE.kind === 'void'); // the great Eye is on stage: no drawn one over it (css/title.css)
    if (this.held) { /* "Skip the opening?" or Second Chance is asked: the fight waits for the answer */ }
    else if (this.state === 'battle' && this.battle) this.updateBattle(dt);
    else if (this.state === 'crawl') updateCrawl(this, dt);
    else if (this.state === 'wither') updateWither(this, dt);
    else if (this.state === 'town') this.updateTown(dt);
    else if (this.state === 'possess') this.updatePossess(dt);
    else if (this.state === 'title' && this.menuFight?.battle) this.menuFight.update(dt);
    else if (SCENE.kind === 'void') { R.camTargetX = Math.sin(this.t * 0.05) * 3; }
    updateFX(dt);
    tick(this.t, dt);
    updateCamera(dt);
    render();
    this.ui.drawTrails(dt);
    this.coach.update(dt); this.moveLight.update(dt); youMark(this);
    FX.noBolts = this.state !== 'title' && !!this.game.run?.tutorial && !this.giant?.show?.storm; // (the mage's Smite is the one exception)
    this.ui.tutBadge(this.state !== 'title' && !this.film && this.crawl?.phase !== 'born'); // (not in the film's Eye and tear: its Skip stood in the same place as the film's, and a second click there threw the whole tutorial away)
  }

  // ---------- input ----------
  bindInput() {
    const canvasTarget = (e) => !e.target.closest('[data-act], .panel, .btn, button, input, select, #dev, .lord, .hint');
    window.addEventListener('pointerdown', (e) => {
      this.wakeAudio();
      this.mouse = { x: e.clientX, y: e.clientY };
      if (!canvasTarget(e) || this.held) return;
      if (this.state === 'wither') return skipWither(this);
      if (this.state === 'crawl') { crawlClick(this, e.clientX, e.clientY); return; }
      if (this.state === 'battle' && this.battle && !this.intro) { this.battle.pointerDown(e.clientX, e.clientY, e.button); e.preventDefault(); }
    });
    window.addEventListener('pointermove', (e) => { LORD_EYE.look.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); this.mouse = { x: e.clientX, y: e.clientY }; if (this.state === 'battle' && this.battle) this.battle.pointerMove(e.clientX, e.clientY); });
    window.addEventListener('pointerup', (e) => { if (this.state === 'battle' && this.battle) this.battle.pointerUp(e.clientX, e.clientY); });
    // the finger was taken away: a system gesture, a call, another app on top. No release ever comes, so the hand opens by itself
    const lost = () => { if (this.state === 'battle') this.battle?.pointerLost(); };
    window.addEventListener('pointercancel', lost);
    document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
    window.addEventListener('contextmenu', (e) => { if (this.state === 'battle') e.preventDefault(); });
    window.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if (e.repeat && this.keys[k]) return;
      this.keys[k] = true;
      if (this.state === 'battle' && (k === ' ' || k.startsWith('arrow'))) e.preventDefault(); // the page must not scroll under the fight
      this.wakeAudio();
      if (this.paused) { if (k === 'escape' || k === 'p') this.unpause(); return; }
      if ((k === 'escape' || k === 'p') && !e.ctrlKey && !e.metaKey && !e.altKey && this.canPause()) return this.pause();
      if (k === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !this.game.devAllSpells) { this.ui.toggleFullscreen(); return; }
      if (this.state === 'wither') { if (['escape', 'enter', ' '].includes(k)) skipWither(this); return; }
      this.movesByKey(e, k);
      if (this.state === 'battle' && this.battle && !this.intro) this.battle.key(k, true);
      else if (this.state === 'town') {
        if (k === 'escape' && this.ui.panelOpen) this.ui.actions.closeOver?.();
        else if (k === 'enter' && !this.ui.panelOpen) this.ui.openTab('missions');
      } else if (this.state === 'results' && (k === 'enter' || k === ' ')) { const el = document.querySelector('.payout'); if (el?.classList.contains('counted')) el.querySelector('[data-act=cont]')?.click(); else this.ui.settleResults?.();
      } else if (this.state === 'vessel') this.ui.vesselKeys?.(k);
      else if (k === 'escape' && this.ui.panelOpen) this.ui.actions.closeOver?.();
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (this.state === 'battle' && this.battle) this.battle.key(k, false);
    });
    window.addEventListener('blur', () => { this.keys = {}; lost(); });
  }
  // a player who tries to walk with the keys is told once more what the hand is for (December 27 playtest): three times at most
  movesByKey(e, k) {
    const b = this.battle, crawl = this.state === 'crawl' && this.crawl?.phase === 'free', t = performance.now();
    if (!['w', 'a', 's', 'd', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) || e.ctrlKey || e.metaKey || e.altKey || this.game.devAllSpells) return;
    if (!crawl && !(this.state === 'battle' && b && !b.result && !b.entrance && !b.turning && !b.harvest && !this.intro)) return;
    if ((this.keyTries || 0) >= 3 || t < (this.keyTryT || 0)) return;
    this.keyTries = (this.keyTries || 0) + 1; this.keyTryT = t + 6000;
    this.ui.mouseOnly(crawl ? 'The worm follows it' : 'The body walks and fights by itself');
  }
  wakeAudio() {
    if (this.audioOn) { initAudio(); return; } // wakes the sound again if the browser put it to sleep
    this.audioOn = true;
    initAudio();
    playMusic(this.music);
  }
}
mixin(App, AppPractice, AppOpening);


async function boot() {
  try { initRenderer(document.getElementById('gl')); }
  catch (e) { window.HB_GLFAIL?.(); throw e; } // no 3D view: say why and what to do
  // the browser can drop the 3D view mid-game (driver hiccup): say so and offer a reload instead of a frozen screen
  document.getElementById('gl').addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    const d = document.createElement('div'); d.className = 'gl-lost';
    d.innerHTML = 'The browser lost the game’s 3D view.<br><a href="#" onclick="location.reload();return false">Reload</a> (your run is saved from the last time you were in town)';
    document.body.appendChild(d);
  });
  initFX();
  if (LOOK25) { warmFights().catch(console.warn); GFX.beforeLow = warmLow; } // the graphics programs, while the models download
  await ART.load();
  if (!LOOK25) { // the 2D paintings only dress the classic look; the 3D look never shows them (about 9 MB not downloaded)
    await HOSTART.load(); // frame-by-frame host sheets, if any have been painted
    PUPPET.load(); // painted cut-out bodies; battles fall back to 3D until they are ready
  }
  const app = new App();
  window.HB = app; // handy for the console
  app.bindInput();
  // the tuning panel is for the team: always there on this computer, and on the live site only with ?dev in the address
  if (DEV_BUILD && (['localhost', '127.0.0.1'].includes(location.hostname) || /[?&]dev\b/.test(location.search))) initDev(app);
  app.title();
  if (LOOK25) {
    await Promise.race([loadSet(SCENE.set || 'void').catch(() => {}), new Promise(r => setTimeout(r, 8000))]); // the first set stands before the curtain rises
    await readyScene().catch(console.warn);
    BAKED.promise.then(() => ['void', 'town', 'sepulch'].forEach(n => loadSet(n).catch(() => {}))); // (the last one is also the crypt)
  }
  const speed = app.speed = new Speed(app); // F2: the frame rate; ?bench: a test of every world
  if (wantsBench) setTimeout(() => speed.start(), 3000);
  let last = performance.now();
  const loop = (now) => {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw);
    last = now; const now0 = performance.now();
    try { app.frame(dt); } catch (err) { console.error(err); }
    speed.frame(raw, performance.now() - now0);
    const down = GFX.watch(raw, (app.state === 'battle' || speed.bench) && !document.hidden);
    if (down) app.ui.toast(`Fights were running slowly: graphics set to ${down === 'mid' ? 'Medium' : 'Low'} (Settings to change)`, 4500);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  setTimeout(() => warmRest(portraitRoom).catch(console.warn), 400); // the hamlet's and the portraits' programs, behind the title
  await window.HB_STYLES?.(12000); // a stylesheet that had to be asked for again (index.html)
  const bootEl = document.getElementById('boot');
  bootEl.classList.add('gone');
  startStats(app); // counts for the team (js/engine/stats.js)
  askToRecord(); // a playtester may let the team film the game (js/ui/record.js)
  setTimeout(() => bootEl.remove(), 1200);
}

boot().catch((e) => {
  console.error(e);
  if (window.HB_FAIL) window.HB_FAIL(e.message);
  else { const b = document.querySelector('#boot .boot-sub'); if (b) b.textContent = 'The worm could not wake: ' + e.message; }
});
