# DeadZone

DeadZone is a planned single-player, isometric 3D survival game for the browser. Players fight waves, collect resources between encounters and choose upgrades to survive the next wave.

**Project status** — The local [survival MVP](docs/phase-reports/06-survival-mvp.md) opens in wave one of three. Move with WASD, sprint with Shift, aim and click to fire, and press R to reload. With all ammunition exhausted, R draws six emergency reserve rounds and starts a reload. Walk over green supply markers, spend supplies between waves and choose Start next wave. The shop also accepts 1 for ammunition, 2 for health, 3 for damage, and N to continue. Restart begins a fresh run.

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

Choose **Original MVP** for the Pursuer-only run. Use **Fresh run** to select one of four weapons for the mixed-enemy preview, then choose **Start fresh run**. Hold primary fire for the Rapid Carbine. The other weapons fire on a press. Restart keeps the active run and weapon selection. [Phase 07B report](docs/phase-reports/07b-weapons-and-enemy-expansion.md)

Choose **Pumping Station** or **Freight Depot** and a weapon under **Fresh run** to play a three-wave boss preview. Restart keeps your selection. The original Salvage Yard MVP remains the default. [Maps, boss mechanics and verification](docs/phase-reports/07c-maps-and-boss-encounters.md).

Choose **Campaign** under **Mode** to play ten-wave versions of all three maps. Start with Salvage Yard, a Starter Pistol or Rapid Carbine, and Easy, Normal or Hard. Map clears unlock the next map and weapon. See the [Phase 07D report](docs/phase-reports/07d-campaign-and-difficulty.md).

Clear all three campaign maps to unlock **Endless**. Campaign clears and endless best waves are saved on the current browser. Reload starts fresh gameplay with saved unlocks. Use **Reset progress** in the campaign selector to erase DeadZone progression after confirmation. [Phase 07E report](docs/phase-reports/07e-endless-mode-and-persistence.md).

For integrated gameplay evidence and a developer playtesting checklist, see the [Phase 07F report](docs/phase-reports/07f-integration-and-verification.md).
