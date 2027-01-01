import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  TorusGeometry,
  type BufferGeometry,
  type MeshStandardMaterial,
} from "three";
import type { MapDefinition } from "../../content/runConfiguration";
import type { Solid } from "../../world/salvageYard";
import {
  applyBayUvs,
  createBayMaterial,
  type BayFinish,
  type BaySurface,
} from "./bayMaterials";
import { buildBay } from "./referenceAssets";
import { Shapes, type Resources } from "./solidBatch";

const graphite = 0x20262b,
  steel = 0x59636a,
  green = 0x526b5b,
  concrete = 0xaaa395,
  amber = 0xe9a23b;
const rubber = 0x343a3c,
  pale = 0xb8b5a1;
type Part = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  finish?: BayFinish,
  flipU?: boolean,
) => void;

function surfaceFor(color: number): BayFinish {
  if (color === steel) return "exposedSteel";
  if (color === concrete) return "concrete";
  if (color === graphite) return "cargo";
  if (color === rubber) return "rubber";
  if (color === amber || color === pale) return "marking";
  return "paintedSteel";
}

function partBuilder(
  batch: Shapes,
  template: BufferGeometry,
  surfaces?: BaySurface[],
  width = 1,
  height = 1,
  depth = 1,
): Part {
  return (x, y, z, w, h, d, color, finish, flipU) => {
    batch.append(
      template,
      x * width,
      y * height,
      z * depth,
      w * width,
      h * height,
      d * depth,
      color,
    );
    if (surfaces) {
      surfaces.push({
        end: batch.coordinateCount / 3,
        center: [x * width, y * height, z * depth],
        size: [w * width, h * height, d * depth],
        finish: finish ?? surfaceFor(color),
        flipU,
      });
    }
  };
}

