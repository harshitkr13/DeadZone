import {
  AmbientLight,
  CompressedCubeTexture,
  DirectionalLight,
  LinearSRGBColorSpace,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  RGBAFormat,
  ShaderChunk,
  type BufferGeometry,
  type Group,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { MapDefinition } from "../content/runConfiguration";
import radianceBytes from "./assets/industrialRadiance.base64?raw";
import type { Resources } from "./assets/solidBatch";

export const advancedLighting = { environment: true, shadows: true } as const;
export interface LightingFeatures {
  readonly environment: boolean;
  readonly shadows: boolean;
  readonly lowCostFloor?: boolean;
}

const profiles = {
  yard: {
    key: 0xffdfad,
    fill: 0xe7ecff,
    keyPower: 2.95,
    fillPower: 0.72,
    environment: 0.54,
    rotation: 0.22,
    shadow: 0.6,
  },
  station: {
    key: 0xe4f4ff,
    fill: 0xc6e4ff,
    keyPower: 2.58,
    fillPower: 0.88,
    environment: 0.52,
    rotation: -0.45,
    shadow: 0.49,
  },
  depot: {
    key: 0xffedd6,
    fill: 0xd6e5fc,
    keyPower: 2.82,
    fillPower: 0.79,
    environment: 0.53,
    rotation: 0.75,
    shadow: 0.53,
  },
};

export const shadowSize = 256;

export const radianceSize = 32;

export function createIndustrialRadiance() {
  const rgb = atob(radianceBytes);
  let index = 0;
  const faces = Array.from({ length: 6 }, () => {
    const mipmaps = [];
    for (let width = radianceSize; width >= 1; width >>= 1) {
      const data = new Uint8Array(width * width * 4);
      for (let i = 0; i < data.length; i += 4) {
        data[i] = rgb.charCodeAt(index++);
        data[i + 1] = rgb.charCodeAt(index++);
        data[i + 2] = rgb.charCodeAt(index++);
        data[i + 3] = 255;
      }
      mipmaps.push({ data, width, height: width });
    }
    return { width: radianceSize, height: radianceSize, mipmaps };
  });
  if (index !== rgb.length) throw new Error("Invalid industrial cubemap size");
  // Three.js r187 accepts explicit uncompressed RGBA mip chains in this container.
  const texture: Texture = new CompressedCubeTexture(faces);
  texture.format = RGBAFormat;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.isPMREMTexture = true;
  texture.name = "industrial-skylight-pmrem";
  texture.needsUpdate = true;
  return texture;
}

export function createIndustrialLighting(
  scene: Scene,
  map: MapDefinition,
  environment: Group,
  features: LightingFeatures,
  resources: Resources,
) {
  const station = map.id === "pumping-station";
  const depot = map.id === "freight-depot";
  const profile = station
    ? profiles.station
    : depot
      ? profiles.depot
      : profiles.yard;
  const directKey = station ? 0xe3f3ff : depot ? 0xfff2dd : 0xffe6bb;
  const directFill = station ? 0xc4e1ff : depot ? 0xd1e2fa : 0xe6ecff;
  const sun = new DirectionalLight(directKey, 3.2);
  const ambient = new AmbientLight(directFill, 1.08);
  sun.name = "industrial-key";
  sun.position.set(-3, 7, 5).setLength(54);
  scene.add(sun, ambient);

  const shadow = sun.shadow;
  const half = Math.SQRT2 * map.half + 4;
  Object.assign(shadow.camera, {
    left: -half,
    right: half,
    top: half,
    bottom: -half,
    near: 8,
    far: 100,
  });
  shadow.mapSize.set(shadowSize, shadowSize);
  shadow.radius = 1.35;
  shadow.bias = -0.00045;
  shadow.normalBias = 0.035;
  shadow.intensity = profile.shadow;
  shadow.autoUpdate = false;

  const floor = environment.children[0] as Mesh<
    BufferGeometry,
    MeshStandardMaterial
  >;
  const directFloor = floor.material;
  const litFloor = directFloor.clone();
  litFloor.name = "industrial-apron-lighting";
  litFloor.bumpMap = null;
  // The apron fills much of the screen. A single hardware comparison retains
  // bilinear PCF without the stock five rotating taps on every floor pixel.
  const shadowChunk = ShaderChunk.shadowmap_pars_fragment;
  const tapsStart = shadowChunk.indexOf(
    "vec2 texelSize = vec2( 1.0 ) / shadowMapSize;",
  );
  const tapsEnd = shadowChunk.indexOf(") * 0.2;", tapsStart);
  if (tapsStart !== -1 && tapsEnd !== -1) {
    const replacement = `${shadowChunk.slice(0, tapsStart)}shadow = texture( shadowMap, shadowCoord.xyz );${shadowChunk.slice(tapsEnd + ") * 0.2;".length)}`;
    litFloor.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <shadowmap_pars_fragment>",
        replacement,
      );
    };
    litFloor.customProgramCacheKey = () => "industrial-apron-pcf";
  }
  resources.push(litFloor);
  const casters: Mesh[] = [];
  const materials = new Set<MeshStandardMaterial>();
  environment.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (object === floor) return;
    casters.push(object);
    if (object.material instanceof MeshStandardMaterial)
      materials.add(object.material);
  });

  let radiance: Texture | undefined;

  return {
    prepare(
      renderer: WebGLRenderer,
      allowAdvanced: boolean,
      maxDimension: number,
    ) {
      if (!allowAdvanced) {
        if (features.lowCostFloor) floor.material = litFloor;
        return;
      }
      if (
        features.environment &&
        renderer.capabilities?.maxCubemapSize >= radianceSize
      ) {
        try {
          radiance = createIndustrialRadiance();
          renderer.initTexture(radiance);
        } catch (error) {
          radiance?.dispose();
          radiance = undefined;
          console.warn("DeadZone is using direct lighting", error);
        }
      }
      const shadows =
        features.shadows && !!renderer.shadowMap && maxDimension >= shadowSize;
      if (shadows) {
        renderer.shadowMap.type = PCFShadowMap;
        renderer.shadowMap.enabled = renderer.shadowMap.needsUpdate = true;
        renderer.shadowMap.autoUpdate = false;
        sun.castShadow = shadow.needsUpdate = floor.receiveShadow = true;
        for (const caster of casters) caster.castShadow = true;
      }
      if (radiance) {
        for (const material of materials) {
          material.envMap = radiance;
          // The offline bake scales radiance by 1/3 for linear RGBA8 storage.
          material.envMapIntensity = 3 * profile.environment;
          material.envMapRotation.y = profile.rotation;
          material.needsUpdate = true;
        }
      }
      if (radiance || shadows) {
        floor.material = litFloor;
        sun.color.setHex(profile.key);
        ambient.color.setHex(profile.fill);
        sun.intensity = profile.keyPower;
        ambient.intensity = profile.fillPower + 0.16;
      }
    },
    release(renderer: WebGLRenderer) {
      floor.material = directFloor;
      if (radiance) {
        for (const material of materials) material.envMap = null;
        radiance.dispose();
        radiance = undefined;
      }
      if (sun.castShadow) {
        renderer.shadowMap.enabled = renderer.shadowMap.needsUpdate = false;
        sun.castShadow = shadow.needsUpdate = floor.receiveShadow = false;
        for (const caster of casters) caster.castShadow = false;
        shadow.dispose();
        shadow.map = shadow.mapPass = null;
      }
      sun.color.setHex(directKey);
      ambient.color.setHex(directFill);
      sun.intensity = 3.2;
      ambient.intensity = 1.08;
    },
  };
}
