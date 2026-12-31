# DeadZone V1.1 Phase 11D — Industrial environment graphics upgrade

## Phase 11C closure

The developer accepted the receiving-bay reference after reviewing its matched images. Engineering review checked the exact nine-file inventory, compact atlas dimensions, sRGB and linear channel assignments, shared response binding, static indicator mask, UV bounds and geometry preservation. Materials, geometry and textures are registered once per scene. Context loss invalidates GPU resources, restoration reuses CPU pixels, and disposal retires each context's allocations. The original environment-builder path remains available and the existing WebGL 2 error and antialiasing fallback are unchanged. The focused review passed 20 tests across four files. The prior 251-test suite and context-recovery evidence applied to the same reviewed tree.

The authorized local commit is `1f47863ac09351725c332b6fe216dd29f93066bd` (`feat: establish original procedural PBR environment materials`). The reviewed tree is `e2c93b5f9eab549ce34b51652e44c321d64ec39a`, with Phase 11B commit `0409436b3736fe0102d1205befe1364bf78710e7` as its parent. The V1.0 merge commit remains `39a07ab5388f58e897237804975c0bccbbc4efcf`. [Phase 11C reference and verification](11c-pbr-material-reference-trial.md).

## Environment treatments

| Map | Material and geometry changes |
| --- | --- |
| Salvage Yard | Warm worn concrete across the apron. Weathered and repaired cargo steel, reinforced loading barriers, guards and fasteners. Existing floor strips use subdued safety paint. The receiving-bay reference retains its finish assignments and geometry. |
| Pumping Station | Blue-green painted pressure vessels, steel collars, molded pipe elbows, valve caps and service plates. A cooler concrete tint and shallow surface variation suggest dampness through the material. The two pressure tanks use one repeated module. |
| Freight Depot | Ribbed cargo shells, faded freight doors and end markings, weathered pallets, rubber dock bumpers and dark metallic lane rails. The long alignments and exits remain easy to read at the gameplay camera. |

All changes derive from existing `MapDefinition` solids and existing ground surfaces. New raised parts stay within the original cover envelopes. Map data, colliders, navigation, wave logic, combat cues, camera, lights and actors are at the inherited baseline. The markup and trigger positions of warning rings, HUD warnings and cover cues are independent of environment materials. [Implementation](../../src/rendering/assets/industrialEnvironment.ts) · [Provenance](../ASSET_REGISTRY.md).

## Sharing and ownership

The renderer generates the approved compact atlas set once per scene. All three maps reuse the 256 × 128 sRGB base color, 256 × 128 linear RGBA8 occlusion/roughness/metalness data, 256 × 128 linear R8 bump height, and 128 × 64 sRGB indicator texture. The apron finish uses the spare eighth tile, so the texture count and atlas memory remain four textures and 436,911 bytes including mip levels. The Yard has one extra material variant to retain the original receiving-bay finish. Both variants share the same texture objects. The linear tint applies the authored map palette through the swatches. The approved status strip remains the only emissive surface in the atlas.

Unique cover continues to use a baked mesh per solid, plus a ground batch. The Station's two matching tank envelopes use one `InstancedMesh` with a shared geometry and material, explicit instance bounds and a solid-ID mapping. More distant docks, pallets and containers keep per-solid culling. Guards, fasteners, valves and elbows are baked where they are visible at gameplay scale. The scene owns geometry, materials, textures and the tank instance buffer through context restore or teardown. Read-only geometry and instance transforms are generated on mount. No new per-frame material or geometry work is required. [Procedural atlas](../../src/rendering/assets/bayMaterials.ts) · [Instanced meshes](https://threejs.org/docs/pages/InstancedMesh.html).

## Visual review

`11d-before-and-after.png` compares the committed Phase 11C build with Phase 11D. The six production images use the normal orthographic gameplay camera at 1280 × 800 and DPR 1. They match the Normal wave-one snapshot after 36 controlled callbacks, with the same mouse aim, anchor, HUD and entry warning. Disposable Chrome profiles seed only prerequisite map unlocks. The sheet also includes renderer-only snapshots of the Warden shockwave, Overlord radial warning and a crowded Yard. The crowded fixture contains all 24 Endless enemy slots, all 24 pickup slots and 64 projectiles. The Overlord fixture shows 64 projectile slots alongside the radial cue. The replay resets the renderer and reuses projectile slots with new IDs and opposite owners. These are fixed renderer inputs for cue review. No claim of a completed live campaign or boss clear is based on them.

The developer reviewed the sheet and selected **Approve the three map visuals**. This records visual acceptance. A Phase 11D commit remains a separate authorized action after engineering review.

## Matched Iris Xe measurements

Chrome `159.0.8154.113` used Intel Iris Xe with ANGLE D3D11, driver `32.0.101.5768`. Frame delivery and GPU timings use the two three-second headless gameplay samples per build and map after five seconds of warm-up. The timing order alternated. Each pair of samples yielded 358 frame intervals and 44 valid asynchronous `EXT_disjoint_timer_query_webgl2` measurements per build and map, with zero dropped queries. CPU callback time includes simulation and submission. GPU time is elapsed WebGL work and excludes browser compositing. Draw counts, triangles and allocation estimates below are from the same fixed snapshots as the images. All pairs are Phase 11C → Phase 11D.

