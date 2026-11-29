# Phase 04 combat system

## First playable encounter

A primary mouse press on the canvas captures the ground point under the cursor using the presented orthographic camera and CSS surface coordinates. The input manager keeps the press across a zero-update frame and consumes it once. Multiple presses within one tick coalesce to the latest point. Holding the mouse produces one request. Pointer cancellation, active capture loss and lifecycle input clearing discard pending requests. The R key requests a manual reload and remains usable after focusing a game button.

Each fixed tick resolves player movement, advances combat timers, completes any due reload, then considers reload and fire. A valid reload takes precedence. A valid click direction uses the resolved player position and click-time world point for both the shot and the player's tick-facing. Finite directions shorter than 1e-7 units are rejected. Camera follow on the next draw can move the world relative to the cursor. The recorded world-space shot stays fixed.

The Starter Pistol begins with 12 rounds loaded and 60 in reserve. Accepted hits, cover impacts and misses each spend one round and start a 0.25-second cooldown. Reloading takes 1.5 seconds and transfers the smaller of magazine space and remaining reserve at completion. Cooldown and reload can overlap. Unavailable requests expire on the requesting tick. Pause freezes timers and effects. Restart restores the encounter and clears the pending press.

## Resolution and presentation

The pure combat module normalizes the planar direction, clips its 25-unit range to the arena boundary, checks the beacon circle, then clips against the shared solid footprints using ray intervals on X and Z. Tangencies count as contact and equal-distance cover wins. The validated nonblocking beacon is centered at (0, -3) with radius 0.55 and 100 HP. Four accepted 25-HP hits eliminate it. Further rays pass through the eliminated beacon.

An immutable shot record carries sequence number, origin, normalized direction, endpoint, classification, applied damage, target ID and elimination flag. The latest record suffices because the five-tick render catch-up ceiling is shorter than the 15-tick firing interval. The renderer reads this record and the simulation's 0.12-second flash timer. It places persistent muzzle, tracer and impact meshes without starting timers or replaying historical events. The beacon flattens on elimination. The scene owns shared geometry and materials through WebGL recovery and teardown. Combat adds five meshes to the existing greybox. HUD changes follow the presented combat snapshot, with reload text quantized to tenths of a second.

## Verification and continuation

Before interruption, Codex implemented the encounter, added seven combat test cases, ran Chrome and Edge combat and lifecycle checks, and completed the hardware benchmark. On resumption the working tree contained the five expected modified source files and two new files. No project Vite listener or previous combat browser harness was running. The elimination screenshot exposed a HUD delay of up to the diagnostics sampling interval. The continuation corrected the HUD, added an input-edge regression and verified target HP, magazine and elimination text on the same rendered frame.

All 74 automated tests passed across seven files, including all 66 inherited cases. Tests cover reload timing and ammunition conservation across the full supply, rejection, elimination, cover, invalid direction, tangency, range, boundaries, click-time capture, cancellation and cooldown at 30/60/120 rendered FPS. Chrome and Edge exercised real browser pointer and keyboard events with controlled simulation timestamps for holding, cooldown, hit, miss, cover impact, elimination, pause during reload, restart, resize and moving shots at DPR 1 and 2. WebGL loss and restoration during the elimination flash preserved the held snapshot. The separate native-frame lifecycle run covered HMR, remount, repeated recovery, one pending runtime callback and layout at 360 x 640, 1000 x 600 and 1440 x 900. Visibility transitions used controlled events. Movement, sprint, wall sliding and containment also passed.

Two three-second movement-and-click runs per browser at 1000 x 600, DPR 1, used Windows 11, Core i5-13500H and Intel Iris Xe via ANGLE D3D11. Chrome 158 averaged 59.99 and 59.98 FPS with 17.0 ms p95 frame intervals. Edge 158 averaged 59.99 FPS in both samples with 16.8 and 17.1 ms p95. The Phase 03 baseline was approximately 60 FPS under comparable short movement runs. These samples preceded the final HUD timing correction. Sustained GPU resource counts, Firefox, genuine tab hiding and production performance remain unverified.

Typecheck, lint, format, unit tests, production build, dependency tree and audit passed. Audit reported zero vulnerabilities. Production JavaScript was 550.86 kB minified and 139.01 kB gzip with the existing Vite warning. Hosted Phase 04 CI awaits an authorized push. Codex authored this implementation, tests and assets under developer authorization. Subjective playtesting remains pending. After independent approval, Phase 05 can integrate one pursuer with the fixed-step simulation, shared cover geometry and existing damage outcomes.

## Final engineering review

An oblique tangent from a valid player position could miss the beacon and hit distant cover because rounding made the squared circle chord slightly negative. The resolver now allows roundoff scaled to the relative coordinates and clamps the square-root operand at zero. A regression first reproduced the erroneous cover impact and now distinguishes the tangent from a ray 1e-8 units outside it. Another regression verifies that a fresh press on the reload completion tick spends one newly available round.

All 76 tests passed. Chrome and Edge repeated the combat and recovery checks after the correction. The final build produced 550.94 kB minified JavaScript and 139.04 kB gzip. The five-tick frame cap and fifteen-tick shot interval justify retaining one outcome. Revisit outcome delivery if a future weapon can fire twice within one catch-up frame.
