# DeadZone V1.1 Phase 11E — Image-based lighting and soft shadows

## Phase 11D closure

The developer confirmed the three map visuals. The engineering review checked the eight-file inventory, one owned atlas per map, the Yard material variant's sharing, Station pressure-tank instance bounds and ownership, and the original solid envelopes and gameplay definitions. The prior Station recovery and teardown observations and the 254-test regression suite apply to the reviewed tree. Twenty-one focused tests passed. The previously completed comparison and wider profiling were reused.

The authorized local commit is `ac24ae9630d2c5bec4c8c6c769dee529c62a9679` (`feat: enhance industrial environments with PBR materials and instancing`). It matches reviewed tree `b7cc64e306cbd055545f9fb9eaa7a5386504295d` and has Phase 11C commit `1f47863ac09351725c332b6fe216dd29f93066bd` as its parent. The V1.0 baseline remains `39a07ab5388f58e897237804975c0bccbbc4efcf`. [Phase 11D evidence](11d-industrial-environment-graphics-upgrade.md).

## Lighting design

| Map | Treatment |
| --- | --- |
| Salvage Yard | Warm directional key, neutral fill, and the strongest static shadows of the three maps. Reflected skylight brings out the receiving-bay repair panels and exposed metal. |
| Pumping Station | Cooler key and fill, rotated reflection lobes, and lower shadow strength to keep tank, pipe and warning contours distinct. |
| Freight Depot | Neutral slate fill and a warmer key and reflected lobe on loading steel. Cropped cover at the ends of the firing lanes retains visible ground contact. |

