import { SIMULATION_HZ } from "../core/fixedStepClock";
import type { createDiagnostics } from "./developmentDiagnostics";
import { maxEndlessWave } from "../content/endless";
import { config } from "../simulation/playerWorldSimulation";
import type { Player } from "../simulation/playerWorldSimulation";
import type { RunConfiguration } from "../content/runConfiguration";

export type Actions = Parameters<typeof createDiagnostics>[1];
const preparations = {
  contact: "Press strike",
  charge: "Charge incoming",
  shockwave: "Shockwave incoming",
  aimed: "Aimed volley",
  radial: "Radial burst",
} as const;
export function threatLabel(p: Player) {
  const attack = p.enemies.find(
    (e) => e.health > 0 && (e.mode === "windup" || e.mode === "dash"),
  );
  if (attack?.mode === "dash") return "Charging";
  if (attack?.attack) return preparations[attack.attack];
  if (attack?.archetype === "charger") return "Charge incoming";
  if (attack?.archetype === "spitter") return "Spitter firing";
  return attack ? "Incoming attack" : "";
}
export function shopOffers(p: Player, c: RunConfiguration) {
  const { weapon, economy } = c;
  return [
    {
      id: "ammo",
      name: "Ammunition",
      effect:
        "+" +
        (weapon.resupply?.purchase ?? economy.ammoRounds) +
        " reserve rounds",
      price: economy.ammoPrice,
      cap: p.combat.reserve >= weapon.reserveCapacity ? "Reserve full" : "",
    },
    {
      id: "heal",
      name: "Field dressing",
      effect: "+" + economy.healAmount + " health",
      price: economy.healPrice,
      cap: p.health >= config.health ? "Health full" : "",
    },
    {
      id: "damage",
      name: "Damage upgrade",
      effect:
        "+" +
        (weapon.resupply?.damageIncrease ?? economy.damageIncrease) +
        (weapon.spread ? " damage per pellet" : " damage"),
      price: economy.damagePrice,
      cap: p.run.damageLevel >= economy.damageLevels ? "Maximum level" : "",
    },
  ] as const;
}
export function createHud(
  onPause: (actions: Actions, ready: boolean) => void,
  onShop: (player: Player, c: RunConfiguration, actions: Actions) => void,
  onActive: () => void,
): typeof createDiagnostics {
  return (host, actions, c) => {
    if (!c) throw Error("Missing run configuration");
    const hud = document.createElement("section");
    hud.className = "combat-hud";
    hud.setAttribute("aria-label", "Combat status");
    hud.innerHTML =
      '<header><div><small class="site"></small><strong class="wave"></strong><span class="count"></span></div><button type="button">Pause</button><aside class="warning" hidden><span role="status"></span><span aria-hidden="true"></span></aside></header><footer><div class="life"><label>Health <progress></progress><b></b></label><label>Stamina <progress></progress><b></b></label></div><div class="loadout"><small></small><strong></strong><span></span></div></footer>';
    const at = (s: string) => hud.querySelector<HTMLElement>(s)!;
    const output = (s: string) => {
      const node = at(s);
      return (value: string) => {
        if (node.textContent !== value) node.textContent = value;
      };
    };
    const wave = output(".wave"),
      count = output(".count"),
      warning = output(".warning [role=status]"),
      notice = at(".warning"),
      countdown = output(".warning [aria-hidden]"),
      ammo = output(".loadout strong"),
      reload = output(".loadout span");
    at(".site").textContent = c.map.name;
    at(".loadout small").textContent = c.weapon.name;
    const meters = [...hud.querySelectorAll("progress")];
    meters[0].max = config.health;
    meters[1].max = config.stamina;
    const values = [
      output(".life label:first-child b"),
      output(".life label:last-child b"),
    ];
    const pause = at("button");
    pause.onclick = () => actions.toggle();
    host.append(hud);
    return {
      updateCombat(p) {
        const r = p.run,
          weapon = p.combat;
        [p.health, p.stamina].forEach((v, i) => {
          const n = Math.ceil(v);
          if (meters[i].value !== n) meters[i].value = n;
          values[i](String(n));
        });
        hud.classList.toggle("critical", p.health <= 25);
        wave("Wave " + r.wave + (c.endless ? "" : " / " + c.waves.length));
        count(
          p.enemies.filter((e) => e.health > 0).length +
            " active · " +
            r.pending +
            " inbound · " +
            r.currency +
            " supplies",
        );
        ammo(weapon.magazine + " / " + weapon.reserve);
        reload(
          weapon.reload
            ? "Reloading · " + weapon.reload.toFixed(1) + " s"
            : weapon.magazine
              ? "Rounds"
              : "R · " + (weapon.reserve ? "Reload" : "Emergency supply"),
        );
        const boss = p.enemies.find(
          (e) =>
            e.health > 0 &&
            (e.archetype === "warden" || e.archetype === "overlord"),
        );
        const attack = threatLabel(p);
        const danger = attack || (r.warning ? "Enemy entry" : "");
        notice.hidden = !boss && !danger;
        countdown(
          !attack && r.warningTicksRemaining > 0
            ? " · " +
                (
                  Math.ceil((r.warningTicksRemaining * 10) / SIMULATION_HZ) / 10
                ).toFixed(1) +
                " s"
            : "",
        );
        warning(
          [
            boss
              ? boss.name +
                " · " +
                Math.ceil(boss.health) +
                " / " +
                boss.maxHealth
              : "",
            danger,
          ]
            .filter(Boolean)
            .join(" — "),
        );
        if (r.state === "intermission") onShop(p, c, actions);
        else if (r.state === "active") onActive();
      },
      update(game) {
        if (game.state === "paused") onPause(actions, game.canResume);
      },
      dispose() {
        hud.remove();
      },
    };
  };
}
export const atWaveLimit = (p: Player, c: RunConfiguration) =>
  !!c.endless && p.run.wave >= maxEndlessWave;
