# Phase 08F — Audio and music

Developer-authorized implementation on phase-08/ui-ux-assets at 273bcc7febbd31d24701808b38cde7776f6e495d. The private repository started clean, five commits ahead of main with 216 tests across 21 files and clean audits. Final engineering review passed. Developer listening acceptance and local commit authorization remain pending.

## Signal and ownership

GameAudio lives at interface or preview scope. Trusted pointer, key or click input creates or resumes one native context. A rejected resume can retry. A late resolution synchronizes current state and cannot revive disposed output. The mixer routes the ambient gain (0.55) into effects, with independent music and effects into master and a compressor (-12 dB threshold, 12:1 ratio). User levels use 12 ms gain time constants. Session and theme retirement stop and disconnect sources immediately, so check abrupt cuts by ear. There is no guarantee of brick-wall limiting.

Keyboard-operable sliders show percentages. Defaults are master 55, music 35, effects 70 and mute off. Validate deadzone.audio.v1 independently by field, fall back on corrupt or unavailable storage and retain session changes on write failure. Old interface and progression records need no migration. Mute retains levels. Reset restores both settings groups.

GameRuntime offers each completed 60 Hz snapshot before result delivery, including each of up to five catch-up steps. RunSounds retains one previous snapshot, live actor distance remainders, shot and projectile serial high-water marks, dry trigger deadline and player stride remainder. Repeated tick times are ignored. Muted observation still advances identities. The observer never writes to simulation or determines outcomes. A fresh run replaces this state. Pause, visibility loss, blur and WebGL loss silence gameplay. Pause permits explicit UI clicks. Deliberate resume restarts the current theme. Returning to title retires gameplay and starts menu music. Application disposal including the HMR disposal path removes listeners, timer, connections and buffers and closes the context.

## Original sound inventory

Codex authored all parameter sets and compositions specifically for DeadZone. No downloaded audio, samples or third-party music. Seeded filtered noise, swept oscillators, partials, attack and decay envelopes and optional delayed taps generate 37 effect patches.

- Interface and run events use click, buy, pickup, wave and clear. Successful shop branches set purchased. Currency gained during pickup resolution drives pickup once per collecting tick.
- Player movement uses step and sprint after 1.38 and 1.62 travelled units respectively. Damage and loss use hurt and defeat.
- Accepted shots use pistol (short crack), carbine (tight automatic), scatter (low layered), pulse (electronic sweep). Weapon-tuned latch and loaded distinguish reload start and actual magazine transfer. Empty trigger feedback uses empty with 330 ms suppression. Cancellation alone stays silent.
- Target and cover contacts use target and cover. Pulse contacts use energyHit. Enemy launches use bolt once per source volley. Expiry and unknown disappearance are silent.
- Distance-attenuated servo and tread rhythms vary by actor. Pursuer uses pursue, Rusher rush, Brute brute, Spitter pressure then bolt, Charger engine then dash. Contact releases use strike. Warden uses press, charge, dash, shock and slam. Overlord uses aimed, radial and pitched bolt. Elimination uses down or pitched shutdown. Attack releases are distinct from confirmed hits.

The score combines pad fifths, bass, bell, drum and hat with four-bar root patterns and six-note contours. Menu 78 BPM, field 96, tension 112 at four live foes or health at most 30, boss 128, victory 96 and defeat 64. Results take precedence over bosses. One 60 ms scheduler looks ahead 120 ms, at most two steps and eight notes per pass. Late callbacks rebase without catching up old notes. Theme changes cancel prior music. Six-second loop beds use Yard wind and 641 Hz metal, Station 49 Hz motor and pressure hiss, Depot 37 Hz rumble and 196 Hz cargo resonance.

At most 16 effects, 12 music voices and one ambient voice including scheduled sources. Higher priority replaces the oldest lowest-priority voice, otherwise reject overflow. Warnings and player damage outrank secondary movement. Ended sources disconnect. The fixed 45-key mono cache at 22,050 Hz requires at most 3,328,280 PCM bytes excluding engine overhead.

## Browser and listening evidence

Windows, i5-13500H, Iris Xe adapter, 16 GB RAM, 1280 × 800 headless Chrome 159.0.8154.113 and Edge 159.0.4402.78, Vite development server. Playwright used trusted input, real Web Audio and post-compressor analyser and MediaRecorder taps. No context before input. Both browsers produced menu output, saved 54/34/69 and mute across reload, reached zero after mute, pause and forced WebGL loss, and produced output after unmute and deliberate resume. Campaign restart, abandonment, title, three preview maps and restarts used one context per page and one gameplay canvas while mounted. The frame guard saw no duplicate pending game request. Isolated seeded progression allowed Endless entry. Dispatched blur and simulated visibility events silenced output and resume restored it. Direct audio disposal produced a closed context and zero buffers and voices. Three preview cycles through all sites with restart after each change held one context, one ambient voice, one canvas and one pending frame in each browser. The cache settled at nine buffers. Calling the preview disposal function registered with HMR left zero pending frames, canvases, voices and buffers and closed the context. A real hot module replacement was not triggered.

