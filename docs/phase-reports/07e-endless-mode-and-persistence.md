# Phase 07E endless mode and persistence

## Storage contract

DeadZone uses the owned localStorage key `deadzone.progression`. Version 1 contains exactly the keys `version`, `campaign` and `endless`. The latter two are arrays of records with exactly the fields `mode`, `mapId`, `difficultyId`, `weaponId`, `completedWaves`, `eliminations` and `ticks`. Each array contains at most one record per map and difficulty, for a maximum of nine per mode. The 8,192 UTF-16 code-unit limit is checked before parsing. The payload omits run resources, redundant unlock flags and session IDs.

Version 1 requires known mode and content IDs, safe integers and a coherent campaign prefix. Valid campaign results contain ten waves and exactly 60, 55 or 68 eliminations. Endless results require all three clears and exact cumulative eliminations for the documented map schedule. Elapsed ticks must be at least 90 per completed wave and at most one billion. Supported-version corruption discards the entire record in memory. A subsequent earned improvement can replace the invalid record. Newer versions and oversized data are preserved and write-protected. This conservatively protects oversized future records without parsing them. Version 1 has no earlier shipped schema.

Load occurs once before creating selector options. Each write rechecks the owned key for incompatible data. One active tab should play and write progression. Concurrent tabs can race. Storage exceptions preserve in-memory play and display unavailable or unsaved status. Reset requires confirmation, retires the active attempt, clears the in-memory records and removes only the owned key when possible. Incompatible data remains protected. A denied removal is reported as an in-memory reset and the prior save can return on reload.

Campaign best records are retained separately per difficulty. The overall display ranks difficulty first, then fewer ticks. Endless records rank highest completed wave, then fewer ticks at that checkpoint. Exact ties retain the earlier result. An accepted best-record improvement triggers a save. A failed write retains one pending snapshot of the latest records. Retry save makes one explicit attempt without another clear. Reset cancels pending writes. Each retry rechecks compatibility. Unchanged and rejected results trigger no writes. Unlocks derive from validated campaign clears and replay preserves unlocked content. The save is client-editable.

## Endless rules and bounds

All three campaign clears unlock Endless with any existing map, weapon or difficulty. Each attempt starts at wave one with fresh resources. Every clear enters intermission. The player spends supplies or explicitly advances. The run ends on defeat. The original MVP, previews and ten-wave campaign remain available.

Let **w** be the one-based wave number. Ordinary population is `min(24, 3 + floor(0.75 * (w - 1)))`. The live cap is `min(8, 2 + floor(w / 3), population)`. Normal requests `max(30, 90 - 2 * (w - 1))` ticks between spawns. Apply the existing difficulty interval multiplier, round to the nearest integer and floor the actual interval at 60 ticks to preserve the full warning. Entry safety and live caps can delay a spawn. The starting countdown is 90 ticks, with its last 60 ticks used for the warning when an entry is available.

Each ordinary wave repeats a deterministic pattern until its scheduled population is filled:

| Waves | Ordered pattern |
| --- | --- |
| 1 through 3 | Pursuer, Rusher, Pursuer |
| 4 through 6 | Pursuer, Rusher, Brute, Spitter |
| 7 onward | Pursuer, Rusher, Brute, Spitter, Charger |
| Every tenth on Salvage Yard | Charger, Brute, Spitter, Rusher, Brute, Pursuer |
| Every tenth on Pumping Station | Solo Warden |
| Every tenth on Freight Depot | Solo Overlord |

Effective enemy health and attack damage use the campaign difficulty definitions throughout. Wave one is cached in the validated configuration and the encounter holds one current definition. A wave advance retires the preceding actors and drops, and clears old feedback. Uncollected drops remain available through intermission. Each run retains at most 24 actor/corpse meshes and 24 drop slots, 64 active bolt slots, and five shot-feedback records. Map and radius-specific navigation grids are resolved once per configuration. A fixed simulation tick starts at most one search. The generator accepts waves through 1,000,000. On clearing that limit the intermission remains available with no further advance. An endless attempt also ends at one billion simulation ticks. These limits bound identity and economy counters below the safe-integer range.

## Authoritative checkpoints

