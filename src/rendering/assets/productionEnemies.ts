import { pursuer } from "../../content/runConfiguration";
import { BoxGeometry, Group, Mesh, type MeshStandardMaterial } from "three";
import type { Player } from "../../simulation/playerWorldSimulation";
import { Shapes, type Resources } from "./solidBatch";

const graphite = 0x20262b,
  steel = 0x59636a,
  pale = 0xaaa395,
  amber = 0xe9a23b;
const rust = 0xa9553c,
  green = 0x526b5b,
  blue = 0x547d90,
  red = 0xb64a42;
type Enemy = Player["enemies"][number];
type Point = readonly [number, number, number];

function enemyGeometry(id: string, resources: Resources) {
  const shape = new Shapes();
  const part = shape.part.bind(shape);
  let front: Point = [0, 0.68, 0.26];
  let crown: Point = [0, 1.15, 0];
  switch (id) {
    case "rusher":
      part(0, 0.43, -0.08, 0.34, 0.43, 0.43, amber, 0.53);
      part(0, 0.62, 0.14, 0.31, 0.27, 0.36, pale, 0.67);
      part(0, 0.55, 0.28, 0.23, 0.085, 0.1, graphite);
      for (const s of [-1, 1]) {
        part(s * 0.13, 0.19, -0.07, 0.13, 0.36, 0.19, steel, 0.57);
        part(s * 0.13, 0.071, 0.12, 0.145, 0.142, 0.25, graphite);
        part(s * 0.2, 0.4, 0.12, 0.1, 0.18, 0.32, steel);
      }
      front = [0, 0.55, 0.33];
      crown = [0, 0.755, 0.14];
      break;
    case "brute":
      part(0, 0.91, -0.07, 0.79, 0.66, 0.61, 0x696172, 0.76);
      part(0, 1.2, 0.17, 0.32, 0.31, 0.37, graphite, 0.66);
      part(0, 1.21, 0.34, 0.25, 0.075, 0.08, amber);
      for (const s of [-1, 1]) {
        part(s * 0.26, 0.31, 0, 0.28, 0.62, 0.35, steel, 0.78);
        part(s * 0.26, 0.117, 0.15, 0.31, 0.234, 0.45, graphite);
        part(s * 0.46, 1.16, 0, 0.31, 0.42, 0.64, steel, 0.69);
        part(s * 0.48, 0.76, 0.2, 0.25, 0.5, 0.39, 0x766d7c, 0.8);
      }
      front = [0, 0.76, 0.395];
      crown = [0, 1.37, 0];
      break;
    case "spitter":
      part(0, 0.58, 0, 0.42, 0.55, 0.43, green);
      part(0, 0.77, -0.14, 0.55, 0.62, 0.49, 0x6d8564, 0.67, 0.46);
      part(0, 0.92, -0.15, 0.57, 0.085, 0.5, steel, 0.91, 0.43);
      part(0, 0.65, 0.18, 0.31, 0.24, 0.33, steel);
      part(0, 0.65, 0.33, 0.21, 0.16, 0.13, graphite, 0.82, 0.48);
      part(0, 0.68, 0.38, 0.106, 0.105, 0.035, pale, 0.82, 0.45);
      for (const s of [-1, 1]) {
        part(s * 0.135, 0.205, 0.015, 0.15, 0.41, 0.22, green);
        part(s * 0.135, 0.072, 0.1, 0.17, 0.144, 0.25, graphite);
      }
      front = [0, 0.65, 0.4];
      crown = [0, 1.08, -0.14];
      break;
    case "charger":
      part(0, 0.32, -0.1, 0.56, 0.45, 0.59, red, 0.72);
      part(0, 0.32, 0.24, 0.57, 0.37, 0.44, steel, 0.69, 0.34);
      part(0, 0.282, 0.413, 0.38, 0.18, 0.08, amber, 0.77);
      for (const s of [-1, 1]) {
        part(s * 0.295, 0.138, -0.06, 0.17, 0.276, 0.63, graphite, 0.78, 0.35);
        part(s * 0.294, 0.355, 0.037, 0.101, 0.142, 0.7, 0x9a6157);
        part(s * 0.195, 0.504, -0.13, 0.13, 0.16, 0.27, steel, 0.69);
      }
      front = [0, 0.282, 0.453];
      crown = [0, 0.585, -0.13];
      break;
    case "warden":
      part(0, 0.65, -0.08, 1.26, 0.72, 1.02, graphite);
      part(0, 1.26, 0, 1.58, 0.54, 0.94, steel, 0.79);
      part(0, 1.57, -0.13, 0.69, 0.25, 0.61, 0x8a7d60, 0.76);
      part(0, 1.06, 0.5, 0.62, 0.37, 0.3, 0x7a6851, 0.75);
      part(0, 1.04, 0.64, 0.41, 0.085, 0.07, amber);
      for (const s of [-1, 1]) {
        part(s * 0.54, 0.35, 0, 0.4, 0.7, 0.61, steel);
        part(s * 0.54, 0.11, 0.14, 0.49, 0.22, 0.82, graphite);
        part(s * 0.67, 0.94, 0.23, 0.25, 0.6, 0.45, 0x77746a);
        part(s * 0.65, 0.68, 0.48, 0.28, 0.27, 0.39, steel);
        part(s * 0.62, 1.485, 0.18, 0.22, 0.038, 0.3, amber);
      }
      front = [0, 1.04, 0.675];
      crown = [0, 1.695, -0.13];
      break;
    case "overlord": {
      part(0, 0.48, 0, 0.69, 0.79, 0.62, graphite, 0.71, 0.42);
      part(0, 1.07, 0, 1.1, 0.84, 0.95, blue, 0.65, 0.53);
      part(0, 1.49, -0.04, 0.79, 0.35, 0.73, steel, 0.71, 0.5);
      part(0, 1.68, -0.045, 0.51, 0.16, 0.48, pale, 0.64, 0.49);
      part(0, 1.02, 0.45, 0.46, 0.39, 0.37, graphite, 0.74, 0.45);
      part(0, 1.04, 0.61, 0.25, 0.22, 0.15, 0x9dbcc8, 0.84, 0.46);
      const vane = new BoxGeometry();
      try {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          shape.append(
            vane,
            0.51 * Math.sin(angle),
            0.98,
            0.51 * Math.cos(angle),
            0.17,
            0.34,
            0.41,
            steel,
            angle,
          );
          shape.append(
            vane,
            0.56 * Math.sin(angle),
            1.161,
            0.56 * Math.cos(angle),
            0.115,
            0.024,
            0.23,
            blue,
            angle,
          );
          shape.append(
            vane,
            0.37 * Math.sin(angle),
            0.055,
            0.37 * Math.cos(angle),
            0.21,
            0.11,
            0.32,
            graphite,
            angle,
          );
        }
      } finally {
        vane.dispose();
      }
      front = [0, 1.04, 0.685];
      crown = [0, 1.76, 0];
      break;
    }
    default:
      part(0, 0.64, -0.055, 0.36, 0.44, 0.32, rust, 0.68);
      part(0, 0.93, 0.035, 0.22, 0.29, 0.25, steel, 0.73);
      part(0, 0.966, 0.148, 0.177, 0.077, 0.046, pale);
      for (const s of [-1, 1]) {
        part(s * 0.128, 0.232, -0.016, 0.131, 0.464, 0.17, graphite);
        part(s * 0.128, 0.062, 0.073, 0.147, 0.124, 0.24, steel);
        part(s * 0.208, 0.737, 0.01, 0.145, 0.25, 0.2, s > 0 ? steel : rust);
        part(s * 0.22, 0.59, 0.175, 0.137, 0.16, 0.35, 0x9a8773, 0.81);
      }
      front = [0, 0.59, 0.35];
      crown = [0, 1.075, 0.035];
  }
  const geometry = shape.bake(resources);
  geometry.computeBoundingSphere();
  geometry.userData.anchors = { front, crown };
  return geometry;
}

