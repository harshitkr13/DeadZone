# Phase 09B — Evidence-driven performance optimization

## Baseline and reproducibility

Private harshitkr13/DeadZone, local-only phase-09/testing-optimization. The approved HEAD was 4fdd004298db57c1f9cf27be93302c0e3235f715, with tree b7767e45b9fb6fb699d740a25d71c0f6bed48fa6 and main at 31d2acbcea9dfdbde7efab641c942935695c4bb8. The index and worktree were clean. The baseline Git archive and an independently built production distribution are saved under %TEMP%/dz09b. The production measurements use loopback servers on 5196, 5197 and 5200 for the baseline and two loading variants. Native live samples and replay use separate Vite dev servers on 5198 and 5199. Scripts and raw data stay in that directory.

The browser reference used Chrome 159 and Edge 159 with a 1280 x 800 viewport and DPR 1. The live Chrome probe reported Intel Iris Xe ANGLE D3D11. Windows reported Balanced on battery during the review. Treat these runs as battery observations. The AC acceptance envelope from Phase 09A remains 16.7 ms median and no more than 20 ms p95 at foreground display cadence with browser saver disabled. Native rAF, whole scene draw wall time, and CPU renderer-call duration are distinct measurements.

## Gameplay loading

Production defers mountGame and its renderer dependency. Play intent through pointer entry, keyboard focus, or mode selection starts a shared import. The accessible loading dialog supports cancellation while the import is pending. A generation check retires old starts on cancellation or UI disposal, and duplicate start attempts share the same state. A failed import restores setup, emits an alert and focuses Start run. A browser that caches a failed module evaluation may require reload. The production chunk warning remains at its normal threshold.

The first split prototype loaded 63,850 decoded bytes at title, down from 637,622, before requesting a separate 574,920-byte gameplay chunk on Play. Five alternating Chrome tests recorded median 293.8/254.4 ms to observed title readiness and 348.1/509.7 ms from Start run to the second rAF after the canvas appeared. That prototype exceeded the allowance in Chrome. Edge medians were 146.6/167.4 and 221.3/200.2 ms, respectively. These are loopback timings with fresh page contexts, including the browser probe. The Firefox smoke opened the built scene with one canvas and no exposed development diagnostics. These first results motivated testing earlier Play intent.

## Navigation

The same synchronous grid search reuses cost, predecessor and closed typed arrays per grid after the first valid query, while producing a fresh path. The 88 x 88 fixture avoids allocating 69,696 typed-array bytes per subsequent valid query. The scratch storage stays with the grid for its lifetime. Existing bucket and path allocations remain. Nine alternating 450-query batches on Node 22 measured a median of 281.94 ms before and 243.86 ms after, a 13.5% median reduction for this fixture. Individual batches varied. Across all 450 mixed queries the exact status, expansion count and path matched the approved implementation. The Vitest contract compares the baseline output digest after all queries complete, so reused state and path aliasing can both affect the result.

## Audio activation

The first production series instrumented trusted clicks, AudioContext construction and running state, createBuffer and scheduling a source. Baseline Chrome construction samples were 152.9, 93.7, 70.1, 126.0 and 44.6 ms (median 93.7 ms). Median context running, first buffer allocation and first source scheduling were observed at 179.7, 96.3 and 123.4 ms from constructor entry. Edge medians were 32.4, 67.1, 34.0 and 49.5 ms. The timing endpoints include audio and browser scheduling work, and the source event records scheduling without measuring physical sound onset. No avoidable audio work was isolated. Original audio and trusted gesture activation remain in place.

### Final loading variant

The production build loads 63,953 decoded JS bytes before Play intent and 638,873 bytes across all five JavaScript files. Relative to the 637,622-byte baseline, title bytes fell 90.0% (573,669 bytes) and total JS increased by 1,251 bytes. The largest file is the deferred 574,920-byte mountGame chunk (148.36 kB Vite gzip). The eager chunk sizes are 1,138 bytes index, 1,717 bytes preload helper, 28,112 bytes shared simulation and 32,986 bytes production UI. Their reported gzip sizes sum to 24.51 kB. The baseline index and gameplay chunks sum to 170.99 kB gzip, while all five final chunks sum to 172.87 kB at the same reporting precision. The loopback server served decoded bytes without gzip transport. A representative Chrome waterfall started index/helper at 143/144 ms, title/shared code at 189/190 ms and the deferred chunk at 379 ms, after the driver moved the pointer onto Play.

