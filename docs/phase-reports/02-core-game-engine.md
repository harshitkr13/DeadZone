# Phase 02 core game engine

Phase 02 adds a running development fixture to the merged Phase 01 rendering foundation. The clean starting branch was `phase-02/core-game-engine` at `c3b78fac2ebd5fcd33b712755b965463a3d2ab72` with application tree `48bb4bd531c63c4cbadf37172a5b3f992c22ac7f`. The verified remote advertised main and the preserved Phase 01 branch. Phase 01's hosted checks passed on [PR #1](https://github.com/harshitkr13/DeadZone/pull/1). Phase 02 awaits final review and Git authorization.

## Ownership and transitions

| Module | Responsibility |
| --- | --- |
| Browser entry and mount | Compose the runtime, renderer, diagnostics and browser listeners. Replace the previous mount on the same host and register Vite hot-reload disposal. |
| Game runtime | Own state, one animation-frame chain, timing resets and transitions. Cancel and invalidate old callback generations on pause, restart, error and disposal. |
| Fixed-step clock and simulation | Return bounded tick counts and update the cube from elapsed simulation ticks. Both run without DOM or Three.js APIs. |
| Scene | Own camera, canvas, observer, materials, geometries and renderer. Apply an angle supplied by the runtime. |
| Input and diagnostics | Track browser events and expose development controls and measured state. |

Initialization runs once and enters running or paused if initially hidden. Repeated start calls do nothing. Pause freezes simulation, cancels the pending frame and clears timing and input. Repeated pause clears input without changing simulation. Resume only operates from paused with a visible document and available WebGL context. A new frame baseline excludes time spent paused. Restart resets angle, ticks and simulation time and then runs when visible with WebGL available. Restart preserves the existing canvas and renderer. From error or disposed, start, pause, resume and restart have no effect. Dispose is idempotent. Error stops the frame chain and releases input, browser listeners and the renderer. The error panel and its disabled controls remain visible until unmount.

Blur pauses and clears held state. A hidden document additionally blocks resume until visible. Neither focus nor visibility restoration resumes the runtime. WebGL loss pauses simulation and defers drawing. Recovery redraws the held scene and leaves it paused until explicit resume. On loss the scene disposes the GPU associations of the reusable geometry and materials while WebGL is still lost, before Three.js replaces its caches. This avoids attempting to delete stale handles after restoration. Unmount removes diagnostics and safety listeners, releases GPU resources and prevents stale callbacks from touching a replacement.

## Clock, rendering and input

Animation-frame timestamps enter in milliseconds. The accumulator uses seconds and 1/60-second steps. The first valid sample establishes a baseline. Non-finite, negative, repeated or backward timestamps contribute zero and leave the previous valid timestamp intact. The clock accepts at most 0.25 seconds per frame, runs at most five steps and discards excess whole steps while retaining the fractional remainder. Pause, restart and failure clear the accumulator. Rendering uses the latest completed state, so high refresh rates can display the same simulation state twice. The cube spins around Y at π/2 radians per simulation second while staying above the XZ ground. Ordinary render-rate changes preserve rotation speed. Deliberately dropped catch-up ticks reduce simulated time relative to wall time.

Phase 01 framing, lighting, antialiasing and the DPR cap of two are retained. During active frames the runtime draws once after simulation. Resizing marks the view dirty for the next frame or redraws the paused view. Buffer writes occur only when dimensions or DPR change. Context restoration restores the viewport and redraws. Diagnostic frame duration and FPS are means over roughly half a second of observed animation-frame intervals. The displayed 60 Hz is configured simulation frequency. Counters count simulation ticks rather than wall time.

Keyboard uses physical codes. Held codes persist until key release or clearing. A press is consumed once by a simulation step. Unconsumed presses expire after the first step that can see them. Escape is handled immediately outside interactive or editable elements, with repeat presses ignored. Pointer snapshots carry canvas-relative CSS pixels, an inside flag and a button mask. Release, cancellation, lost focus, hidden visibility, pause and restart clear the relevant input. The development-only text hook reads live state for browser verification.

## Next phase

