# World design

Salvage Yard is the first map and the sole MVP map. Begin with a compact layout. Use an orthographic isometric camera and a flat XZ play surface. Keep silhouettes readable around cover. Map data declares bounds, obstacle footprints, player start, enemy entry points and pickup positions. The view builds geometry from this layout.

Use simple circle-versus-box movement tests and bounded movement steps to prevent wall penetration at supported speeds. Validate spawn clearance and reachability from every entry point to the playable area. Telegraph incoming enemies and avoid spawning inside the player.

For production, distinguish maps through routes, sightlines and encounter layout. Candidate follow-ups are a pumping station with narrow crossings and a depot with open lanes. Later map themes, camera framing and encounter placements remain proposals.
