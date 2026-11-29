# Player system

Desktop input uses keyboard and mouse. Proposed bindings are camera-relative WASD movement, pointer aim, primary click to fire and Shift to sprint. Project the pointer onto the ground plane. Normalize diagonal input before converting speed into displacement per simulation step.

Keep health, stamina, inventory and facing in simulation state. Sprint consumes stamina only while moving. Clamp stamina and health to their valid ranges. Exhaustion returns movement to walking. Resolve movement against the shared map geometry before updating position.

Check equal travel distance for axial and diagonal movement over equal time, stable aim at the player's position, wall sliding, and release of held movement after focus loss. Final bindings and movement feel require developer playtesting.

Phase 03 uses 4 units/s walking and 6.5 units/s sprinting. Moving sprints cost 20 stamina/s. After one second without sprinting, regenerate 15/s up to 100. A fully blocked player can recover. Exhaustion requires releasing Shift with enough stamina for a sprint tick before reactivation. Health starts at 100. The player faces the last valid ground target direction.
