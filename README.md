# Aurora Ice Fishing — 12 species, 3 depth layers, 3 market orders, crack-risk streaks, sonar holes

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/adivadena1/aurora-ice-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/adivadena1/aurora-ice-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete ice-fishing game for the desktop browser, built for the
make.fun **Best Fishing Game** bounty. One polar night at a time on a
frozen lake under the aurora: read the sonar, drill your holes, dive
past the small fish, haul a chain up through the tension arc, sell the
catch at the night market, and fill the species album.

![Cover screenshot](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a desktop browser (or serve the folder with
any static server). No network, no build step, no dependencies.

Each night lasts **2 minutes**:

1. **Read** — press `Q` to fire sonar from your hole. Species, depth
   layer, and value light up for a few seconds. Pick your water before
   you commit.
2. **Drill** — click the ice (or `B`) to drill up to 3 holes. Holes
   freeze shut over time and crack a little with every haul; a fully
   cracked hole collapses and is lost. Every hole wears a decision
   plate: **CRACK %**, the **collapse RISK** on your next haul, your
   **STREAK** bonus, and the **SONAR value waiting below** it.
3. **Dive** — `SPACE` drops the lure. Steer with `A`/`D` or the mouse
   past the small fish: touching one hooks it and ends the dive. The
   deep layer holds the giants.
4. **Haul** — `SPACE` again (or hook a fish) to rise. Brush fish on the
   way up to add them to the chain. **Hold** `SPACE` or the mouse to
   reel, release to ease off, and keep the needle in the **green** of
   the great tension arc around the hole. Sustained red snaps the
   line; sustained slack shakes fish free. Time in the green earns
   **Pristine** (x1.5) and **Perfect** (x2) quality.
5. **Sell** — `E` opens the night market: sell the creel and buy gear
   that changes the next run (longer line, wider green zone, deeper
   sonar, warm lamp, a fourth hole). `L` shows the species album.
6. **Orders** — the market posts **3 orders a night, one per depth
   layer** (slim dock along the lake floor, gold **ORDER** rings on
   wanted fish in the water): land that species and the bonus
   (half the order's base value again, +10% per night) pays on the
   spot. Sonar stops being only about value — sometimes the cheap
   shallow fish is the one the market is begging for. While hauling,
   a chip beside the lure prices the chain on the line.

When the **aurora surges**, the sky flares and Aurora Koi rise in
midwater for a few seconds at x5 value. Drop everything.

### Stay or move: crack risk vs hot-hole streak

Consecutive landed catches at the same hole build a **streak**:
+10% fish value per streak step, capped at +50%. But every haul
stresses the rim (+10% crack, +4.5% per fish in the chain), and once
the projected crack passes 55% the hole can **collapse on that haul**
— chance is the square of the overshoot: 0% at 55% projected crack,
25% at 77.5%, certain at 100%. The plate above each hole prices both
sides live, and sonar reveals the total value waiting under each hole,
so staying for the bonus or moving to fresh ice is arithmetic, not
vibes. A snap or an empty haul resets the streak.

### Controls

| Input | Action |
| --- | --- |
| Mouse | Aim on the ice, steer the lure, hold to reel |
| `SPACE` | Drop lure / start haul / hold to reel |
| `A` `D` or arrows | Steer; `W`/`S` slow/fast sink |
| `Q` | Sonar ping |
| `B` | Drill at the aim marker |
| `1`–`4` | Select hole |
| `E` | Night market (sell + upgrades, keys `1`–`5`, `S` sells) |
| `L` | Species album |
| `H` | Help |
| `P` | Pause |
| `R` | Restart the night |
| `M` | Mute |

## The lake

Three depth layers (Shallows, Midwater, The Deep), 3 market orders a
night, 5 gear lines with 13 levels between them, and twelve original
species, each with its own silhouette (deep spiny perch, beaked pike,
plated sturgeon with a shark tail, ribbon-finned koi, whiskered
catfish, crystal eel) and its own pull rhythm in the tension fight —
darting, pulsing, heavy, steady — so every catch has to be read, not
mashed.
All art is drawn in code on one canvas; all sound is synthesized with
WebAudio. There are no external assets.

## Screenshots

Real renders of the game at 1280x720, in `screenshots/`:

- `1-cover.jpg` — Aurora Surge: koi on the line, chain of three
  priced on the chip, tension arc in the green, order dock below.
- `2-sonar.jpg` — sonar sweep revealing species, layer, and value.
- `3-tension.jpg` — hauling two deep giants, needle near the red.
- `4-shop.jpg` — the night market: sell the creel, buy gear.

## Source layout

- `game/index.html` — page shell and canvas.
- `game/src/main.js` — night loop, phases, surge, landing, staging.
- `game/src/world.js` — layers, twelve species, fish, ice holes.
- `game/src/sonar.js` — the pre-commitment scan.
- `game/src/lure.js` — the dive and the haul, chain geometry.
- `game/src/tension.js` — the tension fight and catch quality.
- `game/src/shop.js` — night-market upgrades and gear stats.
- `game/src/album.js` — species collection.
- `game/src/render.js` — sky, aurora, ice, water, fish, tension arc.
- `game/src/hud.js` — corner HUD, catch log, shop/album/help panels.
- `game/src/input.js` — keyboard and mouse intents.
- `game/src/audio.js` — synthesized WebAudio sound effects.
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  the output directory and writes `dossier.json` via the vendored
  make.fun library in `vendor/makefun-game.ts`.

Run it locally with `MAKEFUN_OUTPUT_DIR=$HOME/temporary/aurora-out node main.ts`
(Node 22+).

## License

MIT — see [LICENSE](LICENSE).