function barrier(
  box: Part,
  vertical: boolean,
  yard: boolean,
  detailed: boolean,
) {
  box(0, 0.32, 0, yard ? 1 : 0.966, 0.64, 1, yard ? concrete : graphite);
  // Recess the cap under the markings to avoid coplanar top faces.
  box(0, 0.765, 0, 0.88, 0.45, 0.88, yard ? steel : green);
  for (const end of [-1, 1]) {
    if (vertical) {
      box(0, 0.48, end * 0.46, 0.94, 0.91, 0.08, steel);
      box(0, 0.99, end * 0.3, 0.79, 0.02, 0.06, amber);
    } else {
      box(end * 0.46, 0.48, 0, 0.08, 0.91, 0.94, steel);
      box(end * 0.3, 0.99, 0, 0.06, 0.02, 0.79, amber);
    }
  }
  if (yard && detailed) {
    for (const side of [-1, 1])
      for (const offset of [-0.34, 0, 0.34]) {
        if (vertical) {
          box(side * 0.469, 0.39, offset, 0.06, 0.48, 0.095, steel);
          box(
            side * 0.494,
            0.56,
            offset,
            0.008,
            0.065,
            0.052,
            0x878379,
            "exposedSteel",
          );
        } else {
          box(offset, 0.39, side * 0.469, 0.095, 0.48, 0.06, steel);
          box(
            offset,
            0.56,
            side * 0.494,
            0.052,
            0.065,
            0.008,
            0x878379,
            "exposedSteel",
          );
        }
      }
  }
}
function cargo(
  box: Part,
  long: boolean,
  recovered: boolean,
  number: number,
  detailed: boolean,
) {
  const finish = recovered
    ? number === 0
      ? 0x805a47
      : 0x716047
    : number % 2 === 0
      ? 0x536570
      : green;
  box(0, 0.45, 0, 0.978, 0.9, 0.978, finish, long ? "cargo" : "paintedSteel");
  box(0, 0.93, 0, 0.95, 0.1, 0.97, graphite);
  const count = long ? 13 : 8;
  for (let i = 0; i < count; i++) {
    const offset = (i + 0.5) / count - 0.5;
    if (long) {
      box(
        0,
        0.99,
        offset,
        0.89,
        0.02,
        0.44 / count,
        detailed ? 0x686f73 : steel,
        "cargo",
      );
      for (const side of [-1, 1])
        box(
          side * 0.495,
          0.494,
          offset,
          0.006,
          0.7,
          0.35 / count,
          finish === green ? 0x688172 : 0x687983,
        );
    } else {
      box(offset, 0.99, 0, 0.46 / count, 0.02, 0.89, steel);
      box(offset, 0.48, 0.497, 0.43 / count, 0.68, 0.006, 0x956e55);
    }
  }
  for (const x of [-0.44, 0.44])
    for (const z of [-0.44, 0.44]) box(x, 0.49, z, 0.12, 0.98, 0.12, steel);
  box(0, 0.52, 0.494, 0.76, 0.72, 0.004, graphite);
  for (const x of [-0.19, 0.19]) {
    box(x, 0.52, 0.497, 0.34, 0.64, 0.002, finish);
    box(x * 0.35, 0.52, 0.499, 0.024, 0.59, 0.002, steel);
  }
  box(-0.25, 0.68, 0.499, 0.16, 0.08, 0.002, pale);
  for (let i = 0; i <= number % 4; i++)
    box(-0.29 + i * 0.045, 0.61, 0.499, 0.024, 0.034, 0.002, amber);
  if (recovered) {
    box(
      0.499,
      0.5,
      0.12,
      0.002,
      0.34,
      0.42,
      detailed ? 0x877059 : steel,
      "exposedSteel",
    );
    box(0.499, 0.66, 0.26, 0.001, 0.055, 0.11, pale);
  }
  if (detailed) {
    for (const x of [-0.32, 0.32]) {
      for (const y of [0.24, 0.8]) box(x, y, 0.499, 0.046, 0.042, 0.001, steel);
    }
    if (long) {
      for (const z of [-0.31, 0, 0.31]) {
        box(
          0.494,
          0.63,
          z,
          0.007,
          0.068,
          0.052,
          number % 2 ? 0x888c79 : 0xa5a093,
          "marking",
        );
      }
    }
  }
}
function pump(box: Part, round: Part, cross: Part, bend?: Part) {
  box(0, 0.31, 0, 1, 0.62, 1, concrete);
  box(0, 0.58, 0, 0.96, 0.21, 0.94, graphite);
  box(-0.13, 0.78, 0, 0.49, 0.4, 0.72, green);
  cross(-0.13, 0.78, 0, 0.61, 0.38, 0.51, steel);
  for (const z of [-0.29, 0.29]) {
    cross(0.13, 0.77, z, 0.6, 0.2, 0.25, green);
    round(0.37, 0.79, z, 0.21, 0.33, 0.28, steel);
    round(0.37, 0.97, z, 0.12, 0.06, 0.18, amber);
    if (bend) {
      bend(0.14, 0.66, z, 0.7, 0.75, 0.94, 0x89918b, "exposedSteel");
      cross(0.29, 0.77, z, 0.06, 0.25, 0.26, 0x7a837e, "exposedSteel");
    }
  }
  box(-0.25, 0.73, 0.493, 0.34, 0.12, 0.014, graphite);
}

function tank(box: Part, round: Part, detailed: boolean) {
  box(0, 0.2, 0, 1, 0.4, 1, concrete);
  box(0, 0.39, 0, 0.96, 0.12, 0.96, graphite);
  round(0, 0.635, 0, 0.92, 0.64, 0.92, detailed ? 0x547776 : green);
  round(0, 0.52, 0, 0.965, 0.072, 0.965, steel);
  round(0, 0.87, 0, 0.944, 0.068, 0.944, steel);
  round(0, 0.949, 0, 0.77, 0.094, 0.77, 0x829185);
  round(0, 0.987, 0, 0.23, 0.026, 0.23, graphite);
  box(0, 0.46, 0.497, 0.22, 0.15, 0.006, amber);
  if (detailed) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      box(
        0.326 * Math.cos(angle),
        0.99,
        0.326 * Math.sin(angle),
        0.042,
        0.02,
        0.042,
        steel,
      );
    }
    box(0.475, 0.7, 0, 0.032, 0.11, 0.18, 0x547776);
    box(0.496, 0.7, 0, 0.004, 0.075, 0.12, 0x989f80, "marking");
  }
}

