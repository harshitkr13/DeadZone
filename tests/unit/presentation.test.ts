import { expect, it, vi } from "vitest";
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Scene,
} from "three";
import {
  PlayerWorldSimulation,
  type Player,
} from "../../src/simulation/playerWorldSimulation";
import {
  burstCapacity,
  createDetails,
  createFeedback,
} from "../../src/rendering/presentation";
import { buildOperator } from "../../src/rendering/assets/referenceAssets";
import { createEnemyPool } from "../../src/rendering/assets/productionEnemies";
import type { Resources } from "../../src/rendering/assets/solidBatch";
const base = new PlayerWorldSimulation(1 / 60).player;
function fired(id: number, seconds: number): Player {
  const hit = {
    x: 0,
    z: 0,
    dx: 1,
    dz: 0,
    endX: 2,
    endZ: 0,
    kind: "cover" as const,
    targetId: undefined,
    damage: 0,
    eliminated: false,
  };
  return {
    ...base,
    seconds,
    combat: { ...base.combat, feedback: [{ ...hit, id, impacts: [hit] }] },
  };
}
it("consumes repeated frames once, ages recoil in simulation seconds and clears on restart", () => {
  const f = createFeedback(),
    p = fired(1, 1);
  const frame = (p: Player, reset = false) =>
    f.update(p, "scattergun", 2, reset, false);
  const a = frame(p);
  expect(a.kick).toBeGreaterThan(1);
  expect(frame(p)).toEqual(a);
  expect(f.bursts.filter((b) => b.start === 1)).toHaveLength(1);
  expect(frame(fired(1, 1.1)).kick).toBeLessThan(a.kick);
  expect(frame(base, true).kick).toBe(0);
  expect(f.bursts.every((b) => b.start === -Infinity)).toBe(true);
  expect(frame(p).kick).toBe(a.kick);
  const volley = {
    ...p,
    combat: {
      ...p.combat,
      feedback: [1, 2, 3].flatMap((id) => fired(id, 1).combat.feedback),
    },
  };
  expect(frame(volley).flash).toBe(true);
  frame(volley);
  expect(f.bursts.filter((b) => b.start === 1)).toHaveLength(3);
});
it("bounds rapid impacts and resets on weapon replacement", () => {
  const f = createFeedback();
  for (let i = 1; i <= 100; i++)
    f.update(fired(i, i / 60), "rapid-carbine", 1, false, false);
  expect(f.bursts).toHaveLength(burstCapacity);
  expect(Math.min(...f.bursts.map((b) => b.start))).toBeCloseTo(
    (101 - burstCapacity) / 60,
  );
  expect(
    f.update({ ...base, seconds: 2 }, "starter-pistol", 1, false, false).kick,
  ).toBe(0);
  expect(f.bursts.every((b) => b.start === -Infinity)).toBe(true);
});
it("cancels recoil for reload and restores the ready pose on cancellation", () => {
  const f = createFeedback(),
    p = fired(1, 1);
  f.update(p, "a", 2, false, false);
  const loading = f.update(
    { ...p, combat: { ...p.combat, reload: 1 } },
    "a",
    2,
    false,
    false,
  );
  expect(loading.reload).toBe(1);
  expect(loading.flash).toBe(false);
  expect(loading.kick).toBe(0);
  expect(f.update(p, "a", 2, false, false)).toMatchObject({
    kick: 0,
    reload: 0,
  });
});
it("keeps damage and reload signals with reduced motion and suppresses spark replay", () => {
  const f = createFeedback(),
    p = fired(1, 1);
  f.update(base, "a", 2, false, true);
  const state = f.update(
    { ...p, health: 60, combat: { ...p.combat, reload: 1 } },
    "a",
    2,
    false,
    true,
  );
  expect(state.damage).toBe(true);
  expect(state.flash).toBe(false);
  expect(f.update(p, "a", 2, false, false).flash).toBe(false);
  expect(state.reload).toBeGreaterThan(0);
  expect(f.update(p, "a", 2, false, false).kick).toBe(0);
  expect(f.bursts.every((b) => !Number.isFinite(b.start))).toBe(true);
});
it("retires boss sparks once even if the defeated snapshot persists and owns each batch once", () => {
  const scene = new Scene(),
    unit = new BoxGeometry(),
    resources: Resources = [];
  const fx = createDetails(scene, unit, resources, 2),
    f = createFeedback();
  const batch = scene.getObjectByName("combat-effects") as InstancedMesh;
  const draw = (seconds: number) => {
    const p = {
      ...base,
      seconds,
      enemies: [{ ...base.enemy, health: 0, archetype: "warden" }],
    };
    fx.draw(p, f.update(p, "a", 1, false, false), f.bursts, new Map(), false);
    return batch.count;
  };
  expect(draw(0)).toBe(5);
  expect(draw(0.32)).toBe(5);
  expect(draw(0.6)).toBe(0);
  expect(batch.visible).toBe(false);
  const replacement = {
    ...base,
    seconds: 0.7,
    enemies: [{ ...base.enemy, id: "replacement" }],
  };
  fx.draw(
    replacement,
    f.update(replacement, "a", 1, false, false),
    f.bursts,
    new Map(),
    false,
  );
  expect(batch.count).toBe(0);
  expect(new Set(resources).size).toBe(resources.length);
  expect(resources).not.toContain(unit);
  const released = vi.spyOn(batch, "dispose");
  resources.forEach((r) => r.dispose());
  expect(released).toHaveBeenCalledOnce();
  unit.dispose();
});
it("reproduces the sprint pose after restart and grounds the reduced motion operator", () => {
  const root = new Group(),
    paint = new MeshStandardMaterial(),
    resources: Resources = [];
  const op = buildOperator(root, paint, resources);
  const stride = () => {
    op.pose(false, false, 0, true);
    op.pose(true, true, 0.05, false, 0.05);
    return root.getObjectByName("hip-1")!.rotation.x;
  };
  const a = stride();
  expect(a).not.toBe(0);
  expect(stride()).toBe(a);
  op.pose(true, true, 0.05, false, 5, 0, 0, true);
  expect(Math.abs(root.getObjectByName("hip-1")!.rotation.x)).toBe(0);
  expect(op.weapon.position.toArray()).toEqual([0, 0.68, 0.38]);
  resources.forEach((r) => r.dispose());
  paint.dispose();
});
it("resets articulation on reuse and leaves the charge cue independent of the moving press", () => {
  const root = new Group(),
    paint = new MeshStandardMaterial(),
    resources: Resources = [];
  const unit = new BoxGeometry();
  const pool = createEnemyPool(
    2,
    new Map([
      ["pursuer", 0.4],
      ["warden", 0.9],
    ]),
    { idle: paint, warning: paint, active: paint },
    root,
    resources,
    (parent) => {
      const cue = new Mesh(unit, paint);
      cue.position.z = 1.85;
      parent.add(cue);
      return cue;
    },
  );
  const [cue, body] = root.children[0].children as Mesh[];
  const e = {
    ...base.enemy,
    archetype: "warden",
    radius: 0.9,
    mode: "windup" as const,
    attack: "charge" as const,
    timer: 0.1,
  };
  pool.update([e, { ...e, id: "idle", mode: "chase" }], true, 1);
  const other = root.children[1].children[1] as Mesh;
  expect(other.geometry).toBe(body.geometry);
  expect(other.morphTargetInfluences).not.toBe(body.morphTargetInfluences);
  expect(other.morphTargetInfluences![0]).toBeGreaterThanOrEqual(0);
  expect(body.morphTargetInfluences![0]).toBeLessThan(0);
  const before = cue.matrixWorld.clone();
  cue.updateWorldMatrix(true, false);
  before.copy(cue.matrixWorld);
  pool.update([{ ...e, timer: 0.01 }], false, 1.09, 0.09, true);
  cue.updateWorldMatrix(true, false);
  expect(cue.matrixWorld.equals(before)).toBe(true);
  expect(cue.visible).toBe(true);
  pool.update([{ ...base.enemy, id: "other", mode: "chase" }], false, 2, 0.1);
  expect(body.morphTargetInfluences).toEqual([0, 0]);
  expect(cue.visible).toBe(false);
  resources.forEach((r) => r.dispose());
  unit.dispose();
  paint.dispose();
});
