import { coverDistance } from "../../src/combat/combat";
import { NavigationGrid } from "../../src/enemy/navigation";
import { move } from "../../src/world/salvageYard";
import { expect, it } from "vitest";
import { Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import { campaignMaps } from "../../src/content/campaign";
import { buildEnvironment } from "../../src/rendering/assets/industrialEnvironment";

it.each(campaignMaps)(
  "batches $name and keeps each raised surface inside its cover",
  (map) => {
    const material = new MeshStandardMaterial({ vertexColors: true });
    const resources: BufferGeometry[] = [];
    const environment = buildEnvironment(map, material, resources);
    try {
      expect(environment.children).toHaveLength(map.solids.length + 1);
      expect(resources).toHaveLength(environment.children.length);
      const grid = new NavigationGrid(map, map.cellSize, 0.4);
      for (const entry of map.enemySpawns) {
        expect(
          grid.route(grid.index(entry), grid.index(map.spawn)).status,
        ).toBe("found");
      }
      for (const solid of map.solids) {
        const edge = solid.z + solid.depth / 2;
        const start = { x: solid.x, z: edge + 0.5 };
        expect(grid.walkable(grid.index(solid))).toBe(false);
        expect(move(start, 0, -0.8, 0.4, map.half, map.solids).z).toBeCloseTo(
          edge + 0.4,
        );
        expect(coverDistance(start, 0, -1, 1, map)).toBeCloseTo(0.5);
      }
      environment.children.forEach((cluster, index) => {
        let triangles = 0;
        const solid = map.solids[index - 1];
        if (solid)
          expect(cluster.position.toArray()).toEqual([solid.x, 0, solid.z]);
        cluster.traverse((mesh) => {
          if (!(mesh instanceof Mesh)) return;
          expect(mesh.material).toBe(material);
          expect(mesh.geometry).toBe(resources[index]);
          const points = mesh.geometry.getAttribute("position");
          triangles += points.count / 3;
          if (!solid) return;
          let maxX = -Infinity;
          let maxZ = -Infinity;
          let maxHeight = -Infinity;
          // A shared bound holds for every raised vertex exactly when it holds
          // for the maximum. Build Vitest matchers once per mesh and axis.
          for (let i = 0; i < points.count; i++) {
            const height = points.getY(i);
            if (height <= 0.013) continue;
            maxX = Math.max(maxX, Math.abs(points.getX(i)));
            maxZ = Math.max(maxZ, Math.abs(points.getZ(i)));
            maxHeight = Math.max(maxHeight, height);
          }
          expect(maxX).toBeLessThanOrEqual(solid.width / 2 + 1e-5);
          expect(maxZ).toBeLessThanOrEqual(solid.depth / 2 + 1e-5);
          expect(maxHeight).toBeLessThanOrEqual(solid.height + 1e-5);
        });
        expect(triangles).toBeGreaterThan(0);
      });
    } finally {
      resources.forEach((geometry) => geometry.dispose());
      material.dispose();
    }
  },
);
