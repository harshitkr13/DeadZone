# Phase 09A â€” Performance investigation and engineering baseline

## Baseline and reference machine

Private harshitkr13/DeadZone, branch phase-09/testing-optimization, no upstream. HEAD, local main, origin/main and live remote main were 31d2acbcea9dfdbde7efab641c942935695c4bb8. Inherited tree 673f88e90c730f9a7f30731b7055053cf84e9170. Initial worktree and index clean.

| Item | Observed |
| --- | --- |
| CPU | Intel Core i5-13500H |
| Graphics | Intel Iris Xe, driver 32.0.101.5768. Chrome and Edge reported ANGLE D3D11, WebGL and GPU compositing enabled. Microsoft Basic Render Driver was enumerated but the measured renderer string identifies Intel hardware. |
| OS and memory | Windows 11 Home Single Language 10.0.26300. Approximately 15.6 GiB visible and 3.6 GiB free at preflight. |
| Display and browser | Windows reported 59 Hz; Chrome title averaged 16.67 ms and Edge 16.81 ms. Headed viewport 1280 Ã— 800 at DPR approximately 1. Chrome 159.0.8154.113, Edge 159.0.4402.78 and cached Playwright Firefox 159.0. |
| Power | AC online, 17% charge, Windows Balanced scheme. The Windows mode overlay and browser energy-saving flags were not independently measured or toggled. No battery run. |
| Background | Codex/ChatGPT and several installed browser/webview applications were present. Background CPU and thermal activity were not sampled continuously. |

## Reproduction

Use the pinned Node and npm project environment, run npm run build, and serve the result locally with Vite preview. Use a fresh headed browser context and exercise title, Start run and Pause. Use the Vite dev server for read-only profiling hooks because source names are preserved. The existing Playwright runner is reused without installing tooling. The scripts, raw JSON and Chromium traces are in the external Windows temporary directory %TEMP%/dz09a. Run run.mjs for chrome, msedge and firefox sequentially, then extra.mjs, profile.mjs, lifecycle.mjs and startup.mjs in Chrome and analyze.py in that directory. Local ports are 5194 dev and 5195 built preview. Do not run the benchmarks concurrently or compare them directly with headless/software results.

Live runs use the production screen on Vite dev, actual fixed steps, native browser rAF, Easy and Rapid Carbine. Yard and Endless use scripted mouse input and shop advancement. Other runs let enemies approach a stationary player. Non-Yard access is seeded in isolated browser storage. Depot and boss tests isolate the specified wave in the browser while keeping its schedule interval and normal combat rules. Wave number displays as one in isolated tests. Each live window follows 1.5 seconds of warm-up, ends on defeat or its limit, and records per-frame timing and workload. Replay uses the real scene, synthetic Overlord/bolt snapshots, two 8-bolt runs and one 64-bolt run, each 17 seconds without its own warm-up. It has no simulation or audio workload.

The initial simulation timing hook did not match Vite's transformed draw call. Its zero durations are discarded. The corrected probe measures simulation, command processing and audio observation together before draw. The draw column below measures the Three.js render call, including CPU work and any driver blocking, not GPU completion. Step count and frame metrics are unaffected by the missing timing hook.

## Workload matrix

Times in milliseconds except duration. C = Chrome, E = Edge. A/P/D are peak live actors/projectiles/drops. Peak geometries and textures are Three allocations observed by the renderer, not VRAM totals. Callback and submission p95 use native game frames. The table excludes the terminal callback when it disposes the scene before draw. No live sample had a frame above 33.3, 50, 100 or 250 ms, or an observed PerformanceObserver long task after warm-up.

