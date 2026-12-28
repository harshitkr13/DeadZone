# Phase 08B — Reference assets

## Scope and source

Developer-approved references are the Salvage Operator and one loading bay. The current game renders them directly from original TypeScript geometry. Both use vertex colors over one scene-owned rough material. The graphite equipment, oxidized workwear, pale helmet and amber identifiers carry the menu palette into the world. The helmet, shoulder caps and split boots are intended to distinguish facing at the normal camera distance.

The generator builds clipped rectangular sections with tapered ends, flat triangle normals and per-part colors. Rigid parts are combined into position/normal/color arrays at construction. The actor uses five batches (body, two arms and two legs) to retain shoulder and hip pivots. Equipment, neck, visor and helmet are in the rigid body batch. A separate weapon socket holds the original four weapon meshes at local (0, 0.68, 0.38), facing +Z. The root is between the soles and the helmet stripe tops out at about 1.13 units. Snapshot movement and sprint flags drive opposing leg poses using the existing draw callback. The pose resets at rest and on restart. No new simulation clock, texture, loader or dependency.

The bay replaces the receiving crate presentation alone at (-5, -3) on Salvage Yard. Its raised geometry fits the 4 × 2 × 1.5 solid. One batch combines concrete base, green paneling, ribbed deck, corner guards, rubber stops, inset plate and amber markings. Four flat paint strokes extend into the approach. Other obstacles retain their original rendering. A simulation probe stopped the player at (-4, -1.6) and recorded a cover hit at (-4, -2) for zero damage.

## Measurements

| Reference | Geometry batches / draws | Triangles | Attribute array bytes |
| --- | ---: | ---: | ---: |
| Operator without existing weapon | 5 | 1,620 | 174,960 |
| Bay including floor markings | 1 | 1,740 | 187,920 |

These byte totals sum actual position, normal and color arrays. Driver overhead and total GPU memory use were not measured. The operator gains two rigid-part draws against the original body, head and stripe. Consolidating the original receiving crate and two strips saves two draws. Lower triangle count than the provisional operator range was sufficient for the reference. No atlas is allocated.

Chrome at 1280 × 720, early campaign yard, sampled over 60 frames: baseline 43 draws, 568 triangles, 16.66 ms average interval; reference 43 draws, 3,816 triangles, 16.67 ms. Live WebGL program/buffer/texture/VAO object counts changed from 1/20/5/5 to 2/30/5/9. Scene traversal found nine distinct attached geometries and 84 distinct attached materials, including preallocated gameplay meshes.

Native 30-second Freight Depot preview movement samples stayed active with peaks of two enemies and one projectile. Chrome averaged 60.00 FPS, p95 16.8 ms, longest 17.1 ms, 86.02 draws and 2,621.69 triangles/frame. Edge averaged 60.00 FPS, p95 16.8 ms, longest 17.3 ms, 85.92 draws and 2,620.53 triangles/frame. Prior Phase 07 frame-pacing limitations remain open.

Freight Depot Normal wave-nine evasion began with six live actors and peaked at eight, 42 drops and zero simultaneous bolts during the measured intervals. Chrome ran 24.24 s to defeat at 57.44 FPS, p95 16.9 ms and longest 816.8 ms. Edge ran 23.65 s to defeat at 58.52 FPS, p95 16.8 ms and longest 233.3 ms. Compared with the historical 183.5/83.4 ms longest frames, these samples had worse outliers. The samples do not isolate a cause. A separate Chrome firing run reached Freight Depot victory with a peak of eight projectiles, restored WebGL in the final wave and retained matched GPU counts across three restarts.

## Verification and visual evidence

Chrome and Edge exercised four cycles switching Yard, Pumping Station and Freight Depot with the launcher, restarting and checking a single canvas. The retired contexts were lost. Live buffer/program/texture/VAO counts repeated at 26/2/5/8, 35/2/5/10 and 27/2/5/8 respectively. Scene teardown owns all new persistent geometries and the common material. Browser campaign checks covered sprint, aim, reload, victory, nine shops, retry, defeat, fixture-unlocked Endless and deliberate resume after WebGL restoration. A copied external harness used the native option.disabled property to resolve a Playwright disabled-option assertion difference. The repository browser driver is unchanged.

