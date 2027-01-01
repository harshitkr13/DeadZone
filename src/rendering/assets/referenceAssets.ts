import { Group, MeshStandardMaterial } from "three";
import type { Solid } from "../../world/salvageYard";
import {
  applyBayUvs,
  createBayMaterial,
  type BayFinish,
  type BaySurface,
} from "./bayMaterials";
import { Shapes, type Resources } from "./solidBatch";

const graphite = 0x20262b,
  steel = 0x59636a,
  green = 0x526b5b,
  pale = 0xaaa395,
  amber = 0xe9a23b;
export function buildOperator(
  root: Group,
  mat: MeshStandardMaterial,
  resources: Resources,
) {
  const trunk = new Shapes();
  trunk.part(0, 0.43, 0, 0.33, 0.17, 0.24, graphite);
  trunk.part(0, 0.62, -0.015, 0.39, 0.34, 0.25, green, 0.73);
  trunk.part(0, 0.58, 0.115, 0.25, 0.19, 0.04, steel);
  trunk.part(0, 0.49, 0, 0.37, 0.07, 0.26, graphite);
  trunk.part(0.14, 0.5, 0.09, 0.09, 0.1, 0.09, amber);
  trunk.part(0, 0.68, -0.15, 0.26, 0.25, 0.13, steel);
  trunk.part(0, 0.77, 0, 0.48, 0.13, 0.27, green, 0.76);
  trunk.part(0, 0.845, 0, 0.14, 0.12, 0.14, graphite);
  trunk.part(0, 0.943, 0.01, 0.235, 0.18, 0.21, steel);
  trunk.part(0, 0.96, 0.104, 0.215, 0.072, 0.045, graphite);
  trunk.part(0, 1.045, 0.005, 0.285, 0.16, 0.265, 0xc2bba7, 0.69, 0.45);
  trunk.part(0, 1.008, 0.037, 0.31, 0.042, 0.32, pale);
  trunk.part(0, 1.116, 0.015, 0.055, 0.025, 0.17, amber);
  const torso = trunk.mount(root, mat, resources);
  const hips: Group[] = [],
    arms: Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new Group();
    hip.name = "hip-" + side;
    hip.position.set(side * 0.103, 0.44, 0);
    root.add(hip);
    hips.push(hip);
    const leg = new Shapes();
    leg.part(0, -0.108, 0, 0.153, 0.238, 0.18, green);
    leg.part(0, -0.265, 0.018, 0.14, 0.18, 0.15, graphite);
    leg.part(0, -0.22, 0.085, 0.12, 0.11, 0.05, steel);
    leg.part(0, -0.378, 0.043, 0.165, 0.124, 0.253, graphite);
    leg.mount(hip, mat, resources);
    const shoulder = new Group();
    shoulder.name = "shoulder-" + side;
    shoulder.position.set(side * 0.21, 0.758, 0);
    root.add(shoulder);
    arms.push(shoulder);
    const arm = new Shapes();
    arm.part(side * 0.014, -0.056, 0.012, 0.13, 0.19, 0.15, green);
    arm.part(0, -0.132, 0.082, 0.112, 0.11, 0.19, steel);
    arm.part(-side * 0.054, -0.118, 0.176, 0.15, 0.08, 0.13, graphite);
    arm.mount(shoulder, mat, resources);
  }
  const weapon = new Group();
  weapon.name = "weapon-socket";
  weapon.position.set(0, 0.68, 0.38);
  root.add(weapon);
  let phase = 0,
    blend = 0;
  return {
    weapon,
    pose(
      moving: boolean,
      sprinting: boolean,
      elapsed: number,
      reset: boolean,
      time = 0,
      kick = 0,
      reload = 0,
      reduced = false,
    ) {
      if (reset || reduced) phase = blend = 0;
      const dt = reset || reduced ? 0 : Math.min(elapsed, 0.1);
      blend += (Number(moving) - blend) * -Math.expm1(-18 * dt);
      if (moving) phase = (phase + dt * (sprinting ? 16 : 10)) % (2 * Math.PI);
      const stride = Math.sin(phase) * blend,
        lean = sprinting ? blend * 0.14 : 0;
      const lift = reduced
        ? 0
        : 0.009 * Math.sin(time * 2.8) + 0.022 * Math.abs(stride);
      torso.position.set(0.025 * stride, lift, -lean * 0.43 - kick * 0.035);
      torso.rotation.set(lean - kick * 0.06, 0, -stride * 0.042);
      hips.forEach((hip, i) => {
        const swing = i ? stride : -stride;
        hip.rotation.x = swing * (sprinting ? 0.53 : 0.32);
        hip.position.y = 0.44 + 0.052 * Math.max(0, swing);
        const arm = arms[i];
        arm.position.y = 0.758 + lift - kick * 0.025;
        arm.rotation.x =
          -swing * 0.12 + reload * (i ? 0.22 : -0.63) - kick * 0.2 + lean;
        arm.rotation.y = (i ? -1 : 1) * reload * 0.35;
      });
      weapon.rotation.set(
        lean * 0.65 - kick * 0.15 - reload * 0.44,
        0,
        reload * 0.57,
      );
    },
  };
}

