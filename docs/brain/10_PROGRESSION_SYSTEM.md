# Progression and persistence

Separate run inventory (ammo, resources and acquired upgrades) from enduring progress (map or weapon unlocks and best results). Proposed economy awards supplies from eligible enemy defeats. Collect once on contact. A purchase checks balance, availability and upgrade cap, then updates the balance and modifier together. Restart clears run inventory.

At campaign milestones, update enduring progress once and save a small versioned JSON record. Store settings independently of run reset. Validate types, ranges and known identifiers before use. Define migrations when the schema changes. Handle missing or malformed data with defaults and avoid overwriting an unknown newer version. If storage is unavailable, continue in memory and show a save-status message.

Test repeated purchases, insufficient funds, restart, save/load round trips, invalid data and denied writes. Exact unlock order, prices and any mid-run resume feature need a developer decision.

The survival MVP awards five supplies per collected Pursuer drop. Collection radius is 1.25 world units. In intermission, two supplies buy up to 24 reserve rounds (cap 120), three restore up to 40 health (cap 100), and five buy +10 shot damage (two levels). Movement, collection and reloading continue. Only an explicit next-wave command starts combat. Restart clears all run-local progress.

The preview offers four weapons on fresh-run initialization. Refill quantities, emergency rounds and per-level damage bonuses follow the selected weapon. A Scattergun upgrade adds 2 per ray. Prices and the two-level cap follow the MVP economy.

Phase 07D keeps progression for the page session. Salvage Yard unlocks Pumping Station and Scattergun. Pumping Station unlocks Freight Depot and Pulse Launcher. All three clears complete the campaign. The highest cleared difficulty and fastest result at that difficulty are tracked per map. Preview runs and defeats grant no unlocks. See the [Phase 07D report](../phase-reports/07d-campaign-and-difficulty.md).

Version 1 stores best clears per map and difficulty, plus endless best waves. Access is derived from validated campaign records. Explicit reset clears only DeadZone progression. Incompatible records are protected and storage failures retain in-memory play. Retry save writes the latest pending improvement on request. Reset cancels a pending retry. See the [Phase 07E report](../phase-reports/07e-endless-mode-and-persistence.md).
