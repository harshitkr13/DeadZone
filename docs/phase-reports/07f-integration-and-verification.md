# Phase 07F integration and verification

## Repository and checkpoints

The clean preflight matched phase-07/content-progression at 93a49ba00150f06daef9c6587585c859bb1f62d6, tree cda6b5d9dff18486393257ba322b250d28ea6ddc. Local main, origin/main and live main agreed at e790e289fa5939f4f88d74851302392ff6621167. Phase 07 was absent on origin. The starting suite had 184 inherited cases. The production source, assets, dependency manifest, lockfile and pinned CI remain identical to the baseline. All added gameplay commands are tests.

Checkpoint A verified the six campaign clears, five complete boss previews and Salvage Yard Endless continuation. Checkpoint B covers current-source persistence and browser lifecycle evidence. Checkpoint C covers timed mixed workloads, Warden routing and isolated projectile rendering. Checkpoint D covers the suite, acceptance matrix and handoff.

## Campaign and boss gameplay

Each simulation used normal movement, aim, fire, reload and shop commands. It created a fresh active run for each map, started with a new progression session for each difficulty, and earned access to both subsequent maps and weapons from accepted outcomes. Results match the ten-wave schedules and all 183 eliminations per difficulty. The browser examples used Playwright keyboard, pointer, and DOM controls with controlled simulation timestamps.

| Difficulty | Salvage Yard (60) | Pumping Station (55) | Freight Depot (68) |
| --- | --- | --- | --- |
| Easy | Starter Pistol, simulation. Rapid Carbine, Edge browser victory | Scattergun, simulation | Pulse Launcher, simulation |
| Normal | Rapid Carbine, Chrome and Edge | Rapid Carbine, Chrome and Edge | Rapid Carbine, Chrome and Edge |
| Hard | Rapid Carbine, simulation and Chrome browser victory | Rapid Carbine, simulation | Rapid Carbine, simulation |

The existing Normal results are applicable because the runtime sources are unchanged. An additional Chrome Hard run attempted Pumping Station after clearing Salvage Yard. Its stationary strategy lost to the Warden on wave ten with 54 eliminations. The deterministic Hard simulation cleared it using movement. A stationary Pulse Launcher attempt lost on Hard Freight Depot wave eight. Rapid Carbine was used for the final Hard sequence as allowed by the brief. No map, boss, weapon or economy values changed.

| Preview | Starter Pistol | Scattergun | Pulse Launcher | Rapid Carbine |
| --- | --- | --- | --- | --- |
| Pumping Station / Warden | Complete simulation and Chrome browser victory | Complete simulation and Chrome browser victory | Prior complete simulation | Prior Chrome and Edge victories |
| Freight Depot / Overlord | Complete simulation | Complete simulation, including emergency ammo | Complete simulation and Edge browser victory | Prior Chrome and Edge victories |

All five new preview simulations reached seven eliminations and bought a damage upgrade. The Scattergun strategy moved to close range and routed around cover. The Chrome Scattergun victory at Pumping Station observed boss windup and required repositioning. The Pulse Launcher Edge run observed boss windup and damage before eliminating the Overlord. The Starter Pistol Chrome run damaged and eliminated the Warden while holding outside its charge range. Prior browser runs still cover telegraph visibility and player evasion. A four-tick-input Scattergun attempt on Freight Depot stalled in wave two, so it provides no boss evidence.

## Endless and persistence

The Easy simulation earned campaign access, saved, hydrated progression, cleared the stronger mixed Salvage Yard milestone and explicitly advanced to wave eleven. It observed ten authoritative checkpoint saves and a restored wave-ten best. A new wave-one clear left the record intact. Reset erased the owned progression record. This used the real storage adapter with an in-memory storage port.

Chrome's Phase 07E run remains applicable to the committed gameplay implementation. It earned all campaign unlocks from an empty browser store, reloaded, cleared the Pumping Station Warden milestone and wave eleven, reloaded the best result, retained it on a lower clear and exercised defeat, restart and confirmed reset. Edge cleared the Freight Depot Overlord milestone and wave eleven from a validated campaign fixture. Prior Chrome and Edge fault injection verified malformed data, newer and oversized protection, denied access, quota failure and explicit retry, failed removal, owned-key reset and stale-attempt retirement. Reload preserves enduring records and starts a fresh attempt. Browser storage remains client-editable and single-active-tab.

