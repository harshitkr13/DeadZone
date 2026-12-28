# Asset registry

Phase 00 introduced no assets. Register each model, texture, animation, sound, font or other shipped asset when introduced. Include procedural assets and keep editable originals or generation sources.

| Asset ID and shipped path | Creator and creation method | Editable source or origin | Ownership or license evidence | Required credit | Review status |
| --- | --- | --- | --- | --- | --- |
| Smoke-test ground | Codex, procedural 6×6 plane and slate material | src/rendering/developmentScene.ts | Original project parameters using Three.js primitives | Disclose AI authorship | Developer review pending |
| Smoke-test box | Codex, procedural 1.6-unit cube, amber material and Phase 02 fixed-tick spin | src/rendering/developmentScene.ts and src/simulation/developmentSimulation.ts | Original project parameters using Three.js primitives | Disclose AI authorship | Phase 02 review pending |

The developer reviews evidence before inclusion. Record derivatives and their source IDs so credits and release contents can be reconciled.

Phase 03 procedural assets were authored by Codex under developer authorization using Three.js primitives. The player uses a teal tapered body, yellow helmet and pale facing stripe. Salvage Yard uses a paved slab, lane markings, perimeter curbs, banded crates, barriers and walls. Geometry and solid placements are generated locally from source. No external art inputs.

Phase 04 original procedural assets, authored by Codex under developer authorization, include the rectangular starter-weapon mesh, coral cylindrical training beacon and its flattened eliminated pose, luminous muzzle marker, tracer and impact marker. These reuse scene-owned Three.js primitives and materials with no imported art.

Phase 05 replaces the training beacon with a rust-colored tapered Pursuer, facing plate, amber windup material and flattened elimination pose. Codex authored the procedural geometry, transforms and material choices in src/rendering/developmentScene.ts using scene-owned Three.js primitives. No downloaded assets. Developer review pending.

Phase 06 supply marker — Codex created the mint-green upright marker procedurally in src/rendering/developmentScene.ts from the scene-owned box geometry and one shared material. The six pooled Pursuer instances reuse the original Phase 05 procedural design. No external asset inputs.

Phase 07B procedural assets — Codex authored the Rapid Carbine long barrel, Scattergun wide double-block profile, Pulse Launcher emitter, Rusher wedge, Brute tall block, Spitter flared body, Charger elongated body and ground cue, and elongated energy bolts. Editable geometry and material parameters are in src/rendering/developmentScene.ts. The scene owns and disposes the shared geometries and material pools. No external source assets.

Phase 07C procedural assets were authored by Codex. Pumping Station uses paired 16-sided tank caps on box bases, pump housings and low pipe barriers. Freight Depot uses ribbed container roofs and loading pallets. The Warden uses a broad box, heading cue and radius-3 warning ring. The Overlord uses a five-sided flared body and eight radial warning spokes. Shared 40-segment entry rings and lowered recovery silhouettes communicate state. All dimensions, material values and ownership are in [the scene](../src/rendering/developmentScene.ts) and [the layouts](../src/world/industrialMaps.ts). All geometry was generated locally.

Phase 08A — Codex authored the original [industrial yard title illustration](../src/styles/yard.svg) locally using static vector paths and patterns under the approved graphite and amber direction. The illustration uses no external art, fonts or services. It is menu artwork and has no simulation geometry.

Phase 08B original references, generated locally by Codex under developer approval. IDs `salvage-operator` and `salvage-yard-receiving-bay` use the editable [procedural generators](../src/rendering/assets/referenceAssets.ts), including their proportions, palette, pivots and solid-relative dimensions. Runtime meshes are generated in memory by Three.js. There are no external art inputs, licensed packs, textures or model exports. See the [reference report](phase-reports/08b-reference-assets.md) for integration and evidence.

Phase 08C originals include salvaged cargo stacks and reinforced apron barriers, circular pressure tanks and valve/pump assemblies, and freight containers, pallets, and loading docks. Codex authored all geometry, vertex colors, floor marks and proportions in [industrialEnvironment.ts](../src/rendering/assets/industrialEnvironment.ts) using the shared [batch helper](../src/rendering/assets/solidBatch.ts). Three.js constructs in-memory meshes from the mounted layout. There are no downloaded assets, source packs, textures or external rights inputs.

Phase 08D production models for Pursuer, Rusher, Brute, Spitter, Charger, Warden, Overlord, Starter Pistol, Rapid Carbine, Scattergun and Pulse Launcher are original procedural work authored by Codex. Shape dimensions, paint and anchors are editable in [productionEnemies.ts](../src/rendering/assets/productionEnemies.ts) and [productionWeapons.ts](../src/rendering/assets/productionWeapons.ts), baked in memory at scene initialization. The accepted Operator remains the Phase 08B original. The production models use no external art, downloads, model files or textures. See the [Phase 08D report](phase-reports/08d-characters-and-weapons.md).

Phase 08E. Codex authored the procedural poses and vertex targets in src/rendering/assets/referenceAssets.ts and productionEnemies.ts, plus the contact disks, trails, sparks, hit marks, lighting and flash treatments in src/rendering/presentation.ts and developmentScene.ts. Original project parameters use Three.js primitives and the accepted 08D meshes. No external art, animation clips, audio, textures or downloads. Developer visual review pending.

Phase 08F. Codex composed the six original menu, field, tension, boss, victory and defeat themes in [score.ts](../src/audio/score.ts) and authored the 37 effects, five instruments and three site beds in [synthesis.ts](../src/audio/synthesis.ts). All are generated locally from project code and parameters using Web Audio. No external recordings, samples, music or asset packs. [Inventory and measurements](phase-reports/08f-audio-and-music.md). Developer listening review pending.

Phase 08G. Codex authored original screen-facing chevrons and supply plus signs in [presentation.ts](../src/rendering/presentation.ts) using the existing shared Three.js box and a scene-owned instance batch. No new external assets, songs or recordings. The accepted meshes, music and sound patches remain unchanged. [Integration evidence](phase-reports/08g-production-presentation-integration.md).
