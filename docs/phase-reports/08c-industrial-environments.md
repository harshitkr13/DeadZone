# Phase 08C — Original industrial environments

## Design and integration

Salvage Yard retains the Phase 08B receiving bay. Repaired containers use weathered brown panels, dark ribbed roofs, steel guards and amber identifiers. The sorting rail and two bay walls use concrete cores, steel caps and reinforced ends. Worn slabs and interrupted amber stripes establish the apron boundaries.

Pumping Station has paired 20-sided tank crowns, steel pressure collars, concrete foundations, pump bodies with horizontal couplings, raised valve caps and low pipe assemblies. Pale service marks define the central crossing. The Warden and all attack rendering remain in the existing scene.

Freight Depot uses muted blue steel and oxidized green in alternating container rows. Repeated roof and side ribs, double doors, freight identifiers, pallet channels, bumper pads and loading plates mark a more organized handling facility. Flat rail marks trace the long lanes. The Overlord, projectile resources and radial warnings use their inherited presentation.

The environment generator consumes the existing map's absolute positions and normalized solid dimensions. It builds and mounts only the selected map. One vertex-colored batch covers each solid, including the preserved reference bay, and one covers the floor and perimeter. Box and cylinder templates are reused during construction and disposed immediately after baking. The scene owns and releases all persistent batches and the shared material. The batch helper was extracted from the reference generator, retaining its bevel construction for the operator and receiving bay.

A provisional target of one batch per obstacle plus one ground batch yields seven yard and eight station/depot draws before frustum culling. The new geometry stays within approximately 6,000 triangles and 0.6 MiB of attribute arrays per map, with no environment textures and one shared procedural material. These targets reflect the 1,740-triangle, 187,920-byte reference bay and provide headroom for recognizable roof and pressure-system details without multiplying its cost by every footprint.

## Collision and lifecycle contracts

The authoritative layouts, colliders, navigation grids, spawn points, camera, lights, simulation and combat rules retain their original definitions. Geometry contract tests check all three mounted environments. They verify one owned resource per batch, authored bounds for every raised cluster, unchanged obstacle-center exclusion, approach collision and cover distances for each solid, and reachability between every entry and the center. External screenshots of matched states evaluate approaches from the gameplay camera. Past the collision footprint, floor paint remains flat and supplies, rings and tracers render above it.

## Visual evidence

The before-and-after contact sheet is at `%TEMP%/deadzone-08c/comparison.jpg`. Image filenames use port 5192 for the archived Phase 08B baseline and 5191 for Phase 08C. All pairs use the same 1280 × 720 camera, DPR 1, lighting, configuration and snapshots. Rows show overview, cover approach and combat per map plus Overlord projectiles and a radial cue fixture. A Warden shockwave pose and an Overlord radial pose paired with active projectiles are presentation fixtures. The Freight Depot combat and projectile rows use captured authoritative states.

The visual pass exposed coplanar surfaces on the tank crown and crowded barrier end stripes. Lowering the crown surface beneath the hatch and moving the stripes inboard resolved the visible overlap. For developer acceptance, judge actor visibility beside and behind each cover family, tank/pump identification at normal zoom, rail and bumper boundaries, and warning contrast in both boss encounters.

## Affected files

- `src/rendering/assets/industrialEnvironment.ts`
- `src/rendering/assets/solidBatch.ts`
- `src/rendering/assets/referenceAssets.ts`
- `src/rendering/developmentScene.ts`
- `tests/unit/industrialEnvironment.test.ts`
- `docs/brain/09_WORLD_DESIGN.md`
- `docs/ASSET_REGISTRY.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/phase-reports/08c-industrial-environments.md`

## Performance evidence

A temporary archive of Phase 08B and the working tree replayed identical snapshot sequences through the existing renderer, using a native browser animation-frame chain. Each sample used roughly two seconds of recorded or deterministically simulated states on repeat, 120 warm-up frames, 30 measured seconds, 1280 × 720, DPR 1, Intel Iris Xe with ANGLE D3D11. The Freight Depot replay holds eight live enemies. The Yard and Station peak at one each. These timed sequences have no active projectiles. The separate Overlord image uses three recorded projectiles. Replay measures drawing and presentation, with no live simulation or game callback timings. Submission includes the synchronous scene draw, excluding GPU completion.