Simulation emits an immutable wave-clear outcome once after an endless wave enters intermission. The same claim boundary used for campaign terminal outcomes verifies the active configuration and original result object. Wave advance, restart or retirement invalidates an unclaimed result. Advancing clears shot feedback while keeping an in-progress reload. Copied, already-claimed and mismatched outcomes cannot write progression. Defeat leaves the highest previously accepted clear intact. The best is saved at the clear, so a reload during an ongoing run opens fresh gameplay while preserving the earned result.

## Verification

Preflight matched phase-07/content-progression at 78177c11bb4c46d2bf27998353cedbe1c1c28333 and tree 1d2a9465db5bdf45cab293d9fe5379c9e1be3aab. Local, tracking and live main matched e790e289fa5939f4f88d74851302392ff6621167. The branch was absent from origin.

The full suite passed 180 tests across 15 files, including all 173 inherited cases. New tests cover storage parsing, incompatible records, quota and access faults, owned-key reset, deterministic generation, runtime authority, exact boss milestones, command-driven gameplay through wave eleven, and stale checkpoint rejection. The separate 1,000-wave synthetic lifecycle test assigns actor health to simulate eliminations. It verifies unique IDs, exact cumulative counts, peak storage of 24 actors and 24 drops, empty retired actor/drop collections and a configuration that retains only wave one. This test does not represent 1,000 gameplay clears or measure GPU memory.

Final typecheck, lint, formatting, test, build, both audits, dependency listing, Git whitespace and Git status all exited 0. Both audits reported zero findings. The 593.96 kB production JavaScript bundle (153.91 kB gzip) retains the existing Vite chunk-size warning. The manifest, lockfile and pinned CI are identical to Phase 07D. Three.js 0.187.0 is the only direct runtime dependency and cross-spawn remains locked to 7.1.2.

## Browser evidence

Chrome earned all three Normal campaign clears with the Rapid Carbine on the current implementation, starting from an empty progression store. Reload restored both industrial maps, Pulse Launcher and access to Endless. Chrome then used pointer and shop controls with controlled simulation timestamps to defeat the Pumping Station wave-ten Warden and clear wave eleven. This verified the post-boss intermission and explicit next-wave transition. The saved wave-eleven record survived reload. A new wave-one clear left it intact. Defeat and restart preserved earned records until the confirmed reset. Reset erased the owned key and preserved an unrelated key.

Edge loaded a validated campaign-clear fixture and played seven Pumping Station Endless waves on Normal with the Rapid Carbine. Both browsers deliberately waited for a hostile bolt, paused, restored WebGL and verified that the exact simulation snapshot survived before resuming. Both maintained one canvas and one pending gameplay frame. A separate Edge fixture-backed attempt also cleared wave eleven before measuring wave twelve. Isolated Edge scenarios verified malformed save recovery, unknown newer-version preservation after confirmed reset, a denied localStorage getter and failed removal. Gameplay started in every recovery scenario. Playwright used actual selection, pointer and shop controls for playthroughs. The failure scenarios used injected storage behavior and the original campaign clear evidence used no save fixture.

The first Chrome attempt reached the goal but skipped the optional shot used to trigger the harness's WebGL assertion. The passing rerun allowed a live Spitter bolt and completed the recovery scenario. Captures and harnesses are outside the workspace.

## Performance

An Edge Pumping Station Endless wave-12 sample on Intel Iris Xe via ANGLE D3D11 at 1000 by 600 and DPR 1 ran for 15.00 s at 60.00 FPS, with 16.8 ms p95 and 17.0 ms maximum. Native browser frame intervals drove the game during the sample, while the harness supplied synthetic aim and reload events. It observed all five ordinary archetypes, five live enemies, zero bolts, seven drops, 185 maximum A* expansions and one search start per observed single tick. Active hostile bolts were exercised in independent pause and restoration checks. The earlier 150 ms and 200 ms Chrome intervals remain unexplained.

As new enemy shapes first render, GPU uploads can increase once. The instrumented run stabilized at 48 live buffers, one program, ten textures and twelve vertex arrays after encountering the Warden and completing wave twelve's sample. Wave-four counts increased when the browser restored its WebGL context and then exposed new archetypes. A separate Edge sample repeated five matched wave-one restarts with stable counts of 28 buffers, one program, five textures and seven vertex arrays. The 1,000-wave test is simulation-level evidence that old waves do not drive allocation growth. Long-running rendering near 64 bolts remains open.

