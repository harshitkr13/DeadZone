# Enemy AI and navigation

Start with one enemy archetype, the Pursuer. Proposed states are chase, attack wind-up, recovery and dead. Chase follows a reachable path toward the player. In range, enter wind-up and signal the attack. On resolution check reach again, apply at most one hit and enter recovery. Death cancels pending attacks.

Use a four-neighbor grid, unit movement cost and Manhattan distance for A*. Derive blocked cells from obstacle footprints with clearance for the enemy radius. Follow cell centers while collision remains authoritative. Replan when the target cell changes or a route becomes invalid, subject to a per-enemy interval. Handle unreachable goals by waiting and retrying.

Test a detour, blocked goal, start equal to goal, leaving attack range and death during wind-up. Share pathfinding across later archetypes and vary behaviors only when playtests justify distinct states.
