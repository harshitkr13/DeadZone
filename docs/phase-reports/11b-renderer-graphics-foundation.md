# DeadZone V1.1 Phase 11B — Renderer graphics foundation

## Phase 11A closure

The developer approved the three worn industrial map directions, the Salvage Yard receiving bay as the first 11C material trial, the revised 11B–11H order and the proposed performance budgets as targets. Balanced becomes the intended default only after it passes its measured gates. Low is the fallback and Enhanced is opt-in. Phase 11B retains the V1.0 direct configuration on supported devices. [Approved roadmap](11a-graphics-architecture-and-visual-direction.md).

The two-file milestone contains the new Phase 11A graphics roadmap and the assistance-log entry. The reviewed Git tree was `5ba101b67792b8da4f57dde69b609308c25c427a`. The authorized local commit `ce678160ce52d32352f5ce81fdac2dab54db2628` has that exact tree and the V1.0 merge commit `39a07ab5388f58e897237804975c0bccbbc4efcf` as its parent. Its subject is `docs: establish v1.1 graphics architecture and visual roadmap`. Local `main`, the local `origin/main` reference and the verified remote V1.0 tag still point to the V1.0 commit. The production site and tag were left untouched.

## Architecture and ownership

| Owner | Contract |
| --- | --- |
| `createDevelopmentScene` | Owns the orthographic camera, aiming, scene graph, and snapshot-to-mesh update. Uses CSS canvas coordinates for pointer aim and the same scaled camera bounds for automatic aim. Environment geometry uses its own scene material with the original vertex-color and roughness values. Operator, weapon and idle enemy meshes continue to share a separate actor material. |
| `createSceneRenderer` | Opens one direct WebGL 2 renderer and mounts its canvas after scene preparation. Owns resizing, the device resolution subscription, context events, GPU invalidation, the tracked resource list and final teardown. Draws use the existing antialiased path with DPR capped at 2. When antialiasing is declined or context creation requires a retry without it, the effective DPR cap is 1. |
| `mountGame` and `GameRuntime` | The mount forwards availability and errors. The runtime retains the single frame chain and owns fixed-step simulation, restart and pause. Losing the WebGL context stops updates, and restoring it refreshes the paused view. The player resumes deliberately. Full graphics failure disposes the canvas, inputs and HUD. The production screen returns to setup, announces the error and focuses Start run. |

The graphics configuration contains antialiasing and the DPR limit. Resize combines the CSS width and height with effective DPR and the context's viewport and renderbuffer limits. A DPR-only change also invalidates sizing while paused. Buffer scaling leaves the CSS camera framing and aim calculation independent. A zero-sized host skips drawing until it has a usable size. [Renderer owner](../../src/rendering/sceneRenderer.ts) · [Scene adapter](../../src/rendering/developmentScene.ts) · [Viewport](../../src/rendering/viewport.ts).