function mountTankBank(
  root: Group,
  entries: readonly Solid[],
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  resources: Resources,
) {
  const template = entries[0];
  const bank = new InstancedMesh(geometry, material, entries.length);
  bank.name = "pressure-tanks";
  bank.userData.solidIds = entries.map((solid) => solid.id);
  const matrix = new Matrix4();
  entries.forEach((solid, i) => {
    matrix.makeScale(
      solid.width / template.width,
      solid.height / template.height,
      solid.depth / template.depth,
    );
    matrix.setPosition(solid.x, 0, solid.z);
    bank.setMatrixAt(i, matrix);
  });
  bank.instanceMatrix.needsUpdate = true;
  bank.computeBoundingBox();
  bank.computeBoundingSphere();
  resources.push(bank);
  root.add(bank);
}
function pallet(box: Part) {
  box(0, 0.29, 0, 1, 0.58, 1, graphite);
  box(0, 0.73, 0, 0.96, 0.42, 0.94, 0x70624b);
  for (let i = -3; i <= 3; i++)
    box(i * 0.13, 0.96, 0, 0.1, 0.08, 0.99, 0x9a8766);
  for (const x of [-0.32, 0, 0.32])
    box(x, 0.11, 0.494, 0.16, 0.22, 0.012, steel);
  box(0, 0.58, 0.496, 0.82, 0.075, 0.008, amber);
}

