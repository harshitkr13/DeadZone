import {
  CircleGeometry,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  type BoxGeometry,
  type Scene,
} from "three";
import type { RunConfiguration } from "../content/runConfiguration";
import type { Quaternion } from "three";
import type { Player } from "../simulation/playerWorldSimulation";
import type { Resources } from "./assets/solidBatch";
import { projectileCapacity } from "../combat/projectiles";

export const burstCapacity = 24;
export function createFeedback() {
  const bursts = Array.from({ length: burstCapacity }, () => ({
    x: 0,
    y: 0,
    z: 0,
    color: 0,
    start: -Infinity,
    size: 1,
  }));
  let cursor = 0,
    lastShot = 0,
    health = 0,
    fired = -Infinity,
    hurt = -Infinity,
    lastTime = -1,
    weapon = "";
  const defeated = new Set<string>();
  function emit(
    x: number,
    y: number,
    z: number,
    color: number,
    size: number,
    time: number,
  ) {
    const slot = bursts[cursor];
    cursor = (cursor + 1) % bursts.length;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.color = color;
    slot.size = size;
    slot.start = time;
  }
  return {
    bursts,
    update(
      p: Player,
      id: string,
      duration: number,
      reset: boolean,
      reduced: boolean,
    ) {
      const time = p.seconds;
      const fresh = reset || time < lastTime || weapon !== id;
      if (fresh) {
        weapon = id;
        lastShot = 0;
        health = p.health;
        fired = hurt = -Infinity;
        cursor = 0;
        defeated.clear();
      }
      if (fresh || reduced) for (const b of bursts) b.start = -Infinity;
      const dt = fresh ? 0 : time - lastTime;
      lastTime = time;
      if (p.health < health) hurt = time;
      health = p.health;
      for (const key of defeated)
        if (!p.enemies.some((e) => e.id === key && !e.health))
          defeated.delete(key);
      for (const e of p.enemies)
        if (!e.health && !defeated.has(e.id)) {
          defeated.add(e.id);
          if (!reduced)
            emit(
              e.x,
              0.32,
              e.z,
              0xffbb58,
              e.archetype === "warden" || e.archetype === "overlord"
                ? 2.3
                : 1.15,
              time,
            );
        }
      for (const shot of p.combat.feedback) {
        if (shot.id <= lastShot) continue;
        lastShot = shot.id;
        if (!reduced) {
          fired = time;
          for (const hit of shot.impacts)
            if (hit.kind !== "miss")
              emit(
                hit.endX,
                0.68,
                hit.endZ,
                hit.kind === "cover" ? 0xffdd88 : 0xff7148,
                0.72,
                time,
              );
        }
      }
      const loading = p.combat.reload > 0;
      if (reduced || loading) fired = -Infinity;
      const power =
        id === "scattergun"
          ? 1.5
          : id === "rapid-carbine"
            ? 0.55
            : id === "pulse-launcher"
              ? 1.15
              : 0.84;
      const kick = power * Math.max(0, 1 - (time - fired) / 0.155) ** 2;
      const reload = loading
        ? reduced
          ? 0.48
          : Math.sin((Math.PI * p.combat.reload) / duration)
        : 0;
      const flash = time - fired < 0.155 && p.combat.feedback.length > 0;
      return { dt, kick, reload, flash, damage: time - hurt < 0.22 };
    },
  };
}

