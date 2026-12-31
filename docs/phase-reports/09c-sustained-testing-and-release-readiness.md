# Phase 09C - Sustained testing and release readiness

## Baseline and verification scope

Preflight matched private repository harshitkr13/DeadZone, branch phase-09/testing-optimization at 62a238b0d2f9dd98a1e313b743b97bb9cf07cc4c, tree ed68bf97453353513016cc1f4ea13d73b2dc5387 and local main 31d2acbcea9dfdbde7efab641c942935695c4bb8. The branch is two commits ahead with no upstream. The worktree and index started clean.

The reference laptop uses an Intel Core i5-13500H, Intel Iris Xe with ANGLE D3D11, driver 32.0.101.5768, 15.6 GiB visible RAM and Windows 11 Home Single Language 10.0.26300. The panel reports 59 Hz. The headed reference viewport is 1280 x 800 at DPR 1. Windows was on AC with Balanced power settings. Chrome and Edge sustained runs use disposable profiles with their saver preference set to 0 and checked. Logs and scripts are external under the Windows temporary directory dz09c.

The sustained experiment uses the production bundler with external-only instrumentation in an archived copy. No diagnostic readers are present in the distributed build. The instrumented browser code observes existing scene, runtime, audio and navigation operations and exposes a read-only view for the Playwright driver. The driver uses ordinary pointer, keyboard and shop inputs. An isolated profile seeds three campaign completion records solely to unlock Endless. Each timed run starts on genuine wave one with stock Easy Salvage Yard and Rapid Carbine rules. A separate fixture option is available for comparison if genuine advancement misses meaningful occupancy. The genuine run results below identify any defeats and re-entries explicitly.

Frame gaps are derived from native gameplay frame timestamps. The recorder uses 1,002 histogram bins and retains at most 80 outliers over 50 ms with the previous callback, simulation and renderer timings. It records maximum live occupancy, phase boundaries and focus transitions. Forced-GC measurements temporarily suspend the frame collector. Renderer wall time measures CPU submission. The external GPU probe uses asynchronous elapsed queries where the browser reports support. Early-life and title heap measurements include the browser and observer allocations.

## Production build and inherited evidence

The refreshed production build consists of the same eight files as the accepted Phase 09B build, byte for byte. Initial decoded JavaScript is 63,953 bytes and all decoded JavaScript is 638,873 bytes. The deferred renderer-bearing chunk remains 574,920 bytes and 148.36 kB gzip. Retain the Vite warning. Phase 09B matched AC first-play results remain applicable to this same build (+18.9 ms Chrome, -3.2 ms Edge, within the +50 ms budget). They are reported as inherited evidence.

- The integrated progression suite and Phase 07F report cover valid clears through all thirty ordinary campaign waves, all difficulties, two boss encounters, persistent unlocks and Endless checkpoints. [Phase 07F](07f-integration-and-verification.md)
- The production integration review covers the ten-wave Yard browser victory and defeat, four weapons, shop debit and focus, all five archetypes, original assets, effects, audio cues, accessibility settings and deliberate WebGL resume. [Phase 08G](08g-production-presentation-integration.md)
- The previous performance review supplies the fixed-load Depot, Warden, Overlord and first-play reference, original asset and sound provenance, and the dependency security correction. [Phase 09B](09b-performance-optimization.md)

## Automated checks

npm ci, typecheck, lint, format check, default tests, production build, both JSON audits, and the three dependency listings exited 0. All 236 tests across 24 files passed in 9.30 s. The default worker configuration and scoped 30-second lifecycle timeout are preserved. Both audits reported zero findings. Three.js 0.187.0, cross-spawn 7.1.2, minimatch 11.0.25, brace-expansion 5.1.6 and @isaacs/nonrecursive-glob-match 1.1.13 are unchanged. The lockfile, original asset registry and pinned workflow remain at the reviewed versions.

## Built-browser compatibility

The Chrome 159.0.8154.113, Edge 159.0.4402.78 and Firefox 159.0 headed probes used the ordinary, unmodified build. Each observed 63,953 initial decoded JavaScript bytes before Play intent and no production state reader, including entry with the preview query. A harness retry corrected its stamina selector to the production progress element. The browser scripts reported no uncaught page errors.

