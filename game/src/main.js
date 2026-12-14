// main.js — Aurora Ice Fishing. One polar night at a time: read the
// sonar, drill your holes, dive past the small fish, haul a chain up
// through the tension arc, sell at the night market, and fill the
// album — while the aurora occasionally surges and the koi rise.

import {
  VIEW, ICE_Y, WATER_TOP, SPECIES, speciesById, makeRng, stockLake,
  spawnFish, updateFish, drillHole, updateHoles, holeUsable, nearestHole,
  POPULATION, projectedCrack, crackRisk, streakBonus,
} from './world.js';
import { createSonar, fireSonar, stepSonar } from './sonar.js';
import { createLure, stepDescent, stepAscent, touchingFish } from './lure.js';
import { createFight, stepFight, chainPull, catchQuality, tensionBand } from './tension.js';
import { createGear, gearStats, buyUpgrade, sellCreel, UPGRADES } from './shop.js';
import { createAlbum, recordCatch } from './album.js';
import { createOrders, progressOrders, ordersDone } from './orders.js';
import { createInput } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { drawScene } from './render.js';
import { drawHud, shopButtons } from './hud.js';

const NIGHT_LENGTH = 120;
const SURGE_FIRST = 24;      // seconds into the night
const SURGE_EVERY = 38;
const SURGE_SECONDS = 11;

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const input = createInput(canvas, VIEW);
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261213);

const state = {
  time: 0,
  night: 1,
  nightLength: NIGHT_LENGTH,
  timeLeft: NIGHT_LENGTH,
  phase: 'sonar',            // sonar | descend | ascend | burst
  overlay: null,             // shop | album | help | pause | nightend
  fish: [],
  holes: [],
  selectedHole: 0,
  aimX: 640,
  lure: null,
  fight: createFight(),
  sonar: createSonar(),
  gear: createGear(),
  album: createAlbum(),
  coins: 40,
  creel: [],
  creelValue: 0,
  catchCount: 0,
  nightCatch: 0,
  nightValue: 0,
  log: [],
  orders: [],
  particles: [],
  floaters: [],
  surge: { active: false, endsAt: 0, nextAt: SURGE_FIRST },
  message: null,
  burstTimer: 0,
  pendingNightEnd: false,
  staged: false,
  reelClickTimer: 0,
  warnTimer: 0,
  restockTimer: 0,
};

function say(text, seconds = 2.6) {
  state.message = { text, until: state.time + seconds };
}

function floater(x, y, text, color = '#ffe9b8', size = 17) {
  state.floaters.push({ x, y, text, color, size, age: 0, life: 1.7 });
}

function splash(x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind: 'droplet',
      x: x + (rng() - 0.5) * 36,
      y,
      vx: (rng() - 0.5) * 190 * power,
      vy: -(90 + rng() * 210) * power,
      r: 1.6 + rng() * 3,
      age: 0,
      life: 0.7 + rng() * 0.5,
    });
  }
}

function startNight(keepProgress) {
  state.timeLeft = NIGHT_LENGTH;
  state.phase = 'sonar';
  state.overlay = null;
  state.lure = null;
  state.fish = stockLake(rng);
  state.holes = [drillHole(640)];
  state.selectedHole = 0;
  state.aimX = 640;
  state.sonar = createSonar();
  state.surge = { active: false, endsAt: 0, nextAt: state.time + SURGE_FIRST };
  state.nightCatch = 0;
  state.nightValue = 0;
  state.orders = createOrders(rng, state.night);
  state.pendingNightEnd = false;
  if (!keepProgress) {
    state.night = 1;
    state.coins = 40;
    state.gear = createGear();
    state.album = createAlbum();
    state.creel = [];
    state.creelValue = 0;
    state.catchCount = 0;
    state.log = [];
    state.orders = createOrders(rng, state.night);
  }
}

function selectedHole() {
  return state.holes[state.selectedHole] || null;
}