## Final engineering review

- **Medium: retry after failed persistence.** The session retained earned records after a failed write, but no recovery action was available until a better result. The storage adapter now retains only the latest failed snapshot and exposes one explicit Retry save action. Retry remains unavailable after success, reset or incompatible-version detection. Tests verify latest-snapshot recovery, preservation of oversized saves and a newer-version save appearing between a failed write and retry, and cancellation on failed reset.
- **Low: interval and wave-limit edges.** Interval generation now rejects extreme inputs that could previously return a value above the configuration bound. At the maximum wave, the HUD consistently explains the stop even after a shop interaction. Synthetic tests verify the one-billion-tick terminal boundary, the 1,000,000-wave intermission stop, and defeat precedence when the last actor dies on the same tick. Checkpoint tests also exercise reset with an unclaimed clear and the boss transition boundaries around waves 10 and 20.

The final suite passed 184 tests across 15 files, preserving all 173 inherited cases and the 1,000-transition synthetic test. All ten regression commands exited 0 on the reviewed tree. Both audits reported zero findings. The final JavaScript build is 594.37 kB minified, 154.03 kB gzip, with the existing Vite warning.

Chrome used an injected quota fault during a real Pumping Station Endless wave-one clear, with campaign access supplied by a validated fixture. It observed one failed write, zero background retries, a successful explicit retry and reload recovery. It also confirmed reset during WebGL loss detached the prior canvas and preserved a separate oversized save through confirmed reset. The earlier Chrome empty-save campaign and Pumping Station wave-eleven evidence remains applicable to normal successful storage and wave progression. Edge used a validated campaign fixture and actual controls to defeat the Freight Depot wave-ten Overlord, enter intermission, clear wave eleven, reload its record, retain the better result after a lower replay, and verify defeat, restart and confirmed reset. This also repeated pause and recovery with a live hostile bolt. Freight Depot live buffers/programs/textures/vertex arrays moved from 24/1/5/6 at wave one to 40/1/10/10 after the Overlord. The observed steps correspond to new archetypes and context restoration.

The higher-concurrency Edge Pumping Station wave-twelve sample used native browser frame intervals and synthetic aim/reload events. It ran for 11.90 seconds through defeat at 60.00 FPS average, 16.8 ms p95, and a 17.3 ms maximum. It reached six enemies, zero active bolts, zero retained drops, and 185 maximum navigation expansions, at one search start per observed tick. Live resource counts were 48/1/10/12. Active bolts were exercised in separate lifecycle runs. A timed high-concurrency sample with active bolts remains open.

## Phase 07F handoff

Carry forward complete Easy and Hard campaigns, additional weapon loadouts, Starter Pistol and Scattergun victories on both boss previews, the Freight Depot Pulse Launcher win, developer playtesting and final balance, Firefox, genuine background-tab visibility, long-session GPU and sustained production measurements, Chrome frame pacing, the 5,980-expansion Warden search, and rendering near 64 bolts. Integrated persistence and endless verification across additional maps and difficulties remains future work. The single-active-tab save policy and the client-editable storage boundary apply. Suggested commit after review is `feat: add endless survival and persistent progression`.

## Affected files

- `README.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/brain/02_GAME_DESIGN.md`
- `docs/brain/04_ARCHITECTURE.md`
- `docs/brain/10_PROGRESSION_SYSTEM.md`
- `docs/brain/13_TESTING_STRATEGY.md`
- `docs/brain/16_ACCEPTANCE_CRITERIA.md`
- `docs/phase-reports/07e-endless-mode-and-persistence.md`
- `src/combat/combat.ts`
- `src/content/campaign.ts`
- `src/content/endless.ts`
- `src/content/progressionStorage.ts`
- `src/content/runConfiguration.ts`
- `src/main.ts`
- `src/rendering/developmentScene.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/simulation/survivalEncounter.ts`
- `src/ui/developmentDiagnostics.ts`
- `tests/unit/endless.test.ts`