Five alternating cold samples per Chromium browser used an explicit 150 ms Play hover before click for both builds. Chrome medians were 464.4/412.2 ms to title and 328.2/341.0 ms from Start run to the canvas-plus-two-rAF proxy (+12.8 ms). Edge medians were 211.3/265.0 ms to title and 346.7/357.4 ms to the same proxy (+10.7 ms). The payload target and 50 ms allowance pass for this controlled intent path. A single Firefox pair reached the built scene on both builds. The first split variant's Chrome result and the final results came from separate sessions. The rapid no-hover test remains a follow-up for the final build, and the AC reference remains outstanding.

The built-browser contract passed in Chrome and Edge. It blocks the gameplay request, cancels a duplicate start, checks for zero late canvases, starts again, checks pause/resume and restart, returns to title, and aborts a fresh module request to verify the accessible failure state. The production diagnostics hook was absent. The development-only skill capture showed the original Salvage Yard preview, operator and HUD. Genuine Firefox visibility transitions remain unverified.

## Live pacing and resource comparisons

The first battery series used ordinary movement commands with isolated wave starts for Depot, Warden and Overlord. Each Depot run reached eight enemies. The baseline Warden and Overlord captures dropped to roughly one callback per second and advanced only five simulation ticks per callback. Their limited occupancy and foreground ambiguity invalidate a matched comparison. The baseline Depot recording also entered that approximately one-second interval regime. Its 1,016.5 ms maximum is retained as an environmental observation with no attribution to game code. These observations do not reproduce a known cause for the historical 383.5, 967.0 or 1,116.7 ms intervals.

| Live workload | Baseline median / p95 / p99 / max ms | Optimized median / p95 / p99 / max ms | Counts above 33.3 / 50 / 100 / 250 ms, baseline then optimized |
| --- | --- | --- | --- |
| Yard, audio enabled | 16.7 / 16.8 / 16.9 / 33.4 | 16.7 / 17.0 / 17.3 / 17.5 | 1 / 0 / 0 / 0 then 0 / 0 / 0 / 0 |
| Yard, muted | 16.7 / 16.9 / 17.0 / 33.3 | 16.7 / 16.8 / 16.9 / 17.2 | 1 / 0 / 0 / 0 then 0 / 0 / 0 / 0 |
| Normal Depot wave nine, eight enemies | 16.7 / 16.8 / 16.9 / 1,016.5 | 16.7 / 16.8 / 16.9 / 17.9 | 12 / 12 / 12 / 12 then 0 / 0 / 0 / 0 |

Yard covered approximately 15 seconds per scenario. The Normal Depot runs covered 40.17 and 37.84 seconds respectively. Their scene-render submission p95 was 1.3 ms on both. The total callback / pre-draw p95 changed from 2.2 / 0.5 to 1.9 / 0.3 ms. Navigation made 563 versus 726 searches, taking 115.3 versus 83.3 ms across different trajectories. The controlled identical-query benchmark is the basis for assessing the navigation change. Peak Depot geometries/textures were 20/4 on both.

The first five renderer replay trials per variant alternated synchronous compile with an external compileAsync trial. Both used the same eight-bolt cold scene, 64-bolt stress sample and eight-bolt warm repeat, without live simulation. Median cold whole-scene draw moved from 106.1 to 59.1 ms (44.3% lower), but measured creation plus preparation plus first draw increased from 262.9 to 294.4 ms even before including waits for the next rAF. Async preparation alone contributed a 90.2 ms median wait. Both 64-bolt windows had 16.9 ms median maximum inter-frame interval across runs. This trial is rejected for production. There is no retained asynchronous shader work or renderer ownership change.