| Map | Draws / triangles | Live textures / estimated bytes | Submitted buffer bytes | Frame p95 / p99, ms | CPU callback p95, ms | GPU p95, ms |
| --- | --- | --- | ---: | --- | --- | --- |
| Salvage Yard | 15 / 6,716 → 15 / 7,244 | 9 / 437,971 → 9 / 437,971 | 761,480 → 903,752 | 17.0 / 17.3 → 16.9 / 17.1 | 1.8 → 1.8 | 4.37 → 4.54 |
| Pumping Station | 14 / 6,596 → 13 / 7,540 | 5 / 1,060 → 9 / 437,971 | 706,696 → 869,496 | 16.9 / 17.0 → 17.1 / 17.3 | 1.9 → 1.9 | 3.81 → 4.94 |
| Freight Depot | 15 / 7,484 → 15 / 7,820 | 5 / 1,060 → 9 / 437,971 | 802,728 → 979,848 | 16.8 / 17.0 → 17.0 / 17.1 | 1.6 → 1.7 | 3.51 → 4.43 |

At the captured states, the largest summed texture-and-buffer estimate is 1,417,819 bytes, or 1.35 MiB. It includes uploaded textures with their mip levels and geometry and instance-buffer storage. The estimate excludes driver allocations and the default framebuffer. In the same-frame Station comparison, replacing the instanced tank bank with the identical geometry, material and transforms as two individual meshes changed environment draws from 5 to 6. Both paths submitted 5,588 triangles. The actual gameplay capture also dropped one Station draw. This is the measured reason to keep instancing for that module.

All timed windows stayed below 33.3 ms per interval, with zero above 50, 100 or 250 ms. The Yard and Station had equal sampled endpoint health across both builds. One Depot run ended the short window at 85 health and the other three at 100. Treat Depot timing as a comparable early encounter sample with variable enemy timing. The fixed Depot snapshot controls gameplay state for the visual and draw-count comparison. The sampled geometry, GPU, CPU callback and delivery values are inside the corresponding Phase 11A targets. Full tier, peak resource memory, sustained and cross-browser gates remain pending. [Phase 11A budgets](11a-graphics-architecture-and-visual-direction.md#proposed-iris-xe-rendering-budgets).

### Cumulative startup versus V1.0

The startup proxy used five fresh no-store browser contexts for each map and build, rotating the three build orders. It measures the Start run click to canvas mount plus two native rAF callbacks. The browser observed no gameplay chunk request before Play intent. Deltas are calculated directly from the local verified V1.0 archive, with Phase 11C present for comparison.

| Map | V1.0 median | Phase 11C median | Phase 11D median | Cumulative delta |
| --- | ---: | ---: | ---: | ---: |
| Salvage Yard | 87.1 ms | 104.7 ms | 113.6 ms | +26.5 ms |
| Pumping Station | 88.4 ms | 87.4 ms | 116.7 ms | +28.3 ms |
| Freight Depot | 93.3 ms | 98.0 ms | 116.3 ms | +23.0 ms |

All three cumulative medians are within the single +50 ms headless comparison target. Initial decoded JavaScript remains 63,929 bytes, 24 below the 63,953-byte V1.0 baseline. The deferred gameplay chunk is 583.27 kB decoded and 151.76 kB gzip, roughly 3.40 kB gzip above V1.0. Atlases are generated from code with no added runtime asset requests. Vite still reports the inherited deferred-chunk size warning. Formal foreground AC timing and the release measurement matrix are outside the short trial.

## Verification and handoff

Typecheck, lint, formatting, all 254 unit tests across 27 files, and the production build passed. All 251 inherited cases remain. Three new map cases exercise shared texture ownership and packed channels, UV bounds, existing solid envelopes, tank transforms and frustum bounds, scene registration and one disposal per resource. The first focused run found that 11D had changed the inherited environment scalar roughness of 0.86. The final environment variant retains that scalar and multiplies it by the mapped roughness. The inherited test remains unchanged and passes. The browser observed four atlas allocations on each upgraded map, explicit deletion at title, and zero remaining canvases. A separate Station context-loss smoke test kept the original canvas and no pending callback through recovery until deliberate resume. The restored view drew 13 calls and 7,540 triangles with four atlas textures. Restart replaced the canvas with the same texture count. Title returned to zero canvases, callbacks and atlas allocations. V1.0 production, `main`, the release tag, gameplay data, dependencies and public asset credits were preserved.

The current evidence covers one hardware/browser configuration, warm short runs, matched early gameplay and renderer-only combat stress figures. Edge, Firefox, uninterrupted foreground AC sessions, high-DPR timing and sustained live peak occupancy remain open. Phase 11D remains local and uncommitted. Phase 11E requires separate authorization.

### Exact affected-file inventory

| Status | File |
| --- | --- |
| Modified | `src/rendering/assets/bayMaterials.ts` |
| Modified | `src/rendering/assets/industrialEnvironment.ts` |
| Modified | `src/rendering/assets/referenceAssets.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Added | `tests/unit/industrialGraphics.test.ts` |
| Modified | `docs/ASSET_REGISTRY.md` |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Added | `docs/phase-reports/11d-industrial-environment-graphics-upgrade.md` |

**PHASE 11C CLOSED LOCALLY — PHASE 11D ENVIRONMENT GRAPHICS COMPLETE — READY FOR VISUAL AND ENGINEERING REVIEW**
