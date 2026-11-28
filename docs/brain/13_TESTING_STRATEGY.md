# Testing strategy

Use Vitest for rules with fixed inputs and integer tick counts. Pass in controlled random choices for spawn and reward tests. Check observable outcomes such as health, position, purchases and wave transitions. Exercise integrated run state from a fresh start through victory, defeat and restart.

Use manual browser checks for projection, camera occlusion, input focus, actual audio activation, resize and storage behavior. For performance, record build, browser, hardware, arena, enemy count, duration and frame times. Use a provisional target of 60 FPS on a documented reference machine. Record the machine's CPU, GPU, memory and display resolution when measuring. Final performance budgets remain open.

From Phase 01, run type check, lint, formatting check, tests and production build as each becomes applicable. CI repeats the same commands. Record actual command, result and unresolved failures in the phase report. Phase 00 checks concern file inventory, links, scope and repository state. The first Vitest check parses the actual TypeScript project to protect strictness, no-emit behavior and source inclusion. Test camera bounds as pure math if the developer extracts that calculation. Observe WebGL output, resizing, refresh and console messages in a browser.