Foreground boss retries used the same scripted movement and isolated live schedule. Warden samples lasted 30.01/30.06 seconds, with 120 searches on each build. Baseline navigation used 46.6 ms and 20 fallback searches, optimized used 32.4 ms and 22 fallbacks. Both hit the 5,980-expansion fallback and had 16.9 ms frame p95. Warden frame median/p99/max were 16.7/17.0/33.3 ms baseline and 16.7/17.1/17.4 ms after. The only tail count above 33.3 ms was on baseline. Callback/pre-draw/renderer p95 was 2.8/0.7/1.6 ms on both.

Overlord retries reached eight live bolts in both 23.2-second samples. Frame median/p95/p99/max stayed at 16.7/16.9/17.1/17.5 ms baseline and 16.7/16.9/17.0/17.4 ms optimized. Neither crossed 33.3 ms. Callback/pre-draw/renderer p95 was 2.7/0.6/1.4 ms baseline and 3.4/0.7/2.0 ms optimized. Bot paths differed slightly, and short measurements cannot establish a renderer regression or improvement.

### Bounded Endless resource probe

The first baseline attempt timed out during a shop transition. The corrected driver rechecks shop availability and deliberately resumes when paused. Its frame buffer retained at most 4,000 rows and navigation telemetry kept counters. Each attempt allowed five minutes but ended on defeat at 200.85 seconds baseline (wave six) and 156.66 seconds optimized (wave five). Comparable opening workload and input were used. Late-wave occupancy and total duration differ.

| Measure | Baseline | Optimized |
| --- | ---: | ---: |
| Post-GC heap near entry | 6.74 MB | 6.73 MB |
| Post-GC heap near 120 s | 8.78 MB | 8.87 MB |
| Post-GC heap at run end | 6.95 MB | 6.71 MB |
| Post-GC heap after title return | 6.50 MB | 6.32 MB |
| Peak geometry / textures | 20 / 5 | 20 / 5 |
| Peak actors / projectiles / pickups | 4 / 1 / 5 | 3 / 1 / 5 |
| Actor-count decreases sampled | 22 | 19 |
| Peak voices / buffer keys | 17 / 27 | 17 / 26 |
| Title canvas / voices / cached keys | 0 / 3 / 28 | 0 / 3 / 27 |

The remaining rolling windows were 66.4 and 56.15 seconds, with frame median/p95/p99/max of 16.7/16.9/17.1/17.7 and 16.7/16.9/17.0/33.7 ms. The first had no threshold crossings. The second had two above 33.3 ms and none above 50/100/250 ms. Forced GC is an observer intervention. These focused samples do not establish long-session leak freedom or isolate the entire earlier recorder contribution. Compare repeated matched high-wave sessions and heap retaining paths before making any resource fix.

A final rapid-entry series used the same Play hover without an intentional hold. Five alternating samples per browser gave Chrome median 316.0/319.5 ms from Start run to the canvas-plus-two-rAF proxy and Edge 328.5/342.9 ms. This is +3.5 and +14.4 ms respectively. The developer deferred the AC comparison during this initial battery series.

The renderer repeat corrected the selection-to-first-draw clock to use actual elapsed wall time through draw completion, including the native rAF wait. Five matched synthetic trials per variant gave a 112.8/57.4 ms cold draw median (49.1% lower) and a 267.3/301.3 ms median from scene creation to the first completed draw (+34.0 ms). The whole-path result confirms rejection of compileAsync in this fixture. GPU completion timing remains open.

## Initial regression results and open checks

The inherited 235 tests plus the new navigation oracle passed (236 across 24 files). The 1,000-wave lifecycle test retains its scoped 30-second timeout. Production loading contracts passed on Chrome and Edge, and WebGL context loss and restored deliberate Resume were exercised on the final build with one canvas. The Chrome lifecycle probe ran two passes across Yard, Station and Depot for each build, with a restart per map. Both observed 12 disposed scenes, one audio context, zero canvases at title, and matching 15/14/15 geometry counts with one texture in early gameplay per map. The rebuilt application owned the same original presentation assets and composition. The dependency manifests, lockfile and pinned workflow are inherited.

The matched battery evidence supports the retained optimizations. The default test command remains an open verification gate after repeated inherited timeouts, including the final default run. Phase 09C verification backlog includes repeating the matrix on AC, longer matched high-wave Endless and matched post-GC retaining paths, GPU completion and compositor profiling, Firefox genuine visibility, and cause attribution for the historic frame outliers. Phase 09C remains pending.