| Built-browser check | Chrome | Edge | Firefox |
| --- | --- | --- | --- |
| Title, deferred renderer and production diagnostics | Pass | Pass | Pass |
| Failed renderer request and accessible recovery alert | Pass | Pass | Pass |
| Repeated start, pending import cancellation and no stale mount | Pass | Pass | Inherited engineering coverage only |
| Campaign movement, aim, ammo consumption, reload, pause and restart | Pass | Pass | Pass |
| Audio context reaches running state after trusted input | Pass | Pass | Pass |
| Keyboard focus, master volume, mute, reduced motion and large HUD persist after reload | Pass | Pass | Pass |
| Seeded progression reload, Endless entry and map switching | Pass | Pass | Pass |
| WebGL loss and restoration with deliberate resume | Pass | Pass | Pass |
| Title cleanup and one owned canvas, callback and audio context in the tested lifecycles | Pass | Pass | Pass |
| Earned shop and victory evidence | Inherited 08G | Inherited 08G | Unverified on Firefox |

Seeded progression establishes compatibility with persisted records and map entry. The original browser clearance reports and the regression suite establish the victory and unlock behavior. Automated tab switching in the first Phase 09C browser passes produced no trusted hide/show pair. Earlier Phase 08G Chrome and Edge captured trusted events. The Firefox native attempt is reported separately.

### GPU execution sample

A separate Chrome sample on the unmodified built Yard measured the game callback's WebGL commands with EXT_disjoint_timer_query_webgl2. It sampled after warm-up, polled availability asynchronously and kept at most eight outstanding queries. The observed peak was one. Over the 20-second early-campaign movement sample, 94 valid GPU query results had median 3.37 ms, p95 4.45 ms and maximum 4.72 ms, with zero discarded queries. These GPU elapsed results do not include compositor or display presentation and do not characterize the historical Depot or Overlord incidents.

## Sustained sessions and pacing risk

Chrome's first ordinary session ran for 900 seconds. It reached wave 17, saved 16 cleared waves and 146 eliminations on defeat at 559.3 seconds, and cleared five waves during the retry. A shop Pause locator matched both HUD and dialog at final cleanup. The harness stopped before exporting its frame histogram. This attempt supplies progression and heap snapshots, with no full frame statistic or title teardown claim. The corrected harness scopes the shop Pause control and saves periodic bounded checkpoints independently of final teardown.

The second Chrome session ran 905.7 wall seconds including teardown, with 895.4 seconds in sampled frame intervals. It reached wave 11 and persisted ten cleared waves with no defeat or restart. Its driver eventually stopped advancing because the remaining enemy and a pickup were outside its workable route. The live world continued updating. The duration therefore includes sustained high-wave simulation and rendering with lower occupancy late in the run. Peak live actors/projectiles/pickups/corpses were 5/1/6/9. The driver logged 20 shop actions and acquired both damage upgrades.

| Chrome repeat metric | Result |
| --- | --- |
| Delivered sampled frames and average over sampled intervals | 27,431 and 30.64 FPS |
| Median / p95 / p99 / maximum interval | 16.7 ms / 16.9 ms / above 100 ms / 1,017.3 ms |
| Intervals above 33.3 / 50 / 100 / 250 ms | 448 / 445 / 444 / 444 |
| Callback / pre-draw simulation-and-input / renderer submission means | 1.55 / 0.22 / 1.04 ms |
| Navigation | 1,660 calls, 355 fallbacks, 0.61 ms mean, 4.70 ms max and 5,736 peak expansions |
| Geometry / texture peaks | 21 / 6 |
| Peak audio voices / cache keys and contexts | 18 / 29 and one context |
| View cleanup | One scene disposal, zero canvases and zero gameplay callbacks at title. Three title voices and 29 cache keys remained. |

The first 360-second checkpoint had 21,601 samples over 360.15 sampled seconds, about 60 FPS, with zero intervals above 100 ms. At approximately 01:03:43 local time, the host began a sustained sequence near one callback per second. The first recorded one-second interval followed a 1.0 ms game callback, 0.2 ms of pre-draw work and 0.7 ms of CPU renderer submission, with one live actor. Following callbacks around the onset were 1.2-2.4 ms. The same interval series continued through the end of the sample. Windows power stayed online and the OS foreground monitor identified Brave during this period, while the instrumented page continued to report a focused, visible document for its counted frames. Temporarily raising only the disposable test window for 45 seconds neither established OS focus nor recovered normal cadence. The window order was restored. The evidence shows an external frame-delivery gap during a focus discrepancy, without establishing its cause or a clean 15-minute foreground result.

