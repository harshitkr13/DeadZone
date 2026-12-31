# DeadZone project brain

Phase 00 is complete and reviewed. The original baseline was hosted privately on GitHub. Phase 01 is merged and its hosted CI passed. Phase 02 is merged. Phase 03 is merged. The [Phase 04 combat system](../phase-reports/04-combat-system.md) is merged. See the [Phase 02 report](../phase-reports/02-core-game-engine.md). The numbered specifications record the approved scope and platform choices. Unconfirmed bindings, encounter rules and tuning remain proposals.

## Specifications

1. [Product requirements](01_PRODUCT_REQUIREMENTS.md)
2. [Game design](02_GAME_DESIGN.md)
3. [Technology stack](03_TECH_STACK.md)
4. [Architecture](04_ARCHITECTURE.md)
5. [Game engine](05_GAME_ENGINE.md)
6. [Player system](06_PLAYER_SYSTEM.md)
7. [Combat system](07_COMBAT_SYSTEM.md)
8. [Enemy AI and navigation](08_ENEMY_AI.md)
9. [World design](09_WORLD_DESIGN.md)
10. [Progression and persistence](10_PROGRESSION_SYSTEM.md)
11. [UI and UX](11_UI_UX_DESIGN.md)
12. [Asset guidelines](12_ASSET_GUIDELINES.md)
13. [Testing strategy](13_TESTING_STRATEGY.md)
14. [Git workflow](14_GIT_WORKFLOW.md)
15. [Development roadmap](15_DEVELOPMENT_ROADMAP.md)
16. [Acceptance criteria](16_ACCEPTANCE_CRITERIA.md)
17. [Licensing and submission requirements](17_LICENSING_REQUIREMENTS.md)

## Project records

Follow [collaboration rules](../../AGENTS.md). Record material design decisions in [decisions](../decisions/), actual milestone evidence in [phase reports](../phase-reports/), assistance in [the AI log](../AI_ASSISTANCE_LOG.md) and provenance in [the asset registry](../ASSET_REGISTRY.md).

## Open decisions

Before measuring the provisional 60 FPS target, document the reference machine. Final performance budgets, exact key bindings, upgrade balance, later map identities, boss placement and unlock order remain open. The developer will choose the distribution license and verify submission and AI-assistance terms before relying on RustLabs eligibility.

The local [Phase 05 encounter report](../phase-reports/05-enemy-ai.md) records Pursuer behavior, verification and review limits.

Phase 05 is merged. The local [Phase 06 survival implementation](../phase-reports/06-survival-mvp.md) adds three waves, collectible supplies, intermission purchases and run outcomes.

Phases 06 through 09 are merged. The developer granted conditional engineering acceptance for [Phase 09C](../phase-reports/09c-sustained-testing-and-release-readiness.md#conditional-engineering-acceptance-and-final-phase-09-review). The [Phase 10A release-candidate report](../phase-reports/10a-release-candidate-verification.md) records passing build and dependency verification, outstanding browser and distribution gates, and a proposed manual deployment plan. Public deployment remains blocked.

The developer explicitly approved public visibility for harshitkr13/DeadZone for Phase 09C and all subsequent phases. Historical phase records describe visibility at the time they were written. The developer removed RustLabs submission from scope, accepted the browser coverage exceptions for the portfolio release, and approved manual Cloudflare Pages Free hosting. Publisher Harshit Kumar confirmed the first-party distribution rights and approved the [portfolio distribution terms](../../public/LICENSE.txt). The candidate is ready for local commit and controlled deployment. Both actions require separate authorization. [Final Phase 10A acceptance](../phase-reports/10a-release-candidate-verification.md#final-developer-acceptance-and-controlled-deployment-preparation).

Phase 10A was committed locally. Phase 10B deployed the approved V1.0 archive via Cloudflare Pages Free manual upload. The [live portfolio game](https://deadzone-emi.pages.dev/) passed Chrome and Edge production smoke tests. The [deployment record](../phase-reports/10b-controlled-production-deployment.md) records the production identity, checksums and accepted limitations. Final release review is pending.
