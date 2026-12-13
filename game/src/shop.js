// shop.js — the night market on the ice. The day's catch is sold here,
// and the coins buy gear that visibly changes the next run: a longer
// line reaches the deep, a wider green zone forgives the fight, a
// stronger sonar reads further, a warm lamp slows the freeze, and a
// fourth hole opens another column of water.

export const UPGRADES = [
  {
    id: 'line', name: 'Longer Line', key: '1',
    blurb: 'Reach deeper water before the reel runs out.',
    costs: [60, 140, 260],
    describe: (level) => `max depth ${[400, 470, 530, 580][level]}px`,
  },
  {
    id: 'green', name: 'Forgiving Reel', key: '2',
    blurb: 'A wider green zone on the tension arc.',
    costs: [50, 120, 220],
    describe: (level) => `green zone +${level * 4}%`,
  },
  {
    id: 'sonar', name: 'Deep Sonar', key: '3',
    blurb: 'The ping reads further across the lake.',
    costs: [45, 110, 200],
    describe: (level) => `range ${430 + level * 130}px`,
  },
  {
    id: 'lamp', name: 'Warm Lamp', key: '4',
    blurb: 'Holes freeze shut much more slowly.',
    costs: [40, 95, 170],
    describe: (level) => `freeze ${[100, 65, 40, 22][level]}% rate`,
  },
  {
    id: 'hole', name: 'Fourth Hole', key: '5',
    blurb: 'Drill and keep one more hole in the ice.',
    costs: [150],
    describe: (level) => `${3 + level} holes max`,
  },
];

export function createGear() {
  return { line: 0, green: 0, sonar: 0, lamp: 0, hole: 0 };
}

export function upgradeCost(gear, upgrade) {
  const level = gear[upgrade.id];
  return level < upgrade.costs.length ? upgrade.costs[level] : null;
}

export function buyUpgrade(state, upgrade) {
  const cost = upgradeCost(state.gear, upgrade);
  if (cost === null) return { ok: false, reason: 'maxed' };
  if (state.coins < cost) return { ok: false, reason: 'coins' };
  state.coins -= cost;
  state.gear[upgrade.id] += 1;
  return { ok: true, cost, level: state.gear[upgrade.id] };
}

// Derived numbers the rest of the game reads from the gear levels.
export function gearStats(gear) {
  return {
    maxDepthY: Math.min(700, 196 + [400, 470, 530, 580][gear.line]), // lure's deepest y
    greenBonus: gear.green * 0.04,
    sonarRange: 430 + gear.sonar * 130,
    freezeRate: 0.011 * [1, 0.65, 0.4, 0.22][gear.lamp],
    maxHoles: 3 + gear.hole,
    chainLimit: 5 + gear.line,
  };
}

// Sell everything in the creel. Returns the coins earned.
export function sellCreel(state) {
  const earned = state.creelValue;
  state.coins += earned;
  state.creelValue = 0;
  state.creel = [];
  return earned;
}
