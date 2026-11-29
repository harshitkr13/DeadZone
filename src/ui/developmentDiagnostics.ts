import { SIMULATION_HZ } from "../core/fixedStepClock";
import type { GameRuntime } from "../core/gameRuntime";

import { weapon, target } from "../combat/combat";
import { config, type Player } from "../simulation/playerWorldSimulation";
export function createDiagnostics(
  host: HTMLElement,
  controls: { toggle(): void; restart(): void },
) {
  const panel = document.createElement("section");
  panel.className = "development-diagnostics";
  panel.setAttribute("aria-label", "Development diagnostics");
  const readout = document.createElement("p");
  readout.className = "development-readout";
  const pause = document.createElement("button");
  const restart = document.createElement("button");
  pause.type = restart.type = "button";
  restart.textContent = "Restart";
  const buttons = document.createElement("div");
  buttons.className = "development-controls";
  buttons.append(pause, restart);
  const hint = document.createElement("small");
  hint.textContent =
    "WASD move / Shift sprint / Mouse aim / Click fire / R reload / Esc pause";
  function meter(name: string, max: number) {
    const label = document.createElement("label"),
      bar = document.createElement("progress"),
      value = document.createElement("span");
    bar.max = max;
    label.className = "vitals";
    label.append(name, bar, value);
    panel.append(label);
    return (current: number) => {
      bar.value = current;
      value.textContent = Math.ceil(current) + " / " + max;
    };
  }
  const health = meter("Health", config.health),
    stamina = meter("Stamina", config.stamina);
  const targetMeter = meter("Target", target.health);
  const ammo = document.createElement("p");
  ammo.className = "development-readout";
  panel.append(ammo);
  panel.append(readout, buttons, hint);
  host.append(panel);

  const events = new AbortController();
  pause.addEventListener("click", controls.toggle, { signal: events.signal });
  restart.addEventListener("click", controls.restart, {
    signal: events.signal,
  });

  let previousHealth = -1,
    lastMagazine = -1,
    lastReserve = -1,
    lastReload = -1;
  function updateCombat(c: Player["combat"]) {
    if (previousHealth !== c.health) {
      targetMeter(c.health);
      previousHealth = c.health;
    }
    const reloadTenths = Math.ceil(c.reload * 10);
    if (
      lastMagazine === c.magazine &&
      lastReserve === c.reserve &&
      lastReload === reloadTenths
    )
      return;
    lastMagazine = c.magazine;
    lastReserve = c.reserve;
    lastReload = reloadTenths;
    ammo.textContent =
      weapon.name +
      " · " +
      c.magazine +
      " loaded / " +
      c.reserve +
      " reserve" +
      (c.reload
        ? " · Reloading " + (reloadTenths / 10).toFixed(1) + " s"
        : !c.magazine
          ? " · Empty"
          : "") +
      (c.health === 0 ? " · Target eliminated" : "");
  }
  return {
    updateCombat,
    update(game: GameRuntime) {
      const player = game.player;
      health(player.health);
      stamina(player.stamina);
      const measured =
        game.fps === null
          ? "— FPS · — ms"
          : `${game.fps.toFixed(1)} FPS · ${game.frameMs?.toFixed(1)} ms`;
      readout.textContent = `${game.state} · ${measured} · ${SIMULATION_HZ} Hz sim · ${game.ticks} ticks · ${game.seconds.toFixed(2)} s sim`;
      const running = game.state === "running";
      const paused = game.state === "paused";
      pause.textContent = running ? "Pause" : "Resume";
      pause.disabled = !running && (!paused || !game.canResume);
      restart.disabled = !running && !paused;
    },
    dispose() {
      events.abort();
      panel.remove();
    },
  };
}
