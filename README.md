# DeadZone

DeadZone is a planned single-player, isometric 3D survival game for the browser. Players fight waves, collect resources between encounters and choose upgrades to survive the next wave.

**Project status** — Phase 04 is merged. In the local [Phase 05 encounter](docs/phase-reports/05-enemy-ai.md), one Pursuer tracks the player around Salvage Yard cover. Move with WASD, sprint with Shift, aim with the mouse, click to fire and press R to reload. Evade the amber windup or put cover between the actors. Restart resets both participants.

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

Use the diagnostic panel to pause, resume or restart. Escape toggles pause outside interactive controls. The runtime pauses when the window loses focus, the tab becomes hidden or WebGL is lost. Resume explicitly once the tab is visible and WebGL is ready.

See the [Phase 02 report](docs/phase-reports/02-core-game-engine.md) for timing, input and verification. The [Phase 01 report](docs/phase-reports/01-technical-foundation.md) records the rendering baseline.
