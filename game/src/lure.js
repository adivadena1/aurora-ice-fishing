// lure.js — the lure's two journeys. Down: steer past the small fish,
// because touching one hooks it and ends the dive. Up: the hooked chain
// trails behind, and every fish the chain brushes joins it — if the
// line can hold the weight through the tension fight.

import { WATER_TOP } from './world.js';

export const LURE = {
  sinkSpeed: 118,
  fastSink: 205,
  slowSink: 58,
  steerSpeed: 235,
  riseSpeed: 96,
  reelRise: 150,
  slackSink: 26,
};

export function createLure(holeX) {
  return {
    x: holeX,
    y: WATER_TOP + 6,
    vx: 0,
    chain: [],        // hooked fish, first-hooked first
    wobble: 0,
  };
}

// One descending step. `steer` is -1, 0, or 1; `pace` is -1 slow, 0
// normal, 1 fast. The lure is tethered to its hole: the further it
// strays sideways, the more the line pulls it back.
export function stepDescent(lure, dt, steer, pace, holeX, maxDepthY) {
  const sink = pace > 0 ? LURE.fastSink : pace < 0 ? LURE.slowSink : LURE.sinkSpeed;
  lure.vx += steer * 900 * dt;
  lure.vx += (holeX - lure.x) * 1.15 * dt;      // line tether
  lure.vx *= Math.pow(0.12, dt);                // water drag
  lure.vx = Math.max(-LURE.steerSpeed, Math.min(LURE.steerSpeed, lure.vx));
  lure.x += lure.vx * dt;
  lure.x = Math.max(24, Math.min(1256, lure.x));
  lure.y += sink * dt;
  lure.wobble += dt * 6;
  return lure.y >= maxDepthY;
}

// One ascending step. Holding reel hauls the chain up fast; letting go
// lets it hang and even sink a little while tension bleeds off.
export function stepAscent(lure, dt, reeling, steer, holeX) {
  lure.vx += steer * 620 * dt;
  lure.vx += (holeX - lure.x) * 2.4 * dt;
  lure.vx *= Math.pow(0.08, dt);
  lure.vx = Math.max(-190, Math.min(190, lure.vx));
  lure.x += lure.vx * dt;
  lure.x = Math.max(24, Math.min(1256, lure.x));
  lure.y += (reeling ? -LURE.reelRise : LURE.slackSink - LURE.riseSpeed * 0.35) * dt;
  lure.wobble += dt * 9;
  return lure.y <= WATER_TOP + 10;
}

// Fish the lure (or the head of the chain) is touching right now.
export function touchingFish(lure, fish) {
  for (const f of fish) {
    if (f.hooked) continue;
    const reach = f.species.length * 0.42;
    const dx = (f.x - lure.x) / reach;
    const dy = (f.y - lure.y) / (reach * 0.55);
    if (dx * dx + dy * dy <= 1) return f;
  }
  return null;
}

// Chain fish trail behind the lure in a loose, swaying column.
export function chainPositions(lure, time) {
  return lure.chain.map((f, i) => ({
    fish: f,
    x: lure.x + Math.sin(time * 3.2 + i * 1.4 + f.phase) * (12 + i * 6) + (i % 2 ? 16 : -16),
    y: lure.y + 22 + i * 44,
    angle: Math.sin(time * 4 + i) * 0.35,
  }));
}