function tryDrill(x) {
  const stats = gearStats(state.gear);
  const near = nearestHole(state.holes, x, 46);
  if (near) {
    state.selectedHole = state.holes.indexOf(near);
    if (near.freeze >= 0.85) {
      near.freeze = 0;
      near.crack = Math.min(0.95, near.crack + 0.05);
      sfx.drill();
      splash(near.x, ICE_Y + 6, 12, 0.6);
      say('Re-drilled through the frozen skin.');
    }
    return;
  }
  if (x < 170 || x > 1110) { say('Too close to camp — drill further out.'); return; }
  if (state.holes.length >= stats.maxHoles) {
    say(`Only ${stats.maxHoles} holes — buy the Fourth Hole at the market.`);
    sfx.denied();
    return;
  }
  if (nearestHole(state.holes, x, 96)) { say('Too close to another hole.'); return; }
  const hole = drillHole(x);
  state.holes.push(hole);
  state.selectedHole = state.holes.length - 1;
  sfx.drill();
  splash(x, ICE_Y + 6, 18, 0.8);
  say(`Hole ${state.holes.length} drilled. Q for sonar, SPACE to drop.`);
}

function trySonar() {
  const hole = selectedHole();
  if (!hole) { say('Drill a hole first (click the ice).'); return; }
  if (fireSonar(state.sonar, hole.x)) sfx.sonarPing();
  else if (state.sonar.cooldown > 0) say('Sonar recharging…');
}

function dropLure() {
  const hole = selectedHole();
  if (!hole) { say('Drill a hole first (click the ice).'); return; }
  if (!holeUsable(hole)) {
    say(hole.freeze >= 0.85 ? 'That hole is frozen — click it to re-drill.' : 'That ice is about to collapse!');
    sfx.denied();
    return;
  }
  state.lure = createLure(hole.x);
  state.fight = createFight();
  state.phase = 'descend';
  sfx.splash();
  splash(hole.x, ICE_Y + 6, 14, 0.7);
}

function beginAscent(reason) {
  state.phase = 'ascend';
  state.fight = createFight();
  if (reason === 'hook') sfx.hook();
}

function hookFish(fish) {
  const stats = gearStats(state.gear);
  if (state.lure.chain.length >= stats.chainLimit) {
    floater(state.lure.x, state.lure.y - 26, 'CHAIN FULL!', '#ffb35c', 15);
    return false;
  }
  fish.hooked = true;
  state.lure.chain.push(fish);
  if (state.lure.chain.length > 1) sfx.chainAdd(state.lure.chain.length);
  floater(fish.x, fish.y - 30, `${fish.species.name} on!`, '#b8ffe8', 15);
  return true;
}

function releaseFish(fish, scatter) {
  fish.hooked = false;
  fish.x = state.lure ? state.lure.x + (scatter ? (rng() - 0.5) * 220 : 60) : fish.x;
  fish.y = Math.max(WATER_TOP + 40, Math.min(690, fish.y));
  fish.homeY = fish.y;
  fish.dir = fish.x < VIEW.width / 2 ? 1 : -1;
}

