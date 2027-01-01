# DeadZone V1.1 Phase 11G — Graphics quality and accessibility

## Phase 11F closure

The developer confirmed the matched map visuals and combat readability. The engineering review checked exactly nine paths, including the environment shader's linear ACES and fog placement, the owned quad and materials, the direct fallback, Reduced Motion and context recovery. The treatment remains within the rendering layer. Twenty-seven focused tests passed. The authorized local commit is `3dd89fcb8de2ebf747a55618e53d4f5a22da5052` (`feat: introduce cinematic grading and industrial atmosphere`) and matches reviewed tree `06ec84313cba40e4c85834cf9810bd285d82b72c`.

Local main and the remote V1.0 release tag still resolve to `39a07ab5388f58e897237804975c0bccbbc4efcf`. The Phase 11F Balanced GPU qualification and cumulative startup overages remain release gates. [Phase 11F results](11f-cinematic-presentation-and-atmosphere.md) · [Phase 11H acceptance matrix](11a-graphics-architecture-and-visual-direction.md#phase-11h-acceptance-matrix).

## Presets

| Feature | Low | Balanced | Enhanced |
| --- | --- | --- | --- |
| Status | Conservative default | Selectable, qualification open | Explicit selection, qualification open |
| Materials | Procedural PBR atlas, inexpensive apron shader | Same atlas, budgeted industrial lighting | Same atlas, full approved 11F treatment |
| Environment light | Direct | One original 32-pixel radiance cubemap | Same cubemap |
| Shadows | Instanced contact disks | Contact disks plus cached 256² soft cover shadow | Same bounded cover shadow and contact disks |
| Atmosphere | Static map fog up to 8%, direct color | ACES filmic blend, restrained grade and static map fog | Same grade and fog, plus localized bloom and stationary Station shafts |
| Effective DPR / pixel cap | 1 / 1.05 MP | 1.25 / 1.60 MP | 1.5 / 2.35 MP |
| WebGL antialias request | Off | On | On |
| Phase 11A GPU p95 target | ≤ 6 ms | ≤ 8 ms | ≤ 10 ms |

The preset cap, pixel-area cap, device DPR and WebGL viewport and renderbuffer limits jointly bound the draw buffer. Projection and aim still use CSS dimensions. The frame uses direct rendering in every tier, with environment grading in the material pass and localized accents drawn as geometry. No preset adds full-screen post-processing targets.

Low skips radiance upload, shadow-map creation and decorative materials. It uses the inexpensive apron variant and a fog-only program. Balanced skips decorative mesh creation and submission. The existing pooled hit sparks, projectile trails and contact shadows already share bounded instanced batches. Reduced Motion independently suppresses decorative motion and the Enhanced accent group. Static warning geometry, projectile bodies, pickups, cover cues and the HUD stay on their existing paths. The measured work supports tiering the existing effects. No additional particle technique was introduced.

## Settings, ownership and fallback

Settings uses a native labelled select from the title and pause screens. The versioned `deadzone.graphics.v1` preference stores the requested tier independently of interface, audio and campaign state. Invalid, unsupported-version and denied reads select Low. Denied writes preserve the choice for the current session. Reset restores all preference defaults. Existing interface and audio stores retain their formats. The Settings form loads on intent. Gameplay and its assets remain deferred until Play.

During a paused change, the runtime prepares a candidate renderer and draws the current simulation snapshot. The previous scene and input binding stay active until the candidate is ready. Success transfers the view and pointer listeners and retires the previous context. Failure discards the candidate and keeps the current run playable. Settings identifies the active grade when it differs from the saved selection. Device capability fallback preserves the requested preference and uses Low. A WebGL restoration rebuilds the currently requested view resources and retains deliberate resume. The simulation, progression, timers and restart behavior keep their existing owners.

The renderer owns context acquisition explicitly. The first fallback smoke exposed a live diagnostic context when Three.js retried without attributes after an antialiasing rejection. Explicit acquisition makes a rejected attempt return without that extra probe and releases an acquired context if renderer initialization fails.

### Settings captures

- [Desktop pause Settings](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11g/11g-settings-desktop.png>).
- [Compact title Settings at 360 × 640](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11g/11g-settings-compact.png>).
- [Selected Enhanced with effective Low fallback](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11g/11g-settings-fallback.png>).

## Preliminary battery comparison

Chrome 159.0.8154.113 ran on Intel Iris Xe with ANGLE D3D11 (driver 32.0.101.5768). Windows reported discharging battery power at both ends of the comparison. Each condition used the production Wave 1 opening at a matching 1280 × 800 CSS viewport and DPR 1. One native sample followed 2.5 seconds of warm-up and covered 2.3 seconds. Every condition recorded 137 native frame intervals and 17 valid asynchronous GPU samples with zero disjoint discards. No interval exceeded 33.3 ms. Player health remained 100. GPU elapsed excludes desktop and browser composition.

| Map | Build / preset | GPU p95, ms | Frame p95 / p99, ms | Whole callback p95, ms | Draws / triangles | Tracked GPU bytes |
| --- | --- | ---: | --- | ---: | --- | ---: |
| Salvage Yard | V1.0 | 5.13 | 16.9 / 17.0 | 3.1 | 15 / 6,716 | 720,780 |
| Salvage Yard | Low | 5.32 | 17.0 / 17.2 | 2.7 | 15 / 7,244 | 1,341,723 |
| Salvage Yard | Balanced | 6.61 | 16.9 / 17.0 | 3.5 | 15 / 7,244 | 1,898,771 |
| Salvage Yard | Enhanced | 8.19 | 17.0 / 17.1 | 3.6 | 16 / 7,246 | 1,898,911 |
| Pumping Station | V1.0 | 5.71 | 17.1 / 17.5 | 2.7 | 14 / 6,596 | 707,756 |
| Pumping Station | Low | 5.48 | 17.2 / 17.4 | 2.9 | 13 / 7,540 | 1,307,467 |
| Pumping Station | Balanced | 9.82 | 17.0 / 17.1 | 3.6 | 13 / 7,540 | 1,922,595 |
| Pumping Station | Enhanced | 9.56 | 17.1 / 17.2 | 3.5 | 19 / 7,552 | 1,922,735 |
| Freight Depot | V1.0 | 3.97 | 17.0 / 17.2 | 2.7 | 15 / 7,484 | 803,788 |
| Freight Depot | Low | 5.97 | 17.1 / 17.3 | 2.7 | 15 / 7,820 | 1,417,819 |
| Freight Depot | Balanced | 7.99 | 17.1 / 17.2 | 3.4 | 15 / 7,820 | 1,995,459 |
| Freight Depot | Enhanced | 8.25 | 17.1 / 17.2 | 3.3 | 17 / 7,824 | 1,995,599 |

Draws, triangles and allocations were measured separately during the same deterministic opening-frame replay. Tracked bytes are uploaded textures and buffers at that frame. Low used nine textures (437,971 bytes) in each map. Balanced and Enhanced used 12 (995,019 bytes), including the 32,760-byte cubemap and 524,288 bytes of shadow color/depth storage. The default framebuffer, driver overhead and allocations used only during a renderer swap are outside these estimates.

Low and Enhanced were within their GPU targets in the final sample. Balanced exceeded 8 ms in the Station and was near the threshold in the Depot. The earlier battery candidate measured 9.91 ms and 8.28 ms respectively before the fallback ownership fix. Every final sample met the preliminary 20/22 ms frame p95/p99 targets. Removing the Enhanced accents saved one, six and two draws respectively. Variation between these short GPU samples can outweigh the cost of those few draws. Balanced remains ineligible for the default, and all three presets remain pending final qualification.

### Cumulative startup against V1.0

Three alternating no-store starts per map and preset measured Start run to canvas mount plus two native frames, from local production builds. The observer checked that gameplay was deferred until Play. The verified V1.0 reference medians ranged from 316.4 to 349.6 ms across sites in the final battery run. Some individual starts were considerably slower than adjacent samples.

| Map | V1.0 median, ms | Low, ms (delta) | Balanced, ms (delta) | Enhanced, ms (delta) |
| --- | ---: | ---: | ---: | ---: |
| Salvage Yard | 316.4 | 430.0 (+113.6) | 443.8 (+127.4) | 450.6 (+134.2) |
| Pumping Station | 330.0 | 455.6 (+125.6) | 485.4 (+155.4) | 482.6 (+152.6) |
| Freight Depot | 349.6 | 465.8 (+116.2) | 500.3 (+150.7) | 487.3 (+137.7) |

Every battery median exceeded the single cumulative +50 ms target. These measurements leave the startup gate open, including for Low. The pre-Play title JavaScript totals 63,931 decoded bytes against the 63,953-byte V1.0 limit. The Settings form is a separate 2,197-byte decoded chunk. The deferred gameplay chunk is 163.74 kB gzip, about 15.38 kB above V1.0. The existing Vite large-chunk advisory remains. [Raw battery samples](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11g/11g-battery-metrics.json>).

## Verification and remaining qualification

The production Chrome smoke used the native keyboard-selectable Settings control, tested reload and defaults reset, checked layout overflow at 360 × 640 and 768 × 1024, and captured the three Settings states above. It swapped Low, Enhanced and Balanced on the same paused run and retained the spent round. It verified that rejecting a replacement kept the previous canvas, then confirmed Balanced recovery after forced loss, deliberate resume, pointer firing, restart, title disposal and zero live contexts. An independently injected antialiasing rejection preserved the Enhanced request while rendering at effective Low. Denied graphics storage kept a session-only selection. [Browser smoke](../../tests/browser/graphics-quality.mjs).

The final suite passed 286 tests across 30 files, including all 271 inherited cases and 15 additional checks for isolated settings, malformed or denied storage, buffer caps, shader scope, fallback context ownership and restoration. Typecheck, lint, formatting and the production build passed.

The Phase 11H release review still requires the sustained foreground AC reference runs, the cumulative first-play ceiling against V1.0, qualified GPU and frame tails for each tier at its effective DPR, and the complete browser matrix. The closure review covered the 19 listed paths, including storage validation, pause-only replacement, error rollback, context ownership and the independent accessibility preferences. All 33 focused graphics tests passed. The developer authorized local closure, with performance qualification carried into Phase 11H for the interim V1.0.1 release.

## Exact Phase 11G affected-file inventory

| Status | Path |
| --- | --- |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Modified | `docs/ASSET_REGISTRY.md` |
| Modified | `docs/brain/11_UI_UX_DESIGN.md` |
| Modified | `docs/phase-reports/11a-graphics-architecture-and-visual-direction.md` |
| Added | `docs/phase-reports/11g-graphics-quality-and-accessibility.md` |
| Modified | `src/core/mountGame.ts` |
| Modified | `src/rendering/cinematicAtmosphere.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Added | `src/rendering/graphicsQuality.ts` |
| Modified | `src/rendering/industrialLighting.ts` |
| Modified | `src/rendering/sceneRenderer.ts` |
| Modified | `src/styles/production.css` |
| Added | `src/ui/graphicsPreferences.ts` |
| Modified | `src/ui/production.ts` |
| Added | `src/ui/settings.ts` |
| Added | `tests/browser/graphics-quality.mjs` |
| Modified | `tests/unit/cinematicAtmosphere.test.ts` |
| Added | `tests/unit/graphicsPreferences.test.ts` |
| Modified | `tests/unit/sceneRenderer.test.ts` |

**PHASE 11F CLOSED LOCALLY — PHASE 11G GRAPHICS QUALITY SYSTEM COMPLETE — READY FOR REVIEW**
