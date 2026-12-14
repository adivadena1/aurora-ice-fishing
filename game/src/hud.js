// hud.js — corner HUD (title, night timer, coins, catch count), the
// catch log that shows what the night is worth, and the overlay panels:
// night-market shop, species album, help, pause, and night summary.
// Panels sit at the edges so the water stays the hero of the frame.

import { VIEW, ICE_Y } from './world.js';
import { UPGRADES, upgradeCost, gearStats } from './shop.js';
import { albumRows, albumProgress } from './album.js';
import { drawFish, roundRect } from './render.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

export function drawHud(ctx, state) {
  drawTitleBlock(ctx, state);
  drawWalletBlock(ctx, state);
  drawPrompt(ctx, state);
  if (!state.overlay) {
    drawOrdersCard(ctx, state);
    drawCatchLog(ctx, state);
  }
  if (state.surge.active) drawSurgeBanner(ctx, state);
  if (state.overlay === 'shop') drawShopPanel(ctx, state);
  if (state.overlay === 'album') drawAlbumPanel(ctx, state);
  if (state.overlay === 'help') drawHelpPanel(ctx, state);
  if (state.overlay === 'pause') drawPausePanel(ctx, state);
  if (state.overlay === 'nightend') drawNightEndPanel(ctx, state);
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(8, 26, 52, ${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 225, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawTitleBlock(ctx, state) {
  panel(ctx, 14, 12, 300, 76, 0.66);
  ctx.fillStyle = '#eafcff';
  ctx.font = `800 25px ${FONT}`;
  ctx.fillText('AURORA ICE FISHING', 28, 42);
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#9fe8ff';
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  ctx.fillText(`Night ${state.night}   ·   ${mins}:${String(secs).padStart(2, '0')} left`, 28, 64);
  // Timer bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 28, 72, 272, 7, 4); ctx.fill();
  const frac = Math.max(0, state.timeLeft / state.nightLength);
  ctx.fillStyle = frac < 0.18 ? '#ff8a7a' : '#5cf2b8';
  if (frac > 0) { roundRect(ctx, 28, 72, 272 * frac, 7, 4); ctx.fill(); }
}

function drawWalletBlock(ctx, state) {
  panel(ctx, VIEW.width - 314, 12, 300, 96, 0.66);
  ctx.textAlign = 'right';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#ffd75c';
  ctx.fillText(`${state.coins} coins`, VIEW.width - 28, 42);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#eafcff';
  ctx.fillText(`Catch counted: ${state.catchCount}`, VIEW.width - 28, 64);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`in creel: ${state.creelValue}c unsold`, VIEW.width - 28, 82);
  // Album progress is always on screen, not only behind the L overlay.
  const progress = albumProgress(state.album);
  ctx.fillStyle = '#8affc8';
  ctx.fillText(`Album: ${progress.found}/${progress.total} species · L album`, VIEW.width - 28, 100);
  ctx.textAlign = 'left';
}

const PROMPTS = {
  sonar: 'Click ice to drill/select a hole · Q sonar · SPACE drop the lure',
  descend: 'Steer A/D or mouse — dodge small fish! SPACE starts the haul up',
  ascend: 'HOLD SPACE / mouse to reel — keep the needle in the green!',
  burst: 'Landed!',
};

function drawPrompt(ctx, state) {
  if (state.overlay || state.surge.active) return;
  const text = state.message && state.time < state.message.until
    ? state.message.text
    : PROMPTS[state.phase];
  if (!text) return;
  ctx.font = `700 16px ${FONT}`;
  const w = ctx.measureText(text).width + 36;
  const x = (VIEW.width - w) / 2;
  panel(ctx, x, 14, w, 36, 0.72);
  ctx.fillStyle = '#fff7e0';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 38);
  ctx.textAlign = 'left';
}

// The bottom dock: one slim bar on the lake floor carrying the whole
// order board and the latest landing. The deep water above it stays
// clear for fish — the board used to sit in two corner panels over
// exactly the giants the player is hunting. Full order detail also
// lives in the shop panel; order targets carry a gold ring in the
// water (render.js), so nothing is lost by going slim.
function shortName(name) {
  return name.replace('Elder Glacier ', '').replace('Indigo ', '').replace('Violet ', '');
}

function drawOrdersCard(ctx, state) {
  if (state.overlay || !state.orders?.length) return;
  const y = VIEW.height - 40;
  panel(ctx, 14, y, 742, 32, 0.8);
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#ffd75c';
  ctx.fillText('ORDERS', 28, y + 21);
  let x = 108;
  state.orders.forEach((order, i) => {
    if (i > 0) {
      ctx.fillStyle = 'rgba(159, 232, 255, 0.45)';
      ctx.fillText('·', x, y + 21);
      x += 14;
    }
    ctx.font = `700 14.5px ${FONT}`;
    ctx.fillStyle = order.done ? '#5cf2b8' : '#eafcff';
    const text = `${order.done ? '✓' : '○'} ${shortName(order.speciesName)} ${order.have}/${order.need}`;
    ctx.fillText(text, x, y + 21);
    x += ctx.measureText(text).width + 6;
    ctx.fillStyle = order.done ? '#5cf2b8' : '#ffd75c';
    const reward = order.done ? 'PAID' : `+${order.reward}c`;
    ctx.fillText(reward, x, y + 21);
    x += ctx.measureText(reward).width + 12;
  });
}

// The catch log, docked beside the orders: latest landing plus what
// the night is worth so far. The full log is in the night summary.
function drawCatchLog(ctx, state) {
  const w = 496;
  const x = VIEW.width - w - 14;
  const y = VIEW.height - 40;
  panel(ctx, x, y, w, 32, 0.8);
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#8affc8';
  ctx.fillText('CATCH LOG', x + 14, y + 21);
  ctx.font = `700 14.5px ${FONT}`;
  const last = state.log[state.log.length - 1];
  ctx.fillStyle = !last ? '#9fc8e8'
    : last.quality === 'Perfect' ? '#ffe98a'
    : last.quality === 'Pristine' ? '#b8ffe8' : '#eafcff';
  ctx.fillText(last ? `${last.quality} ${shortName(last.name)} +${last.value}c` : 'nothing landed yet', x + 112, y + 21);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd75c';
  ctx.fillText(`night worth ${state.nightValue}c`, x + w - 14, y + 21);
  ctx.textAlign = 'left';
}

function drawSurgeBanner(ctx, state) {
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 5);
  ctx.font = `800 21px ${FONT}`;
  const text = '✦ AURORA SURGE — Aurora Koi are rising! (x5 value) ✦';
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW.width - w) / 2;
  ctx.fillStyle = `rgba(64, 24, 96, ${(0.72 * pulse).toFixed(3)})`;
  roundRect(ctx, x, 12, w, 38, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 160, 230, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe3f6';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 38);
  ctx.textAlign = 'left';
}

