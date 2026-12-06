# Acceptance criteria

| Gate | Evidence required |
| --- | --- |
| Phase 00 handoff | Inspect workspace and Git. Confirm both root files, master index, all 17 numbered specs, two registers, and decision and phase-report directories. Resolve every local Markdown link. Confirm only documentation was created. Deliver the 13-part handoff and stop. |
| Phase 01 foundation | Preserve the approved baseline. Verify npm ci, strict TypeScript, lint, format check, meaningful tests and build. Visually verify the procedural smoke-test scene, resize, refresh and browser console. Prepare CI and record execution status and AI contributions. |
| Phase 02 core engine | Verify one frame chain, bounded fixed simulation, runtime transitions, pause/resume and restart, stale input clearing, context recovery, resize while paused, teardown and actual diagnostics. Preserve the Phase 01 rendering tests and record local, browser and hosted CI evidence separately. |
| First playable | In the browser, traverse the arena, aim, fire, hit the target, observe ammo decrement and recover starting state after reset. |
| MVP | In one run, clear successive waves, collect a resource, buy an upgrade and win. In a second run, lose and restart with fresh vitals and inventory. Verify three waves with exactly one map, enemy archetype and weapon. |
| Production gameplay | Play each campaign map through ten waves. Inventory five enemy archetypes, four weapons and two bosses. Exercise all difficulties, endless mode, unlocks, reload, settings and audio. |
| Release | Clean build and CI results, browser playthrough evidence, performance measurements against agreed budgets, asset registry reconciliation, source/history and AI disclosure audit, developer sign-off. |

Record observations, build identity and failures under [phase reports](../phase-reports/) as work progresses. The [roadmap](15_DEVELOPMENT_ROADMAP.md) defines intermediate exits. An acceptance target is complete only when evidence exists.

Phase 03 engineering evidence covers movement, aim, sprint, world containment, UI and recovery. The developer reviews movement feel and approves the next phase separately.

Phase 04 engineering evidence is recorded in the [combat report](../phase-reports/04-combat-system.md). Developer gameplay feedback and Git approval remain separate.

Phase 05 review covers one collision-safe Pursuer, bounded route search and retry, avoidable contact attacks, hitscan elimination, defeat and restart. The [implementation report](../phase-reports/05-enemy-ai.md) records evidence and remaining limits.

Survival MVP evidence must include a three-wave run with actual purchases and victory, a defeat and clean restart, safe multi-enemy navigation, and documented final-wave measurements. See the [Phase 06 report](../phase-reports/06-survival-mvp.md).

Phase 07B evidence includes the original three-wave MVP, a mixed three-wave preview with five archetypes, four weapons exercised through browser input, and bounded projectiles, navigation and feedback.

Phase 07C review evidence covers both playable boss previews through victory, every weapon against both boss colliders, warning timing, WebGL recovery and map-specific clearance. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Phase 07D evidence covers three sequential map clears, session unlocks, three effective difficulties, preview isolation, and reset of the current encounter without loss of session progression. See the [Phase 07D report](../phase-reports/07d-campaign-and-difficulty.md).

Phase 07E requires validated reload recovery, continued play beyond endless wave ten, authoritative best-wave checkpoints and bounded active wave memory. See the [Phase 07E report](../phase-reports/07e-endless-mode-and-persistence.md).

Phase 07F collects integrated evidence for campaign difficulties, boss loadouts, Endless milestones, persistent progression, browser lifecycle and bounded rendering. See the [Phase 07F report](../phase-reports/07f-integration-and-verification.md).
