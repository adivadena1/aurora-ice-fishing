// render.js — draws the whole scene on one canvas: aurora sky, the ice
// sheet with its tent and night market, three depth layers of water,
// twelve hand-drawn species, the line, the chain, and the great tension
// arc that rings the hole while a catch is being hauled up.

import { VIEW, ICE_Y, WATER_TOP, LAYERS, crackRisk, streakBonus, sonarHoleValue } from './world.js';
import { greenZone, TENSION, tensionBand } from './tension.js';
import { chainPositions } from './lure.js';
import { sonarRadius } from './sonar.js';
import { gearStats } from './shop.js';

const STARS = [];
for (let i = 0; i < 130; i++) {
  STARS.push({ x: (i * 173.3) % VIEW.width, y: (i * 61.7) % 158, r: 0.6 + ((i * 7) % 10) / 7, tw: i * 0.7 });
}
const SNOW_SPARKLES = [];
for (let i = 0; i < 90; i++) {
  SNOW_SPARKLES.push({ x: (i * 149.9) % VIEW.width, y: ICE_Y + 3 + ((i * 29.3) % 12), tw: i * 1.3 });
}
const BUBBLES = [];
for (let i = 0; i < 42; i++) {
  BUBBLES.push({ x: (i * 211.7) % VIEW.width, speed: 7 + ((i * 13) % 9), off: (i * 83.1) % 500, r: 1 + ((i * 5) % 3) });
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawLakeFloor(ctx, state);
  drawSonar(ctx, state);
  drawFishSchool(ctx, state);
  drawLineAndLure(ctx, state);
  drawIceSheet(ctx, state);
  drawCamp(ctx, state);
  drawHoles(ctx, state);
  drawAngler(ctx, state);
  drawTensionArc(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
}

function drawSky(ctx, state) {
  const t = state.time;
  const surge = state.surge.active;
  const grad = ctx.createLinearGradient(0, 0, 0, ICE_Y + 6);
  grad.addColorStop(0, surge ? '#1b2a6e' : '#101c4e');
  grad.addColorStop(0.55, surge ? '#274b8f' : '#1d3a78');
  grad.addColorStop(1, surge ? '#3f8f9e' : '#2c6a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, ICE_Y + 6);

  for (const star of STARS) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.7 + star.tw));
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon with a soft halo, upper right.
  const moonX = 1152, moonY = 58;
  const halo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 58);
  halo.addColorStop(0, 'rgba(240,248,255,0.5)');
  halo.addColorStop(1, 'rgba(240,248,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 60, moonY - 60, 120, 120);
  ctx.fillStyle = '#f4f9ff';
  ctx.beginPath(); ctx.arc(moonX, moonY, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,205,230,0.55)';
  ctx.beginPath(); ctx.arc(moonX - 6, moonY - 4, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(moonX + 7, moonY + 7, 3.2, 0, Math.PI * 2); ctx.fill();

  drawAurora(ctx, state);

  // Distant glacier ridge along the horizon.
  ctx.fillStyle = 'rgba(38, 64, 120, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, ICE_Y);
  const peaks = [0, 70, 150, 240, 330, 430, 520, 620, 715, 815, 905, 1005, 1100, 1200, 1280];
  const heights = [26, 48, 34, 58, 40, 64, 44, 56, 38, 60, 42, 52, 36, 50, 30];
  peaks.forEach((x, i) => ctx.lineTo(x, ICE_Y - heights[i]));
  ctx.lineTo(VIEW.width, ICE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 240, 255, 0.75)';
  peaks.forEach((x, i) => {
    if (i % 2 === 0) return;
    const y = ICE_Y - heights[i];
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 13); ctx.lineTo(x, y); ctx.lineTo(x + 13, y + 13);
    ctx.lineTo(x + 4, y + 9); ctx.lineTo(x - 4, y + 11);
    ctx.closePath(); ctx.fill();
  });
}

