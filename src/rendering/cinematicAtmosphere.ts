import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderChunk,
  ShaderMaterial,
} from "three";
import type { MapDefinition } from "../content/runConfiguration";
import type { SceneContextResources } from "./sceneRenderer";

export interface CinemaFeatures {
  readonly atmosphere: boolean;
  readonly accents: boolean;
  readonly fallbackFog?: boolean;
}

export const cinematicGraphics: CinemaFeatures = {
  atmosphere: true,
  accents: true,
};

interface AtmosphereProfile {
  tint: number;
  cool: number;
  fog: number;
  density: number;
  end: number;
}

const profiles: Readonly<Partial<Record<string, AtmosphereProfile>>> = {
  "salvage-yard": {
    tint: 0.09,
    cool: 0.0,
    fog: 0x9b8569,
    density: 0.22,
    end: 30,
  },
  "pumping-station": {
    tint: -0.04,
    cool: 0.1,
    fog: 0x7b9caf,
    density: 0.24,
    end: 31,
  },
  "freight-depot": {
    tint: 0.025,
    cool: 0.04,
    fog: 0x7f8d9f,
    density: 0.17,
    end: 34,
  },
};

// Three's ACES fit is evaluated in the environment shader before the existing
// display conversion. Keeping the weight below one preserves dark material detail.
const aces = ShaderChunk.tonemapping_pars_fragment.replace(
  "uniform float toneMappingExposure;",
  "const float toneMappingExposure = 0.51;",
);

function gradeEnvironment(
  environment: Group,
  mapId: string,
  profile: AtmosphereProfile,
  fogOnly: boolean,
) {
  const fogColor = new Color(profile.fog);
  const depthAndColor = fogOnly
    ? "vec3 film = gl_FragColor.rgb;"
    : `
      vec3 light = gl_FragColor.rgb;
      vec3 film = mix(light, ACESFilmicToneMapping(light), 0.56);
      float highlight = smoothstep(0.09, 0.56, dot(film, vec3(0.2126, 0.7152, 0.0722)));
      film *= 1.0 + vec3(${profile.tint.toFixed(3)}, 0.018, ${profile.cool.toFixed(3)}) * highlight;
    `;
  const fog = `
    float haze = ${(fogOnly ? 0.08 : profile.density).toFixed(3)} * smoothstep(14.0, ${profile.end.toFixed(1)}, cinemaDepth);
    gl_FragColor.rgb = mix(film, vec3(${fogColor
      .toArray()
      .map((channel) => channel.toFixed(5))
      .join(",")}), haze);
  `;
  const materials = new Set<MeshStandardMaterial>();
  environment.traverse((object) => {
    if (
      object instanceof Mesh &&
      object.material instanceof MeshStandardMaterial
    )
      materials.add(object.material);
  });

  const restore: (() => void)[] = [];
  for (const material of materials) {
    const compile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey;
    const key = cacheKey.call(material);
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      shader.vertexShader = shader.vertexShader
        .replace("void main()", "varying float cinemaDepth;\nvoid main()")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\ncinemaDepth = -mvPosition.z;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "void main()",
          `${fogOnly ? "" : aces}\nvarying float cinemaDepth;\nvoid main()`,
        )
        .replace("#include <tonemapping_fragment>", depthAndColor + fog);
    };
    material.customProgramCacheKey = () =>
      fogOnly ? `${key}/fog-${mapId}` : `${key}/cinema-${mapId}`;
    material.needsUpdate = true;
    restore.push(() => {
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = cacheKey;
      material.needsUpdate = true;
    });
  }
  return () => restore.forEach((release) => release());
}

const accentVertex = `
  varying vec2 surface;
  void main() {
    surface = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const lampBloom = `
  vec2 point = abs(surface);
  float edge = 1.0 - smoothstep(0.26, 1.0, max(point.x, point.y));
  float halo = exp(-4.6 * dot(surface, surface)) * edge;
  float lens = (1.0 - smoothstep(0.10, 0.19, point.x))
             * (1.0 - smoothstep(0.18, 0.29, point.y));
  float intensity = 0.12 * halo + 0.50 * lens;