| Run | Seconds / end | FPS | median / p95 / p99 / max | Callback / draw p95 | A/P/D | Draws / triangles | Geo / tex |
| --- | --- | ---: | --- | --- | --- | --- | --- |
| C depot-nine-1 | 13.27 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.0 | 2.1 / 1.4 | 5 / 0 / 0 | 20 / 10,272 | 17 / 2 |
| C depot-nine-2 | 13.28 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.0 | 2.1 / 1.4 | 5 / 0 / 0 | 20 / 10,272 | 17 / 2 |
| C endless-profile | 63.44 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 18.3 | 1.9 / 1.1 | 3 / 1 / 4 | 31 / 10,776 | 20 / 5 |
| C endless | 61.77 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 18.2 | 2.2 / 1.5 | 3 / 1 / 4 | 27 / 10,032 | 20 / 5 |
| C overlord | 27.75 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.0 | 1.7 / 1.0 | 1 / 8 / 0 | 27 / 8,364 | 17 / 2 |
| C warden-nav | 18.92 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.3 | 1.4 / 0.8 | 1 / 0 / 0 | 15 / 7,628 | 17 / 2 |
| C warden | 18.92 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.1 | 1.6 / 1.0 | 1 / 0 / 0 | 15 / 7,628 | 17 / 2 |
| C yard-1 | 35.15 / limit | 60.00 | 16.7 / 16.8 / 16.9 / 17.0 | 2.3 / 1.5 | 1 / 0 / 7 | 29 / 9,060 | 17 / 2 |
| C yard-muted | 35.32 / limit | 60.00 | 16.7 / 16.8 / 16.9 / 17.0 | 2.1 / 1.4 | 1 / 0 / 6 | 29 / 9,060 | 17 / 2 |
| C yard-reduced | 35.10 / limit | 60.00 | 16.7 / 16.8 / 16.9 / 17.1 | 2.0 / 1.3 | 1 / 0 / 6 | 27 / 8,868 | 17 / 2 |
| E depot-nine-1 | 13.27 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.1 | 2.4 / 1.7 | 5 / 0 / 0 | 20 / 10,272 | 17 / 2 |
| E overlord | 27.75 / defeat | 60.00 | 16.7 / 16.8 / 16.9 / 17.1 | 2.1 / 1.3 | 1 / 8 / 0 | 27 / 8,388 | 17 / 2 |
| E yard-1 | 35.32 / limit | 60.00 | 16.7 / 16.9 / 16.9 / 17.2 | 2.2 / 1.4 | 1 / 0 / 6 | 29 / 9,060 | 17 / 2 |

The two Endless runs reached wave five and ended in defeat, with four advancements each. The mixed-enemy scenario is represented by actual Endless gameplay and the Depot encounter, not a separate independently controlled live repeat. Depot reached five rather than the earlier eight live enemies. Live Overlord reached eight projectiles. The high occupancy claim applies only to the 64-slot replay fixture.

| Renderer replay | Seconds | FPS | median / p95 / p99 / max | >33.3 / >50 / >100 / >250 ms | Draw p95 / max |
| --- | ---: | ---: | --- | --- | --- |
| First 8 bolts | 17 | 59.35 | 16.7 / 16.8 / 17.0 / 116.7 | 3 / 1 / 1 / 0 | 1.2 / 54.3 |
| 64 bolts | 17 | 60.00 | 16.7 / 16.8 / 16.9 / 17.6 | 0 / 0 / 0 / 0 | 1.8 / 4.9 |
| Repeat 8 bolts | 17 | 60.00 | 16.7 / 16.8 / 16.9 / 17.1 | 0 / 0 / 0 / 0 | 1.0 / 1.5 |

Yard with audio, muted and reduced motion yielded comparable pacing. Callback p95 was 2.3, 2.1 and 2.0 ms respectively on Chrome. Those samples differ in play trajectory and allocations and do not establish either setting as a material performance lever. Mean steps per callback were approximately one, with up to two observed. The existing five-step catch-up limit was untouched. The corrected Warden and Endless probes measured pre-draw p95/max of 0.2/5.9 and 0.5/5.6 ms respectively.

## Historical stalls and timestamp correlation

| Historical observation | Phase 09A result |
| --- | --- |
| 1,116.7 ms Overlord replay | Exact event not reproduced. Partially reproduced a smaller 116.7 ms gap in the first 8-bolt replay. rAF went from 343.9 to 460.6 ms, with adjacent draws of 54.3 and 1.3 ms. The draw accounts for part of the interval. This replay lacked a trace and the repeat was clean. |
| 967.0 ms live Depot | Not reproduced in two Chrome and one Edge wave-nine samples. The earlier eight-actor peak was not matched. |
| 383.5 ms live Depot | Not reproduced under the same limitation. |
| Approximately 30 FPS | Not reproduced in the focused AC samples. Chrome paused cadence was 16.67 ms. Actual Chrome and Edge tab switches delivered trusted hidden and visible events, silenced gameplay and required explicit Resume. This verifies background lifecycle instead of hidden render cadence. Battery, controlled energy-saver toggles and browser scheduling causes remain unverified. |