This differs from the approximately 30 FPS condition reproduced by toggling Chrome saver in 09A. The 30.64 FPS aggregate combines a near-60 FPS interval with a long near-1 FPS interval. The exact historical 383.5, 967.0 and 1,116.7 ms stalls remain unexplained. No historical workload was rerun solely to force its previous outlier.

Chrome repeat post-GC JS heap at entry, 2, 4, 6, 8, 10, 12 and 14 minutes was 6.48, 7.80, 7.77, 7.97, 7.71, 7.75, 7.76 and 7.76 MB. The end sample was 7.76 MB, and return to title fell to 5.39 MB. Initial title measured 1.70 MB before renderer modules and audio were activated. The post-run title keeps browser module caches and the application audio buffers. These samples verify bounded occupancy and teardown in this run, with no monotonic post-warm-up heap increase. They do not isolate every retained allocation.

### Edge sustained run and trace

Edge completed the paired wall-time target in 909.6 seconds including teardown and the idle title control. It reached wave 11, saved ten cleared waves on defeat at 196.7 seconds, and restarted through Retry. Phase boundaries and focus resets split the recorded intervals, so they sum to 716.9 sampled seconds. Peak actors/projectiles/pickups/corpses were 5/1/8/9. The driver acquired both damage upgrades and advanced the stock shop. Its repeated offer clicks during slow frames count as attempts, so they are unsuitable for reporting successful transaction totals.

| Edge metric | Result |
| --- | --- |
| Delivered sampled frames and average over sampled intervals | 12,071 and 16.84 FPS |
| Median / p95 / p99 / maximum interval | 16.7 ms / 16.9 ms / above 100 ms / 1,017.0 ms |
| Intervals above 33.3 / 50 / 100 / 250 ms | 530 / 525 / 524 / 522 |
| Callback / pre-draw simulation-and-input / renderer submission means | 1.36 / 0.21 / 0.88 ms |
| Navigation | 562 calls, 138 fallbacks, 0.63 ms mean, 13.10 ms max and 5,736 peak expansions |
| Geometry / texture peaks | 21 / 6 |
| Peak audio voices / cache keys and contexts | 17 / 30 and one context |
| View cleanup | Two scene disposals, zero gameplay canvases and zero pending gameplay callbacks at the title checkpoint |

The p99 values are lower bounds because the fixed-width histogram places intervals above 100.0 ms into an overflow bin. Maximum and threshold counts are recorded independently. The low averages and long gaps are significant despite in-budget aggregate p95 values.

The Edge trace began around 168.5 elapsed seconds. At 01:14:08 Windows sampled Edge as foreground. At 01:14:18 it sampled Brave, with AC still online. A page-clock performance mark aligns 12 successive main-world animation callbacks approximately 998.7 to 1,016.4 ms apart. Their execution durations were 1.0 to 2.7 ms. No main-thread task of at least 50 ms appeared in that traced interval. The trace shows browser frame delivery slowed while the observed game work stayed short. It does not establish the browser's full scheduling decision. Idle title frame delivery later returned to 541 callbacks in 9,017.5 ms, with zero canvases and a visible, focused document. That control was taken after teardown and shows recovery, with a different scene and point in time.

Edge post-GC JS heap was 6.30 MB at entry and 7.57, 7.55, 7.76, 7.84, 7.96, 7.97 and 7.98 MB at the two-minute checkpoints. End and title values were 8.16 and 5.65 MB. The bounded observations show retirement of live actors, projectiles, pickups and corpse entries. The post-warm-up heap drift includes warmed audio/cache state, driver allocations and different gameplay states. It is insufficient to diagnose a leak, and no resource fix was warranted by these samples.


### Supplemental high-wave fixture

