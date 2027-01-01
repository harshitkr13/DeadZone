# DeadZone V1.0.1 release candidate

[Play the published V1.0.0 build in your browser](https://deadzone-emi.pages.dev/)

V1.0.1 is the interim graphics candidate. It adds selectable rendering quality and procedural industrial presentation to the existing campaign and Endless mode. The larger environment, character and visual redesign is planned for V1.1.0 under Phase 12. [V1.0.1 release notes](docs/phase-reports/11h-v1.0.1-release-notes.md) · [Candidate verification](docs/phase-reports/11h-v1.0.1-release-readiness.md).

DeadZone is a single-player isometric 3D survival game. Fight waves of enemies, collect supplies under fire, and spend them between waves on ammunition, healing, or damage upgrades. The original industrial art direction uses procedural machinery, freight containers, salvage structures, characters, and weapons, with a graphite-and-amber interface and synthesized music and sound.

## Play

- Fight through three ten-wave campaign sites: Salvage Yard, Pumping Station, and Freight Depot.
- Choose Easy, Normal, or Hard and use four weapons as your loadout expands.
- Fight five regular enemy archetypes and the Warden and Overlord bosses.
- Unlock Endless mode through the campaign and improve your best wave. Settings and progression are saved locally in the current browser profile. The mode menu includes a progress reset.

| Input | Action |
| --- | --- |
| W, A, S, D | Move |
| Shift | Sprint while stamina lasts |
| Mouse | Aim at a point on the ground |
| Primary mouse button | Fire. Hold for automatic weapons. |
| R | Reload |
| Escape or Pause | Open the pause menu to resume, change settings, restart, or return to title |

The runtime pauses when the window loses focus, the tab is hidden, or WebGL is lost. Resume explicitly when play is available again. Audio activates after a trusted input gesture. The local candidate's Settings include Graphics Quality, separate volume controls, reduced motion and a larger combat HUD. Low is the current default.

## Architecture

Strict TypeScript and Vite power the browser application. Three.js renders the procedural scenes through an orthographic camera. A 60 Hz fixed-step simulation owns movement, combat, waves, and grid-based enemy navigation. The renderer and HTML/CSS interface read simulation state, and Web Audio synthesizes the score, ambience, and effects in the browser. Gameplay loads on demand after the title interface. Progression uses versioned local storage, and the deployment is a static site.

See the [architecture specification](docs/brain/04_ARCHITECTURE.md), [technology stack](docs/brain/03_TECH_STACK.md), and [project brain](docs/brain/brain.md).

## Local development

Use Node.js 22.13 or later within major version 22 and npm. From the repository root, run:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. The dev server also provides diagnostics and scenario selectors at `/?preview`.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check TypeScript without emitting files. |
| `npm run lint` | Run ESLint. |
| `npm run format:check` | Check formatting. |
| `npm run test` | Run Vitest. |
| `npm run build` | Build the static site into `dist/`. |
| `npm run preview` | Serve the production build locally. |

## Testing and performance

The V1.0 release baseline passed **236 tests across 24 files**, with zero findings in both dependency audits. Chrome and Edge production smoke tests covered campaign entry, movement and combat, wave advancement, pause and restart, audio activation, settings and progression persistence, and canvas cleanup. [Release verification](docs/phase-reports/10a-release-candidate-verification.md) · [Production smoke tests](docs/phase-reports/10b-controlled-production-deployment.md).

Deferred loading reduced initial decoded JavaScript from 637,622 to 63,953 bytes in the matched Phase 09 baseline. The accepted Chrome sample averaged 59.93 FPS with a 16.8 ms p95 frame interval over 605.20 seconds of verified foreground gameplay on AC. The 15-minute foreground AC runs in Chrome and Edge and the genuine Firefox visibility transition remain unverified for V1.0. Historical frame stalls remain unexplained, and Vite still warns about the 574.92 kB deferred gameplay chunk. [Optimization results](docs/phase-reports/09b-performance-optimization.md) · [Sustained testing](docs/phase-reports/09c-sustained-testing-and-release-readiness.md).

## Deployment and credits

V1.0 is hosted at [deadzone-emi.pages.dev](https://deadzone-emi.pages.dev/) on Cloudflare Pages Free using manual Direct Upload. The live site serves the verified eleven-file production archive. See the [deployment record](docs/phase-reports/10b-controlled-production-deployment.md) and [V1.0 release notes](docs/phase-reports/10c-v1.0-release-notes.md).

Harshit Kumar is the publisher and directed and reviewed the project. OpenAI Codex contributed substantially to implementation, tests, and documentation and authored original procedural visuals, effects, music, and sound synthesis. See [credits](public/CREDITS.txt), the [AI assistance log](docs/AI_ASSISTANCE_LOG.md), and the [asset registry](docs/ASSET_REGISTRY.md).

The [portfolio distribution terms](public/LICENSE.txt) permit free viewing and gameplay of the authorized hosted release. They do not grant additional rights to reuse or redistribute first-party material. [Third-party notices](public/THIRD_PARTY_NOTICES.txt) preserve applicable upstream terms.
