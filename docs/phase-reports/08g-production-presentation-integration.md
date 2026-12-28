# DeadZone — Phase 08G production presentation integration

## Scope and baseline

Private harshitkr13/DeadZone, phase-08/ui-ux-assets at 6705b1fd523a7e4ce1fa2bc332991652c262c278, tree 39daa87a2ecf7ff47e3f215a27ed3636b5088391. Local and remote main matched c1b8733d241306d9ecd2a8c67d0d511fccbdd577. Six ahead, zero behind. Started clean with 230 passing tests across 22 files and two zero-finding audits.

The isometric survival game retains its graphite panels, amber controls, industrial yard illustration and accepted operator, environment and enemy silhouettes. The review focused on moving from setup to the first threat, targeting around cover, reading attacks without audio and returning from intermission. No changes to authored meshes, simulation rules, audio patches, progression schema, cooldowns or damage.

## Findings and corrections

| Severity | Finding | Correction and evidence |
| --- | --- | --- |
| Medium | In a fixed camera fixture, the receiving stack hid a supply and most of a Pursuer. The overlapping Rusher looked like a short vertical line above the operator. | Test the diagonal ray from each anchor against solid footprint and height. A plus locates hidden supplies, a downward chevron indicates a hidden enemy or close Rusher, and an upward one indicates the hidden operator. The field manual explains the shapes. Compared matched captures and tested retirement and reuse. |
| Medium | Every boss preparation used the same generic text, reducing warning clarity in silent play. Spawn timing was absent. | Show press, charge, dash, shockwave, aimed volley and radial burst from actor state. Show tenths rounded up only for a reserved entry, below the wrapping header. The timer stays outside the live region. Attack text takes priority. The first scheduled enemy uses the existing 60-tick warning window. There is no invented timer during capacity or lane delays. |
| Medium | Disabling shop buttons dropped the active element before the HUD could restore focus. The browser assertion observed no action after a purchase. | Retain the queued action ID until the shop refreshes. Restore focus to the offer or Start next wave when capped. Keep the single-order guard. Chrome and Edge passed the double-click debit and focus checks. |
| Low | Setup and upgrade copy implied Scattergun damage was per discharge. | Display per-pellet damage, count at setup and per-pellet increase in the shop. No balance change. |
| Test compatibility | Playwright reported a disabled native option as enabled. | Assert both the DOM disabled property and native :disabled selector. The forced locked launch remains rejected. |

## Integrated acceptance matrix