export function createDetails(
  scene: Scene,
  unit: BoxGeometry,
  resources: Resources,
  capacity: number,
) {
  const disk = new CircleGeometry(1, 12);
  resources.push(disk);
  const shade = new MeshBasicMaterial({
    color: 0x10171a,
    transparent: true,
    opacity: 0.39,
    depthWrite: false,
  });
  resources.push(shade);
  const glow = new MeshBasicMaterial();
  resources.push(glow);
  const shadows = new InstancedMesh(disk, shade, capacity + 1);
  resources.push(shadows);
  const effects = new InstancedMesh(
    unit,
    glow,
    projectileCapacity + burstCapacity * 5 + capacity + 4,
  );
  resources.push(effects);
  // Allocate instance colors before the renderer prepares the shader variants.
  effects.setColorAt(0, new Color());
  shadows.name = "contact-shadows";
  effects.name = "combat-effects";
  shadows.frustumCulled = effects.frustumCulled = false;
  scene.add(shadows, effects);
  const pose = new Object3D(),
    color = new Color();
  function shadow(x: number, z: number, r: number) {
    pose.position.set(x + 0.12 * r, 0.014, z + 0.19 * r);
    pose.rotation.set(-Math.PI / 2, 0, -0.6);
    pose.scale.set(r * 1.22, r * 0.87, 1);
    pose.updateMatrix();
    shadows.setMatrixAt(shadows.count++, pose.matrix);
  }
  function mark(
    x: number,
    y: number,
    z: number,
    width: number,
    length: number,
    angle: number,
    tint: number,
  ) {
    pose.position.set(x, y, z);
    pose.rotation.set(0, angle, 0);
    pose.scale.set(width, width, length);
    pose.updateMatrix();
    effects.setColorAt(effects.count, color.setHex(tint));
    effects.setMatrixAt(effects.count++, pose.matrix);
  }
  return {
    draw(
      p: Player,
      state: ReturnType<ReturnType<typeof createFeedback>["update"]>,
      bursts: ReturnType<typeof createFeedback>["bursts"],
      heights: ReadonlyMap<number, number>,
      reduced: boolean,
    ) {
      shadows.count = effects.count = 0;
      shadow(p.x, p.z, 0.42);
      for (const e of p.enemies)
        if (e.health) {
          shadow(e.x, e.z, e.radius);
          if (e.archetype === "overlord" && e.mode === "windup")
            mark(
              e.x + Math.sin(e.facing) * 0.8,
              1.04,
              e.z + Math.cos(e.facing) * 0.8,
              0.17,
              0.14,
              e.facing,
              0xffbc43,
            );
        }
      if (state.damage)
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          mark(
            p.x + Math.sin(a) * 0.56,
            0.075,
            p.z + Math.cos(a) * 0.56,
            0.075,
            0.53,
            a + Math.PI / 2,
            0xff5745,
          );
        }
      if (!reduced) {
        for (const bolt of p.projectiles) {
          const length = Math.min(0.75, bolt.speed * 0.045);
          const d = 0.16 + length / 2;
          mark(
            bolt.x - bolt.dx * d,
            heights.get(bolt.id) ?? 0.65,
            bolt.z - bolt.dz * d,
            0.048,
            length,
            Math.atan2(bolt.dx, bolt.dz),
            bolt.owner === "player" ? 0x63dcff : 0xd484ff,
          );
        }
        for (const b of bursts) {
          const t = (p.seconds - b.start) / (0.22 * b.size);
          if (t < 0 || t >= 1) continue;
          for (let i = 0; i < 5; i++) {
            const a = i * 2.513 + b.x,
              d = (0.06 + t * 0.54) * b.size;
            mark(
              b.x + Math.sin(a) * d,
              b.y + 4 * t * (1 - t) * 0.22 * b.size,
              b.z + Math.cos(a) * d,
              0.046 * (1 - t),
              0.19 * (1 - t) * b.size,
              a,
              b.color,
            );
          }
        }
      }
      shadows.instanceMatrix.needsUpdate =
        effects.instanceMatrix.needsUpdate = true;
      if (effects.instanceColor) effects.instanceColor.needsUpdate = true;
      effects.visible = effects.count > 0;
    },
  };
}

// The orthographic camera always looks down the (-1, -1, -1) diagonal.
// Intersect the anchor-to-camera ray with each approved solid footprint.
export function behindCover(
  solids: RunConfiguration["map"]["solids"],
  x: number,
  y: number,
  z: number,
) {
  for (const s of solids) {
    const dx = s.x - x,
      dz = s.z - z;
    const enter = Math.max(0, dx - s.width / 2, dz - s.depth / 2);
    const exit = Math.min(s.height - y, dx + s.width / 2, dz + s.depth / 2);
    if (enter < exit) return true;
  }
  return false;
}

export function createMarkers(
  scene: Scene,
  unit: BoxGeometry,
  resources: Resources,
  config: RunConfiguration,
  facing: Quaternion,
) {
  const paint = new MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  resources.push(paint);
  const markers = new InstancedMesh(
    unit,
    paint,
    2 * (config.pickupCapacity + config.enemyCapacity + 1),
  );
  resources.push(markers);
  markers.name = "cover-markers";
  markers.frustumCulled = false;
  markers.renderOrder = 2;
  const pose = new Object3D(),
    color = new Color();
  markers.setColorAt(0, color);
  scene.add(markers);
  const solids = config.map.solids;
  function stroke(
    x: number,
    y: number,
    z: number,
    angle: number,
    offset: number,
    tint: number,
  ) {
    pose.position.set(x, y, z);
    pose.quaternion.copy(facing);
    pose.translateX(offset);
    pose.rotateZ(angle);
    pose.scale.set(0.27, 0.067, 0.01);
    pose.updateMatrix();
    markers.setColorAt(markers.count, color.setHex(tint));
    markers.setMatrixAt(markers.count++, pose.matrix);
  }
  function chevron(x: number, y: number, z: number, tint: number) {
    stroke(x, y, z, -0.6, -0.1, tint);
    stroke(x, y, z, 0.6, 0.1, tint);
  }
  return (p: Player) => {
    markers.count = 0;
    if (behindCover(solids, p.x, 0.76, p.z)) {
      stroke(p.x, 1.32, p.z, 0.6, -0.1, 0xfff5dc);
      stroke(p.x, 1.32, p.z, -0.6, 0.1, 0xfff5dc);
    }
    for (const e of p.enemies) {
      if (!e.health) continue;
      const close =
        e.archetype === "rusher" && Math.hypot(e.x - p.x, e.z - p.z) < 1.6;
      if (close || behindCover(solids, e.x, 0.62, e.z))
        chevron(e.x, 1.32, e.z, close ? 0xffcc64 : 0xff9076);
    }
    for (const item of p.run.pickups) {
      if (!behindCover(solids, item.x, 0.32, item.z)) continue;
      stroke(item.x, 0.32, item.z, 0, 0, 0x61ffd0);
      stroke(item.x, 0.32, item.z, Math.PI / 2, 0, 0x61ffd0);
    }
    markers.visible = markers.count > 0;
    if (markers.visible) {
      markers.instanceMatrix.needsUpdate = true;
      markers.instanceColor!.needsUpdate = true;
    }
  };
}