// Three flowing aurora ribbons; during a surge they flare bright and
// throw violet and pink fringes — the sky itself announces the koi.
function drawAurora(ctx, state) {
  const t = state.time;
  const surge = state.surge.active;
  const ribbons = [
    { baseY: 52, amp: 20, color: surge ? '92,255,178' : '72,230,170', alpha: surge ? 0.55 : 0.38, speed: 0.35, width: surge ? 34 : 24 },
    { baseY: 80, amp: 25, color: surge ? '120,240,255' : '80,200,240', alpha: surge ? 0.46 : 0.3, speed: 0.26, width: surge ? 27 : 19 },
    { baseY: 36, amp: 16, color: surge ? '255,127,212' : '170,110,255', alpha: surge ? 0.44 : 0.24, speed: 0.44, width: surge ? 21 : 14 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of ribbons) {
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      for (let x = -20; x <= VIEW.width + 20; x += 32) {
        const y = r.baseY
          + Math.sin(x * 0.0045 + t * r.speed + pass) * r.amp
          + Math.sin(x * 0.011 - t * r.speed * 1.6) * r.amp * 0.45
          + pass * 7;
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${r.color},${(r.alpha * (1 - pass * 0.3)).toFixed(3)})`;
      ctx.lineWidth = r.width * (1 - pass * 0.26);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWater(ctx, state) {
  const grad = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW.height);
  grad.addColorStop(0, '#1d7f9e');
  grad.addColorStop(0.34, '#17618f');
  grad.addColorStop(0.68, '#143f78');
  grad.addColorStop(1, '#101f56');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_TOP, VIEW.width, VIEW.height - WATER_TOP);

  // Layer tints and faint boundary lines, labelled at the left edge.
  ctx.font = '600 11px "Trebuchet MS", sans-serif';
  for (const layer of LAYERS) {
    ctx.fillStyle = layer.tint;
    ctx.fillRect(0, layer.top, VIEW.width, layer.bottom - layer.top);
    ctx.fillStyle = 'rgba(190, 235, 255, 0.5)';
    ctx.fillText(layer.name.toUpperCase(), 10, layer.top + 15);
  }
  ctx.strokeStyle = 'rgba(170, 225, 255, 0.14)';
  ctx.setLineDash([6, 8]);
  for (const y of [LAYERS[1].top, LAYERS[2].top]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Aurora light shafts slanting through the water from each open hole.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const hole of state.holes) {
    if (hole.freeze > 0.85) continue;
    const shaft = ctx.createLinearGradient(hole.x, WATER_TOP, hole.x, 640);
    shaft.addColorStop(0, state.surge.active ? 'rgba(120,255,200,0.20)' : 'rgba(140,230,255,0.13)');
    shaft.addColorStop(1, 'rgba(140,230,255,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(hole.x - 26, WATER_TOP);
    ctx.lineTo(hole.x + 26, WATER_TOP);
    ctx.lineTo(hole.x + 110, 640);
    ctx.lineTo(hole.x - 56, 640);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rising bubbles.
  ctx.fillStyle = 'rgba(210, 245, 255, 0.35)';
  for (const b of BUBBLES) {
    const y = VIEW.height - 12 - ((b.off + state.time * b.speed) % 496);
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(state.time + b.off) * 4, y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLakeFloor(ctx, state) {
  // Rocky floor with glowing crystals and swaying kelp.
  ctx.fillStyle = '#0d1c44';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 64) {
    ctx.lineTo(x, 704 + Math.sin(x * 0.02) * 6);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  const crystals = [90, 260, 470, 690, 905, 1120, 1230];
  for (let i = 0; i < crystals.length; i++) {
    const x = crystals[i];
    const glow = 0.5 + 0.3 * Math.sin(state.time * 1.4 + i * 1.7);
    ctx.fillStyle = `rgba(92, 232, 255, ${(0.35 * glow + 0.25).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x - 8, 712); ctx.lineTo(x, 672 - (i % 3) * 9); ctx.lineTo(x + 8, 712);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(200, 140, 255, ${(0.3 * glow + 0.2).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x + 7, 712); ctx.lineTo(x + 15, 688); ctx.lineTo(x + 22, 712);
    ctx.closePath(); ctx.fill();
  }

  ctx.strokeStyle = 'rgba(52, 200, 160, 0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = 40 + i * 92;
    const sway = Math.sin(state.time * 1.1 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(x, 714);
    ctx.quadraticCurveTo(x + sway * 0.4, 676, x + sway, 640 - (i % 4) * 12);
    ctx.stroke();
  }
}

function drawSonar(ctx, state) {
  const range = gearStats(state.gear).sonarRange;
  const radius = sonarRadius(state.sonar, range);
  if (radius <= 0) return;
  const fade = 1 - state.sonar.progress;
  ctx.save();
  ctx.strokeStyle = `rgba(120, 255, 220, ${(0.75 * fade + 0.15).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(state.sonar.originX, WATER_TOP, radius, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = `rgba(120, 255, 220, ${(0.3 * fade).toFixed(3)})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(state.sonar.originX, WATER_TOP, radius * 0.82, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// One fish, drawn from its species recipe: body, tail wag, fins,
// markings, eye. `silhouette` renders the dark album/sonar shape.
// Body plan per species: height ratio, tail and dorsal style, snout.
// Silhouettes must read apart at thumbnail size — a perch is deep and
// spiny, a pike is a torpedo with a beak, a sturgeon carries plates
// and a shark tail, the koi trails ribbons.
const BODY_PLANS = {
  minnow:   { h: 0.34, tail: 'fork',    dorsal: 'small',  snout: 0.5 },
  smelt:    { h: 0.3,  tail: 'fork',    dorsal: 'small',  snout: 0.54 },
  perch:    { h: 0.58, tail: 'round',   dorsal: 'spiny',  snout: 0.48 },
  pike:     { h: 0.3,  tail: 'fork',    dorsal: 'rear',   snout: 0.66 },
  trout:    { h: 0.42, tail: 'square',  dorsal: 'sail',   snout: 0.52 },
  burbot:   { h: 0.3,  tail: 'round',   dorsal: 'long',   snout: 0.5 },
  char:     { h: 0.46, tail: 'fork',    dorsal: 'sail',   snout: 0.5 },
  koi:      { h: 0.44, tail: 'ribbon',  dorsal: 'sail',   snout: 0.5 },
  sturgeon: { h: 0.36, tail: 'shark',   dorsal: 'rear',   snout: 0.64 },
  eel:      { h: 0.2,  tail: 'ribbon',  dorsal: 'fringe', snout: 0.54 },
  catfish:  { h: 0.44, tail: 'round',   dorsal: 'sail',   snout: 0.52 },
  salmon:   { h: 0.44, tail: 'fork',    dorsal: 'sail',   snout: 0.56 },
};

export function drawFish(ctx, fish, time, options = {}) {
  const sp = fish.species;
  const plan = BODY_PLANS[sp.shape] || BODY_PLANS.trout;
  const scale = options.scale || 1;
  const len = sp.length * scale;
  const hgt = len * plan.h;
  const dir = fish.dir || 1;
  const wag = Math.sin(time * (sp.eel ? 7 : 5.2) + (fish.phase || 0)) * 0.22;
  const nose = len * plan.snout;

  ctx.save();
  ctx.translate(fish.x, fish.y);
  if (options.angle) ctx.rotate(options.angle);
  ctx.scale(dir, 1);

  const body = options.silhouette ? '#12244d' : sp.body;
  const belly = options.silhouette ? '#12244d' : sp.belly;
  const fin = options.silhouette ? '#12244d' : sp.fin;

  // Tail fin, wagging — style per body plan.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(-len * 0.44, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  if (plan.tail === 'fork') {
    ctx.moveTo(0, 0);
    ctx.lineTo(-len * 0.3, -hgt * 0.6);
    ctx.quadraticCurveTo(-len * 0.17, 0, -len * 0.3, hgt * 0.6);
    ctx.quadraticCurveTo(-len * 0.12, 0, 0, 0);
  } else if (plan.tail === 'shark') {
    // Heterocercal: long upper lobe, short lower lobe.
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.3, -hgt * 0.55, -len * 0.38, -hgt * 0.95);
    ctx.quadraticCurveTo(-len * 0.16, -hgt * 0.25, -len * 0.2, hgt * 0.3);
    ctx.quadraticCurveTo(-len * 0.08, hgt * 0.12, 0, 0);
  } else if (plan.tail === 'ribbon') {
    const sway = Math.sin(time * 6 + (fish.phase || 0)) * hgt * 0.18;
    ctx.moveTo(0, -hgt * 0.18);
    ctx.quadraticCurveTo(-len * 0.3, -hgt * 0.55 + sway, -len * 0.4, -hgt * 0.2 + sway);
    ctx.quadraticCurveTo(-len * 0.27, sway, -len * 0.4, hgt * 0.38 + sway);
    ctx.quadraticCurveTo(-len * 0.27, hgt * 0.45 + sway, 0, hgt * 0.18);
  } else if (plan.tail === 'round') {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.28, -hgt * 0.52, -len * 0.32, 0);
    ctx.quadraticCurveTo(-len * 0.28, hgt * 0.52, 0, 0);
  } else { // square
    ctx.moveTo(0, -hgt * 0.14);
    ctx.lineTo(-len * 0.25, -hgt * 0.46);
    ctx.lineTo(-len * 0.25, hgt * 0.46);
    ctx.lineTo(0, hgt * 0.14);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dorsal fin — spiny comb, rear-set, long low ridge, eel fringe, sail.
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (plan.dorsal === 'spiny') {
    ctx.moveTo(-len * 0.3, -hgt * 0.42);
    for (let i = 0; i < 5; i++) {
      const bx = -len * 0.3 + i * len * 0.11;
      ctx.lineTo(bx + len * 0.045, -hgt * (0.8 - i * 0.05));
      ctx.lineTo(bx + len * 0.09, -hgt * 0.46);
    }
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.34, -len * 0.3, -hgt * 0.42);
  } else if (plan.dorsal === 'rear') {
    ctx.moveTo(-len * 0.42, -hgt * 0.34);
    ctx.quadraticCurveTo(-len * 0.3, -hgt * 0.92, -len * 0.14, -hgt * 0.4);
    ctx.quadraticCurveTo(-len * 0.3, -hgt * 0.42, -len * 0.42, -hgt * 0.34);
  } else if (plan.dorsal === 'long' || plan.dorsal === 'fringe') {
    ctx.moveTo(-len * 0.44, -hgt * 0.3);
    ctx.quadraticCurveTo(0, -hgt * 0.72, len * 0.3, -hgt * 0.36);
    ctx.quadraticCurveTo(0, -hgt * 0.42, -len * 0.44, -hgt * 0.3);
  } else if (plan.dorsal === 'small') {
    ctx.moveTo(-len * 0.1, -hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.06, -hgt * 0.82, len * 0.2, -hgt * 0.38);
    ctx.quadraticCurveTo(len * 0.04, -hgt * 0.48, -len * 0.1, -hgt * 0.42);
  } else { // sail
    ctx.moveTo(-len * 0.18, -hgt * 0.4);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.24, -hgt * 0.36);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.5, -len * 0.18, -hgt * 0.4);
  }
  ctx.closePath();
  ctx.fill();

  // Body with a light belly. Pike and sturgeon stretch into a beak;
  // the catfish head is broad and flat.
  const headTop = sp.shape === 'catfish' ? 0.3 : 0.36;
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.22, -hgt * 0.58, len * 0.16, -hgt * 0.5);
  ctx.quadraticCurveTo(len * headTop, -hgt * 0.42, nose, 0);
  ctx.quadraticCurveTo(len * headTop, hgt * 0.44, len * 0.14, hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.24, hgt * 0.56, -len * 0.5, 0);
  ctx.fill();

  if (!options.silhouette) drawMarkings(ctx, sp, len, hgt, nose);

  // Pectoral fin, fluttering — the koi trails a ribbon instead.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.16, hgt * 0.16);
  ctx.rotate(0.5 + Math.sin(time * 8 + (fish.phase || 0)) * 0.3);
  ctx.beginPath();
  if (sp.shape === 'koi') {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-len * 0.05, hgt * 0.55, -len * 0.22, hgt * 0.85);
    ctx.quadraticCurveTo(-len * 0.02, hgt * 0.5, len * 0.09, hgt * 0.22);
  } else {
    ctx.ellipse(0, hgt * 0.16, len * 0.1, hgt * 0.2, 0.4, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();

  if ((sp.whiskers || sp.shape === 'burbot') && !options.silhouette) {
    // Catfish whiskers sweep sideways; the burbot wears one chin barbel.
    ctx.strokeStyle = 'rgba(230, 220, 255, 0.85)';
    ctx.lineWidth = 1.6;
    if (sp.shape === 'burbot') {
      ctx.beginPath();
      ctx.moveTo(nose * 0.82, hgt * 0.34);
      ctx.quadraticCurveTo(nose * 0.8, hgt * 0.72, nose * 0.62, hgt * 0.8);
      ctx.stroke();
    } else {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.48, hgt * 0.12 * s);
        ctx.quadraticCurveTo(len * 0.66, hgt * 0.3 * s, len * 0.74, hgt * 0.16 * s);
        ctx.stroke();
      }
    }
  }

  // Eye and gill line.
  if (!options.silhouette) {
    ctx.strokeStyle = 'rgba(20, 40, 80, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
    ctx.stroke();
    const eyeX = Math.min(len * 0.38, nose - len * 0.09);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(eyeX, -hgt * 0.14, Math.max(2.4, hgt * 0.13), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14264d';
    ctx.beginPath(); ctx.arc(eyeX + len * 0.02, -hgt * 0.14, Math.max(1.4, hgt * 0.075), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMarkings(ctx, sp, len, hgt, nose = len * 0.52) {
  ctx.save();
  // Clip markings to the body silhouette.
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.22, -hgt * 0.58, len * 0.16, -hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.36, -hgt * 0.42, nose, 0);
  ctx.quadraticCurveTo(len * 0.36, hgt * 0.44, len * 0.14, hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.24, hgt * 0.56, -len * 0.5, 0);
  ctx.clip();
  ctx.fillStyle = sp.markColor;
  ctx.strokeStyle = sp.markColor;
  if (sp.mark === 'stripe') {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-len * 0.5, -hgt * 0.09, len, hgt * 0.18);
  } else if (sp.mark === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.34 + i * len * 0.19, -hgt * 0.6, len * 0.08, hgt * 1.2);
  } else if (sp.mark === 'spots' || sp.mark === 'stars') {
    ctx.globalAlpha = 0.8;
    const dots = [[-0.3, -0.18], [-0.12, 0.08], [0.04, -0.24], [0.16, 0.14], [-0.22, 0.26], [0.28, -0.08]];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx * len, dy * hgt, sp.mark === 'stars' ? 2.6 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.mark === 'mottle') {
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.38 + i * len * 0.13, Math.sin(i * 2.4) * hgt * 0.22, len * 0.07, hgt * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.mark === 'plates') {
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.16, -hgt * 0.32, hgt * 0.22, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (sp.mark === 'glow' || sp.mark === 'aurora') {
    const bands = sp.mark === 'aurora'
      ? ['#5cf2b8', '#5cc8ff', '#c86bff', '#ff7fd4']
      : ['#38e8ff', '#8af2ff'];
    bands.forEach((color, i) => {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(-len * 0.24 + i * len * 0.17, -hgt * 0.12 + (i % 2) * hgt * 0.2, len * 0.11, hgt * 0.3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawFishSchool(ctx, state) {
  const wanted = new Set((state.orders || []).filter((o) => !o.done).map((o) => o.speciesId));
  for (const f of state.fish) {
    if (f.hooked) continue;
    const revealed = f.revealedUntil > state.time;
    if (wanted.has(f.species.id)) {
      // Market-order target: a gold ring in the water itself, so the
      // board is readable where the decision happens — no panel needed.
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 215, 92, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -state.time * 14;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.species.length * 0.66, f.species.length * 0.27, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      const tag = 'ORDER';
      const tw = ctx.measureText(tag).width + 14;
      const tx = Math.max(4, Math.min(VIEW.width - tw - 4, f.x - tw / 2));
      const ty = Math.min(VIEW.height - 68, f.y + f.species.length * 0.27 + 5);
      ctx.fillStyle = 'rgba(92, 58, 8, 0.88)';
      roundRect(ctx, tx, ty, tw, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#ffd75c';
      ctx.textAlign = 'center';
      ctx.fillText(tag, tx + tw / 2, ty + 13);
      ctx.textAlign = 'left';
      ctx.restore();
    }
    if (revealed) {
      // Sonar highlight ring + name tag with layer and value.
      ctx.strokeStyle = 'rgba(120, 255, 220, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.species.length * 0.62, f.species.length * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, f, state.time);
    if (revealed) {
      const label = `${f.species.name} · ${f.species.value}c`;
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      const w = ctx.measureText(label).width + 14;
      const lx = Math.max(4, Math.min(VIEW.width - w - 4, f.x - w / 2));
      const ly = f.y - f.species.length * 0.34 - 24;
      ctx.fillStyle = 'rgba(8, 30, 52, 0.82)';
      roundRect(ctx, lx, ly, w, 19, 9);
      ctx.fill();
      ctx.fillStyle = '#b8ffe8';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + w / 2, ly + 14);
      ctx.textAlign = 'left';
    }
  }
}

function drawLineAndLure(ctx, state) {
  const lure = state.lure;
  if (!lure) return;
  const hole = state.holes[state.selectedHole];
  if (!hole) return;
  const rodTipX = hole.x + 34;
  const rodTipY = ICE_Y - 44;

  // The line: a slight sag curve from rod tip through the hole to the lure.
  const band = state.phase === 'ascend' ? tensionBand(state.fight.tension, gearStats(state.gear).greenBonus) : 'cool';
  ctx.strokeStyle = band === 'red' ? '#ff5c5c' : band === 'green' ? '#8affc8' : 'rgba(235, 248, 255, 0.9)';
  ctx.lineWidth = band === 'red' ? 3.2 : 2.6;
  ctx.beginPath();
  ctx.moveTo(rodTipX, rodTipY);
  ctx.quadraticCurveTo(hole.x + 8, ICE_Y - 6, hole.x, WATER_TOP + 2);
  const sag = state.phase === 'ascend' ? 4 : 16;
  ctx.quadraticCurveTo((hole.x + lure.x) / 2, (WATER_TOP + lure.y) / 2 + sag, lure.x, lure.y);
  ctx.stroke();

  // Chain fish hang below the lure, heads up toward the hook.
  const positions = chainPositions(lure, state.time);
  for (const p of positions) {
    drawFish(ctx, { ...p.fish, x: p.x, y: p.y, dir: 1 }, state.time, { angle: -0.9 + p.angle });
  }

  // Chain value chip: what is on the line right now, surge included,
  // so the haul-or-ease decision carries its price tag with it.
  if (state.phase === 'ascend' && state.lure.chain.length > 0) {
    const chain = state.lure.chain;
    const worth = chain.reduce((sum, f) => sum + f.species.value * (f.species.surgeOnly ? 5 : 1), 0);
    const label = `CHAIN ${chain.length} fish · ${worth}c on the line`;
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(label).width + 30;
    const cx = Math.max(w / 2 + 6, Math.min(VIEW.width - w / 2 - 6, lure.x + 136));
    const cy = Math.max(216, lure.y - 26);
    ctx.fillStyle = 'rgba(8, 26, 52, 0.85)';
    roundRect(ctx, cx - w / 2, cy - 17, w, 34, 17);
    ctx.fill();
    ctx.strokeStyle = '#ffd75c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 5);
    ctx.textAlign = 'left';
  }

  // The glowing lure itself.
  const glow = ctx.createRadialGradient(lure.x, lure.y, 1, lure.x, lure.y, 22);
  glow.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 200, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lure.x - 24, lure.y - 24, 48, 48);
  ctx.fillStyle = '#ffd75c';
  ctx.beginPath();
  ctx.ellipse(lure.x, lure.y, 5, 8, Math.sin(lure.wobble) * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e85f6b';
  ctx.beginPath(); ctx.arc(lure.x, lure.y - 6, 3, 0, Math.PI * 2); ctx.fill();
}

function drawIceSheet(ctx, state) {
  const grad = ctx.createLinearGradient(0, ICE_Y, 0, WATER_TOP + 8);
  grad.addColorStop(0, '#eaf6ff');
  grad.addColorStop(0.5, '#bfe2f6');
  grad.addColorStop(1, '#7fb8dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, ICE_Y, VIEW.width, WATER_TOP - ICE_Y + 4);
  // Snow drifts.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 148;
    ctx.beginPath();
    ctx.ellipse(x, ICE_Y + 2, 58, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (const s of SNOW_SPARKLES) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 2 + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.fillRect(s.x, s.y, 2, 2);
  }
  // Aim marker on the ice while choosing where to drill.
  if (state.phase === 'sonar' && !state.overlay) {
    const x = state.aimX;
    ctx.strokeStyle = 'rgba(255, 215, 92, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(x, ICE_Y + 7, 30, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Tent, lantern, and the night-market stall at the left end of the ice.
function drawCamp(ctx, state) {
  const t = state.time;
  // Market stall.
  const sx = 36;
  ctx.fillStyle = '#7a4a2c';
  ctx.fillRect(sx, ICE_Y - 30, 74, 30);
  ctx.fillStyle = '#96603a';
  ctx.fillRect(sx - 4, ICE_Y - 36, 82, 8);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ff8a7a' : '#fff2dc';
    ctx.beginPath();
    ctx.moveTo(sx - 8 + i * 15, ICE_Y - 36);
    ctx.lineTo(sx + 7 + i * 15, ICE_Y - 36);
    ctx.lineTo(sx + 2 + i * 15, ICE_Y - 56);
    ctx.lineTo(sx - 13 + i * 15, ICE_Y - 56);
    ctx.closePath(); ctx.fill();
  }
  // Crates of fish and a hanging lantern.
  ctx.fillStyle = '#5c3a20';
  ctx.fillRect(sx + 6, ICE_Y - 22, 26, 14);
  ctx.fillRect(sx + 40, ICE_Y - 22, 26, 14);
  ctx.fillStyle = '#9fe8d8';
  ctx.beginPath(); ctx.ellipse(sx + 19, ICE_Y - 23, 10, 4, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb8d8';
  ctx.beginPath(); ctx.ellipse(sx + 53, ICE_Y - 23, 10, 4, -0.2, 0, Math.PI * 2); ctx.fill();
  drawLantern(ctx, sx + 84, ICE_Y - 44, t);
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff2dc';
  ctx.fillText('NIGHT MARKET', sx - 2, ICE_Y - 62);

  // Tent at the right end.
  const tx = 1178;
  ctx.fillStyle = '#e85f6b';
  ctx.beginPath();
  ctx.moveTo(tx - 42, ICE_Y);
  ctx.lineTo(tx, ICE_Y - 52);
  ctx.lineTo(tx + 42, ICE_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c83c50';
  ctx.beginPath();
  ctx.moveTo(tx, ICE_Y - 52);
  ctx.lineTo(tx + 42, ICE_Y);
  ctx.lineTo(tx + 8, ICE_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75c';
  ctx.beginPath();
  ctx.moveTo(tx - 11, ICE_Y);
  ctx.lineTo(tx, ICE_Y - 30);
  ctx.lineTo(tx + 11, ICE_Y);
  ctx.closePath(); ctx.fill();
  drawLantern(ctx, tx - 54, ICE_Y - 16, t + 2);
}

function drawLantern(ctx, x, y, t) {
  const flicker = 0.85 + 0.15 * Math.sin(t * 9 + x);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 34 * flicker);
  glow.addColorStop(0, 'rgba(255, 205, 110, 0.75)');
  glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 36, y - 36, 72, 72);
  ctx.fillStyle = '#3c2c1c';
  ctx.fillRect(x - 5, y - 8, 10, 15);
  ctx.fillStyle = '#ffd75c';
  ctx.fillRect(x - 3, y - 5, 6, 9);
}

function drawHoles(ctx, state) {
  // Decision plates are laid out first, selected hole first: any plate
  // that would overlap an already-placed one staggers to another row
  // (down toward the ice, then up) so no plate ever covers a
  // neighbour's numbers — holes can sit as close as 96px apart.
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  const plates = state.holes.map((hole, i) => {
    const selected = i === state.selectedHole;
    const riskPct = Math.round(crackRisk(hole, 2) * 100);
    const streakPct = Math.round(streakBonus(hole.streak || 0) * 100);
    const below = sonarHoleValue(hole, state.fish, state.time);
    // RISK(2): collapse risk priced on a typical 2-fish haul. At most
    // two lines (streak and sonar share the second) so three plate
    // rows fit the sky band even in the worst case: 4 holes 96px
    // apart, selected shifted +172, every plate full height.
    const lines = [`CRACK ${Math.round(hole.crack * 100)}%  RISK(2) ${riskPct}%`];
    const extras = [];
    if (streakPct > 0) extras.push(`STREAK +${streakPct}%`);
    if (below > 0) extras.push(`SONAR ~${below}c`);
    if (extras.length) lines.push(extras.join(' · '));
    const plateW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
    const plateH = lines.length * 15 + 8;
    // The selected hole's plate steps aside (toward the emptier half
    // of the lake) so the tension arc and the angler never cover the
    // numbers the decision depends on.
    const shift = selected ? (hole.x >= VIEW.width / 2 ? -200 : 200) : 0;
    const plateX = Math.max(plateW / 2 + 6, Math.min(VIEW.width - plateW / 2 - 6,
      hole.x + shift));
    return { lines, plateW, plateH, plateX, plateY: ICE_Y - 34 - plateH, riskPct };
  });
  // HUD panels drawn after the scene are obstacles, not scenery:
  // title (left), prompt (centre), wallet (right). A row intersecting
  // one is not a free row; if every row at this x is blocked, the
  // plate slides horizontally into the gap between the panels.
  const hudRects = [
    { x: 14, y: 12, w: 300, h: 76 },
    { x: 390, y: 12, w: 500, h: 38 },
    { x: 966, y: 12, w: 300, h: 96 },
  ];
  const priority = state.holes.map((hole, i) => i)
    .sort((a, b) => (b === state.selectedHole) - (a === state.selectedHole));
  // Candidate spots per plate, nearest first. Three rows fit the
  // band: tops 44/86/128, tallest plate 38px, bottom edge 166.
  const candidatesOf = (p) => {
    const gapX = Math.max(314 + p.plateW / 2, Math.min(966 - p.plateW / 2, p.plateX));
    const list = [];
    for (const x of [p.plateX, gapX,
      p.plateX - 48, p.plateX + 48, p.plateX - 96, p.plateX + 96,
      p.plateX - 144, p.plateX + 144, p.plateX - 192, p.plateX + 192,
      p.plateX - 240, p.plateX + 240, p.plateX - 288, p.plateX + 288,
      p.plateX - 384, p.plateX + 384]) {
      const cx = Math.max(p.plateW / 2 + 6, Math.min(VIEW.width - p.plateW / 2 - 6, x));
      for (const y of [128, 86, 44]) {
        if (y + p.plateH > ICE_Y - 14) continue;
        const underHud = hudRects.some((r) =>
          cx + p.plateW / 2 > r.x + 4 && cx - p.plateW / 2 < r.x + r.w - 4 &&
          y < r.y + r.h + 4 && r.y < y + p.plateH + 4);
        if (!underHud) list.push([cx, y]);
      }
    }
    return list;
  };
  // Backtracking assignment (<=4 plates): greedy can paint itself
  // into a corner in the worst case, exhaustive search cannot.
  const placed = [];
  const assign = (k) => {
    if (k >= priority.length) return true;
    const p = plates[priority[k]];
    for (const [cx, y] of candidatesOf(p)) {
      const clash = placed.some((q) =>
        Math.abs(cx - q.plateX) < (p.plateW + q.plateW) / 2 + 4 &&
        y < q.plateY + q.plateH + 4 && q.plateY < y + p.plateH + 4);
      if (clash) continue;
      const keepX = p.plateX, keepY = p.plateY;
      p.plateX = cx; p.plateY = y;
      placed.push(p);
      if (assign(k + 1)) return true;
      placed.pop();
      p.plateX = keepX; p.plateY = keepY;
    }
    return false;
  };
  assign(0);
  // Selected hole last: its decision plate always wins any overlap.
  const order = state.holes.map((hole, i) => i)
    .sort((a, b) => (a === state.selectedHole) - (b === state.selectedHole));
  for (const i of order) {
    const hole = state.holes[i];
    const selected = i === state.selectedHole;
    // Radiating cracks grow with use — the warning before collapse.
    if (hole.crack > 0.08) {
      ctx.strokeStyle = `rgba(70, 120, 170, ${(0.35 + hole.crack * 0.5).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      const spokes = 5 + Math.floor(hole.crack * 5);
      for (let s = 0; s < spokes; s++) {
        const angle = (s / spokes) * Math.PI * 2 + hole.x * 0.01;
        const len = 34 + hole.crack * 66 + ((s * 29) % 17);
        ctx.beginPath();
        ctx.moveTo(hole.x + Math.cos(angle) * 24, ICE_Y + 7 + Math.sin(angle) * 5);
        ctx.lineTo(hole.x + Math.cos(angle) * len, ICE_Y + 7 + Math.sin(angle) * len * 0.22);
        ctx.stroke();
      }
    }
    // Open water in the hole, rimmed with chipped ice.
    ctx.fillStyle = '#0e4a72';
    ctx.beginPath();
    ctx.ellipse(hole.x, ICE_Y + 7, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 230, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(hole.x - 7, ICE_Y + 5, 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Freeze-over: a pale skin creeping across the hole.
    if (hole.freeze > 0.04) {
      ctx.fillStyle = `rgba(230, 246, 255, ${(hole.freeze * 0.92).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(hole.x, ICE_Y + 7, 38 * Math.min(1, hole.freeze + 0.25), 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = selected ? '#ffd75c' : 'rgba(255,255,255,0.8)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(hole.x, ICE_Y + 7, 39, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (selected) {
      ctx.fillStyle = '#ffd75c';
      ctx.beginPath();
      ctx.moveTo(hole.x - 7, ICE_Y - 14);
      ctx.lineTo(hole.x + 7, ICE_Y - 14);
      ctx.lineTo(hole.x, ICE_Y - 5);
      ctx.closePath(); ctx.fill();
    }
    // Freeze / crack warnings above the hole.
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    if (hole.freeze >= 0.85) {
      ctx.fillStyle = '#bfe9ff';
      ctx.fillText('FROZEN — click to re-drill', hole.x, ICE_Y - 20);
    } else if (hole.crack > 0.7) {
      ctx.fillStyle = '#ffb35c';
      ctx.fillText('ICE CRACKING!', hole.x, ICE_Y - 20);
    }
    // Decision plate: crack state, collapse risk on a typical 2-fish
    // haul, hot-hole streak, and the sonar value waiting below. Big
    // enough to read at thumbnail size — stay or move, priced.
    const { lines, plateW, plateH, plateX, plateY, riskPct } = plates[i];
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = selected ? 'rgba(10, 32, 54, 0.88)' : 'rgba(10, 32, 54, 0.62)';
    ctx.strokeStyle = riskPct >= 25 ? '#ff8a7a' : selected ? '#ffd75c' : 'rgba(160,220,255,0.55)';
    ctx.lineWidth = selected ? 2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(plateX - plateW / 2, plateY, plateW, plateH, 7);
    ctx.fill(); ctx.stroke();
    lines.forEach((line, li) => {
      ctx.fillStyle = li === 0
        ? (riskPct >= 25 ? '#ffab9a' : riskPct > 0 ? '#ffd75c' : '#bfe9ff')
        : line.startsWith('STREAK') ? '#ffb35c' : '#8affc8';
      ctx.fillText(line, plateX, plateY + 16 + li * 15);
    });
    ctx.textAlign = 'left';
  }
}

// The angler sits by the selected hole, rod bent by the fight.
function drawAngler(ctx, state) {
  const hole = state.holes[state.selectedHole];
  if (!hole) return;
  const x = hole.x - 44;
  const y = ICE_Y;
  const fighting = state.phase === 'ascend';
  const lean = fighting ? Math.sin(state.time * 6) * 2.5 : Math.sin(state.time * 1.4) * 1;
  ctx.save();
  ctx.translate(x, y);
  // Sled seat and boots.
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(-16, -6, 34, 6);
  ctx.fillStyle = '#3c2c4e';
  ctx.fillRect(8, -9, 16, 7);
  // Parka body.
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath();
  ctx.ellipse(lean, -26, 15, 20, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e86a3c';
  ctx.beginPath();
  ctx.ellipse(lean + 3, -18, 13, 12, 0.12, 0, Math.PI);
  ctx.fill();
  // Fur hood and face.
  ctx.fillStyle = '#fff2dc';
  ctx.beginPath(); ctx.arc(lean + 4, -48, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(lean + 7, -47, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c6a8a';
  ctx.beginPath(); ctx.arc(lean + 3, -53, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14264d';
  ctx.beginPath(); ctx.arc(lean + 10, -48, 1.6, 0, Math.PI * 2); ctx.fill();
  // Arm to the rod.
  ctx.strokeStyle = '#ff8a5c';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lean + 8, -34);
  ctx.lineTo(26, -26);
  ctx.stroke();
  // Rod, bending under tension.
  const bend = fighting ? state.fight.tension * 22 : 3;
  ctx.strokeStyle = '#5c3a20';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(18, -20);
  ctx.quadraticCurveTo(52, -44 - bend * 0.4, 78, -44 + bend * 0.55);
  ctx.stroke();
  ctx.restore();
}

// The hero gauge: a broad arc ringing the hole. Green is safe, the red
// tip snaps the line, the pale root is slack. The needle is the fight.
function drawTensionArc(ctx, state) {
  if (state.phase !== 'ascend' || !state.lure) return;
  const hole = state.holes[state.selectedHole];
  if (!hole) return;
  const cx = hole.x;
  const cy = ICE_Y + 8;
  const radius = 108;
  const start = Math.PI * 1.08;
  const sweep = Math.PI * 0.84;
  const [lo, hi] = greenZone(gearStats(state.gear).greenBonus);
  const angleFor = (v) => start + sweep * Math.max(0, Math.min(1, v));

  ctx.save();
  ctx.lineCap = 'round';
  const segments = [
    [0, TENSION.slackLine, 'rgba(160, 200, 235, 0.85)'],
    [TENSION.slackLine, lo, 'rgba(92, 200, 255, 0.9)'],
    [lo, hi, '#3ce88a'],
    [hi, TENSION.redLine, '#ffb35c'],
    [TENSION.redLine, 1, '#ff5c5c'],
  ];
  for (const [a, b, color] of segments) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, angleFor(a), angleFor(b));
    ctx.stroke();
  }
  // Dark outline ticks at the zone boundaries.
  ctx.strokeStyle = 'rgba(10, 24, 52, 0.65)';
  ctx.lineWidth = 2;
  for (const v of [0, lo, hi, TENSION.redLine, 1]) {
    const a = angleFor(v);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius - 9), cy + Math.sin(a) * (radius - 9));
    ctx.lineTo(cx + Math.cos(a) * (radius + 9), cy + Math.sin(a) * (radius + 9));
    ctx.stroke();
  }
  // Needle.
  const na = angleFor(state.fight.tension);
  const nx = cx + Math.cos(na) * radius;
  const ny = cy + Math.sin(na) * radius;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#14264d';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(nx, ny, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#14264d';
  ctx.beginPath(); ctx.arc(nx, ny, 3.6, 0, Math.PI * 2); ctx.fill();

  const band = tensionBand(state.fight.tension, gearStats(state.gear).greenBonus);
  const label = band === 'red' ? 'LINE SNAPPING!' : band === 'slack' ? 'TOO SLACK!' : band === 'green' ? 'IN THE GREEN' : band === 'hot' ? 'EASE OFF…' : 'REEL!';
  const labelColor = band === 'red' || band === 'slack' ? '#ff8a7a' : band === 'green' ? '#8affc8' : '#ffe9b8';
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  // Pill above the arc, clear of the fisher and the needle, on a dark
  // backing so the band label never fights the aurora behind it.
  const labelW = ctx.measureText(label).width + 28;
  const labelY = cy - radius - 30;
  ctx.fillStyle = 'rgba(8, 26, 52, 0.82)';
  roundRect(ctx, cx - labelW / 2, labelY, labelW, 26, 13);
  ctx.fill();
  ctx.strokeStyle = labelColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = labelColor;
  ctx.fillText(label, cx, labelY + 18);
  ctx.textAlign = 'left';
  // Danger meter: how close the chain is to snapping/slipping, read
  // straight from fight.danger so the loss is never unannounced.
  const danger = state.fight.danger || 0;
  if (danger > 0.04) {
    const dw = 230;
    const dx = VIEW.width / 2 - dw / 2;
    const dy = VIEW.height - 78;
    ctx.fillStyle = 'rgba(8, 26, 52, 0.88)';
    roundRect(ctx, dx - 86, dy - 7, dw + 100, 24, 12); ctx.fill();
    ctx.strokeStyle = danger > 0.66 ? '#ff5c5c' : '#ffb35c';
    ctx.lineWidth = 1.5;
    roundRect(ctx, dx - 86, dy - 7, dw + 100, 24, 12); ctx.stroke();
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd9d0';
    ctx.fillText('DANGER', dx - 76, dy + 9);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, dx, dy, dw, 9, 5); ctx.fill();
    ctx.fillStyle = danger > 0.66 ? '#ff5c5c' : '#ffb35c';
    roundRect(ctx, dx, dy, Math.max(9, dw * Math.min(1, danger)), 9, 5); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    if (p.kind === 'droplet') {
      ctx.fillStyle = `rgba(170, 235, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 225, 140, ${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'fish') {
      // A landed fish bursting out of the hole onto the ice.
      ctx.save();
      ctx.globalAlpha = alpha;
      drawFish(ctx, { species: p.species, x: p.x, y: p.y, dir: p.dir, phase: p.phase }, state.time, { angle: p.angle });
      ctx.restore();
    }
  }
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const alpha = Math.max(0, 1 - f.age / f.life);
    ctx.font = `800 ${f.size || 16}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = f.color;
    ctx.globalAlpha = alpha;
    ctx.fillText(f.text, f.x, f.y - f.age * 34);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