At the end of the initial run the branch contained 31 reachable commits and the worktree contained 8,160 runtime source/style lines, 5,422 test lines and 99 configuration lines counted as physical lines, including blank lines. Configuration covers authored build, lint, format, package manifest and CI settings, excluding generated lock data.

Exact affected files:

- docs/AI_ASSISTANCE_LOG.md
- docs/brain/04_ARCHITECTURE.md
- docs/brain/05_GAME_ENGINE.md
- docs/brain/13_TESTING_STRATEGY.md
- docs/phase-reports/09b-performance-optimization.md
- src/enemy/navigation.ts
- src/ui/production.ts
- tests/browser/gameplay-loading.mjs
- tests/unit/navigationScratch.test.ts

Verification ran typecheck, lint, format check, build, both npm audits, dependency listing and both Git checks with exit 0. Both audits reported zero findings. The default test command passed earlier, then produced intermittent five-second timeouts in inherited industrial environment, campaign and integration tests. A separate default run from the approved archive reproduced timeouts in all three suites. The final 236-test suite passed with two workers and unchanged timeouts. Treat default-worker reliability on this battery-powered host as part of the next reference check.

The final default run exited 1 with 235 of 236 tests passing and one inherited five-second timeout. The immediately preceding two-worker run exited 0 with 236 tests across 24 files. The approved baseline default run also exited 1 with three inherited timeouts.

The initial verification verdict was incomplete because the default test command timed out. The remediation below records the follow-up evidence.


## Verification remediation

### Default-worker reliability

The battery-era final run exited 1 after 26.57 s. The Salvage Yard case in industrialEnvironment.test.ts took 5,421 ms and exceeded its 5,000 ms timeout. The earlier optimized run took 29.26 s with four timeouts. The Salvage Yard and Pumping Station geometry cases took 5,309 and 5,267 ms. The Normal three-map campaign took 5,128 ms and the Pumping Station boss preview with weapon index 2 took 6,044 ms. The preserved Phase 09A archive also timed out in those three inherited suites on battery. Its default run took 30.48 s and passed 232 of 235 tests. The Salvage Yard geometry, Normal campaign and Pumping Station boss preview cases took 5,429, 5,267 and 5,567 ms respectively. The optimized battery run with two workers completed in 26.25 s and passed all 236. These runs establish intermittency and show that failures also occur in the approved baseline. The original failure runs have no sampled CPU history.

Vitest 5.1.2 calculates the run-mode worker limit from 16 available logical CPUs minus one, so the default limit is 15. It spawned an isolated worker over the run for each of 24 optimized test files. The new pre-edit run that started on battery passed all 236 in 10.52 s. Its sampled system CPU median/peak was 44/53%, with at least 3,940 MB available. The unchanged archive rerun on AC passed all 235 in 12.18 s, with 52/60% CPU and at least 3,655 MB available. Background samples included Windows Update, Defender, WMI and browser processes. Whole-machine averages can miss brief contention, and power and scheduling conditions varied. These samples do not establish a single cause for the earlier timeouts.

The geometry contract built three Vitest matchers for each raised vertex. It now scans the same vertices and asserts the maximum absolute X, maximum absolute Z and maximum Y against the same respective bounds per mesh. Each upper bound still applies to every raised vertex. The isolated three-case file on AC fell from 2.00 s to 0.892 s overall, with Vitest's rounded test-time share implying approximately 1.50 s to 0.25 s inside the tests. Campaign and boss drivers, worker configuration, test timeouts and the scoped 30-second lifecycle timeout stayed as approved.

| Consecutive default command on AC | Exit | Test files / tests | Vitest duration | Sampled system CPU median / peak |
| --- | ---: | ---: | ---: | ---: |
| 1 | 0 | 24 / 236 | 8.58 s | 35 / 55% |
| 2 | 0 | 24 / 236 | 9.16 s | 41 / 56% |
| 3 | 0 | 24 / 236 | 8.81 s | 51 / 56% |

