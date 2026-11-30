# DeadZone — Phase 07A Configurable Gameplay Architecture Implementation Report

## Baseline

The local-only phase-07/content-progression branch started clean at e790e289fa5939f4f88d74851302392ff6621167, matching main, origin/main and live main. The inherited tree was 77655e3ea70d9bae9b90c0a51f3ce7a4f6df9022. The inherited suite passed 99 tests.

## Configuration and ownership

The blockers were global Salvage Yard layout and navigation references, one weapon's globals in shot and inventory code, one archetype's globals in pursuit, fixed wave counts, literal prices and effects, fixed presentation pools and default-only HUD labels. The fixed-step runtime, world collision function, navigation algorithm, shot result and actor identity already provided reusable foundations.

One pure content module defines MapDefinition, WeaponDefinition, EnemyDefinition, WaveDefinition, EconomyDefinition and RunDefinition. RunConfiguration validates IDs, references, supported behavior and firing methods, spawn bounds and clearance, numerical values and finite allocation limits. It copies and freezes selected definitions, resolving ordered wave groups to immutable enemy profiles. The selected configuration flows from mount through the runtime to simulation and presentation. No content module imports Three.js or browser APIs.

- **Map and navigation.** The map owns its name, bounds, player and enemy spawns, solids, cell size and camera inset. Movement, cover rays, spawn validation, navigation and meshes use the same layout. Grid arrays are built once per collider radius for that selected configuration. Same-radius profiles share a grid. A larger collider receives its own clearance data, and spawn candidates must be walkable for configured profiles. The existing A* and the single per-tick aggregate search opportunity remain intact.
- **Weapon and enemy.** The immutable weapon defines range, damage, magazine and reserve limits, initial ammunition, fire and reload timing, shot cost and flash duration. Each Pursuer has a resolved definition and independent runtime health, route and attack state. Shared visual geometry scales with collider radius. Later weapon firing modes and enemy behavior variants will need explicit implementation.
- **Waves and capacity.** The default waves still schedule 2, 4 and 6 Pursuers. Wave one creates its first enemy immediately and schedules the second after 240 ticks. Later waves begin on the first active tick and use 120-tick spawn intervals. Ordered groups may mix archetype IDs and each wave defines its simultaneous live cap. Intermission and victory derive from the selected schedule. The renderer reserves the maximum wave population including retained corpses, plus the run-wide total of possible drops. Validation permits at most 32 waves, 64 enemies in one wave and 512 total enemies. The MVP still uses six enemy slots and twelve marker slots.
- **Difficulty and economy.** The baseline difficulty scales contact damage by 1. Effective enemy damage is derived once during initialization. Weapon damage adds the purchased run-local bonus to immutable base damage. Prices, effects, caps, pickup radius and emergency rounds are configuration-driven. The MVP still grants five supplies within 1.25 units, offers the 2/3/5-supply purchases and deals 25/35/45 shot damage at its three levels. Empty magazine and reserve permit a repeatable six-round emergency reload.
- **Restart and HUD.** Restart retains selected definitions, map grids and renderer-owned pools while recreating encounter and weapon state. The HUD reads selected names, wave totals, prices, effects and enemy vitals. The same greybox asset style and controls remain. No new assets were authored.

## Tests

The inherited 99 guarantees pass, including the full default three-wave victory. The inherited blocked-spawn fixture now explicitly provides a seven-enemy cap because it injects six artificial blockers before attempting the next spawn. Its original assertions are intact. Six new tests cover defaults, input and reference validation, independent immutable copies, radius-compatible grids, selected map cover and boundaries, configured weapon inventory and range, delayed first spawn, and a two-wave mixed-profile victory with a paid upgrade and reset.

## Later milestones

Phase 07B can add definitions against the existing resolved run boundary. Different firing modes or behaviors need dedicated simulation rules and tests. Phase 07C needs real layouts and boss presentation. Phase 07D needs campaign orchestration and approved difficulty tuning beyond baseline. Endless generation and versioned persistence remain Phase 07E work. Integrated content and performance verification remain Phase 07F work. No later-milestone content was added. The one-map, one-weapon MVP remains the browser default.

The proposed review boundary is a single commit, **refactor: configure Salvage Yard gameplay and run initialization**. Codex authored the implementation, tests and report. Developer gameplay review and hosted CI remain pending.