export function createEnemyPool(
  count: number,
  definitions: ReadonlyMap<string, number>,
  paints: {
    idle: MeshStandardMaterial;
    warning: MeshStandardMaterial;
    active: MeshStandardMaterial;
  },
  parent: Group,
  resources: Resources,
  createCue?: (parent: Group) => Mesh,
) {
  const models = new Map(
    [...definitions].map(([id, radius]) => [
      id,
      { geometry: enemyGeometry(id, resources), radius },
    ]),
  );
  const fallback = models.get("pursuer")!;
  const slots = Array.from({ length: count }, () => {
    const root = new Group();
    root.visible = false;
    const body = new Mesh(fallback.geometry, paints.idle);
    const cue = createCue?.(root);
    root.add(body);
    parent.add(root);
    return { root, body, cue };
  });
  const bindings = new Map<string, (typeof slots)[number]>();
  return {
    update(enemies: readonly Enemy[], reset: boolean) {
      for (const [id, slot] of bindings) {
        if (reset || !enemies.some((e) => e.id === id)) {
          slot.root.visible = false;
          bindings.delete(id);
        }
      }
      for (const enemy of enemies) {
        let slot = bindings.get(enemy.id);
        if (!slot) {
          slot = slots.find((s) => !s.root.visible);
          if (!slot) break;
          bindings.set(enemy.id, slot);
        }
        const model = models.get(enemy.archetype) ?? fallback;
        const { root, body, cue } = slot;
        const alive = enemy.health > 0;
        const warning = alive && enemy.mode === "windup",
          active = alive && enemy.mode === "dash";
        root.position.set(enemy.x, 0, enemy.z);
        root.rotation.y = enemy.facing;
        const cueScale = enemy.radius / pursuer.radius;
        root.scale.set(cueScale, 1, cueScale);
        const size = pursuer.radius / model.radius;
        body.geometry = model.geometry;
        body.scale.set(
          size,
          !alive
            ? 0.14
            : enemy.mode === "recovery"
              ? 0.68
              : enemy.attack === "shockwave" && warning
                ? 1.06
                : active || (warning && enemy.attack === "charge")
                  ? 0.8
                  : 1,
          size,
        );
        body.material = warning
          ? paints.warning
          : active
            ? paints.active
            : paints.idle;
        if (cue)
          cue.visible =
            (warning || active) &&
            (enemy.attack === "charge" ||
              enemy.attack === "aimed" ||
              enemy.archetype === "charger");
        root.visible = true;
      }
    },
  };
}