// Shop geometry is shared with the click handler in main.js.
export const SHOP = { x: 742, y: 196, w: 524, h: 492, rowH: 66, headerH: 92 };

export function shopButtons(state) {
  const buttons = [
    { id: 'sell', x: SHOP.x + 20, y: SHOP.y + 52, w: 250, h: 34 },
    { id: 'close', x: SHOP.x + SHOP.w - 116, y: SHOP.y + 14, w: 96, h: 32 },
  ];
  UPGRADES.forEach((upgrade, i) => {
    buttons.push({
      id: upgrade.id,
      x: SHOP.x + SHOP.w - 136,
      y: SHOP.y + SHOP.headerH + i * SHOP.rowH + 8,
      w: 116, h: 44,
    });
  });
  return buttons;
}

function drawShopPanel(ctx, state) {
  panel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 0.92);
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('NIGHT MARKET', SHOP.x + 20, SHOP.y + 38);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = '#ffd75c';
  ctx.fillText(`${state.coins} coins`, SHOP.x + 300, SHOP.y + 38);

  const buttons = shopButtons(state);
  const sell = buttons[0];
  ctx.fillStyle = state.creelValue > 0 ? '#2f9e6e' : 'rgba(255,255,255,0.14)';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10); ctx.fill();
  ctx.font = `800 16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.creelValue > 0 ? `SELL CATCH  +${state.creelValue}c` : 'CREEL EMPTY',
    sell.x + sell.w / 2, sell.y + 23,
  );
  const close = buttons[1];
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, close.x, close.y, close.w, close.h, 10); ctx.fill();
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('Close (E)', close.x + close.w / 2, close.y + 21);
  ctx.textAlign = 'left';

  UPGRADES.forEach((upgrade, i) => {
    const y = SHOP.y + SHOP.headerH + i * SHOP.rowH;
    const level = state.gear[upgrade.id];
    const cost = upgradeCost(state.gear, upgrade);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(140,225,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(SHOP.x + 18, y - 4);
      ctx.lineTo(SHOP.x + SHOP.w - 18, y - 4);
      ctx.stroke();
    }
    ctx.font = `800 18px ${FONT}`;
    ctx.fillStyle = '#eafcff';
    ctx.fillText(`${upgrade.key}  ${upgrade.name}`, SHOP.x + 20, y + 24);
    // Level pips.
    for (let p = 0; p < upgrade.costs.length; p++) {
      ctx.fillStyle = p < level ? '#5cf2b8' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(SHOP.x + 268 + p * 18, y + 18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `600 13.5px ${FONT}`;
    ctx.fillStyle = '#9fc8e8';
    ctx.fillText(upgrade.blurb, SHOP.x + 20, y + 45);
    ctx.fillStyle = '#8affc8';
    ctx.fillText(`now: ${upgrade.describe(level)}`, SHOP.x + 20, y + 62 - 4);

    const btn = buttons[2 + i];
    const afford = cost !== null && state.coins >= cost;
    ctx.fillStyle = cost === null ? 'rgba(255,255,255,0.12)' : afford ? '#2f9e6e' : 'rgba(200,90,90,0.35)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
    ctx.font = `800 16px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(cost === null ? 'MAXED' : `BUY ${cost}c`, btn.x + btn.w / 2, btn.y + 28);
    ctx.textAlign = 'left';
  });

  if (state.orders?.length) {
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillStyle = '#ffd75c';
    const board = state.orders
      .map((o) => `${o.done ? '✓' : '○'} ${o.speciesName.split(' ').slice(-1)[0]} ${o.have}/${o.need} +${o.reward}c`)
      .join('   ');
    ctx.fillText(`Orders: ${board}`, SHOP.x + 20, SHOP.y + SHOP.h - 36);
  }
  const stats = gearStats(state.gear);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#9fc8e8';
  ctx.fillText(
    `Chain limit ${stats.chainLimit} fish · ${stats.maxHoles} holes · sonar ${stats.sonarRange}px`,
    SHOP.x + 20, SHOP.y + SHOP.h - 14,
  );
}

