# UI and UX

Use HTML menus over the Three.js canvas. The production flow covers title, mode, map and difficulty selection, play, pause/settings, between-wave upgrades, results and restart. For the MVP expose start, wave state, one upgrade feedback path and restart.

HUD priorities are immediate threats, health, stamina, ammo, collected resources and current wave. Use text or shape alongside color for damage, empty ammo and purchase eligibility. Keep aim and enemies visible beneath the HUD. Provide keyboard-operable menus, visible focus and readable labels. Return focus to play when closing an overlay and suppress gameplay input while a menu is active.

Audio begins after a user gesture. Persist volume and mute choices. Verify resize, muted play, focus loss and results-to-restart flow. The initial input target is desktop keyboard and mouse. Touch controls and small-screen gameplay remain future scope decisions.

## Production interface

The default entry opens the title. Play leads through mode and site setup, while the development server retains its preview at `/?preview`. The production HUD reads the runtime snapshot. Intermission purchases enter the fixed-step command queue. Results follow a claimed campaign or Endless outcome. Native dialogs own keyboard focus during menus. Pause, hidden-window and context-loss recovery require deliberate resume.

Reduced interface motion and larger HUD typography persist in the version-one `deadzone.interface.v1` record. A separate reset restores interface defaults. Store master (55%), music (35%), effects including ambience (70%) and mute (off) separately in deadzone.audio.v1. Validate integer percentages independently. Keyboard sliders show values. Mute retains levels. Reset restores both preference groups without changing progression. Menu music begins after activation and continues across title submenus without restarting on Back. Pause stops the score and gameplay sounds while allowing UI feedback. [Implementation and verification](../phase-reports/08a-production-ui-and-settings.md).

The saved Reduce motion preference applies to the interface and arena. It suppresses decorative movement, recoil, trails and sparks while retaining static attack cues, projectile bodies, facing, health feedback and a reload posture. Changes apply on the next draw, including after resume or restart.

The native **Graphics Quality** control offers Low, Balanced and Enhanced in title and pause Settings. The version-one `deadzone.graphics.v1` record stores the requested tier separately from interface, audio and campaign records. Missing, denied or invalid graphics storage starts at Low. Reset restores Low and the existing interface and audio defaults. A paused change prepares and draws a replacement view against the current snapshot before switching to it. The run stays paused and retains its state. Settings displays the active setting when it differs from the saved selection, including capability fallback. Reduced Motion applies independently. Low is the default while Phase 11H qualification is open. [Phase 11G verification](../phase-reports/11g-graphics-quality-and-accessibility.md).

## Integrated presentation

[Phase 08G integration](../phase-reports/08g-production-presentation-integration.md) keeps the industrial menu layout. Place the warning below the actual header height. Name windups and dashes in text, with priority over the spawn countdown. Present the reserved entry time visually outside the live announcement. Describe Scattergun damage per pellet. After a purchase, restore keyboard focus to its offer or the enabled next-wave control. Behind cover use an up chevron for the operator, down for enemies and a plus for supplies. Also mark a close Rusher. These cues persist in reduced motion and muted play.