A 90.4-second Chrome fixture used the normal Freight Depot Endless wave-15 schedule as the first in-run wave. It advanced to the next ordinary schedule after the first clear. Displayed waves one and two are fixture-local. The fixture reached seven live enemies, one projectile, eight pickups and 13 eliminated-actor entries. Peak audio was 20 voices and 26 cached buffers. It measured 59.72 FPS over 91.01 seconds of sampled intervals, with 16.9 ms frame p95 and 116.71 ms maximum. Threshold counts above 33.3, 50, 100 and 250 ms were 16, 1, 1 and 0. This stress check supplements genuine Yard advancement. It does not establish sustained pacing for an uninterrupted heavy-projectile workload.

### Firefox native visibility follow-up

The built Firefox browser passed movement, combat input, settings persistence, pause, restart, map switch and WebGL loss/recovery. Neither browser-controlled tab switching nor a trusted link opening a new tab yielded a trusted hidden/visible pair. A follow-up addressed the launcher's own Firefox process by PID and attempted native tab switching. The safety guard exited before sending keys when Windows did not confirm that Firefox owned the foreground. Genuine Firefox visibility and deliberate resume after tab switching remain unverified. Firefox's deliberate resume after actual WebGL restoration passed.


## Integrated feature acceptance

| Requirement | Result and evidence |
| --- | --- |
| Three maps and thirty campaign waves | Pass. Production verifies travel between Salvage Yard, Pumping Station and Freight Depot. The approved campaign suite and Phase 07 normal clears exercise ten waves on each map. |
| Three difficulty levels and four weapons | Pass. The inherited Easy, Normal and Hard campaign records cover effective scaling. Starter Pistol and Rapid Carbine were exercised in Phase 09C; the built matrix also mounts Scattergun and Pulse Launcher. Earlier browser and boss runs exercised all firing types. |
| Five ordinary enemy archetypes and two boss encounters | Pass. Approved 07F/08G campaign outcomes, pose and combat contracts, and Phase 09B live encounters cover the five types, Warden and Overlord. Phase 09C uses the same byte-identical production build. |
| Campaign and Endless | Pass. All browsers enter both modes, and the sustained driver clears waves from wave one under normal rules. |
| Persistent map and weapon unlocks | Pass. Phase 07F and 08G earned unlocks through gameplay. Phase 09C reloads seeded earned records in disposable browser profiles and selects the intended sites and weapons. Sustained runs persist their actual Endless records. |
| Supplies, pickups, purchases and upgrades | Pass. Native input runs observed collection and entered the existing shops, acquired both damage upgrades, and advanced through purchases using the ordinary controls. The inherited shop checks verify debit, focus and duplicate order prevention. |
| Victory, defeat and restart | Pass. Victory reuses the accepted full campaign evidence and current regression suite. Fresh browser probes restart with original ammunition, and native sustained play observed defeat and retry. |
| Original procedural environment and character presentation | Pass. The accepted sources and registry are identical. Headed frame captures show the same environment and character HUD placement. |
| Animation, lighting and combat effects | Pass through the accepted presentation phase, current production rendering checks and inherited automated contracts. |
| Original procedural audio and adaptive music | Pass for activation and bounded audio ownership in the new matrix. Theme and cue behavior reuses the accepted 08F and 08G evidence. |
| Production menus, HUD and accessibility settings | Pass. Headed keyboard focus and settings reload checks passed in Chrome, Edge and Firefox. Touch gameplay and mobile devices are outside the evidence. |

## Release prerequisites and carried limits

Phase 10 requires separate authorization and release sign-off. Verify the approved static build over the selected production origin, including HTTPS, JavaScript MIME types, direct reload, asset URLs, caching of the HTML shell and hashed chunks, and recovery when a deployment replaces a deferred chunk. Recheck a fresh deployment candidate's initial and total payload and test rollback to a prior version. Reconcile the shipped library notices, original asset and audio provenance, and AI attribution before any distribution or submission decision. Distribution terms and submission eligibility remain separate gates.

The existing deferred-chunk warning, broader power/device coverage, genuinely sustained foreground performance, and the historical frame stalls remain in the handoff. Sustained post-GC numbers in this report bound the observed sessions only. GPU timing covers the sampled WebGL workload, and device-wide GPU completion, GPU memory and compositor attribution remain narrower than the full release matrix.


## Final findings and verdicts