External review files in %TEMP%/deadzone-08f, each prefixed chrome- or msedge-. Live preview weapons.webm includes pistol, carbine, scattergun and launcher in order with movement and reload. Decoded duration and absolute peak were 14.04 s / 0.620 and 14.88 s / 0.662. Scripted showcase.webm uses synthetic snapshots for menu, pickups, purchase, crowd, all ordinary preparations, Warden charge and shockwave, Overlord aimed and radial, victory and defeat across all beds. Duration and peak were 21.00 s / 0.627 and 21.12 s / 0.643. No decoded sample reached full scale. This measures the graph, not speaker quality. No complete campaign replay or developer listening acceptance.

## Short performance samples

Fixtures use the current Freight renderer with controlled snapshots following 20 warm-up frames. Freight has eight actors and zero bolts, boss one Overlord and eight bolts, stress eight actors and 64 bolts plus 24 synthetic contacts every sixth frame. Off bypasses observation with silent output, mute observes silently and on mixes. Off approximates inherited rendering without a separate historical build. Live preview Carbine had one peak enemy, zero bolts and 24 accepted shots per enabled run. Muted live peaks include the immediate pre-mute analyser window. Settled mute was separately zero.

Time in ms. Frame, callback and observation columns show p95/maximum. Callback covers observation and draw in fixtures or the full game callback live. Observation excludes snapshot creation and asynchronous audio processing. Voices show final/peak, starts show accepted/music subset/rejected. Zero replacements in these windows. Cache is PCM bytes. Peaks are sampled absolute amplitudes.

| Browser and mode | Duration | FPS | Frame | Callback | Observe | Voices | Starts | Cache | Peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| chrome freight off | 2700 | 60 | 16.9/16.9 | 1.7/2.6 | 0/0.1 | 0/0 | 0/0/0 | 260900 | 0 |
| chrome freight mute | 2700 | 60 | 16.8/16.9 | 1.5/1.8 | 0.2/0.2 | 0/0 | 0/0/0 | 260900 | 0 |
| chrome freight on | 2700 | 60 | 16.8/16.9 | 1.2/5.7 | 0.1/0.3 | 7/10 | 26/26/0 | 940224 | 0.2521 |
| chrome boss off | 2700 | 60 | 16.8/16.9 | 1.2/1.6 | 0/0.1 | 0/0 | 0/0/0 | 940224 | 0 |
| chrome boss mute | 2700 | 60 | 16.8/18 | 1.2/2.4 | 0.1/0.2 | 0/0 | 0/0/0 | 940224 | 0 |
| chrome boss on | 2700 | 60 | 16.8/16.9 | 1/4.1 | 0.1/0.1 | 10/11 | 30/30/0 | 958748 | 0.2545 |
| chrome stress off | 2700 | 60 | 16.8/16.9 | 2.9/6.2 | 0/0 | 0/0 | 0/0/0 | 958748 | 0 |
| chrome stress mute | 2700 | 60 | 16.8/17 | 2/3.8 | 0.1/0.2 | 0/0 | 0/0/0 | 958748 | 0 |
| chrome stress on | 2700 | 60 | 16.8/16.9 | 2.2/3.5 | 0.7/1.7 | 23/26 | 170/26/504 | 976832 | 0.7885 |
| chrome carbine on | 2311 | 60.2 | 16.8/17 | 2.1/10 | 0.4/2.3 | 10/13 | 43/14/0 | 959808 | 0.4009 |
| chrome carbine mute | 2312 | 60.1 | 16.8/16.8 | 1.8/6.1 | 0.1/0.2 | 0/0 | 0/0/0 | 959808 | 0.1932 |
| msedge freight off | 2700 | 60 | 16.9/16.9 | 2.5/3.4 | 0/0.1 | 0/0 | 0/0/0 | 260900 | 0 |
| msedge freight mute | 2700 | 60 | 16.8/17 | 2.1/2.4 | 0.2/0.5 | 0/0 | 0/0/0 | 260900 | 0 |
| msedge freight on | 2700 | 60 | 16.8/17.1 | 1.9/4.6 | 0.1/0.3 | 7/10 | 26/26/0 | 940224 | 0.2521 |
| msedge boss off | 2700 | 60 | 16.8/16.9 | 1.5/2.3 | 0/0.1 | 0/0 | 0/0/0 | 940224 | 0 |
| msedge boss mute | 2700 | 60 | 16.8/16.9 | 1.5/3 | 0.1/0.3 | 0/0 | 0/0/0 | 940224 | 0 |
| msedge boss on | 2700 | 60 | 16.8/17 | 1.4/1.8 | 0.1/0.2 | 9/11 | 30/30/0 | 958748 | 0.2638 |
| msedge stress off | 2700 | 60 | 16.8/16.9 | 2.5/3.9 | 0/0.1 | 0/0 | 0/0/0 | 958748 | 0 |
| msedge stress mute | 2700 | 60 | 16.8/17 | 3/4.5 | 0.2/0.2 | 0/0 | 0/0/0 | 958748 | 0 |
| msedge stress on | 2700 | 60 | 16.8/16.9 | 3.3/4 | 1.4/1.8 | 23/26 | 170/26/504 | 976832 | 0.808 |
| msedge carbine on | 2309 | 60.2 | 16.9/17 | 2.4/8.4 | 0.3/1.3 | 10/12 | 43/14/0 | 959808 | 0.3853 |
| msedge carbine mute | 2310 | 60.2 | 16.9/17 | 2.1/3.3 | 0.1/0.2 | 0/0 | 0/0/0 | 959808 | 0.1804 |

