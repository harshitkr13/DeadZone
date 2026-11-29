# Phase 03 player and world

## Implementation

The application mount samples physical WASD and either Shift before each fixed tick. For the camera offset (10, 10, 10), planar screen-right is (1, -1) / sqrt(2) and screen-up is (-1, -1) / sqrt(2), in XZ coordinates. Commands cancel opposing keys and normalize diagonal input. The player simulation owns position, facing, health, stamina and movement flags. Consumers receive a snapshot. The rotating simulation was retired. The existing frame scheduler still caps elapsed time at 250 ms and executes at most five 60 Hz updates per frame.

Walking and sprinting cover 4 and 6.5 world units per second. The collider radius is 0.4. Health and stamina start at 100. Sprint drains 20/s only while the resolved position moves. Regeneration adds 15/s after one second without a moving sprint. Exhaustion requires releasing Shift once at least one sprint tick is affordable. Restart resets spawn, vitals, exhaustion, inputs and camera. Health is reserved for later combat integration.

The scene converts canvas-relative CSS pixels to normalized device coordinates, casts through the last presented orthographic camera and intersects Y=0. Invalid or coincident targets preserve facing. A pale stripe on the helmet indicates forward. The camera maintains its isometric orientation and approaches its target by a fraction of 1-exp(-8 dt) per frame. Target coordinates stay at least 1.8 units inside the perimeter, allowing some exterior at the edges. Paused redraws use zero elapsed time. The player uses the latest completed tick, so high-refresh displays can repeat poses. Interpolation is deferred pending movement-feel feedback.

A frozen layout defines the 40-unit square yard, center spawn and six rectangular solids. Two receiving crates meet along an edge, an outbound crate anchors the opposite bay, and two walls and a sorting rail define corridors. For each fixed movement, collision sweeps first X and then Z from a valid starting point. It clips against the nearest rounded rectangle cross-section, using the circle chord at the orthogonal offset. Two passes across all solids bound work and support sliding and thin obstacles. Axis order biases the path around corners, particularly for large diagonal displacements. The solver supports valid nonpenetrating starts, uses a 1e-10 world-unit contact tolerance and clips centers to the arena inset by the radius.

The scene owns a shared box geometry, two player geometries and a small palette of shared materials. Restart reuses these assets. Context loss releases GPU associations while retaining CPU objects for restoration. The diagnostics panel samples actual health and stamina with labeled progress elements at lifecycle transitions and its existing half-second cadence.

## Engineering evidence

64 tests passed across six files. The previous 47 cases retain their engine contracts. Cube-specific expectations now check walking distance and player state. New cases cover input basis, invalid aim, walk and sprint distance, exhaustion, regeneration, clipping, thin solids, exact tangency, reset and held state through WebGL recovery. Tests caught floating-point tangency blocking sliding. Browser testing caught an overly broad position copy that overwrote the movement flag. Both corrections are included.

Chrome 158.0.8127.88 and Edge 158.0.4370.45 ran the actual scene at 360 x 640, 1000 x 600 and 1440 x 900. Desktop keyboard and mouse actions verified movement, aiming, sprint, release, pause and restart. With controlled frame timestamps the same browser entry verified crate contact, rail sliding, boundary contact, exhaustion, regeneration and projection after resize. Native WebGL loss and restoration worked twice per browser. Remount, HMR, initialization failure and the single pending runtime callback also passed. The visibility test used controlled events. Screenshots and harnesses are outside the repository.

On Windows 11, Core i5-13500H, Intel Iris Xe via ANGLE D3D11, two 3-second D-key runs per browser used 1000 x 600 at DPR 1. The scene contains approximately 40 meshes and two lights. Chrome averaged 59.98 FPS in both runs with 95th-percentile frame intervals of 17.2 and 17.1 ms. Edge averaged 59.99 and 59.98 FPS with intervals of 16.9 and 17.2 ms. These brief headless development runs establish a hardware baseline. Long sessions, production workloads, genuine hidden-tab transitions and Firefox remain unverified.

Local typecheck, lint, format check, tests, build, dependency tree and audit passed. Audit reported zero vulnerabilities. Vite reported 547.18 kB minified JavaScript and 137.47 kB gzip and retained the chunk-size warning. Hosted Phase 03 CI awaits a separately authorized push.

Codex authored the code, procedural assets, tests and documentation under developer authorization. The developer reviews controls and movement feel before approving Git operations or the next phase. Phase 04 can use the simulation-owned pose, facing and health for the roadmap's starter weapon and test target.

## Final code review

A focused HUD button previously suppressed WASD and Shift after restart or resume. Movement keys now work while the button retains keyboard focus. A window-level pointer release over an overlay could also reactivate world aim because its coordinates were inside the canvas rectangle. Release now clears button state and accepts world aim only for a canvas target. Codex added focused-control and release assertions and checked 450 deterministic sweeps for clearance, containment and independence from obstacle order.

All 66 tests passed across six files. Chrome and Edge repeated desktop input, restart, controlled collision and stamina sequences, all three viewport sizes, repeated context recovery and HMR. The production JavaScript measured 547.29 kB minified and 137.54 kB gzip. Developer feedback on sprint feel, camera tracking and cover readability remains open.
