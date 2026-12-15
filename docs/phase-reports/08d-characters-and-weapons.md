# Phase 08D — Production characters and weapons

## Scope and alignment

Salvage Operator keeps the accepted helmet, shoulder yoke, equipment, leg pose and ground-centered root. Weapon meshes mount at the existing Y-up socket (0, 0.68, 0.38) with local +Z forward. Weapon barrels carry forward muzzle anchors, and each model supplies its socket for recoil and a separate reload point. The presentation flash uses the recorded shot direction and the visual muzzle position. Hit, impact and projectile origins, tracers, collision and timing remain simulation-owned.

| Asset | Design | Draws | Triangles | Attribute bytes |
| --- | --- | ---: | ---: | ---: |
| Salvage Operator | Accepted helmet, workwear and equipment pack, excluding weapon | 5 | 1,620 | 174,960 |
| Pursuer | Narrow front-heavy body and exposed forearms below patched shoulders | 1 | 660 | 71,280 |
| Rusher | Low compact torso, pale cowl and slim angled shins | 1 | 540 | 58,320 |
| Brute | Wide armored shoulders, recessed head and heavy forearms | 1 | 660 | 71,280 |
| Spitter | Green pressure vessel, steel collar and forward nozzle | 1 | 600 | 64,800 |
| Charger | Low ram, dark tracks and reinforced side rails | 1 | 540 | 58,320 |
| Warden | Heavy press crossbeam, structural feet and amber plate markings | 1 | 900 | 97,200 |
| Overlord | Tapered housing, pale crown, eight vanes and forward emitter | 1 | 648 | 69,984 |
| Starter Pistol | Compact slide and grip | 1 | 240 | 25,920 |
| Rapid Carbine | Extended barrel, receiver, stock and magazine | 1 | 360 | 38,880 |
| Scattergun | Broad forward assembly and paired barrels | 1 | 420 | 45,360 |
| Pulse Launcher | Colored emitter framed by forked rails | 1 | 480 | 51,840 |

Geometry measurements are the actual position, normal and color array lengths, excluding driver overhead. Each enemy or weapon uses one unique geometry per model and adds zero textures. Operator has five geometries. Pursuer and Brute are slightly above the provisional ordinary triangle range. Both bosses stay below their provisional triangle range and use one draw each. Cue primitives are counted separately in the scene measurements.

## Resource ownership and pose state

The scene bakes each needed archetype once, binds snapshot IDs to reusable ground-root slots, and releases absent IDs or resets all bindings on fresh runs. It builds only the equipped weapon. Pooled body meshes swap shared geometry and one of three vertex-colored finishes. The idle finish is shared with the Operator, weapon and environment. Windup and active dash retain their existing warning cues. Whole-body pose reads windup, dash, recovery and death from snapshots. The Warden's shockwave lifts its profile, and charge and recovery compress it. The existing cue geometry remains separate from the body with its original planar scale and a ground-relative elevation. Phase 08E can use the front and crown metadata and weapon anchors for independent poses. The pool has no animation clock.

The scene's resource list owns the baked geometries and shared materials once. Overlord vane templates are temporary. Neither geometry nor materials are created per frame or spawn. Restart reuses the scene. Map changes and disposal retire the old context. The new contracts cover owned geometry and shared bindings, reset IDs, bounds, local forward orientation, state changes and weapon alignment. Simulation, navigation, collider dimensions, balance, world data, campaign and Endless progression, and the five-tick limit are outside the source diff.

## Visual and browser evidence

The matched contact sheet is at `%TEMP%/deadzone-08d/comparison.jpg`. Full captures use the gameplay orthographic camera at 1280 × 720. Individual crops retain gameplay-camera perspective. The eight actor designs, weapon rows, mixed encounter, and separate boss warning illustrations are presentation fixtures with matching positions and facing across both versions. The bottom row contains live weapon feedback and the production HUD. Development preview and live gameplay evidence are identified separately. Smaller warning tint retains visible armor detail while the existing cues identify attacks.

Chrome and Edge fired and reloaded all four weapons through browser input. The harness observed the Pulse Launcher projectile, round consumption and reload completion. Both browsers completed four cycles of map switching and restart with one canvas and one pending gameplay frame. Retired contexts were lost. Each browser restored a lost context and resumed deliberately. Matched preview counts in buffer/program/texture/VAO order were Yard 42/1/5/14, Station 43/2/5/14, Depot 46/2/5/15. The boss preview scripts cleared the preceding ordinary waves and exercised both bosses under live movement. Freight Depot wave nine reached eight enemies and retained bounded updates. Campaign and Endless persistence evidence from earlier phases remains applicable to the unchanged simulation and progression code.

