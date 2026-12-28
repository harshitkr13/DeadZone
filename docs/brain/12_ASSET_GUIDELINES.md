# Asset guidelines

Block out the first map and actors with original procedural primitives with recorded authorship. Use a consistent scale, ground-level pivots and distinct silhouettes for threats, pickups and scenery. Agree palette, orientation and export scale using one reference actor before producing the remaining content.

For Blender assets retain editable project files and identify exported runtime files. For procedural assets retain the generator and parameters. Reuse geometry and materials where practical. Measure scene cost before setting mesh, texture and audio budgets.

Record each asset and supporting evidence in [the asset registry](../ASSET_REGISTRY.md). Include sound effects and UI materials in the review. Log AI involvement if applicable and resolve usage rights before shipping.

Phase 08E keeps the approved procedural silhouettes. Two shared vertex targets per enemy animate stride and articulation. Contact shadows and short-lived effects use scene-owned instanced batches with fixed capacities. See the [animation and effects report](../phase-reports/08e-animation-lighting-effects.md).

## Phase 08F sound

Keep original patches and score editable in src/audio. Cache at most 45 mono 22,050 Hz buffers below 4 MiB of sample data. Cap effects, music and ambience at 16, 12 and one voice respectively. Keep visual warnings sufficient during silent play. Require developer listening review for mix acceptance.
