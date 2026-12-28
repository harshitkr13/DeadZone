# Combat system

The MVP starter weapon uses hitscan. Store range, damage, fire interval and ammo cost as weapon data. Evaluate attacks in the simulation using player position and aim direction. Select the nearest eligible hit along the ground-plane ray. A closer solid obstacle blocks the hit.

An accepted shot spends one round and starts a cooldown even on a miss. Reject firing during cooldown, without ammunition, or outside active play. Emit damage and defeat once per resolved target. Apply rewards from the defeat event once. The view can show a brief tracer and play a sound after acceptance.

Test a target behind cover, two aligned targets, an empty inventory, repeated clicks within the interval and simultaneous damage sources. Later phases may add projectile-based weapons through explicit weapon definitions.

## Phase 04 prototype

The semi-automatic Starter Pistol has 12 loaded rounds and 60 spare. A shot costs one round, deals 25 HP, reaches 25 units and imposes a 0.25-second cooldown. A valid manual reload takes precedence over fire and transfers rounds on completion after 1.5 seconds. Cover wins equal-distance contacts. The nonblocking stationary beacon starts at 100 HP. Restart restores the entire encounter.

The Phase 05 Pursuer replaces the stationary beacon. Shots resolve against its live position before its attack step. Contact attacks recheck reach and static cover on resolution. Recorded hitscan endpoints remain independent of later movement. Player defeat cancels unfinished reloading and clears active shot effects while retaining the recorded outcome and remaining ammunition.

During a survival run, hitscan selects the nearest live circle before cover resolution. Equal target distances use lexical ID order and equal-distance cover wins. Damage is 25 plus 10 per purchased level. When loaded and reserve rounds both reach zero, R grants six reserve rounds and starts the normal 1.5-second reload. This may repeat after genuine exhaustion, without a supply cost or lifetime limit. It prevents ammunition softlocks while preserving the time and exposure cost of reloading.

Phase 07B adds automatic hitscan, deterministic five-ray spread and swept direct-hit energy bolts. Spread resolves against pre-shot health and applies impacts in ray order. Already launched bolts survive source elimination until they hit, expire or the active wave ends. See the [Phase 07B report](../phase-reports/07b-weapons-and-enemy-expansion.md).

Committed boss attacks use ordinary fixed steps. Warden contact and shockwave recheck cover and range. Overlord patterns lock facing on windup and launch three or eight swept bolts atomically. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Phase 08D places each production weapon at the accepted Operator socket and draws the muzzle flash from the accepted shot direction and presentation anchor. Simulation retains shot and projectile origins, hit resolution and timing. See the [Phase 08D report](../phase-reports/08d-characters-and-weapons.md).

## Sound outcomes

Use accepted shot serials, ordered projectile launches, actual target and cover contacts, and positive magazine transfers. An empty trigger requires insufficient rounds with no cooldown or reload. Silence expiry and cancellation. Read enemy windup, dash and recovery transitions separately from damage. Only successful shop debits and collected supply rewards produce their respective confirmations.