export function buildEnvironment(
  map: MapDefinition,
  material: MeshStandardMaterial,
  resources: Resources,
  finish: "original" | "pbr" | "industrial" = "original",
) {
  const detailed = finish === "industrial";
  const yard = map.id === "salvage-yard",
    station = map.id === "pumping-station";
  const bayPaint = detailed ? createBayMaterial(resources) : undefined;
  if (bayPaint) bayPaint.vertexColors = true;
  const scenePaint = bayPaint ? (yard ? bayPaint.clone() : bayPaint) : material;
  if (detailed) {
    scenePaint.name = "industrial-environment";
    scenePaint.vertexColors = true;
    scenePaint.roughness = material.roughness;
    if (scenePaint !== bayPaint) resources.push(scenePaint);
  }
  const root = new Group();
  const cube = new BoxGeometry(),
    drum = new CylinderGeometry(0.5, 0.5, 1, 20),
    horizontal = drum.clone().rotateZ(Math.PI / 2);
  const elbow =
    detailed && station
      ? new TorusGeometry(0.28, 0.078, 6, 8, Math.PI / 2)
      : undefined;
  // Bake simple elements from two construction templates. Only mounted batches reach WebGL.
  try {
    const ground = new Shapes();
    const groundSurfaces = detailed ? ([] as BaySurface[]) : undefined;
    const floor = partBuilder(ground, cube, groundSurfaces);
    const size = map.half * 2;
    const base = yard
      ? detailed
        ? 0x605b50
        : 0x565951
      : station
        ? detailed
          ? 0x516362
          : 0x555f59
        : detailed
          ? 0x565e65
          : 0x565d60;
    floor(0, -0.15, 0, size, 0.3, size, base, "apron");
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const cell = size / 8;
        floor(
          (i - 3.5) * cell,
          0.001,
          (j - 3.5) * cell,
          cell - 0.035,
          0.002,
          cell - 0.035,
          (i * 7 + j * 13) % 7 === 0 ? (yard ? 0x606158 : 0x606764) : base,
          "apron",
          (i + j) % 2 === 0,
        );
      }
    for (const side of [-1, 1]) {
      floor(side * (map.half + 0.09), 0.09, 0, 0.18, 0.18, size, graphite);
      floor(0, 0.09, side * (map.half + 0.09), size, 0.18, 0.18, graphite);
      for (let i = -map.half + 2; i < map.half - 1; i += 2.5) {
        floor(
          side * (map.half - 0.29),
          0.003,
          i,
          0.17,
          0.006,
          0.85,
          0x927c51,
          "marking",
        );
        floor(
          i,
          0.003,
          side * (map.half - 0.29),
          0.85,
          0.006,
          0.17,
          0x927c51,
          "marking",
        );
      }
    }
    for (const side of [-1, 1])
      for (let z = -map.half + 2; z < map.half - 2; z += 3.4) {
        floor(
          side * (yard ? 2 : station ? 3.2 : 5.3),
          0.003,
          z,
          yard ? 0.09 : 0.12,
          0.006,
          yard ? 1.45 : 2.8,
          yard ? 0x9e8252 : station ? 0x849484 : 0x929991,
          "marking",
        );
        if (!yard && !station)
          floor(
            side * 5.8,
            0.004,
            z,
            0.09,
            0.008,
            3.39,
            detailed ? 0x686e72 : 0x394248,
            "exposedSteel",
          );
      }
    for (const s of map.solids) {
      if (yard && s.id === "receiving") continue;
      for (const side of [-1, 1]) {
        floor(
          s.x + side * (s.width / 2 + 0.17),
          0.004,
          s.z,
          0.055,
          0.008,
          s.depth * 0.92,
          0x887751,
          "marking",
        );
        floor(
          s.x,
          0.004,
          s.z + side * (s.depth / 2 + 0.17),
          s.width * 0.88,
          0.008,
          0.055,
          0x887751,
          "marking",
        );
      }
    }
    const slab = ground.mount(root, scenePaint, resources);
    if (groundSurfaces) applyBayUvs(slab.geometry, groundSurfaces, true);
    const tanks =
      detailed && station
        ? map.solids.filter((s) => s.id.endsWith("tank"))
        : [];
    let container = 0;
    for (const s of map.solids) {
      if (yard && s.id === "receiving") {
        root.add(
          buildBay(
            s,
            material,
            resources,
            finish === "original" ? "original" : "pbr",
            bayPaint,
          ),
        );
        continue;
      }
      const isTank = station && s.id.endsWith("tank");
      const useBank = isTank && tanks.length > 1;
      if (useBank && s !== tanks[0]) continue;
      const cluster = new Group();
      cluster.name = s.id;
      cluster.position.set(s.x, 0, s.z);
      const mesh = new Shapes();
      const surfaces = detailed ? ([] as BaySurface[]) : undefined;
      const parts = (template: BufferGeometry) =>
        partBuilder(mesh, template, surfaces, s.width, s.height, s.depth);
      const box = parts(cube),
        round = parts(drum),
        cross = parts(horizontal);
      if (isTank) tank(box, round, detailed);
      else if (station && s.id.endsWith("pump")) {
        pump(box, round, cross, elbow && parts(elbow));
      } else if (station) {
        const alongZ = s.depth > s.width;
        box(0, 0.28, 0, 1, 0.56, 1, graphite);
        for (const offset of [-0.29, 0, 0.29]) {
          if (alongZ) box(0, 0.54, offset, 0.93, 0.41, 0.18, steel);
          else box(offset, 0.54, 0, 0.18, 0.41, 0.93, steel);
        }
        if (alongZ) box(0, 0.75, 0, 0.73, 0.49, 0.91, green);
        else cross(0, 0.75, 0, 0.91, 0.49, 0.73, green);
        for (const end of [-1, 1]) {
          if (alongZ) round(0, 0.86, end * 0.37, 0.81, 0.28, 0.16, steel);
          else cross(end * 0.37, 0.75, 0, 0.12, 0.49, 0.81, steel);
        }
      } else if (!yard && s.kind === "wall")
        cargo(box, true, false, container++, detailed);
      else if (!yard && s.kind === "crate") pallet(box);
      else if (yard && s.kind === "crate")
        cargo(box, false, true, container++, detailed);
      else {
        barrier(box, s.depth > s.width, yard, detailed);
        if (!yard) {
          for (const z of [-0.3, 0, 0.3])
            box(0.49, 0.46, z, 0.02, 0.38, 0.13, rubber);
          box(0, 0.99, 0, 0.61, 0.018, 0.55, graphite);
          for (const z of [-0.2, 0, 0.2])
            box(0, 0.999, z, 0.53, 0.002, 0.026, steel);
        }
      }
      if (useBank) {
        const geometry = mesh.bake(resources);
        applyBayUvs(geometry, surfaces!, true);
        mountTankBank(root, tanks, geometry, scenePaint, resources);
      } else {
        const cover = mesh.mount(cluster, scenePaint, resources);
        if (surfaces) applyBayUvs(cover.geometry, surfaces, true);
        root.add(cluster);
      }
    }
    return root;
  } finally {
    cube.dispose();
    drum.dispose();
    horizontal.dispose();
    elbow?.dispose();
  }
}