`prepareContext` and `releaseContext` bracket the current GPU context. The scene registers reusable geometries, materials and instances once. Releasing a context dispatches their disposal hooks to detach Three.js GPU caches and listeners. The same CPU objects remain available for upload after restoration. Final disposal disconnects observers and context events, clears the resource list, disposes the renderer and relinquishes a live context. Disposing an already-lost or already-disposed scene skips duplicate invalidation. Later context-generated resources such as PMREM maps, render targets and post-processing passes belong at those same preparation and release boundaries. Their owners must detach and dispose each generated allocation before rebuilding it, size context-dependent targets from the effective buffer and keep the direct draw available as fallback. Phase 11B introduces no such allocations. [Three.js WebGL renderer](https://threejs.org/docs/pages/WebGLRenderer.html) · [WebGL context-loss event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event).

## Focused verification

Automated coverage exercises initialization and partial failure, DPR and hardware limits, resize and zero-size handling, context invalidation and failed restoration, both antialiasing fallback cases, complete WebGL 2 denial, and disposal. A scene-level test verifies that the environment material is independent and that a run reset reuses the same scene and camera with consistent CSS aim at DPR 1 and 2. The inherited gameplay, simulation and runtime suites remain intact. [Renderer regression tests](../../tests/unit/sceneRenderer.test.ts).

The final regression run passed typecheck, lint, format check, all 245 unit tests across 25 files, and the production build. The test total includes all 236 inherited cases and nine foundation cases. The temporary final build matched the files exercised by the browser smoke test byte for byte.

The focused production smoke test ran in headless Chrome `159.0.8154.113` on Intel Iris Xe with ANGLE D3D11, driver `32.0.101.5768`. It used the verified V1.0 release archive and a local Phase 11B build. Three paired screenshots used the same Normal campaign wave-one input and 36 controlled frame callbacks at 1280 × 800, DPR 1. The disposable profiles seeded only prerequisite map unlocks. All three screenshot pairs were pixel-identical. WebGL draw-call counters and submitted triangle counts also matched.

| Matched frame or build measure | V1.0 | Phase 11B |
| --- | ---: | ---: |
| Salvage Yard, draws / triangles | 15 / 6,716 | 15 / 6,716 |
| Pumping Station, draws / triangles | 14 / 6,596 | 14 / 6,596 |
| Freight Depot, draws / triangles | 15 / 7,484 | 15 / 7,484 |
| Initial decoded JavaScript | 63,953 B | 63,929 B |
| Deferred decoded gameplay JavaScript | 574,920 B | 576,114 B |
| Median Start run to canvas + two rAF callbacks | 133.7 ms | 118.3 ms |

The startup proxy used five fresh browser contexts per build on a local no-store server, with the order alternated. Samples were 164.9, 105.8, 137.5, 133.7 and 99.1 ms for V1.0 and 131.5, 109.3, 134.9, 118.3 and 114.2 ms for 11B. The headless median delta was −15.4 ms. The browser verified that the gameplay chunk was absent before Play, that cancel retired an in-flight start and that retry reused the resolved chunk. Timing is a short comparative smoke measurement. [Reference method and prior results](09b-performance-optimization.md).

The same browser exercised DPR 2 at 1280 × 800, a paused resize to 900 × 650, a pointer shot that consumed one round, real context loss and restoration through `WEBGL_lose_context`, deliberate resume with the magazine preserved, restart with a replacement canvas and original ammunition, and cleanup to zero canvases and zero pending callbacks. Peak pending game callbacks was one. Injected antialiasing denial started one playable DPR-1 canvas. Injected full WebGL 2 denial left no canvas, HUD or frame callback and returned keyboard focus to Start run with the WebGL alert. The initial probe used a server route that did not serve Vite's absolute asset URLs. Serving the two builds from separate roots resolved the harness error and produced the reported results.

## Limits and handoff

Phase 11B preserves direct-render appearance at the measured snapshots. The developer delegated the manual visual spot-check, and the matched captures and browser run supplied the comparison evidence. No separate manual sign-off, Edge or Firefox session, GPU elapsed query, sustained pacing run or full boss/Endless comparison was performed. The short startup measurement leaves the formal foreground AC first-play and sustained quality gates pending. Vite still reports the inherited large deferred-chunk warning. Later visual phases own higher-occupancy cue review and graphics quality tuning.

Phase 11B introduced no assets or dependencies. Published deployment, gameplay rules, balance, controls, map definitions and progression data are preserved. Phase 11B stays local and uncommitted pending engineering review.

### Exact affected-file inventory

| Status | File |
| --- | --- |
| Added | `src/rendering/sceneRenderer.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Modified | `src/rendering/viewport.ts` |
| Modified | `src/core/mountGame.ts` |
| Modified | `src/ui/production.ts` |
| Added | `tests/unit/sceneRenderer.test.ts` |
| Modified | `docs/brain/04_ARCHITECTURE.md` |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Added | `docs/phase-reports/11b-renderer-graphics-foundation.md` |

**PHASE 11A CLOSED LOCALLY — PHASE 11B GRAPHICS FOUNDATION COMPLETE — READY FOR ENGINEERING REVIEW**