| Severity | Finding | Disposition |
| --- | --- | --- |
| High verification blocker | Both extended runs contained sustained near-one-second browser callback delivery while the test windows lacked continuously confirmed OS foreground ownership. This is a pacing acceptance gap and a risk for prolonged interactive play. | Hold release readiness pending matched foreground sessions on hardware with continuous OS and browser visibility confirmation. Record a simultaneous or promptly matched idle browser control and align any new slowdown with OS focus, callback, GPU and compositor events. |
| Medium | Genuine Firefox hidden/visible lifecycle and longer high-occupancy or broader device validation remain open. | Preserve the verified Firefox feature subset and Chrome/Edge historical trusted lifecycle results. Run a native Firefox tab switch in a confirmed foreground session. |
| Low | The 574,920-byte deferred chunk still triggers the Vite warning. The reviewed title payload and first-play budget pass. | Preserve the accepted split and warning as recorded technical debt. |

| Readiness area | Verdict |
| --- | --- |
| Functional | Pass for the approved production scope through current and inherited evidence. |
| Reference performance | Partial. The observed frame medians and p95 pass. The extended delivery tails and OS foreground mismatch prevent sustained acceptance. |
| Browser compatibility | Partial. Current functionality checks pass on Chrome, Edge and Firefox. Native Firefox visibility and the broader device matrix remain open. |
| Resource lifecycle | Pass for observed cleanup and bounded occupancy. Evidence remains partial for prolonged high-occupancy retention across devices and sessions. |
| Dependencies and security | Pass. Both audits are clean, dependency pins match, and the clean build is byte-identical. |
| Phase 10 deployment | Hold. Close the sustained pacing verification gate and review the release prerequisites before deployment authorization. |

The worktree has 32 commits reachable from HEAD and 8,160 runtime source/style lines, 5,467 test lines and 99 configuration lines by the Phase 09B counting method. This phase adds a report and updates the testing strategy and assistance log. Its exact affected paths are docs/phase-reports/09c-sustained-testing-and-release-readiness.md, docs/brain/13_TESTING_STRATEGY.md and docs/AI_ASSISTANCE_LOG.md. Final whitespace and Git status checks exited 0 with an empty index.

The initial Phase 09C review held deployment readiness pending targeted foreground verification.


## Targeted foreground verification remediation

### Repository baseline and public-content check

The initial Phase 09C preflight recorded the repository as private. The remediation preflight found that authenticated and anonymous GitHub requests agreed on public visibility. The developer explicitly confirmed that public visibility is intentional for Phase 09C and all later phases. The origin, branch and approved Git identities matched the earlier handoff. The scope of this review is local.

The release-content scan reviewed tracked and proposed working-tree paths for common token and private-key signatures, credential assignments, local account paths, email-like strings and typical recording, trace, environment and screenshot filenames. It did not report a match. Generated production content was also checked separately. The scan covers the proposed contents and does not constitute a repository-history or licensing audit.

### Measurement method

The second driver uses the same archive-built observer copy and stock Endless entry, with seeded campaign unlock records only. It removes Playwright's background timer, occluded-window and renderer-backgrounding overrides and disables focus emulation. Browser energy saver was disabled in each disposable profile and read back before play. A one-time activation was requested, followed by developer assistance. The harness waits for verified window ownership and visible focused gameplay before starting its timer. It does not periodically refocus the window.

Windows samples record the actual foreground handle, minimization and visibility, and whether the test browser owns nine interior points across its window. This is a sampled occlusion check. Windows supplies AC status. Trusted document focus and visibility transitions, browser frame timestamps, observed dialog-state transitions and callback timing share an epoch through performance.timeOrigin. Foreground-only intervals must fall entirely within qualifying OS samples and have a visible, focused document. The full replay statistics retain gaps and report coverage separately.

The recorder retains at most 180,000 interval records and 80 detailed slow samples. It saves checkpoints every 30 seconds and writes the primary measurements before pause, title or disposal. An error attempts a separate interrupted export while preserving the last checkpoint. Trace capture triggers once per run on a gap above 250 ms. New artifacts are external under the Windows temporary directory dz09c-targeted.

### Chrome targeted sample