`;

const shaft = `
  float lengthwise = (surface.y + 1.0) * 0.5;
  float spread = mix(0.93, 0.26, lengthwise);
  float feather = 1.0 - smoothstep(0.03, spread, abs(surface.x));
  float ends = smoothstep(0.02, 0.30, lengthwise) *
               (1.0 - smoothstep(0.72, 1.0, lengthwise));
  float intensity = 0.125 * feather * feather * ends;
`;

function accentMaterial(color: number, shape: string) {
  return new ShaderMaterial({
    uniforms: { glowColor: { value: new Color(color) } },
    vertexShader: accentVertex,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec2 surface;
      void main() {
        ${shape}
        gl_FragColor = vec4(glowColor, intensity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

function mountAccents(map: MapDefinition, root: Group) {
  const station = map.id === "pumping-station";
  const yard = map.id === "salvage-yard";
  const ids = yard
    ? ["receiving"]
    : station
      ? ["west-tank", "east-tank", "west-pump", "east-pump"]
      : ["west-container-a", "east-container-a"];
  const panels = new PlaneGeometry();
  const glow = accentMaterial(station ? 0x9fddd9 : 0xffc680, lampBloom);
  glow.name = "industrial-emissive-bloom";
  const rays = station ? accentMaterial(0xb7d9ef, shaft) : undefined;
  if (rays) rays.name = "station-light-shafts";

  for (const id of ids) {
    const solid = map.solids.find((item) => item.id === id);
    if (!solid) continue;
    const lamp = new Mesh(panels, glow);
    lamp.name = id + "-glow";
    lamp.renderOrder = -1;
    lamp.position.set(
      solid.x - (yard ? solid.width * 0.101 : 0),
      solid.height * (yard ? 0.77 : station ? 0.73 : 0.61),
      solid.z + solid.depth * 0.503,
    );
    lamp.scale.set(yard ? 0.57 : 0.66, 0.43, 1);
    root.add(lamp);
  }
  const tank = map.solids.find((item) => item.id === "west-tank");
  if (tank && rays) {
    for (const [offset, width] of [
      [0.2, 1.8],
      [1.5, 1.1],
    ]) {
      const beam = new Mesh(panels, rays);
      beam.name = "station-shaft";
      beam.renderOrder = -1;
      beam.position.set(
        tank.x + offset + 0.65,
        tank.height * 0.66,
        tank.z + 1.85,
      );
      beam.rotation.z = -0.37;
      beam.scale.set(width, 5.4, 1);
      root.add(beam);
    }
  }
  return () => {
    root.clear();
    panels.dispose();
    glow.dispose();
    rays?.dispose();
  };
}

export function createCinematicAtmosphere(
  environment: Group,
  map: MapDefinition,
  features: CinemaFeatures,
  reducedMotion: boolean,
): SceneContextResources & { setReducedMotion(reduced: boolean): void } {
  const accents = new Group();
  accents.name = "industrial-cinematic-accents";
  accents.visible = !reducedMotion;
  let restoreGrade: (() => void) | undefined;
  let releaseAccents: (() => void) | undefined;

  return {
    prepare(_renderer, allowAdvanced) {
      const profile = profiles[map.id];
      const filmic = allowAdvanced && features.atmosphere;
      if (!profile || (!filmic && !features.fallbackFog)) return;
      restoreGrade = gradeEnvironment(environment, map.id, profile, !filmic);
      if (filmic && features.accents) {
        releaseAccents = mountAccents(map, accents);
        environment.add(accents);
      }
    },
    setReducedMotion(reduced) {
      accents.visible = !reduced;
    },
    release() {
      accents.removeFromParent();
      releaseAccents?.();
      releaseAccents = undefined;
      restoreGrade?.();
      restoreGrade = undefined;
    },
  };
}