Matched comparison frames are in %TEMP%/deadzone-08b/before and after. They use the same 1280 × 720 camera and input snapshots for weapon, orientation, beside/behind cover and open-floor pose inspection. Enlarged crops are from gameplay pixels. Live sprint and entry telegraph screenshots are separate in the chrome and msedge folders. Comparison sheet: %TEMP%/deadzone-08b/comparison.jpg. Developer visual acceptance of these assets is pending.

All 198 inherited cases and two new asset-contract cases passed. The new tests cover socket alignment, ground pivot, pose reset, geometry ownership and containment of raised bay surfaces. The original lifecycle stress timeout remains scoped to its 1,000-wave test. An initial reset assertion distinguished signed zero; comparing rotation magnitude corrected the test. Final typecheck, lint, format check, test, build, both audits, npm ls, Git whitespace and short status checks exited zero. Both audits found zero vulnerabilities. Gameplay JS is 603,059 bytes; the existing Vite chunk warning remains.

## Affected files

- src/rendering/assets/referenceAssets.ts
- src/rendering/developmentScene.ts
- tests/unit/referenceAssets.test.ts
- docs/phase-reports/08b-reference-assets.md
- docs/ASSET_REGISTRY.md
- docs/AI_ASSISTANCE_LOG.md

Review the operator at normal zoom, each weapon against the pale brim and shoulder outline, the walking gap between the boots, the legibility of the loading plate, and the cover edge during combat. Evaluate these samples before extending the library.

## Final visual and engineering review — 2026-12-07

The helmet stripe, shoulder yoke and split boots distinguish the operator at game zoom. Weapon silhouettes read most clearly in side views. The view from behind the bay leaves only the helmet visible near the wall, consistent with the old cover. The ribbed top, bumpers and front plate distinguish the receiving dock. The entry ring remains visible on the open lane. Matched images show no distracting limb separation. The current leg swing is a reference pose, with no planted-foot solver. Developer acceptance remains pending.

The review compared a temporary archive of 7896dd4 (A) with the unstaged renderer (B), both served locally with the same installed dependencies. The recorded input sequence was generated once through the campaign runtime using a validated unlock fixture for Freight Depot. Each renderer replayed the identical 120-snapshot sequence in order, looping after two seconds of game time. Every row used a fresh page, 1280 × 720 at DPR 1, Normal, Rapid Carbine, 120 warm-up frames and 30 seconds measured using native animation frame timestamps. Chrome ran ABBA per workload and Edge ran BA on wave nine. These are renderer-only samples. Repeated frames exclude simulation, navigation, menus and live input handling.

Chrome 158.0.8127.108 and Edge 158.0.4370.45 used ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x0000A7A0) Direct3D11 vs_5_0 ps_5_0, D3D11). Yard had one Pursuer. Wave nine held eight Pursuers, Rushers and Brutes with zero projectiles. The Freight Depot boss clip had one Overlord and up to three projectiles. Historical mixed workload concurrency differed.

| Browser | Clip | Variant | FPS | p95 ms | Max ms | Draw callback p95 / max ms | Calls/frame | Triangles/frame | Scene creation ms | Long tasks |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| chrome | yard | A | 60.00 | 16.8 | 17.2 | 0.6 / 2.1 | 43.00 | 568.0 | 19.8 | 0 |
| chrome | yard | B | 60.00 | 16.8 | 17.4 | 0.8 / 3.2 | 43.00 | 3816.0 | 22.6 | 0 |
| chrome | yard | B | 60.00 | 16.9 | 17.6 | 1.2 / 2.2 | 43.00 | 3816.0 | 17.7 | 0 |
| chrome | yard | A | 60.00 | 16.9 | 17.5 | 1.0 / 1.7 | 43.00 | 568.0 | 13.1 | 0 |
| chrome | wave | A | 60.00 | 16.8 | 17.1 | 0.9 / 1.5 | 55.66 | 748.6 | 14.7 | 0 |
| chrome | wave | B | 60.00 | 16.8 | 17.1 | 0.9 / 1.5 | 57.66 | 2292.6 | 20.5 | 0 |
| chrome | wave | B | 60.00 | 16.9 | 17.4 | 1.2 / 1.9 | 57.66 | 2292.6 | 19.9 | 0 |
| chrome | wave | A | 60.00 | 16.8 | 17.2 | 1.1 / 2.0 | 55.66 | 748.6 | 20.3 | 0 |
| chrome | boss | A | 60.00 | 16.8 | 17.2 | 1.0 / 2.2 | 141.64 | 1747.7 | 22.9 | 0 |
| chrome | boss | B | 57.80 | 16.9 | 1116.7 | 1.5 / 2.4 | 143.56 | 3290.7 | 25.3 | 0 |
| chrome | boss | B | 60.00 | 16.8 | 17.0 | 1.7 / 2.4 | 143.64 | 3291.7 | 25.2 | 0 |
| chrome | boss | A | 60.00 | 16.8 | 17.1 | 1.5 / 7.2 | 141.64 | 1747.7 | 11.7 | 0 |
| msedge | wave | B | 60.00 | 16.8 | 17.1 | 1.5 / 2.0 | 57.66 | 2292.6 | 28.4 | 0 |
| msedge | wave | A | 60.00 | 16.8 | 17.2 | 1.0 / 1.6 | 55.66 | 748.6 | 13.5 | 0 |

