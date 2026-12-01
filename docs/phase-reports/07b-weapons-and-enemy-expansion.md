# DeadZone — Phase 07B Weapons and Enemy Expansion Implementation Report

## Repository and checkpoint

The local phase-07/content-progression branch started from 50b165f8c83cc7b57af91c03196aa75aa9db4a20 with inherited tree 4c7495590e7d73476faa4e3e759bb9cfdc07ffa1. Local main, origin/main and live main matched e790e289fa5939f4f88d74851302392ff6621167. The 108-case base suite passed. The interrupted work had already implemented the content, mixed encounters, selector, simulation and pooled rendering. Both Chrome and Edge had completed the original and mixed runs, with all four weapons exercised for firing, cover, hits, reloads, upgrades and reset.

## Weapon and economy definitions

| Weapon | Mechanic | Damage | Loaded / reserve / cap | Cooldown / reload, s | Range | Refill / emergency | Damage per level |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Starter Pistol | Semi-auto hitscan | 25 | 12 / 60 / 120 | 0.25 / 1.5 | 25 | 24 / 6 | +10 |
| Rapid Carbine | Automatic hitscan | 12 | 30 / 120 / 240 | 0.10 / 2.0 | 30 | 48 / 15 | +4 |
| Scattergun | Semi-auto spread | 12 per ray | 6 / 36 / 72 | 0.75 / 2.5 | 12 | 12 / 3 | +2 per ray |
| Pulse Launcher | Semi-auto direct-hit bolt | 75 | 4 / 20 / 40 | 1.0 / 2.5 | 30 | 8 / 2 | +15 |

The pistol and MVP prices retain their approved values. Additional content values are provisional. Shots cost one round. The Scattergun uses five fixed offsets from −12° to +12° and samples nearest valid targets against pre-volley health. Damage applies in ray order, clamped by remaining health. At zero health, further impacts on the same target grant zero damage and zero elimination. Shots and impacts are immutable. Up to five unexpired shot records are retained. The carbine samples the current pointer using the fixed-step player anchor and orthographic projection. The click edge remains available for a quick tap. Other weapons retain click-time world aim. Releasing primary fire or clearing input ends automatic fire.

Pulse bolts travel at 14 units/s. Spitter bolts travel at 8. Both use a swept point segment against static cover, boundaries and opposing actor circles. Cover wins ties. A launched hostile bolt remains dangerous after its source dies. A lethal hit cancels an unresolved attack. The pool holds at most 64 bolts. Impact, expiry and inactive wave transitions remove bolts. Restart resets their IDs and state. The simulation resolves weapon commands, advances projectiles, steps enemies, then resolves player damage, drops and outcomes. A launched enemy bolt first moves on the following tick.

Two supplies buy reserve rounds up to the selected cap, three buy up to 40 HP and five buy each of two damage levels. Shot damage is immutable base plus weapon bonus times the purchased level. Emergency reload repeats only when both ammo stores are empty. Preview ammo quantities and bonuses are provisional tuning choices.

## Enemies and waves

| Enemy | HP | Speed | Radius | Damage | Reach | Windup / recovery, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pursuer | 100 | 2.8 | 0.40 | 15 contact | 1.2 | 0.50 / 0.8 |
| Rusher | 60 | 4.6 | 0.30 | 8 contact | 1.0 | 0.25 / 0.6 |
| Brute | 250 | 1.6 | 0.65 | 30 contact | 1.6 | 0.90 / 1.2 |
| Spitter | 80 | 2.2 | 0.40 | 12 bolt | 12 | 0.65 / 1.2 |
| Charger | 140 | 2.5 | 0.45 | 20 dash | 4.5 trigger | 0.80 / 1.5 |

Contact enemies reuse pursuit and recheck reach and cover before damage. The Spitter seeks clear engagement within eight units, retreats below five where a walkable retreat point exists, and rechecks cover and 12-unit range before launching. The Charger locks its heading at windup start. Its dash lasts at most 0.5 seconds at 8 units/s, stops on a blocked step or collision and deals damage at most once. Defeat wins a same-tick outcome tie. Each enemy has its own path and attack state, with shared collider-compatible grids and one aggregate search opportunity per tick.