| Browser | Map | Scene | FPS | p95 ms | Max ms | Draw CPU p95 / max ms | Draws/frame | Triangles/frame |
|---|---|---|---:|---:|---:|---:|---:|---:|
| chrome | salvage-yard | 08B | 59.99 | 16.9 | 19.1 | 1.8 / 8.2 | 43.00 | 3816 |
| chrome | pumping-station | 08B | 59.99 | 16.9 | 17.8 | 1.8 / 6.0 | 49.00 | 2289 |
| chrome | freight-depot | 08B | 59.99 | 16.8 | 18.9 | 2.5 / 7.5 | 57.66 | 2293 |
| chrome | salvage-yard | 08C | 59.56 | 16.8 | 116.7 | 1.3 / 83.8 | 15.00 | 6432 |
| chrome | pumping-station | 08C | 59.73 | 16.8 | 100.1 | 1.5 / 25.6 | 14.00 | 6545 |
| chrome | freight-depot | 08C | 59.99 | 16.9 | 18.2 | 1.5 / 5.7 | 30.69 | 5505 |
| msedge | freight-depot | 08B | 59.99 | 16.8 | 17.6 | 2.0 / 4.3 | 57.66 | 2293 |
| msedge | freight-depot | 08C | 59.99 | 16.8 | 19.3 | 2.7 / 9.0 | 30.69 | 5505 |
| chrome | salvage-yard | 08C repeat | 59.99 | 16.8 | 17.4 | 1.6 / 4.6 | 15.00 | 6432 |
| chrome | pumping-station | 08C repeat | 59.99 | 16.8 | 17.4 | 1.4 / 4.0 | 14.00 | 6545 |
| chrome | salvage-yard | 08B repeat | 59.99 | 16.8 | 17.7 | 2.6 / 6.9 | 43.00 | 3816 |
| chrome | pumping-station | 08B repeat | 59.79 | 16.8 | 66.8 | 1.8 / 7.1 | 49.00 | 2289 |

| Map | Environment batches | Environment triangles | Environment attribute bytes | Scene geometry / materials | Scene geometry bytes at overview | WebGL programs / buffers / textures / VAOs |
|---|---:|---:|---:|---:|---:|---:|
| salvage-yard | 7 | 4,764 | 514,512 | 15 / 81 | 694,840 | 2 / 44 / 5 / 14 |
| pumping-station | 8 | 5,084 | 549,072 | 17 / 81 | 732,504 | 2 / 48 / 5 / 15 |
| freight-depot | 8 | 5,688 | 614,304 | 16 / 83 | 794,632 | 2 / 48 / 5 / 15 |

Environment and scene bytes are CPU-side geometry arrays, including indexes where present. Scene inventory is a distinct-object traversal at the overview state. WebGL values are create counts in a fresh context during the measured sequence, including engine resources, and do not measure GPU bytes. The five textures are engine-owned.

The isolated replay evaluates the rendering delta only. The Phase 08B 1,116.7 ms Overlord frame gap and earlier live pacing evidence remain unresolved. Phase 09 should use timestamp-correlated CPU, GPU, garbage collection and compositor traces. These short replays do not establish maximum-load or long-session performance.

In Chrome, the first 08C Yard and Station runs peaked at 116.7 ms and 100.1 ms. Both reversed-order 08C repeats peaked at 17.4 ms. The reversed baseline Station run peaked at 66.8 ms. The longest gaps did not reproduce consistently by variant. Freight Depot's achieved eight-enemy draw counts fell from 57.66 to 30.69 per frame while p95 stayed within 0.1 ms on both browsers. This comparison found no reproducible material regression under the tested workloads.

## Browser lifecycle and regression

Chrome and Edge each completed four cycles of map switching and restart. The previous contexts retired, and world rendering continued after deliberate resume from Chrome and Edge context restoration. The callback harness enforces one pending gameplay frame and checks one canvas. Counts matched across restarts on each browser. In buffer, program, texture and vertex-array order, the yard reported 44/2/5/14, station 45/2/5/14 and depot 48/2/5/15. These preview counts differ from campaign counts because each configured run owns its own enemy and cue pools.

Chrome earned a ten-wave Yard campaign victory with nine shops, retried, reached defeat and started Endless with a validated progression fixture. The Warden matched live charge-windup row supplements the shockwave presentation fixture. The Overlord active-projectile row replays a previously recorded runtime state. The repository's source for gameplay and collision stayed outside the changes.

Typecheck, lint, format check, test, build, both npm audits, npm ls, Git whitespace and short status all exited 0. Vitest passed 203 tests in 19 files, including all 200 inherited cases and three new geometry and collision cases. The 1,000-wave lifecycle case retains its scoped 30-second timeout. Both audits report zero vulnerabilities. Three.js 0.187.0 is the sole direct runtime dependency. Cross-spawn 7.1.2, minimatch 11.0.10 and pinned CI are preserved. The gameplay bundle measures 606,393 bytes minified and 158.91 kB gzip. Vite retains the 500 kB chunk warning.

The private origin, local-only phase branch and two-commit distance from main were verified. HEAD is 0466652c282a45f299a3329d7e67a54f2db6e00a. The inherited tree is 740dee40a320789f4c8338590de87a3eb63946eb. The nine listed files are unstaged, with an empty index.


## Final visual and engineering review — 2026-12-08

