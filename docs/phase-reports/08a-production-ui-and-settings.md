# Phase 08A — Production UI and settings

## Delivery

The title opens before a renderer is allocated. Play leads to mode selection, setup, combat, intermission and results. Pause opens settings, resume, restart and main-menu actions. Destructive actions require confirmation. Retry constructs a newly validated attempt. The Vite development server retains the original selectors and diagnostics at `/?preview`.

The native dialog in `production.ts` owns transient navigation and returns focus to the invoking control or canvas. Site, difficulty, weapon and record data come from existing configured definitions and CampaignSession. The setup screen explains locked choices and calls `prepare` before disposing an attempt. Claimed outcomes supply results, time and record changes. Endless wave checkpoints are saved during the attempt. The result screen distinguishes record improvement during this attempt from earlier records.

The HUD reads health, stamina, ammo, reload, enemies, warning, boss health, currency and wave state from player snapshots. Stable DOM nodes receive changed values. Shop purchases use the existing fixed-step command queue. The overlay disables actions after dispatch until authoritative state changes. Resume clears input. A read-only encounter-state argument also blocks held inputs when a catch-up frame crosses a wave boundary before the HUD draws. The runtime owns the sole canvas, gameplay frame chain and context recovery.

## Presentation and preferences

Graphite surfaces, warm white display type, amber actions, red danger cues and compact monospace labels share CSS tokens. The original static crane-and-yard illustration has no animation or external requests beyond the bundled artwork. On narrow displays the title stacks over the buttons and the HUD keeps the center free. The screenshot review caught wordmark clipping and a character encoding issue in setup and shop copy. Both were corrected.

`deadzone.interface.v1` stores version 1 and two validated booleans. Reduced motion removes button transitions and respects the OS preference. Large HUD increases combat type and meter dimensions. Reset to defaults affects this record alone. Invalid data falls back to defaults, and failed writes retain session preferences. The final approval limits settings to working capabilities. Audio controls await Phase 08F playback. Mouse aim uses absolute ground projection.

## Verification

Preflight confirmed the local-only phase branch, base commit `c1b8733d241306d9ecd2a8c67d0d511fccbdd577`, tree `9684d3eabf59bae6fa37276c9202cf18eec6ffcb`, 22 commits on main, seven merged PRs and the private DeadZone origin. Local and remote main matched. No dependency, lockfile or CI workflow changes.

The inherited full suite timed out twice in the audit. The easy test runs three complete campaign maps, ten Endless checkpoints and a replay. Its control driver recomputed routes over an immutable grid even when both cell indices repeated. The test-local cache reuses the last identical query. Simulation steps, unlock requirements, assertions and the five-second timeout remain intact. The inherited suite then passed 191/191. The final suite passed 198/198 across 17 files. This addresses redundant driver work; wall-clock timings still depend on machine load.

Chrome and Microsoft Edge ran the external Playwright driver against Vite. It drove the original gameplay frame callback with deterministic elapsed time, actual input events and UI actions. Each browser played an Easy Rapid Carbine Salvage Yard campaign through nine shops, ten waves and 60 eliminations, earned the next site and weapon, retried at full health, reached defeat and returned to the title. The driver checked duplicate purchase dispatch, blocked input and focus restoration, invalid configuration, pause/settings, WebGL loss and deliberate resume. A validated local fixture supplied the two remaining map clears for the separate unlocked-Endless check. Title, setup and HUD were exercised at 360 × 640, 768 × 1024, 1000 × 600, 1280 × 720, 1440 × 900 and 1920 × 1080.

Both browsers also launched the Vite production build with the preview query, started and paused a production run, and confirmed the development readout was absent. The same query opened diagnostics on the development server.

Before screenshots are in `%TEMP%/deadzone-phase02-browser-qa/08a-baseline-*.png`. After screenshots are in `%TEMP%/deadzone-phase08a/{chrome,msedge}/`. Files include title, setup and HUD by width plus settings, pause, shop, victory and defeat. To repeat the browser driver, start Vite locally, set `DEADZONE_URL` to its URL and `PLAYWRIGHT_MODULE` to an installed Playwright module URL, then run `node tests/browser/production-ui.mjs chrome` or substitute `msedge`.

Typecheck, lint, format check, Vitest, Vite build, full and production npm audits, dependency listing, Git whitespace check and short status each exited 0 in final verification. Both audits reported zero vulnerabilities. Vite retained its large-chunk warning, with the main gameplay chunk about 600 kB minified. Prior performance limitations remain. These browser checks do not establish human visual acceptance, comprehensive assistive-technology coverage, touch gameplay or a new performance benchmark.

## Exact affected files

- `README.md`
- `docs/AI_ASSISTANCE_LOG.md`
- `docs/ASSET_REGISTRY.md`
- `docs/brain/11_UI_UX_DESIGN.md`
- `docs/phase-reports/08a-production-ui-and-settings.md`
- `index.html`
- `src/core/gameRuntime.ts`
- `src/core/mountGame.ts`
- `src/development.ts`
- `src/input/inputManager.ts`
- `src/main.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/styles/production.css`
- `src/styles/yard.svg`
- `src/ui/combatHud.ts`
- `src/ui/preferences.ts`
- `src/ui/production.ts`
- `tests/browser/production-ui.mjs`
- `tests/unit/integration07f.test.ts`
- `tests/unit/interface08a.test.ts`

Codex authored the implementation, original menu illustration, automated checks and report under developer approval. The next proposed assignment is a developer-reviewed Phase 08B environment and character art direction pass.
