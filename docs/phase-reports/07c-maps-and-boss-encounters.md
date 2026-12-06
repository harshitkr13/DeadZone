# Phase 07C maps and boss encounters

## Playable content

The default is still the 40-by-40 Salvage Yard with the Starter Pistol and three Pursuer waves. Its mixed preview retains its four weapon options. Choose a map and weapon in **Fresh run**, then press **Start fresh run**. Restart restores the current selection and its original ammunition. Each new preview contains seven enemies across three waves. The boss is alone in the last wave. Compositions and balance are provisional.

| Arena | First wave | Second wave | Third wave |
| --- | --- | --- | --- |
| Pumping Station | Pursuer, Rusher | Pursuer, Brute, Spitter, Charger | The Warden |
| Freight Depot | Pursuer, Spitter | Rusher, Brute, Spitter, Charger | The Overlord |

## Layout and entry

[Industrial map data](../../src/world/industrialMaps.ts) defines every footprint with its center, width, depth, height and kind. Both maps use the origin as the player start, half-unit navigation cells and a 1.8-unit camera inset. The previews widen the orthographic view by 50% for longer sightlines. The same projection scale drives automatic aiming.

- **Pumping Station**, 44 by 44. Two 5-by-5 tank bases at (−8, −5) and (8, −5) face two 6-by-4 pump bases at (−8, 7) and (8, 7). The side pipes at (−14, 10) and (14, −9) measure 1 by 7. A 5-by-1 return pipe at (0, 12) interrupts the southern approach. Entries are (0, −14), (−17, 2), (17, 2), (0, 17), (−16, −16) and (16, 16).
- **Freight Depot**, 48 by 48. Two staggered container rows at x = −9 and 9 are three units wide. Their respective (z, depth) pairs are (−10, 10), (8, 12) and (−7, 12), (11, 9). Two 3-by-2 pallets at (−3, −14) and (3, 16) and a 2-by-6 dock at (−16, 8) interrupt lateral sightlines. Entries are (0, −18), (18, 0), (−18, 0), (0, 18), (−19, −18) and (19, 18).

Bosses use the same six validated candidates as ordinary enemies. Supplies drop at eliminated actors. Independent four-neighbor flood fills reached every open navigation cell from the player start at each ordinary and boss clearance. Layouts share geometry across cover, collision, rendering and spawning. Grids are local to a run and shared by equivalent radii. A tick grants at most one search start across all enemies.

The first entry on each wave takes at least 90 ticks. A ground ring warns for 60 ticks before materialization. A blocked or newly unsafe candidate restarts the warning at the replacement location. A safe replacement retains its countdown even if an earlier candidate becomes available again. Candidate selection rejects live actor overlap and positions within five units of the player. Later entries retain the configured interval of 240 ticks in wave one and 120 ticks thereafter.

## Attack and reward rules

| Boss | Configuration | Attack and recovery |
| --- | --- | --- |
| The Warden | 800 health, radius 0.9, pursuit 1.8 units/s | Heavy contact within 1.8 units winds up for 0.8 s and deals 25. The radius-3 shockwave winds up for 1.1 s and deals 20. Charge may start within 4.6 units, locks heading for a 1 s warning, then travels at 6.5 units/s for up to 0.65 s and deals 30 on contact. Each attack recovers for 1.5 s. |
| The Overlord | 1,000 health, radius 0.8, speed 2 units/s | Repositions toward a clear engagement at 7–11 units, with a 16-unit sight check. Alternates a three-bolt spread (−0.15, 0, +0.15 radians) with an eight-way burst at 45-degree intervals. Both lock heading at windup start. Warnings last 0.8 s and 1.2 s respectively. Bolts deal 18 or 12, travel at 7 units/s up to 18 units, and each pattern recovers for 1.4 s. |

The Warden chooses clear contact first unless it just used contact, then clear shockwave unless it just used shockwave, otherwise charge. Contact and shockwave recheck distance and line of sight at resolution. The dash stops on cover, bounds or impact. Its elongated direction marker, shockwave radius ring and lowered recovery silhouette read independently of color. The Overlord uses a directional cue for aimed fire, eight spokes for the radial warning and a lowered silhouette in recovery. The HUD reads the simulation's boss name, health, mode and pending attack. The target meter is visible only during an active encounter with a live target.

All four weapon modes resolve the boss collider and clamped health through existing combat. The economy pays one collectible per elimination. The preview uses normal shops, reloads and emergency ammo. A lethal shot cancels unresolved attacks. Launched bolts remain dangerous after source death until impact, expiry or wave cleanup. Defeat takes precedence over victory. Multi-bolt attacks validate allocation and every direction before consuming a single slot or ID. If fewer than three or eight slots are free, the entire pattern skips launch and the boss recovers normally.

