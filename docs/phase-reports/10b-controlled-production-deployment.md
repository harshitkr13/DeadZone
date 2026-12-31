# Phase 10B controlled production deployment

## Verified preflight

The public DeadZone repository matched the authorized baseline on `phase-10/release-submission`. The checked-out commit was `b01c2f012cece78495467b7dfc115b14dc0b4c47`, the tree was `c7379d453048ffd1a52a7824a754d3ddd0a57950`, and local main was `e35f79186b7af7f0d3f23f57bbf9359d360c7ba3`. The worktree and index were clean at preflight. The inherited post-commit suite passed 236 tests across 24 files. This is prior engineering evidence. [Phase 10A release record](10a-release-candidate-verification.md).

The existing `DeadZone-v1.0.zip` matched SHA-256 `0ed0da06dfbd73e14c9c06e6db80d6c9a10a6bed67f6784a91f4bc95c563bfc5`. All eleven entries matched the per-file manifest. Eight application files were byte-identical to the approved build, and the three public documents matched the committed license, credits and notices. The archive was neither rebuilt nor changed.

## Hosting and deployment status

The authorized target is Cloudflare Pages Free, using manual dashboard Direct Upload for the requested `deadzone` project. The dashboard supports a ZIP or static folder. This eleven-file artifact is within the dashboard's 1,000-file and 25 MiB-per-file limits. Static asset requests on Pages are free. No Git integration, paid service, or custom domain is in scope. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Cloudflare Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/).

Cloudflare created the Pages project as `deadzone` and assigned the production hostname `deadzone-emi.pages.dev`. The dashboard reported 11 of 11 files uploaded and a successful production deployment on the Pages `main` label. The label is not a Git integration. The deployment ID is `7239c40d-305f-4ebf-8a33-dca124513470`. The dashboard displayed 17:02 on 31 December 2026 local time, corresponding to 11:32 UTC at the displayed minute precision. Static hosting cost is $0 on the Free plan. No Git connection, paid service, custom domain or additional deployment was created. [Production site](https://deadzone-emi.pages.dev/).

| Production acceptance check | Evidence |
| --- | --- |
| HTTPS root, exact deployed bytes, JS and CSS MIME types, network and cache behavior | All eleven public responses returned 200 with browser-style requests and matched the approved per-file release manifest. HTML, JavaScript, CSS and text had the expected media types. Responses advertised `public, max-age=0, must-revalidate`. A conditional request using the gameplay chunk's ETag returned 304. An initial bare Python HTTP probe received 403. Production browser sessions and browser-style requests reached the site. |
| Chrome and Edge fresh sessions, campaign entry, movement, aiming, firing and reload | Both passed fresh-session title and campaign entry, deferred fetch, single canvas, pointer fire with magazine decrement, reload with magazine recovery, and sprint input with stamina consumption. Both eliminated enemies with aimed fire. |
| Wave advancement, shop, pause and resume, restart and title cleanup | Both passed pause, resume, restart with canvas replacement, and return to title with zero canvases. Both reached the wave-one intermission shop and advanced to wave two. |
| Trusted audio activation and persistence across reload | Both browsers observed an AudioContext running after a trusted Settings click. Large Combat HUD persisted through reload in both. Both recorded a real Endless wave clear and displayed Best wave 1 after reload. |
| Public credits, license and third-party notices | All three returned HTTP 200 as plain text and matched the approved per-file checksums. |

There is no earlier production deployment to roll back to. Preserve the verified ZIP for recovery. If the first deployment fails production verification, stop further publication and obtain authorization before removing the deployment or uploading a correction.

Browser sessions used Chrome 159.0.8154.113 and Edge 159.0.4402.78 in fresh test profiles. The production loading contract also passed in both, including deliberate cancellation and a separately injected request failure. The normal-load sessions recorded no unexpected console errors, page errors or failed same-origin requests on the passing runs. An initial Edge test hit a 7.5-second harness deadline while the game showed Loading gameplay. A retry on the same deployment passed with a 20-second observation window and no application or deployment change. Two early Chrome play attempts ended in ordinary defeat before reaching the shop. A subsequent run used screenshot-guided pointer aim and ordinary browser controls to clear the wave. The Endless check seeded only campaign unlock records in a disposable profile to enter the mode. The app itself earned, wrote and reloaded the Endless result.

The developer previously accepted the uncompleted sustained Chrome and Edge foreground AC checks and unverified Firefox visibility transition for this portfolio release. The historical frame stalls and deferred gameplay chunk warning remain documented. Production smoke tests do not replace sustained measurements.

## Handoff

V1.0 is publicly playable and ready for final release review. The only working-tree changes are this report, the project brain and the AI assistance log. No repository publication or Phase 10C implementation was performed. Retain the approved ZIP and its manifest as the recovery source for this first production release.

**PHASE 10B DEPLOYMENT COMPLETE — V1.0 LIVE — READY FOR FINAL RELEASE REVIEW**
