# DeadZone V1.1 Phase 11C — PBR material reference trial

## Phase 11B closure

Reviewed the nine-file change against the Phase 11A renderer contract. The rendering owner controls the canvas, resize observers and device resolution subscription. One CSS projection is independent of DPR and buffer limits. Partial setup failure releases registered resources. The context-loss lifecycle invalidates each resource once per lost allocation and rebuilds GPU state before allowing deliberate resume. Fallback retries an unavailable antialiased context and leaves an accessible setup alert if WebGL 2 is unavailable. `GameRuntime` retains the frame chain and simulation. All nine focused renderer tests passed on the reviewed files. The previous all-245 regression and production smoke evidence covers that same change. The closure reused the previous pixel and browser evidence.

Exactly one authorized local commit was made, `0409436b3736fe0102d1205befe1364bf78710e7` (`refactor: establish extensible graphics renderer foundation`). Its reviewed tree was `35edb9e36ae12b62c7cbae90602239afb1d5ee34`. Its parent is Phase 11A commit `ce678160ce52d32352f5ce81fdac2dab54db2628`. V1.0 remains at `39a07ab5388f58e897237804975c0bccbbc4efcf`. [Phase 11B evidence](11b-renderer-graphics-foundation.md) · [Approved Phase 11A plan](11a-graphics-architecture-and-visual-direction.md).

## Material reference and implementation

Only the existing Salvage Yard `receiving` cluster and its four existing ground marks use the material trial. Its main housing, roof ribs, dock bumpers and marks keep their original positions, normals, triangle order, vertex colors and authoritative cover dimensions. The adjacent receiving stack, rest of the Yard, Pumping Station, Freight Depot, actors and warnings use their existing materials. The material trial leaves map data, camera, lights, combat and progression at the Phase 11B baseline.

| Surface | Application and response |
| --- | --- |
| Weathered painted steel | Muted green housing and service covers. Broad paint wear and restrained vertical streaks, mostly matte dielectric response. |
| Exposed and oxidized steel | Roof ribs, corner posts and the central service plate. Cleaner metal and gradual oxidation vary roughness and suppress metallic response where the finish is oxidized. |
| Industrial concrete | Original plinth. Damp variation, aggregate-scale bump and mild ambient occlusion at lower recesses. |
| Ribbed cargo finish | Existing roof deck and ribs. The deck's pressed finish uses a shallow height pattern and cavity darkening. The ribs retain the original geometry and use the steel finish. |
| Worn rubber and dock surfaces | Front bumpers and service-plate surround. Matte dark rubber with shallow tread and warm abrasion. |
| Faded safety markings | Existing amber bars and the four stripes on the apron edge. Wear reduces saturation and breaks up the paint while keeping it quieter than combat cues. |
| Status strip | The center of the three existing front strips gets low-intensity static amber emission. The other atlas tiles have zero emissive mask. |