Capacity remains 16 archetypes, 32 waves, 64 enemies per wave, 512 per run, 128 solids per map, 512 cells per grid side, 1,048,576 aggregate grid cells and 64 live bolts. Each preview uses six archetypes. Meshes, indicators and materials are scene-owned. Restart reuses scene resources. Changing map disposes the old scene and WebGL context.

## Verification

The clean starting branch was phase-07/content-progression at f576cde10dee50e0421c922a04498fc80bed1326, tree cc26f59d54ed6ff82b57ecbc400392f547784392. Local, tracking and live main agreed at e790e289fa5939f4f88d74851302392ff6621167. The branch was absent on origin.

The test suite comprises 148 passing cases in 13 files, including the inherited 121. The new suites cover map connectivity, warning timing, both command-driven victories, reset, all weapons against both bosses, search budgeting, shockwave occlusion and evasion, collision-safe charge, death cancellation, radial directions and atomic capacity rejection with mixed ownership. Typecheck, ESLint, formatting, tests, production build, both npm audits, dependency listing and Git whitespace/status checks exited 0. Both audits returned zero vulnerabilities. The 581.94 kB minified JS chunk (149.90 kB gzip) retains the existing Vite size warning. Three.js 0.187.0 is the only direct runtime dependency. The locked cross-spawn correction is 7.1.2.

**Browser controls.** Headless Chrome and Edge used Playwright pointer and keyboard input, actual shop buttons and controlled timestamps passed to the mounted game callback. Both completed both three-wave previews with the Rapid Carbine, purchased a damage upgrade and ended with seven eliminations and 55 health. Fresh runs used all-new encounter state. Restart cleared bolts and upgrades. Explicit pause and WebGL context loss/restoration preserved Warden windup and live Overlord bolts. A separate run in each browser escaped the Warden's ground warning by sprinting and retained 30 health. Other runs ended in defeat. No browser harness assigned health, spawned bosses or forced victory. Captures of maps, warnings, attacks, victories and the 360-pixel viewport are in the external temporary QA directory. Browser victories exercise one weapon; all four weapon matchups have simulation coverage.

**Resources.** Across four alternating pairs of map changes and restarts in each browser, one canvas remained, retired contexts reported lost, and the scheduler probe detected no duplicate pending gameplay callback. At the matched first-wave sample, live buffers/programs/textures/vertex arrays were 28/1/5/7 at Pumping Station and 20/1/5/5 at Freight Depot. An early counter included textures from lost contexts. The corrected measurement filters by actual context validity. Keyboard collision checks stopped the player at each tested industrial structure before it could enter the footprint.

| Browser and boss | Duration | FPS | p95 | Longest frame | Peak bolts | Largest observed search expansion |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome, Warden | 9.33 s | 60.00 | 16.9 ms | 17.2 ms | 0 | 29 |
| Edge, Warden | 9.33 s | 60.00 | 16.8 ms | 23.2 ms | 0 | 29 |
| Chrome, Overlord | 30.00 s | 60.00 | 16.8 ms | 17.1 ms | 8 | 37 |
| Edge, Overlord | 30.00 s | 60.00 | 16.9 ms | 18.1 ms | 8 | 37 |

Each sample used one live boss at 1000 by 600, DPR 1, Intel Iris Xe via ANGLE D3D11. The game received native browser frame intervals. The Warden samples ended at player defeat after charge and shockwave. Both full Overlord samples exercised aimed and radial fire. These frame intervals measure the browser scheduling path, not GPU execution time. The 64-projectile saturation result comes from simulation tests. Short samples do not establish long-session performance.

## Review boundary

Codex authored the implementation, original procedural visuals, tests, browser harnesses and records. Gameplay feel, longer performance runs, developer playtesting and final campaign placement remain open. Phase 07D requires separate approval to place these encounters within ten-wave campaigns and choose difficulty tuning. Suggested local milestone message after review is `feat: add industrial maps and boss encounters`.

## Final engineering review, 2026-12-02

