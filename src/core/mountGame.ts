import type { RunOutcome } from "../simulation/playerWorldSimulation";
import { mvpRun, RunConfiguration } from "../content/runConfiguration";
import { createInputManager } from "../input/inputManager";
import { createDevelopmentScene } from "../rendering/developmentScene";
import { createDiagnostics } from "../ui/developmentDiagnostics";
import { GameRuntime } from "./gameRuntime";

import type { GameAudio } from "../audio/audio";
const mounted = new WeakMap<HTMLElement, () => void>();
type DebugWindow = Window & { render_game_to_text?: () => string };

export function mountGame(
  host: HTMLElement,
  configuration: RunConfiguration = mvpRun,
  onOutcome?: (result: RunOutcome) => void,
  presentation: typeof createDiagnostics = createDiagnostics,
  acceptsInput?: () => boolean,
  audio?: GameAudio,
  onFailure?: (message: string) => void,
) {
  if (!(configuration instanceof RunConfiguration))
    throw new TypeError("Expected a validated run configuration");
  mounted.get(host)?.();
  const begin = () => audio?.run(configuration.weapon.id, configuration.map.id);
  begin();
  const events = new AbortController();
  const options = { signal: events.signal };
  const errorMessage = document.createElement("p");
  errorMessage.setAttribute("role", "alert");

  let scene: ReturnType<typeof createDevelopmentScene> | undefined;
  let input: ReturnType<typeof createInputManager> | undefined;
  let diagnostics: ReturnType<typeof createDiagnostics> | undefined;
  const debugWindow: DebugWindow = window;

  const queuedShop: ("ammo" | "heal" | "damage" | "next")[] = [];
  const game: GameRuntime = new GameRuntime(
    {
      outcome: onOutcome,
      scheduler: {
        request: (callback) => window.requestAnimationFrame(callback),
        cancel: (id) => window.cancelAnimationFrame(id),
      },
      draw: (player, elapsed, reset) => {
        scene?.draw(player, elapsed, reset);
        diagnostics?.updateCombat(player);
        if (acceptsInput && !acceptsInput()) input?.clear();
      },
      command: (encounter) => {
        const held = (code: string) => Number(input?.isHeld(code) ?? false);
        const click = queuedShop.shift();
        // Catch-up frames may enter intermission before the next HUD draw.
        if (acceptsInput && (encounter !== "active" || !acceptsInput())) {
          input?.clear();
          return { right: 0, forward: 0, sprint: false, shop: click };
        }
        const pointer = input?.pointer();
        const automaticAim =
          configuration.weapon.firing === "auto-hitscan" &&
          pointer &&
          pointer.buttons & 1
            ? scene?.automaticAim(pointer, game.player)
            : undefined;
        return {
          automaticAim,
          shop:
            click ??
            (input?.consumePress("KeyN")
              ? "next"
              : input?.consumePress("Digit1")
                ? "ammo"
                : input?.consumePress("Digit2")
                  ? "heal"
                  : input?.consumePress("Digit3")
                    ? "damage"
                    : undefined),
          right: held("KeyD") - held("KeyA"),
          forward: held("KeyW") - held("KeyS"),
          sprint: !!(held("ShiftLeft") || held("ShiftRight")),
          fire: input?.consumeFire(),
          reload: input?.consumePress("KeyR"),
          aim: scene?.aim(pointer),
        };
      },
      observeStep: audio ? (player) => audio.observe(player) : undefined,
      publish: (current) => {
        audio?.pause(current.state !== "running");
        diagnostics?.update(current);
      },
      clearInput: () => {
        queuedShop.length = 0;
        input?.clear();
      },
      endInputStep: () => input?.endStep(),
      release() {
        try {
          events.abort();
        } finally {
          try {
            input?.dispose();
          } finally {
            scene?.dispose();
          }
        }
      },
      reportError(error) {
        diagnostics?.dispose();
        diagnostics = undefined;
        audio?.menu();
        console.error("DeadZone runtime failed", error);
        const message =
          "DeadZone could not run the scene. Check that WebGL 2 is available, then reload.";
        if (onFailure) onFailure(message);
        else {
          errorMessage.textContent = message;
          host.append(errorMessage);
        }
      },
    },
    configuration,
  );

  function readState() {
    return JSON.stringify({
      state: game.state,
      ticks: game.ticks,
      seconds: game.seconds,
      player: game.player,
      fps: game.fps,
      frameMs: game.frameMs,
      canResume: game.canResume,
      input: input?.pointer(),
      heldKeys: input?.heldCodes() ?? [],
      axes: "Y up, XZ ground. Pointer coordinates are canvas-relative CSS pixels.",
    });
  }

  function dispose() {
    game.dispose();
    diagnostics?.dispose();
    errorMessage.remove();
    if (debugWindow.render_game_to_text === readState)
      delete debugWindow.render_game_to_text;
    if (mounted.get(host) === dispose) mounted.delete(host);
  }

  mounted.set(host, dispose);
  if (import.meta.env.DEV) debugWindow.render_game_to_text = readState;
  game.start(() => {
    diagnostics = presentation(
      host,
      {
        shop: (item) => {
          if (
            game.state === "running" &&
            game.player.run.state === "intermission" &&
            queuedShop.at(-1) !== "next"
          )
            queuedShop.push(item);
        },
        toggle: () => game.togglePause(),
        restart: () => {
          begin();
          game.restart();
        },
      },
      configuration,
      !!onOutcome,
    );
    scene = createDevelopmentScene(
      host,
      {
        resized: () => {
          if (game.state === "paused") game.redraw();
        },
        context: (available) => game.setContextAvailable(available),
        error: (error) => game.fail(error),
      },
      configuration,
    );
    input = createInputManager(
      scene.canvas,
      window,
      () => game.togglePause(),
      (p) => (game.state === "running" ? scene?.aim(p) : undefined),
      acceptsInput,
    );
    game.setHidden(document.hidden);
    document.addEventListener(
      "visibilitychange",
      () => game.setHidden(document.hidden),
      options,
    );
    let locked = document.pointerLockElement === scene.canvas;
    document.addEventListener(
      "pointerlockchange",
      () => {
        const next = document.pointerLockElement === scene?.canvas;
        if (locked && !next) game.pause();
        locked = next;
      },
      options,
    );
    window.addEventListener("blur", () => game.pause(), options);
  });
  if (game.state === "paused") game.redraw();
  return dispose;
}