function landChain() {
  const hole = selectedHole();
  const quality = catchQuality(state.fight);
  const chain = state.lure.chain;
  state.phase = 'burst';
  state.burstTimer = 1.15;
  sfx.burst();
  if (hole) {
    splash(hole.x, ICE_Y + 4, 34, 1.25);
    // Price the risk before the rim takes the strain, then roll it:
    // a collapse is decided by the published crackRisk curve, not vibes.
    const risk = crackRisk(hole, chain.length);
    hole.crack = projectedCrack(hole, chain.length);
    hole.freeze = Math.max(0, hole.freeze - 0.25);
    if (risk > 0 && rng() < risk) hole.collapsed = true;
  }
  let total = 0;
  let fishTotal = 0;
  chain.forEach((fish, i) => {
    const surgeBonus = fish.species.surgeOnly ? 5 : 1;
    const value = Math.round(fish.species.value * quality.multiplier * surgeBonus);
    total += value;
    fishTotal += value;
    state.creel.push({ speciesId: fish.species.id, quality: quality.name, value });
    state.creelValue += value;
    state.catchCount += 1;
    state.nightCatch += 1;
    state.nightValue += value;
    state.log.push({ name: fish.species.name, quality: quality.name, value });
    const completed = progressOrders(state.orders, fish.species.id);
    if (completed) {
      state.coins += completed.reward;
      state.nightValue += completed.reward;
      total += completed.reward;
      state.log.push({
        name: `Order done: ${completed.speciesName} x${completed.need}`,
        quality: 'Bonus', value: completed.reward,
      });
      floater(hole ? hole.x : 640, ICE_Y - 156, `ORDER DONE +${completed.reward}c`, '#ffd75c', 20);
      sfx.coin();
    }
    const isNew = recordCatch(state.album, fish.species, value);
    if (isNew) {
      floater(hole ? hole.x : 640, ICE_Y - 96 - i * 8, `NEW SPECIES: ${fish.species.name}!`, '#ffe98a', 19);
      sfx.newSpecies();
    }
    // The catch bursts out of the hole and flops onto the ice.
    state.particles.push({
      kind: 'fish', species: fish.species,
      x: hole ? hole.x : 640, y: ICE_Y - 6,
      vx: (i - (chain.length - 1) / 2) * 95 + (rng() - 0.5) * 40,
      vy: -(215 + rng() * 90),
      dir: i % 2 ? -1 : 1, phase: fish.phase, angle: 0,
      age: 0, life: 1.15,
    });
    state.fish = state.fish.filter((f) => f !== fish);
  });
  if (chain.length > 0 && hole) {
    // Hot-hole streak: the bonus the angler banked by staying, paid on
    // the fish value only (orders already paid their own reward above).
    const bonus = Math.round(fishTotal * streakBonus(hole.streak));
    if (bonus > 0) {
      total += bonus;
      state.creelValue += bonus;
      state.nightValue += bonus;
      state.log.push({ name: `Hot hole streak x${hole.streak}`, quality: 'Bonus', value: bonus });
      floater(hole.x, ICE_Y - 104, `STREAK +${bonus}c`, '#ffb35c', 18);
    }
    hole.streak += 1;
    floater(hole.x, ICE_Y - 128, `${quality.name} catch  +${total}c`, quality.name === 'Perfect' ? '#ffe98a' : '#8affc8', 21);
  } else if (hole) {
    hole.streak = 0;
  }
  state.lure = null;
}

function snapLine() {
  const hole = selectedHole();
  sfx.snap();
  say('The line snapped! Everything got away…', 3);
  if (hole) floater(hole.x, ICE_Y - 70, 'SNAP!', '#ff8a7a', 24);
  for (const fish of state.lure.chain) releaseFish(fish, true);
  state.lure = null;
  state.phase = 'sonar';
  if (hole) { hole.crack = Math.min(1, hole.crack + 0.08); hole.streak = 0; }
  afterHaul();
}

function slipFish() {
  const fish = state.lure.chain.pop();
  if (!fish) return;
  sfx.slip();
  floater(state.lure.x, state.lure.y - 30, `${fish.species.name} slipped free!`, '#ffb8d8', 15);
  releaseFish(fish, false);
  state.fight.slackTime = 0;
}

function afterHaul() {
  // A fully cracked hole collapses once the haul is done.
  const hole = selectedHole();
  if (hole && (hole.crack >= 1 || hole.collapsed)) {
    splash(hole.x, ICE_Y + 6, 30, 1);
    say(hole.collapsed && hole.crack < 1
      ? 'The crack gave way — that hole collapsed! Drill a fresh one.'
      : 'The cracked hole collapsed! Drill a fresh one.', 3.2);
    state.holes.splice(state.selectedHole, 1);
    state.selectedHole = Math.max(0, state.holes.length - 1);
  }
  if (state.pendingNightEnd) endNight();
}

