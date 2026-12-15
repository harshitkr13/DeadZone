import { pursuer } from "../../content/runConfiguration";
import {
  BoxGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshStandardMaterial,
} from "three";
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
  // Bake a second articulation target once. Each pool slot controls its own weight.
  const offsets: number[] = [];
  const feet: { start: number; end: number; side: number }[] = [];
  function leg(side: number, build: () => void) {
    const start = shape.coordinateCount;
    build();
    feet.push({ start, end: shape.coordinateCount, side });
  }
  function articulate(x: number, y: number, z: number, append: () => void) {
    const start = shape.coordinateCount;
    append();
    while (offsets.length < start) offsets.push(0);
    while (offsets.length < shape.coordinateCount) offsets.push(x, y, z);
  }
  let front: Point = [0, 0.68, 0.26];
  let crown: Point = [0, 1.15, 0];
  switch (id) {
    case "rusher":
      part(0, 0.43, -0.08, 0.34, 0.43, 0.43, amber, 0.53);
      articulate(0, -0.09, -0.04, () =>
        part(0, 0.62, 0.14, 0.31, 0.27, 0.36, pale, 0.67),
      );
      articulate(0, -0.09, -0.04, () =>
        part(0, 0.55, 0.28, 0.23, 0.085, 0.1, graphite),
      );
      for (const s of [-1, 1]) {
        leg(s, () => {
          part(s * 0.13, 0.19, -0.07, 0.13, 0.36, 0.19, steel, 0.57);
          part(s * 0.13, 0.071, 0.12, 0.145, 0.142, 0.25, graphite);
        });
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
        leg(s, () => {
          part(s * 0.26, 0.31, 0, 0.28, 0.62, 0.35, steel, 0.78);
          part(s * 0.26, 0.117, 0.15, 0.31, 0.234, 0.45, graphite);
        });
        articulate(0, 0.105, 0.04, () =>
          part(s * 0.46, 1.16, 0, 0.31, 0.42, 0.64, steel, 0.69),
        );
        articulate(0, 0.32, 0.18, () =>
          part(s * 0.48, 0.76, 0.2, 0.25, 0.5, 0.39, 0x766d7c, 0.8),
        );
      }
      front = [0, 0.76, 0.395];
      crown = [0, 1.37, 0];
      break;
    case "spitter":
      part(0, 0.58, 0, 0.42, 0.55, 0.43, green);
      articulate(0, 0.085, -0.03, () =>
        part(0, 0.77, -0.14, 0.55, 0.62, 0.49, 0x6d8564, 0.67, 0.46),
      );
      articulate(0, 0.085, -0.03, () =>
        part(0, 0.92, -0.15, 0.57, 0.085, 0.5, steel, 0.91, 0.43),
      );
      articulate(0, 0.04, -0.075, () =>
        part(0, 0.65, 0.18, 0.31, 0.24, 0.33, steel),
      );
      articulate(0, 0.04, -0.075, () =>
        part(0, 0.65, 0.33, 0.21, 0.16, 0.13, graphite, 0.82, 0.48),
      );
      articulate(0, 0.04, -0.075, () =>
        part(0, 0.68, 0.38, 0.106, 0.105, 0.035, pale, 0.82, 0.45),
      );
      for (const s of [-1, 1]) {
        leg(s, () => {
          part(s * 0.135, 0.205, 0.015, 0.15, 0.41, 0.22, green);
          part(s * 0.135, 0.072, 0.1, 0.17, 0.144, 0.25, graphite);
        });
      }
      front = [0, 0.65, 0.4];
      crown = [0, 1.08, -0.14];
      break;
    case "charger":
      part(0, 0.32, -0.1, 0.56, 0.45, 0.59, red, 0.72);
      articulate(0, -0.09, 0.02, () =>
        part(0, 0.32, 0.24, 0.57, 0.37, 0.44, steel, 0.69, 0.34),
      );
      articulate(0, -0.09, 0.02, () =>
        part(0, 0.282, 0.413, 0.38, 0.18, 0.08, amber, 0.77),
      );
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
      articulate(0, 0.19, 0, () =>
        part(0, 1.26, 0, 1.58, 0.54, 0.94, steel, 0.79),
      );
      articulate(0, 0.19, 0, () =>
        part(0, 1.57, -0.13, 0.69, 0.25, 0.61, 0x8a7d60, 0.76),
      );
      articulate(0, 0.19, 0, () =>
        part(0, 1.06, 0.5, 0.62, 0.37, 0.3, 0x7a6851, 0.75),
      );
      articulate(0, 0.19, 0, () =>
        part(0, 1.04, 0.64, 0.41, 0.085, 0.07, amber),
      );
      for (const s of [-1, 1]) {
        leg(s, () => {
          part(s * 0.54, 0.35, 0, 0.4, 0.7, 0.61, steel);
          part(s * 0.54, 0.11, 0.14, 0.49, 0.22, 0.82, graphite);
        });
        part(s * 0.67, 0.94, 0.23, 0.25, 0.6, 0.45, 0x77746a);
        articulate(0, 0.2, 0.09, () =>
          part(s * 0.65, 0.68, 0.48, 0.28, 0.27, 0.39, steel),
        );
        articulate(0, 0.19, 0, () =>
          part(s * 0.62, 1.485, 0.18, 0.22, 0.038, 0.3, amber),
        );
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
      articulate(0, 0, 0.13, () =>
        part(0, 1.04, 0.61, 0.25, 0.22, 0.15, 0x9dbcc8, 0.84, 0.46),
      );
      const vane = new BoxGeometry();
      try {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          articulate(
            0.06 * Math.sin(angle),
            0.16,
            0.06 * Math.cos(angle),
            () => {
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
            },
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
        leg(s, () => {
          part(s * 0.128, 0.232, -0.016, 0.131, 0.464, 0.17, graphite);
          part(s * 0.128, 0.062, 0.073, 0.147, 0.124, 0.24, steel);
        });
        articulate(0, 0.075, 0.07, () =>
          part(s * 0.208, 0.737, 0.01, 0.145, 0.25, 0.2, s > 0 ? steel : rust),
        );
        articulate(0, 0.17, 0.075, () =>
          part(s * 0.22, 0.59, 0.175, 0.137, 0.16, 0.35, 0x9a8773, 0.81),
        );
      }
      front = [0, 0.59, 0.35];
      crown = [0, 1.075, 0.035];
  }
  const geometry = shape.bake(resources);
  while (offsets.length < shape.coordinateCount) offsets.push(0);
  const rest = geometry.getAttribute("position").array;
  for (let i = 0; i < offsets.length; i++) offsets[i] += rest[i];
  geometry.morphAttributes.position = [new Float32BufferAttribute(offsets, 3)];
  const stride = new Float32Array(rest);
  for (const { start, end, side } of feet)
    for (let i = start; i < end; i += 3)
      stride[i + 2] += side * (id === "rusher" ? 0.075 : 0.115);
  geometry.morphAttributes.position.push(new Float32BufferAttribute(stride, 3));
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
    return {
      root,
      body,
      cue,
      x: 0,
      z: 0,
      phase: 0,
      travel: 0,
      mode: "",
      entered: 0,
    };
  });
  const bindings = new Map<string, (typeof slots)[number]>();
  return {
    update(
      enemies: readonly Enemy[],
      reset: boolean,
      time = 0,
      dt = 0,
      reduced = false,
    ) {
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
          slot.mode = "";
          slot.x = enemy.x;
          slot.z = enemy.z;
          slot.phase = slot.travel = 0;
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
        const id = enemy.archetype;
        const distance = Math.hypot(enemy.x - slot.x, enemy.z - slot.z);
        slot.x = enemy.x;
        slot.z = enemy.z;
        if (reduced || !alive) {
          slot.phase = slot.travel = 0;
        } else if (dt > 0) {
          slot.phase =
            (slot.phase +
              distance * (id === "rusher" ? 5 : id === "brute" ? 2 : 3.5)) %
            (2 * Math.PI);
          slot.travel +=
            (Math.min(1, distance / dt) - slot.travel) * -Math.expm1(-20 * dt);
        }
        if (slot.mode !== enemy.mode) {
          slot.mode = enemy.mode;
          slot.entered = time;
        }
        const reaction = Math.max(0, 1 - (time - slot.entered) / 0.32);
        const step = Math.sin(slot.phase) * slot.travel;
        const mechanical = id === "charger" || id === "overlord";
        const prep = warning ? Math.max(0.28, 1 - enemy.timer * 1.35) : 0;
        const recover = enemy.mode === "recovery";
        const press = id === "warden",
          ranged = id === "overlord" || id === "spitter";
        const pulse = alive && !reduced ? 0.08 * (1 + Math.sin(time * 3)) : 0;
        const weight = !alive
          ? 0
          : reduced
            ? Number(warning)
            : active
              ? 0.8
              : warning
                ? prep
                : recover
                  ? -0.42 * reaction
                  : ranged || press
                    ? pulse
                    : 0.24 * Math.abs(step);
        body.morphTargetInfluences![0] = weight;
        body.morphTargetInfluences![1] = step;
        body.position.z =
          reduced || !alive
            ? 0
            : active
              ? 0.115
              : recover
                ? (ranged ? -0.14 : 0.1) * reaction
                : 0;
        body.rotation.z =
          step * (mechanical ? 0.015 : id === "brute" ? 0.095 : 0.06);
        body.rotation.x =
          reduced || !alive
            ? 0
            : active
              ? 0.11
              : warning
                ? (press && enemy.attack === "shockwave" ? -0.07 : 0.09) * prep
                : id === "rusher"
                  ? 0.16 * slot.travel
                  : id === "pursuer"
                    ? 0.12 * slot.travel
                    : 0;
        body.position.y = mechanical
          ? 0.012 * Math.abs(step)
          : 0.042 * Math.abs(step);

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
        if (alive && !reduced) {
          if (id === "rusher" && warning) body.scale.y *= 1 - 0.22 * prep;
          if (press && warning && enemy.attack === "charge")
            body.scale.y *= 1 - 0.14 * prep;
          if (id === "brute") body.position.y *= 0.5;
          if (recover) body.scale.y = 1 - 0.32 * reaction;
          if (press && enemy.attack === "charge" && warning)
            body.morphTargetInfluences![0] = -0.4 * prep;
          if (id === "overlord" && enemy.attack === "radial" && warning)
            body.scale.y += 0.1 * prep;
        }
        root.visible = true;
      }
    },
  };
}