These short runs showed no reproducible frame-rate loss from audio. They cannot establish sustained throughput. The prior 1,116.7, 967.0 and 383.5 ms gaps and approximately 30 FPS scheduling on 08D and 08E remain unexplained. Sustained profiling belongs to Phase 09. Review warning audibility, repeated motifs, relative levels, fatigue, transition clicks and quiet play on speakers and headphones before approval.

## Implementation regression before review

Typecheck, lint, format check, tests, build, both JSON audits, npm ls --all, git diff --check and git status --short -uall exited 0. All 216 inherited and 12 new tests passed across 22 files. Audio contracts cover preferences, activation, scheduling, mix priorities, silent event consumption, ownership, identity, footsteps, contacts, reload, synthesis and cancellation. The 1,000-wave test keeps its scoped 30-second timeout. Zero audit findings. Three.js 0.187.0 is the sole direct runtime dependency. cross-spawn 7.1.2, minimatch 11.0.10 and pinned CI remain unchanged. Gameplay JavaScript grew from 620,678 to 632,868 bytes (164.12 to 168.94 kB gzip). The existing Vite chunk warning remains.

## Final engineering review — 2026-12-28

**Low severity, corrected.** Returning from a title submenu stopped the navigation sound and restarted the same score. With a click playing, a failing test observed seven created sources instead of four. GameAudio.menu now preserves the active title mix on same-theme navigation. Run entry still retires the old voices. The regression passes and the production Settings Back action kept the same scheduler in Chrome and Edge. A second test verifies silent projectile expiry and the exact 45-key inventory against the PCM ceiling. No blocking defects remain.

**Live browser checks.** Headed Chrome 159.0.8154.113, Edge 159.0.4402.78 and Playwright Firefox 159.0 used real Web Audio in an isolated Vite copy. Checked trusted activation, labelled slider keyboard focus, mute, unmute, campaign pause and deliberate resume, restart, forced WebGL loss and restoration, return to title and preview map changes. With automation focus overrides disabled, actual tab switches in Chrome and Edge produced trusted hidden and visible events. Both had zero voices and zero measured signal while hidden and after returning until explicit resume. Firefox tab visibility was not established. These checks supplement the earlier live recordings and controlled event fixtures without repeating performance workloads.

**Actual hot reload.** Changing the preview entry in the temporary copy triggered Vite HMR in all three browsers. The old context closed, voices and cached buffers reached zero and one canvas remained. A trusted restart activated the replacement. Firefox was suspended at the first 450 ms probe. A repeat waiting for running state and clock advancement confirmed nonzero output. This verifies the self-accepting preview module, not every production reload route.

**Final regression.** Typecheck, lint, formatting, tests, build, both npm audits, npm ls --all, git diff --check and git status --short -uall exited 0. All 216 inherited tests, 12 implementation tests and two review tests passed across 22 files. Both audit totals were zero. The production chunk is 632,916 bytes, 168.96 kB gzip. The existing Vite size warning remains. No package, lockfile, CI, timeout, composition or asset provenance changes during review.

**Handoff.** Phase 08A through 08E are committed locally. Phase 08F has 15 modified and eight new files with an empty real index. The exact temporary-index tree ID is recorded outside this tree in the review handoff to avoid self-reference. Developer listening and separate Git approval remain required before closure. Check warning clarity during automatic fire, transitions, fatigue and levels on headphones and speakers. Phase 08G has not begun. Preserve the Phase 09 profiling work.

## Affected files

- `docs/AI_ASSISTANCE_LOG.md`
- `docs/ASSET_REGISTRY.md`
- `docs/brain/03_TECH_STACK.md`
- `docs/brain/05_GAME_ENGINE.md`
- `docs/brain/07_COMBAT_SYSTEM.md`
- `docs/brain/11_UI_UX_DESIGN.md`
- `docs/brain/12_ASSET_GUIDELINES.md`
- `src/combat/combat.ts`
- `src/combat/projectiles.ts`
- `src/core/gameRuntime.ts`
- `src/core/mountGame.ts`
- `src/development.ts`
- `src/simulation/playerWorldSimulation.ts`
- `src/styles/production.css`
- `src/ui/production.ts`
- `src/audio/audio.ts`
- `src/audio/events.ts`
- `src/audio/mixer.ts`
- `src/audio/preferences.ts`
- `src/audio/score.ts`
- `src/audio/synthesis.ts`
- `tests/unit/audio.test.ts`
- `docs/phase-reports/08f-audio-and-music.md`