| Area | Method and result |
| --- | --- |
| Title, help, setup and keyboard | Chrome and Edge checked all six sizes for title, setup and HUD. Escape returned focus from help. Fresh progression rejected locked choices. The built Chrome and Firefox entries ignored ?preview and exposed neither preview controls nor the development state reader. |
| Campaign and results | Production UI on Vite, controlled five-tick frames and scripted input, no campaign state writes. Chrome and Edge cleared ten Easy Salvage Yard waves with Rapid Carbine, visited nine shops, earned the Yard record and displayed Pumping Station and Scattergun unlocks. Retry restored health, wave and currency. Non-fighting retry led to defeat and title. |
| Progression | After checking the earned record, the driver supplied the other two completion records in isolated storage. Both browsers advanced Endless to wave two, then reset progression and verified the lock after reload. See Phase 07F for prior full clears. |
| Ordinary movement and combat | A real-time Chrome run with seeded site access on Freight Depot encountered two Pursuers and one Rusher. Walk, sprint, pursuit, windup, strike, damage and recovery were observed. The five-archetype crowd and pickup comparison uses synthetic snapshots at gameplay zoom. |
| Weapons and effects | On all three sites with isolated unlocks, Chrome and Edge fired Pistol, Carbine, Scattergun and Pulse Launcher. Observed equipped muzzle visibility and matching accepted sound. Started reload and restarted without stale reload or shot sounds. Existing 08E contracts cover pose, recoil, lights, trails, contact shadows and bounded elimination effects. |
| Bosses | External browser interception isolated the final campaign wave as wave 1/1. Actual AI and simulation ran. Warden charge, dash, contact press, shockwave and recovery and Overlord aimed and radial attacks and recovery were observed. Overlord bolts used Y 1.04. Chrome logged warnings, launch, slam and projectile contacts. Edge showed the same warning text and shapes with mute, large HUD and reduced motion and no voice starts. These are encounter fixtures, not earned boss clears. |
| Sound and visuals | A separate instrumented Chrome campaign observed ten wave starts, ten clears, two pickups, two successful purchases, twelve reload completions and the victory and defeat themes. The probe found no missing matching cues for those observed pickup, purchase or transfer events. Signal timing was checked at event boundaries, not as physical speaker latency. Same-snapshot unit tests pair all four weapons with flashes and all five boss preparations with sounds. |
| Accessibility | Built Chrome and Firefox checked sliders, mute, reduced motion, large HUD and reload. Settings had zero horizontal overflow at 360×640, 768×1024, 1000×600, 1280×720, 1440×900 and 1920×1080. At 360 the large HUD separated lower panels by at least 70 px. Responsive layouts do not establish touch gameplay. |
| Lifecycle | Chrome and Edge observed genuine trusted hidden and visible events with browser focus overrides disabled. Voices and measured output fell to zero and stayed silent until Resume. Forced WebGL loss and restoration preserved paused state until explicit resume. Paused settings ignored movement. Firefox checks were limited to the built interface, preferences, gameplay entry, pause and resume. |

## Resource and performance evidence

An external Vite probe counted 18 scene mounts in Chrome and 10 in Edge including two boss fixtures each. The normal sequence used four loadouts twice in Chrome and once in Edge, each with a restart. One gameplay canvas, one pending game callback and one application context were observed while running. Every return to title removed the canvas, pending game callback and site bed and advanced disposal count. Matched restarts retained 15/14/15 renderer geometries for Yard/Station/Depot, one texture, 64 bolt slots, 60/55/68 campaign drop slots and 2/3/10/2 ray slots by weapon. Chrome's normal sequence settled at 17 cached buffers. The unchanged audio limits are 16 effects, 12 music, one ambient and 45 cached keys. No sustained heap claim.

Markers use one shared unit box, one material and an instance buffer of two strokes per possible actor, operator and drop. Empty batches are hidden. Occlusion is an approximation of camera obstruction at an anchor, not line of fire, mesh transparency or permission to shoot through cover.

Chrome 1280×800 mixed fixture, 125 intervals per condition. A corrected harness hid the batch when bypassed. An earlier bypass left uninitialized instances visible, so that comparison was discarded.

| Marker batch | Seconds | FPS | Frame p95 / max ms | Callback p95 ms | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hidden | 2.084 | 59.99 | 16.9 / 17.2 | 2.8 | 24 | 9,756 |
| Active | 2.100 | 59.52 | 17.0 / 33.3 | 3.6 | 25 | 9,828 |

Both samples had 20 geometries and six textures. The three visible symbols added one draw and 72 triangles. Short windows do not establish sustained 60 FPS or attribute the longer interval.

## Evidence and verification

Screenshots are external in %TEMP%/dz08g. Built entry examples include built-desktop.png, built-settings.png and built-hud360.png. Chrome production driver captures include shop.png, victory.png and defeat.png. chrome-live-mixed.png uses a seeded unlocked map. chrome-first-mixed.png and chrome-final-mixed.png are matched fixtures. chrome-warden-shockwave.png and msedge-overlord-radial.png use isolated boss waves. Screenshots and probes are excluded from Git.

