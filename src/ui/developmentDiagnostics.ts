import { maxEndlessWave } from "../content/endless";
import { SIMULATION_HZ } from "../core/fixedStepClock";
import type { GameRuntime } from "../core/gameRuntime";

import { mvpRun, type RunConfiguration } from "../content/runConfiguration";
import { config, type Player } from "../simulation/playerWorldSimulation";
export function createDiagnostics(
  host: HTMLElement,
  controls: {
    shop(item: "ammo" | "heal" | "damage" | "next"): void;
    toggle(): void;
    restart(): void;
  },
  configuration: RunConfiguration = mvpRun,
  campaign = false,
) {
  const { map, weapon, economy, waves } = configuration;
  const firingLabel = {
    "semi-auto-hitscan": "Semi-auto hitscan",
    "auto-hitscan": "Automatic hitscan",
    spread: "Semi-auto spread",
    projectile: "Semi-auto projectile",
  }[weapon.firing];
  const mapLabel = document.createElement("p");
  mapLabel.className = "development-label";
  const difficulty = configuration.difficulty.id;
  const endless = !!configuration.endless;
  mapLabel.textContent =
    map.name +
    (campaign
      ? (endless ? " / Endless / " : " / Campaign / ") +
        difficulty[0].toUpperCase() +
        difficulty.slice(1)
      : configuration === mvpRun
        ? " / Original MVP"
        : " / Development preview");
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
    return (current: number, maximum = max, title: string | null = name) => {
      label.style.display = title === null ? "none" : "";
      if (title === null) return;
      label.firstChild!.textContent = title;
      bar.max = maximum;
      bar.value = current;
      value.textContent = Math.ceil(current) + " / " + maximum;
    };
  }
  const health = meter("Health", config.health),
    stamina = meter("Stamina", config.stamina);
  const targetMeter = meter(
    waves[0].schedule[0].definition.name,
    waves[0].schedule[0].definition.health,
  );
  const ammo = document.createElement("p");
  ammo.className = "development-readout";
  panel.append(ammo);
  panel.append(readout, buttons, hint);
  host.append(mapLabel, panel);

  const events = new AbortController();
  pause.addEventListener("click", controls.toggle, { signal: events.signal });
  restart.addEventListener("click", controls.restart, {
    signal: events.signal,
  });

  const shop = document.createElement("div");
  panel.append(shop);
  const offers: {
    id: "ammo" | "heal" | "damage";
    label: string;
    button: HTMLButtonElement;
  }[] = [];
  let advance: HTMLButtonElement | undefined;
  for (const [id, label] of [
    [
      "ammo",
      `Ammo +${weapon.resupply?.purchase ?? economy.ammoRounds} (${economy.ammoPrice})`,
    ],
    ["heal", `Heal +${economy.healAmount} (${economy.healPrice})`],
    [
      "damage",
      `Damage +${weapon.resupply?.damageIncrease ?? economy.damageIncrease} (${economy.damagePrice})`,
    ],
    ["next", "Start next wave"],
  ] as const) {
    const button = document.createElement("button");
    button.textContent = label;
    button.type = "button";
    button.addEventListener("click", () => controls.shop(id), {
      signal: events.signal,
    });
    shop.append(button);
    if (id !== "next") offers.push({ id, label, button });
    else advance = button;
  }
  shop.hidden = true;
  let previousTarget: string | undefined,
    lastMagazine = -1,
    lastReserve = -1,
    lastReload = -1;
  let lastStatus = "",
    lastPlayerHealth = -1;
  function updateCombat(player: Player) {
    shop.hidden = player.run.state !== "intermission";
    if (advance && endless)
      advance.disabled = player.run.wave === maxEndlessWave;
    const c = player.combat;
    const effectiveDamage =
      weapon.damage +
      (weapon.resupply?.damageIncrease ?? economy.damageIncrease) *
        player.run.damageLevel;
    if (!shop.hidden) {
      const available = {
        ammo:
          player.run.currency >= economy.ammoPrice &&
          c.reserve < weapon.reserveCapacity,
        heal:
          player.run.currency >= economy.healPrice &&
          player.health < config.health,
        damage:
          player.run.currency >= economy.damagePrice &&
          player.run.damageLevel < economy.damageLevels,
      };
      for (const { id, label, button } of offers) {
        const text = available[id] ? label : label + " · unavailable";
        if (button.textContent !== text) button.textContent = text;
      }
    }
    const boss = player.enemies.find(
      (e) =>
        e.health > 0 &&
        (e.archetype === "warden" || e.archetype === "overlord"),
    );
    const status =
      "Wave " +
      player.run.wave +
      (endless
        ? " / " + player.run.completedWaves + " cleared"
        : "/" + waves.length) +
      " · " +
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
            "/" +
            economy.damageLevels +
            " · " +
            (endless && player.run.wave === maxEndlessWave
              ? "Wave limit reached. Restart to play again."
              : player.run.shopMessage) +
            (endless
              ? " / Uncollected drops expire when you start the next wave."
              : "")
          : player.enemies.some((e) => e.mode === "dash")
            ? "Charge in progress"
            : player.enemies.some((e) => e.mode === "windup")
              ? "Incoming strike"
              : player.combat.magazine + player.combat.reserve === 0
                ? "R Emergency supply +" +
                  (weapon.resupply?.emergency ?? economy.emergencyRounds)
                : "") +
      (player.run.warning ? " / Entry warning" : "") +
      (boss && player.run.state === "active"
        ? " / " +
          boss.name +
          " " +
          boss.mode +
          (boss.mode === "windup" ? " " + boss.attack : "")
        : "") +
      (player.health === 0
        ? "Defeated · " + player.run.eliminated + " eliminated · Restart"
        : "");
    if (player.health !== lastPlayerHealth) {
      health(player.health);
      lastPlayerHealth = player.health;
    }
    const enemy =
      player.run.state === "active"
        ? (boss ?? player.enemies.find((e) => e.health > 0))
        : undefined;
    const targetKey = enemy ? enemy.id + ":" + enemy.health : "";
    if (previousTarget !== targetKey) {
      targetMeter(enemy?.health ?? 0, enemy?.maxHealth, enemy?.name ?? null);
      previousTarget = targetKey;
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
      firingLabel +
      " · " +
      effectiveDamage +
      (weapon.firing === "spread" ? " damage/ray" : " damage") +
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
      mapLabel.remove();
    },
  };
}