Across timed replays WebGL instrumentation counted zero bufferData calls and zero program creations. Scene construction includes renderer setup. Warm-up excludes first use, including potential shader compilation. The two extra operator draws in Freight Depot agree with the source guard that constructs the dock only for Salvage Yard receiving. The bay saves two draws there. Construction creates temporary section arrays once. Each mounted geometry retains position, normal and color attributes. Pose updates write two existing transforms and a scalar. Shared material and buffers are registered for scene disposal. Byte totals above are array lengths, excluding driver overhead. No new per-frame mesh or material construction was found.

### Live profiling and decision

Separately, Chrome at 1000 × 600 DPR 1 ran Normal Freight Depot wave nine with the Rapid Carbine and identical evasion logic. Both started at 70 health with six enemies, peaked at eight with 42 drops and zero bolts, then ended in defeat. The harness supplied native frame deltas to the game callback, inspected snapshots and timed the following operations. Values are p95 / maximum in milliseconds.

| Renderer | Duration | FPS | Frame interval | Game callback | Simulation step | Route | Render submission | Pose |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 23.62 s | 58.94 | 16.9 / 300.0 | 1.6 / 2.1 | 0.3 / 1.0 | 0.3 / 0.9 | 0.9 / 1.4 | n/a |
| B | 23.65 s | 58.85 | 16.9 / 316.6 | 1.8 / 3.6 | 0.4 / 0.9 | 0.3 / 0.7 | 1.1 / 1.5 | 0.1 / 0.1 |

Each run recorded 1,392 callbacks, 1,400 steps, 480 route calls, a maximum of 705 expansions and at most five updates per callback. One browser long task per run measured 312 and 330 ms respectively. Seven and nine sampled JS heap decreases include harness activity. These counts cannot identify garbage collection pauses. GPU completion, synchronization and browser scheduling were not traced independently. The boss replay's 1,116.7 ms interval occurred in B with a maximum 2.4 ms draw duration and zero reported long tasks. The B repeat peaked at 17.0 ms. The original wave-nine spikes remain unexplained. The live comparison also exhibits stalls in A. These samples show a modest submission overhead and no reproducible material pacing regression attributable to the references. Preserve the outliers for Phase 09 profiling with timestamped CPU, GC, GPU and compositor traces.

The review confirmed the prior geometry counts, byte totals, early WebGL counts and receiving collision probe. Prior resource cycling, WebGL restoration and campaign/Endless evidence still applies. The generator contract tests check rest height, socket, hip reset, geometry registration, shared material and raised bay containment. The inherited 1,000-wave test keeps its 30-second scope. All 200 tests passed in 18 files. Vite emitted 616,206 bytes including HTML. No rendering correction was justified. Only review documentation and Codex attribution were added in this pass.

### Proposed Phase 08C gates

Batch repaired plates and short hazard strips by visible yard section. Share tank collars, paired pipes and caps at Pumping Station. Reuse ribbed roofs, bumpers and pallet slats across Freight Depot. Keep raised decoration inside each solid, preserve lane and warning clearance and avoid merging across distant culling regions. Start with one static draw per dressed cluster, shared paint and no extra texture, using the bay's 1,740 triangles and 187,920 attribute bytes as a comparison point. Recheck matched camera and late-wave costs per map before multiplying the detail. Compare against 43 early yard draws and about 58 wave-nine draws for this replay. These are workload-specific measurements, not universal frame limits.