After separate approval, Phase 03 can consume held input on fixed simulation ticks, add camera-relative player movement and ground-plane world interaction, and present resulting simulation state through the existing render boundary.

## Verification and limitations

| Command | Exit code | Result |
| --- | --- | --- |
| npm run typecheck | 0 | Passed strict TypeScript. |
| npm run lint | 0 | Passed. |
| npm run format:check | 0 | Passed. |
| npm run test | 0 | Five files, 43 tests passed, zero failed. All 19 Phase 01 cases were preserved. |
| npm run build | 0 | Passed. The JavaScript bundle warning remains at 539.60 kB minified and 134.50 kB gzip. |
| npm audit --json | 0 | Zero reported vulnerabilities. |
| npm ls --all | 0 | Dependency tree resolved. Platform-specific and unused optional packages were absent as expected. |
| git diff --check | 0 | Tracked and separately checked untracked whitespace passed. |
| git status --short -uall | 0 | Phase 02 changes are unstaged on the original local branch. |

The new tests cover fixed timing at 30, 60 and 120 rendered FPS, invalid samples and configuration, clamp and budget behavior, reset and fractional remainder, cube rotation, one frame chain, stale callbacks, restart, initialization or draw failure, visibility, context recovery, disposal and consumed input edges. Three.js remains the sole direct runtime dependency. The dependency manifests, lockfile and workflow are untouched. Phase 02 hosted CI awaits an authorized push.

Chrome 158 and Edge 158 ran real WebGL 2 through SwiftShader on Windows 11. Both showed the lit ground and rotating cube at 360×640, 1000×600 and 1440×900. Checks covered measured ticks and rotation, frozen angle and ticks during paused resize, resume without a time jump, five immediate restarts with the same canvas, Escape repeat, pointer and key tracking, blur, refresh and real Vite hot reload. Instrumentation saw a maximum of one pending application frame. Forced loss stopped a running runtime. A repeated loss while manually paused restored the same pixels and remained paused. Teardown while lost and stale remount handles also passed. WebGL initialization failure displayed an alert and no canvas. Normal application logs were clean, with Chromium screenshot readback warnings excluded. Headless tab switching kept the page visible, so hidden and visible transitions were exercised through controlled document state and dispatched visibility events.

Short software-rendered windows measured about 31.1 FPS in Chrome and 23.0 FPS in Edge during the browser integration run. These samples characterize the test environment. Hardware performance, the provisional 60 FPS target, Firefox compatibility and RustLabs eligibility remain unverified. The Vite test server was stopped. Browser captures and the temporary Playwright harness live outside the repository.

The runtime, renderer adaptation, tests and documentation were authored by Codex under developer authorization. The asset registry records the existing procedural cube and its code-driven spin. A single coherent future commit is proposed with the message `feat: implement DeadZone core game runtime`.

## Final engineering review

A catch-up frame could continue after disposal or restart inside a tick. The runtime now checks frame generation after the tick callback and draw. A cleanup exception could interrupt later releases and mask the original failure. Mount cleanup guarantees scene teardown, scene disposal attempts GPU releases independently, and the runtime logs a release failure separately. Loss of pointer capture could leave buttons held. The input manager now clears the active pointer on capture loss.

All 47 tests passed, including interrupted frames, failing cleanup and input edges spanning a zero-tick frame. Type checking, lint, formatting, build, audit and dependency-tree checks exited zero. Production JavaScript measured 539.90 kB minified and 134.59 kB gzip. Chrome and Edge repeated the three viewport checks, restart, two context recoveries, explicit resume, HMR, replacement and failure handling. Before-loss and restored screenshots matched byte for byte. Hidden-document verification again required controlled events. Hardware FPS and hosted Phase 02 CI remain pending.

The renderer retains CPU geometry and materials. Public disposal methods release associations for the old context. Application listeners register after renderer construction so Three.js handles restoration before the application reapplies the viewport and draws. Repeat the two-loss browser test when upgrading Three.js. Long-session GPU resource counts remain unmeasured.

Phase 03 can sample input each fixed tick and present player and camera state through the draw boundary. Evaluate interpolation when movement and camera following are available.