The inherited 1,000-transition synthetic test confirms unique actor IDs and retirement of wave definitions, actors and drops. It uses synthetic eliminations to isolate ownership. Current limits are 24 actor/corpse slots, 24 pickups, eight live enemies, 64 bolts, five recent feedback records, 1,000,000 waves and one billion ticks. Tests cover authoritative one-time checkpoints, invalid claims, defeat precedence and in-progress reload preservation.

## Browser and lifecycle

Firefox 159.0 passed at 1000 by 600 in a headed browser. WebGL reported ANGLE, Intel HD Graphics Direct3D11 or similar. Native keyboard and pointer input exercised movement, aim, fire and reload. Pause held time, explicit resume restarted it, and restart restored the loaded rounds. A validated campaign fixture restored map access. Map, difficulty and mode selections worked. On the Salvage Yard Rapid Carbine preview, the browser cleared the opening wave, purchased damage and advanced to wave two with one canvas and frame chain. The first shop attempt lost under a wait-for-contact strategy. The successful retry used a tighter firing loop.

An unmodified headed Chrome 158.0.8127.88 process with a fresh test profile switched between genuine tabs through Chrome DevTools Protocol target activation. The browser emitted a trusted hidden visibility event while movement and fire were held and a Pulse Launcher bolt was active. The game paused and cleared keys and pointer buttons. The harness compared the player snapshot, including active projectiles, across the hidden interval. On return it verified that ticks remained frozen until explicit resume. After resume it observed one canvas and a peak of one pending gameplay callback. Earlier automation-managed browser contexts kept both pages visible, so their focus-only observations provide no background-tab evidence.

The current Chrome/Edge campaign and preview runs repeated map changes and restarts. The Phase 07E browser tests add Endless pause and WebGL recovery with live bolts, reset during loss, resource retirement, and stale callback protection. Inherited clock and input tests cover pointer cancellation, generation checks, HMR teardown and the five-tick catch-up ceiling.

## Performance and capacity

Native frame intervals were sampled at 1000 by 600, DPR 1, Intel Core i5-13500H and Intel Iris Xe via ANGLE D3D11. Timed gameplay uses synthetic control events through the input path. The synthetic bolt test uses an isolated renderer and actual Projectiles simulation outside the game mount. These are short scenario measurements.

| Workload | Duration | Average FPS | p95 | Longest | Live enemies / bolts / drops | Max A* expansions |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Chrome Freight Depot Normal wave nine, mixed workload | 23.64 s | 59.61 | 16.8 ms | 183.5 ms | 8 / 1 / 45 | 642 |
| Edge Freight Depot Normal wave nine, mixed workload | 23.63 s | 59.87 | 16.8 ms | 83.4 ms | 8 / 1 / 45 | 641 |
| Chrome Pumping Station Warden evasion | 30.00 s | 60.00 | 16.8 ms | 17.1 ms | 1 / 0 / not sampled | 5,980 |
| Chrome isolated 60-bolt rendering | 10.00 s | 59.80 | 16.8 ms | 50.1 ms | isolated / 60 / isolated | isolated |
| Edge isolated 60-bolt rendering | 10.00 s | 59.70 | 16.8 ms | 66.6 ms | isolated / 60 / isolated | isolated |

Chrome wave nine reached one search start per observed tick. It ended in defeat and reached a longest frame interval of 183.5 ms, in addition to earlier 150 and 200 ms intervals. Measured JavaScript work in the gameplay callback peaked at 2.4 ms, with at most 0.6 ms per simulation step and 0.5 ms per route call. A 257 ms browser long-task entry lacked attribution to the interval. The cause remains open. Catch-up remained bounded to five ticks. The comparable Edge sample peaked at 3.7 ms of JavaScript callback work, 1.2 ms per simulation step and 0.7 ms per route. Both respected five catch-up ticks and one search start per observed single tick. Matched live buffers/programs/textures/vertex arrays held at 36/1/5/9. Browser scheduling and GPU execution are independent measurements.