| Browser and workload | Duration | Peak enemies / projectiles | FPS | Frame p95 / max ms | Callback / submission max ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome, Freight Depot Normal wave nine | 24.34 s | 8 / 0 | 57.20 | 16.8 / 967.0 | 3.1 / 1.3 |
| Chrome, Warden preview | 18.92 s | 1 / 0 | 60.00 | 16.9 / 17.1 | 15.5 / 1.9 |
| Edge, Overlord preview | 30.00 s | 1 / 8 | 60.00 | 16.8 / 17.3 | 8.6 / 2.6 |

The live Warden sample observed charge, contact and shockwave. The Overlord sample observed aimed and radial patterns. The Warden and wave-nine runs ended in defeat. The Overlord remained active at cutoff. The 967 ms interval remains unexplained, alongside the earlier 383.5 ms live Freight Depot and 1,116.7 ms Overlord replay gaps. A measured 3.1 ms maximum gameplay callback cannot account for the 967 ms interval. Retain CPU, GPU, heap, garbage collection and compositor correlation for Phase 09.

## Changed files

- `src/rendering/assets/productionEnemies.ts`
- `src/rendering/assets/productionWeapons.ts`
- `src/rendering/assets/solidBatch.ts`
- `src/rendering/developmentScene.ts`
- `tests/unit/productionAssets.test.ts`
- `docs/brain/07_COMBAT_SYSTEM.md`
- `docs/brain/08_ENEMY_AI.md`
- `docs/ASSET_REGISTRY.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/phase-reports/08d-characters-and-weapons.md`

For visual acceptance, check ordinary silhouettes during overlapping approaches, the Spitter muzzle against its bolt direction, the operator grip and flash for each weapon, and boss warning contrast at normal zoom against all three arenas. For Phase 08E, drive independent limb, press and emitter movement directly from snapshot state. Preserve pooled identities, ground cues and muzzle anchors throughout transitions.

The assets and implementation are original Codex-generated procedural work. The registry records their sources and external asset inputs.


## Controlled renderer comparison

A temporary archive of commit 8bc69f7 served the 08C baseline. Both variants used the same gameplay snapshots, orthographic camera, browser channel, 1280 × 720 viewport, DPR 1, and Intel Iris Xe through ANGLE D3D11. Each tested scene had 120 warm-up frames and about 12 seconds of native animation-frame timing. The sequence replays recorded two-second clips. The Warden clip came from this phase's live preview. The others reuse actual early-yard, eight-enemy wave-nine and Overlord projectile footage from earlier checks. The replay excludes simulation and game callbacks. Its draw CPU timer includes synchronous scene updates and submission, excluding GPU completion. The live table above includes game callbacks and simulation.

The visual comparison exposed a narrower Warden charge preview after the new model was mounted. The cue now uses the original collider-relative scaling. The body uses its own local scale, so adjusting geometry proportions cannot shorten the projected range. The final boss samples below recheck that correction in both browsers. Their live samples above were collected before the presentation-only scale correction.

| Browser | Workload | Scene | Peak enemies / bolts | FPS | Frame p95 / max ms | Draw CPU p95 / max ms | Draws | Triangles |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| chrome | yard | 08C | 1 / 0 | 60.00 | 16.8 / 17.0 | 0.7 / 1.3 | 15.00 | 6432 |
| chrome | yard | 08D | 1 / 0 | 60.00 | 16.8 / 16.9 | 0.6 / 1.1 | 14.00 | 7404 |
| chrome | wave | 08C | 8 / 0 | 60.00 | 16.8 / 17.2 | 0.8 / 1.8 | 30.70 | 5506 |
| chrome | wave | 08D | 8 / 0 | 60.00 | 16.9 / 17.1 | 1.1 / 1.6 | 26.57 | 8271 |
| chrome | warden | 08C | 1 / 0 | 60.00 | 16.8 / 17.0 | 0.6 / 2.6 | 21.74 | 6601 |
| chrome | warden | 08D | 1 / 0 | 60.00 | 16.8 / 17.0 | 0.5 / 0.8 | 20.74 | 7825 |
| chrome | overlord | 08C | 1 / 3 | 60.00 | 16.8 / 17.0 | 0.8 / 1.6 | 68.64 | 7840 |
| chrome | overlord | 08D | 1 / 3 | 60.00 | 16.8 / 17.8 | 0.7 / 1.1 | 67.64 | 8804 |
| msedge | yard | 08C | 1 / 0 | 60.00 | 16.8 / 17.0 | 0.8 / 1.4 | 15.00 | 6432 |
| msedge | yard | 08D | 1 / 0 | 60.00 | 16.9 / 17.2 | 0.7 / 1.3 | 14.00 | 7404 |
| msedge | wave | 08C | 8 / 0 | 60.00 | 16.8 / 16.9 | 1.3 / 1.7 | 30.70 | 5506 |
| msedge | wave | 08D | 8 / 0 | 60.00 | 16.8 / 17.1 | 1.1 / 1.5 | 26.57 | 8271 |
| msedge | warden | 08C | 1 / 0 | 60.00 | 16.8 / 17.1 | 1.1 / 2.0 | 21.74 | 6601 |
| msedge | warden | 08D | 1 / 0 | 60.00 | 16.8 / 17.0 | 0.9 / 1.7 | 20.74 | 7825 |
| msedge | overlord | 08C | 1 / 3 | 60.00 | 16.8 / 17.0 | 1.7 / 2.3 | 68.64 | 7840 |
| msedge | overlord | 08D | 1 / 3 | 60.00 | 16.8 / 17.0 | 1.4 / 1.9 | 67.64 | 8804 |

