# DeadZone — Phase 05 Enemy AI and Pathfinding Implementation Report

## Starting point

The private DeadZone repository started clean on the local-only phase-05/enemy-ai branch. HEAD, main, origin/main and live main matched 9a6a5d6f1cccc0996fa6b525fe322afd809c8dfc. Its tree was 023b29228e332513c50bbdafcf2c6a768423d243. The inherited suite had 76 passing cases. Three.js remains the sole direct runtime dependency.

## Encounter and navigation

PlayerWorldSimulation owns one Pursuer. It spawns across the sorting rail at (7.25, 1.25), with 100 HP, radius 0.4 and speed 2.8 units/s. Its snapshot carries identity, heading, health, behavior, timer and search counters. The simulation retains the route and waypoint index. Presentation reads the snapshot.

The static 80-by-80 grid partitions the shared yard into 0.5-unit squares. Cell centers must clear the arena boundary. Each whole square must clear solid footprints by the enemy radius. This conservative test can close a narrow passage. Four-neighbor A* uses unit costs, a Manhattan heuristic, deterministic tie handling and integer priority buckets. Let V be the number of grid cells including blocked cells and E the number of directed walkable adjacencies. Each cell expands once at most, and each examined edge can enqueue at most one successful cost update. Obsolete queue entries are popped and skipped after closure. Within a bucket, entries are popped last-in-first-out in a fixed neighbor order. Manhattan consistency keeps the minimum f cursor monotonic. Its maximum is V - 1 + 2(size - 1), so scanning bucket gaps costs O(V) in total. Including arrays, edge visits, stale entries and path reconstruction, worst-case time and space are O(V + E) per search for this uniform-cost square grid. Grid construction is O(V × solids) once. A blocked start yields no route. A blocked or disconnected goal yields the closest reachable cell by Manhattan distance, or an empty path if already there.

The Pursuer follows center waypoints without overshooting. Shared continuous collision clips movement at obstacles and boundaries. Chase replans after the target changes cell or the route runs out. Search starts are separated by at least 15 chase ticks (0.25 seconds at 60 Hz) per enemy. The countdown holds during windup and recovery, so neither state can cause a search burst. A new nonempty route rejoins the current cell center before turning. The actors reject moves ending inside the other live actor’s collision radius sum. That contact rule keeps them from pushing each other and can stop a diagonal move outright. The environment solver sweeps continuously against static solids. Static occupancy survives encounter resets.

## Combat and presentation

Each fixed step resolves player input and shots before the enemy attack. Both hitscan and contact checks use shared solid cover. A clear target within 1.2 units starts a 0.5-second windup. Resolution rechecks distance and cover, applies at most 15 damage, then enters 0.8 seconds of recovery even on a miss. A lethal shot cancels a due attack. The recorded shot endpoint stays fixed as the target moves.

The rust-colored procedural enemy has a facing plate, an amber windup and a flattened dead pose. The HUD reports player health, stamina, ammunition, enemy health, behavior and terminal feedback from the rendered snapshot. Elimination leaves the yard explorable. At zero player health the simulation clears active shot effects and cancels an unfinished reload without transferring ammunition. It retains the immutable shot record, freezes further gameplay and keeps restart accessible. Restart restores both actors and weapon state. Scene resources share the existing renderer lifetime. All decisions use the existing 60 Hz simulation and single frame chain.

## Verification and acceptance evidence

- All 83 tests passed across eight files. The 76 inherited cases retain their combat and runtime guarantees with the training beacon confined to test fixtures. Seven new cases cover deterministic shortest detours, invalid and disconnected cells, blocked-goal retry and recovery, safe pursuit, frame-rate equivalence, attack boundaries, evasion, occlusion, lethal cancellation, health bounds and restart.
- Chrome and Edge exercised the sorting-rail detour, windup, keyboard sprint evasion, contact damage, defeat, restart and four mouse-fired hits reducing health from 100 to zero. The gameplay harness used browser keyboard and mouse input with controlled timestamps. The lifecycle checks exercised pause, explicit resume, WebGL loss and restoration, HMR, one canvas and one pending frame chain. Narrow and desktop widths were 360, 1000 and 1440 CSS pixels. Actual background-tab visibility was unavailable. Firefox was unavailable. Disconnected topology and corner occlusion were tested deterministically.
- The initial browser detour expanded 83 cells in one search. Two three-second real-time movement and firing samples per browser at 1000 by 600, DPR 1 on Windows 11, i5-13500H and Iris Xe with ANGLE D3D11 yielded 59.99–60.00 FPS. Chrome p95 was 16.8 ms and Edge p95 was 16.8–16.9 ms. These samples cover one enemy.
- Typecheck, lint, format check, Vitest, production build, npm audit, dependency-tree validation, Git diff whitespace and short status all exited 0. Audit reported zero vulnerabilities. The build retained the existing chunk warning (555.13 kB minified JavaScript). Hosted Phase 05 CI awaits an authorized push.
- Screenshots reside outside the repository under the developer's temporary directory in deadzone-phase02-browser-qa. The phase05-chrome-detour.png, phase05-chrome-windup.png and corresponding phase05-msedge images record actual game frames.

## Review handoff

Codex authored the implementation, procedural presentation, tests and documentation under the developer's authorization. Subjective tuning and human playtesting remain open. One local commit after review would capture this coherent change: feat: add Pursuer AI and Salvage Yard pathfinding. Phase 06 can reuse the grid, enemy state and damageable boundary for the approved three-wave survival encounter, drops, purchase and run outcomes. Multi-enemy targeting, identity assignment and crowd interaction require explicit integration in that phase.

## Final engineering review

The defeat transition previously froze an active tracer or reload indefinitely because subsequent steps stopped advancing the weapon timers. On the defeat tick, the simulation now clears both timers, preserves the last immutable shot and keeps the ammunition totals. Two regression cases reproduced the problem and passed after the fix.

The final suite passed 88 tests across eight files. It preserves the original 83 cases and adds breadth-first shortest-distance comparisons on a mixed-obstacle grid, checks against the world solver for every open directed cardinal transition, a rapid target-change check for 15-tick search spacing, and the two defeat cases. The attack timing test now verifies the 48th recovery tick.

Chrome and Edge passed the controlled-clock gameplay rerun using browser keyboard and mouse input. The rerun covered dynamic pursuit after a rail detour, contact damage, sprint evasion, elimination, restart and defeat with a shot or reload on the final tick. Both browsers preserved the held windup through explicit pause and WebGL extension loss and restore. No tracer or active reload remained on defeat. The earlier single-frame-chain and HMR evidence applies to the unchanged runtime. The performance samples above remain the reference for the unchanged pursuit hot path.

Phase 06 can share the static grid and reuse the per-instance attack and health state. Multiple actors require unique IDs, validated spawn positions, an encounter-owned collection, renderer instances keyed by ID, and a combat query that selects the nearest live actor and emits elimination once. Budget aggregate search work across active enemies. Use encounter state to own wave boundaries, drops, purchases and final outcomes. Human playtest feedback on the detour, telegraph readability and tuning remains outstanding.