The radiance generator places a cool overhead emitter and a warm bounce lobe over a low neutral sky. The pinned Three.js PMREM filter processes the original 128 × 64 half-float source during the local bake. Six output faces with face sizes 32, 16, 8, 4, 2 and 1 are stored as 24,570 linear RGB bytes, with capture handedness converted for an uploaded cubemap. Runtime restores the linear intensity scale and uploads one 32,760-byte RGBA8 mip chain. Existing roughness and metallic inputs sample that texture. It lights environment cover materials and leaves the DOM, explicit warning geometry and combat effects independent of IBL. Origin, parameters and regeneration instructions are kept with the source. [Radiance generator](../../src/rendering/assets/industrialRadianceSource.ts) · [Offline bake](../../scripts/bake-industrial-radiance.mjs) · [PMREM documentation](https://threejs.org/docs/pages/PMREMGenerator.html).

Only static cover casts into one 256 × 256 directional map. The shadow camera covers the existing arena and has fixed axes and depth range, so camera movement, actor movement, pause and resize need no new shadow render. The floor receives the filtered result. Its separate material specializes the pinned PCF comparison to one hardware-filtered lookup, skips bump on the large floor and uses direct fill. The original actor and enemy contact disks remain. The shadow pass runs once per context, including after recovery. The sampled forward pass adds no draw call. [Lighting and filtering](../../src/rendering/industrialLighting.ts) · [Three.js shadow lifecycle](https://threejs.org/docs/pages/LightShadow.html).

The renderer's context hook prepares the lighting before scene compilation and releases it before normal scene disposal. It detaches the shared cubemap from all materials, disposes it and disposes and clears the shadow target. Restoration uploads a new cubemap and marks exactly one new shadow pass. The original direct profile remains the fallback when starting without antialiasing. Unsupported feature limits or a failed texture upload leave the supported direct portions active. IBL and shadows can be enabled independently at the scene boundary. There is no settings migration. [Renderer context hooks](../../src/rendering/sceneRenderer.ts).

## Candidate selection

The runtime PMREM experiment included prefiltering and temporary half-float framebuffers in the first-play path. A short exploratory Yard check showed a cumulative startup increase above the +50 ms allowance, with contention also affecting 11D in that series. The local bake removed the runtime generation and scratch targets. A 512-square stock PCF candidate then exceeded the 8 ms Balanced GPU target in measured Station and Depot runs. The fixed 256-square map, hardware-filtered apron and cover-only IBL are the reduced-cost candidate. No experimental runtime paths are shipped. [Approved budgets](11a-graphics-architecture-and-visual-direction.md#proposed-iris-xe-rendering-budgets).

The Yard's approved receiving finish now uses white vertex tints in the shared industrial build so it can share the same shader variant as the other cover. Its atlas channels and original material factors remain intact. The standalone original and receiving-bay-only paths keep their inherited vertex colors. The pinned shader is minified in the Three.js distribution, so the apron specialization matches the PCF code and falls back to the stock filter if the expected code is unavailable. The focused tests verify the specialization in the installed renderer package.

## Visual comparison and acceptance

The matched `11e-before-and-after.png` sheet uses the committed 11D build and the final local 11E build. All six captures show the same Normal campaign wave-one input, pointer, orthographic camera and entry cue after 36 controlled callback steps at 1280 × 800 and DPR 1. The disposable profile seeds only the prerequisite map unlocks. The companion `11e-cues-and-camera-limits.png` sheet pairs the direct profile with both lighting features for the Warden shockwave, Overlord radial windup with 64 bolts and one camera-limit view per map. The companion uses fixed renderer snapshots, so it isolates the warning display from live encounter behavior. The developer selected **Approve the lighting and combat readability** after reviewing the comparison links.

## Rendering and ownership checks

| Map | V1.0 steady draws / triangles | Phase 11D | Phase 11E |
| --- | ---: | ---: | ---: |
| Salvage Yard | 15 / 6,716 | 15 / 7,244 | 15 / 7,244 |
| Pumping Station | 14 / 6,596 | 13 / 7,540 | 13 / 7,540 |
| Freight Depot | 15 / 7,484 | 15 / 7,820 | 15 / 7,820 |

The V1.0 steady figures come from the already recorded matched Phase 11B captures. The 11D and 11E figures were sampled again for the final lighting comparison. At the matched early-game state, 11D had nine live textures and 437,971 bytes of uploaded texture storage per map. 11E had 12 and 995,019 bytes, including a 32,760-byte cubemap plus 524,288 estimated bytes for the 256-square target's RGBA8 color and depth storage. The largest 11E texture-plus-uploaded-buffer estimate was 1,995,459 bytes (1.90 MiB) in Freight Depot. The estimates exclude the default framebuffer, driver allocations and unobserved transient memory. The unit suite also checks the shadow camera coverage and resource ownership.

In the production Station WebGL smoke test, the first 11E callback submitted 18 draws and 11,220 triangles including shadow work. At the matched steady state it submitted 13 and 7,540. The offscreen observer counted six shadow draws at first use. Movement through subsequent callbacks and a paused resize added none. Loss was induced with `WEBGL_lose_context`. The same canvas restored one cubemap and both shadow textures, adding six offscreen draws. Deliberate resume was still required, and firing consumed one round. Restart created one new set of lighting resources. Returning to title released all tracked lighting textures and left zero gameplay callbacks and canvases. Injected antialiasing failure selected DPR 1 and created no cubemap, shadow textures or offscreen draws. An initial observer counted only texture storage calls. Tracking the browser's depth `texImage2D` upload resolved that harness assertion.

For the fixed Warden renderer replay, direct, IBL-only, shadow-only and combined modes sampled 21 valid asynchronous GPU queries each, with zero disjoint discards. The p95 GPU readings were 5.57, 5.22, 4.77 and 5.45 ms, respectively. This single short pass per mode compares the feature switches at the same snapshot. The readings are sensitive to GPU scheduling and do not establish a speedup over direct rendering.

### Matched frame delivery and GPU time

The final headless run used Chrome `159.0.8154.113` on Intel Iris Xe, ANGLE/D3D11 driver `32.0.101.5768`. It measured the same early wave on all three builds at 1280 × 800 and DPR 1, with 2.5 seconds of warm-up and 2.3 seconds of observation per condition. Each yielded 137 native frame intervals and 17 valid `EXT_disjoint_timer_query_webgl2` results with zero discarded. Endpoint health was 100 in every case. GPU elapsed measures WebGL commands and excludes compositor and display work. CPU measures the whole game callback. Frame interval tails above 33.3, 50, 100 or 250 ms were all zero across this series.

| Map | Frame p95 / p99, ms (V1.0 → 11D → 11E) | GPU p95, ms (V1.0 → 11D → 11E) | 11E CPU callback p95 |
| --- | --- | --- | ---: |
| Salvage Yard | 17.0 / 17.2 → 17.0 / 17.1 → 17.0 / 17.1 | 5.54 → 6.08 → 5.26 | 2.90 ms |
| Pumping Station | 16.9 / 17.2 → 17.0 / 17.1 → 17.0 / 17.1 | 4.09 → 6.10 → 6.80 | 3.40 ms |
| Freight Depot | 16.8 / 16.8 → 17.1 / 17.2 → 16.8 / 16.9 | 4.33 → 6.34 → 5.55 | 1.80 ms |

The sampled steady frames meet the 20/22 ms delivery and 8 ms Balanced GPU targets. The smaller target and specialized apron kept the final candidate below the heavier stock-PCF candidate in this check. A separate CPU scene-draw timing, sustained reference pacing, Edge and Firefox and higher-DPR timing remain outside this trial.

### Cumulative first play

The final headless Chrome series on Intel Iris Xe/ANGLE D3D11 used five fresh no-store contexts per map and build. Build order rotated. After Play intent, the Start run proxy measured click to canvas mount plus two native animation frames. The observers confirmed there was no gameplay chunk request before Play. Windows reported battery power at the start of this series. Startup is compared directly against the verified V1.0 artifact using the single cumulative Phase 11A allowance.

| Map | V1.0 median | Phase 11D median | Phase 11E median | 11E change from V1.0 |
| --- | ---: | ---: | ---: | ---: |
| Salvage Yard | 197.2 ms | 241.2 ms | 267.9 ms | +70.7 ms |
| Pumping Station | 186.5 ms | 252.1 ms | 256.1 ms | +69.6 ms |
| Freight Depot | 215.1 ms | 261.8 ms | 282.9 ms | +67.8 ms |

The final battery series exceeded +50 ms on all three maps. In an earlier matched compact-candidate series, the Station and Depot stayed within +50 ms and the Yard did not. These are diagnostic data. The approved foreground AC cumulative startup gate remains open. The decoded title JavaScript stays at 63,929 bytes, 24 bytes below V1.0. The 11E deferred chunk was 619,346 bytes decoded and 161.55 kB gzip, approximately 13.19 kB gzip above V1.0's 148.36 kB. That is within the +100 KiB transfer allowance. The existing Vite deferred-chunk warning remains.

## Regression coverage and review state

Typecheck, lint, formatting, production build and 263 tests across 28 files passed. All 254 inherited cases remain. Nine added cases cover the original cubemap payload, all three light profiles and shadow coverage, single-sample apron shading, feature isolation, capability and failed-upload fallback, and disposal and restoration. The developer approved the lighting and combat readability. The closure review verified the 12-file inventory, rebuilt the radiance payload byte-for-byte (SHA-256: 3d7caae16edf29964735e41c20633de0f6fa6bec858971e1b1738db18c097387), and passed all 22 focused lighting, renderer and environment tests. The developer authorized conditional local closure and Phase 11F progression. Phase 11H owns the AC-powered cumulative first-play gate. The measured battery overage of +67.8 to +70.7 ms remains open for release acceptance. V1.0's release tag, deployment, gameplay definitions and dependencies remain unchanged.

### Exact affected-file inventory

| Status | File |
| --- | --- |
| Modified | `docs/AI_ASSISTANCE_LOG.md` |
| Modified | `docs/ASSET_REGISTRY.md` |
| Added | `docs/phase-reports/11e-image-based-lighting-and-soft-shadows.md` |
| Added | `scripts/bake-industrial-radiance.mjs` |
| Added | `src/rendering/assets/industrialRadiance.base64` |
| Added | `src/rendering/assets/industrialRadianceSource.ts` |
| Modified | `src/rendering/assets/industrialEnvironment.ts` |
| Modified | `src/rendering/assets/referenceAssets.ts` |
| Modified | `src/rendering/developmentScene.ts` |
| Added | `src/rendering/industrialLighting.ts` |
| Modified | `src/rendering/sceneRenderer.ts` |
| Added | `tests/unit/industrialLighting.test.ts` |

**PHASE 11E CONDITIONALLY CLOSED LOCALLY — AC STARTUP VERIFICATION DEFERRED TO PHASE 11H**
