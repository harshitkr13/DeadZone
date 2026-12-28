# Phase 08E — Animation, lighting and effects

## Presentation contract

The developer accepted 08D and authorized this presentation pass. The inherited local commit is f68697065764c46f77df9e326e38df9c316621e6. The private phase branch started clean, four commits ahead of main. Preflight passed 209 tests in 20 files and both dependency audits.

The player snapshot exposes the existing simulation seconds. Consecutive samples drive stride blending and reaction age. Repeated draws at the same time cannot advance a pose. The game retains a single frame chain and its 60 Hz simulation with a five-step ceiling. Restart resets bindings and burst history. Weapon replacement creates a fresh scene. Pausing and context loss stop advances. Restoration reuses CPU objects after the old GPU resources are released. Scene disposal owns the shared geometry, materials and instance buffers, including cleanup during failed construction.

## Motion and feedback

- The Operator keeps the accepted ground root, five meshes and (0, 0.68, 0.38) weapon socket. Idle breathing, opposed arm and hip swing, lift, weight transfer and a faster leaning sprint use existing limbs. Weapon pitch, shoulder response and local mesh setback follow recoil. The reload arc follows remaining reload time. Aim yaw comes directly from the snapshot.
- Each enemy uses the same number of triangles and body draws as 08D. Two position targets share the original geometry per archetype. Each bound ID controls its own gait and articulation weights. Movement distance drives stride. Modes, remaining time and time since transition drive preparation and recovery. Ground lines, ring and radial spokes remain separate.
- Pursuer reaches, Rusher compresses and takes short fast strides, Brute raises heavy forearms, Spitter moves vessel and nozzle, and Charger drops its ram and leans into dash. A small amber mark helps locate a Rusher near the player. Close overlap can still hide body details.
- Warden raises its press, lowers it on charge, lifts on shockwave and compresses on release. Overlord opens its vanes and extends its emitter with static activation light during windup. Aimed and radial cues remain distinct. Projectile IDs retain their launch height, including 1.04 for Overlord. The simulation still owns X/Z and collisions.
- Shot IDs suppress duplicate bursts. Pistol, carbine, scattergun and launcher use different flash proportions, color or recoil strength. Shot direction and impact endpoints are recorded outcomes. Golden cover sparks and orange actor hits use the same pool. Cyan and violet trails follow projectile direction. Four red ground marks signal lost health. Defeated models flatten immediately, with a larger spark spread for bosses. The renderer never retains separate corpses.
- Reduced motion removes breathing, strides, kick, sparks, trails and muzzle flashes, uses a static reload pose and removes camera easing. Facing, body warnings, ground telegraphs, projectile bodies, damage marks and the HUD remain. No added camera shake or moving atmospheric overlay.

## Rendering budgets

One directional key and one ambient fill use warm Yard, cool Station and neutral cargo lighting. Contact disks avoid shadow-map passes. Supplies have emissive contrast. No post-processing, external textures or additional lights. The new batches cost at most two draws. For configured actor capacity N, disk capacity is N + 1 at 12 triangles each. Effects reserve 64 trails, 24 overwriteable five-spark bursts, N actor marks and four damage marks, each 12 triangles. Sparks retire after 0.1584 to 0.506 seconds of simulation time. Retained matrices cost 64 bytes per instance plus 12 bytes per colored effect. Shared position targets add 72 bytes per enemy triangle, 327,456 bytes for all seven models combined. Three.js also creates GPU morph textures. Driver overhead is excluded.

## Evidence and scope

Evidence is outside the repository in the local temporary deadzone-08e folder. Comparison frames use matched presentation fixtures with the gameplay camera. The stride strip is a sequence of sampled poses. Browser input captures and recorded renderer replay are separate. The developer has not yet accepted 08E. No campaign completion, subjective playtesting or release eligibility is claimed.


## Controlled renderer evidence

The committed archive and working renderer used Chrome and Edge at 1280 × 720, DPR 1 on Intel Iris Xe, ANGLE D3D11. Each case warmed for 36 frames before sampling native browser intervals. The Yard uses identical fixed-step inputs. Depot and Overlord use fresh recorded snapshots. Warden uses the retained 08D recording. Clips loop with a presentation timestamp increment of 1/60 second per submitted snapshot. Stress adds 64 bolts and synthetic batches of three cover impacts per submission. It tests capacity, not gameplay firing rules.

