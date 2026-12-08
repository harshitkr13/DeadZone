# World design

Salvage Yard is the first map and the sole MVP map. Begin with a compact layout. Use an orthographic isometric camera and a flat XZ play surface. Keep silhouettes readable around cover. Map data declares bounds, obstacle footprints, player start, enemy entry points and pickup positions. The view builds geometry from this layout.

Use simple circle-versus-box movement tests and bounded movement steps to prevent wall penetration at supported speeds. Validate spawn clearance and reachability from every entry point to the playable area. Telegraph incoming enemies and avoid spawning inside the player.

For production, distinguish maps through routes, sightlines and encounter layout. Candidate follow-ups are a pumping station with narrow crossings and a depot with open lanes. Later map themes, camera framing and encounter placements remain proposals.

The 40 by 40 yard has a central spawn, adjoining receiving crates, a sorting rail, two bay walls and an outbound crate. The authoritative layout supplies the scene and the radius-0.4 circle sweeps. See the [implementation report](../phase-reports/03-player-world.md).

Pumping Station uses a 44-unit square with tank and pump aisles. Freight Depot uses a 48-unit square with staggered container rows. Both use six shared entry candidates and a 60-tick visible warning. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Campaign order is Salvage Yard, Pumping Station, then Freight Depot. The Warden and Overlord are solo wave-ten finales on their industrial maps. Campaign spawning gives a 60-tick warning on all three maps. See the [Phase 07D report](../phase-reports/07d-campaign-and-difficulty.md).

Phase 08C dresses the existing layouts with original procedural, solid-relative industrial batches. Keep raised details within the authoritative collision envelopes, preserve warning and combat lanes, and use flat markings outside the cover. The Yard uses weathered cargo, the Station uses tanks and pressure equipment, and the Depot uses repeated freight infrastructure. See the [Phase 08C report](../phase-reports/08c-industrial-environments.md).