function endNight() {
  state.overlay = 'nightend';
  state.phase = 'sonar';
  state.lure = null;
  sfx.nightEnd();
}

function startSurge() {
  state.surge.active = true;
  state.surge.endsAt = state.time + SURGE_SECONDS;
  sfx.surge();
  say('AURORA SURGE — Aurora Koi in midwater, x5 value!', 3.4);
  const koi = speciesById('aurora-koi');
  for (let i = 0; i < 2; i++) {
    state.fish.push(spawnFish(rng, koi, 240 + rng() * 800));
  }
}

function endSurge() {
  state.surge.active = false;
  state.surge.nextAt = state.time + SURGE_EVERY;
  state.fish = state.fish.filter((f) => !f.species.surgeOnly || f.hooked);
}

function handleAction(action) {
  ensureAudio();
  if (action.type === 'click') return handleClick(action.x, action.y);
  const key = action.key;

  if (key === 'm') { say(toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (state.overlay === 'pause') {
    if (key === 'p' || key === 'escape') state.overlay = null;
    if (key === 'r') startNight(true);
    return;
  }
  if (state.overlay === 'nightend') {
    if (key === 'enter' || key === ' ') { state.night += 1; startNight(true); }
    if (key === 'e') state.overlay = 'shop';
    return;
  }
  if (state.overlay === 'shop') {
    if (key === 'e' || key === 'escape') {
      state.overlay = state.pendingNightEnd ? 'nightend' : null;
      return;
    }
    if (key === 's' || key === 'enter') return sellNow();
    const upgrade = UPGRADES.find((u) => u.key === key);
    if (upgrade) return buyNow(upgrade);
    return;
  }
  if (state.overlay === 'album' || state.overlay === 'help') {
    if (key === 'l' || key === 'h' || key === 'escape' || key === ' ') state.overlay = null;
    return;
  }

  switch (key) {
    case 'p': state.overlay = 'pause'; break;
    case 'r': startNight(true); say('Night restarted.'); break;
    case 'h': state.overlay = 'help'; break;
    case 'l': state.overlay = 'album'; break;
    case 'e':
      if (state.phase === 'sonar' || state.phase === 'burst') state.overlay = 'shop';
      else say('Finish the haul before shopping!');
      break;
    case 'q': if (state.phase === 'sonar') trySonar(); break;
    case 'b': if (state.phase === 'sonar') tryDrill(state.aimX); break;
    case '1': case '2': case '3': case '4': {
      const hole = state.holes[Number(key) - 1];
      if (hole && state.phase === 'sonar') state.selectedHole = Number(key) - 1;
      break;
    }
    case ' ':
      if (state.phase === 'sonar') dropLure();
      else if (state.phase === 'descend') beginAscent('manual');
      break;
    default: break;
  }
}

function handleClick(x, y) {
  if (state.overlay === 'shop') {
    for (const btn of shopButtons(state)) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        if (btn.id === 'sell') sellNow();
        else if (btn.id === 'close') state.overlay = state.pendingNightEnd ? 'nightend' : null;
        else buyNow(UPGRADES.find((u) => u.id === btn.id));
        return;
      }
    }
    return;
  }
  if (state.overlay === 'album' || state.overlay === 'help') { state.overlay = null; return; }
  if (state.overlay === 'nightend') { state.night += 1; startNight(true); return; }
  if (state.overlay) return;

  // Market stall and album shortcuts on the ice itself.
  if (y < ICE_Y && x < 150 && state.phase === 'sonar') { state.overlay = 'shop'; return; }

  if (state.phase === 'sonar') {
    if (y <= ICE_Y + 26) tryDrill(x);
    else dropLure();
  } else if (state.phase === 'descend') {
    beginAscent('manual');
  }
  // During ascend, holding the mouse button is the reel (see input).
}