The Chrome Depot trace captured main-thread scheduling, five MinorGC events, 51 RasterTask events and 1,703 GPUTask events across the capture. The start marker was emitted before recording began, so those counts lack direct per-row alignment. The Warden trace contains the performance mark needed for alignment. Its largest frame interval went from 2626.2 to 2643.5 ms in page time, with callbacks of 1.6 and 2.0 ms. The overlapping trace window includes scheduling and a GPU task, with no matching GC or raster event in that narrow window. The 28 ms callback at page time 8927 ms included 25.1 ms in render submission, 2.1 ms before draw, and overlapping GPU process tasks. No GC or raster event was found in the narrow aligned window. These traces report activity and contention boundaries. They do not measure GPU fence completion, isolate uploads, or establish what caused the long call or historical intervals.

## Navigation and resource limits

One live Warden route call near the start expanded 29 cells and took about 0.7 ms, including a pre-sample call. Endless recorded 21 calls totaling about 5.8 ms, highest observed 0.6 ms. These workloads did not stress repeated navigation sufficiently to identify a live Warden bottleneck.

A separate 450-query sweep on the Warden's existing radius-0.9 grid used deterministic walkable start/goal selections, with every third goal at the first solid's center. It returned 300 found routes and 150 fallbacks. Fallbacks expanded 5,980 cells. Median/p95/p99/max across queries was 0.1/0.6/1.4/3.7 ms. The grid checks entire-cell clearance against solids. A blocked goal explores reachable cells to select its closest fallback. Each full search allocates cost, predecessor and closed arrays totaling 69,696 bytes on this 88 Ã— 88 grid, plus buckets/path storage. This is a confirmed source of work in the isolated blocked-goal case. How often live crowded Warden routes encounter it and whether caching is worthwhile remain open. Preserving fallback tie-breaking, rejoin behavior, large-collider clearance and the existing one-search-per-step budget is mandatory.

During the 63.44 s Endless sample the heap estimate moved from 28.6 MB through a 40.4 MB peak to 25.4 MB at the end. The 61.77 s repeat started at 25.8 MB, peaked at 33.3 MB and ended at 32.5 MB. Heap estimates include the instrumentation and cannot establish post-GC retention. Peaks of 3 actors, 1 bolt and 4 drops are far below maximum load. Instrumented Endless peaked at 16 total tracked voices and 25 cached keys. Returning to title left no canvas, no site bed, three title voices and 26 cached keys.

Two passes of three maps, with a restart per map, recorded 12 scene disposals and one audio context per application. Geometries on matched states remained 15/14/15 for Yard/Station/Depot, with one texture and zero active bolt slots during those early samples. Title returned to zero canvases and three voices. Cache settled at ten keys in this short lifecycle sequence. These observations show bounded behavior in the samples. They do not establish long-session leak freedom, retained navigation memory or GPU residency.

## Production startup and bundle

Production index script 2,712 bytes plus 634,910-byte gameplay chunk, both requested on initial load, totaling 637,622 bytes uncompressed. Vite reports gameplay gzip at 169.70 kB. In a separate source-map build outside the repository, generated-column spans between source-map segments attribute about 378,620 columns to Three.js and 97,726 to game source. That is an estimate over the mapped spans. Unmapped bytes and minifier interleaving prevent treating these figures as exact bundle shares.

Cold Chrome/Edge menu ready at approximately 113/106 ms on loopback in the first pair, including automation overhead. Play-to-canvas was 190/167 ms. A separate Chrome production sample reported first paint and first contentful paint at 172 ms, a 173 ms scripted Start run-to-canvas interval and a roughly 116 ms CDP ScriptDuration delta across activation. First AudioContext construction took 113.3 ms in that sample and running state arrived about 135.3 ms after constructor entry. Those activation boundaries differ and should not be added. V8CompileDuration reported zero at the probe's resolution, so independent compile attribution is unresolved. First-use startup cost and eager payload are confirmed improvement candidates. Shader warm-up, context creation and code evaluation need repeated traces before further attribution.

## Initial investigation proposals (superseded by the final review below)

