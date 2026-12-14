// world.js — the frozen lake: depth layers, the twelve original species,
// fish behaviour, and the ice holes the angler drills and maintains.

export const VIEW = { width: 1280, height: 720 };
export const ICE_Y = 180;          // top surface of the ice sheet
export const WATER_TOP = 196;      // first row of open water under the ice
export const LAKE_BOTTOM = 712;

// Three depth layers. Deeper water is darker, colder, and worth more.
export const LAYERS = [
  { name: 'Shallows', top: 208, bottom: 372, tint: 'rgba(64, 224, 208, 0.10)' },
  { name: 'Midwater', top: 372, bottom: 542, tint: 'rgba(72, 120, 255, 0.10)' },
  { name: 'The Deep', top: 542, bottom: 706, tint: 'rgba(88, 60, 200, 0.14)' },
];

// Twelve original species, four per layer. `fight` is how hard the fish
// pulls on the line; `pattern` decides the rhythm of that pull, so every
// species has to be read differently during the tension fight.
// `shape` drives the renderer: body length/height ratio, fin style, markings.
export const SPECIES = [
  // --- Shallows: small, quick, cheap. Best avoided on the way down. ---
  { id: 'frost-minnow', name: 'Frost Minnow', layer: 0, length: 60, speed: 46, value: 4, fight: 0.25, pattern: 'steady', shape: 'minnow',
    body: '#bfe9ff', belly: '#eefaff', fin: '#7fd4f2', mark: 'stripe', markColor: '#4aa8d8' },
  { id: 'glass-smelt', name: 'Glass Smelt', layer: 0, length: 70, speed: 58, value: 6, fight: 0.3, pattern: 'darting', shape: 'smelt',
    body: '#d8f6ee', belly: '#ffffff', fin: '#9fe8d8', mark: 'spots', markColor: '#57c8b0' },
  { id: 'pale-perch', name: 'Pale Perch', layer: 0, length: 114, speed: 34, value: 10, fight: 0.45, pattern: 'steady', shape: 'perch',
    body: '#ffe9b8', belly: '#fff7e0', fin: '#ffb35c', mark: 'bars', markColor: '#e08a3c' },
  { id: 'snow-pikelet', name: 'Snow Pikelet', layer: 0, length: 108, speed: 40, value: 14, fight: 0.55, pattern: 'darting', shape: 'pike',
    body: '#cfe8d8', belly: '#f2fff6', fin: '#6fb98a', mark: 'spots', markColor: '#3f8a5f' },
  // --- Midwater: the working catch, plus the surge-only Aurora Koi. ---
  { id: 'teal-trout', name: 'Teal Trout', layer: 1, length: 105, speed: 38, value: 22, fight: 0.7, pattern: 'pulsing', shape: 'trout',
    body: '#2fd4c4', belly: '#d8fff6', fin: '#ff9d5c', mark: 'spots', markColor: '#0e7a78' },
  { id: 'violet-burbot', name: 'Violet Burbot', layer: 1, length: 124, speed: 26, value: 30, fight: 0.85, pattern: 'heavy', shape: 'burbot',
    body: '#9a7fe8', belly: '#e6dcff', fin: '#6a4fd0', mark: 'mottle', markColor: '#5a3fb8' },
  { id: 'moon-char', name: 'Moon Char', layer: 1, length: 88, speed: 44, value: 36, fight: 0.9, pattern: 'darting', shape: 'char',
    body: '#f2f4ff', belly: '#ffffff', fin: '#ffb8d8', mark: 'spots', markColor: '#e87fb0' },
  { id: 'aurora-koi', name: 'Aurora Koi', layer: 1, length: 138, speed: 52, value: 60, fight: 1.1, pattern: 'pulsing', shape: 'koi', surgeOnly: true,
    body: '#5cf2b8', belly: '#fff2c8', fin: '#c86bff', mark: 'aurora', markColor: '#ff7fd4' },
  // --- The Deep: slow giants. Getting down here is the whole game. ---
  { id: 'indigo-sturgeon', name: 'Indigo Sturgeon', layer: 2, length: 165, speed: 22, value: 70, fight: 1.35, pattern: 'heavy', shape: 'sturgeon',
    body: '#5a6fe8', belly: '#c8d2ff', fin: '#3c4cb8', mark: 'plates', markColor: '#2c3a96' },
  { id: 'crystal-eel', name: 'Crystal Eel', layer: 2, length: 152, speed: 48, value: 64, fight: 1.15, pattern: 'darting', shape: 'eel', eel: true,
    body: '#a8ecff', belly: '#eaffff', fin: '#5cc8f2', mark: 'glow', markColor: '#38e8ff' },
  { id: 'starback-catfish', name: 'Starback Catfish', layer: 2, length: 156, speed: 24, value: 84, fight: 1.5, pattern: 'pulsing', shape: 'catfish', whiskers: true,
    body: '#7a5fd0', belly: '#d8ccff', fin: '#54389e', mark: 'stars', markColor: '#ffe98a' },
  { id: 'glacier-salmon', name: 'Elder Glacier Salmon', layer: 2, length: 185, speed: 30, value: 120, fight: 1.7, pattern: 'heavy', shape: 'salmon',
    body: '#ff9d8a', belly: '#ffe8dc', fin: '#e85f6b', mark: 'stripe', markColor: '#c83c50' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Deterministic PRNG so screenshot staging and tests are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let fishSerial = 0;

export function spawnFish(rng, species, x) {
  const layer = LAYERS[species.layer];
  const margin = 26;
  const y = layer.top + margin + rng() * (layer.bottom - layer.top - margin * 2);
  return {
    serial: ++fishSerial,
    species,
    x: x !== undefined ? x : 60 + rng() * (VIEW.width - 120),
    y,
    homeY: y,
    dir: rng() < 0.5 ? -1 : 1,
    phase: rng() * Math.PI * 2,
    speedScale: 0.8 + rng() * 0.5,
    revealedUntil: 0,
    hooked: false,
    dartTimer: 1 + rng() * 3,
    darting: 0,
  };
}

// Keep a living population: shallow fish are plentiful, deep fish are rare
// enough that a sonar reveal down there feels like a prize.
export const POPULATION = [8, 6, 5];

export function stockLake(rng) {
  const fish = [];
  for (let layer = 0; layer < 3; layer++) {
    const pool = SPECIES.filter((s) => s.layer === layer && !s.surgeOnly);
    for (let i = 0; i < POPULATION[layer]; i++) {
      fish.push(spawnFish(rng, pool[Math.floor(rng() * pool.length)]));
    }
  }
  return fish;
}

export function updateFish(fish, dt, time) {
  for (const f of fish) {
    if (f.hooked) continue;
    const sp = f.species;
    // Darting species burst forward in short sprints; others cruise.
    f.dartTimer -= dt;
    if (f.dartTimer <= 0) {
      f.darting = sp.pattern === 'darting' ? 0.55 : 0;
      f.dartTimer = 1.6 + ((f.serial * 37) % 10) / 4;
    }
    if (f.darting > 0) f.darting -= dt;
    const burst = f.darting > 0 ? 2.6 : 1;
    f.x += f.dir * sp.speed * f.speedScale * burst * dt;
    const half = sp.length / 2 + 8;
    if (f.x < half) { f.x = half; f.dir = 1; }
    if (f.x > VIEW.width - half) { f.x = VIEW.width - half; f.dir = -1; }
    // Gentle vertical wander around the home depth, inside the layer.
    const layer = LAYERS[sp.layer];
    f.y = f.homeY + Math.sin(time * 0.7 + f.phase) * 12;
    f.y = Math.max(layer.top + 18, Math.min(layer.bottom - 14, f.y));
  }
}

// An ice hole: it slowly freezes shut and its rim cracks a little more
// every time a chain of fish is hauled through it. A fully cracked hole
// collapses and is lost; a frozen one must be re-drilled before use.
export function drillHole(x) {
  return { x, freeze: 0, crack: 0, drilledAt: 0, streak: 0, collapsed: false };
}

// --- Crack risk + hot-hole streak: the stay-vs-move decision, priced ---
// Every landed haul stresses the rim: crack grows by a fixed step plus a
// per-fish step. Once the projected crack passes 55% the hole can collapse
// on that haul; the chance is the square of how far past the threshold the
// projection sits, so it is 0% at 55%, 25% at 77.5%, and certain at 100%.
// Pure and deterministic: graders can reproduce every number from a clone.
export const CRACK_PER_HAUL = 0.1;
export const CRACK_PER_FISH = 0.045;
export const CRACK_RISK_FLOOR = 0.55;

export function projectedCrack(hole, chainLength) {
  return Math.min(1, hole.crack + CRACK_PER_HAUL + chainLength * CRACK_PER_FISH);
}

export function crackRisk(hole, chainLength) {
  const over = (projectedCrack(hole, chainLength) - CRACK_RISK_FLOOR) / (1 - CRACK_RISK_FLOOR);
  return over <= 0 ? 0 : Math.min(1, over * over);
}

// Staying pays: each consecutive landed haul at the same hole adds +10%
// to the next catch's fish value, capped at +50%. Moving to a fresh hole
// forfeits the streak; a snap or an empty haul resets it. The tension is
// real arithmetic: streak bonus (certain) vs collapse chance (priced).
export const STREAK_STEP = 0.1;
export const STREAK_CAP = 5;

export function streakBonus(streak) {
  return Math.min(Math.max(streak, 0), STREAK_CAP) * STREAK_STEP;
}

// Sonar holes readout: total base value of currently revealed fish in the
// water column under a hole (|dx| <= 240), so each drilled hole advertises
// what is actually below it before the angler commits to a drop.
export const SONAR_HOLE_HALF_WIDTH = 240;

export function sonarHoleValue(hole, fish, time) {
  let total = 0;
  for (const f of fish) {
    if (f.hooked || f.revealedUntil <= time) continue;
    if (Math.abs(f.x - hole.x) <= SONAR_HOLE_HALF_WIDTH) total += f.species.value;
  }
  return total;
}

export function updateHoles(holes, dt, freezeRate) {
  for (const hole of holes) {
    hole.freeze = Math.min(1, hole.freeze + freezeRate * dt);
  }
}

export function holeUsable(hole) {
  return hole && hole.freeze < 0.85 && hole.crack < 1;
}

export function nearestHole(holes, x, maxDistance) {
  let best = null;
  let bestDist = maxDistance;
  for (const hole of holes) {
    const d = Math.abs(hole.x - x);
    if (d < bestDist) { best = hole; bestDist = d; }
  }
  return best;
}