function sellNow() {
  const earned = sellCreel(state);
  if (earned > 0) {
    sfx.coin();
    say(`Sold the catch for ${earned} coins.`);
  } else {
    sfx.denied();
    say('Creel is empty — land something first.');
  }
}

function buyNow(upgrade) {
  const result = buyUpgrade(state, upgrade);
  if (result.ok) {
    sfx.buy();
    say(`${upgrade.name} level ${result.level}!`);
  } else {
    sfx.denied();
    say(result.reason === 'maxed' ? `${upgrade.name} is maxed.` : 'Not enough coins yet.');
  }
}

function steerIntent() {
  let steer = input.steer();
  if (steer === 0 && input.mouse.inside && state.lure) {
    const dx = input.mouse.x - state.lure.x;
    if (Math.abs(dx) > 16) steer = dx > 0 ? 1 : -1;
  }
  return steer;
}

function update(dt) {
  state.time += dt;
  for (const action of input.drainActions()) handleAction(action);
  if (input.mouse.inside) state.aimX = Math.max(170, Math.min(1110, input.mouse.x));

  // Particles and floaters always drift, even under overlays.
  for (const p of state.particles) {
    p.age += dt;
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    if (p.kind === 'droplet') p.vy += 620 * dt;
    if (p.kind === 'fish') {
      p.vy += 560 * dt;
      p.angle += dt * 2.4 * p.dir;
      if (p.y > ICE_Y - 8 && p.vy > 0) { p.y = ICE_Y - 8; p.vy = -p.vy * 0.32; p.vx *= 0.7; }
    }
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);

  if (state.overlay) return;

  const stats = gearStats(state.gear);
  updateFish(state.fish, dt, state.time);
  updateHoles(state.holes, dt, stats.freezeRate);

  const newly = stepSonar(state.sonar, dt, state.fish, stats.sonarRange, state.time);
  if (newly.length > 0) sfx.sonarBlip(newly[0].species.layer / 2);

  // Aurora surge schedule.
  if (!state.surge.active && state.time >= state.surge.nextAt) startSurge();
  if (state.surge.active && state.time >= state.surge.endsAt) endSurge();

  // Night clock: expiring mid-haul lets the haul finish first.
  if (state.timeLeft > 0) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      if (state.phase === 'sonar') endNight();
      else state.pendingNightEnd = true;
    }
  }

  // Restock the lake toward its population targets.
  state.restockTimer -= dt;
  if (state.restockTimer <= 0) {
    state.restockTimer = 2;
    for (let layer = 0; layer < 3; layer++) {
      const alive = state.fish.filter((f) => f.species.layer === layer && !f.species.surgeOnly).length;
      if (alive < POPULATION[layer]) {
        const pool = SPECIES.filter((s) => s.layer === layer && !s.surgeOnly);
        const fish = spawnFish(rng, pool[Math.floor(rng() * pool.length)], rng() < 0.5 ? 50 : VIEW.width - 50);
        state.fish.push(fish);
      }
    }
  }

  const hole = selectedHole();
  if (state.phase === 'descend' && state.lure && hole) {
    const atBottom = stepDescent(state.lure, dt, steerIntent(), input.pace(), hole.x, stats.maxDepthY);
    const touched = touchingFish(state.lure, state.fish);
    if (touched && hookFish(touched)) beginAscent('hook');
    else if (atBottom) {
      say('Line fully out — hauling up. Brush fish to chain them!');
      beginAscent('bottom');
    }
  } else if (state.phase === 'ascend' && state.lure && hole) {
    const reeling = input.reeling();
    const pull = chainPull(state.lure.chain, state.time);
    const event = stepFight(state.fight, dt, reeling, pull, stats.greenBonus);
    if (event === 'snap') return snapLine();
    if (event === 'slip') slipFish();
    if (reeling) {
      state.reelClickTimer -= dt;
      if (state.reelClickTimer <= 0) { state.reelClickTimer = 0.13; sfx.reelClick(); }
    }
    if (tensionBand(state.fight.tension, stats.greenBonus) === 'red') {
      state.warnTimer -= dt;
      if (state.warnTimer <= 0) { state.warnTimer = 0.42; sfx.warning(); }
    }
    const touched = touchingFish(state.lure, state.fish);
    if (touched) hookFish(touched);
    if (stepAscent(state.lure, dt, reeling, steerIntent(), hole.x)) {
      if (state.lure.chain.length > 0) landChain();
      else {
        state.lure = null;
        state.phase = 'sonar';
        say('Empty hook. Sonar again and pick a richer column.');
        afterHaul();
      }
    }
  } else if (state.phase === 'burst') {
    state.burstTimer -= dt;
    if (state.burstTimer <= 0) {
      state.phase = 'sonar';
      afterHaul();
    }
  }
}

