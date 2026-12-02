# Phase 07D campaign and difficulty

## Campaign structure

DeadZone retains the original Starter Pistol MVP as its initial view and offers four development preview scenarios. Choose **Campaign**, a map, difficulty and weapon, then select **Start fresh run**. Salvage Yard is initially available with Starter Pistol and Rapid Carbine. Its first clear unlocks Pumping Station and Scattergun. Clearing Pumping Station unlocks Freight Depot and Pulse Launcher. The three clears complete the campaign at any combination of difficulties. Leaving a run, losing, restarting or visiting a preview preserves unlocks for the current page session. The interface states that reload resets progress.

| Wave | Salvage Yard | Pumping Station | Freight Depot | Normal spawn interval (ticks) |
| ---: | --- | --- | --- | ---: |
| 1 | 2P | 2P 1R | 2P 1R 1S | 300 |
| 2 | 3P | 2P 2R | 2P 2R 1S | 280 |
| 3 | 3P 1R | 3P 1R 1B | 2P 2R 1B 1S | 260 |
| 4 | 3P 2R | 2P 2R 1S | 3P 2R 2S | 240 |
| 5 | 4P 2R | 3P 2R 1B | 3P 2R 1B 1S | 225 |
| 6 | 3P 2R 1B | 3P 2R 1B 1S | 3P 2R 1B 1S 1C | 210 |
| 7 | 4P 2R 1S | 3P 2R 1B 1C | 3P 2R 1B 2S 1C | 195 |
| 8 | 4P 2R 1B 1S | 3P 2R 2B 1S | 4P 2R 2B 1S 1C | 180 |
| 9 | 4P 3R 1B 1S | 4P 2R 1B 1S 1C | 4P 3R 1B 2S 1C | 165 |
| 10 | 4P 2R 2B 1S 1C | The Warden | The Overlord | 150 |
| **Total** | **60** | **55** | **68** | |

P is Pursuer, R is Rusher, B is Brute, S is Spitter and C is Charger. Spawn groups follow the displayed order. Freight Depot keeps the supplied wave rows, which total 68. All three schedules total 183 eliminations. Salvage Yard caps live actors at six and the industrial maps at eight, each also capped by that wave's scheduled population. Both boss finales have one live slot. The initial spawn uses one 90-tick countdown per wave. With an available entry, the warning appears on tick 30, covers the final 60 ticks and clears when the enemy spawns on tick 90. The wave-advance command counts as the first tick of the next wave. If the warned entry becomes unsafe or the live cap delays a spawn, a safe entry must receive its own full warning. Progressively shorter base intervals increase pressure. Existing previews retain their own wave rules.

Each map is an independent run. The player explicitly starts each next wave and uses the existing shop. Starting another map or restarting clears ammunition, purchased upgrades, supplies, pickups, projectiles, enemies, warning state, health, stamina and input. Restart retains the map, difficulty and weapon. The campaign selector requires an explicit start after unlocking a map.

## Difficulty

| Setting | Enemy max HP | Enemy damage | Spawn interval | Supplies per collected drop | Starting player HP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 0.80 | 0.70 | 1.20 | 6 | 100 |
| Normal | 1.00 | 1.00 | 1.00 | 5 | 100 |
| Hard | 1.25 | 1.30 | 0.85 | 5 | 100 |

Before validation the campaign builder derives new enemy definitions and rounds effective health, each attack's damage and spawn intervals using nearest-integer rounding, ties upward, with a minimum of one. The resulting run uses a damage scale of one so ordinary attacks, charges and each distinct boss attack apply the modifier once. Movement, collider radii, attack range and windup, projectile speed, weapon stats, shop prices, upgrade caps, emergency refill, warning durations and live caps use their base values. Normal preserves enemy and boss values. The effective configurations are frozen by the existing validation boundary.

## Session and result ownership

The page owns one CampaignSession. Fresh-run assembly validates stable map, difficulty and weapon IDs and checks unlocks before replacing the mount. The fixed-step simulation produces an immutable terminal outcome once per attempt. The runtime consumes it after the terminal simulation tick and before drawing. Campaign mode attaches the result consumer. The preview mount has no campaign consumer. The session accepts only the one-time outcome produced by the simulation for the currently active configuration. A copied record lacks the original result identity. Restart revokes any unclaimed outcome from the preceding attempt. Replacing a mount invalidates its result handler, and frame generations fence retired callbacks. A hot reload of the entry module disposes its mount and starts a new session record and sequence.

A campaign result records a session-local increasing ID, mode, map ID, difficulty ID, weapon ID, victory or defeat, completed wave count, eliminations and simulation ticks. A qualifying result is a victory with ten completed waves and the expected elimination count. Duplicate delivery of the same outcome has no effect. The session retains the best result for each map, ranked Hard, Normal, Easy and then by fewer ticks. Exact ties retain the earlier record. The timer includes countdowns, warnings, active combat, intermissions and the terminal transition tick. It excludes pause, WebGL downtime, dropped catch-up ticks and ticks after a terminal outcome. Unlocks derive from qualifying clears. Phase 07E can persist the bounded best-result records by stable IDs and choose persistent identifiers independently of the session-local attempt sequence.