Chrome 159.0.8154.113 completed a 900.06-second session. It reached Endless wave 16 with 15 clears and no defeat or restart. The driver collected both damage upgrades and later remained in wave 16, so sustained late-run occupancy was below the peak. It used the documented Iris Xe ANGLE D3D11 backend at 1280 x 800 and DPR 1. Sufficiently exposed, uninterrupted OS foreground on AC lasted 605.20 seconds. Windows subsequently reported 294.86 seconds off AC. Conditions overlap. During the entire measured session the watcher recorded 252.02 seconds with a different OS foreground window and 203.31 seconds with fewer than nine exposed sample points. There was no observed minimization, OS-window invisibility or trusted document hide/blur in the timed sample. The page still reported focus and visibility while the OS check showed otherwise.

| Chrome metric | Complete gameplay callback series | Verified foreground on AC |
| --- | ---: | ---: |
| Wall coverage | 900.06 s | 605.20 s |
| Native frame intervals | 53,644 | 36,270 |
| Average sampled FPS | 59.60 | 59.93 |
| Median / p95 / p99 / max interval, ms | 16.7 / 16.9 / 17.0 / 800.0 | 16.7 / 16.8 / 16.9 / 99.9 |
| Intervals above 33.3 / 50 / 100 / 250 ms | 30 / 17 / 9 / 9 | 13 / 8 / 0 / 0 |
| Preceding callback mean / max | 1.38 / 61.9 ms | 1.03 / 13.7 ms |

Peak live actors and projectiles were seven and two. The view reached 21 geometries, six textures, 12 pickups and 13 eliminated-actor entries. It recorded 20 peak audio voices and 29 cache keys. Returning to title left zero canvases and gameplay callbacks, one application audio context and one scene disposal. Terminal post-GC JavaScript heap was 14.10 MB before teardown and 11.37 MB at title. The portable recorder retained over 53,000 interval rows at both checkpoints. It accounts for materially more observer retention than the original histogram, so these numbers cannot be directly compared to the earlier heap results.

The longest interval was 800.0 ms at 660.88 seconds elapsed. The preceding application callback took 2.6 ms including 2.1 ms of renderer submission. Windows sampled another foreground owner and battery power on both sides of that interval. The first gap over 250 ms was 483.4 ms with the test window still exposed and foreground, after AC power had been lost. This prevents attribution of every interruption to occlusion. A twelve-second trace triggered after that first event and captured 719 animation frames and no 50 ms main-thread task. It shows that ordinary cadence returned during the trace. The 800 ms event happened after the trace ended.

Several gaps line up with 30-second checkpoint export times, including the 99.9 ms foreground maximum. Serialization of an increasingly large interval array is a plausible contributor and limits attribution of individual tails. The export is a bounded observer, and its timing remains in the metrics. Future long measurements should stream smaller batches to reduce this interference. The often repeated one-second cadence from the original sessions did not recur during verified foreground on AC. Prior Edge tracing still supports delayed callback delivery in that observed window, without identifying the precise host/browser mechanism or explaining the older 383.5, 967.0 and 1,116.7 ms stalls.


### Edge, Firefox and remaining acceptance

The matched Edge session never entered gameplay. The dedicated window waited three minutes while Windows reported battery power and a different foreground owner. The harness recorded the failed setup and exited with status 1. There are no new Edge pacing or gameplay metrics. The original Edge 15-minute session and its trace remain historical supporting evidence, with the documented foreground discrepancy.

The Firefox follow-up mounted the unchanged build and attempted a native window minimization and restoration scoped to the disposable Firefox PID. The measured window state never confirmed minimization. Firefox emitted a trusted focus event but no trusted hidden/visible pair. This is an unverified transition, independent of the accepted Firefox loading, input, persistence, map switching, restart and context-restoration evidence.

The sustained acceptance gate remains open. Chrome met the frame budget over the verified 605.20-second foreground interval. The interruption reduced coverage below the 15-minute comparison target, and no matched Edge interval could be collected. Evidence supports a scheduling and focus discrepancy in the earlier traces, with power and observer effects in this follow-up. It does not establish a reproducible application-owned defect. Gameplay source, tuning, assets, audio and pinned CI remain at the approved snapshot.

The prior remediation regression results apply to these same production sources. Typecheck, lint, format check, default Vitest, build, both JSON audits, and npm ls --all exited 0. Vitest passed 236 tests across 24 files in 8.32 seconds. Both audits returned zero findings. The build's eight files are byte-identical to the approved Phase 09B build. Final Git whitespace and status checks exited 0 with an empty index.

The worktree now contains these five documentation paths.

