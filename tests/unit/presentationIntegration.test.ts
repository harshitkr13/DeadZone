import { BoxGeometry, InstancedMesh, Quaternion, Scene } from "three";
import { expect, it, vi } from "vitest";
import { campaignConfiguration } from "../../src/content/campaign";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { shopOffers, threatLabel } from "../../src/ui/combatHud";
import { RunSounds } from "../../src/audio/events";
import {
  createFeedback,
  createMarkers,
  behindCover,
} from "../../src/rendering/presentation";
import { SIMULATION_HZ } from "../../src/core/fixedStepClock";

const make = (weapon = "starter-pistol") =>
  new PlayerWorldSimulation(
    1 / SIMULATION_HZ,
    campaignConfiguration("salvage-yard", "normal", weapon),
  );

it("only exposes a countdown while a spawn point is reserved", () => {
  const sim = make();
  for (let i = 0; i < 29; i++) sim.step();
  expect(sim.player.run.warningTicksRemaining).toBe(0);
  for (let left = 60; left > 0; left--) {
    sim.step();
    expect(sim.player.run.warning).toBeDefined();
    expect(sim.player.run.warningTicksRemaining).toBe(left);
  }
  sim.step();
  expect(sim.player.enemies).toHaveLength(1);
  expect(sim.player.run.warning).toBeUndefined();
  expect(sim.player.run.warningTicksRemaining).toBe(0);
  sim.reset();
  expect(sim.player.run.warningTicksRemaining).toBe(0);
});

it("names each boss preparation on the same snapshot as its sound and clears on recovery", () => {
  const p = make().player;
  for (const [archetype, attack, label, sound] of [
    ["warden", "contact", "Press strike", "press"],
    ["warden", "charge", "Charge incoming", "charge"],
    ["warden", "shockwave", "Shockwave incoming", "shock"],
    ["overlord", "aimed", "Aimed volley", "aimed"],
    ["overlord", "radial", "Radial burst", "radial"],
  ] as const) {
    const play = vi.fn(),
      audio = new RunSounds("starter-pistol", play);
    const e = { ...p.enemy, archetype, attack, mode: "windup" as const };
    const state = { ...p, enemies: [e] };
    expect(threatLabel(state)).toBe(label);
    audio.consume(state);
    audio.consume({ ...state, seconds: 1 / 60 });
    expect(play.mock.calls.filter(([key]) => key === sound)).toHaveLength(1);
    expect(threatLabel({ ...p, enemies: [{ ...e, mode: "recovery" }] })).toBe(
      "",
    );
    expect(threatLabel({ ...p, enemies: [{ ...e, health: 0 }] })).toBe("");
  }
});

it("explains the per-pellet increase for scattergun upgrades", () => {
  const sim = make("scattergun");
  expect(shopOffers(sim.player, sim.configuration)[2].effect).toBe(
    "+2 damage per pellet",
  );
  expect(
    shopOffers(make().player, make().configuration)[2].effect,
  ).not.toContain("pellet");
});

it("links accepted weapon sounds and muzzle feedback even when the same shot is observed twice", () => {
  for (const [weapon, key] of [
    ["starter-pistol", "pistol"],
    ["rapid-carbine", "carbine"],
    ["scattergun", "scatter"],
    ["pulse-launcher", "pulse"],
  ]) {
    const sim = make(weapon),
      play = vi.fn(),
      audio = new RunSounds(weapon, play),
      visual = createFeedback();
    const frame = () =>
      visual.update(
        sim.player,
        weapon,
        sim.configuration.weapon.reload,
        false,
        false,
      );
    audio.consume(sim.player);
    expect(frame().flash).toBe(false);
    const input = { forward: 0, right: 0, sprint: false, fire: { x: 3, z: 2 } };
    sim.step(input);
    expect(sim.player.combat.shot?.id).toBe(1);
    audio.consume(sim.player);
    audio.consume(sim.player);
    expect(frame().flash).toBe(true);
    sim.step(input);
    audio.consume(sim.player);
    expect(play.mock.calls.filter(([cue]) => cue === key)).toHaveLength(1);
    sim.reset();
    expect(frame().flash).toBe(false);
  }
});

it("reveals occluded anchors, retires markers and reuses the same bounded batch", () => {
  const sim = make(),
    p = sim.player,
    scene = new Scene(),
    unit = new BoxGeometry(),
    resources: { dispose(): void }[] = [];
  const { map, enemyCapacity, pickupCapacity } = sim.configuration;
  expect(behindCover(map.solids, -7.7, 0.32, -4.5)).toBe(true);
  expect(behindCover(map.solids, -7.7, 2.4, -4.5)).toBe(false);
  expect(behindCover(map.solids, 1, 0.32, -3)).toBe(false);
  const draw = createMarkers(
    scene,
    unit,
    resources,
    sim.configuration,
    new Quaternion(),
  );
  const mesh = scene.getObjectByName("cover-markers") as InstancedMesh;
  const buffer = mesh.instanceMatrix;
  expect(buffer.count).toBe(2 * (1 + enemyCapacity + pickupCapacity));
  const hidden = { ...p.enemy, x: -5, z: -4.5 };
  const near = {
    ...p.enemy,
    id: "rush",
    archetype: "rusher",
    x: -0.57,
    z: -0.57,
  };
  draw({
    ...p,
    enemies: [hidden, near],
    run: { ...p.run, pickups: [{ id: "drop", x: -7.7, z: -4.5 }] },
  });
  expect(mesh.count).toBe(6);
  draw({
    ...p,
    enemies: [
      { ...hidden, health: 0 },
      { ...near, x: 2 },
    ],
  });
  expect(mesh.visible).toBe(false);
  expect(mesh.count).toBe(0);
  draw({ ...p, x: -7.7, z: -4.5 });
  expect(mesh.count).toBe(2);
  expect(mesh.instanceMatrix).toBe(buffer);
  expect(resources).toContain(mesh);
  expect(resources).toContain(mesh.material);
  resources.forEach((r) => r.dispose());
  unit.dispose();
});
