import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  CylinderGeometry,
  Group,
  Raycaster,
  Plane,
  Vector2,
  Vector3,
  Scene,
  WebGLRenderer,
} from "three";
import {
  mvpRun,
  pursuer,
  type RunConfiguration,
} from "../content/runConfiguration";
import type { Player } from "../simulation/playerWorldSimulation";
import { cameraBounds, pixelRatio } from "./viewport";

export function createDevelopmentScene(
  host: HTMLElement,
  events: {
    resized(): void;
    context(available: boolean): void;
  },
  configuration: RunConfiguration = mvpRun,
) {
  const map = configuration.map;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", map.name + " arena and player");
  canvas.setAttribute("role", "img");
  const message = document.createElement("p");
  message.setAttribute("role", "alert");

  const scene = new Scene();
  scene.background = new Color(0x202328);
  const camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 60);
  camera.position.set(10, 10, 10);
  camera.lookAt(0, 0, 0);

  let renderer: WebGLRenderer | undefined;
  let observer: ResizeObserver | undefined;
  const enemyBodies: Mesh[] = [];
  const slots = new Map<string, Mesh>();
  const pickupBodies: Mesh[] = [];
  let tracer: Mesh, impact: Mesh, muzzle: Mesh;
  const actor = new Group();
  const ray = new Raycaster(),
    ground = new Plane(new Vector3(0, 1, 0), 0),
    hit = new Vector3(),
    ndc = new Vector2();
  let centerX = 0,
    centerZ = 0;
  function aim(pointer?: { inside: boolean; x: number; y: number }) {
    if (!pointer?.inside || lost || disposed || !lastWidth) return;
    const bounds = canvas.getBoundingClientRect();
    if (
      !bounds.width ||
      !bounds.height ||
      ![pointer.x, pointer.y].every(Number.isFinite)
    )
      return;
    ndc.set(
      (2 * pointer.x) / bounds.width - 1,
      1 - (2 * pointer.y) / bounds.height,
    );
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(ground, hit)) return { x: hit.x, z: hit.z };
  }
  const resources: Array<{ dispose(): void }> = [];
  let disposed = false;
  let lost = false;
  let needsResize = true;
  let lastRatio = 0;
  let lastWidth = 0;
  let lastHeight = 0;

  function resized() {
    if (disposed) return;
    needsResize = true;
    if (!lost) events.resized();
  }

  function contextLost() {
    if (disposed) return;
    lost = true;
    // Detach Three.js disposal listeners for the lost context before it rebuilds
    // its GPU caches. The same CPU geometry and materials can then be uploaded again.
    for (const resource of resources) resource.dispose();
    message.textContent =
      "Graphics context lost. Waiting for WebGL to recover. Reload if this persists.";
    host.append(message);
    events.context(false);
  }

  function contextRestored() {
    if (disposed) return;
    lost = false;
    if (lastWidth && lastHeight)
      renderer?.setViewport(0, 0, lastWidth, lastHeight);
    needsResize = true;
    message.remove();
    events.context(true);
  }

  function draw(player: Player, elapsed: number, reset: boolean) {
    if (disposed || lost || !renderer) return;
    const ratio = pixelRatio(window.devicePixelRatio);
    if (needsResize || ratio !== lastRatio) {
      const { clientWidth: width, clientHeight: height } = host;
      const bounds = cameraBounds(width, height);
      if (!bounds) return;
      if (width !== lastWidth || height !== lastHeight || ratio !== lastRatio) {
        Object.assign(camera, bounds);
        camera.updateProjectionMatrix();
        renderer.setDrawingBufferSize(width, height, ratio);
        lastWidth = width;
        lastHeight = height;
        lastRatio = ratio;
      }
      needsResize = false;
    }
    const { shot, flash } = player.combat;
    for (const [id, body] of slots) {
      if (!player.enemies.some((e) => e.id === id)) {
        body.visible = false;
        slots.delete(id);
      }
    }
    player.enemies.forEach((enemy) => {
      let body = slots.get(enemy.id);
      if (!body) {
        body = enemyBodies.find((mesh) => !mesh.visible)!;
        slots.set(enemy.id, body);
      }
      body.visible = true;
      body.scale.x = body.scale.z = enemy.radius / pursuer.radius;
      body.scale.y = enemy.health > 0 ? 1 : 0.14;
      body.position.set(enemy.x, body.scale.y * 0.55, enemy.z);
      body.rotation.y = enemy.facing;
      (body.material as MeshStandardMaterial).emissive.setHex(
        enemy.mode === "windup" ? 0xffaa28 : 0,
      );
    });
    pickupBodies.forEach((body, i) => {
      const pickup = player.run.pickups[i];
      body.visible = !!pickup;
      if (pickup) body.position.set(pickup.x, 0.32, pickup.z);
    });
    tracer.visible = impact.visible = muzzle.visible = !!shot && flash > 0;
    if (shot && flash > 0) {
      tracer.position.set(
        (shot.x + shot.endX) / 2,
        0.68,
        (shot.z + shot.endZ) / 2,
      );
      tracer.scale.set(
        0.035,
        0.035,
        Math.hypot(shot.endX - shot.x, shot.endZ - shot.z),
      );
      tracer.rotation.y = Math.atan2(shot.dx, shot.dz);
      impact.position.set(shot.endX, 0.68, shot.endZ);
      impact.visible = shot.kind !== "miss";
      muzzle.position.set(
        shot.x + shot.dx * 0.45,
        0.68,
        shot.z + shot.dz * 0.45,
      );
    }
    actor.position.set(player.x, 0, player.z);
    actor.rotation.y = player.facing;
    const alpha = reset ? 1 : -Math.expm1(-8 * elapsed);
    const limit = map.half - map.cameraInset;
    centerX += (Math.max(-limit, Math.min(limit, player.x)) - centerX) * alpha;
    centerZ += (Math.max(-limit, Math.min(limit, player.z)) - centerZ) * alpha;
    camera.position.set(centerX + 10, 10, centerZ + 10);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    const release = (action: () => void) => {
      try {
        action();
      } catch (error) {
        console.error("DeadZone scene cleanup failed", error);
      }
    };
    release(() => observer?.disconnect());
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", contextRestored);
    window.removeEventListener("resize", resized);
    for (const resource of resources) release(() => resource.dispose());
    release(() => renderer?.dispose());
    if (!lost) release(() => renderer?.forceContextLoss());
    canvas.remove();
    message.remove();
  }

  try {
    renderer = new WebGLRenderer({ canvas, antialias: true });
    const unit = new BoxGeometry(1, 1, 1);
    resources.push(unit);
    function material(color: number) {
      const m = new MeshStandardMaterial({ color, roughness: 0.86 });
      resources.push(m);
      return m;
    }
    const pavement = material(0x596765),
      stripe = material(0xd5ad58),
      steel = material(0x465963),
      timber = material(0xae7250),
      concrete = material(0x85928d);
    function block(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      m: MeshStandardMaterial,
      parent: Scene | Group | Mesh = scene,
    ) {
      const mesh = new Mesh(unit, m);
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }
    const size = map.half * 2;
    block(0, -0.15, 0, size, 0.3, size, pavement);
    for (const side of [-1, 1]) {
      block(side * (map.half + 0.1), 0.18, 0, 0.2, 0.36, size, stripe);
      block(0, 0.18, side * (map.half + 0.1), size, 0.36, 0.2, stripe);
    }
    for (let lane = -15; lane <= 15; lane += 5)
      for (const offset of [-2, 2])
        if (
          Math.abs(offset) + 0.04 <= map.half &&
          Math.abs(lane) + 0.75 <= map.half
        )
          block(offset, 0.006, lane, 0.08, 0.012, 1.5, stripe);
    for (const s of map.solids) {
      block(
        s.x,
        s.height / 2,
        s.z,
        s.width,
        s.height,
        s.depth,
        s.kind === "crate" ? timber : s.kind === "wall" ? concrete : steel,
      );
      for (const side of [-1, 1])
        block(
          s.x + side * s.width * 0.32,
          s.height + 0.012,
          s.z,
          0.12,
          0.024,
          s.depth,
          s.kind === "crate" ? steel : stripe,
        );
    }
    const body = new CylinderGeometry(0.29, 0.35, 0.78, 8),
      head = new CylinderGeometry(0.23, 0.24, 0.32, 8);
    resources.push(body, head);
    const torso = new Mesh(body, material(0x189995)),
      helmet = new Mesh(head, stripe);
    torso.position.y = 0.39;
    helmet.position.y = 0.94;
    actor.add(torso, helmet);
    block(0, 1.12, 0.15, 0.14, 0.05, 0.48, material(0xfaedc9), actor);
    block(0, 0.68, 0.38, 0.16, 0.15, 0.45, steel, actor);
    const drum = new CylinderGeometry(
      pursuer.radius * 0.65,
      pursuer.radius,
      1.1,
      6,
    );
    resources.push(drum);
    for (let i = 0; i < configuration.enemyCapacity; i++) {
      const enemyBody = new Mesh(drum, material(0xf06c53));
      block(0, 0.24, 0.23, 0.32, 0.09, 0.23, stripe, enemyBody);
      scene.add(enemyBody);
      enemyBody.visible = false;
      enemyBodies.push(enemyBody);
    }
    const supplyMaterial = material(0x41e9b7);
    for (let i = 0; i < configuration.pickupCapacity; i++)
      pickupBodies.push(block(0, 0, 0, 0.34, 0.48, 0.34, supplyMaterial));
    const bright = material(0xffdc84);
    bright.emissive.setHex(0xd88b21);
    tracer = block(0, 0, 0, 1, 1, 1, bright);
    impact = block(0, 0, 0, 0.19, 0.19, 0.19, bright);
    muzzle = block(0, 0, 0, 0.12, 0.12, 0.12, bright);
    tracer.visible = impact.visible = muzzle.visible = false;
    const sun = new DirectionalLight(0xfff4de, 2.5);
    sun.position.set(2, 6, 4);
    scene.add(actor, new AmbientLight(0xffffff, 0.85), sun);
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    host.append(canvas);
    observer = new ResizeObserver(resized);
    observer.observe(host);
    window.addEventListener("resize", resized);
  } catch (error) {
    dispose();
    throw error;
  }
  return { canvas, draw, aim, dispose };
}