The Warden ran 82 searches in 30 seconds, with 61 found paths and 21 fallbacks, averaging roughly 0.51 ms per route and peaking at 5.6 ms. The maximum expanded 5,980 cells. The evasive route includes player positions outside boss-sized navigation clearance. A* fallback can explore the connected region in that case and return to the closest reachable cell. The Warden moved and charged, and the larger search did not coincide with a reproduced large frame in that sample. Skipping repeated fallback work is a potential Phase 09 optimization.

The near-capacity runs produced 60 extra draw submissions per dense frame, 1,740 unique bolt IDs per browser and repeated expiry and reuse. The scene restored the same dense draw count after WebGL loss and detached its canvas at disposal. Matched GPU counts stayed at 16/1/5/4. Existing simulation tests cover capacity rejection and impact cleanup. The dense sample measures rendering of 60 concurrently visible bolts. The mixed workload sample measures actual encounter input with one peak bolt. Release-length GPU behavior and heap stability remain unverified.

## Findings and acceptance

No high- or medium-severity functional blocker was observed in the tested paths. No production correction or balance change was made. The frame-pacing finding remains open for profiling. Collision, enemy attacks, difficulty, progression and storage used the existing implementation. A final full-suite run under concurrent load reported an 8.25 s duration for the inherited 1,000-wave test and exceeded Vitest's default 5 s timeout. The test now uses a scoped 15 s timeout and retains all transitions and assertions. The full rerun passed. The integration suite added seven cases and preserved 184 inherited tests. It exercises required clears, normal resource rules, progression without injected unlocks and valid intermission and terminal outcomes. The final suite passed 191 tests across 16 files.

| Requirement | Evidence | Applicability | Status |
| --- | --- | --- | --- |
| Original MVP, three maps, five ordinary archetypes, four weapons and two bosses | Phase 07A through 07C, 07F browser and simulation runs | Production sources match the prior evidence | PASS |
| Six Easy and Hard campaign clears, legitimate unlocks and resource reset | Integration tests, representative Chrome Hard and Edge Easy clears | Current | PASS |
| Five outstanding boss-preview wins | Complete command-driven simulation and representative browser combat | Current | PASS |
| Continue Endless past wave ten on all three maps | Salvage Yard in 07F, both industrial maps in 07E | Current and unchanged prior paths | PASS |
| Versioned progression, failure recovery and reset | Chrome current-source 07E sequence, fault injection and 07F integrated adapter test | Unchanged browser paths | PASS |
| Browser compatibility and runtime ownership | Chrome, Edge and Firefox smoke tests, trusted Chrome background event, prior WebGL recovery with live projectiles | Current and inherited | PASS |
| Bounded waves, actors, drops, bolts and feedback | 1,000 synthetic transitions and real renderer stress | Current | PASS |
| Cause of Chrome frame outliers and production-duration GPU stability | Short native samples and partial CPU instrumentation | Investigation remains open | DEFERRED TO PHASE 09 |
| Production UI, assets, animation and audio | Development presentation verified | Production work remains | DEFERRED TO PHASE 08 |
| Release packaging, licensing, distribution and eligibility | Provenance and attribution recorded | Final release verification remains | DEFERRED TO PHASE 10 |

## Developer playtesting and handoff

From the workspace, run `npm run dev` and open the URL Vite prints. Use a supported Node 22 environment. For a served production build, run `npm run build` and then `npm run preview`.

- Walk, sprint, aim, fire and reload. Try all four weapons against cover and compare their feedback and handling.
- Play a stretch of Easy and Hard. Check whether boss tells leave time to react and whether the shop and emergency ammunition feel useful.
- Earn an unlock, reload and start a fresh map. Clear an Endless milestone and verify explicit advancement, drop retirement and record retention.
- Pause and explicitly resume. Confirm reset is deliberate and report any break in pacing or enjoyment.

Feedback template: **Map / mode / difficulty / weapon**, reproduction steps, expected behavior, observed behavior, and optional capture. Developer playtesting remains outstanding. The Codex assistance entry covers test code, verification harnesses and documentation. Asset sources and provenance remain as recorded.

