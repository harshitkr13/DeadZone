import { expect, it } from "vitest";
import { Box3, BufferGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import {
  buildBay,
  buildOperator,
} from "../../src/rendering/assets/referenceAssets";
import { yard } from "../../src/world/salvageYard";

it("keeps pose changes local to the legs and resets the pose without allocating geometry", () => {
  const root = new Group(),
    resources: BufferGeometry[] = [];
  const material = new MeshStandardMaterial({ vertexColors: true });
  const operator = buildOperator(root, material, resources);
  expect(operator.weapon.position.toArray()).toEqual([0, 0.68, 0.38]);
  expect(new Box3().setFromObject(root).min.y).toBeCloseTo(0);
  const hip = root.getObjectByName("hip-1")!;
  operator.pose(true, true, 0.1, false);
  expect(hip.rotation.x).not.toBe(0);
  operator.pose(false, false, 0, true);
  expect(Math.abs(hip.rotation.x)).toBe(0);
  const owned = new Set();
  root.traverse((child) => {
    if (child instanceof Mesh) {
      owned.add(child.geometry);
      expect(child.material).toBe(material);
    }
  });
  expect(owned).toEqual(new Set(resources));
  expect(resources).toHaveLength(5);
  for (const geometry of resources) geometry.dispose();
  material.dispose();
});
it("keeps raised loading-bay vertices inside receiving cover and owns one static batch", () => {
  const solid = yard.solids.find((s) => s.id === "receiving")!;
  const resources: BufferGeometry[] = [];
  const material = new MeshStandardMaterial();
  const bay = buildBay(solid, material, resources);
  expect(bay.position.toArray()).toEqual([solid.x, 0, solid.z]);
  expect(resources).toHaveLength(1);
  const pos = resources[0].getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) <= 0.013) continue;
    expect(Math.abs(pos.getX(i))).toBeLessThanOrEqual(
      solid.width / 2 + 0.00001,
    );
    expect(Math.abs(pos.getZ(i))).toBeLessThanOrEqual(
      solid.depth / 2 + 0.00001,
    );
    expect(pos.getY(i)).toBeLessThanOrEqual(solid.height + 0.00001);
  }
  resources[0].dispose();
  material.dispose();
});