1. Repeat the historically loaded eight-actor Depot case and traced Overlord replay at least three times for 60 seconds per condition, with matched player path and phased warm-up. On this reference machine use median near display cadence, p95 â‰¤ 17.5 ms, p99 â‰¤ 20 ms and zero >100 ms frames across the accepted repeats as provisional budgets. Publish counts above 33.3, 50, 100 and 250 ms. Retain traced and untraced controls to measure tracing overhead. Use actual battery and browser energy-saver controls before classifying the 30 FPS observation.
2. Profile a live blocked Warden goal and crowded chase. Target route p95 â‰¤ 1 ms and max â‰¤ 4 ms in the repeatable query sweep with identical route outcomes. Reuse per-grid search scratch storage or avoid identical failed work only where measured benefit justifies memory lifetime and cache invalidation complexity.
3. Measure a ten-minute Endless run or repeatable high-wave route under sustained input. Retain the 64 bolt, 29 voice and 45 buffer caps. Compare matched-state geometry/texture and post-GC heap after warm-up and return to title. Treat short oscillations as allocation, and investigate monotonic retained growth.
4. Investigate lazy renderer loading after Start run, deferred patch synthesis/audio initialization, and tree shaking with a source-map-aware analyzer. Target at least 25% less initial JS transfer if feasible without increasing median first-play time by over 50 ms across five cold samples. Deferred work can delay the first run or first audible cue. Retain the warning threshold and ensure the ordinary production build exposes no development interface.

## Initial investigation checks and inventory

Firefox launched the built game and created a canvas, with first contentful paint at 447 ms in the single cold run. An actual automation tab-switch attempt delivered no visibility event and no resume control. Genuine Firefox visibility remains unverified. Backend classification and detailed traces were performed in Chromium only.

Typecheck, lint, format check, test, build, both npm audits and npm ls --all exited 0. All 235 tests across 23 files passed and both audits reported zero findings. Three.js 0.187.0, cross-spawn 7.1.2 and minimatch 11.0.10 verified. The 1,000-wave test retains its 30-second timeout. Final git diff --check and git status --short -uall exited 0. No source, manifest, lockfile or CI modification.

- docs/phase-reports/09a-performance-investigation-and-baseline.md
- docs/brain/13_TESTING_STRATEGY.md
- docs/AI_ASSISTANCE_LOG.md

The measured baseline applies to this work session and its stated scenario ceilings. It does not establish sustained 60 FPS across hardware, a root cause for the old stalls or long-session leak freedom. Restricted power comparisons, historical full live occupancy, GPU completion/upload timing and genuine Firefox visibility are follow-up work. Phase 09B implementation has not begun.


## Final engineering review and Phase 09B decision gates

The historical [08C](08c-industrial-environments.md) and [08D](08d-characters-and-weapons.md) Depot readings used Normal difficulty and eight concurrent enemies. The earlier 09A stationary Easy samples are controls for light occupancy. The [08E](08e-animation-lighting-effects.md) report also records a separate 1,116.7 ms **live Depot** gap at 28.54 FPS, coincidentally the same duration as the older **Overlord replay** gap. Retain both records. No cross-phase percentage speedup can be estimated from these samples.

Review of the external scripts found that all live per-frame samples include observation overhead (including a growing JS array of frame records). Even untraced samples use instrumentation. The production startup probe and isolated Vite-dev simulation samples have different loading and execution characteristics. The original replay stopwatch surrounds the entire scene draw, including presentation, whereas the live renderer hook surrounds renderer.render. Neither measures GPU completion. A long first draw can share a frame interval with unrelated scheduling and compositor work. Native rAF timestamps, callback wall time and CDP task durations must remain separate. Display cadence and frame tails describe delivered callback opportunities, with no direct measurement of presentation at the panel.

### Priorities and rollback criteria

