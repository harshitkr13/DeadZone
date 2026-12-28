import {
  BufferGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { afterEach, expect, it, vi } from "vitest";
import {
  previewEnemies,
  previewWeapons,
  warden,
  overlord,
} from "../../src/content/contentPreview";
import { createEnemyPool } from "../../src/rendering/assets/productionEnemies";
import { mountWeapon } from "../../src/rendering/assets/productionWeapons";
import { buildOperator } from "../../src/rendering/assets/referenceAssets";
import type { Player } from "../../src/simulation/playerWorldSimulation";

const resources: { dispose(): void }[] = [];
const material = () => {
  const paint = new MeshStandardMaterial({ vertexColors: true });
  resources.push(paint);
  return paint;
};
afterEach(() => {
  for (const item of resources.splice(0)) item.dispose();
});

const definitions = new Map(
  [...previewEnemies, warden, overlord].map((d) => [d.id, d.radius]),
);
const snapshot = (
  id: string,
  archetype: string,
): Player["enemies"][number] => ({
  id,
  archetype,
  x: 3,
  z: 4,
  health: 20,
  maxHealth: 20,
  name: archetype,
  facing: Math.PI / 2,
  radius: definitions.get(archetype)!,
  mode: "chase",
  attack: undefined,
  timer: 0,
  searches: 0,
  expanded: 0,
});
const fixture = (createCue?: (parent: Group) => Mesh) => {
  const root = new Group(),
    paints = { idle: material(), warning: material(), active: material() };
  const pool = createEnemyPool(
    2,
    definitions,
    paints,
    root,
    resources,
    createCue,
  );
  const first = root.children[0],
    second = root.children[1];
  return {
    root,
    paints,
    pool,
    first,
    second,
    mesh: first.children.at(-1) as Mesh,
    other: second.children.at(-1) as Mesh,
  };
};

it("shares each enemy geometry across slots and retires identities on reset", () => {
  const { root, pool, first, second, mesh, other } = fixture();
  const a = snapshot("a", "pursuer"),
    b = snapshot("b", "pursuer");
  const count = resources.length;
  pool.update([a, b], false);
  expect(mesh.geometry).toBe(other.geometry);
  pool.update([b, { ...a, x: 7 }], false);
  expect(first.position.x).toBe(7);
  expect(second.position.x).toBe(3);
  pool.update([b], true);
  expect(first.visible).toBe(true);
  expect(second.visible).toBe(false);
  expect(root.children).toHaveLength(2);
  expect(resources).toHaveLength(count);
  const geometries = resources.filter((item) => item instanceof BufferGeometry);
  expect(geometries).toHaveLength(7);
  expect(new Set(geometries).size).toBe(7);
  const disposed = vi.fn();
  mesh.geometry.addEventListener("dispose", disposed);
  for (const item of resources.splice(0)) item.dispose();
  expect(disposed).toHaveBeenCalledTimes(1);
});

it("keeps ground pivots, forward anchors, and poses driven by the current snapshot", () => {
  const cueGeometry = new BufferGeometry(),
    cuePaint = material();
  resources.push(cueGeometry);
  const { pool, mesh, first, paints } = fixture((parent) => {
    const line = new Mesh(cueGeometry, cuePaint);
    line.position.set(0, 0.045, 1.85);
    parent.add(line);
    return line;
  });
  const cue = first.children[0];
  for (const [archetype, radius] of definitions) {
    const e = snapshot(archetype, archetype);
    pool.update([e], true);
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!;
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.x).toBeLessThanOrEqual(radius + 0.03001);
    expect(bounds.max.z).toBeLessThanOrEqual(radius + 0.03001);
    expect(geo.userData.anchors.front[2]).toBeGreaterThan(0);
    expect(first.rotation.y).toBe(e.facing);
  }
  const e = snapshot("boss", "warden");
  pool.update([{ ...e, mode: "windup", attack: "shockwave" }], true);
  expect(mesh.scale.y).toBeGreaterThan(1);
  expect(first.scale.x).toBeCloseTo(warden.radius / 0.4);
  expect(mesh.scale.x * first.scale.x).toBeCloseTo(1);
  expect(mesh.material).toBe(paints.warning);
  expect(cue.visible).toBe(false);
  const bossGeometry = mesh.geometry;
  for (const mode of ["windup", "dash"] as const) {
    pool.update([{ ...e, mode, attack: "charge" }], false);
    expect(cue.visible).toBe(true);
    const center = cue.getWorldPosition(new Vector3());
    expect(center.x).toBeCloseTo(e.x + (1.85 * warden.radius) / 0.4);
    expect(center.z).toBeCloseTo(e.z);
    expect(center.y).toBeCloseTo(0.045);
  }
  pool.update([{ ...e, mode: "recovery", attack: "charge" }], false);
  expect(cue.visible).toBe(false);
  pool.update([{ ...e, mode: "recovery", attack: "shockwave" }], false);
  expect(mesh.scale.y).toBeLessThan(1);
  expect(mesh.material).toBe(paints.idle);
  pool.update([{ ...e, mode: "dead", health: 0 }], false);
  expect(mesh.scale.y).toBe(0.14);
  expect(cue.visible).toBe(false);
  pool.update([{ ...e, mode: "windup", attack: "charge" }], false);
  pool.update([{ ...snapshot("next", "pursuer"), facing: 0 }], false);
  expect(mesh.geometry).not.toBe(bossGeometry);
  expect(first.rotation.y).toBe(0);
  expect(first.scale.x).toBeCloseTo(1);
  expect(mesh.scale.y).toBe(1);
  expect(mesh.material).toBe(paints.idle);
  expect(cue.visible).toBe(false);
});

it.each(previewWeapons)(
  "fits $name to the accepted socket and locates its forward muzzle",
  ({ id }) => {
    const paint = material(),
      root = new Group();
    const operator = buildOperator(root, paint, resources);
    const before = resources.length;
    const { muzzle, recoil, reload } = mountWeapon(
      id,
      operator.weapon,
      paint,
      resources,
    );
    expect(operator.weapon.position.toArray()).toEqual([0, 0.68, 0.38]);
    const body = operator.weapon.children[0] as Mesh;
    expect(body.material).toBe(paint);
    body.geometry.computeBoundingBox();
    expect(muzzle.position.z).toBeCloseTo(body.geometry.boundingBox!.max.z, 2);
    expect(body.geometry.boundingBox!.min.z).toBeLessThan(-0.14);
    expect(reload.parent).toBe(recoil);
    expect(resources).toHaveLength(before + 1);
  },
);
