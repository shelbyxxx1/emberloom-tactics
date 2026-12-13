# Emberloom Tactics — Stitch the Hollow Night

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shelbyxxx1/emberloom-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shelbyxxx1/emberloom-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete original turn-based tactics game in the browser. Four shadow-stitchers
(Gossamer, Ember, Pillar, Lurk) face six creatures of the Hollow Night on a
10×8 embergrass map that ends: stitch every foe shut within 8 rounds, or the
night keeps you.

- **Grid + terrain that matters** — pinewood and ruins give cover, lantern
  hills extend range and damage, shallows leave you exposed and slow.
- **Units with moves and ranges** — teal flood shows every reachable tile with
  terrain costs; red rings mark foes in range; hover previews exact damage,
  cover maths and killing blows before you commit.
- **Turn order by speed** — the rail at top right shows who acts next, fastest
  first, heroes winning ties.
- **Abilities that combine** — Bind pins a foe, Ignite splashes neighbours,
  Mend restores an ally, Vanish strikes then slips away.
- **Enemy brain** — foes close on the frailest reachable stitcher, take
  killing blows when offered, and prefer hills and cover on the way in.

Play: open `game/index.html` in a desktop browser. Click a glowing tile to
move, click a red-ringed foe to strike, `A` for ability, `Space` to wait,
arrow keys + Enter also play, `R` restarts. No network, no build step.

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `buildDossier`
from `vendor/makefun-game.ts`.