1. **Title payload (confirmed eager load).** The static import of mountGame from the title interface brings the renderer into the first request chain. Both production JS files load before Play (637,622 decoded bytes). Prototype a dynamic import at run selection, with cancellable intent-based prefetch after Play; keep setup, preferences and error/retry available immediately. Compare five or more alternating cold production starts per browser at identical bandwidth/cache settings, recording actual compressed title bytes, title-ready, first input and first playable frame. Target at least 25% fewer initial JS bytes and no more than 50 ms added median first-play delay. Reject if navigation races, repeat starts mount multiple canvases, offline load failure strands the menu or the transfer saving merely moves into pre-title prefetch. Check static chunk imports, repeated start/abandon and WebGL restoration. Audit tree shaking by chunk and mapped import, retaining only measured reductions.
2. **First interaction audio (observed cost, repeatability open).** One production AudioContext constructor took 113.3 ms. The current game already constructs it on a trusted gesture. Measure construction, resume, mixer work, first audible cue and next paint separately over ten fresh contexts per condition. Only if repeatable work outside mandatory synchronous activation is material, defer that measured mixer or synthesis work. Seek at least 20% lower median activation callback with no missed cue and no more than one frame added to median first-cue onset. Roll back on delayed unlock, duplicate contexts, a muted cue leak, or loss of pause/visibility behavior. Check pointer and keyboard activation, mute, failed resume, restart and tab restoration.
3. **Navigation (confirmed live fallback cost, optimization benefit untested).** The 88 Ã— 88 blocked-goal sweep uses 69,696 bytes of typed scratch arrays per full query and can expand 5,980 cells. Compare identical start/goal sequences, live route frequencies and result paths with the original version. If live allocation or repeat search drives callback tails, trial per-grid scratch reuse before considering route caching. Target at least 90% fewer typed scratch bytes per full query after warm-up, identical paths/status/tie breaks, sweep p95 at most 1 ms and maximum at most 4 ms. Reject on changed clearance, stale predecessors, extra retained grids, or absent measurable live benefit. Exercise blocked goals, map disposal, moving targets, enemy retirement and the existing per-step search cap.
4. **Frame tails and retained resources (investigation gates).** Use three paired foreground 60-second windows per reproducible workload, record viewport/DPR, exact occupancy, difficulty, power, backend and browser. Separate traced probes from lighter controls. Target foreground AC median near the measured 16.7 ms cadence and p95 at most 20 ms. Compare counts above 33.3/50/100/250 ms per minute and p99. For a repeatable heavy-tail issue, seek at least 20% reduction in the affected tail metric with stable p95 and identical gameplay. A single rare maximum cannot justify a renderer or visual-quality change. For memory, use three ten-minute cycles, recording matched post-GC/title states, instrumentation overhead and pool caps. Require stable geometry/texture counts at equivalent states and investigate any repeated positive retained-heap slope. Reject a proposed fix on lifecycle regressions, decreased quality or failure to beat repeat variation. Use GPU timer queries or aligned browser traces only when available and valid.

### Targeted live measurements

Chrome 159, Intel ANGLE D3D11, 1280 Ã— 800, foreground AC (79% at review), native rAF. The temporary review harness routes the same Vite modules for observation. For isolated encounters it selects one existing wave and retains its group counts, occupancy cap, spawn interval, difficulty and simulation. The live moving player uses ordinary keyboard directions rotating every 2.4 seconds. The two Easy Depot trials reached eight concurrent actors for 1,224 and 553 sampled frames respectively. Defeat ended the samples at 42.82 and 32.10 seconds. Their frame p95/max pairs were 17.4/83.3 and 17.0/33.4 ms. The preceding callback in each largest interval lasted 2.8 and 1.3 ms respectively and contained zero route searches. Equal peaks do not make the entire occupancy histories identical.

A moving Easy Warden encounter yielded 240 in-window routes in 60.07 seconds (4.0/s, 103.6 ms total, p95 2.2 ms, max 9.8 ms). All used radius 0.9. Of those, 211 found routes used 33.4 ms in total; 29 fallback routes expanded 5,980 cells each and used 70.2 ms in total. Thus blocked-goal fallback is a measurable live cost under this movement pattern. The 66.8 ms longest native frame interval followed a 1.2 ms callback with zero route searches. The older stationary case's single 29-cell route substantially understates this encounter's search activity.

An unsliced Freight Depot campaign with ordinary move/fire/reload/shop input ran for 600.24 seconds and reached wave five and five simultaneous enemies. It did not earn entry to wave nine. Late in the recording two callback timestamps were 22,203.73 ms apart. The adjacent callbacks were 1.1 and 0.5 ms, the second performed zero updates, the final dialog state was pause, and no recorded long task overlapped the gap. The harness did not timestamp pause/resume and foreground state alongside each frame. Exclude this ambiguous lifecycle boundary from the active-play tail comparison and retain it in the raw data. The two isolated Easy repeats supply the eight-actor evidence; they do not establish a full campaign traversal.

The observed Playwright browser command line disabled background timer throttling, renderer backgrounding and occluded-window backgrounding. That makes extrapolation from these foreground runs to ordinary background scheduling especially weak. Genuine battery testing requires physical power-source control.

Endless reached wave six in 600.37 seconds (36,023 simulation steps). Frame p95/max was 16.9/49.9 ms. Peaks were four live actors, one projectile, four pickups, 17 tracked voices and 27 audio buffer keys. Actor population dropped on 25 sampled transitions. The renderer reported at most 20 geometries and five textures; those peaks held from minute two through minute ten. Audio keys plateaued at 27 from minute three. The heap estimate started at 20.3 MB, peaked at 63.2 MB and ended at 39.7 MB. The per-minute low rose from 18.7 to 31.0 MB over the ten full minutes. The recorder itself retained 36,015 frame records plus 5,286 route records. There was no forced-GC paired control or per-identity retention census. Treat the rising floor as a specific follow-up: repeat with a fixed-size recorder or streamed aggregates, compare matched post-GC snapshots and title teardown, and inspect retaining paths if the floor still rises. This session extends duration coverage with relatively light projectile occupancy.