No game callback runs in this replay. Update includes the work up to the scene render hook. Submission includes the instrumented renderer after that boundary. CPU times exclude GPU completion. Effects count the new instanced marks only. Shadow counts are instances in one draw. Draws and triangles are means. Resources show WebGL buffer, program, texture and vertex array creations. Overview bytes count bound geometry attributes and indices including morph positions, excluding instance buffers, inactive variants and GPU storage. Raw measurements are in bench.jsonl and yard-repeat.jsonl.

| Browser | Build | Case | Seconds | Peak live / bolts | FX / disks | FPS | Frame p95 / max ms | Update / submit p95 ms | CPU p95 / max ms | Draws | Triangles | Resources | Overview bytes |
| --- | --- | --- | ---: | --- | --- | ---: | --- | --- | --- | ---: | ---: | --- | ---: |
| chrome | 08D | yard | 4.20 | 1 / 0 | 0 / 0 | 41.65 | 33.6 / 34.0 | 0.4 / 0.7 | 1.1 / 1.8 | 14.00 | 7404 | 42/1/5/14 | 803576 |
| chrome | 08D | wave | 4.20 | 8 / 0 | 0 / 0 | 30.00 | 33.9 / 34.2 | 0.4 / 0.9 | 1.2 / 1.6 | 29.73 | 8631 | 49/2/5/16 | 903368 |
| chrome | 08D | warden | 4.20 | 1 / 0 | 0 / 0 | 30.00 | 33.9 / 34.0 | 0.4 / 0.8 | 1.1 / 1.4 | 20.76 | 7825 | 46/2/5/15 | 841240 |
| chrome | 08D | overlord | 4.20 | 1 / 3 | 0 / 0 | 30.00 | 33.8 / 34.0 | 0.5 / 1.2 | 1.6 / 3.5 | 25.09 | 8293 | 46/2/5/15 | 903368 |
| chrome | 08D | stress | 4.20 | 8 / 64 | 0 / 0 | 29.99 | 33.9 / 34.1 | 0.5 / 1.8 | 2.2 / 3.1 | 100.49 | 9480 | 49/2/5/16 | 903368 |
| chrome | 08E | yard | 4.20 | 1 / 0 | 0 / 2 | 29.99 | 33.8 / 34.2 | 1.0 / 1.5 | 2.4 / 3.6 | 15.00 | 7428 | 47/3/6/15 | 851616 |
| chrome | 08E | wave | 4.23 | 8 / 0 | 0 / 9 | 30.00 | 33.9 / 34.4 | 0.5 / 1.7 | 2.0 / 3.3 | 30.91 | 8828 | 54/4/7/17 | 951408 |
| chrome | 08E | warden | 4.20 | 1 / 0 | 4 / 2 | 30.00 | 34.0 / 34.1 | 0.6 / 1.3 | 2.0 / 4.6 | 21.87 | 7854 | 53/5/6/17 | 889280 |
| chrome | 08E | overlord | 4.20 | 1 / 3 | 7 / 2 | 30.00 | 33.8 / 34.1 | 0.5 / 1.6 | 2.1 / 2.4 | 27.09 | 8359 | 53/5/6/17 | 951408 |
| chrome | 08E | stress | 4.20 | 8 / 64 | 184 / 9 | 29.99 | 33.9 / 34.2 | 1.6 / 2.6 | 4.2 / 5.9 | 102.67 | 11890 | 56/5/7/18 | 951408 |
| msedge | 08E | yard | 4.20 | 1 / 0 | 0 / 2 | 30.00 | 33.8 / 34.0 | 1.1 / 1.8 | 2.7 / 3.3 | 15.00 | 7428 | 47/3/6/15 | 851616 |
| msedge | 08E | wave | 4.20 | 8 / 0 | 0 / 9 | 30.00 | 33.8 / 34.2 | 0.5 / 2.0 | 2.5 / 3.3 | 30.91 | 8833 | 54/4/7/17 | 951408 |
| msedge | 08E | warden | 4.20 | 1 / 0 | 4 / 2 | 30.00 | 33.8 / 34.0 | 0.5 / 1.6 | 1.9 / 2.6 | 21.87 | 7854 | 53/5/6/17 | 889280 |
| msedge | 08E | overlord | 4.20 | 1 / 3 | 7 / 2 | 30.00 | 33.9 / 34.2 | 0.6 / 2.2 | 2.7 / 3.2 | 27.09 | 8359 | 53/5/6/17 | 951408 |
| msedge | 08E | stress | 4.20 | 8 / 64 | 184 / 9 | 30.00 | 33.9 / 34.2 | 1.8 / 2.5 | 3.9 / 4.8 | 102.67 | 11890 | 56/5/7/18 | 951408 |
| msedge | 08D | yard | 4.20 | 1 / 0 | 0 / 0 | 29.99 | 33.8 / 34.0 | 0.4 / 1.0 | 1.6 / 2.8 | 14.00 | 7404 | 42/1/5/14 | 803576 |
| msedge | 08D | wave | 4.20 | 8 / 0 | 0 / 0 | 30.00 | 33.9 / 34.1 | 0.4 / 0.9 | 1.2 / 1.6 | 29.73 | 8631 | 49/2/5/16 | 903368 |
| msedge | 08D | warden | 4.20 | 1 / 0 | 0 / 0 | 30.00 | 33.9 / 34.2 | 0.4 / 0.9 | 1.2 / 1.7 | 20.76 | 7825 | 46/2/5/15 | 841240 |
| msedge | 08D | overlord | 4.20 | 1 / 3 | 0 / 0 | 30.00 | 33.9 / 34.2 | 0.4 / 1.0 | 1.4 / 2.2 | 25.09 | 8293 | 46/2/5/15 | 903368 |
| msedge | 08D | stress | 4.23 | 8 / 64 | 0 / 0 | 30.00 | 33.8 / 34.1 | 0.5 / 1.9 | 2.3 / 3.1 | 100.50 | 9477 | 49/2/5/16 | 903368 |
| chrome | 08E | yard | 4.20 | 1 / 0 | 0 / 2 | 39.99 | 33.5 / 34.4 | 0.9 / 1.6 | 2.4 / 3.4 | 15.00 | 7428 | 47/3/6/15 | 851616 |
| chrome | 08D | yard | 4.20 | 1 / 0 | 0 / 0 | 30.00 | 33.9 / 34.2 | 0.4 / 0.8 | 1.2 / 1.9 | 14.00 | 7404 | 42/1/5/14 | 803576 |

