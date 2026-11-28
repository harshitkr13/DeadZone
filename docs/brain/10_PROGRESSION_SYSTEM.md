# Progression and persistence

Separate run inventory (ammo, resources and acquired upgrades) from enduring progress (map or weapon unlocks and best results). Proposed economy awards supplies from eligible enemy defeats. Collect once on contact. A purchase checks balance, availability and upgrade cap, then updates the balance and modifier together. Restart clears run inventory.

At campaign milestones, update enduring progress once and save a small versioned JSON record. Store settings independently of run reset. Validate types, ranges and known identifiers before use. Define migrations when the schema changes. Handle missing or malformed data with defaults and avoid overwriting an unknown newer version. If storage is unavailable, continue in memory and show a save-status message.

Test repeated purchases, insufficient funds, restart, save/load round trips, invalid data and denied writes. Exact unlock order, prices and any mid-run resume feature need a developer decision.