The receiving-bay batch adds padded planar UVs selected by face normal and part bounds. One shared `MeshStandardMaterial` selects the swatches through atlas UVs. The base-color atlas and indicator mask are sRGB. The linear response atlas uses red for ambient occlusion, green for roughness and blue for metalness. The renderer uses a linear red-channel height map for small bump detail. The original untextured batch remains available through the environment builder. [Procedural sources](../../src/rendering/assets/bayMaterials.ts) · [Geometry and UV assignment](../../src/rendering/assets/referenceAssets.ts) · [Three.js material channels](https://threejs.org/docs/pages/MeshStandardMaterial.html).

| Scene-owned texture | Dimensions and WebGL format | Estimated bytes with mipmaps |
| --- | --- | ---: |
| `receiving-bay/base-color` | 256 × 128, sRGB RGBA8 | 174,764 |
| `receiving-bay/occlusion-roughness-metalness` | 256 × 128, linear RGBA8 | 174,764 |
| `receiving-bay/height` | 256 × 128, linear R8 | 43,691 |
| `receiving-bay/indicator-mask` | 128 × 64, sRGB RGBA8 | 43,692 |
| Total | Four textures | 436,911 (0.417 MiB) |

The base-level CPU pixel arrays total 327,680 bytes. The UV attribute adds 41,760 bytes to the geometry. The generator runs once per Yard scene, with no per-frame texture or geometry generation. Three.js reuses the same response texture for its three material inputs and the same atlas textures across all parts. The scene's resource list owns the four textures, material and mesh geometry. Reset in place keeps their identity. Context loss releases GPU allocations and the restored scene uploads the retained CPU data. A production restart or map exit disposes the old scene and its resources. The estimate covers the new maps and their mip levels. It excludes driver allocations, the frame buffer and inherited textures. [Asset provenance](../ASSET_REGISTRY.md) · [Three.js data textures](https://threejs.org/docs/pages/DataTexture.html).

## Visual comparison and developer approval

The two gameplay images were captured from production builds on the same Chrome browser and Iris Xe backend, at 1280 × 800 and DPR 1. Both show the first Normal campaign wave after 36 controlled frame callbacks, with the player, aim point, camera, HUD and entry warning matched. Of the 1,024,000 pixels, 26,373 changed. Their inclusive bounds were x 451–673 and y 102–287, confined to the receiving bay and its marks. Everything outside that area, including the actor and enemy-entry cues, matched pixel for pixel.

The closer 1120 × 700 inspection renders use the same receiving geometry, procedural sources and Yard key and fill lights, with a review-only camera. The roof pair isolates the rib and steel changes. The front view shows the painted housing, concrete, rubber and three status strips. The review images are outside the repository.

| View | Evidence files |
| --- | --- |
| Matched gameplay before and after | `phase-11c/final/11b-gameplay.png` · `phase-11c/final/11c-gameplay.png` |
| Matched roof inspection before and after | `phase-11c/final/11b-inspection-roof.png` · `phase-11c/final/11c-inspection-roof.png` |
| Front material inspection | `phase-11c/final/11c-inspection-front.png` |

The developer reviewed the gameplay pair and front detail and selected **Approve the receiving-bay reference**. The approval covers the material direction. The final samples above use the smaller atlas described below, with the approved geometry, palette and finish assignments. Phase 11D still requires explicit authorization before changing further assets or maps.

## First-play comparison

The first 512 × 256 atlas build met the sampled frame and GPU targets but added 74.9 ms to the median Start run proxy, above the provisional +50 ms allowance. Caching the noise lattice at the same resolution did not materially reduce that measured delay. The final 256 × 128 atlases reduce generated texel work and allocation while retaining the finish at gameplay scale. The first-play proxy used five fresh browser contexts per build with alternating order on the same local no-store server. It measured Start run click to canvas mount plus two animation frames. No gameplay chunk was requested before Play intent in those samples.

| Startup measure | Phase 11B | Phase 11C |
| --- | ---: | ---: |
| Initial decoded JavaScript | 63,929 B | 63,929 B |
| Deferred decoded gameplay JavaScript | 576,114 B | 580,061 B |
| Median Start run proxy | 116.9 ms | 151.2 ms |
| Start run proxy samples, ms | 129.3, 116.9, 118.3, 104.8, 114.9 | 189.1, 169.6, 142.2, 149.4, 151.2 |

The final +34.3 ms median meets the short matched comparison target. The sampled timing uses headless Chrome on the local Iris Xe backend. The formal foreground AC and full-tier release gates remain open.

## Rendering, gameplay and lifecycle checks

The compact build was compared with 11B in Chrome `159.0.8154.113`, Windows Intel Iris Xe with ANGLE D3D11, driver `32.0.101.5768`. Each build ran three four-second gameplay samples after a five-second warm-up at 1280 × 800 and DPR 1. The order alternated. Both builds reached the same sampled wave state and 55 health at the end of every timing window. Native animation-frame timestamps measure delivery. CPU time covers the gameplay callback, and asynchronous `EXT_disjoint_timer_query_webgl2` samples measure the submitted WebGL work. There were 90 valid GPU queries per build, no disjoint discards and at most one query pending at a time.

| Metric | Phase 11B | Phase 11C |
| --- | ---: | ---: |
| Matched gameplay draw calls / triangles | 15 / 6,716 | 15 / 6,716 |
| Live WebGL textures in a fresh sampled context, including renderer defaults | 5 | 9 |
| Receiving-bay texture memory, including mipmaps | 0 B | 436,911 B |
| Native frames sampled | 717 | 717 |
| Native frame median / p95 / p99, ms | 16.7 / 16.9 / 17.0 | 16.7 / 16.9 / 17.0 |
| Native intervals above 33.3 / 50 / 100 / 250 ms | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Gameplay CPU callback p95, ms | 2.3 | 2.3 |
| WebGL GPU elapsed p95, ms | 3.72 | 3.84 |

The sampled draw, triangle, frame-interval, callback and GPU figures fit the Phase 11A provisional targets for the measured load. The GPU timer leaves compositor and display work outside its scope. Separate matched gameplay captures and a pointer shot verified the output and the normal input path.

The browser recorded three production restarts in each build. Every fresh 11C context uploaded exactly four bay textures of the documented sizes. Each retired context explicitly deleted the four atlas allocations, and the replacement returned to the same allocation count. In 11C the browser then exercised `WEBGL_lose_context`, checked that no game callback remained pending before deliberate resume, and observed the same four atlas allocations after restoration. Returning to title left no canvas, gameplay callback or atlas texture. The raw observer retained references to invalid default WebGL handles across forced loss, so the fresh-context texture counts and explicit atlas deletions are separate evidence. The probe makes no claim about driver-wide memory retention.

The full regression run passed 251 tests across 26 files, preserving all 245 inherited tests and adding six material cases. Lint, formatting and the build passed. Typecheck initially flagged a nullable texture-data field in a new test. An explicit byte-array assertion resolved it. The repeated typecheck and targeted five-case material suite and lint passed. All 11 files from the final build matched the browser-tested output byte for byte.

## Scope and handoff

The comparison covers the Yard receiving cluster at the reference viewport and early-wave load. It leaves performance at late-wave, boss and higher-DPR loads pending. The existing Vite deferred-chunk warning remains. Edge and Firefox, the sustained foreground AC runs, the complete tier matrix and cool-map lighting have their own later verification gates. No external asset acquisition, dependency installation, deployment or Git publication occurred. Phase 11C remains local and uncommitted for engineering review. The developer's approval of the material direction is recorded above. Further implementation and any Phase 11C Git operation require separate authorization.

### Exact affected-file inventory

| Status | File |
| --- | --- |
| Added | `src/rendering/assets/bayMaterials.ts` |
| Modified | `src/rendering/assets/referenceAssets.ts` |
| Modified | `src/rendering/assets/industrialEnvironment.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Added | `tests/unit/bayMaterials.test.ts` |
| Modified | `tests/unit/sceneRenderer.test.ts` |
| Modified | `docs/ASSET_REGISTRY.md` |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Added | `docs/phase-reports/11c-pbr-material-reference-trial.md` |

**PHASE 11B CLOSED LOCALLY — PHASE 11C PBR REFERENCE COMPLETE — READY FOR VISUAL AND ENGINEERING REVIEW**
