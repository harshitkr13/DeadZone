import { Group, Mesh, MeshStandardMaterial, type WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { mvpDefinition } from "../../src/content/runConfiguration";
import { freightDepot, pumpingStation } from "../../src/world/industrialMaps";
import {
  cinematicGraphics,
  createCinematicAtmosphere,
} from "../../src/rendering/cinematicAtmosphere";

const renderer = {} as WebGLRenderer;

function fixture() {
  const ground = new Group();
  const scene = new Group();
  const material = new MeshStandardMaterial();
  const actor = new MeshStandardMaterial();
  ground.add(new Mesh(undefined, material), new Mesh(undefined, material));
  scene.add(ground, new Mesh(undefined, actor));
  return { ground, material, actor };
}

describe("industrial cinematic atmosphere", () => {
  it.each([
    [mvpDefinition.map, "0.220", 1, 0],
    [pumpingStation, "0.240", 4, 2],
    [freightDepot, "0.170", 2, 0],
  ] as const)(
    "grades and bounds accents for $name",
    (map, haze, lamps, shafts) => {
      const { ground, material, actor } = fixture();
      const baseCompile = vi.fn();
      material.onBeforeCompile = baseCompile;
      material.customProgramCacheKey = () => "cached-apron-shadow";
      const cinema = createCinematicAtmosphere(
        ground,
        map,
        cinematicGraphics,
        false,
      );
      cinema.prepare(renderer, true, 4096);
      const shader = {
        vertexShader: "void main() { #include <project_vertex> }",
        fragmentShader:
          "void main() { #include <tonemapping_fragment> #include <colorspace_fragment> }",
      } as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(shader, renderer);
      expect(baseCompile).toHaveBeenCalledExactlyOnceWith(shader, renderer);
      expect(material.customProgramCacheKey()).toBe(
        "cached-apron-shadow/cinema-" + map.id,
      );
      expect(shader.vertexShader).toContain("cinemaDepth = -mvPosition.z");
      expect(shader.fragmentShader).toContain("ACESFilmicToneMapping(light)");
      expect(shader.fragmentShader).toContain(haze + " * smoothstep");
      expect(shader.fragmentShader).toContain("#include <colorspace_fragment>");
      expect(actor.onBeforeCompile).toBe(
        MeshStandardMaterial.prototype.onBeforeCompile,
      );

      const group = ground.getObjectByName("industrial-cinematic-accents")!;
      const planes = group.children as Mesh[];
      expect(planes.filter((mesh) => mesh.name.endsWith("-glow"))).toHaveLength(
        lamps,
      );
      expect(
        planes.filter((mesh) => mesh.name === "station-shaft"),
      ).toHaveLength(shafts);
      expect(new Set(planes.map((mesh) => mesh.geometry)).size).toBe(1);
      for (const draw of planes) {
        expect(draw.castShadow).toBe(false);
        expect(draw.receiveShadow).toBe(false);
        expect(draw.material).toMatchObject({
          depthWrite: false,
          depthTest: true,
        });
      }
      cinema.release(renderer);
      expect(material.onBeforeCompile).toBe(baseCompile);
      expect(material.customProgramCacheKey()).toBe("cached-apron-shadow");
    },
  );

  it("suppresses optional accents for reduced motion without recompiling materials", () => {
    const { ground, material } = fixture();
    const cinema = createCinematicAtmosphere(
      ground,
      pumpingStation,
      cinematicGraphics,
      true,
    );
    cinema.prepare(renderer, true, 4096);
    const group = ground.getObjectByName("industrial-cinematic-accents")!;
    const version = material.version;
    expect(group.visible).toBe(false);
    cinema.setReducedMotion(false);
    expect(group.visible).toBe(true);
    cinema.setReducedMotion(true);
    expect(group.visible).toBe(false);
    expect(material.version).toBe(version);
    cinema.release(renderer);
  });

  it("releases one geometry and each material once and rebuilds them for a restored context", () => {
    const { ground } = fixture();
    const cinema = createCinematicAtmosphere(
      ground,
      pumpingStation,
      cinematicGraphics,
      false,
    );
    cinema.prepare(renderer, true, 4096);
    const first = ground.getObjectByName("industrial-cinematic-accents")!;
    const planes = first.children as Mesh[];
    const geometry = planes[0].geometry;
    const dispose = vi.fn();
    geometry.addEventListener("dispose", dispose);
    const materialDisposals = [
      ...new Set(planes.map((mesh) => mesh.material)),
    ].map((material) => vi.spyOn(material as MeshStandardMaterial, "dispose"));
    cinema.release(renderer);
    cinema.release(renderer);
    expect(dispose).toHaveBeenCalledOnce();
    materialDisposals.forEach((material) =>
      expect(material).toHaveBeenCalledOnce(),
    );
    expect(ground.children).toHaveLength(2);
    cinema.prepare(renderer, true, 4096);
    expect(first.children).toHaveLength(6);
    expect((first.children[0] as Mesh).geometry).not.toBe(geometry);
    cinema.release(renderer);
  });

  it("keeps the direct path and permits a grade-only mode", () => {
    const { ground, material } = fixture();
    const original = material.onBeforeCompile;
    const cinema = createCinematicAtmosphere(
      ground,
      freightDepot,
      cinematicGraphics,
      false,
    );
    cinema.prepare(renderer, false, 4096);
    expect(ground.children).toHaveLength(2);
    expect(material.onBeforeCompile).toBe(original);
    cinema.release(renderer);
    const gradeOnly = createCinematicAtmosphere(
      ground,
      freightDepot,
      { atmosphere: true, accents: false },
      false,
    );
    gradeOnly.prepare(renderer, true, 4096);
    expect(ground.children).toHaveLength(2);
    expect(material.onBeforeCompile).not.toBe(original);
    gradeOnly.release(renderer);
  });

  it("applies only the inexpensive fog on the configured Low fallback", () => {
    const { ground, material, actor } = fixture();
    const cinema = createCinematicAtmosphere(
      ground,
      freightDepot,
      { ...cinematicGraphics, fallbackFog: true },
      false,
    );
    cinema.prepare(renderer, false, 4096);
    const shader = {
      vertexShader: "void main() { #include <project_vertex> }",
      fragmentShader:
        "void main() { #include <tonemapping_fragment> #include <colorspace_fragment> }",
    } as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, renderer);
    expect(shader.fragmentShader).toContain("0.080 * smoothstep");
    expect(shader.fragmentShader).not.toContain("ACESFilmicToneMapping");
    expect(material.customProgramCacheKey()).toContain("fog-freight-depot");
    expect(ground.children).toHaveLength(2);
    expect(actor.onBeforeCompile).toBe(
      MeshStandardMaterial.prototype.onBeforeCompile,
    );
    cinema.release(renderer);
  });
});