All requested regression commands exited 0. Typecheck, lint, format check, 235 tests across 23 files, build, both JSON audits, npm ls --all, git diff --check and git status --short -uall. All 230 inherited tests remain. Five new tests cover the reservation clock, boss cue pairs, pellet copy, shot feedback and marker ownership. The 1,000-wave timeout remains 30 seconds. Zero audit findings. Three.js 0.187.0 is the only direct runtime dependency. cross-spawn 7.1.2, minimatch 11.0.10, lockfile and pinned CI are unchanged. Gameplay JS grew from 632,916 to 634,910 bytes (168.96 to 169.70 kB gzip). The existing Vite warning remains.

## Working-tree counts and inventory

28 commits reachable from HEAD including seven merges, six local Phase 08 milestones. No commit made for this review. Physical / nonblank non-comment counts from the working tree, with line-based comment filtering:

| Group | Physical | Code |
| --- | ---: | ---: |
| Runtime TypeScript | 7,098 | 6,928 |
| Development entry and diagnostics | 529 | 522 |
| CSS and HTML | 494 | 485 |
| Unit tests | 4,926 | 4,834 |
| Browser tests | 368 | 366 |
| Configuration including CI | 134 | 124 |

Excluded the 2,486-line generated lockfile, 22-line SVG, Markdown, dependencies and builds. Counts do not establish submission eligibility.

## Project status and prioritized Phase 09 backlog

Phases 00–07 are complete. 08A–08F are committed locally and 08G awaits developer integration review. No visual or gameplay acceptance assumed. Review dense cover, marker priority, warning legibility, focus and mix in normal play before approval.

1. Reproduce and trace the unexplained 1,116.7 ms Overlord replay, 967.0 ms and 383.5 ms live Depot gaps and the approximately 30 FPS scheduling condition. Separate browser pacing, simulation, renderer, GPU and compositor evidence.
2. Measure sustained CPU, GPU, heap, garbage collection, actor and audio pools during long Endless sessions and repeated context restoration. Profile Warden navigation separately and retest the marker workload.
3. Investigate the Vite chunk warning, startup and first-use costs. Repeat across devices, including real Firefox tab visibility. Confirm improvements against matched baselines before setting budgets.

## Exact affected files

- `docs/AI_ASSISTANCE_LOG.md`
- `docs/ASSET_REGISTRY.md`
- `docs/brain/05_GAME_ENGINE.md`
- `docs/brain/11_UI_UX_DESIGN.md`
- `docs/brain/13_TESTING_STRATEGY.md`
- `docs/brain/brain.md`
- `docs/phase-reports/08g-production-presentation-integration.md`
- `src/rendering/developmentScene.ts`
- `src/rendering/presentation.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/simulation/survivalEncounter.ts`
- `src/styles/production.css`
- `src/ui/combatHud.ts`
- `src/ui/production.ts`
- `tests/browser/production-ui.mjs`
- `tests/unit/presentationIntegration.test.ts`

## Final engineering review

Reviewed the marker ray calculation, pooled ownership, warning reservation timing, terminal retirement, shop command guard, focus recovery, pellet information and boundaries between simulation, scene and audio. No new blocking defect was confirmed. The inherited camera-anchor approximation and priority of the first active threat remain documented presentation limitations.

Reran typecheck, lint, format check, 235 tests across 23 files, build, both audits and npm ls --all. Every command exited 0, with zero audit findings. Bundle remains 634,910 bytes and 169.70 kB gzip. Whitespace and status commands exited 0. Package versions, lockfile, CI and scoped lifecycle timeout remain unchanged. Existing Chrome and Edge production and lifecycle evidence was reused without repeating campaigns or benchmarks.

A headed Firefox tab-switch attempt against the built preview produced no hidden events and did not establish gameplay resume behavior. Genuine Firefox visibility remains unverified. This attempt does not replace the existing browser evidence.

Engineering review found no additional source correction required. Developer visual and gameplay acceptance remain pending. All seven Phase 08 areas have implementation evidence, with 08A–08F closed locally and 08G awaiting acceptance. Retain the prioritized Phase 09 backlog above. The exact reviewed tree is captured through a temporary index and reported in the handoff. No real staging, commit or publication.