- docs/AI_ASSISTANCE_LOG.md
- docs/brain/13_TESTING_STRATEGY.md
- docs/brain/14_GIT_WORKFLOW.md
- docs/brain/brain.md
- docs/phase-reports/09c-sustained-testing-and-release-readiness.md

Phase 10 deployment readiness remains on hold. Obtain matched 15-minute Chrome and Edge coverage with continuous OS-verified foreground and stable AC. Preserve the open Firefox native visibility check, higher-occupancy resource stability and GPU/compositor timing limits. Once sustained performance is verified, complete the previously recorded static-host, cache, rollback, rights, credits and developer sign-off prerequisites before external release.

## Developer-confirmed foreground checkpoint

The developer accepted the existing Chrome, functionality, security, build-integrity and resource-cleanup evidence and requested an additional uninterrupted Chrome and matched Edge session. Each run required explicit developer confirmation of AC, a visible foreground browser and 15 uninterrupted minutes. The Chrome window opened and Windows later verified foreground ownership and all nine exposure points, but still reported battery power. The developer confirmed the conditions were unavailable. The Chrome driver stayed at its preflight gate and the Edge window was not opened. Zero new timed samples were collected. The prepared external driver writes small frame batches to disk during a run and saves its primary metrics before teardown.

The accepted Chrome session remains the strongest measured result. The 900.06-second complete series averaged 59.60 FPS and cleared fifteen Endless waves. Within 605.20 seconds of uninterrupted verified foreground AC, it averaged 59.93 FPS with 16.8 ms p95, 16.9 ms p99 and zero intervals above 100 ms. It disposed the scene and returned to title with zero canvases and pending gameplay callbacks. The earlier Edge series covered about fifteen minutes of wall time and reached wave 11, but sampled foreground conditions were inconsistent. It had 16.9 ms p95 and prolonged delivery gaps. There is no matched verified Edge foreground result. Genuine Firefox visibility remains unverified.

**Proposed acceptance exception for developer review.** Accept Phase 09C's functional and security results and the 605.20-second verified Chrome AC sample in place of the two uninterrupted fifteen-minute foreground runs for Phase 09 closeout only. This would carry the missing Edge result, the extra Chrome coverage and genuine Firefox visibility as explicit limitations. Prolonged reference performance remains unproven for Edge. If the exception is accepted, retain these as release-candidate checks before public deployment. This proposal has no effect until separately approved. Phase 10 deployment readiness remains on hold.

The five documentation paths listed above are the exact final inventory. The public baseline and approved production build remain as previously verified. There were no additional production or test changes.

## Conditional engineering acceptance and final Phase 09 review

The developer explicitly accepted the verification exception for Phase 09C engineering closeout. The accepted Chrome sample covers 605.20 seconds of verified uninterrupted AC foreground gameplay and supports this closeout together with the functional, cleanup, security and build evidence above. The exception is limited to Phase 09C. Sustained cross-browser performance remains unverified and public deployment remains blocked.

Phase 10 release-candidate verification must complete the following before public deployment unless the developer separately accepts the outstanding requirements.

1. Complete the remaining Chrome reference coverage with a 15-minute uninterrupted AC foreground session.
2. Complete the matched 15-minute uninterrupted Edge foreground session on AC.
3. Verify a genuine Firefox hidden-to-visible transition and the corresponding runtime behavior, or obtain separate approval of the documented Firefox limitation.

Record complete-session and verified foreground metrics separately and save measurements before teardown. Retain the historical frame gaps, the callback-delivery and observer timing uncertainties, and the open higher-occupancy, GPU/compositor and device/power coverage limits. The static-host, cache, rollback, rights, credits and developer authorization prerequisites remain applicable. Public repository visibility alone grants no distribution or deployment authorization.

The final engineering review covers the five documentation paths listed above. Production source, tests, dependency files, pinned CI and the asset registry remain identical to the inherited snapshot. The archived 236 passing tests across 24 files and zero findings in both audits apply to that snapshot. The eight production build files match the approved build byte for byte. This closeout added no benchmark samples or assets. Codex recorded the exception and performed the final engineering checks. The developer made the acceptance decision.

**PHASE 09C CONDITIONALLY APPROVED — READY FOR LOCAL COMMIT — PUBLIC DEPLOYMENT GATE REMAINS OPEN**
