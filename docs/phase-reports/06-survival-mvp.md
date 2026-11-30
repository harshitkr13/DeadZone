# DeadZone — Phase 06 Survival MVP Implementation Report

## Playable scope

The local survival branch starts from Phase 05 merge 63293631bf63103d38da17c0a334431b209c24cc (tree f56c10f564c7f098235568fb556a8b447ed16c29). The run starts immediately in Salvage Yard with 100 health, full stamina, 12 loaded rounds and 60 reserve. One Starter Pistol and one enemy archetype support all three waves.

## Simulation and ownership

SurvivalEncounter owns enemies, the spawn countdown, wave state, rotating navigation cursor, currency, damage level, elimination count and persistent pickups. PlayerWorldSimulation integrates movement, inventory, shop commands and terminal transitions at 60 Hz. Each Pursuer owns its own health, facing, route and attack timers. Enemy IDs increase monotonically within a run. Restart creates a fresh encounter and weapon and resets input, timing, camera and player state.

The waves schedule two, four and six enemies respectively. The first enemy uses the inherited spawn and the second arrives after four seconds. Later waves attempt their first spawn on entry, then schedule another every two simulation seconds. The candidate scan cycles through six open grid centers. A candidate needs five units of clearance from the player and at least the sum of radii from every live enemy. If all candidates are occupied, the spawn stays pending and retries after 15 ticks. Killing an enemy or moving away frees spawn space. Pending enemies count toward wave completion.

The single static navigation grid and unit-cost bucket A* are shared. Each tick rotates one search opportunity through the bounded enemy array. The per-actor 15-chase-tick minimum still applies. Actors without a search slot can follow existing routes. Live actors reject overlapping endpoints. Crowded Pursuers may try a short lateral move through the world collision solver and replan from a walkable cell. Tight groups can still queue at cover.

## Tick order and outcomes

Player movement resolves first against the world and live actors. In intermission, a consumed shop or advance command applies before the weapon step. Shots resolve against the nearest live target with lexical ID tie-breaking and cover priority at equal distance. The immutable result captures the ID and endpoint. Enemies then update in deterministic rotation. A newly dead actor produces one drop before entering its dead state, cancelling its pending attack. Player damage is summed and clamped. Defeat takes priority over collection and wave completion. When pending and live counts both reach zero, waves one and two enter intermission and wave three ends in victory.

Each enemy leaves one green marker worth five supplies. Walking within 1.25 units collects it once. Markers persist through intermissions until collected or reset. Twelve enemies bound the total number of markers. Movement, collecting and reloading remain available in intermission. Combat and spawning resume on explicit next-wave input. Victory and defeat freeze simulation, cancel transient shot and reload effects, and leave restart accessible.

## Economy and controls

| Purchase | Cost | Effect |
| --- | ---: | --- |
| Ammunition | 2 | Add up to 24 reserve rounds, capped at 120 |
| Health | 3 | Restore up to 40 HP, capped at 100 |
| Damage | 5 | Add 10 to the base 25 damage, up to two levels |

The game charges only for a valid purchase with an applicable effect. Shop clicks enter the fixed-step command stream. Pause and restart clear queued input. The HUD shows balance, costs, purchase results, wave and enemy counts. Keys 1–3 buy items and N advances from intermission. A completely empty weapon permits a free six-round emergency reserve on R and uses the normal reload timer. This provisional recovery rule avoids trapping a surviving player without a way to fight. Twelve baseline kills require 48 accurate rounds against 72 starting rounds.

## Rendering and lifecycle

Six pooled enemy meshes share geometry and bind to stable enemy IDs. Each has its own windup material. Twelve pickup slots share geometry and material. Removal hides a slot for reuse. Pause, redraw and WebGL restoration obtain the current encounter snapshot. The existing runtime owns the only gameplay animation-frame chain. The DOM, renderer and resources retain their existing mount and disposal lifetimes.

## Implementation and verification history

Before interruption Codex implemented the first encounter, multi-target combat, pickups, progression and shop, and began rendering and HUD integration. The continuation recovered the working tree, verified TypeScript, assigned pooled visuals by ID, diversified spawn order, added crowd sidesteps, corrected misleading first-enemy status, added purchase feedback, and completed terminal effect and emergency reload handling.

The new survival suite covers nearest-target ordering, dead exclusion, constrained spawning and retry, unique IDs, exactly-once drops and collection, pending-wave transitions, scheduling fairness, contact separation, purchase caps, currency conservation, emergency reload and a deterministic three-wave victory followed by a full reset. The inherited 88 tests remain in place.

Browser victory runs use ordinary mouse and keyboard input and shop buttons with controlled animation timestamps. Both browsers exercised purchases, increased hit damage, health restoration, twelve eliminations, a separate defeat and restart. WebGL loss and restoration were exercised through the browser extension. Human playtesting and production balancing remain pending. The game uses provisional movement, spawn, price and recovery parameters.

