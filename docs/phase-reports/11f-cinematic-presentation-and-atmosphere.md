# DeadZone V1.1 Phase 11F — Cinematic presentation and atmosphere

## Phase 11E conditional closure

The developer approved the lighting and combat readability and authorized a single local milestone commit. The engineering review checked the 12-file inventory, shared cubemap attachments, static shadow invalidation, fallback and context recovery. All 22 focused 11E lighting, environment and renderer tests passed. The offline bake reproduced the committed cubemap byte for byte with SHA-256 `3d7caae16edf29964735e41c20633de0f6fa6bec858971e1b1738db18c097387`.

Local commit `a5d28af7cb0ea52a8e3fb13c7f06ea2ec02f6a91` (`feat: add procedural image-based lighting and cached soft shadows`) matches reviewed tree `ae1f01cb52ce7533301913c6e5a0cada16e46c94`. Its parent is Phase 11D commit `ac24ae9630d2c5bec4c8c6c769dee529c62a9679`. Local main and the remote V1.0 release tag resolve to baseline `39a07ab5388f58e897237804975c0bccbbc4efcf`.

Phase 11E's recorded battery startup overage of +67.8 to +70.7 ms exceeds the single cumulative +50 ms ceiling. The developer deferred foreground AC verification to 11H for engineering progression. Release acceptance remains open. [Phase 11E evidence](11e-image-based-lighting-and-soft-shadows.md) · [Phase 11H acceptance matrix](11a-graphics-architecture-and-visual-direction.md#phase-11h-acceptance-matrix).

## Presentation design

| Map | Treatment |
| --- | --- |
| Salvage Yard | Amber highlight grading and dusty, warm distance haze. A small halo follows the original receiving-bay indicator. |
| Pumping Station | Cool, blue-green haze and controlled highlights around the pressure tanks. Soft teal equipment indicators and two feathered stationary shafts frame existing machinery. |
| Freight Depot | Slate distance haze and warm loading accents. Two freight-door indicators use a narrow amber glow. |