Recommended local milestone commit: `test: verify integrated Phase 07 gameplay and progression`. Publication requires separate authorization and hosted CI on the published branch. Phase 08 can build production menus, assets, animation, effects and audio on this gameplay baseline. Sustained profiling, wider device coverage and bundle optimization remain Phase 09 work.

## Final checks and affected files

All ten regression commands exited 0. Both audits reported zero findings. The production build remains 594.37 kB minified JavaScript and 154.03 kB gzip with the existing Vite warning. Three.js 0.187.0 is the only direct runtime dependency and cross-spawn remains locked to 7.1.2. The staging area is empty.

- `README.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/brain/13_TESTING_STRATEGY.md`
- `docs/brain/15_DEVELOPMENT_ROADMAP.md`
- `docs/brain/16_ACCEPTANCE_CRITERIA.md`
- `docs/phase-reports/07f-integration-and-verification.md`
- `tests/unit/endless.test.ts`
- `tests/unit/integration07f.test.ts`

## Final integration review

The active branch, HEAD, inherited tree, configured origin, and local, tracking and live `main` matched the preflight above. Origin advertised no Phase 07 branch. The review compared the eight affected paths with the inventory above and checked the final working copy against the Phase 07E source, assets, dependency files and pinned workflow. Earlier evidence applies to the corresponding unchanged paths. Normal campaign gameplay also ran from empty browser storage on Phase 07E itself. Focused lifecycle and fault checks retain their original conditions.

**High and medium severity.** No confirmed functional blocker, reproducible gameplay impairment or unbounded allocation was found in the reviewed scope. The matched campaign samples held 36 buffers, one program, five textures and nine vertex arrays. Campaign may retain 45 drops in wave nine within its finite schedule allocation. Endless clears the wave's dropped items at advancement and has a separate 24-drop limit. Sustained resource behavior remains open.

**Low severity.** Corrected the Chrome visibility account to name the player-state comparison, tick assertion and measured peak of one callback. The recurring Chrome frame intervals and the latest Edge 83.4 ms interval remain unexplained. The Warden fallback expanded at most 5,980 cells and took at most 5.6 ms in its sample. It did not coincide with a large frame there. Profile these scenarios, comparable device coverage, near-capacity play and bundle size during Phase 09. No gameplay, tuning or test changes were needed in this review.

### Test quality and regression

The five preview cases and two campaign cases each create their own simulation and navigation grid. The two progression sessions and temporary storage ports are created inside their cases. The controller reads snapshots and submits movement, fire, reload and shop commands. There are no direct assignments to actor health, ammunition, unlocks or terminal state. It picks reachable targets and changes position to handle cover, short Scattergun range and boss attacks. Preview assertions require victory, all seven eliminations and a damage upgrade. Freight Depot Scattergun also asserts emergency reload supply.

Each Easy and Hard run verifies fresh health, stamina, ammunition, supplies, upgrades and empty projectile and pickup pools. Inherited configuration assertions pin ten waves and 60, 55 and 68 eliminations. The new cases submit `next` during intermission, require a full victory and accept the simulation's single authoritative result through the campaign session. Each sequence clears 30 waves and 183 eliminations and unlocks Endless. Focused inherited tests cover purchase eligibility, ammunition transfer and reload, exhausted-weapon recovery, replay and stale-result rejection. In the Salvage Yard Endless sequence each checkpoint must improve the saved result, a duplicate submission must be rejected, and the hydrated record must survive a lower result before reset clears it.

The 1,000-wave test retains the entire loop and every original assertion. Its 15-second timeout applies only to that case. The full run passed 191 tests in 16 files. The isolated stress test also passed, with 7.28 seconds of total runner time including startup and transform. That result supports retaining the scoped timeout and leaves the cause of the earlier timing variation unresolved.

Typecheck, lint, format check, tests, build, both audits, `npm ls --all`, `git diff --check` and `git status --short -uall` each exited 0. Both audits again returned zero findings. The build again produced 594.37 kB minified JavaScript, 154.03 kB gzip, and the existing Vite warning. All 96 local links and anchors across 34 Markdown files resolved. New-file whitespace passed, the affected paths matched no common credential patterns, and browser harnesses and captures remain outside the repository. The final review identity is captured in the handoff from a temporary Git index, outside the reviewed tree so the report does not change its own identity.