The AC runs used Balanced, the default 15-worker limit and unchanged five-second timeouts, with no browser benchmarks during the suite. Minimum available memory across the three runs was 3,897 MB. The test change reduces measured assertion overhead. The passing reference series does not prove that contention caused every battery timeout or that failures cannot recur under load. Raw command output and sampled CPU, process and memory records are in the external Windows temporary directory dz09b-remediation.

### AC startup comparison

Windows WMI reported external power and charging. The display reported 59 Hz. Discardable Chrome 159.0.8154.113 and Edge 159.0.4402.78 profiles read back a disabled energy-saver preference. Both built games reported foreground focus, 1280 x 800 at DPR 1, and Intel Iris Xe ANGLE D3D11. Five cold HTTP-cache samples per build per browser alternated build order. Rapid entry used no intentional Play hover hold. The canvas-plus-two-animation-frame proxy uses the same boundaries as the battery series.

| Browser | Median title baseline / optimized | Median rapid first play baseline / optimized | Change | Earlier battery first-play change |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 80.0 / 75.2 ms | 130.1 / 149.0 ms | +18.9 ms | +3.5 ms |
| Edge | 87.9 / 77.8 ms | 154.2 / 151.0 ms | -3.2 ms | +14.4 ms |

Both browsers loaded 637,622 decoded JavaScript bytes on the baseline title and 63,953 bytes on the optimized title before Play intent. The 90.0% reduction exceeds the 25% target. Both first-play medians meet the allowance of at most +50 ms. Battery measurements are retained as a separate series using the earlier browser launch configuration. They do not isolate the effect of power source alone.

### AC live workload comparison

Chrome used native rAF and the retained gameplay simulation. The external driver isolated the existing wave schedule for each map, moved through ordinary keyboard commands, and measured renderer calls and navigation with identical instrumentation. The first three live attempts crossed or started during a disconnect and are excluded from the AC comparison. Windows reported AC at every endpoint and throughout five-second sampling in the four retained runs. Build order was baseline, optimized, baseline, optimized.

| Scenario | Run | Sample s | Frame median / p95 / p99 / max, ms | Callback / pre-draw / render p95, ms |
| --- | --- | ---: | --- | --- |
| Depot | Baseline 1 | 23.00 | 16.7 / 16.9 / 17.0 / 17.3 | 2.8 / 1.9 / 1.3 |
| Depot | Optimized 1 | 28.29 | 16.7 / 16.8 / 16.9 / 17.3 | 2.1 / 0.6 / 1.3 |
| Depot | Baseline 2 | 36.84 | 16.7 / 16.8 / 16.9 / 18.1 | 1.9 / 0.5 / 1.1 |
| Depot | Optimized 2 | 39.99 | 16.7 / 16.8 / 17.0 / 17.6 | 1.8 / 0.5 / 1.1 |
| Warden | Baseline 1 | 30.04 | 16.7 / 16.8 / 16.9 / 17.2 | 1.3 / 0.3 / 0.8 |
| Warden | Optimized 1 | 30.07 | 16.7 / 16.8 / 16.9 / 17.2 | 1.4 / 0.3 / 0.9 |
| Warden | Baseline 2 | 30.04 | 16.7 / 16.9 / 17.0 / 17.1 | 1.2 / 0.3 / 0.7 |
| Warden | Optimized 2 | 30.02 | 16.7 / 16.8 / 17.0 / 17.6 | 1.2 / 0.3 / 0.7 |
| Overlord | Baseline 1 | 23.13 | 16.7 / 16.8 / 16.9 / 17.1 | 1.7 / 0.4 / 1.0 |
| Overlord | Optimized 1 | 23.02 | 16.7 / 16.8 / 17.0 / 50.0 | 1.4 / 0.3 / 0.8 |
| Overlord | Baseline 2 | 23.00 | 16.7 / 16.8 / 17.0 / 17.2 | 1.4 / 0.3 / 0.8 |
| Overlord | Optimized 2 | 23.03 | 16.7 / 16.8 / 16.9 / 17.1 | 1.3 / 0.3 / 0.7 |

