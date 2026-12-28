# Enemy AI and navigation

Start with one enemy archetype, the Pursuer. Proposed states are chase, attack wind-up, recovery and dead. Chase follows a reachable path toward the player. In range, enter wind-up and signal the attack. On resolution check reach again, apply at most one hit and enter recovery. Death cancels pending attacks.

Use a four-neighbor grid, unit movement cost and Manhattan distance for A*. Derive blocked cells from obstacle footprints with clearance for the enemy radius. Follow cell centers while collision remains authoritative. Replan when the target cell changes or a route becomes invalid, subject to a per-enemy interval. Handle unreachable goals by waiting and retrying.

Test a detour, blocked goal, start equal to goal, leaving attack range and death during wind-up. Share pathfinding across later archetypes and vary behaviors only when playtests justify distinct states.

The implemented Pursuer starts at (7.25, 1.25). A static 0.5-unit grid supports its 0.4-unit radius. It follows cardinal waypoints at 2.8 units/s and refreshes a changed or exhausted route after at least 15 chase ticks since the previous search, per enemy. Unit edge costs and the consistent Manhattan heuristic permit a monotonic integer bucket queue with O(V + E) time and space per search, where V counts grid cells and E counts walkable adjacencies. The full cell footprint clears static solids, and each open center lies within arena bounds. The grid can exclude narrow passages that a continuous circle could traverse. A disconnected goal yields the nearest reachable cell by Manhattan distance, followed by waiting and retry. Health is 100. Within 1.2 units and clear of cover it winds up for 0.5 seconds, resolves up to 15 damage and recovers for 0.8 seconds. See the [encounter report](../phase-reports/05-enemy-ai.md).

Multiple Pursuers share the static grid. A rotating starting index grants at most one live actor a search opportunity per tick. Dead actors receive no slot. Each live actor retains its own 15-chase-tick cooldown. A blocked actor can try two short lateral steps, each checked against static geometry, grid clearance, the player and neighboring live actors.

Phase 07B adds Rusher and Brute contact profiles, Spitter ranged positioning and energy bolts, and Charger locked windup and dash. Shared radius-compatible A* retains one aggregate search opportunity per fixed tick. The dash stops on contact or an obstructed step.

Warden switches between contact, committed charge and radial shockwave. Overlord repositions at ranged distances and alternates a spread with an eight-way burst. Both share the aggregate navigation budget. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Phase 08D maps enemy snapshot IDs into reusable presentation slots with one baked geometry per active archetype. Windup, dash, recovery and defeat poses follow snapshot state, with ground cues and simulation collision kept independent of the mesh. See the [Phase 08D report](../phase-reports/08d-characters-and-weapons.md).