CPU overhead is measurable. The eight-enemy p95 increased from 1.2 to 2.0 ms in Chrome and 1.2 to 2.5 ms in Edge. Worst stress p95 was 4.2 ms. The first Chrome Yard pair differed in FPS, and reversing the order reversed the difference. Other matched cases ran around 30 FPS on both builds. This does not establish 60 FPS headroom or explain the difference from the earlier 08D session.

## Live simulation

Native frame deltas drove the real preview game callback after scripted setup. The following runs include simulation and draw submission. No complete campaign replay was required.

| Browser and case | Seconds | Peak live / bolts | FPS | Frame p95 / max ms | Callback / submit max ms | End |
| --- | ---: | --- | ---: | --- | --- | --- |
| Chrome Depot wave 9 | 22.04 | 8 / 0 | 28.54 | 33.5 / 1116.7 | 4.1 / 2.3 | Defeat |
| Chrome Warden | 26.69 | 1 / 0 | 30.28 | 33.8 / 34.3 | 15.7 / 2.5 | Defeat |
| Edge Overlord | 30.02 | 1 / 8 | 30.01 | 33.8 / 34.8 | 14.9 / 4.1 | Active |

Warden used contact, charge and shockwave. Overlord used aimed and radial attacks. The wave-nine run reached the five-step cap. The new 1116.7 ms live gap remains unexplained alongside the older 967.0 and 383.5 ms live intervals and 1116.7 ms Overlord replay gap. Phase 09 retains sustained CPU, GPU, heap, garbage collection and compositor correlation and final bundle optimization.

### Live launcher check and correction

The controlled replays, boss runs, Depot run and comparison fixtures above preceded the final shader preparation change. A separate browser check fired the Pulse Launcher through mouse input in the Yard. Both browsers showed a high first-use submission maximum. A targeted trial prepared shader variants during initialization. The retained change allocates instance colors before compilation and prepares the scene on creation and WebGL restoration. This moves work into setup, whose wall time was not isolated. The following live samples include actual callbacks, measured from the first to last completed draw after scripted warm-up. Completion intervals differ from native frame timestamps. Callback measurements include the first draw, whose preceding interval is outside the sample.