// --- Screenshot staging -------------------------------------------------
// ?shot=cover|sonar|tension|shop arranges a real game state (same code,
// same renderer) so the bounty screenshots are honest renders of play.
function stageShot(name) {
  state.staged = true;
  state.time = 14.6;
  startNight(false);
  state.time = 14.6;
  state.fish = []; // staged shots compose the lake deliberately
  const place = (id, x, y, dir = 1) => {
    const fish = spawnFish(rng, speciesById(id), x);
    fish.y = y; fish.homeY = y; fish.dir = dir;
    state.fish.push(fish);
    return fish;
  };
  const seedLog = (entries, coins, creelValue, nightValue, catchCount) => {
    state.log = entries;
    state.coins = coins;
    state.creelValue = creelValue;
    state.creel = entries.map((e) => ({ speciesId: 'teal-trout', quality: e.quality, value: e.value }));
    state.nightValue = nightValue;
    state.catchCount = catchCount;
    state.nightCatch = catchCount;
    // The staged log entries are real landings, so the album shows them.
    for (const e of entries) {
      const species = SPECIES.find((s) => s.name === e.name);
      if (species) recordCatch(state.album, species, e.value);
    }
  };

  if (name === 'cover') {
    state.holes = [drillHole(400), drillHole(640), drillHole(900)];
    state.holes[1].crack = 0.52;
    state.holes[1].streak = 3;
    state.holes[0].freeze = 0.3;
    state.selectedHole = 1;
    state.surge.active = true;
    state.timeLeft = 74;
    place('frost-minnow', 250, 280);
    place('pale-perch', 1020, 300, -1);
    place('violet-burbot', 300, 470);
    place('indigo-sturgeon', 812, 588, -1);
    place('crystal-eel', 452, 648);
    place('teal-trout', 1060, 450, -1);
    state.lure = createLure(640);
    state.lure.x = 716;
    state.lure.y = 318;
    state.phase = 'ascend';
    state.fight.tension = 0.58;
    state.fight.greenTime = 3.2;
    state.fight.totalTime = 4.4;
    for (const id of ['aurora-koi', 'moon-char', 'teal-trout']) {
      const fish = place(id, 716, 340);
      fish.hooked = true;
      state.lure.chain.push(fish);
    }
    splash(640, ICE_Y + 4, 26, 1.1);
    state.orders = [
      { speciesId: 'teal-trout', speciesName: 'Teal Trout', layerName: 'Midwater', need: 2, have: 1, reward: 20, done: false },
      { speciesId: 'pale-perch', speciesName: 'Pale Perch', layerName: 'Shallows', need: 2, have: 2, reward: 10, done: true },
      { speciesId: 'indigo-sturgeon', speciesName: 'Indigo Sturgeon', layerName: 'The Deep', need: 1, have: 0, reward: 35, done: false },
    ];
    seedLog([
      { name: 'Teal Trout', quality: 'Pristine', value: 33 },
      { name: 'Moon Char', quality: 'Perfect', value: 72 },
      { name: 'Violet Burbot', quality: 'Fine', value: 30 },
    ], 186, 135, 342, 7);
  } else if (name === 'sonar') {
    state.holes = [drillHole(380), drillHole(640), drillHole(920)];
    state.holes[2].freeze = 0.45;
    state.selectedHole = 1;
    state.aimX = 640;
    state.timeLeft = 96;
    place('glass-smelt', 470, 272);
    place('snow-pikelet', 830, 300, -1);
    place('teal-trout', 520, 452);
    place('moon-char', 790, 486, -1);
    place('indigo-sturgeon', 610, 606);
    place('starback-catfish', 828, 632, -1);
    for (const f of state.fish) {
      if (Math.hypot(f.x - 640, f.y - WATER_TOP) < 470) f.revealedUntil = state.time + 60;
    }
    state.sonar.active = true;
    state.sonar.progress = 0.72;
    state.sonar.originX = 640;
    seedLog([
      { name: 'Pale Perch', quality: 'Fine', value: 10 },
      { name: 'Teal Trout', quality: 'Pristine', value: 33 },
    ], 96, 43, 118, 3);
  } else if (name === 'tension') {
    state.holes = [drillHole(420), drillHole(640), drillHole(900)];
    state.holes[1].crack = 0.62;
    state.holes[1].streak = 2;
    state.selectedHole = 1;
    state.timeLeft = 51;
    place('frost-minnow', 240, 286);
    place('violet-burbot', 1010, 462, -1);
    place('crystal-eel', 212, 578);
    place('moon-char', 1080, 300, -1);
    state.lure = createLure(640);
    state.lure.x = 566;
    state.lure.y = 468;
    state.phase = 'ascend';
    state.fight.tension = 0.86;
    state.fight.danger = 0.72;
    state.fight.redTime = 0.83;
    state.fight.greenTime = 2.4;
    state.fight.totalTime = 5.1;
    for (const id of ['glacier-salmon', 'starback-catfish']) {
      const fish = place(id, 566, 492);
      fish.hooked = true;
      state.lure.chain.push(fish);
    }
    seedLog([
      { name: 'Moon Char', quality: 'Pristine', value: 54 },
      { name: 'Indigo Sturgeon', quality: 'Fine', value: 70 },
    ], 154, 124, 286, 5);
  } else if (name === 'shop') {
    state.holes = [drillHole(380), drillHole(560)];
    state.selectedHole = 1;
    state.timeLeft = 63;
    state.gear = { line: 1, green: 1, sonar: 1, lamp: 0, hole: 0 };
    place('teal-trout', 300, 452);
    place('pale-perch', 180, 292);
    place('indigo-sturgeon', 430, 626);
    place('glass-smelt', 620, 300, -1);
    state.lure = createLure(560);
    state.lure.x = 492;
    state.lure.y = 420;
    state.phase = 'descend';
    // A legal board: one order per layer, never the surge-only koi —
    // exactly what createOrders can deal.
    state.orders = [
      { speciesId: 'pale-perch', speciesName: 'Pale Perch', layerName: 'Shallows', need: 2, have: 2, reward: 10, done: true },
      { speciesId: 'teal-trout', speciesName: 'Teal Trout', layerName: 'Midwater', need: 2, have: 1, reward: 20, done: false },
      { speciesId: 'glacier-salmon', speciesName: 'Elder Glacier Salmon', layerName: 'The Deep', need: 1, have: 0, reward: 60, done: false },
    ];
    seedLog([
      { name: 'Aurora Koi', quality: 'Perfect', value: 600 },
      { name: 'Teal Trout', quality: 'Pristine', value: 33 },
      { name: 'Moon Char', quality: 'Fine', value: 36 },
    ], 420, 669, 812, 9);
    state.overlay = 'shop';
  }
}

startNight(false);
const shot = params.get('shot');
if (shot) stageShot(shot);
else say('Click the ice to drill, Q for sonar, SPACE to drop. H for help.', 5);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.staged) update(dt);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console; not used by the game.
window.__aurora = state;