The existing ceilings remain 16 archetypes, 32 waves, 64 scheduled enemies per wave, 512 per run, 64 active bolts, 128 solids, 512 navigation cells per side and 1,048,576 aggregate grid cells. Campaign enemy mesh capacities are 10, 9 and 11, including visible eliminated actors. Pickup pools contain 60, 55 and 68 slots respectively. Navigation remains limited to one search start per fixed tick. Check hardware throughput separately from simulation limits.


## Verification

The clean starting branch was phase-07/content-progression at 62469f65a8e2e522288011c0f1e6212f05718f59, tree cd8c4bef7b302bbde0b8d48453d67123f78b53fc. Local, tracking and live main agreed at e790e289fa5939f4f88d74851302392ff6621167. Phase 07 was absent from origin.

The suite passed 171 tests across 14 files, preserving the 154 inherited cases. Full Normal simulation clears used the Rapid Carbine and ordinary commands. Tests cover all nine map/difficulty combinations, both scaled boss attack sets, Easy and Hard first-wave shop play and defeat, preview isolation, duplicate delivery, best-difficulty ranking, exact terminal emission, restart, locked selection and navigation and bolt bounds. Final typecheck, lint, format, test, build, full audit, runtime audit, dependency listing, diff check and Git status each exited 0. The first two audit requests failed with a DNS error. Both retries succeeded with zero findings. The package manifests and pinned CI match the Phase 07C baseline. Three.js 0.187.0 remains the sole direct runtime dependency and cross-spawn remains locked at 7.1.2. Build output is 586.60 kB minified JS, 151.53 kB gzip, with the existing Vite size warning.

Headless Chrome and Edge each completed the entire Normal campaign sequentially with the Rapid Carbine, through actual pointer input, shop buttons, map selection and controlled simulation timestamps. Final health by map was 70, 40 and 40. Each browser checked real unlocked maps and weapons, started a replay, switched to a Pulse Launcher development preview and returned with campaign completion intact. Both fired the Rapid Carbine on Easy and Hard Salvage Yard and confirmed health scaling, defeat on Hard and a full restart. No harness assigned health, waves, eliminations or unlocks. During the Overlord finale both paused active bolts, induced WebGL loss and restored the exact combat state before resuming. The selector/HUD guard was also checked at 360, 761 and 1000 CSS pixels after correcting the desktop overlap. Gameplay captures and harnesses are outside the workspace.

## Performance and resources

Chrome used the Intel Core i5-13500H and Iris Xe through ANGLE D3D11 at 1000 by 600 and DPR 1. Native browser intervals drove rendering and simulation during the two wave-nine samples. The benchmark used synthetic input and a separate attempt for the higher load. Normal browser victories used controlled timestamps except Chrome's short wave-nine sample.

| Freight Depot wave-nine sample | Duration | FPS | p95 | Longest | Peak live | Peak bolts | Drops | Max expansions | Max starts per observed single tick |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| End-of-wave combat against Spitter and Charger, through intermission | 5.70 s | 60.00 | 16.8 ms | 17.0 ms | 2 | 0 | 65 | 75 | 1 |
| Perimeter evasion against Pursuers, Rushers and Brute, through defeat | 23.52 s | 59.19 | 16.9 ms | 200 ms | 8 | 0 | 42 | 705 | 1 |

The 200 ms interval occurred in the higher-load attempt. Its cause was not isolated. On complete victories the maximum observed live enemies were 2, 3 and 3 by map, with 57, 52 and 65 accumulated drops. Eight bolts were observed in the Freight Depot finale. Each browser retained one canvas and one pending gameplay callback. After three restarts from each clear, matched live buffer/program/texture/vertex array counts were stable at 36/1/5/9 for Salvage Yard, 48/1/5/12 for Pumping Station and 16/1/10/4 for Freight Depot. Freight Depot was measured after context restoration. These are sampled live-context counts.

## Review boundary

Full campaign clears were verified on Normal with Rapid Carbine. Other complete loadouts and Easy/Hard full campaigns, heavy projectile rendering near capacity, developer playtesting, Firefox, genuine background tabs, and long-session production performance remain open. Phase 07E can consume the session's stable map and weapon IDs plus best clear records for a versioned save and endurance progression, with a migration and unavailable-storage policy. This phase stores progress only in memory. Suggested commit after review is `feat: implement campaign progression and difficulty presets`.

## Final engineering review

