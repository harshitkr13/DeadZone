import {
  AmbientLight,
  BoxGeometry,
  DirectionalLight,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  RGBAFormat,
  Scene,
  Vector3,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from "three";
import { expect, it, vi } from "vitest";
import { campaignMaps } from "../../src/content/campaign";
import {
  advancedLighting,
  createIndustrialLighting,
  createIndustrialRadiance,
  radianceSize,
  shadowSize,
  type LightingFeatures,
} from "../../src/rendering/industrialLighting";

function fixture(
  map = campaignMaps[0],
  features: LightingFeatures = advancedLighting,
) {
  const scene = new Scene(),
    environment = new Group();
  const geometry = new BoxGeometry();
  const paint = new MeshStandardMaterial(),
    actorPaint = new MeshStandardMaterial();
  const floor = new Mesh(geometry, paint),
    cover = new Mesh(geometry, paint);
  const actor = new Mesh(geometry, actorPaint);
  environment.add(floor, cover);
  scene.add(environment, actor);
  const resources: { dispose(): void }[] = [];
  const lighting = createIndustrialLighting(
    scene,
    map,
    environment,
    features,
    resources,
  );
  const sun = scene.getObjectByName("industrial-key") as DirectionalLight;
  const ambient = scene.children.find(
    (child) => child instanceof AmbientLight,
  )!;
  const initTexture = vi.fn<(texture: Texture) => void>();
  const shadowMap = {
    enabled: false,
    autoUpdate: true,
    needsUpdate: false,
    type: 0,
  };
  const capabilities = { maxCubemapSize: 4096 };
  const renderer = {
    capabilities,
    initTexture,
    shadowMap,
  } as unknown as WebGLRenderer;
  function dispose() {
    lighting.release(renderer);
    resources.forEach((resource) => resource.dispose());
    paint.dispose();
    actorPaint.dispose();
    geometry.dispose();
  }
  return {
    scene,
    lighting,
    renderer,
    sun,
    ambient,
    floor,
    cover,
    actor,
    paint,
    initTexture,
    shadowMap,
    capabilities,
    dispose,
  };
}

it("loads six original prefiltered faces with complete linear RGBA mip chains", () => {
  const texture = createIndustrialRadiance();
  expect(texture).toMatchObject({
    isPMREMTexture: true,
    format: RGBAFormat,
    colorSpace: LinearSRGBColorSpace,
    generateMipmaps: false,
  });
  const faces = texture.image;
  if (!Array.isArray(faces)) throw new Error("Missing radiance faces");
  expect(faces).toHaveLength(6);
  const sizes = [radianceSize, 16, 8, 4, 2, 1];
  for (const face of faces) {
    expect(face.mipmaps.map((mip: { width: number }) => mip.width)).toEqual(
      sizes,
    );
    expect(
      face.mipmaps.map((mip: { data: Uint8Array }) => mip.data.length),
    ).toEqual(sizes.map((size) => size * size * 4));
    expect(
      face.mipmaps[0].data.some(
        (byte: number, i: number) => i % 4 !== 3 && byte > 10,
      ),
    ).toBe(true);
  }
  expect(faces[0].mipmaps[0].data).not.toEqual(faces[2].mipmaps[0].data);
  texture.dispose();
});

it.each(campaignMaps)(
  "has a bounded stationary shadow footprint and map-specific key on $name",
  (map) => {
    const {
      scene,
      lighting,
      renderer,
      sun,
      ambient,
      floor,
      cover,
      actor,
      paint,
      shadowMap,
      dispose,
    } = fixture(map);
    try {
      lighting.prepare(renderer, true, 4096);
      const { shadow } = sun;
      expect(shadowMap).toEqual({
        enabled: true,
        autoUpdate: false,
        needsUpdate: true,
        type: PCFShadowMap,
      });
      expect(shadow.autoUpdate).toBe(false);
      expect(shadow.mapSize.toArray()).toEqual([shadowSize, shadowSize]);
      expect(shadow.radius).toBeGreaterThan(1);
      expect(ambient.intensity).toBeLessThan(1.08);
      expect(sun.color.getHex()).toBe(
        (
          {
            "salvage-yard": 0xffdfad,
            "pumping-station": 0xe4f4ff,
            "freight-depot": 0xffedd6,
          } as Record<string, number>
        )[map.id],
      );
      expect(cover.castShadow).toBe(true);
      expect(floor.receiveShadow).toBe(true);
      expect(floor.material).not.toBe(paint);
      expect(floor.material.envMap).toBeNull();
      const shader = {
        fragmentShader: "#include <shadowmap_pars_fragment>",
      } as Parameters<typeof floor.material.onBeforeCompile>[0];
      floor.material.onBeforeCompile(shader, renderer);
      expect(shader.fragmentShader).toContain(
        "shadow = texture( shadowMap, shadowCoord.xyz );",
      );
      expect(shader.fragmentShader).not.toContain(
        "vec2 texelSize = vec2( 1.0 ) / shadowMapSize;",
      );
      expect(actor.castShadow).toBe(false);
      expect(actor.material.envMap).toBeNull();
      expect(paint.envMap).toBeTruthy();
      scene.updateMatrixWorld(true);
      shadow.camera.updateProjectionMatrix();
      shadow.updateMatrices(sun);
      for (const x of [-map.half, map.half])
        for (const z of [-map.half, map.half]) {
          const projected = new Vector3(x, 0, z).project(shadow.camera);
          for (const value of projected.toArray())
            expect(Math.abs(value)).toBeLessThan(1);
        }
    } finally {
      dispose();
    }
  },
);

it("releases the cubemap and shadow target once and rebuilds after recovery", () => {
  const { lighting, renderer, paint, sun, shadowMap, initTexture, dispose } =
    fixture();
  lighting.prepare(renderer, true, 4096);
  const first = paint.envMap!;
  const releaseTexture = vi.fn(),
    releaseTarget = vi.fn();
  first.addEventListener("dispose", releaseTexture);
  const target = new WebGLRenderTarget(shadowSize, shadowSize);
  target.addEventListener("dispose", releaseTarget);
  sun.shadow.map = target;
  lighting.release(renderer);
  lighting.release(renderer);
  expect(releaseTexture).toHaveBeenCalledOnce();
  expect(releaseTarget).toHaveBeenCalledOnce();
  expect(sun.shadow.map).toBeNull();
  expect(paint.envMap).toBeNull();
  expect(shadowMap.enabled).toBe(false);
  lighting.prepare(renderer, true, 4096);
  expect(paint.envMap).not.toBe(first);
  expect(initTexture).toHaveBeenCalledTimes(2);
  expect(sun.shadow.needsUpdate).toBe(true);
  dispose();
});

it("uses the direct path without allocating advanced resources on the Low fallback", () => {
  const {
    lighting,
    renderer,
    paint,
    sun,
    ambient,
    shadowMap,
    initTexture,
    dispose,
  } = fixture();
  lighting.prepare(renderer, false, 4096);
  expect(initTexture).not.toHaveBeenCalled();
  expect(paint.envMap).toBeNull();
  expect(shadowMap.enabled).toBe(false);
  expect(sun.intensity).toBe(3.2);
  expect(ambient.intensity).toBe(1.08);
  dispose();
});

it.each([
  { environment: true, shadows: false },
  { environment: false, shadows: true },
])("can enable only the requested lighting feature (%o)", (features) => {
  const { lighting, renderer, paint, shadowMap, dispose } = fixture(
    campaignMaps[0],
    features,
  );
  lighting.prepare(renderer, true, 4096);
  expect(Boolean(paint.envMap)).toBe(features.environment);
  expect(shadowMap.enabled).toBe(features.shadows);
  dispose();
});

it("checks target limits and releases a failed cubemap upload", () => {
  const {
    lighting,
    renderer,
    capabilities,
    paint,
    shadowMap,
    initTexture,
    dispose,
  } = fixture();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const release = vi.fn();
  try {
    capabilities.maxCubemapSize = 16;
    lighting.prepare(renderer, true, 128);
    expect(initTexture).not.toHaveBeenCalled();
    capabilities.maxCubemapSize = 4096;
    initTexture.mockImplementation((texture) => {
      texture.addEventListener("dispose", release);
      throw new Error("Upload failed");
    });
    lighting.prepare(renderer, true, 128);
    expect(release).toHaveBeenCalledOnce();
    expect(paint.envMap).toBeNull();
    expect(shadowMap.enabled).toBe(false);
  } finally {
    warn.mockRestore();
    dispose();
  }
});
