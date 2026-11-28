# Phase 01 technical foundation

The reviewed tooling milestone preceded the revised authorization. Codex then implemented the renderer under developer approval. The developer retains decision, review and Git authority. Historical contributions are recorded in the AI assistance log.

## Rendering implementation

The entry mounts one scene and registers Vite hot-reload disposal. A 6-unit square ground plane lies in XZ and a 1.6-unit amber box rests on it. Ambient and directional lighting distinguish its faces. The orthographic camera looks toward the origin from equal positive XYZ offsets. The shorter viewport axis always spans ten world units, enough to contain the projected ground diagonal. Invalid viewport dimensions skip rendering. The renderer uses antialiasing and a pixel ratio cap of two. CSS owns display size. Initial draw, resize observations and window resize events redraw the static frame. No animation callback is needed.

Initialization and draw failures dispose acquired resources and show an accessible WebGL support message. Teardown disconnects the observer, removes the listener and canvas, and disposes geometries, materials and renderer. Repeated teardown is safe. Both procedural assets are recorded in the registry.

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

## Final verification

Chrome and Edge rendered real WebGL 2 through the SwiftShader software backend at 360×640, 1000×600 and 1440×900. Each resize produced one correctly sized canvas. Chrome screenshots show the full ground and separate illuminated faces on the cube. Both browsers passed refresh, repeated disposal and deliberately failed WebGL initialization with a visible alert and no canvas. Normal application logs were clean. Screenshot readback produced Chromium driver performance warnings. Firefox and hardware GPU performance remain unverified. The verification server was stopped.

Type checking, lint, format check, test, build, audit, dependency tree, Git whitespace and status commands exited 0. Two test files passed with 17 passing and zero failing tests. The configuration test is preserved. The new cases cover symmetric camera bounds, four aspect ratios, invalid dimensions and DPR limits. The audit reported zero vulnerabilities. Vite warned that the minified JavaScript chunk is 531.65 kB (131.67 kB gzip). The unchanged lockfile had already passed a clean install in the preceding review.

Official checkout and setup-node v6 revisions were verified against upstream Git tags and pinned. Hosted Ubuntu CI awaits an authorized push. The local branch remains at the approved baseline pending independent review. Suggested future commits are the reviewed tooling milestone followed by the rendering implementation and associated authorization, provenance and verification updates. Phase 02 lifecycle and timing require separate approval.

## Final code review

Two medium-severity lifecycle defects were corrected in developmentScene.ts. Calling mount twice previously accumulated renderers because ownership was local to each call. Each host now releases its previous mount and stale cleanup handles cannot affect the replacement. Context restoration previously had no redraw trigger in a static scene. Loss now displays a notice and restoration redraws after Three.js restores its resources. Teardown removes both listeners. Initialization errors are logged before cleanup.

The existing 17 tests passed alongside two additional clip-space tests in viewport.test.ts that project all ground and box corners through a Three.js camera at extreme portrait and landscape ratios. Chrome and Edge repeated the three viewport checks, reload, same-host remount, stale and repeated teardown, forced initialization failure and real context loss/restoration via the WebGL extension. Both restored desktop screenshots exactly matched their pre-loss frames. Instrumentation observed zero page-side readPixels calls during screenshot captures. The readback warning belongs to the Chromium rendering/capture path. Verification servers were stopped.

All requested regression commands exited 0. Zero audit findings. Production JS is 532.09 kB minified and 131.79 kB gzip. Bundle optimization is deferred to the performance phase. Firefox, hardware GPU performance and hosted CI remain unverified. Phase 01 is ready for a local commit upon authorization. The exact reviewed 21-path foundation milestone is available in Git tree 3fb1094c9486c76cda29edd6261bd17f5a40b63a. Use its contents for the first milestone and the verified rendering delta for the second.
