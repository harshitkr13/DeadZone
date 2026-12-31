# Phase 10A release-candidate verification and deployment preparation

## Baseline and initial acceptance assessment

The public `harshitkr13/DeadZone` repository was verified on `phase-10/release-submission`. HEAD, local main and live remote main matched `e35f79186b7af7f0d3f23f57bbf9359d360c7ba3`, tree `e7fddb24c0c31feca37f97d294a7c4348ab07905`. The initial worktree and index were clean. The Phase 10 branch is local-only with no upstream. The [post-merge Phase 09 CI](https://github.com/harshitkr13/DeadZone/actions/runs/52951262824) passed.

| Release gate | Result | Evidence or next requirement |
| --- | --- | --- |
| Clean installation, static checks, build and dependency audits | Pass | Exit codes and build comparison below. |
| Default automated suite | Three consecutive clean passes | The initial campaign-unlock failure did not reproduce on the unchanged candidate. Its cause remains unconfirmed. |
| Production loading and runtime cleanup | Pass locally | Eight byte-identical files and a fresh Chrome loading, failure and lifecycle contract. |
| Chrome sustained foreground on AC | Open | A new uninterrupted 15-minute run is required. Windows reported battery during Phase 10A preflight. |
| Edge sustained foreground on AC | Open | Matched uninterrupted 15-minute run required. Historical wall-time evidence did not establish matched foreground coverage. |
| Firefox visibility and pause | Open | Firefox 159.0 mounted a canvas. Opening a second tab and returning emitted no trusted visibility events and did not show a pause dialog. Exit 1. A verified native hidden-to-visible pair and deliberate resume, or separate developer acceptance, remains required. |
| Historical frame delivery and device coverage | Open risk | Historical stalls remain unexplained. High-occupancy retention and GPU/compositor findings remain limited to the measured conditions. |
| Distribution rights and third-party notices | Blocked | Confirm applicable contributor rights and release terms, then package the required notices with the files that actually ship. |
| RustLabs submission | Out of scope by developer direction | Eligibility remains unverified. This is no longer a portfolio release gate. |
| Static host | Proposed | Cloudflare Pages Direct Upload on Free. Approval and hosted verification are pending. |
| Public launch | NO-GO | Close or separately accept the applicable release gates and obtain explicit deployment authorization. |

## Regression and retained evidence

Node.js 22.22.2 and npm 10.9.7 were used locally. `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`, `npm audit --json`, `npm audit --omit=dev --json`, `npm ls --all` and `git diff --check` exited 0. Both audits found zero vulnerabilities. The initial `npm run test` exited 1 with 235 passes and one failure at the parameterized campaign-unlock case. The same default command on the unchanged checkout passed 236 tests across 24 files. This establishes a passing run and records test variability. The scoped 30-second lifecycle timeout and CI configuration were preserved.

All eight files in `dist/` matched the approved Phase 09B production build byte for byte. The artifact contains 649,739 bytes total. Initial decoded JavaScript remains 63,953 bytes and total application JavaScript 638,873 bytes. The 574,920-byte deferred gameplay chunk still emits the Vite size warning. Prior verified production loading defers the gameplay chunk until run entry, handles cancellation and duplicate start, and leaves zero gameplay canvases and pending gameplay callbacks on return to title in the measured flows. Campaign and Endless scenarios already accepted on this artifact were carried forward without replay. [Phase 09B loading evidence](09b-performance-optimization.md) · [Phase 09C cleanup evidence](09c-sustained-testing-and-release-readiness.md).

The accepted Chrome run completed 900.06 seconds at 59.60 FPS and cleared 15 Endless waves. Its uninterrupted 605.20-second verified foreground AC interval averaged 59.93 FPS, with p95 of 16.8 ms, p99 of 16.9 ms and no intervals above 100 ms. The 800.0 ms full-session outlier occurred outside the verified conditions. The earlier 383.5 ms and 967.0 ms Freight Depot gaps and 1,116.7 ms Overlord replay gap remain unexplained. These can affect real-time responsiveness. Current evidence neither establishes a release-blocking game defect nor rules out recurrence. Keep the observer bounded, save results before teardown, and report complete and independently verified foreground AC metrics separately. Obtain developer confirmation before each long run. [Phase 09A baseline](09a-performance-investigation-and-baseline.md) · [Phase 09C conditional decision](09c-sustained-testing-and-release-readiness.md#conditional-engineering-acceptance-and-final-phase-09-review).

## Rights, attribution and submission

- The source and asset records identify substantial Codex implementation and developer scope approval, feedback and acceptance. The editable project source includes original procedural visual geometry and effects, the local yard SVG, and original Web Audio synthesis for 37 effects, five instruments, three ambience beds and six named themes. The registry records no third-party art, font packs, recordings or musical samples. Provenance records support review but do not by themselves resolve contributor rights, ownership of generated material, or the terms of public distribution. Developer sign-off must identify the rights relied upon and authorize the release and credits. [Asset registry](../ASSET_REGISTRY.md) · [AI assistance log](../AI_ASSISTANCE_LOG.md).
- The repository has no tracked top-level project license or third-party notice file. Public GitHub visibility permits viewing and forking under GitHub's terms and does not grant a general distribution license. Document the developer's chosen distribution terms before release. [Project licensing requirements](../brain/17_LICENSING_REQUIREMENTS.md) · [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
- Three.js 0.187.0 is the only production package in the lockfile. Its installed MIT notice includes the Three.js authors' copyright and the permission text. The current eight-file artifact has no standalone notice or preserved Three.js license comment in the JavaScript. Include the complete versioned notice with any distributed bundle. Vite and other build and test tools are development dependencies, but the emitted preload helper is generated runtime code. Reconcile the Vite helper and any bundled tool-generated or inlined code against the installed packages and include applicable notices. If distributing a separate toolchain package, review that package inventory separately. No license grant or release file was added in this review. [Three.js license](https://threejs.org/license/) · [Vite license and bundled dependencies](https://github.com/vitejs/vite/blob/main/LICENSE).
- RustLabs' first-party product page describes carrying finished Three.js games and licensing private repositories with real history. Its Expert Code of Conduct defers permitted AI tools and authorship expectations to written project instructions. The project-specific terms for this submission were not verified from a first-party source. The supplied planning brief calls for a private repository and predominantly human-written code. DeadZone is public and documents substantial Codex authorship. Those are material eligibility concerns. Commit or LOC counts cannot resolve them. Obtain the relevant organizer terms and explicit eligibility guidance before providing repository access or submitting. [RustLabs products](https://rustlabs.ai/products) · [RustLabs Expert Code of Conduct](https://experts.rustlabs.ai/conduct) · [Recorded planning brief](../brain/17_LICENSING_REQUIREMENTS.md).

The first-party 3D Games project URL redirects to sign-in. The public referral listing describes private-status checks and rejection of mostly AI-generated work, and lists 30 October 2026 as its requested date. Those details provide historical context. The current offer and binding terms for DeadZone remain unverified. [RustLabs 3D Games project](https://experts.rustlabs.ai/platform/projects/codebases/3d-games) · [Public referral listing](https://remolite.com/jobs/3d-games-three-js-unreal-engine-codebases-rustlab).

## Proposed deployment and rollback plan

Recommend **Cloudflare Pages Free with manual Direct Upload** for this static browser application. The dashboard can take an already verified folder without connecting GitHub or installing a deploy CLI. The project fits the dashboard's 1,000-file and 25 MiB-per-file limits. Cloudflare currently documents free static asset requests and the platform `pages.dev` origin, so the expected recurring hosting cost is zero for the static-only plan and provider hostname. Hosted CI remains verification-only. Compared with a Git-connected host, manual upload makes the deployed artifact independent of branch pushes and merges. [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Limits](https://developers.cloudflare.com/pages/platform/limits/) · [Pricing](https://developers.cloudflare.com/pages/functions/pricing/).

1. After approval, build the signed-off source using Node `^22.13.0`, `npm ci` and `npm run build`. Vite outputs `dist/`. Use the default root base `/` on the HTTPS `pages.dev` hostname. A subpath target would require a corresponding Vite `base` and a fresh candidate check. Archive the release payload with approved notices, build versions and a per-file digest manifest before uploading. [Vite build guide](https://vite.dev/guide/build.html).
2. Manually upload only the approved static payload in a separately authorized release session. Use no Git integration, Functions, backend or custom domain. Start with Pages cache defaults and ETag revalidation. Keep HTML revalidatable. Keep asset filenames content-hashed and consider immutable cache headers for those assets only after an update and rollback smoke test. Avoid conflicting HTML cache rules. [Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Header configuration](https://developers.cloudflare.com/pages/configuration/headers/).
3. Verify HTTPS, root navigation, asset paths, response MIME types, cache headers, and cold and warm clients on the approved host. Confirm menu load omits the gameplay chunk, then verify first-play and restart can fetch the deferred chunk. Test an already-open title tab across an update, where an old deferred URL could fail or return HTML. For the first release, stop serving the build if a critical check fails and no earlier production deployment exists. For later releases, roll back to a retained known-good production deployment, or manually re-upload the locally archived known-good payload if the target has expired. Verify the rollback at the live origin. [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

## Progress and affected inventory

Phase 09 is merged with passing hosted CI. Phase 10A completed the build, dependency, provenance and deployment-plan review. The remaining browser and distribution gates hold the public release and submission decisions. No production source, tests, manifests, CI, assets, audio, or registry content changed. No host project or deployment integration was created.

- Added `docs/phase-reports/10a-release-candidate-verification.md`.
- Updated `docs/brain/brain.md` with the merged Phase 09 status and release gate.
- Updated `docs/AI_ASSISTANCE_LOG.md` with Codex review and verification attribution.

## Release blocker remediation

### Campaign-unlock failure investigation

The original run used Node 22.22.2 and npm 10.9.7 on Windows after a successful clean install, typecheck, lint and format check. It used the stock `npm run test` command with the default 24 isolated workers. The captured output reports 235 passing tests, one failure and 29.08 seconds wall time. The retained failure output ends with this source frame.

```text
    247|   ["hard", [1, 1, 1]],
    248| ] as const)("earns all campaign unlocks on %s", (difficulty, loads) =>…
```

The command emitted only the last 17 lines of the test output and did not save its complete output. The frame identifies the parameterized declaration in `tests/unit/integration07f.test.ts`. The nearby hard-mode fixture appears in the source context for both rows and does not identify the failed row. The exact mode, assertion or timeout message and stack above that frame were not preserved. The unchanged prior retry passed all 236 tests. No historical failure mechanism was inferred from that retry.

The test file, Vitest configuration, lockfile and production source match the approved Phase 09 baseline. The two rows each construct a new campaign session with private maps and a new simulator and driver grid per map. The fixed-step playback and the tested progression API are synchronous. Storage is a local closure with no access to browser or disk persistence. The tests verify victory and elimination count, outcome consumption, campaign completion, serialization and restored unlocks. Shared campaign definitions are inputs to fresh run configurations. The module-level outcome table is a weak map keyed by object identity and validates the owning configuration before consuming an outcome. No concrete shared-state, asynchronous, ordering or persistence defect was demonstrated.

Resource contention remains plausible. The failed run reported roughly 3.70 seconds average per-worker startup and 29.08 seconds overall. Phase 09's archived local suite reported 8.32 seconds, its final hosted suite passed, and the previous Phase 10A unchanged successful retry took 21.62 seconds. These are process-wide observations under different conditions. They cannot identify whether the original failure was a timeout or a gameplay assertion. No assertions, test selection, timeouts or production code were changed.

### Remediation regression and serving results

Clean installation, typecheck, lint, format check, build, both JSON audits, dependency listing and Git whitespace checks all exited 0. Both audits reported zero findings. Three consecutive default `npm run test` commands each exited 0 with 236 passing tests across 24 files, taking 22.41 s, 8.86 s and 5.22 s. Complete outputs were saved locally outside the repository.

The eight-file production artifact matched the approved Phase 09B bytes again. The files are `index.html`, `assets/index-BNnNLeXu.js`, `assets/index-COJhPHIp.css`, `assets/mountGame-CVDgCHHB.js`, `assets/playerWorldSimulation-CnkMaRZC.js`, `assets/preload-helper-DdBB-4Xk.js`, `assets/production-BD6yX-H8.js` and `assets/production-fkd2lLu0.css`.

The local Vite preview served the root HTML and the referenced root-relative assets. The checked scripts, deferred gameplay module and CSS returned 200 with the expected JavaScript or CSS content type and `Cache-Control: no-cache`. The existing headed Chrome production contract exited 0, verifying deferred fetch, cancellation, loading failure, restart, one active canvas and frame chain, and cleanup on return to title. This was an untimed local smoke check. Cloudflare HTTPS, cache defaults, missing-asset behavior and rollback were verified against platform documentation. Actual hosted responses and rollback remain acceptance checks for a separately approved deployment. Keep the provider defaults initially and account for the Pages HTML fallback when checking missing JS requests. [Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

### Distribution inventory and decisions

| Material | Exact source or artifact | Proposed notice or disposition |
| --- | --- | --- |
| Project TypeScript, tooling, styles and documentation | `src/`, `tests/`, project configuration, `docs/` and root Markdown at the approved commit | Keep the existing public visibility. For a portfolio release, recommend a limited permission to access and play the hosted game, reserving applicable project rights. Obtain developer confirmation of authority over contributions and generated material. Approve the wording of a root `LICENSE` describing project terms and place the approved project terms alongside the release payload. Keep upstream licenses separate. No license file has been created. |
| Procedural visuals and geometry | `src/styles/yard.svg`, `src/rendering/assets/{industrialEnvironment,productionEnemies,productionWeapons,referenceAssets,solidBatch}.ts`, `src/rendering/{developmentScene,presentation}.ts` and the registered layout sources | Credit Codex for the authored geometry, illustration, animation and effects, and the developer for direction, review and acceptance. Generation sources are tracked. The SVG is inlined in production CSS. No separately distributed art archive or downloaded asset was identified. |
| Original procedural sound and music | `src/audio/score.ts`, `src/audio/synthesis.ts` and the audio engine files under `src/audio/` | Credit Codex for the six themes, 37 effects, five instrument definitions and three ambience beds. Credit the developer for review and listening acceptance. The browser synthesizes them from code. No recordings or music files are distributed. |
| Three.js 0.187.0 | Three.js renderer and related code in the deferred gameplay bundle. The lockfile lists it as the sole runtime package. | Include the exact `node_modules/three/LICENSE` text, MIT, including the copyright of the Three.js authors. [Three.js license](https://threejs.org/license/). |
| Vite 8.4.0 emitted runtime code | `assets/preload-helper-DdBB-4Xk.js` matches the CSS preload and error-handling code in `node_modules/vite/dist/node/chunks/node.js`. The entry also contains module-preload bootstrap code. | Vite is a development dependency with code present in the runtime artifact. Include the versioned Vite MIT core license and the applicable notices for shipped helper code. Preserve the installed Vite notices during packaging review. [Vite 8.4.0 license](https://github.com/vitejs/vite/blob/v8.4.0/LICENSE). |
| Other development tooling | TypeScript, ESLint, Prettier, Vitest, type packages and development transitive packages. The proposed upload contains no `node_modules` or tooling package tree. | Do not ship the installer tree. Reconcile build-emitted helper code against its source and licenses when preparing the final payload. A separately distributed toolchain would need its own notice review. |
| Release notice and disclosure files | Proposed `dist/THIRD_PARTY_NOTICES.txt` and `dist/CREDITS.txt`, alongside the approved project terms | Keep complete, versioned upstream license text in the notices, and point credits to the AI assistance and asset records. Package these files only after the developer approves the project terms and final inventory. The current eight-file comparison is the application build, before adding the release notices. |

The developer directed Phase 10A to skip the RustLabs requirement. RustLabs eligibility remains unverified and submission is outside this portfolio release scope. The repository remains public and its Codex authorship remains documented.

### Developer decisions still required

The developer confirmed the sustained AC foreground conditions remain unavailable. No new sustained sessions were started. Separately accept the missing sustained Chrome and Edge coverage or complete both sessions when conditions permit. Obtain a trusted native Firefox hidden-to-visible pair and deliberate resume, or separately accept that limitation. Consider the unresolved possibility of long frame interruptions and the retained historical Chrome sample when making these decisions. Approve the project rights and license wording, notice inventory, and final distribution authorization. Review the Cloudflare manual plan and separately authorize any first upload. No deployment resources have been created.

## Final developer acceptance and controlled deployment preparation

The developer approved Phase 10A technical verification and accepted the outstanding Chrome and Edge foreground AC coverage and genuine Firefox visibility limitation for the portfolio V1.0 release. The developer approved Cloudflare Pages Free with manual Direct Upload as the intended host. This acceptance supplies no new browser measurements and does not authorize uploading or deploying. RustLabs remains outside scope.

| Current release gate | Disposition |
| --- | --- |
| Phase 09 hosted CI and Phase 10A technical verification | Accepted. Three consecutive default full-suite runs passed 236 tests across 24 files. Both audits found zero vulnerabilities. |
| Chrome and Edge sustained coverage, Firefox visibility | Exception accepted for the portfolio release. The incomplete coverage is published in the candidate's credits. |
| Historical stalls, deferred chunk size and initial test failure | Documented residual limitations. Causes of the historical stalls and non-reproduced campaign failure remain unconfirmed. |
| Production payload | Local release ZIP verified. All eight application files are byte-identical to the approved build. The ZIP adds terms, attribution, and third-party notices. |
| Project rights and portfolio terms | Approved. Publisher Harshit Kumar confirmed first-party distribution authority and the limited portfolio grant. |
| Third-party notices and authorship | Included in the candidate. Three.js and Vite runtime notices are complete, with an additional Rolldown notice for generated helpers. Credits accurately describe Codex and developer contributions. |
| Cloudflare setup, deployment and rollback | Manual hosting approach approved. The local payload and archive are prepared. Upload and live verification require separate authorization. |
| Local milestone commit | Ready for separate commit authorization. The reviewed tree is captured through a temporary index. |

### Approved portfolio terms

Harshit Kumar confirmed authority to publish and distribute the first-party code and procedural assets, including contributions under both recorded Git author identities and Codex-assisted work. He confirmed that no employer, client, contributor or account restriction prevents this release and approved the portfolio terms. The canonical [portfolio terms](../../public/LICENSE.txt) are bundled at `/LICENSE.txt`. They permit free viewing and browser gameplay of the authorized hosted version and the browser copies necessary for that use. Existing legal rights, applicable GitHub terms, and third-party licenses retain their effect. The [credits](../../public/CREDITS.txt) identify the publisher and preserve Codex and developer attribution.

The notice file contains the complete installed Three.js 0.187.0 MIT license, the Vite 8.4.0 MIT core license for the shipped modulepreload and CSS preloading code, and the complete Rolldown 1.3.4 MIT license as a precaution for generated bundle helpers. Development-only package folders, test materials, and benchmark artifacts are excluded. [Three.js r187 license](https://github.com/mrdoob/three.js/blob/r187/LICENSE) · [Vite 8.4.0 license](https://github.com/vitejs/vite/blob/v8.4.0/LICENSE) · [Rolldown 1.3.4 license](https://github.com/rolldown/rolldown/blob/v1.3.4/LICENSE).

### Verified candidate and rollback archive

The build completed successfully with the inherited deferred-chunk warning. The eleven-file `DeadZone-v1.0.zip` contains the eight application paths listed in the remediation regression section, plus `CREDITS.txt`, `LICENSE.txt` and `THIRD_PARTY_NOTICES.txt`. The application files match the approved production build byte for byte. The ZIP entries were read back and verified against the per-file SHA-256 manifest. The `v1.0` preparation directory retains the ZIP, `SHA256SUMS.txt` and `ARCHIVE-SHA256.txt` outside the repository. The ZIP checksum is `0ed0da06dfbd73e14c9c06e6db80d6c9a10a6bed67f6784a91f4bc95c563bfc5`. The archive preserves the verified first release payload. There is no previous production deployment to restore.

After separate deployment authorization, manually upload only the verified payload to Cloudflare Pages Free, keeping the default root base `/` on the HTTPS `pages.dev` origin. Keep the checksum files outside the upload. Verify response headers, credits, notices, project terms, deferred first-play loading and cleanup on the live origin. Preserve each shipped payload and its manifest externally. If a later release fails, roll back to the last retained known-good production deployment or manually re-upload its verified archive. If the first release fails and no previous production release exists, take the affected release offline. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

Exact affected inventory for this snapshot:

- Modified `docs/AI_ASSISTANCE_LOG.md`.
- Modified `docs/brain/brain.md`.
- Added `docs/phase-reports/10a-release-candidate-verification.md`.
- Added `public/CREDITS.txt`.
- Added `public/LICENSE.txt`.
- Added `public/THIRD_PARTY_NOTICES.txt`.

**PHASE 10A APPROVED — READY FOR LOCAL COMMIT AND CONTROLLED DEPLOYMENT**
