import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Object3D,
  Mesh,
  MeshStandardMaterial,
} from "three";

export type Resources = { dispose(): void }[];
// A stack of clipped rectangular sections. Each batch shares one vertex-colored draw.
export class Shapes {
  private positions: number[] = [];
  private colors: number[] = [];
  get coordinateCount() {
    return this.positions.length;
  }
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
  append(
    template: BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    yaw = 0,
  ) {
    const positions = template.getAttribute("position"),
      index = template.getIndex();
    const tint = new Color(color),
      cosine = Math.cos(yaw),
      sine = Math.sin(yaw);
    for (let i = 0; i < (index?.count ?? positions.count); i++) {
      const j = index?.getX(i) ?? i,
        u = positions.getX(j) * w,
        v = positions.getZ(j) * d;
      this.positions.push(
        x + u * cosine + v * sine,
        y + positions.getY(j) * h,
        z - u * sine + v * cosine,
      );
      this.colors.push(tint.r, tint.g, tint.b);
    }
  }
  bake(resources: Resources) {
    const geo = new BufferGeometry();
    resources.push(geo);
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    return geo;
  }
  mount(parent: Object3D, mat: MeshStandardMaterial, resources: Resources) {
    const mesh = new Mesh(this.bake(resources), mat);
    parent.add(mesh);
    return mesh;
  }
}
