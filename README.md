# DeadZone

DeadZone is a planned single-player, isometric 3D survival game for the browser. Players fight waves, collect resources between encounters and choose upgrades to survive the next wave.

**Project status** — The [production interface](docs/phase-reports/08a-production-ui-and-settings.md) opens on the title screen. Choose Play, Campaign, a site, difficulty and weapon. Move with WASD, sprint with Shift, aim with the mouse, fire with primary click and reload with R. Collect supplies and spend them between waves. Campaign clears unlock more sites, weapons and Endless mode.

Start with the [project brain](docs/brain/brain.md) for scope and design, the [roadmap](docs/brain/15_DEVELOPMENT_ROADMAP.md) for delivery order and [AGENTS.md](AGENTS.md) for collaboration rules. Codex implements approved phases. The developer reviews decisions and authorizes phase transitions and Git operations.

## Local development

Use Node.js 22.13 or newer within the Node 22 release line and npm. From the repository root, run:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. Chrome is the primary development browser. Edge and Firefox are compatibility targets.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check strict TypeScript without emitting files. |
| `npm run lint` | Run ESLint. |
| `npm run format:check` | Check formatting of source, tooling and workflow files. |
| `npm run format` | Apply Prettier to the same files. Existing documentation retains its formatting. |
| `npm run test` | Run Vitest once and exit. |
| `npm run test:watch` | Re-run tests while developing. |
| `npm run build` | Build the site into `dist/`. |
| `npm run preview` | Serve the production build locally. |

Use Escape or Pause during play. Resume, change settings, restart or return to the title from the pause menu. The runtime pauses when the window loses focus, the tab becomes hidden or WebGL is lost. Resume explicitly once the tab is visible and WebGL is ready.

See the [Phase 02 report](docs/phase-reports/02-core-game-engine.md) for timing, input and verification. The [Phase 01 report](docs/phase-reports/01-technical-foundation.md) records the rendering baseline.

The development server also exposes the original diagnostics and scenario selectors at `/?preview`. See the [weapon](docs/phase-reports/07b-weapons-and-enemy-expansion.md), [boss](docs/phase-reports/07c-maps-and-boss-encounters.md), [campaign](docs/phase-reports/07d-campaign-and-difficulty.md) and [persistence](docs/phase-reports/07e-endless-mode-and-persistence.md) reports for details. Settings and progression are local to this browser. Reset progress is available in mode selection.

For integrated gameplay evidence and a developer playtesting checklist, see the [Phase 07F report](docs/phase-reports/07f-integration-and-verification.md).
