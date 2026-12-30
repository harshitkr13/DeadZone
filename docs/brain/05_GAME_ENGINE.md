# Game engine

## Phase 02 runtime

The runtime initializes once and starts running when visible with an available WebGL context. Pause cancels the frame request and clears input and timing. Resume starts a fresh frame baseline. Restart clears simulation and timing and starts running when visible with a context. Error and disposed states reject resume, restart and start. Dispose is idempotent from every state. Focus loss pauses and clears input. A hidden document additionally blocks resume until it is visible. WebGL loss blocks resume until restoration redraws the held state. Recovery requires explicit resume.

A monotonic browser frame timestamp enters in milliseconds. Simulation runs in seconds at 60 Hz. The clock accepts at most 0.25 seconds per frame and stops at five ticks per frame. It discards excess whole ticks and retains the fractional remainder. The first valid frame after each reset establishes a baseline. Presentation uses the latest completed tick. See the [Phase 02 report](../phase-reports/02-core-game-engine.md) for verification and input semantics.

## Planned gameplay lifecycle

Proposed lifecycle: menu → playing → upgrade break → playing, with pause, victory and defeat transitions. Remember the previous active screen across pause. Restart creates fresh run state. App-level settings and loaded shared assets survive run reset.

Use the browser animation callback for presentation and a fixed simulation interval for gameplay. Accumulate elapsed time, advance bounded steps, then render the latest snapshot. Discard excess backlog after a long suspension. On focus loss pause and clear held inputs. Reset accumulated time on resume.

Within a step, sample intent, decide enemy actions, resolve movement, evaluate attacks, apply damage and pickups, then evaluate wave and terminal conditions. Give defeat priority for a simultaneous final kill and lethal hit (proposed). Dispose listeners, audio voices and scene resources when their owner shuts down. Verify repeated pause, resume and restart cycles.

Phase 08E exposes existing simulation seconds in player snapshots. The renderer takes pose deltas from consecutive snapshots, clears presentation state on restart and consumes feedback by identity. The fixed-step runtime remains the sole gameplay clock. Rendering cannot alter attack timing, navigation, collision or damage.

## Audio observation

The application owns GameAudio across mounts. After each completed fixed step and before result delivery, observe one read-only snapshot. Keep audio independent of rendering and simulation decisions. Stop playback on pause, focus loss and context loss. Resume gameplay deliberately. Retire run identities on restart or exit and close Web Audio on application disposal.

The [Phase 08G integration](../phase-reports/08g-production-presentation-integration.md) snapshot exposes warningTicksRemaining only during a reserved spawn warning. HUD timing uses the existing fixed step. An orthographic camera ray against the solid footprints selects cover markers independently of simulation targeting. Each scene owns one bounded instance batch, sharing the existing box geometry.

Navigation grids allocate typed search scratch on first use and reuse it for synchronous queries. Cost and closed flags reset each search. The predecessor of every discovered cell is written before reconstruction can read it. Paths contain fresh points and can outlive later queries.