### Consolidated acceptance decisions

| Requirement | Status | Evidence |
| --- | --- | --- |
| Three maps, four weapons, five ordinary archetypes and two bosses | PASS | Content inventory, full runs and all eight weapon-and-boss preview victories across the campaign and boss matrices above |
| Thirty campaign waves, three difficulties and legitimate campaign unlocks | PASS | Easy and Hard command-driven campaigns and Normal browser campaigns. Each difficulty completed the same 60, 55 and 68 elimination schedules |
| Persistent progression, version validation, protection, retry and reset | PASS | Current-source earned Chrome reload, integrated storage adapter test and separate injected-failure or fixture-backed browser checks |
| Endless and all three milestone encounters | PASS | Salvage Yard Easy mixed milestone reached wave eleven in simulation. Pumping Station Warden and Freight Depot Overlord reached and cleared wave eleven in Chrome and fixture-backed Edge respectively |
| Bounded resources and core browser lifecycle | PASS | Synthetic 1,000-wave and 60-bolt tests, matched resource samples, focused Firefox smoke, trusted Chrome tab switch and Chrome/Edge WebGL recovery |
| Local suite, build, dependency integrity, documentation and attribution | PASS | Final checks and unchanged package, lockfile, pinned workflow and procedural asset registry |
| Developer playtesting and subjective balance feedback | NOT VERIFIED | Checklist remains open. The Phase 07 engineering exit requires functional evidence. Developer sign-off is a separate release gate |
| Phase 07 hosted CI | NOT VERIFIED | Branch is local. Collect hosted evidence after authorized publication |
| Production UI, settings, art, animation, effects, audio and music | DEFERRED TO PHASE 08 | Development menu, HUD and procedural greybox currently expose the gameplay |
| Broader compatibility, sustained profiling, frame outliers and optimization | DEFERRED TO PHASE 09 | Native short samples and isolated stress establish observed bounds only |
| Packaging, distribution, licensing, submission and eligibility | DEFERRED TO PHASE 10 | Existing provenance and disclosures carry forward. RustLabs eligibility remains unverified |

### Phase 08 handoff

Approved requirements are HTML overlays on the Three.js canvas for title, mode, map, difficulty, play, pause and settings, intermission upgrades, results and restart. Preserve campaign and Endless selection and unlock behavior. Prioritize immediate threats, health, stamina, ammo, collected resources and the current wave in the HUD. Keep aim visible. Pair color with text or shape, provide keyboard navigation, visible focus and readable labels, return focus on overlay close, and suppress gameplay input while the menu is active. Verify resize, focus loss, muted play, navigation from play through results and restart, and persisted settings after reload. Desktop keyboard and mouse are the approved input target.

Produce original low-poly environments and distinguishable player, enemy and boss silhouettes, pickups and scenery. Carry forward recognizable weapon profiles, readable boss warning timing and hit, damage and pickup feedback through production animation and visual effects. Approve palette, orientation and export scale on one reference actor first. Use consistent ground pivots and scale, retain editable files and generator parameters, and trace runtime exports and usage rights in the asset registry. Measure scene cost before setting budgets. Audio and music must activate after a user gesture, persist volume and mute and consume gameplay events once. Preserve fixed-step simulation, collision-authoritative map layouts, immutable run configuration, session-owned results and progression, and renderer-owned resources. Settings survive a run reset.

The current interface opens the development preview directly and exposes run selectors, debug HUD, shop controls and a browser confirmation prompt. It has procedural greybox presentation and no production title flow, settings UI, audio or music. The approved scope leaves palette, art direction, exact production weapon and boss treatment, animation list, effect style, audio sources and budgets, adapter choice and settings beyond volume and mute for design review. Proposed milestones are accessible menu and settings flow, one approved asset and effects reference, remaining art and combat presentation, then audio and final play-to-results and provenance checks. Phase 08 requires separate authorization.

## Post-commit remediation — 2026-12-05

The local Phase 07F milestone `8ad5c1ff12da7665e50a8e0fea2995635f8eb639` preserved the approved commit tree. Subsequent verification found one low-severity development dependency advisory and a test timeout. These findings concern the committed baseline and remain part of its verification history.

### Dependency advisory