The original MVP is the default. Preview wave one has a Pursuer and Rusher. Wave two adds a Brute and Spitter. Wave three has two Pursuers and one of each other archetype. Spawn delays and live caps follow MVP wave timing. Select Original MVP or one of four preview loadouts and activate Start fresh run. Restart preserves the active choice and resets all resources, combat state, purchases and enemies.

## Rendering and attribution

Original procedural boxes and cylinders differentiate weapon silhouettes and enemy shapes. Bright bolt cues distinguish opposing energy projectiles by ownership. Charge has a ground direction cue and a separate dash state. Geometry and feedback meshes are pooled and scene-owned. Codex authored the implementation, tests, procedures, documentation and assets. Human balancing feedback and RustLabs eligibility remain pending.

## Integration boundary

Proposed commit: feat: expand Salvage Yard weapons and mixed enemy encounters. Phase 07C can introduce validated map geometry, spawn candidates and boss definitions using these configuration and simulation boundaries. New bosses still require dedicated behaviors, telegraphs, collision tests and map-specific playthrough verification.

## Continuation and verification

The continuation reused the successful pre-interruption gameplay evidence and exercised the final HUD build again. Real Chrome and Edge input with controlled animation timestamps verified selection, cover, hits, reloads, paid damage and reset for all four weapons. Both mixed runs reached 12 eliminations and victory with the Rapid Carbine. Both browsers displayed all five enemy windups, captured a Spitter bolt, evaded a Brute attack and hostile bolt, and paused and evaded a committed Charger dash. Swept cover stops and one-hit dash damage are deterministic test evidence.

Both browsers froze a live Pulse bolt on pause, preserved it across WebGL loss and restoration, resumed its flight and cleared it on restart. Pointer cancellation and focus loss were induced with browser events and verified against held automatic input and ammunition. The lifecycle runs verified layouts at 360 × 640, 1000 × 600 and 1440 × 900, HMR, remount, one canvas, and one pending gameplay frame. Restarting the Pulse preview five times and firing a fresh bolt each time held the measured counts at 16 buffers, one program, nine textures and four vertex arrays in each browser. The default scene retained its five textures in the equivalent restart check. These counts do not cover long sessions, and genuine background-tab behavior and Firefox remain unverified.

All 118 tests passed across 11 files, including the 108 inherited cases. The ten Phase 07B tests cover automatic timing, spread and elimination, projectile sweeps and ownership, weapon and mode validation, restart, Rusher and Brute timing, Spitter behavior, committed Charger evasion and solid collision, lethal cancellation, and complete mixed-preview victory. The mixed-run regression checks the aggregate navigation and projectile caps on every simulated tick.

Typecheck, lint, formatting, tests, production build, dependency listing, Git whitespace and status exited 0. The first full audit exited 1 after npm reported a critical Windows advisory against the inherited ESLint transitive development dependency cross-spawn 7.0.6. A targeted compatible update changed only that lockfile entry to 7.1.2. The final full audit exited 0 with zero findings. The runtime-only audit also reported zero findings. Three.js remains the sole direct runtime dependency. The package manifest and CI workflow match the baseline. The build emitted 575.01 kB minified JavaScript and preserved the existing Vite size warning. All 59 local Markdown links resolved, the new files passed whitespace checks and common credential patterns produced no matches. Screenshots and harnesses stayed outside the repository.

Verified captures are saved under the Windows temporary deadzone-phase02-browser-qa directory with the phase07b prefixes. The active-pulse, brute-windup, spitter-windup, charger-windup, charger-dash, mixed-victory and mvp-victory captures record actual game frames.

### Mixed-wave performance