- **Medium — spawn warning stability.** The encounter recomputed the first eligible entry each tick. An earlier entry reopening could restart the timer at that entry even though the warned location remained safe. The encounter now keeps the current warning until that location becomes unsafe or the actor spawns. A test blocks the first entry, reopens it, and requires the replacement to spawn after all 60 ticks. The four browser victory reruns passed.
- **Low — target status.** The HUD used the first actor as a fallback, which could show a defeated target or a placeholder between spawns. It now prefers a live boss, falls back to a live ordinary enemy during active play and hides the meter otherwise. Chrome and Edge verified the hidden meter before spawn and active boss play through victory.
- **Low — cue ownership.** The boss direction cue pool previously depended on the Charger being scheduled. Warden and Overlord presence now also enables that pool, so reuse in a boss-only schedule retains direction cues. The existing procedural assets and cue geometry were retained.
- **Low — invalid selection.** Submitting an empty selector previously remounted the MVP, which discarded the current run. The selector now ignores that submission. A synthetic invalid submission in Chrome and Edge left the existing Freight Depot canvas mounted.

The final suite passed 154 tests across the same 13 files. Added coverage includes continuous boss approaches from every candidate, a full Pumping Station Pulse Launcher clear, an exact-tick lethal Scattergun hit that cancels a due Warden shockwave and registers one drop, and atomic pattern allocation at seven and eight free slots with Pulse, Spitter and boss bolts present. The inherited suite continues to cover Pulse Launcher ammunition at saturation and terminal defeat precedence. Both projected attack and movement tests use simulation time. The normal run still uses the shared fixed step and authoritative snapshots.

Chrome and Edge replayed both Rapid Carbine victories with pointer, keyboard and shop input and controlled timestamps, each ending at seven eliminations and 55 health. The reruns covered Warden windup and active Overlord bolt state through WebGL loss and recovery, restart and narrow viewport presentation. Repeated remount and collision checks reproduced 28/1/5/7 and 20/1/5/5 live buffers/programs/textures/vertex arrays, with one canvas and a single pending gameplay callback. The prior shockwave evasion evidence remains applicable because the attack rules are identical. A full Pulse Launcher clear was verified in simulation on Pumping Station. Complete Starter Pistol and Scattergun clears on both sites and a complete Pulse Launcher clear on Freight Depot remain unverified. The 64-bolt result measures simulation allocation, and observed browser rendering reached eight concurrent bolts.

The follow-up Warden benchmark used native browser frame intervals and synthetic keyboard events to traverse the central aisles while sprinting during attack warnings. Chrome survived 30.00 seconds at 60.00 FPS, 16.8 ms p95 and 17.0 ms longest frame. Edge reached 26.67 seconds before defeat at 60.00 FPS, 16.8 ms p95 and 17.3 ms longest frame. Each ran one Warden, zero bolts and observed up to 5,980 expansions on a navigation search. Chrome exercised charge. Edge exercised charge, contact and shockwave. These complement the original attack-heavy samples and leave sustained production performance open.

Final typecheck, lint, formatting, tests, build, both npm audits, dependency listing, diff whitespace and Git status checks exited 0. Both audits reported zero findings. The final minified script is 582.12 kB (149.97 kB gzip) and retains the Vite chunk-size warning. The manifests, lockfile and pinned CI workflow match Phase 07B. Hosted Phase 07 CI awaits separate Git authorization.

Phase 07D must build three ten-wave campaign maps and three difficulty settings, retain explicit intermissions and win or defeat outcomes, and document tuning. Campaign ordering, unlock conditions, boss wave numbers, difficulty names and modifiers, weapon availability, rewards, and whether campaign completion requires one or all three clears require a design decision. Reuse validated run definitions for map-specific schedules, assemble each fresh run from its map, difficulty and weapon, and expose a stable map-clear result for future persistent unlocks. Versioned storage and lasting unlock handling belong to Phase 07E.

## Affected files

- `README.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/ASSET_REGISTRY.md`
- `docs/brain/02_GAME_DESIGN.md`
- `docs/brain/04_ARCHITECTURE.md`
- `docs/brain/07_COMBAT_SYSTEM.md`
- `docs/brain/08_ENEMY_AI.md`
- `docs/brain/09_WORLD_DESIGN.md`
- `docs/brain/13_TESTING_STRATEGY.md`
- `docs/brain/16_ACCEPTANCE_CRITERIA.md`
- `docs/phase-reports/07c-maps-and-boss-encounters.md`
- `src/combat/projectiles.ts`
- `src/content/contentPreview.ts`
- `src/content/runConfiguration.ts`
- `src/enemy/pursuer.ts`
- `src/main.ts`
- `src/rendering/developmentScene.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/simulation/survivalEncounter.ts`
- `src/ui/developmentDiagnostics.ts`
- `src/world/industrialMaps.ts`
- `tests/unit/bossPreview.test.ts`
- `tests/unit/industrialMaps.test.ts`
