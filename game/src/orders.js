// orders.js — the night market's order board. Every night the market
// posts three orders, one per depth layer: land that species tonight
// and the bonus is paid on the spot. Orders give the sonar a purpose
// beyond value — sometimes the cheap shallow fish is the one the
// market is begging for, and the deep giant can wait.

import { SPECIES, LAYERS } from './world.js';

// One order per layer. Shallow and midwater ask for a pair, the deep
// asks for a single giant. The bonus is half the order's base value
// again (rounded to 5c), growing 10% per night so later nights —
// when gear is paid for — still have a reason to chase the board.
export function createOrders(rng, night) {
  return LAYERS.map((layer, layerIndex) => {
    const pool = SPECIES.filter((s) => s.layer === layerIndex && !s.surgeOnly);
    const species = pool[Math.floor(rng() * pool.length)];
    const need = layerIndex === 2 ? 1 : 2;
    const base = species.value * need;
    const reward = Math.round((base * 0.5 * (1 + (night - 1) * 0.1)) / 5) * 5;
    return {
      speciesId: species.id,
      speciesName: species.name,
      layerName: layer.name,
      need,
      have: 0,
      reward,
      done: false,
    };
  });
}

// Record one landed fish against the board. Returns the order it
// completed (so the caller can pay the bonus and announce it), or
// null when the fish only progressed an order — or matched none.
export function progressOrders(orders, speciesId) {
  for (const order of orders) {
    if (order.done || order.speciesId !== speciesId) continue;
    order.have = Math.min(order.need, order.have + 1);
    if (order.have >= order.need) {
      order.done = true;
      return order;
    }
    return null;
  }
  return null;
}

export function ordersDone(orders) {
  return orders.filter((o) => o.done).length;
}