| Browser | Variant | Seconds | Peak actors / bolts / FX | FPS | Interval p95 / max ms | Callback p95 / max ms | Update p95 ms | Submission p95 / max ms | Mean draws / triangles |
| --- | --- | ---: | --- | ---: | --- | --- | ---: | --- | --- |
| chrome | 08D | 4.45 | 2 / 1 / 0 | 49.26 | 33.9 / 35.0 | 2.8 / 90.1 | 0.3 | 1.5 / 87.0 | 14.45 / 7549 |
| chrome | 08E cold | 4.44 | 2 / 1 / 4 | 47.96 | 34.1 / 37.5 | 3.5 / 111.9 | 0.4 | 2.2 / 107.7 | 15.89 / 7582 |
| chrome | 08E final | 4.57 | 2 / 1 / 4 | 41.34 | 35.4 / 61.8 | 3.2 / 10.9 | 0.4 | 2.0 / 7.5 | 15.83 / 7590 |
| msedge | 08D | 4.45 | 2 / 1 / 0 | 30.33 | 34.7 / 35.9 | 2.7 / 85.7 | 0.2 | 1.4 / 82.5 | 14.41 / 7560 |
| msedge | 08E cold | 4.42 | 2 / 1 / 4 | 30.28 | 34.7 / 46.3 | 3.2 / 111.4 | 0.4 | 1.8 / 107.6 | 15.77 / 7598 |
| msedge | 08E final | 4.51 | 2 / 1 / 4 | 30.16 | 36.2 / 36.8 | 3.3 / 26.5 | 0.3 | 1.8 / 22.3 | 15.80 / 7598 |

## Visual review notes

The comparison sheet pairs 08D on the left with 08E on the right. Both use the same fixture positions and gameplay camera. The Yard is warmer, the Station cooler and the Depot more neutral. Shadows anchor visible actors. The Rusher mark assists in the crowded fixture but cannot guarantee visibility through all overlaps. Tracers, trails and windup lines remain distinct in the sampled views. The separate stride strip shows idle and sampled sprint poses. The lower sheet row shows live input captures. Paused settings changes, resume, restart and disabling reduced motion passed in Chrome and Edge. The same actors and accepted meshes are used in both motion modes. Visual acceptance remains with the developer.

No new dependency or third-party content was added. Detailed pickup contrast under dense cover, foot sliding in tight turns, ground clipping on extreme poses and subjective motion intensity remain review items. No full campaign or Endless replay was repeated. Preserve prior progression evidence and the 1,000-wave lifecycle test. Future audio may consume shot IDs, projectile identity, mode transitions and damage outcomes, with independent bounded voices and explicit pause, restart and retirement handling. No audio work is included.

## Verification and ownership

The final Chrome and Edge checks fired and reloaded each weapon. Four passes across three preview maps and restarts preserved one canvas, guarded against duplicate gameplay frames, checked retirement of the old context and found stable active buffer/program/texture/VAO counts. Yard measured 47/5/6/15, Station 48/5/6/15 and Depot 51/5/6/16. Both browsers paused on context loss and deliberately resumed after restoration. The precompile change increases prepared program count in some scenes. These short samples cannot rule out long-session leaks.

All 209 inherited tests plus seven presentation tests passed in 21 files. The new contracts exercise reset, deterministic strides, repeated snapshots, burst bounds, cancellation, reduced motion, disposal, slot reuse and warning independence. The inherited 1,000-wave timeout remains scoped to 30 seconds. The production browser test locator now uses the expanded motion setting label and checks persistence. Focused browser scripts were used instead of repeating the full historical browser campaign script.

Typecheck, lint, formatting, tests, build, both audits and dependency listing each returned zero. Both audits reported zero vulnerabilities. Three.js 0.187.0 remains the only direct runtime dependency. The pinned workflow, cross-spawn 7.1.2 and minimatch 11.0.10 are unchanged. Production JS measured 620,646 bytes and 164.10 kB gzip, up 10,436 bytes and 3.60 kB gzip. Vite still reports a chunk above 500 kB.

Codex authored the original procedural work and verification under developer authorization. No external art, new packages, audio implementation or Git publication was involved.

## Affected files