### Cold renderer replay and GPU-process trace

A new CDP trace repeated the original three 17-second replay windows in order (8, 64, 8 bolts). The first eight-bolt draw took 57.1 ms and the following native rAF interval was 133.34 ms. This reproduces the smaller cold-start pattern seen previously at 54.3/116.7 ms. The warm eight-bolt repeat had a 1.2 ms first draw and 17.3 ms maximum interval. The 64-bolt window peaked at a 2.8 ms draw and 33.3 ms interval. These are synthetic scene draws without live gameplay or audio.

Inside the marked first draw, the trace recorded three program link operations, 65 GetProgramiv calls, ten GetShaderiv calls, 18 GPU channel flushes and one minor GC. One program-status query occupied 22.58 ms, including a 22.57 ms command-buffer wait. These are nested intervals. The trace confirms synchronous program-status work during cold submission. It neither times GPU completion nor accounts for the whole 133.34 ms interval. The historical 1,116.7 ms replay event still lacks a matched causal trace.

**Priority immediately after title loading: cold WebGL program readiness.** Trial preparing the existing scene's program variants during a cancellable transition to play, conditional on production traces reproducing the cold wait. Compare five fresh renderer contexts and five warm controls on the same map, camera and bolt snapshot. Seek at least 25% lower median first-draw wall time and fewer >100 ms first-frame intervals without adding over 50 ms to median first playable input. Include total selection-to-first-responsive-frame duration so moving a wait into the loading screen cannot count as an improvement. Exercise restart, map changes, cancelled starts, WebGL loss and disposal during preparation. Roll back on stale contexts, missing materials, increased persistent programs, or a first-play delay that erases the improvement. Preserve visual quality.

### Matched difficulty and repeated navigation

Two Normal Freight Depot wave-nine fixture starts used the same route-input script and reached the historical eight-enemy peak with zero bolts. The 44.39 s and 38.15 s samples ended on defeat and contained 1,477 and 1,103 eight-enemy frames respectively. Frame p95/max measured 16.8/17.3 and 17.0/17.4 ms. Historical 383.5 and 967.0 ms gaps did not recur. Map, difficulty and peak occupancy match; earlier builds, input paths, hardware state and full occupancy timelines are not identical. These samples do not establish that the historical stalls were fixed.

The first attempt to record Warden start/goal keys lost its browser before saving a sample. A fresh repeat yielded 240 routes in 60.15 s, 46.0 ms total and 2.6 ms maximum. Its 20 fallbacks used 16.0 ms and 13 distinct start/goal pairs. None repeated immediately after the preceding query. This supports measuring scratch reuse and fallback search cost before adding a cache. A last-query cache would have missed the observed repeats. Confirm expected savings and unchanged tie-breaking before any production change.

### Power and browser scheduling

On AC, two fresh disposable Chrome profiles exercised the same 12-second foreground Salvage Yard start with Chromium's three background-throttling overrides removed. Only a native rAF observer was added. For the browser preference performance_tuning.battery_saver_mode.state, read-back value 0 delivered 59.58 and 60.00 FPS (p95 16.8 and 16.9 ms); value 3 delivered 30.00 FPS in both trials (p95 33.5 ms in both). Test orders were 0/3 and 3/0. Each profile restored its original value 1 before closing. No OS or everyday browser setting was changed. Thus approximately 30 FPS foreground scheduling is reproducible on AC under the controlled browser saver preference. The settings in the original historical runs are unknown. Battery operation, thermals and other browsers remain open. Apply the proposed near-60-FPS budget to saver-disabled reference runs and report saver-enabled behavior separately.

### Final regression and scope

Typecheck, lint, formatting, all 235 tests across 23 files, production build, both audits, dependency listing and final Git checks exited 0. Both audits reported zero findings. The 1,000-wave test retains its 30-second timeout. The gameplay chunk remains 634,910 bytes (169.70 kB gzip) with the existing Vite warning. Only the three documentation paths listed above differ from the inherited tree. The temporary index captures the full review tree independently of the real index. Phase 09B implementation awaits separate approval.
