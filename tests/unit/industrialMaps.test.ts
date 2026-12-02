import { describe, expect, it } from "vitest";
import { NavigationGrid } from "../../src/enemy/navigation";
import { pumpingStation, freightDepot } from "../../src/world/industrialMaps";
import { validateWorld } from "../../src/world/salvageYard";

describe.each([
  { map: pumpingStation, bossRadius: 0.9 },
  { map: freightDepot, bossRadius: 0.8 },
])("$map.name clearance", ({ map, bossRadius }) => {
  it.each([0.3, 0.4, 0.45, 0.65, bossRadius])(
    "connects every clear cell and entry to spawn at radius %s",
    (radius) => {
      validateWorld(map, radius);
      const grid = new NavigationGrid(map, map.cellSize, radius);
      const start = grid.index(map.spawn);
      expect(grid.walkable(start)).toBe(true);
      const reached = new Set([start]);
      const queue = [start];
      for (let i = 0; i < queue.length; i++) {
        const cell = queue[i];
        const p = grid.center(cell);
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = grid.index({
            x: p.x + dx * grid.cell,
            z: p.z + dz * grid.cell,
          });
          if (grid.walkable(next) && !reached.has(next)) {
            reached.add(next);
            queue.push(next);
          }
        }
      }
      let open = 0;
      for (let cell = 0; cell < grid.size ** 2; cell++) {
        if (grid.walkable(cell)) open++;
      }
      expect(reached.size).toBe(open);
      for (const entry of map.enemySpawns) {
        validateWorld({ ...map, spawn: entry }, radius);
        expect(reached.has(grid.index(entry))).toBe(true);
      }
    },
  );
});