- Modified `docs/AI_ASSISTANCE_LOG.md`
- Modified `docs/ASSET_REGISTRY.md`
- Modified `docs/brain/05_GAME_ENGINE.md`
- Modified `docs/brain/11_UI_UX_DESIGN.md`
- Modified `docs/brain/12_ASSET_GUIDELINES.md`
- Modified `src/rendering/assets/productionEnemies.ts`
- Modified `src/rendering/assets/productionWeapons.ts`
- Modified `src/rendering/assets/referenceAssets.ts`
- Modified `src/rendering/assets/solidBatch.ts`
- Modified `src/rendering/developmentScene.ts`
- Modified `src/simulation/playerWorldSimulation.ts`
- Modified `src/ui/production.ts`
- Modified `tests/browser/production-ui.mjs`
- New `docs/phase-reports/08e-animation-lighting-effects.md`
- New `src/rendering/presentation.ts`
- New `tests/unit/presentation.test.ts`

## Final visual and engineering review

The gameplay-camera comparison, sprint strip, live Scattergun and reduced-motion Yard frames retain the accepted silhouettes, weapon grip, grounded contact disks and map palette. The sampled stride changes weight without moving the socket root. The Warden line and ring stay separate from press motion. Overlord vanes and directional and radial warnings remain distinguishable. The close Rusher marker helps locate an overlap. The fixtures show trails, hit marks and two sizes of elimination burst. No severe clipping was evident in the sampled frames. The images cannot establish foot contact on every turn, contrast for every pickup or comfort over a full run. Developer approval remains outstanding.

The final review corrected a stale muzzle flash. Previously an unexpired shot could turn the flash back on after reduced motion was disabled. Flash visibility now requires a recently consumed, unsuppressed shot and live simulation feedback. Reload and reduced motion invalidate the presentation timestamp. Extended the existing contracts for multiple shots in one sample, replay suppression, retired batch visibility, replacement identity, and independent morph weights on shared geometry. No balancing, collision or timing changes were needed.

The seven source meshes contain 4,548 triangles. Two XYZ Float32 targets per non-indexed vertex add 327,456 bytes. Each slot has its own morph weights. A retired slot becomes invisible, drops the identity binding and resets phase, travel and mode on assignment. Both influences and body transforms are written on every update. A dead ID can emit only once while retained. Expired burst records are inert and ring overwrite is bounded at 24. Live projectiles own height entries only for the lifetime of the bolt slot. The emitter, body and trails never feed positions back into the simulation. The instance capacity covers 120 sparks, 64 trails, one marker per actor and four damage marks. Dynamic instance batches bypass frustum culling so stale instance bounds cannot hide them.

The stress fixture intentionally retains the original individual projectile bodies. The roughly 103 calls include up to 64 body submissions, environment, Operator, enemies, pickups, feedback rays and impacts. Only the added trail, particle and marker batch and the contact disk batch are instanced. Empty effects are hidden. Draw counts alone do not measure GPU duration.

### Phase 08F handoff

Create or resume one Web Audio context from a trusted Play or Resume gesture. Use original synthesized voices and a short look-ahead music scheduler. Route separate music and effects buses through a master gain. Persist master, music, effects and mute settings with defaults and storage fallback. Give warnings and player damage playback priority over decorative voices. Cap concurrent sources and release nodes on completion.

Consume a bounded per-run event stream once, independent of repaint frequency. Key shots by serial, projectiles by ID and attacks by actor ID plus state transition. Use recorded hit outcomes for impacts, reload edges for reload sounds, movement distance for walk and sprint steps, health changes for damage and first elimination edges for shutdown. Use actual menu activations and successful shop outcomes. Use a distinct ambient layer per site and crossfade music on run state changes. Avoid inferring impacts solely from projectile disappearance. Add an explicit outcome signal where a collision is unavailable. Keep all scheduling outside gameplay authority. Suspend on pause and graphics loss. Resume only on deliberate recovery. Clear queues and IDs on restart or map change, cancel scheduled voices and disconnect resources on disposal.

### Final matched renderer review

A separate git archive of f686970 supplied 08D, using the existing installed dependencies. Both builds replayed the same 120-snapshot wave and Overlord clips or synthetic stress fixture. Each of the 12 samples ran for 30 seconds after 120 warm-up frames. Chrome ran D then E, Edge E then D. These were serialized renderer-only runs. There was no game callback and no deliberate frame limiter. One recorded snapshot advanced per native animation callback. A visual timestamp increment of 1/60 does not throttle browser scheduling. All numbers below are measured rather than inferred from the earlier implementation run.

