import {
  DataTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  RedFormat,
  SRGBColorSpace,
  type BufferGeometry,
} from "three";
import { expect, it } from "vitest";
import { campaignMaps } from "../../src/content/campaign";
import { createBayMaterial } from "../../src/rendering/assets/bayMaterials";
import { buildEnvironment } from "../../src/rendering/assets/industrialEnvironment";
import { buildBay } from "../../src/rendering/assets/referenceAssets";
import type { Resources } from "../../src/rendering/assets/solidBatch";
import { yard } from "../../src/world/salvageYard";

function bayMesh(group: Group) {
  return group.children[0] as Mesh<BufferGeometry, MeshStandardMaterial>;
}

it("bakes all seven swatches onto the original receiving geometry in one draw", () => {
  const solid = yard.solids.find((item) => item.id === "receiving")!;
  const resources: Resources = [];
  const fallback = new MeshStandardMaterial({ vertexColors: true });
  const original = bayMesh(buildBay(solid, fallback, resources));
  const enhanced = buildBay(solid, fallback, resources, "pbr");
  try {
    const mesh = bayMesh(enhanced);
    expect(enhanced.children).toHaveLength(1);
    expect(enhanced.position.toArray()).toEqual([solid.x, 0, solid.z]);
    for (const attribute of ["position", "normal", "color"]) {
      expect(mesh.geometry.getAttribute(attribute).array).toEqual(
        original.geometry.getAttribute(attribute).array,
      );
    }
    expect(mesh.material).not.toBe(fallback);
    const uv = mesh.geometry.getAttribute("uv");
    expect(uv.count).toBe(original.geometry.getAttribute("position").count);
    const tiles = new Set<number>();
    for (let i = 0; i < uv.count; i++) {
      tiles.add(Math.floor(uv.getX(i) * 4) + 4 * Math.floor(uv.getY(i) * 2));
    }
    expect(tiles).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]));
  } finally {
    resources.forEach((resource) => resource.dispose());
    fallback.dispose();
  }
});

it("packs linear response channels, with color and selective emission in sRGB", () => {
  const resources: Resources = [];
  const material = createBayMaterial(resources);
  const [base, response, height, emission] = resources as DataTexture[];
  try {
    expect(resources).toEqual([base, response, height, emission, material]);
    expect(
      [base, response, height, emission].map((texture) => [
        texture.image.width,
        texture.image.height,
      ]),
    ).toEqual([
      [256, 128],
      [256, 128],
      [256, 128],
      [128, 64],
    ]);
    expect([base, emission].map((texture) => texture.colorSpace)).toEqual([
      SRGBColorSpace,
      SRGBColorSpace,
    ]);
    expect([response, height].map((texture) => texture.colorSpace)).toEqual([
      NoColorSpace,
      NoColorSpace,
    ]);
    expect(material.bumpMap).toBe(height);
    expect(height.format).toBe(RedFormat);
    expect(material.map).toBe(base);
    expect(material.aoMap).toBe(response);
    expect(material.metalnessMap).toBe(response);
    expect(material.roughnessMap).toBe(response);
    expect(material.emissiveMap).toBe(emission);
    const mask = emission.image.data;
    if (!(mask instanceof Uint8Array))
      throw new Error("Missing indicator pixels");
    for (let tile = 0; tile < 7; tile++) {
      const x = (tile % 4) * 32 + 16;
      const y = Math.floor(tile / 4) * 32 + 16;
      expect(mask[(y * 128 + x) * 4]).toBe(tile === 6 ? 255 : 0);
    }
  } finally {
    resources.forEach((resource) => resource.dispose());
  }
});

it.each(campaignMaps)(
  "limits the material trial to the receiving bay in $name",
  (map) => {
    const resources: Resources = [];
    const fallback = new MeshStandardMaterial({ vertexColors: true });
    const root = buildEnvironment(map, fallback, resources, "pbr");
    try {
      const affected: string[] = [];
      root.traverse((object) => {
        if (object instanceof Mesh && object.material !== fallback) {
          affected.push(object.parent!.name);
        }
      });
      const yard = map.id === "salvage-yard";
      expect(affected).toEqual(yard ? ["receiving"] : []);
      expect(
        resources.filter((resource) => resource instanceof DataTexture),
      ).toHaveLength(yard ? 4 : 0);
    } finally {
      resources.forEach((resource) => resource.dispose());
      fallback.dispose();
    }
  },
);