## Final verification

Chrome and Edge each completed all three default waves with 12 eliminations, collected pickups and bought a damage upgrade. The browser harness used keyboard, mouse and shop controls with controlled simulation timestamps. It verified rapid purchase followed by next wave, a fresh run after purchase, victory, defeat and restart. WebGL restoration held gameplay, intermission and terminal outcomes. A separate lifecycle run passed 360 × 640, 1000 × 600 and 1440 × 900 layouts, HMR, remount, one canvas and one pending gameplay frame. Both browsers retained 16 buffers, one program, five textures and four vertex arrays across five restarts. Browser captures and harnesses are outside the repository.

The representative final-wave benchmark used the same 1000 × 600 DPR 1 setup on the i5-13500H and Iris Xe through ANGLE D3D11. Each 30-second run included six live enemies and one pickup. Both browsers averaged 59.96 FPS and a 16.9 ms p95 frame interval. Longest frames were 50.1 ms in Chrome and 49.8 ms in Edge. Both advanced 1,800 ticks, and the largest observed search expanded 641 cells. This is comparable to the Phase 06 frame pacing reference. The run continues to grant no more than one search opportunity per tick.

Typecheck, lint, formatting, tests, production build, npm audit, dependency listing, Git whitespace and Git status all exited 0. The test suite passed 105 cases across ten files. Audit reported zero vulnerabilities, and Three.js 0.187.0 remains the sole direct runtime dependency. The 565.32 kB minified bundle retains Vite's existing size warning. All 55 local Markdown links resolved. New files passed whitespace checks and changed files passed the common credential-pattern scan. Manifests, lockfile and CI workflow match the baseline. The worktree contains 12 modified paths and three new files, with an empty index.

Developer playtesting, Firefox, genuine background-tab visibility, long-session GPU behavior and hosted Phase 07A CI remain pending or unverified. The validated square layout and current hitscan and pursuit mechanics define the supported envelope. Measures describe the six-enemy MVP on one machine.

## Final engineering review

Sparse arrays and malformed nested entries now fail with configuration-specific errors before a run mounts. A sparse wave array previously passed the outer length check and produced no first wave. The validator also rejects duplicate spawn coordinates, unsupported obstacle kinds, more than 128 obstacles and more than 1,048,576 cells across the selected radius-specific grids. Each grid still has a maximum dimension of 512 cells. Mount rejects a plain object in place of a validated configuration before disposing an existing mount or allocating DOM resources.

The shop now displays effective shot damage and identifies options unavailable at the current balance, health, reserve or upgrade cap. It retains the existing command path and authoritative rejection feedback.

Three new review tests cover malformed nested definitions and grid budgets, simultaneous runs sharing immutable configuration, separate grid instances for separate map configurations, and contact damage and victory on a configured one-wave run. All 108 cases across ten files pass. The two-wave mixed-profile and inherited three-wave victory tests both remain intact.

The reference performance samples remain applicable to the active-wave hot path. The review changes validation before mount and labels during intermission. The 50.1 ms and 49.8 ms individual long frames in the earlier samples cannot establish a reproducible application stall. Scenario checks still verify single-frame-chain ownership and stable restart allocations. The current production build is 566.41 kB minified, with the existing Vite warning.

Phase 07B can reuse resolved archetype profiles, wave composition, the map and clearance grid, and per-run weapon stats. A new firing behavior needs explicit input and damage resolution rules. A new enemy behavior needs its own attack and movement rules. Visual distinctions and weapon-dependent presentation will need to follow the selected definitions. The current implementation supports square layouts, one selected semi-automatic hitscan weapon per run, and pursuit profiles sharing the existing contact attack behavior. Geometric spawn validation does not certify that an arbitrary map is balanced or that all areas are connected.

Chrome and Edge passed fresh default three-wave victories after the review fixes, using browser keyboard, mouse and shop controls with controlled timestamps. The harness checked twelve eliminations, a paid upgrade and its HUD damage readout, defeat, restart and WebGL recovery. Both lifecycle runs passed HMR, remount and one pending gameplay frame across the three viewport sizes. The measured 16 buffers, one program, five textures and four vertex arrays stayed stable across five restarts per browser. All nine requested regression commands exited zero. Audit reported zero vulnerabilities, and all 56 local documentation links resolved.