Playwright launched installed headless channels at 1280 by 720, DPR 1. Launch logs include --headless, --disable-background-timer-throttling, --disable-backgrounding-occluded-windows, --disable-renderer-backgrounding and --enable-unsafe-swiftshader. The actual ANGLE D3D11 device was Intel Iris Xe, with GPU compositing and WebGL reported enabled. Windows reported 59 Hz, Balanced power plan, discharging on battery and system saver active during sampling. No power, display or browser energy policies were changed. The idle sample used the title dialog without a running game. Intervals below are binned under 21 ms, 21 to under 40 ms and at least 40 ms.

- chrome 158.0.8127.108 idle over 6.01 s, 34.80 FPS, median 33.3 ms, p95 33.9 ms, maximum 166.6 ms. Bins 66/141/2.

- msedge 159.0.4402.55 idle over 6.02 s, 31.41 FPS, median 33.3 ms, p95 33.8 ms, maximum 50.0 ms. Bins 18/170/1.

Counts for FX and disks are peak instance counts. Resource columns count GL buffer, program, texture and VAO creations. CPU p95 segments split at the scene render hook and include instrumentation. Max frame intervals refer to native callback timestamps. Neither of these is a GPU execution measurement.

| Browser | Build | Case | Seconds | Actors / bolts | FX / disks | FPS | p95 / max ms | Interval bins | Update / submit p95 ms | CPU p95 / max ms | Mean draws / triangles | GL counts |
| --- | --- | --- | ---: | --- | --- | ---: | --- | --- | --- | --- | --- | --- |
| chrome | 08D | wave | 30.00 | 8 / 0 | 0 / 0 | 30.00 | 33.9 / 35.2 | 0/900/0 | 0.3 / 0.8 | 1.1 / 1.9 | 29.74 / 8644 | 49/2/5/16 |
| chrome | 08D | overlord | 30.00 | 1 / 3 | 0 / 0 | 30.00 | 33.9 / 34.3 | 0/900/0 | 0.3 / 0.8 | 1.1 / 2.0 | 25.07 / 8293 | 46/2/5/15 |
| chrome | 08D | stress | 30.00 | 8 / 64 | 0 / 0 | 30.00 | 33.8 / 34.3 | 0/900/0 | 0.5 / 1.8 | 2.2 / 3.0 | 100.46 / 9493 | 49/2/5/16 |
| chrome | 08E | wave | 30.00 | 8 / 0 | 0 / 9 | 30.00 | 33.8 / 34.2 | 0/900/0 | 0.5 / 1.5 | 1.9 / 3.1 | 30.89 / 8833 | 54/5/7/17 |
| chrome | 08E | overlord | 30.00 | 1 / 3 | 7 / 2 | 30.00 | 33.8 / 35.7 | 0/900/0 | 0.4 / 1.2 | 1.6 / 3.2 | 27.07 / 8359 | 53/5/6/17 |
| chrome | 08E | stress | 30.00 | 8 / 64 | 184 / 9 | 30.00 | 33.8 / 34.2 | 0/900/0 | 0.9 / 2.7 | 3.4 / 5.1 | 102.62 / 11890 | 56/5/7/18 |
| msedge | 08E | wave | 30.00 | 8 / 0 | 0 / 9 | 30.00 | 33.9 / 34.2 | 0/900/0 | 0.5 / 1.6 | 2.0 / 2.8 | 30.89 / 8833 | 54/5/7/17 |
| msedge | 08E | overlord | 30.00 | 1 / 3 | 7 / 2 | 30.00 | 33.9 / 34.3 | 0/900/0 | 0.5 / 1.4 | 1.8 / 3.2 | 27.07 / 8359 | 53/5/6/17 |
| msedge | 08E | stress | 30.00 | 8 / 64 | 184 / 9 | 30.00 | 33.9 / 34.2 | 0/900/0 | 0.8 / 2.6 | 3.5 / 4.5 | 102.62 / 11890 | 56/5/7/18 |
| msedge | 08D | wave | 30.00 | 8 / 0 | 0 / 0 | 30.00 | 33.5 / 34.1 | 0/900/0 | 0.3 / 0.7 | 0.9 / 2.9 | 29.74 / 8644 | 49/2/5/16 |
| msedge | 08D | overlord | 30.00 | 1 / 3 | 0 / 0 | 30.00 | 33.5 / 33.6 | 0/900/0 | 0.3 / 0.8 | 1.0 / 1.4 | 25.07 / 8293 | 46/2/5/15 |
| msedge | 08D | stress | 30.00 | 8 / 64 | 0 / 0 | 30.00 | 33.7 / 34.2 | 0/900/0 | 0.5 / 2.3 | 2.7 / 3.8 | 100.46 / 9493 | 49/2/5/16 |