The full audit initially exited 1 with one low finding, `minimatch` 11.0.9. The runtime-only audit exited 0 with no findings. Advisory GHSA-3924-r96c-gp9w (CVE-2026-141514) affects 11.0.6 through 11.0.9 and identifies 11.0.10 as the patch. [GitHub advisory](https://github.com/advisories/GHSA-3924-r96c-gp9w)

`npm explain minimatch` and `npm ls minimatch --all` showed one shared instance. ESLint 10.16.0 and its `@eslint/config-array` 0.23.7 dependency both request `^11.0.5`. `typescript-eslint` 8.74.0 also reaches it through `@typescript-eslint/typescript-estree` 8.74.0, which requests `^11.0.1`. Version 11.0.10 satisfies all three ranges. Only `version`, `resolved` and `integrity` in `node_modules/minimatch`'s lockfile record changed. The npm registry provided the 11.0.10 tarball and integrity, and its dependency ranges and Node engine range matched the prior record. The clean `npm ci` exited 0 with Node 22.22.2 and npm 10.9.7. Both audits then exited 0 with zero findings, and the resolved dependency tree contains only the patched version. Three.js 0.187.0 remains the sole direct runtime dependency, and `cross-spawn` remains at 7.1.2.

### Stress-test timing

The first post-commit suite had 190 passes and one failure when the 1,000-wave test reached 15.339 seconds against its 15-second timeout. The unchanged rerun passed 191 tests. An earlier isolated run took 7.28 seconds for the whole runner. Before remediation on December 5, the case took 2.530 seconds in isolation and 3.850 seconds in the default full suite. The corresponding runner times were 2.79 and 4.87 seconds. These runs did not reproduce the timeout.

An instrumented copy of the original case accounted for a 2.834-second body. It constructed one configuration and encounter with five radius-specific grids in about 30 ms. It ran 1,335,868 spawn-countdown ticks, spending about 2,174 ms in `advance`, including 979 ms across 21,407 route calls and zero fallback routes. The per-tick actor scan and assertion blocks took about 413 ms. The extra retirement tick, `finish` and `nextWave` took about 28 ms combined. The same profiles and grids are reused across waves. The test creates no timers or external resources, and the temporary profiling copy restored its route probe and was removed. The phase samples include timer overhead.

The single-worker diagnostic full suite took 12.71 seconds, with 2.375 seconds in the case. Default-worker suite samples took 3.40 to 3.90 seconds overall, with 2.621 to 3.101 seconds in the case. This shows how the case and total suite durations can move differently under runner workloads. The cause of the earlier 15.339-second sample remains unknown. Most measured work was legitimate simulation. The test now has a scoped 30-second timeout to provide headroom over the observed failure. The scenario, all 1,000 transitions, assertions, numeric limits, and global settings are unchanged.

| Post-correction run | Case duration | Total runner duration | Exit | Results |
| --- | ---: | ---: | ---: | --- |
| Isolated 1 | 2.964 s | 3.46 s | 0 | Target passed |
| Isolated 2 | 2.567 s | 2.94 s | 0 | Target passed |
| Isolated 3 | 2.070 s | 2.34 s | 0 | Target passed |
| Full suite 1 | 2.748 s | 3.73 s | 0 | 191 passed in 16 files |
| Full suite 2 | 2.621 s | 3.40 s | 0 | 191 passed in 16 files |
| Full suite 3 | 3.101 s | 3.90 s | 0 | 191 passed in 16 files |

The plain `npm run test` run also passed all 191 cases in 3.69 seconds. The measurements show repeatability on this machine. Different environments can still affect execution time.

### Readiness and handoff

The remediation affects the lockfile, the test's scoped timeout and comment, this report and the AI assistance log. Production gameplay, balance, runtime dependencies, the asset registry, and the pinned CI workflow match the Phase 07F commit. The prior browser gameplay evidence applies to those unchanged paths. The local remediation is ready for a separately authorized corrective commit. Publication requires separate authorization and hosted CI remains pending. Developer playtesting, browser frame-pacing outliers, sustained GPU and heap behavior, Warden navigation profiling, broader compatibility, final licensing and RustLabs eligibility remain open at their previously approved milestones.
