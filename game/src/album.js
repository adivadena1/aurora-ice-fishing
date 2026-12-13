// album.js — the species album. Every species ever landed fills in its
// silhouette; the rest stay as dark shapes with a hint of where they
// live. Aurora Koi only appears while the sky is surging.

import { SPECIES, LAYERS } from './world.js';

export function createAlbum() {
  return { caught: {}, totalCaught: 0, bestValue: 0 };
}

export function recordCatch(album, species, value) {
  const entry = album.caught[species.id] || { count: 0, best: 0 };
  entry.count += 1;
  entry.best = Math.max(entry.best, value);
  album.caught[species.id] = entry;
  album.totalCaught += 1;
  album.bestValue = Math.max(album.bestValue, value);
  return entry.count === 1; // true when this species is new to the album
}

export function albumProgress(album) {
  const found = SPECIES.filter((s) => album.caught[s.id]).length;
  return { found, total: SPECIES.length };
}

export function albumRows(album) {
  return SPECIES.map((species) => ({
    species,
    entry: album.caught[species.id] || null,
    layerName: LAYERS[species.layer].name,
    hint: species.surgeOnly
      ? 'Only while the aurora surges'
      : `Lives in ${LAYERS[species.layer].name}`,
  }));
}
