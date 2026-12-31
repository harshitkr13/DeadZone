import {
  Box3,
  DataTexture,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from "three";
import { expect, it, vi } from "vitest";
import { campaignMaps } from "../../src/content/campaign";
import { buildEnvironment } from "../../src/rendering/assets/industrialEnvironment";
import type { Resources } from "../../src/rendering/assets/solidBatch";
import type { Solid } from "../../src/world/salvageYard";

function expectInsideSolid(bounds: Box3, solid: Solid) {
  const tolerance = 0.00001;
  expect(bounds.min.x).toBeGreaterThanOrEqual(
    solid.x - solid.width / 2 - tolerance,
  );
  expect(bounds.max.x).toBeLessThanOrEqual(
    solid.x + solid.width / 2 + tolerance,
  );
  expect(bounds.min.z).toBeGreaterThanOrEqual(
    solid.z - solid.depth / 2 - tolerance,
  );
  expect(bounds.max.z).toBeLessThanOrEqual(
    solid.z + solid.depth / 2 + tolerance,
  );
  expect(bounds.min.y).toBeGreaterThanOrEqual(-tolerance);
  expect(bounds.max.y).toBeLessThanOrEqual(solid.height + tolerance);
}

it.each(campaignMaps)(
  "owns one atlas, valid UVs and the original cover envelopes in $name",
  (map) => {
    const resources: Resources = [];
    const original = new MeshStandardMaterial({ vertexColors: true });
    const environment = buildEnvironment(
      map,
      original,
      resources,
      "industrial",
    );
    const textures = new Set<DataTexture>();
    const materials = new Set<MeshStandardMaterial>();
    const coveredIds = new Set<string>();
    const bank = environment.getObjectByName("pressure-tanks");
    try {
      environment.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const geometry = object.geometry as BufferGeometry;
        const material = object.material as MeshStandardMaterial;
        const uv = geometry.getAttribute("uv");
        expect(uv.count).toBe(geometry.getAttribute("position").count);
        expect(uv.array.every((value) => value > 0 && value < 1)).toBe(true);
        expect(resources).toContain(geometry);
        expect(resources).toContain(material);
        expect(material).not.toBe(original);
        expect(material.roughnessMap).toBe(material.metalnessMap);
        expect(material.roughnessMap).toBe(material.aoMap);
        materials.add(material);
        for (const texture of [
          material.map,
          material.roughnessMap,
          material.bumpMap,
          material.emissiveMap,
        ]) {
          expect(texture).toBeInstanceOf(DataTexture);
          textures.add(texture as DataTexture);
        }
      });
      if (bank instanceof InstancedMesh) {
        expect(bank.count).toBe(2);
        expect(bank.userData.solidIds).toEqual(["west-tank", "east-tank"]);
        expect(bank.boundingSphere!.radius).toBeGreaterThan(0);
        expect(bank.frustumCulled).toBe(true);
        expect(resources).toContain(bank);
        const transform = new Matrix4();
        const local = bank.geometry.boundingBox!;
        for (const [index, id] of bank.userData.solidIds.entries()) {
          bank.getMatrixAt(index, transform);
          expectInsideSolid(
            local.clone().applyMatrix4(transform),
            map.solids.find((solid) => solid.id === id)!,
          );
          coveredIds.add(id);
        }
      }
      for (const solid of map.solids) {
        if (coveredIds.has(solid.id)) continue;
        const cluster = environment.getObjectByName(solid.id)!;
        expect(cluster.position.toArray()).toEqual([solid.x, 0, solid.z]);
        const bounds = new Box3().setFromObject(cluster);
        if (solid.id !== "receiving") expectInsideSolid(bounds, solid);
        // The 11C receiving reference retains its existing ground marks beyond the bay.
        coveredIds.add(solid.id);
      }
      expect([...coveredIds].sort()).toEqual(
        map.solids.map(({ id }) => id).sort(),
      );
      expect(bank instanceof InstancedMesh).toBe(map.id === "pumping-station");
      expect(materials.size).toBe(map.id === "salvage-yard" ? 2 : 1);
      expect(textures.size).toBe(4);
      expect(
        new Set(resources.filter((entry) => entry instanceof DataTexture)),
      ).toEqual(textures);
      expect(new Set(resources).size).toBe(resources.length);
      const releases = [...textures, ...materials].map((asset) => {
        const release = vi.fn();
        asset.addEventListener("dispose", release);
        return release;
      });
      resources.forEach((asset) => asset.dispose());
      releases.forEach((release) => expect(release).toHaveBeenCalledOnce());
    } finally {
      original.dispose();
    }
  },
);
