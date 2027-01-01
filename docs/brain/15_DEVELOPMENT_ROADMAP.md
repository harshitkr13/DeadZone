# Development roadmap

Each phase requires explicit authorization. Codex implements and verifies approved phases. The developer approves decisions, reviews results and provides playtest feedback. Record AI authorship. The exit column states the evidence to collect before progressing.

| Phase | Depends on | Learn first | Implementation and exit evidence |
| --- | --- | --- | --- |
| 00 Planning | Supplied brief | Scope, boundaries, provenance | AI drafts specifications. Developer reviews proposals. Verify the 22 requested documents, links and documentation-only workspace. |
| 01 Technical foundation | 00 and approval | TypeScript strictness, Vite, Git, CI | Approve and commit the documentation baseline first. Set up the client and checks on the foundation branch. Codex implements the WebGL smoke test. Verify the scene in-browser and confirm a fresh npm install can type-check, lint, format-check, test and build. Run remote CI once private repository setup is authorized. |
| 02 Core game engine | 01 | Orthographic projection, frame versus tick time | Codex wires a minimal scene, clock and lifecycle. Scene resizes, pause freezes ticks and resume avoids catch-up bursts. |
| 03 Player and world | 02 | Vectors, ground-plane picking, collision | Codex builds one greybox arena and player input. Verify movement, camera-relative aim, sprint and solid boundaries. |
| 04 Combat system | 03 | Ray intersections, tick cooldowns | Codex adds one weapon and a test target. **First playable prototype:** move, aim and shoot a target, observe damage and ammo use, and reset. |
| 05 Enemy AI and pathfinding | 03–04 | State transitions, grid search | Codex adds one pursuer. Demonstrate a detour around cover and an attack the player can evade. Test unreachable routes. |
| 06 Survival gameplay | 04–05 | Wave state, inventory invariants | Codex integrates waves, drops, purchase and outcomes. **MVP:** complete the three-wave, one-map, one-enemy, one-weapon run and demonstrate defeat and clean restart. |
| 07 Content and progression | Accepted MVP | Data-driven tuning, save versions | Codex expands to production counts, modes and difficulties. Clear ten waves per map, encounter both bosses, continue endless play beyond wave ten and reload an unlock. |
| 08 UI, UX and original assets | 06–07 | DOM focus, audio activation, asset export | Codex finishes menus, feedback, audio, settings and art. Navigate play-to-results, verify settings after reload and trace each shipped asset. |
| 09 Testing and optimization | 07–08 | Profiling, reproducible scenarios | Codex runs regression and device matrix, profiles worst-case encounters and verifies fixes. Meet agreed performance thresholds and close release-blocking defects. |
| 10 Release and submission | 09 | Build verification, rights and attribution | Codex builds from a clean checkout, plays release candidate and audits source, history, disclosures and rights. **Production release:** developer signs off on playable package and evidence. External submission requires authorization. |

Phase 07 integration evidence and carried-forward work are recorded in the [Phase 07F report](../phase-reports/07f-integration-and-verification.md). Hosted CI follows separate publication authorization.

Phase 11 closes the interim V1.0.1 graphics candidate and its verification. The major environment, character and visual redesign is reserved for V1.1.0 under Phase 12 and requires separate implementation authorization. [V1.0.1 readiness](../phase-reports/11h-v1.0.1-release-readiness.md).