The Salvage Yard receiving pair reads as an improvised repair site. Pumping Station tanks and service lanes remain distinct from the Freight Depot's regular rows and rails. At normal gameplay zoom, the operator and receiving bay retain their reference silhouettes and proportions. Actors can still be occluded by normal cover. Supply blocks, the Warden charge line, and the Overlord radial spokes contrast against the muted floor. Developer acceptance should check those cues while moving, including container ends and the central pressure aisle.

The builder expands the source index buffer in its original triangle order, applies positive scales and local translations, converts paint colors through Three.js and computes normals from the transformed triangles. Groups place each obstacle batch at the authoritative position. Shared Three.js material, per-mesh bounds and ordinary frustum culling are in use. The measured draw savings come from baking individual pieces into one mesh per footprint and combining the floor and perimeter into a single mesh. Those draw counts use the same WebGL interception and matched view sequences. Triangle counts and attribute bytes increased, so draw savings alone do not establish GPU speedup.

The scene registers the common paint material once. Template buffers are disposed at build time and baked buffers at scene teardown. Restart retains the initialized scene and context restoration reuses retained CPU geometry. The inherited Chrome and Edge switch, restart, context recovery, one-canvas and one-frame checks apply to this ownership path. The five-tick ceiling remains intact.

### Confirmed corrections

The cover-cap paint disappeared on some Yard barriers because its upper face and the steel cap were coplanar. The cap is now recessed by 1% of obstacle height below the paint. Freight side ribs were moved inward by 0.2% of obstacle width so they do not share the corner posts' outside plane. The revised contact sheet confirms both Yard markers at gameplay zoom. The new short Yard and Freight snapshots retain the measured geometry, material and WebGL object counts. The tests verify all raised vertices remain within the original bounds. The change moves surface vertices and leaves batch topology, ownership and the simulation intact.

### Live gameplay timing

These samples exercise the real game callbacks with native animation-frame deltas and browser keyboard events. The harness records snapshot counts and synchronous CPU durations. The renderer submission measurement excludes GPU completion. Results are scoped to each recorded encounter.

| Browser and workload | Duration | Peak live enemies / bolts | FPS | Frame p95 / max ms | Callback max ms | Submission max ms |
|---|---:|---:|---:|---:|---:|---:|
| Chrome, Freight Depot Normal wave nine | 23.64 s | 8 / 0 | 59.11 | 16.8 / 383.5 | 4.6 | 2.7 |
| Chrome, Pumping Station Warden preview | 26.70 s | 1 / 0 | 59.99 | 16.9 / 19.7 | 5.4 | 2.9 |
| Edge, Freight Depot Overlord preview | 30.00 s | 1 / 8 | 59.99 | 16.9 / 17.9 | 4.0 | 3.4 |

Wave nine and the Warden sample ended in defeat. The Overlord was active at the 30-second cutoff. The Warden sample registered 341 windup frames and 1,143 moving frames, including charge, contact and shockwave. The Overlord sample registered 72 windup frames and 676 moving frames, including aimed and radial attacks. The wave-nine run recorded at most five updates per callback. Its 383.5 ms gap belongs in the existing Phase 09 frame-pacing investigation alongside the earlier 1,116.7 ms Overlord replay gap. The cause remains unconfirmed. Retain the matched 30-second renderer replay results alongside these live timings. The surface corrections were followed by a visual and resource recheck rather than another campaign or long benchmark.

### Phase 08D handoff

Keep the Operator's helmet, shoulders, ground pivot and local +Z weapon socket. For ordinary enemies, retain the Pursuer's reaching profile, the Rusher's low wedge, the Brute's broad mass, the Spitter's forward nozzle and the Charger's long, low ram. Preserve the Warden's broad silhouette and shockwave clearance and the Overlord's tapered body and radial cues. Give the Starter Pistol a short profile, the Rapid Carbine a long barrel, the Scattergun a broad muzzle, and the Pulse Launcher a readable emitter.

Reuse geometry by archetype, share vertex-colored materials and keep pose groups for independent motion. Let snapshot identities own the existing pool slots. As provisional targets, test one draw and 300–600 triangles per ordinary actor, up to three draws and 1,600–2,400 triangles per boss, and one draw per weapon where practical. The 1,620-triangle, five-draw Operator and 15/14/31 early-yard, Station and eight-enemy Depot measured scene draws give comparison points. Verify populated scenes before increasing detail. Preserve collider alignment, attack timing, muzzle anchors and telegraph readability.

The final post-correction run passed all 203 tests in 19 files. Typecheck, lint, formatting, tests, build, both audits and the dependency listing each exited zero. The corrected gameplay chunk is 606,394 bytes and 158.92 kB gzip. The existing Vite chunk warning remains. The updated comparison sheet is still at `%TEMP%/deadzone-08c/comparison.jpg`.