**High severity.** The session accepted caller-supplied victory objects if their wave and elimination totals matched. It now claims only an immutable outcome registered for the currently active configuration. Each outcome can be claimed once. Restart and mount replacement reject stale results, and activation cannot revive a previously activated mount. Tests reject forged copies, retired runs, attempts from other configurations, pre-restart outcomes and completed preview results. Ranking tests now use command-driven clears and verify a slower Hard clear beats a faster Normal clear, a faster same-difficulty replay improves the record, and an exact tie retains it.

**Low severity.** Empty mode and unsupported preview values could fall through into a valid preview and replace the running game. The selector now validates both against advertised choices before replacement. Chrome and Edge preserved the same canvas through both invalid submissions.

The full Normal campaign was repeated in Chrome after the result correction. Both maps and weapons unlocked at their intended transitions and the campaign completed after Freight Depot. The run used Playwright pointer and shop controls with controlled simulation timestamps, except the measured wave-nine segment. The Chrome rerun also covered defeat, restart, active-bolt WebGL recovery and return from previews. Original Edge campaign evidence remains applicable to schedules and gameplay. The Edge review sample repeated both prerequisite unlocks through actual controls and reached Freight Depot wave nine. Both browsers processed exactly five ticks for injected 200 ms and 1,000 ms frame gaps and resumed one tick on the next normal frame. These injected gaps verify the simulation cap separately from measured browser frame intervals.

The final suite passed 173 tests in 14 files. All ten regression commands exited 0, with zero findings on both audits. The build emitted 586.86 kB minified JS and 151.60 kB gzip with the existing warning. The final 19 paths match the implementation inventory, with an empty staging area. The report and AI log record Codex review and corrections.

### Long-frame investigation

The instrumented Edge Freight Depot wave-nine rerun used the same Intel Iris Xe D3D11 path, 1000 by 600 at DPR 1. It used synthetic steering, aiming and reload events with native browser frame intervals. The 23.53-second sample ended in defeat and observed eight live enemies, one bolt, 45 drops, all five ordinary archetypes, 642 maximum A* expansions and one search start per observed single tick. It averaged 60.04 FPS with 17.0 ms p95 and a 17.5 ms maximum frame interval.

Measured JavaScript game-frame work peaked at 4.0 ms, including at most 1.5 ms for a simulation step and 0.9 ms for a route call. These are CPU measurements and give no separate GPU execution timing. Live buffers, programs, textures and vertex arrays held at 36/1/5/9. A 234 ms long-task entry was observed but had no timing attribution to a measured frame. A comparable Chrome evasion repeat lasted 23.44 s, averaging 59.35 FPS with 16.9 ms p95 and a 150 ms maximum. It again reached eight live enemies, no bolts, 42 drops, 705 maximum expansions and one search start per observed single tick. A long interval recurred in Chrome, though the exact 200 ms result did not. The cause of both intervals remains open.

### Phase 07E readiness

Approved storage requirements are a small versioned localStorage record, validation of types, ranges and known IDs, migrations where needed, defaults for absent or malformed saves, preservation of unknown newer data, and in-memory continuation with a status message if storage is denied. Reload should restore earned progress independently of mutable runs. Current map access, weapon access and campaign completion can derive from validated completed-map records. Persist stable content IDs, result mode, completed waves or best wave, relevant eliminations and elapsed simulation ticks. The current ID sequence is local to the active session record. The schema, reset policy, migration details and best-result granularity by difficulty and mode remain design decisions.

Approved endless scope is continuing beyond wave ten with escalating pressure and a best-wave record. Reuse the existing fixed-step combat, intermission, shop and defeat/restart rules as the foundation. Access, eligible maps and weapons, difficulty availability, exact scaling, bosses, drop carry limits and durable record ranking remain open. The current 32-wave and 512-enemy limits apply to finite configurations. Endless needs a bounded current-wave generator that releases retired actors and navigation state, defines a bounded pickup retention policy, keeps projectile and rendering slots bounded, and preserves only run counters and best-result summaries outside active gameplay. Phase 07F retains full Easy/Hard campaigns, additional loadouts, all outstanding boss-preview victories, developer balance feedback, Firefox, genuine background tabs, long-session GPU behavior, the 5,980-expansion Warden sample, near-capacity rendering and frame-pacing investigation.

## Affected files

- `README.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/brain/02_GAME_DESIGN.md`
- `docs/brain/04_ARCHITECTURE.md`
- `docs/brain/09_WORLD_DESIGN.md`
- `docs/brain/10_PROGRESSION_SYSTEM.md`
- `docs/brain/13_TESTING_STRATEGY.md`
- `docs/brain/16_ACCEPTANCE_CRITERIA.md`
- `docs/phase-reports/07d-campaign-and-difficulty.md`
- `src/content/campaign.ts`
- `src/content/contentPreview.ts`
- `src/core/gameRuntime.ts`
- `src/core/mountGame.ts`
- `src/main.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/styles/main.css`
- `src/ui/developmentDiagnostics.ts`
- `tests/unit/campaign.test.ts`
- `tests/unit/gameRuntime.test.ts`