The following live WebGL object creation counters include warmed scene objects and renderer internals. Preallocated mesh traversal counts unique bound geometries and materials at overview. Inactive model geometries and alternate warning variants can be retained without appearing in those traversal counts. The references share paint and add no textures.

| Chrome 08D | Bound geometries / materials | Geometry arrays at overview (bytes) | WebGL buffer / program / texture / VAO creations |
| --- | ---: | ---: | ---: |
| yard | 16 / 69 | 803,576 | 42 / 1 / 5 / 14 |
| wave | 17 / 70 | 903,368 | 49 / 2 / 5 / 16 |
| warden | 18 / 70 | 841,240 | 46 / 2 / 5 / 15 |
| overlord | 17 / 70 | 903,368 | 46 / 2 / 5 / 15 |

The controlled runs showed no reproducible material regression in the measured workloads. The data distinguish draw submissions from GPU cost. They do not establish long-session performance. Raw data is in `%TEMP%/deadzone-08d/bench.jsonl` and `boss-cue-recheck.jsonl`.

## Repository verification

Preflight verified the private origin, local-only phase branch three commits ahead of main, the clean index and worktree, 203 tests over 19 files and both clean dependency audits. HEAD was 8bc69f7c7b4f62423e5d75b76ad52ad6ac5dff51, inherited tree was 8103cb027619cefff32417f754df973c4bed6c6a, and local and remote main were c1b8733d241306d9ecd2a8c67d0d511fccbdd577. The phase files remain unstaged with an empty index.

Typecheck, lint, format check, test, build, both audits, dependency listing, Git whitespace and short status each exited zero. The final suite passed 209 tests across 20 files, including all 203 inherited tests and six new asset contracts. The 1,000-wave test retained its scoped 30-second timeout. Both audits reported zero vulnerabilities. Three.js 0.187.0 remains the sole direct runtime dependency. Cross-spawn 7.1.2, minimatch 11.0.10 and pinned CI were preserved. The gameplay bundle measured 610,210 bytes and 160.50 kB gzip. The existing Vite chunk-size warning remains.

## Final engineering review

The gameplay-camera sheet shows the Operator grounded with the four profiles seated at the grip. The narrow Pursuer, low Rusher, broad Brute, green Spitter and tracked Charger read separately in open lanes. The mixed Depot view partially hides the Rusher against the Operator. Cover also obscures actors naturally. The Station press silhouette and Depot vane crown remain distinct. HUD and shot traces remain legible in the saved Yard view. These samples do not exhaust pickup contrast or every cover angle. Developer visual acceptance remains pending.

The flash uses the recorded shot vector with the equipped model's offsets. The scene rebuilds the mount with each loadout. Both enemy emitters use simulation-directed bolts drawn at Y 0.65, so the raised Overlord emitter does not imply a separate elevated trajectory. Contact windups tint the body. Charge and aimed cues inherit facing and collider scale, while the ring and radial spokes reset independently each draw. The existing pose contract now mounts a cue and checks its world center during Warden windup and dash, recovery visibility and direct slot reassignment to a Pursuer. No additional production correction was demonstrated.

The replay data above measure update plus submission. Eight-enemy CPU p95 rose by 0.3 ms in Chrome and fell by 0.2 ms in Edge. Both corrected boss runs used 46 buffers, two programs, five textures and 15 VAOs per scene in each browser. Neither isolated model cost nor sustained GPU or heap behavior can be inferred. The final regression repeated all ten checks successfully with the same test, audit and bundle results. Retain the three unexplained gaps for Phase 09.

## Phase 08E handoff

Use moving, sprinting and facing for idle and stride blending, combat.feedback for recoil and impact endpoints, and combat.reload for the reload pose at the socket and reload anchor. Use enemy ID, position delta, mode, attack, timer and health for gait, anticipation, attack, recovery and elimination. Split only moving parts needed for the Warden press, charge lean and shockwave lift or Overlord vane and emitter motion around crown and front anchors. Keep ground warnings independent.

Pool flashes at muzzle anchors, impacts at recorded endpoints and trails by projectile ID, owner and direction. Reset on retirement and restart. Bound lighting, shadow and atmosphere costs and preserve warning contrast. Reduced motion should suppress secondary movement and flashes while retaining static cues. Presentation must never determine timing, collision or damage.
