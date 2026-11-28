# Phase 01 technical foundation

**Status** — Local tooling is in place. Phase 01 remains incomplete until the developer implements the scene and it passes browser verification and independent review.

The development branch started clean at the approved baseline `57416410d371ccab4cc042e0f3ce1ac6e9819bc1`, also tracked by `origin/main`. The baseline and internal Codex refs were preserved. Git attributes use LF for text and CRLF for Windows batch files. The assistance table was repaired.

Codex wrote the configuration, shell, TypeScript configuration test and documentation. npm generated the lockfile. The browser shell imports CSS, provides a viewport and displays a development label. The developer owns the upcoming scene and its procedural assets. The asset registry remains empty.

## Developer rendering exercise

| Concept | Role in the DeadZone smoke test |
| --- | --- |
| Scene | Holds the background, objects and lights. |
| OrthographicCamera | Defines a viewing box. An object's projected size is independent of distance. |
| WebGLRenderer | Draws the scene from the camera into a canvas using WebGL 2. |
| Geometry, material and mesh | Geometry supplies shape, material defines the surface response, and a mesh places both in the scene. |
| AmbientLight and DirectionalLight | Ambient light keeps dark faces readable. Directional light makes the box faces distinct. |
| Coordinates | Use Y for height and XZ for the ground. Equal positive camera offsets on X, Y and Z looking toward the origin give 45° yaw and about 35.3° elevation. |
| Animation loop | Draws the scene once per browser frame. |
| Canvas resize | CSS sets the display size, the renderer sizes the drawing buffer, and the camera sets the matching viewing box. |
| Resource disposal | The scene setup owns cleanup of the loop, listener, canvas and GPU allocations. |

1. Keep `src/main.ts` as the entry point. Locate and validate `#viewport`. Write scene setup in the entry or a small module under `src/rendering/`. Set a dark neutral background, aim the camera at the origin and set clipping planes that contain the box and visible plane.
2. Make a plane and rotate it from XY into XZ. Raise a box by half its height so it sits on the plane. Choose separate lit materials. Add moderate ambient light and brighter directional light from an angle different from the camera.
3. Construct the WebGL renderer in a guarded initialization step and append its canvas to the viewport. On failure, show a readable WebGL 2 support message and release resources already allocated.
4. Measure the viewport in CSS pixels and skip zero-sized measurements. Cap device pixel ratio at a practical value, such as 2. Resize the renderer's drawing buffer while leaving CSS in control of display size.
5. Keep the camera orientation and target stable. Pick minimum width and height in world units. For aspect `a = width / height`, choose vertical span `max(minHeight, minWidth / a)` and horizontal span `verticalSpan * a`. Set symmetric half-spans and update the projection matrix. Run before the first frame and when the viewport changes. If extracted, test square, wide and tall input without WebGL. Minimum spans of 8×8 yield 16×8 at aspect 2 and 8×16 at aspect 0.5.
6. Start the loop after initialization. On teardown, stop the loop, remove the resize listener and canvas, and dispose of geometry, materials and renderer. Register the same cleanup for hot reload if using Vite's disposal hook.
7. Check the ground, distinct box faces and readable label in Chrome. Resize between wide and narrow layouts, refresh, inspect the console, and exercise initialization failure. Repeat in Edge and Firefox for compatibility.

[Three.js orthographic camera](https://threejs.org/docs/pages/OrthographicCamera.html) · [Three.js WebGL renderer](https://threejs.org/docs/pages/WebGLRenderer.html)

## Installed toolchain

Windows verification used Node.js 22.22.2 and npm 10.9.7. The project and CI use the Node 22 line with a minimum of 22.13. Registry metadata was checked first. Vite 8 is in Vitest 5's peer range and TypeScript 6.0.3 is below typescript-eslint's 6.1 peer ceiling. Installation succeeded with strict engine and peer checks enabled.

| Package | Installed version |
| --- | --- |
| Three.js and Three.js types | 0.187.0 |
| Node types | 22.20.7 |
| TypeScript | 6.0.3 |
| Vite | 8.4.0 |
| Vitest | 5.1.2 |
| ESLint | 10.16.0 |
| typescript-eslint | 8.74.0 |
| Prettier | 3.10.1 |

## Verification

| Check | Result |
| --- | --- |
| npm ci | Passed. Installed 139 packages from the lockfile. |
| npm run typecheck | Passed in strict mode. |
| npm run lint | Passed. |
| npm run format:check | Passed for source, config and workflow. Existing Markdown is outside Prettier's scope. |
| npm run test | Passed and exited. One configuration test verified strict/no-emit behavior and source, config and test inclusion. |
| npm run build | Passed. Vite emitted HTML, CSS and JavaScript. |
| npm audit --json | Passed. Zero reported vulnerabilities. |
| Browser shell | In-app browser loaded and refreshed http://127.0.0.1:5173/. The label was visible, the viewport filled 360×640 and 1000×600, and no console warnings or errors were captured. Chrome automation was unavailable. |
| WebGL scene | Pending developer implementation. Canvas sizing, geometry, lighting, projection and failure handling are awaiting the rendered scene. |
| GitHub Actions | Workflow configured for main and phase-branch pushes and pull requests. It checks out with read-only contents access and runs the local checks after npm ci. Remote execution is pending an authorized push. |

## Repository and phase boundary

The foundation adds the root HTML and tooling files, npm manifest and lockfile, the Git attributes policy, the workflow under .github/workflows, the CSS entry and stylesheet under src, the unit test under tests/unit, and this report. AGENTS.md, README.md, the project brain, three numbered specs and the AI log have focused documentation updates. The phase changes remain local and unstaged.

The next review should cover the developer-authored scene, a browser smoke test and any pure camera math tests introduced with the scene. Suggested commit boundaries are the verified tooling baseline and the developer's verified rendering smoke test. After Phase 01 review and approval, Phase 02 can build on the scene with lifecycle, timing, pause/resume and teardown.