export function buildBay(
  s: Solid,
  mat: MeshStandardMaterial,
  resources: Resources,
  finish: "original" | "pbr" = "original",
  sharedBayPaint?: MeshStandardMaterial,
) {
  const group = new Group();
  group.name = s.id;
  group.position.set(s.x, 0, s.z);
  const b = new Shapes();
  const surfaces: BaySurface[] = [];
  function add(
    center: BaySurface["center"],
    size: BaySurface["size"],
    color: number,
    finishKind: BayFinish,
    taper?: number,
    clip?: number,
  ) {
    const [x, y, z] = center;
    const [w, h, d] = size;
    b.part(x, y, z, w, h, d, color, taper, clip);
    if (finish === "pbr") {
      surfaces.push({
        center,
        size,
        finish: finishKind,
        end: b.coordinateCount / 3,
      });
    }
  }
  // Fractions keep all raised details inside the authoritative solid.
  const part = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    finishKind: BayFinish,
  ) =>
    add(
      [x * s.width, y * s.height, z * s.depth],
      [w * s.width, h * s.height, d * s.depth],
      c,
      finishKind,
      0.98,
      0.07,
    );
  part(0, 0.21, 0, 1, 0.42, 0.96, pale, "concrete");
  part(0, 0.63, 0, 0.98, 0.65, 0.985, green, "paintedSteel");
  part(0, 0.963, 0, 0.94, 0.055, 0.93, graphite, "cargo");
  for (let i = -4; i <= 4; i++)
    part(i * 0.099, 0.983, 0, 0.062, 0.034, 0.85, steel, "exposedSteel");
  for (const sign of [-1, 1]) {
    part(sign * 0.48, 0.51, 0.46, 0.04, 0.93, 0.08, steel, "exposedSteel");
    part(sign * 0.477, 0.51, 0.38, 0.046, 0.92, 0.12, steel, "exposedSteel");
    part(sign * 0.31, 0.36, 0.474, 0.18, 0.18, 0.052, graphite, "rubber");
    part(sign * 0.31, 0.68, 0.493, 0.19, 0.23, 0.014, green, "paintedSteel");
  }
  part(0, 0.44, 0.493, 0.32, 0.29, 0.008, graphite, "rubber");
  part(0, 0.44, 0.498, 0.29, 0.245, 0.004, steel, "exposedSteel");
  for (let i = 0; i < 3; i++)
    part(
      -0.14 + i * 0.039,
      0.77,
      0.497,
      0.023,
      0.08,
      0.006,
      amber,
      i === 1 ? "indicator" : "marking",
    );
  for (const x of [-0.31, -0.2, 0.2, 0.31])
    add(
      [x * s.width, 0.006, s.depth / 2 + 0.24],
      [0.27, 0.012, 0.065],
      0xb5985f,
      "marking",
    );
  const mesh = b.mount(
    group,
    finish === "pbr" ? (sharedBayPaint ?? createBayMaterial(resources)) : mat,
    resources,
  );
  if (finish === "pbr") {
    applyBayUvs(mesh.geometry, surfaces);
    // The shared scene variant uses the same shader as other cover. White
    // tints let the approved receiving-bay atlas supply its original color.
    if (sharedBayPaint?.vertexColors)
      mesh.geometry.getAttribute("color").array.fill(1);
  }
  return group;
}