function drawAlbumPanel(ctx, state) {
  const x = 190, y = 150, w = 900, h = 512;
  panel(ctx, x, y, w, h, 0.93);
  const progress = albumProgress(state.album);
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('SPECIES ALBUM', x + 24, y + 40);
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = '#8affc8';
  ctx.textAlign = 'right';
  ctx.fillText(`${progress.found} / ${progress.total} species landed`, x + w - 24, y + 40);
  ctx.textAlign = 'left';

  const rows = albumRows(state.album);
  const cellW = (w - 48) / 4;
  const cellH = (h - 96) / 3;
  rows.forEach((row, i) => {
    const cx = x + 24 + (i % 4) * cellW;
    const cy = y + 62 + Math.floor(i / 4) * cellH;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, cx + 4, cy + 4, cellW - 8, cellH - 8, 12);
    ctx.fill();
    const fish = {
      species: row.species,
      x: cx + cellW / 2,
      y: cy + cellH / 2 - 14,
      dir: 1,
      phase: i * 1.3,
    };
    drawFish(ctx, fish, state.time, {
      silhouette: !row.entry,
      scale: Math.min(1, (cellW - 40) / row.species.length),
    });
    ctx.textAlign = 'center';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillStyle = row.entry ? '#eafcff' : '#7fa8c8';
    ctx.fillText(row.entry ? row.species.name : '???', cx + cellW / 2, cy + cellH - 30);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#9fc8e8';
    ctx.fillText(
      row.entry ? `${row.layerName} · x${row.entry.count} · best ${row.entry.best}c` : row.hint,
      cx + cellW / 2, cy + cellH - 12,
    );
    ctx.textAlign = 'left';
  });
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#9fc8e8';
  ctx.fillText('Press L or click anywhere to close', x + 24, y + h - 14);
}