All four Depot runs reached eight concurrent enemies. Continuous frame intervals at eight enemies totaled 3.50, 8.50, 17.07 and 20.20 s in run order, with p95 16.8, 16.8, 16.8 and 16.9 ms. Each Warden run issued 120 route searches, reaching the same 5,980 expansion fallback. Totals were 46.7/47.9 ms and 42.7/22.4 ms for baseline/optimized. The runs took 19/21 and 17/15 fallbacks. Different player paths and fallback counts limit performance attribution, while the ordered 450-route test directly checks equivalence. The battery foreground boss sequences had 16.9 ms p95, which is close to the AC results.

All sample intervals stayed at or below 33.3 ms except two in the first optimized live Overlord run. No live sample exceeded 50, 100 or 250 ms. Overlord live bolt peaks were 0, 3, 8 and 0 in run order. The variable bolt occupancy requires a fixed-load rendering comparison. The isolated 50.0 ms interval did not recur in the second optimized live run. The historical 383.5, 967.0 and 1,116.7 ms stalls remain unexplained.

### AC fixed-load Overlord replay

The live boss moves and fires according to the simulation. To compare the same projectile occupancy, an external renderer-only fixture replayed the same Freight Depot camera and Overlord snapshot with eight and 64 bolts. The first harness invocation raced the title dialog. The successful retry waits for the dialog and excludes 1.5 s of warm-up before each seven-second window. Build order was baseline, optimized, optimized, baseline. Saver readback was disabled and every run remained focused, on AC and using Iris Xe D3D11.

| Bolt count | Baseline frame p95, repeats | Optimized frame p95, repeats | Baseline scene draw p95 | Optimized scene draw p95 |
| --- | --- | --- | --- | --- |
| 8 | 17.0 / 17.0 ms | 17.1 / 17.0 ms | 1.3 / 1.2 ms | 1.1 / 1.1 ms |
| 64 | 17.1 / 17.0 ms | 17.0 / 17.0 ms | 1.6 / 1.6 ms | 1.5 / 1.5 ms |

Replay median was 16.7 ms throughout. Frame p99 ranged from 17.1 to 17.3 ms, and the largest interval was 17.5 ms. No interval crossed 33.3, 50, 100 or 250 ms. Draw durations include CPU presentation and renderer submission. GPU completion timing remains unmeasured.

### Final acceptance

| Gate | Result |
| --- | --- |
| Default test command | Pass on the AC reference. Three consecutive exit-0 runs with 236 tests across 24 files and the default worker limit. |
| Initial decoded JavaScript | Pass. Reduction of 90.0% against a target of at least 25%. |
| Rapid first play | Pass. Matched AC median deltas +18.9 ms in Chrome and -3.2 ms in Edge, within +50 ms. |
| Foreground pacing | Pass for the measured workloads. Live p95 16.8-16.9 ms and matched replay p95 17.0-17.1 ms, within 20 ms. No repeatable adverse pacing change appeared in these samples. |
| Navigation equality | Pass. The 450-route contract preserves paths, tie-breaking, fallback status, expansion counts and returned path independence. The live Warden probe exercised the same blocked-goal expansion ceiling. |
| Production loading and lifecycle | Pass in Chrome and Edge. The enhanced contract exercises repeated Play and Start, a deferred request, cancellation without a late mount, request failure, pause/resume, restart and title return. The monitored app had at most one pending frame callback. Both browsers restored a lost WebGL context and resumed deliberately with one canvas. |

Typecheck, lint, format check, the three default test runs, build, both npm audits, npm ls --all, git diff --check and git status --short -uall exited 0. Both audits reported zero vulnerabilities. The build retains the reported 574,920-byte deferred chunk (148.36 kB gzip) and the existing Vite chunk-size warning. Three.js 0.187.0 remains the sole direct runtime dependency. The dependency listing includes cross-spawn 7.1.2 and minimatch 11.0.10. Game source changes are the two previously reviewed optimizations.

The branch is phase-09/testing-optimization at 4fdd004298db57c1f9cf27be93302c0e3235f715, with an empty index and ten affected paths. Counts are 31 reachable commits, 8,160 runtime source/style lines, 5,458 test lines and 99 configuration lines, using the same physical-line definitions as the initial report.

Exact final inventory follows.

