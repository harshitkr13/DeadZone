# Architecture

The browser entry mounts the player and world runtime and registers hot-reload cleanup. The mount owns the diagnostics, browser input and document events. The controller owns lifecycle, a single animation-frame chain and the fixed-step clock. Simulation owns ticks, planar movement, facing and vitals. The shared yard layout supplies both collision and mesh footprints. The scene owns its renderer, resize handlers, context events and GPU resources. The controller passes the latest player snapshot and presentation elapsed time to the view. Timing, simulation and camera bounds are browser-independent. Organize by responsibility as features arrive. The browser entry point wires dependencies and owns teardown. The simulation accepts commands, map data and elapsed simulation steps. It produces state plus transient events such as damage or pickup. The Three.js view reads state and places meshes using WebGL and an isometric orthographic camera. HTML controls submit commands and the HUD reads a summary. Audio consumes events once.

| Owner | Data and responsibility |
| --- | --- |
| Lifecycle and clock | Screen state, run creation and reset, pause and tick scheduling |
| Input adapter and movement | Convert keyboard and pointer events to intent, then apply movement rules in world coordinates |
| World and collision | Map bounds, obstacle shapes, spawn locations and walkability derived from the same layout |
| Player and enemies | Entity IDs, positions and vitals. Enemy decisions consume navigation results. |
| Combat | Validate attack intent, query hits, apply damage and issue defeat events |
| Inventory and upgrades | Resource balances, purchase validation and run modifiers |
| Progress and storage | Award unlocks at defined milestones and serialize enduring records through a storage adapter |
| Presentation and assets | Three.js scene and camera, shared resources, DOM screens and sound playback |
| Tests | Construct simulation state directly and substitute clocks, input and storage |

**Trade-offs.** A fixed step makes movement and timers reproducible but requires an accumulator. Planar collision and a navigation grid are understandable at the cost of limited vertical gameplay. A plain run-state object and direct function calls keep the order of operations visible. Introduce a broader entity framework only if a concrete complexity problem warrants a new decision.

For a significant change, record the context, alternatives, trade-offs, status and developer decision in [the decisions directory](../decisions/). Update the affected specification after approval.

Combat belongs to the fixed-step player simulation. Input captures a ground point on canvas press. The scene draws the immutable shot outcome from simulation coordinates. Combat HUD updates are keyed to displayed values.

PlayerWorldSimulation owns one Pursuer and supplies its damageable state to combat. NavigationGrid derives static clearance from the shared yard. Enemy decisions run on the player fixed step. Scene and HUD consume snapshots.

SurvivalEncounter owns the wave, stable enemy IDs, spawn countdown, scheduling cursor, supplies and pickups. PlayerWorldSimulation applies commands, advances weapon and actor state, then resolves rewards and terminal transitions. Rendering reuses six enemy meshes keyed by live wave IDs and twelve pickup slots.

Phase 07A constructs one validated RunConfiguration before mounting the game. The simulation, combat, navigation, renderer and HUD receive the same selected layout and definitions. Restart replaces mutable run state and retains the configuration, navigation grids and scene pools. See the [Phase 07A report](../phase-reports/07a-configurable-gameplay-architecture.md).

Phase 07B adds bounded, simulation-owned projectiles and multi-impact feedback. The fixed tick resolves player commands, advances existing projectiles, updates enemies, then adjudicates drops and outcomes. Newly launched enemy projectiles move on the following tick.

Each industrial preview resolves a separate run configuration. The encounter owns entry warnings, the enemy owns attack selection and timers, and the existing projectile pool atomically reserves complete patterns. See the [Phase 07C report](../phase-reports/07c-maps-and-boss-encounters.md).

Phase 07D assembles validated effective run configurations before mounting. A page-owned session accepts immutable campaign outcomes once per attempt. The fixed-step runtime delivers terminal results and the HUD renders state without issuing progression updates. See the [Phase 07D report](../phase-reports/07d-campaign-and-difficulty.md).

Endless holds a current validated wave and shares map navigation profiles across transitions. The runtime delivers immutable claimed checkpoints. A separate storage adapter owns version validation and writes only improved records. See the [Phase 07E report](../phase-reports/07e-endless-mode-and-persistence.md).

Production opens the title and menus through the UI entry module. Play initiates a shared gameplay import. A run may claim the import result only while its loading generation is current. Cancel and interface disposal retire the generation. An import failure returns focus to the setup action and exposes an alert.

Phase 11B keeps `createDevelopmentScene` as the presentation adapter and gives `createSceneRenderer` ownership of the canvas, WebGL renderer, resize and context events, and scene GPU allocations. The adapter owns the camera, aim and mesh updates. It registers reusable scene resources with the renderer owner. Context loss invalidates the current GPU allocations. Restoration prepares the same CPU scene for upload before the runtime enables deliberate resume. The renderer uses the CSS viewport for projection and independently caps the drawing buffer. The environment has its own material with the existing finish values. Production graphics failures return to setup with an accessible alert and focus on Start run. [Phase 11B contract and verification](../phase-reports/11b-renderer-graphics-foundation.md).