function drawHelpPanel(ctx, state) {
  const x = 290, y = 104, w = 700, h = 548;
  panel(ctx, x, y, w, h, 0.94);
  ctx.font = `800 28px ${FONT}`;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('HOW TO FISH THE AURORA', x + 28, y + 46);
  const lines = [
    ['1 · READ', 'Q fires sonar from your hole: species, layer and value'],
    ['', 'light up for a few seconds. Pick your water before you commit.'],
    ['2 · DRILL', 'Click the ice (or B) to drill up to 3 holes. Each hole'],
    ['', 'plate prices it: CRACK %, collapse RISK on the next haul,'],
    ['', 'STREAK bonus, and SONAR value waiting below.'],
    ['STAY/MOVE', 'Consecutive catches at one hole pay +10% each (max +50%),'],
    ['', 'but crack grows every haul and past 55% the hole can'],
    ['', 'collapse mid-streak. Stay for the bonus, or move safe.'],
    ['3 · DIVE', 'SPACE drops the lure. Steer A/D or mouse past the small'],
    ['', 'fish — touching one hooks it and ends the dive. Go deep!'],
    ['4 · HAUL', 'SPACE again (or hook a fish) to rise. Brush fish to add'],
    ['', 'them to the chain. HOLD SPACE to reel, release to ease.'],
    ['', 'Keep the needle in the GREEN arc: red snaps the line,'],
    ['', 'slack shakes fish free. Green time earns Pristine/Perfect.'],
    ['5 · SELL', 'E opens the night market: sell the creel, buy gear that'],
    ['', 'changes the next run. L shows the species album.'],
    ['ORDERS', 'The market posts 3 orders a night (bottom dock), one per'],
    ['', 'layer. Gold-ringed fish are wanted: land one, bonus pays.'],
    ['SURGE', 'When the aurora flares, Aurora Koi rise in midwater'],
    ['', 'for a few seconds at x5 value. Drop everything.'],
  ];
  let ly = y + 84;
  for (const [head, text] of lines) {
    ctx.font = `800 15px ${FONT}`;
    ctx.fillStyle = '#8affc8';
    ctx.fillText(head, x + 28, ly);
    ctx.font = `600 15.5px ${FONT}`;
    ctx.fillStyle = '#eafcff';
    ctx.fillText(text, x + 128, ly);
    ly += 21;
  }
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#ffd75c';
  ctx.fillText('Each night lasts 2 minutes. Press H or click to close.', x + 28, y + h - 22);
}

function drawPausePanel(ctx, state) {
  ctx.fillStyle = 'rgba(6, 16, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.font = `800 44px ${FONT}`;
  ctx.fillStyle = '#eafcff';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 8);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText('P to resume · R to restart the night', VIEW.width / 2, VIEW.height / 2 + 30);
  ctx.textAlign = 'left';
}

function drawNightEndPanel(ctx, state) {
  const x = 390, y = 190, w = 500, h = 330;
  panel(ctx, x, y, w, h, 0.95);
  ctx.textAlign = 'center';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`NIGHT ${state.night} OVER`, VIEW.width / 2, y + 52);
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = '#eafcff';
  const progress = albumProgress(state.album);
  const lines = [
    `Fish landed tonight: ${state.nightCatch}`,
    `Tonight was worth: ${state.nightValue} coins`,
    `Still in creel: ${state.creelValue}c (sell at the market)`,
    `Album: ${progress.found} / ${progress.total} species`,
    `Market orders done: ${state.orders.filter((o) => o.done).length} / ${state.orders.length}`,
    `Coins in purse: ${state.coins}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 102 + i * 34));
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#8affc8';
  ctx.fillText('ENTER — next night      E — night market', VIEW.width / 2, y + h - 34);
  ctx.textAlign = 'left';
}