- Modified docs/AI_ASSISTANCE_LOG.md
- Modified docs/brain/04_ARCHITECTURE.md
- Modified docs/brain/05_GAME_ENGINE.md
- Modified docs/brain/13_TESTING_STRATEGY.md
- Added docs/phase-reports/09b-performance-optimization.md
- Modified src/enemy/navigation.ts
- Modified src/ui/production.ts
- Added tests/browser/gameplay-loading.mjs
- Modified tests/unit/industrialEnvironment.test.ts
- Added tests/unit/navigationScratch.test.ts

Phase 09B is ready for final engineering review. Phase 09C remains pending. Its verification backlog includes longer matched high-wave retention, GPU completion and compositor profiling, genuine Firefox visibility, sustained frame pacing and the causes of the historical stalls. The verified AC suite does not establish default-worker reliability under every battery or background-load condition.

The implementation and AC reference validation passed before the final review.


## Final engineering review

### Findings and disposition

- **Moderate, blocking the zero-vulnerability gate.** On December 31 the full npm audit exited 1 and reported one moderate advisory for development-only minimatch 11.0.10, installed transitively for ESLint and TypeScript ESLint. The approved Phase 09A lockfile yielded the same result on a fresh audit. The production-only audit exited 0 with zero findings. Upstream lists 11.0.25 as the first patched version. Resolve the advisory through a separately scoped dependency change and rerun both audits before approving the milestone commit. [GitHub advisory GHSA-p9q2-3w37-w9wr](https://github.com/advisories/GHSA-p9q2-3w37-w9wr)
- **Low, corrected in review.** The browser contract checked the canceled scene immediately after receiving a successful module response. It now returns to title and waits for evaluation of that same module before checking that the canceled attempt mounted no canvas and scheduled no gameplay frame. A subsequent attempt still starts once. The repeated Play, failure, pause, restart and teardown assertions remain present.
- **Gameplay and optimization.** The review found no implementation defects in the retained optimizations. The remaining blocker is the full dependency audit.

### Engineering and measurement checks

An ordinary title visit requests no renderer chunk. Play hover, focus or activation begins a shared promise. Repeated starts are guarded while loading. Cancellation and teardown advance the generation, and failure checks generation before restoring setup or pause. A current attempt retires the prior run before activation and mount. The built Chrome and Edge checks passed the strengthened contract and a separate forced WebGL loss and restoration check. Resume required deliberate input after restoration. The running game owned one canvas and one pending gameplay frame, with zero pending after pause and title return. Production diagnostics remained unavailable.

Navigation scratch is private to each validated grid. Each search resets costs and closed flags, and writes a predecessor when first discovering a route to a cell. Reconstruction walks this search's predecessors into fresh point objects. The route traversal, clearance, tie-breaking, fallback rule and one search opportunity per encounter tick retain their baseline behavior. The 450-route oracle confirmed exact paths, statuses and expansion counts after all queries had run. The campaign and lifecycle regressions exercised separate maps, established progress, fresh and restarted runs, and existing resource ownership. The source diff touches navigation storage and UI loading only. Original assets, audio activation, fixed-step timing and the scoped 30-second lifecycle timeout are preserved. The earlier asynchronous shader preparation remains excluded.

The geometry contract retains the same raised-vertex cutoff and width, depth and height bounds. Per-mesh extrema cover every eligible vertex. The motion, collision and cover assertions remain present. In an external negative control, one raised vertex per map exceeded a different X, Z or Y bound. All three geometry cases failed at the corresponding bound assertion. Worker configuration and inherited timeouts match the approved baseline.

| Acceptance gate | Final review |
| --- | --- |
| Initial title JavaScript | Pass. Recomputed from five alternating AC pairs per browser at 637,622 to 63,953 decoded bytes, a 90.0% reduction. |
| Total production JavaScript | 638,873 decoded bytes across five chunks, up 1,251 bytes. The deferred gameplay chunk is 574,920 bytes and 148.36 kB gzip. |
| Rapid first play | Pass. Chrome 130.1 to 149.0 ms (+18.9 ms), Edge 154.2 to 151.0 ms (-3.2 ms). Both pass the +50 ms allowance. |
| Depot and Warden live pacing | Pass within measured scope. Recorded frame p95 16.8-16.9 ms against 20 ms. All four Depot runs reached eight simultaneous enemies. |
| Overlord fixed-load replay | Pass within measured scope. Recorded frame p95 17.0-17.1 ms at eight and 64 bolts. |
| Navigation | Pass. Nine archived 450-query batch pairs had medians 281.94 and 243.86 ms, a 13.5% reduction. The 88 x 88 fixture reuses two four-byte arrays and one one-byte array per cell, avoiding 69,696 bytes of typed-array allocations per valid search after warm-up. |
| Default Vitest | Pass. The recorded three AC runs were 8.58, 9.16 and 8.81 s. The fresh AC review ran all 236 tests in 24 files in 8.69 s. The earlier battery timeouts also occurred on the baseline and their precise cause remains open. |
| Dependency audit | Open. Full audit exit 1 with one inherited moderate development advisory. Production-only audit exit 0 with zero findings. |

Typecheck, lint, format check, default tests, build, npm ls --all, git diff --check and git status --short -uall exited 0. The active branch is phase-09/testing-optimization at 4fdd004298db57c1f9cf27be93302c0e3235f715, one commit ahead of main with no upstream. The real index is empty. The ten changed paths in the implementation inventory above also form the final review inventory. Reachable commit count is 31. The worktree contains 8,160 runtime source/style lines, 5,467 test lines and 99 configuration lines under the stated physical-line definition. The temporary-index tree is recorded in the review handoff.

Phase 09B performance and engineering checks passed. Commit readiness awaits the full dependency audit. Phase 09C remains pending. Its work covers longer matched high-wave Endless sessions with bounded recording and post-GC comparisons, GPU completion where available, genuine Firefox visibility, sustained production play, device and power coverage, the existing chunk warning, and investigation of the 383.5, 967.0 and 1,116.7 ms historical stalls.

The final review left the dependency audit open. The authorized correction and its verification follow.

## Scoped dependency security remediation

The private repository and local branch matched the approved review. A temporary index reproduced tree 84589556bccac9a354fb8f403813db05b9c7fe53 before editing.

The moderate development-only minimatch advisory GHSA-p9q2-3w37-w9wr lists 11.0.25 as the first patched release. The full pre-remediation audit exited 1 with one moderate finding. The production-only audit exited 0 with zero findings. [GitHub advisory](https://github.com/advisories/GHSA-p9q2-3w37-w9wr)

The dependency tree has three incoming paths to the same deduplicated minimatch installation.

- DeadZone > eslint 10.16.0 > minimatch, range ^11.0.5.
- DeadZone > eslint 10.16.0 > @eslint/config-array 0.23.7 > minimatch, range ^11.0.5.
- DeadZone > typescript-eslint 8.74.0 > @typescript-eslint/typescript-estree 8.74.0 > minimatch, range ^11.0.1.

The three ranges accept 11.0.25. Its Node engine is 20 or 22 and newer, compatible with the local Node 22.22.2 and pinned CI Node 22. Only three lockfile entries changed. The registry supplied their version, tarball URL and SHA-512 integrity metadata. Minimatch advanced from 11.0.10 to 11.0.25 and requires brace-expansion ^5.1.6 and @isaacs/nonrecursive-glob-match ^1.1.13. Those two packages advanced from 5.1.0 and 1.1.0 to the minimum required releases 5.1.6 and 1.1.13, respectively. Existing balanced-match 4.0.4 meets the unchanged ^4.0.2 range.

Clean installation and every requested regression command exited 0. Both audits reported zero findings after remediation. The default Vitest run passed 236 tests across 24 files in 9.43 s. The scoped 30-second lifecycle timeout was preserved. Dependency listings confirmed Three.js 0.187.0, cross-spawn 7.1.2 and deduplicated minimatch 11.0.25.

The eight production output files match the reviewed build byte for byte. Initial decoded JavaScript totals 63,953 bytes and all JavaScript totals 638,873 bytes. The deferred chunk remains 574,920 bytes and 148.36 kB gzip, with the existing Vite size warning. Source, tests, manifest, pinned CI and asset registry match the approved snapshot. The existing ten-path inventory gains only package-lock.json. The security gate is clear and Phase 09C remains pending.

**PHASE 09B SECURITY REMEDIATION COMPLETE - READY FOR LOCAL COMMIT AND PHASE 09C**