The environment material shader applies the pinned Three.js ACES filmic operator, blends 56% of its output into the existing linear lighting, and gently grades highlights. Camera-space depth drives a static haze ramp with maximum blend of 22% in the Yard, 24% in the Station and 17% in the Depot. The effect precedes the existing display-color conversion. The treatment touches only visual environment materials. Actors, weapons, projectiles, pickups, warnings and the DOM HUD continue through their existing rendering paths. [Atmosphere and accents](../../src/rendering/cinematicAtmosphere.ts) · [Three.js renderer reference](https://threejs.org/docs/pages/WebGLRenderer.html).

Selective bloom uses an analytic Gaussian-shaped halo around fixed, authored emissive lenses. It uses depth-tested local quads, so gameplay flashes and warning colors cannot become bloom emitters. The Station shafts are feathered additive quads positioned around machinery. Their static ramps approximate crepuscular rays with no ray marching or volumetric lighting simulation. Reduced Motion disables the accent group and preserves the static grade, haze and established gameplay cues. Grade-only and full direct presentation are available through the scene feature configuration. Settings and preset selection belong to Phase 11G.

## Renderer ownership

The renderer prepares lighting first so the cinema stage can extend the active apron material's PCF shader. The cinema stage temporarily installs the grade hooks and owns one shared indexed plane and at most two transparent shader materials per context. A context release removes the accent group, disposes the plane and shaders and reverts the material hooks before the lighting stage releases its resources. Restoration repeats the same sequence on the existing canvas. The renderer still requires deliberate resume. A failed presentation setup releases partial state and continues with the 11E presentation. An actual non-antialiased context follows the existing lightweight direct path. Existing camera and CSS/DPR sizing apply to all passes.

The camera draws grade, fog and localized accents with zero extra textures, offscreen render targets or full-screen passes. The plane uploads 140 bytes for position, normal, UV and index data. The decorative meshes have no shadow contribution, collision or simulation ownership. Only Pumping Station creates a shaft material. The accent configuration can skip both decorative paths without modifying gameplay.

## Matched visual comparison

- [All three maps, Phase 11E and Phase 11F](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11f/11f-before-and-after.png>).
- [Warden, Overlord, crowded combat and reduced motion](<C:/Users/harsh/.codex/visualizations/2026/12/31/01a2cc99-9229-7d02-8e5b-7de005f487a9/phase-11f/11f-combat-readability.png>).

The comparison uses the production Wave 1 opening at 1280 × 800 and DPR 1, with the same camera, input and fixed callbacks. The combat sheet uses the same renderer fixture and actor/projectile occupancy with the 11F treatment off and on. Its reduced-motion row uses the same CSS viewport at DPR 2.

The developer approved the cinematic presentation and combat readability after reviewing both comparison sheets.

## Performance and verification

### Short battery comparison

Chrome 159.0.8154.113, Intel Iris Xe, ANGLE D3D11 driver 32.0.101.5768, 1280 × 800 and DPR 1. Windows reported discharging battery power before and after the production runs. One native Wave 1 sample per map and build used 2.5 seconds of warm-up and 2.3 seconds of sampling. Each sample recorded 136–137 native frame intervals and 17 valid asynchronous GPU queries with zero disjoint discards. Endpoint health was 100 throughout. No intervals exceeded 33.3 ms. GPU elapsed time excludes browser composition and display.

| Map | Draws / triangles, 11E → 11F | Frame p95 / p99, ms, V1.0 → 11E → 11F | GPU p95, ms, V1.0 → 11E → 11F | 11F CPU callback p95 |
| --- | --- | --- | --- | ---: |
| Salvage Yard | 15 / 7,244 → 16 / 7,246 | 17.0 / 17.1 → 16.8 / 16.9 → 16.8 / 17.0 | 5.93 → 4.81 → 5.82 | 2.30 ms |
| Pumping Station | 13 / 7,540 → 19 / 7,552 | 17.1 / 17.2 → 17.0 / 17.2 → 16.8 / 16.9 | 5.46 → 6.58 → 8.20 | 3.20 ms |
| Freight Depot | 15 / 7,820 → 17 / 7,824 | 16.9 / 17.0 → 17.1 / 17.4 → 17.1 / 17.2 | 5.53 → 6.19 → 8.45 | 3.20 ms |

At the fixed comparison frame every map retained 12 live textures and 995,019 bytes of estimated uploaded texture storage, including 524,288 bytes for the Phase 11E shadow target's color and depth. The largest observed texture-plus-buffer estimate was 1,995,599 bytes (1.90 MiB) in Freight Depot. The estimates exclude the default framebuffer and driver memory. The 20/22 ms frame-delivery, Enhanced opening-wave GPU and sampled resource targets held. Station and Depot exceeded the 8 ms Balanced GPU target with the full trial enabled. The phase branch enables the full trial for review, and it remains an Enhanced candidate for later opt-in. Balanced remains unqualified. [Phase 11A budgets](11a-graphics-architecture-and-visual-direction.md).

Short renderer-only replays isolated the 11E path, 11F grade plus fog, and the full 11F treatment. The Warden replay measured GPU p95 at 5.56 / 6.07 / 5.87 ms, and the Overlord replay with 64 bolts measured 5.09 / 5.91 / 5.56 ms in the same order. Each condition recorded 21 valid asynchronous GPU queries with zero discards. The one short sample per mode establishes a bounded matched snapshot cost. Differences between grade-only and full mode are within the observed variability and do not establish a speedup.

### First play

Three alternating no-store contexts per map and build measured Start run to canvas mount plus two native animation frames. The same local verified V1.0 artifact was used throughout. The gameplay module was deferred until Play.

| Map | V1.0 median | 11E median | 11F median | 11F vs. 11E | 11F vs. V1.0 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Salvage Yard | 188.7 ms | 266.5 ms | 293.2 ms | +26.7 ms | +104.5 ms |
| Pumping Station | 193.7 ms | 289.1 ms | 289.9 ms | +0.8 ms | +96.2 ms |
| Freight Depot | 195.1 ms | 294.0 ms | 270.0 ms | −24.0 ms | +74.9 ms |

All three battery medians exceeded the cumulative +50 ms gate. The per-map differences against 11E are sensitive to cold shader, process and scheduling variation in this short run. The 11H release comparison still requires five starts per condition under foreground AC and independent first-input verification. The deferred gameplay chunk is 163.20 kB gzip, about 1.65 kB above 11E and 14.84 kB above V1.0. The existing Vite large-chunk advisory remains.

### Lifecycle

The production Station run resized to 900 × 650 while paused. The same canvas recovered from forced WebGL context loss and rebuilt three grade programs, two accent programs, the cubemap and the two shadow textures. The cached shadow pass ran six draws at first use and six more at restoration, with zero repeats on movement or resize. Resume stayed disabled while the context was lost. After deliberate resume a pointer shot consumed one round. Restart rebuilt a single set. Returning to title left zero gameplay canvases and pending gameplay callbacks, and dropped all tracked grade, accent, cubemap and shadow resources. Forced antialiasing failure exercised direct presentation and capped the DPR at 1. A separate production run at DPR 2 and Reduced Motion kept the grade active with zero accent draws.

### Regression suite

Typecheck, lint, formatting and production build passed. The final Vitest suite passed all 271 tests across 29 files. All 263 inherited cases remain. Eight additional cases cover per-map shader scope and accent limits, reduced-motion gating, resource disposal and restoration, grade-only and direct modes, renderer preparation order and partial presentation failure.

## Review and exact Phase 11F inventory

The developer confirmed visual approval. The engineering closure reviewed the nine-file inventory, shader scope and color conversion, ownership ordering, direct fallback, accessibility and context restoration. The gameplay simulation, world definitions and warning geometry remain outside the cinematic stage. Twenty-seven focused renderer, lighting and atmosphere tests passed. The Phase 11H acceptance matrix retains the Balanced GPU qualification, cumulative startup overage and sustained foreground AC and browser verification.

| Status | Path |
| --- | --- |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Modified | `docs/ASSET_REGISTRY.md` |
| Modified | `docs/phase-reports/11a-graphics-architecture-and-visual-direction.md` |
| Added | `docs/phase-reports/11f-cinematic-presentation-and-atmosphere.md` |
| Added | `src/rendering/cinematicAtmosphere.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Modified | `src/rendering/sceneRenderer.ts` |
| Added | `tests/unit/cinematicAtmosphere.test.ts` |
| Modified | `tests/unit/sceneRenderer.test.ts` |

**PHASE 11F CLOSED LOCALLY — BALANCED GPU AND STARTUP QUALIFICATION REMAIN OPEN**
