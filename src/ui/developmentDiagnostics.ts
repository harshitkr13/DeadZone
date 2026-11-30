import { SIMULATION_HZ } from "../core/fixedStepClock";
import type { GameRuntime } from "../core/gameRuntime";

import { tuning } from "../enemy/pursuer";
import { weapon } from "../combat/combat";
import { config, type Player } from "../simulation/playerWorldSimulation";
export function createDiagnostics(
  host: HTMLElement,
  controls: {
    shop(item: "ammo" | "heal" | "damage" | "next"): void;
    toggle(): void;
    restart(): void;
  },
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
  const targetMeter = meter("Pursuer", tuning.health);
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

  const shop = document.createElement("div");
  panel.append(shop);
  for (const [id, label] of [
    ["ammo", "Ammo +24 (2)"],
    ["heal", "Heal +40 (3)"],
    ["damage", "Damage +10 (5)"],
    ["next", "Start next wave"],
  ] as const) {
    const button = document.createElement("button");
    button.textContent = label;
    button.type = "button";
    button.addEventListener("click", () => controls.shop(id), {
      signal: events.signal,
    });
    shop.append(button);
  }
  shop.hidden = true;
  let previousHealth = -1,
    lastMagazine = -1,
    lastReserve = -1,
    lastReload = -1;
  let lastStatus = "",
    lastPlayerHealth = -1;
  function updateCombat(player: Player) {
    shop.hidden = player.run.state !== "intermission";
    const c = player.combat;
    const status =
      "Wave " +
      player.run.wave +
      "/3 · " +
      player.run.currency +
      " supplies · " +
      player.enemies.filter((e) => e.health > 0).length +
      " alive · " +
      player.run.pending +
      " pending · " +
      (player.run.state === "victory"
        ? "Victory · " + player.run.eliminated + " eliminated · Restart"
        : player.run.state === "intermission"
          ? "Intermission · Damage level " +
            player.run.damageLevel +
            "/2 · " +
            player.run.shopMessage
          : player.enemies.some((e) => e.mode === "windup")
            ? "Incoming strike"
            : player.combat.magazine + player.combat.reserve === 0
              ? "R Emergency supply +6"
              : "") +
      (player.health === 0
        ? "Defeated · " + player.run.eliminated + " eliminated · Restart"
        : "");
    if (player.health !== lastPlayerHealth) {
      health(player.health);
      lastPlayerHealth = player.health;
    }
    const enemyHealth = player.enemies.find((e) => e.health > 0)?.health ?? 0;
    if (previousHealth !== enemyHealth) {
      targetMeter(enemyHealth);
      previousHealth = enemyHealth;
    }
    const reloadTenths = Math.ceil(c.reload * 10);
    if (
      lastMagazine === c.magazine &&
      lastReserve === c.reserve &&
      lastReload === reloadTenths &&
      lastStatus === status
    )
      return;
    lastStatus = status;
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
      (" · " + status);
  }
  return {
    updateCombat,
    update(game: GameRuntime) {
      const player = game.player;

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
