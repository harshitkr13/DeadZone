# Game engine

Proposed lifecycle: menu → playing → upgrade break → playing, with pause, victory and defeat transitions. Remember the previous active screen across pause. Restart creates fresh run state. App-level settings and loaded shared assets survive run reset.

Use the browser animation callback for presentation and a fixed simulation interval for gameplay. Accumulate elapsed time, advance bounded steps, then render the latest snapshot. Discard excess backlog after a long suspension. On focus loss pause and clear held inputs. Reset accumulated time on resume.

Within a step, sample intent, decide enemy actions, resolve movement, evaluate attacks, apply damage and pickups, then evaluate wave and terminal conditions. Give defeat priority for a simultaneous final kill and lethal hit (proposed). Dispose listeners, audio voices and scene resources when their owner shuts down. Verify repeated pause, resume and restart cycles.
