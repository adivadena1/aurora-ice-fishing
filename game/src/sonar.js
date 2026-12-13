// sonar.js — the pre-commitment scan. A ping sweeps down from the chosen
// hole and briefly reveals each fish it touches: species name, depth
// layer, and value. Reading the sonar is how the angler picks a hole
// and a target layer before the lure ever gets wet.

export const SONAR = {
  baseRange: 430,
  sweepSeconds: 1.6,
  revealSeconds: 7,
  cooldownSeconds: 4,
};

export function createSonar() {
  return { active: false, progress: 0, cooldown: 0, originX: 0 };
}

export function fireSonar(sonar, originX) {
  if (sonar.active || sonar.cooldown > 0) return false;
  sonar.active = true;
  sonar.progress = 0;
  sonar.originX = originX;
  return true;
}

// Advance the sweep. Fish inside the expanding ring get revealed;
// returns the list of fish newly revealed this step (for the ping sound).
export function stepSonar(sonar, dt, fish, range, time) {
  const newly = [];
  if (sonar.cooldown > 0) sonar.cooldown -= dt;
  if (!sonar.active) return newly;
  sonar.progress += dt / SONAR.sweepSeconds;
  const radius = range * Math.min(1, sonar.progress);
  for (const f of fish) {
    if (f.hooked || f.revealedUntil > time) continue;
    const dx = f.x - sonar.originX;
    const dy = f.y - 196;
    if (Math.hypot(dx, dy) <= radius) {
      f.revealedUntil = time + SONAR.revealSeconds;
      newly.push(f);
    }
  }
  if (sonar.progress >= 1) {
    sonar.active = false;
    sonar.cooldown = SONAR.cooldownSeconds;
  }
  return newly;
}

export function sonarRadius(sonar, range) {
  return sonar.active ? range * Math.min(1, sonar.progress) : 0;
}