The 1000 × 600 DPR 1 samples ran on the Intel Core i5-13500H and Iris Xe through ANGLE D3D11. Browser controls reached wave three. The benchmark used synthetic key and pointer events and forwarded wall-clock animation timestamps. Each sample advanced 1,800 simulation ticks, observed all five enemy archetypes, and peaked at five simultaneously live enemies, four pickups and one active projectile. The largest sampled search expanded 625 cells. There were 369 searches per sample. Up to two starts appeared within a rendered frame that advanced more than one simulation tick. The automated run independently verified at most one start per simulation tick.

| Sample | Average FPS | p95 frame | Longest frame |
| --- | ---: | ---: | ---: |
| Chrome 1 | 60.00 | 16.8 ms | 17.0 ms |
| Chrome 2 | 60.00 | 16.8 ms | 17.1 ms |
| Edge 1 | 59.96 | 16.8 ms | 33.5 ms |
| Edge 2 | 60.00 | 16.8 ms | 17.0 ms |

Frame pacing was comparable to the Phase 07A six-Pursuer reference. The first Edge sample contained a longer frame. These short samples cover the mixed preview with one simultaneous projectile, and leave sustained or higher-projectile-load performance unverified.

## Final engineering review

A bolt that reached the arena boundary exactly at the end of a step could remain visible through one extra tick. Bolts now expire on that step. Launch also rejects nonfinite or nonpositive motion and damage, zero direction and origins outside the arena. Launch direction is normalized once. Rendering binds each active bolt ID to a pooled mesh and releases bindings on impact, expiry or restart. These changes preserve the preview tuning and fixed-step ordering.

The 64-bolt stress regression fills the pool, checks unique IDs, advances all bolts, verifies expiration and reuses a slot. A saturated pool rejects a Pulse launch without consuming ammo, starting cooldown or emitting feedback. A Spitter that resolves its windup at capacity takes its normal recovery interval with no launched bolt. The cover tie regression verifies that a coincident bolt-to-target contact loses to cover. The Carbine test checks each of its first 13 ticks and confirms accepted shots at ticks 1, 7 and 13. The final suite has 121 cases across 11 files.

Bolts are swept points tested against the current player circle after player movement and enemy circles before enemy movement. Target motion is sampled at tick boundaries. The solver does not perform a continuous relative-motion sweep across both actors and projectiles. Bolt impacts remove the mesh and update health when they hit an actor. The renderer has no separate impact-marker pool for bolts. Hitscan and spread retain five unexpired shot records and deterministic oldest-first eviction at that limit. The four approved weapons fit inside the cap at their configured intervals and flash duration.

Clean npm ci exited 0. npm explain and npm ls confirmed cross-spawn 7.1.2 through ESLint's declared ^7.0.6 range. The lockfile release URL and integrity match the official npm registry metadata. The lockfile has exactly one package-entry update from the 07A baseline. Both full and runtime-only audits exited 0 with zero vulnerabilities. The published advisory affects 7.x versions below 7.1.0. See the [official advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).

Phase 07C builds toward three distinct campaign maps and two bosses. Salvage Yard is the only approved map name. A pumping station with narrow crossings and a depot with open lanes are design candidates. Boss names, arena assignments, placement, attack patterns and numerical tuning remain open. Layouts need authoritative bounds, cover, spawns and navigation clearance. Bosses need explicit behavior, damage and state rules, readable procedural silhouettes and telegraphs, and verification against the selected arena and existing projectile and render limits. The roadmap calls for ten-wave campaigns as part of Phase 07 overall. Boss placement and balance require playtesting.

Chrome and Edge repeated full mixed-preview victories after the review fixes. Both repeated all four weapon checks, captured the enemy windups, evaded the committed charge, preserved an active Pulse bolt across pause and WebGL recovery, and passed automatic-input clearing, selection, restart and the narrow layout. Active preview resource counts after five restarts stayed at 16 buffers, one program, nine textures and four vertex arrays per browser. The original MVP run, HMR and single-frame-chain evidence remain applicable to the unchanged pistol and runtime paths. The earlier 30-second mixed performance samples remain the reference at one observed active bolt. The 64-bolt regression verifies capacity behavior; it provides no GPU throughput measurement. The final build is 575.50 kB minified with the existing Vite warning.
