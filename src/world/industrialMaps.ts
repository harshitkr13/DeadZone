import type { MapDefinition } from "../content/runConfiguration";
import type { Solid } from "./salvageYard";

function footprint(
  id: string,
  kind: Solid["kind"],
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
): Solid {
  return { id, kind, x, z, width, depth, height };
}

// The central crossing connects both machinery aisles and the open north apron.
export const pumpingStation: MapDefinition = {
  id: "pumping-station",
  name: "Pumping Station",
  half: 22,
  spawn: { x: 0, z: 0 },
  cameraInset: 1.8,
  cellSize: 0.5,
  enemySpawns: [
    { x: 0, z: -14 },
    { x: -17, z: 2 },
    { x: 17, z: 2 },
    { x: 0, z: 17 },
    { x: -16, z: -16 },
    { x: 16, z: 16 },
  ],
  solids: [
    footprint("west-tank", "crate", -8, -5, 5, 5, 2.8),
    footprint("east-tank", "crate", 8, -5, 5, 5, 2.8),
    footprint("west-pump", "crate", -8, 7, 6, 4, 1.9),
    footprint("east-pump", "crate", 8, 7, 6, 4, 1.9),
    footprint("west-pipe", "barrier", -14, 10, 1, 7, 0.8),
    footprint("east-pipe", "barrier", 14, -9, 1, 7, 0.8),
    footprint("return-pipe", "barrier", 0, 12, 5, 1, 0.8),
  ],
};

// Stagger the container rows so that the long firing lanes have lateral exits.
export const freightDepot: MapDefinition = {
  id: "freight-depot",
  name: "Freight Depot",
  half: 24,
  spawn: { x: 0, z: 0 },
  cameraInset: 1.8,
  cellSize: 0.5,
  enemySpawns: [
    { x: 0, z: -18 },
    { x: 18, z: 0 },
    { x: -18, z: 0 },
    { x: 0, z: 18 },
    { x: -19, z: -18 },
    { x: 19, z: 18 },
  ],
  solids: [
    footprint("west-container-a", "wall", -9, -10, 3, 10, 2.4),
    footprint("west-container-b", "wall", -9, 8, 3, 12, 2.4),
    footprint("east-container-a", "wall", 9, -7, 3, 12, 2.4),
    footprint("east-container-b", "wall", 9, 11, 3, 9, 2.4),
    footprint("north-pallet", "crate", -3, -14, 3, 2, 1),
    footprint("south-pallet", "crate", 3, 16, 3, 2, 1),
    footprint("loading-dock", "barrier", -16, 8, 2, 6, 1),
  ],
};
