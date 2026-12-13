// tension.js — the line-tension fight. Reeling in raises tension, letting
// go drops it, and every hooked fish pulls back with its own rhythm.
// Keep the needle in the green arc: sustained red snaps the line,
// sustained slack lets the newest fish shake free. Time spent in the
// green is what turns a catch Pristine, then Perfect.

export const TENSION = {
  reelRate: 0.72,      // tension gained per second while holding reel
  slackRate: 0.58,      // tension lost per second while released
  baseGreen: [0.42, 0.74],
  redLine: 0.9,
  slackLine: 0.16,
  snapAfter: 1.15,     // seconds of continuous red before the line snaps
  slipAfter: 1.4,      // seconds of continuous slack before a fish slips
};

export function greenZone(greenBonus) {
  const [lo, hi] = TENSION.baseGreen;
  return [Math.max(0.2, lo - greenBonus), Math.min(0.88, hi + greenBonus)];
}

// How hard the whole chain pulls right now. Each species pattern is a
// different waveform, so the player reads the fish instead of mashing.
export function chainPull(chain, time) {
  let pull = 0;
  for (const f of chain) {
    const sp = f.species;
    let wave = 1;
    if (sp.pattern === 'darting') {
      wave = 0.55 + Math.max(0, Math.sin(time * 3.1 + f.phase)) * 1.15;
    } else if (sp.pattern === 'pulsing') {
      wave = 0.8 + Math.sin(time * 2.2 + f.phase) * 0.45;
    } else if (sp.pattern === 'heavy') {
      wave = 1.05 + Math.sin(time * 0.9 + f.phase) * 0.18;
    } else {
      wave = 0.9 + Math.sin(time * 1.6 + f.phase) * 0.12;
    }
    pull += sp.fight * wave;
  }
  return pull;
}

export function createFight() {
  return {
    tension: 0.35,
    redTime: 0,
    slackTime: 0,
    greenTime: 0,
    totalTime: 0,
    peakTension: 0,
    // 0..1 progress toward losing the chain (snap or slip, whichever is
    // closer). The HUD reads this to flash its warning before the line
    // actually goes, so a loss never feels unannounced.
    danger: 0,
  };
}

// Advance the fight one step. Returns 'snap', 'slip', or null.
// `reeling` is the player's hold; `pull` comes from chainPull().
export function stepFight(fight, dt, reeling, pull, greenBonus) {
  const [lo, hi] = greenZone(greenBonus);
  const drift = reeling ? TENSION.reelRate : -TENSION.slackRate;
  // Fish pull drags tension up even when the player lets go; a heavy
  // chain can push a careless angler into the red on its own.
  fight.tension += (drift + pull * 0.16 - 0.1) * dt;
  fight.tension = Math.max(0, Math.min(1.05, fight.tension));
  fight.peakTension = Math.max(fight.peakTension, fight.tension);
  fight.totalTime += dt;

  if (fight.tension >= lo && fight.tension <= hi) fight.greenTime += dt;

  if (fight.tension >= TENSION.redLine) {
    fight.redTime += dt;
    if (fight.redTime >= TENSION.snapAfter) return 'snap';
  } else {
    fight.redTime = Math.max(0, fight.redTime - dt * 2);
  }

  if (fight.tension <= TENSION.slackLine && pull > 0) {
    fight.slackTime += dt;
    if (fight.slackTime >= TENSION.slipAfter) return 'slip';
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt * 2);
  }
  fight.danger = Math.max(
    fight.redTime / TENSION.snapAfter,
    fight.slackTime / TENSION.slipAfter,
  );
  return null;
}

// Catch quality from how cleanly the fight was played. Quality is a
// price multiplier at the night market.
export function catchQuality(fight) {
  if (!fight || fight.totalTime <= 0) return { name: 'Fine', multiplier: 1 };
  const greenShare = fight.greenTime / fight.totalTime;
  if (greenShare >= 0.72 && fight.peakTension < 0.92) {
    return { name: 'Perfect', multiplier: 2 };
  }
  if (greenShare >= 0.45) return { name: 'Pristine', multiplier: 1.5 };
  return { name: 'Fine', multiplier: 1 };
}

export function tensionBand(tension, greenBonus) {
  const [lo, hi] = greenZone(greenBonus);
  if (tension >= TENSION.redLine) return 'red';
  if (tension > hi) return 'hot';
  if (tension >= lo) return 'green';
  if (tension <= TENSION.slackLine) return 'slack';
  return 'cool';
}
