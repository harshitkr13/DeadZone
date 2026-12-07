import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { Solid } from "../../world/salvageYard";

const graphite = 0x20262b,
  steel = 0x59636a,
  green = 0x526b5b,
  pale = 0xaaa395,
  amber = 0xe9a23b;
type Resources = { dispose(): void }[];
// A stack of clipped rectangular sections. Each batch shares one vertex-colored draw.
class Shapes {
  private positions: number[] = [];
  private colors: number[] = [];
  part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    taper = 0.87,
    clip = 0.2,
  ) {
    const outline = [
      [-1 + clip, -1],
      [1 - clip, -1],
      [1, -1 + clip],
      [1, 1 - clip],
      [1 - clip, 1],
      [-1 + clip, 1],
      [-1, 1 - clip],
      [-1, -1 + clip],
    ];
    const rings = [
      [-0.5, taper],
      [-0.32, 1],
      [0.31, 1],
      [0.5, taper],
    ].map(([level, scale]) =>
      outline.map(([a, b]) => [
        x + (a * w * scale) / 2,
        y + level * h,
        z + (b * d * scale) / 2,
      ]),
    );
    const c = new Color(color);
    const triangle = (a: number[], b: number[], d: number[]) => {
      this.positions.push(...a, ...b, ...d);
      for (let k = 0; k < 3; k++) this.colors.push(c.r, c.g, c.b);
    };
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      for (let k = 0; k < 3; k++) {
        const a = rings[k],
          b = rings[k + 1];
        triangle(a[i], b[i], b[j]);
        triangle(a[i], b[j], a[j]);
      }
      if (i > 0 && i < 7) {
        triangle(rings[0][0], rings[0][i], rings[0][j]);
        triangle(rings[3][0], rings[3][j], rings[3][i]);
      }
    }
  }
  mount(parent: Group, mat: MeshStandardMaterial, resources: Resources) {
    const geo = new BufferGeometry();
    resources.push(geo);
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    parent.add(new Mesh(geo, mat));
  }
}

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
  trunk.mount(root, mat, resources);
  const hips: Group[] = [];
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
  let phase = 0;
  return {
    weapon,
    pose(moving: boolean, sprinting: boolean, elapsed: number, reset: boolean) {
      if (reset || !moving) phase = 0;
      else phase += Math.min(elapsed, 0.1) * (sprinting ? 15 : 10);
      const angle = Math.sin(phase) * (sprinting ? 0.43 : 0.26);
      hips[0].rotation.x = angle;
      hips[1].rotation.x = -angle;
    },
  };
}

export function buildBay(
  s: Solid,
  mat: MeshStandardMaterial,
  resources: Resources,
) {
  const group = new Group();
  group.position.set(s.x, 0, s.z);
  const b = new Shapes();
  // Fractions keep all raised details inside the authoritative solid.
  const part = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) =>
    b.part(
      x * s.width,
      y * s.height,
      z * s.depth,
      w * s.width,
      h * s.height,
      d * s.depth,
      c,
      0.98,
      0.07,
    );
  part(0, 0.21, 0, 1, 0.42, 0.96, pale);
  part(0, 0.63, 0, 0.98, 0.65, 0.985, green);
  part(0, 0.963, 0, 0.94, 0.055, 0.93, graphite);
  for (let i = -4; i <= 4; i++)
    part(i * 0.099, 0.983, 0, 0.062, 0.034, 0.85, steel);
  for (const sign of [-1, 1]) {
    part(sign * 0.48, 0.51, 0.46, 0.04, 0.93, 0.08, steel);
    part(sign * 0.477, 0.51, 0.38, 0.046, 0.92, 0.12, steel);
    part(sign * 0.31, 0.36, 0.474, 0.18, 0.18, 0.052, graphite);
    part(sign * 0.31, 0.68, 0.493, 0.19, 0.23, 0.014, green);
  }
  part(0, 0.44, 0.493, 0.32, 0.29, 0.008, graphite);
  part(0, 0.44, 0.498, 0.29, 0.245, 0.004, steel);
  for (let i = 0; i < 3; i++)
    part(-0.14 + i * 0.039, 0.77, 0.497, 0.023, 0.08, 0.006, amber);
  for (const x of [-0.31, -0.2, 0.2, 0.31])
    b.part(
      x * s.width,
      0.006,
      s.depth / 2 + 0.24,
      0.27,
      0.012,
      0.065,
      0xb5985f,
    );
  b.mount(group, mat, resources);
  return group;
}
