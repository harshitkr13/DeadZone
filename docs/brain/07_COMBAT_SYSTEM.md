# Combat system

The MVP starter weapon uses hitscan. Store range, damage, fire interval and ammo cost as weapon data. Evaluate attacks in the simulation using player position and aim direction. Select the nearest eligible hit along the ground-plane ray. A closer solid obstacle blocks the hit.

An accepted shot spends one round and starts a cooldown even on a miss. Reject firing during cooldown, without ammunition, or outside active play. Emit damage and defeat once per resolved target. Apply rewards from the defeat event once. The view can show a brief tracer and play a sound after acceptance.

Test a target behind cover, two aligned targets, an empty inventory, repeated clicks within the interval and simultaneous damage sources. Later phases may add projectile-based weapons through explicit weapon definitions.