## Handoff

A single proposed milestone commit is **feat: implement three-wave Salvage Yard survival MVP**. Once the developer accepts the MVP, the roadmap assigns additional content, modes, difficulties, ten-wave maps, bosses and persistent unlocks to Phase 07. Codex authored the changes, tests, procedural presentation and documentation. Hosted Phase 06 CI awaits an authorized push.

## Final verification

All 95 automated tests passed across nine files (88 inherited and seven added). Typecheck, lint, format check, tests, build, npm audit, npm ls --all, git diff --check and git status --short -uall exited 0. The audit reported zero vulnerabilities. Three.js 0.187.0 remains the only direct runtime dependency. The lockfile and CI configuration match HEAD. All 52 local Markdown links resolved. The changed-file credential-pattern scan and new-file whitespace checks passed. The minified JavaScript bundle was 559.83 kB and Vite retained its chunk-size warning.

Chrome and Edge each finished all three waves and bought upgrades with actual controls. Both verified fresh runs after a purchase, victory and defeat. Tests held simulation time while paused and restored WebGL with pickups and multiple enemy records and during intermission. Browser lifecycle checks covered 360 × 640, 1000 × 600 and 1440 × 900, HMR, remount, one canvas and one pending gameplay frame. Five consecutive restarts in each browser retained 16 tracked buffers, one program, five textures and four vertex arrays. Normal lifecycle runs recorded zero page errors. Genuine background-tab visibility, Firefox and long-session resource behavior remain unverified.

Screenshots are outside Git in the Windows temporary directory under deadzone-phase02-browser-qa. The phase06-chrome and phase06-msedge filename prefixes each have active, pickup, shop, final, victory and defeat PNG captures.

### Final-wave benchmark

Windows 11, Intel Core i5-13500H, Intel Iris Xe, ANGLE D3D11, 1000 × 600 at DPR 1. The harness reached wave three using game controls, then supplied synthetic movement and firing events while forwarding wall-clock animation timestamps. Each 30-second sample remained active, reached six simultaneous enemies and had up to one pickup. The largest sampled search expanded 641 cells. The deterministic full-run test observed at most one search start per fixed tick.

| Browser and sample | FPS | p95 interval | Longest interval | Simulation ticks |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1 | 59.99 | 16.8 ms | 17.1 ms | 1800 |
| Chrome 2 | 59.99 | 16.8 ms | 17.1 ms | 1800 |
| Edge 1 | 59.86 | 16.8 ms | 83.6 ms | 1799 |
| Edge 2 | 59.99 | 16.8 ms | 17.1 ms | 1800 |

Earlier movement-only samples ended in defeat after about 25 seconds. Returning fire allowed measurement across the entire 30-second window. The first Edge sample had one long frame. These results cover this greybox encounter on one machine.

## Final engineering review

The review corrected three defects. Dead Pursuers could waste the rotating navigation slot. The next live actor now receives it. Defeat clears the pending spawn count and countdown as well as attack timers. Shop button clicks arriving between simulation ticks previously overwrote each other. They now execute in arrival order, one per fixed tick. Start next wave closes the queue to further clicks, and lifecycle input clearing discards previous commands.

Tests verify spawn recovery with a player camping a candidate, live scheduling after a death, simultaneous attack resolution, independent lethal-shot cancellation, defeat precedence, paid healing, partial reserve refills at capacity, rejection preserving balances and emergency ammunition conservation under repeated reload commands. The full-run simulation uses gameplay commands through all three waves. The reviewed suite contains 99 cases across nine files.

Both Chrome and Edge repeated complete victory runs. A separate purchase followed immediately by a next-wave click reproduced the previous lost transaction in Chrome. The corrected input path processed both actions in order in both browsers. WebGL restoration also preserved the terminal victory state. Two additional 30-second final-wave samples per browser reached six live enemies. Chrome averaged 59.99 and 59.96 FPS with longest frames of 17.1 and 33.3 ms. Edge averaged 59.99 FPS twice with longest frames of 17.7 and 17.3 ms. The four p95 intervals were 16.8–16.9 ms. The earlier Edge frame of 83.6 ms did not recur, and its cause remains undetermined.

Emergency reload can repeat whenever both ammunition stores reach zero. Each grant still occupies the normal reload interval. Twelve five-supply drops give the run a nominal total of 60 supplies. Victory freezes uncollected drops, and the shop closes after the second intermission. Packing all spawn candidates temporarily defers spawning; the player alone cannot block all six. Narrow approaches may queue live actors.

Phase 07 will need map-specific layout and navigation inputs, configurable wave definitions and presentation capacity, per-archetype behavior, selectable weapon configuration and a separately versioned, validated unlock record. These are future integration tasks.
