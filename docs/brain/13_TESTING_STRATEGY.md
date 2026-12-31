# Testing strategy

Use Vitest for rules with fixed inputs and integer tick counts. Pass in controlled random choices for spawn and reward tests. Check observable outcomes such as health, position, purchases and wave transitions. Exercise integrated run state from a fresh start through victory, defeat and restart.

Use manual browser checks for projection, camera occlusion, input focus, actual audio activation, resize and storage behavior. For performance, record build, browser, hardware, arena, enemy count, duration and frame times. Use a provisional target of 60 FPS on a documented reference machine. Record the machine's CPU, GPU, memory and display resolution when measuring. Final performance budgets remain open.

From Phase 01, run type check, lint, formatting check, tests and production build as each becomes applicable. CI repeats the same commands. Record actual command, result and unresolved failures in the phase report. Phase 00 checks concern file inventory, links, scope and repository state. The first Vitest check parses the actual TypeScript project to protect strictness, no-emit behavior and source inclusion. Project fixture corners through the camera in the existing regression tests. Phase 02 adds controlled timestamps, a fake frame scheduler and DOM-free event-target tests for clock, runtime, simulation and input. Browser verification covers viewport layout, lifecycle controls, WebGL loss and recovery, failure messaging and hot reload.

Phase 03 combines deterministic fixed-tick movement and collision tests with real browser input, controlled frame sequences, hardware-rendered screenshots and repeated WebGL recovery checks.

Phase 04 verifies combat rules in pure simulation tests and click-time aim in event-target tests. Browser checks exercise combat at DPR 1 and 2 and compare the target meter with the elimination state on the same rendered frame.

Phase 05 pairs deterministic navigation, evasion and damage-boundary assertions with browser input, viewport, lifecycle and short frame-time checks. See the [verification record](../phase-reports/05-enemy-ai.md).

The survival suite drives three waves through normal simulation commands, including proximity collection, a paid upgrade and restart. It also checks target ties, blocked spawn retries, pending-spawn transitions, actor clearance and search fairness. Browser verification uses real game controls with controlled timestamps. See the [Phase 06 report](../phase-reports/06-survival-mvp.md).

Use fixed-step tests for automatic fire, spread order, projectile sweeps and hostile ownership, charge direction and collision, and a complete mixed preview. Browser checks cover the fresh-run selector, each weapon and context recovery with active projectiles.

Boss acceptance includes flood fills at every content radius, command-driven preview victories, mixed-owner pool saturation, both desktop browsers and matching resource measurements across map changes. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Campaign verification includes all three ten-wave Normal clears through real commands, representative Easy and Hard gameplay, spawn timing and damage scaling assertions, progression isolation, and one terminal event per attempt. See the [Phase 07D report](../phase-reports/07d-campaign-and-difficulty.md).

Endless acceptance distinguishes actual command-driven play beyond wave ten from synthetic long-run lifecycle stress. Browser recovery evidence covers earned unlocks, best-wave reload, reset and unavailable storage. See the [Phase 07E report](../phase-reports/07e-endless-mode-and-persistence.md).

Phase 07F verifies all six additional Easy and Hard campaign clears, the five outstanding boss loadouts, and the three Endless milestones. It reports actual gameplay separately from fixture-driven storage checks and synthetic rendering workloads. See the [Phase 07F report](../phase-reports/07f-integration-and-verification.md).

[Phase 08G integration](../phase-reports/08g-production-presentation-integration.md) extends the production browser driver with countdown, shop focus, duplicate order, Endless advance and reset checks. Run tests/browser/production-ui.mjs with an external Playwright module against Vite. Keep isolated saved-progress fixtures separate from earned campaign records. Use a built preview to verify development controls are absent.

[Phase 09A](../phase-reports/09a-performance-investigation-and-baseline.md) records the headed AC reference baseline. Separate browser frame intervals, timed simulation, CPU render submission and confirmed GPU timing. Document occupancy, warm-up, sample duration and termination. Use matched repeats, align trace marks to the page clock, and isolate replay fixtures and traced versus untraced runs. Treat post-warm-up heap trends as evidence only when matched-state retention is verified.

Phase 09B compares independently built production entries and separately instrumented live simulations. Use fresh browser contexts, alternate build order, log power state and compare startup and scene timings independently. Bound retained frame samples, and label forced-GC samples and lifecycle boundaries when comparing retention. The production loading contract runs against Vite preview via tests/browser/gameplay-loading.mjs.

The Phase 09B geometry contract scans every raised vertex and asserts per-mesh extrema against the original bounds. Keep the default Vitest command as the reference and record repeat results under the stated power and load conditions. The production browser contract checks the maximum pending frame count through cancellation, resume, restart and return to title.

[Phase 09C](../phase-reports/09c-sustained-testing-and-release-readiness.md) records the extended browser sessions and the remaining sustained performance gate. Log actual OS foreground ownership alongside trusted browser visibility and frame timestamps. Report tail counts and sampled elapsed time alongside p95. An aggregate passing p95 can coexist with prolonged callback starvation. Keep forced-GC and GPU-query controls in the external harness.

The developer accepted the Phase 09C foreground coverage exception for engineering closeout. For the Phase 10 release candidate, complete uninterrupted 15-minute AC foreground sessions in Chrome and Edge. Verify genuine Firefox visibility transitions or obtain separate developer approval of the documented limitation. Report full-session and verified foreground results separately. Public deployment remains blocked until the release-candidate requirements are satisfied or separately accepted.