Across warm-up and sampling, hidden callbacks totaled 0 and unfocused callbacks totaled 0. The session reproduced approximately 30 FPS on the committed renderer as well as the animated version. CPU overhead increased, especially under synthetic stress. These samples do not isolate compositor policy, power management or GPU time, or establish sustained 60 FPS. The earlier four stalls remain open for Phase 09.

Separate six-second idle Chromium traces recorded median ExternalBeginFrameSource::OnBeginFrame, Scheduler::BeginFrame and FireAnimationFrame intervals of 16.34 / 33.24 / 33.21 ms in Chrome and 16.53 / 33.33 / 33.33 ms in Edge. These are trace event distributions, not direct display-present timestamps. Browser callback scheduling already exhibited the slower cadence without a running scene. Battery saver was observed, but no controlled change isolated its contribution. The exact reason for the difference from earlier runs remains open.

### Shader preparation and first use

Each condition used a fresh browser and the same 1280 by 720 preview. The control omitted only the compile calls in a temporary intercepted module. The normal build prepared exactly once on Yard entry, once on Depot switch and once on restoration. Same-scene restart, ordinary gameplay, shooting and deliberate resume did not recompile. The five programs present at initial submission remained five at first fire. The control went from three to five. An injected initialization failure exercised cleanup without leaving a canvas. Restoration returned to paused state before deliberate resume.

The wall columns measure from action dispatch to first submitted scene frame, including initialization. They exclude navigation, GPU completion and physical display. Restart is the preview runtime reset. Switch creates a new scene. Restore starts at the extension request and ends with the paused redraw. Resume ends with the first running submission. Single observations per condition establish the direction of the first-shot change more reliably than small differences in startup wall time. The launcher check used real mouse input. All values in milliseconds.

| Browser | Prepare | Entry | Restart | Switch | Restore | Resume | Compile entry / switch / restore | First shot wall / submit | Fire callback max |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: |
| chrome | False | 183.3 | 1.9 | 114.5 | 69.0 | 12.7 | off | 89.0 / 74.1 | 78.1 |
| chrome | True | 178.3 | 2.4 | 159.3 | 66.1 | 8.7 | 15.3 / 22.0 / 12.6 | 22.2 / 12.7 | 15.8 |
| msedge | True | 222.7 | 1.2 | 98.1 | 54.5 | 4.7 | 18.4 / 11.8 / 12.1 | 23.4 / 8.2 | 10.4 |
| msedge | False | 194.5 | 0.9 | 103.1 | 38.0 | 4.4 | off | 83.4 / 64.2 | 66.5 |

Retain preparation. The added work reduced the first-shot submission in both browsers, though one Chrome switch took 44.8 ms longer and Edge entry took 28.2 ms longer. These samples do not imply uniformly faster startup. The previous repeated resource-cycle checks remain applicable. This review rechecked single-canvas scene replacements, guarded the frame chain, deliberately restored WebGL and verified all four weapon fire/reload paths and the paused settings transition through restart in both browsers.

A separate renderer probe replayed three Overlord bolts with a shot during motion preference changes. Both browsers kept all heights at 1.04 and cleared kick and flash. Restoring motion restored the active trails without replaying the old shot. A new serial triggered the flash. The test used a fixture and the actual renderer. No production diagnostic hooks were added.

Final review regression passed typecheck, lint, formatting, 216 tests across 21 files, production build, both zero-finding audits and dependency listing. The 1,000-wave timeout is still scoped to 30 seconds. Final gameplay JS is 620,678 bytes and 164.12 kB gzip, 32 bytes above the pre-review build. The Vite size warning remains. The 16-file inventory above is unchanged. No developer visual acceptance or Git publication is implied.
