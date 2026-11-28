# Technology stack

| Approved choice | Purpose and boundary |
| --- | --- |
| Three.js with WebGL | Render meshes and lighting through an isometric orthographic camera. Keep renderer objects out of gameplay rules. |
| Strict TypeScript and Vite | Check domain contracts and serve or bundle the browser client. Run type checking explicitly alongside the build. |
| HTML and CSS | Build menus, HUD and settings using native controls. |
| Lightweight custom collision | Simple XZ-plane shapes suit the constrained arena and avoid a physics-engine dependency. |
| Finite state machines and A* | Make enemy transitions inspectable and routes around static obstacles testable. |
| Web Audio API or native browser audio | Trigger effects from gameplay events after user interaction. Choose the adapter during audio work. |
| localStorage | Small versioned progress records on one browser profile. Handle denied storage. |
| Vitest | Exercise rules in memory with controlled inputs and time. |
| ESLint, Prettier and GitHub Actions | Share lint and formatting rules and run repeatable checks on approved repository changes. |
| Blender or original procedural geometry | Retain editable sources and document ownership. |

Use npm and retain package-lock.json. Develop on Windows using Google Chrome as the primary browser. Check compatibility in Microsoft Edge and Firefox. The foundation pins direct packages and uses the npm lockfile. The supported Node.js line is 22.13+ within major version 22, also used by CI. Direct Node declarations support the tooling and test files. See the [Phase 01 report](../phase-reports/01-technical-foundation.md) for installed versions and verification. Record significant additions with their cost, purpose and developer approval.
