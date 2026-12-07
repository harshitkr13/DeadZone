import { buildOperator, buildBay } from "./assets/referenceAssets";
import { projectileCapacity } from "../combat/projectiles";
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
  RingGeometry,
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
  const previewScale = configuration.waves.some((w) => w.warningTicks)
    ? 1.5
    : 1;
  function viewBounds(width: number, height: number) {
    const bounds = cameraBounds(width, height);
    if (!bounds) return null;
    return {
      left: bounds.left * previewScale,
      right: bounds.right * previewScale,
      top: bounds.top * previewScale,
      bottom: bounds.bottom * previewScale,
    };
  }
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
  const rays: { tracer: Mesh; impact: Mesh }[] = [];
  const bolts: Mesh[] = [];
  const boltSlots = new Map<number, Mesh>();
  const silhouettes = new Map<
    string,
    { geometry: BoxGeometry | CylinderGeometry; color: number; height: number }
  >();
  const chargeCues = new Map<Mesh, Mesh>();
  let spawnMarker: Mesh | undefined;
  let radialCue: Group | undefined;
  let shockMarker: Mesh | undefined;
  let muzzle: Mesh;
  let operator: ReturnType<typeof buildOperator>;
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
  function automaticAim(
    pointer: { inside: boolean; x: number; y: number },
    player: { x: number; z: number },
  ) {
    if (!pointer.inside || lost || disposed) return;
    const { width, height } = canvas.getBoundingClientRect();
    const region = viewBounds(width, height);
    if (!region) return;
    const horizontal =
      ((2 * pointer.x) / width - 1) * region.right * Math.SQRT1_2;
    const depth = ((2 * pointer.y) / height - 1) * region.top * Math.sqrt(1.5);
    const limit = map.half - map.cameraInset;
    return {
      x: Math.max(-limit, Math.min(limit, player.x)) + horizontal + depth,
      z: Math.max(-limit, Math.min(limit, player.z)) - horizontal + depth,
    };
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
      const bounds = viewBounds(width, height);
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
    const { feedback } = player.combat;
    for (const [id, body] of slots) {
      if (!player.enemies.some((e) => e.id === id)) {
        body.visible = false;
        slots.delete(id);
      }
    }
    if (spawnMarker) {
      const warning = player.run.warning;
      spawnMarker.visible = !!warning;
      if (warning) spawnMarker.position.set(warning.x, 0.035, warning.z);
    }
    if (shockMarker) shockMarker.visible = false;
    if (radialCue) radialCue.visible = false;
    player.enemies.forEach((enemy) => {
      let body = slots.get(enemy.id);
      if (!body) {
        body = enemyBodies.find((mesh) => !mesh.visible)!;
        slots.set(enemy.id, body);
      }
      const shape =
        silhouettes.get(enemy.archetype) ?? silhouettes.get("pursuer")!;
      body.geometry = shape.geometry;
      (body.material as MeshStandardMaterial).color.setHex(shape.color);
      const cue = chargeCues.get(body);
      if (cue)
        cue.visible =
          (enemy.archetype === "charger" ||
            enemy.attack === "charge" ||
            enemy.attack === "aimed") &&
          (enemy.mode === "windup" || enemy.mode === "dash");
      body.visible = true;
      body.scale.x = body.scale.z = enemy.radius / pursuer.radius;
      body.scale.y = (enemy.health > 0 ? 1 : 0.14) * shape.height;
      if (enemy.attack && enemy.mode === "recovery") body.scale.y *= 0.68;
      if (
        shockMarker &&
        enemy.mode === "windup" &&
        enemy.attack === "shockwave"
      ) {
        shockMarker.visible = true;
        shockMarker.position.set(enemy.x, 0.045, enemy.z);
      }
      if (radialCue && enemy.mode === "windup" && enemy.attack === "radial") {
        radialCue.visible = true;
        radialCue.position.set(enemy.x, 0.05, enemy.z);
        radialCue.rotation.y = enemy.facing;
      }
      body.position.set(enemy.x, body.scale.y * 0.55, enemy.z);
      body.rotation.y = enemy.facing;
      (body.material as MeshStandardMaterial).emissive.setHex(
        enemy.mode === "windup"
          ? 0xffaa28
          : enemy.mode === "dash"
            ? 0xff5522
            : 0,
      );
    });
    pickupBodies.forEach((body, i) => {
      const pickup = player.run.pickups[i];
      body.visible = !!pickup;
      if (pickup) body.position.set(pickup.x, 0.32, pickup.z);
    });
    let rayIndex = 0;
    for (const shot of feedback)
      for (const hit of shot.impacts) {
        const slot = rays[rayIndex++];
        if (!slot) break;
        const { tracer, impact } = slot;
        tracer.visible = true;
        tracer.position.set(
          (hit.x + hit.endX) / 2,
          0.68,
          (hit.z + hit.endZ) / 2,
        );
        tracer.scale.set(
          0.035,
          0.035,
          Math.hypot(hit.endX - hit.x, hit.endZ - hit.z),
        );
        tracer.rotation.y = Math.atan2(hit.dx, hit.dz);
        impact.position.set(hit.endX, 0.68, hit.endZ);
        impact.visible = hit.kind !== "miss";
      }
    for (let i = rayIndex; i < rays.length; i++)
      rays[i].tracer.visible = rays[i].impact.visible = false;
    const shot = feedback.at(-1);
    muzzle.visible = !!shot;
    if (shot)
      muzzle.position.set(
        shot.x + shot.dx * 0.45,
        0.68,
        shot.z + shot.dz * 0.45,
      );
    for (const [id, mesh] of boltSlots) {
      if (reset || !player.projectiles.some((bolt) => bolt.id === id)) {
        mesh.visible = false;
        boltSlots.delete(id);
      }
    }
    for (const bolt of player.projectiles) {
      let mesh = boltSlots.get(bolt.id);
      if (!mesh) {
        mesh = bolts.find((candidate) => !candidate.visible);
        if (!mesh) break;
        boltSlots.set(bolt.id, mesh);
        mesh.visible = true;
        (mesh.material as MeshStandardMaterial).emissive.setHex(
          bolt.owner === "player" ? 0x71dfff : 0xba64ef,
        );
      }
      mesh.position.set(bolt.x, 0.65, bolt.z);
      mesh.rotation.y = Math.atan2(bolt.dx, bolt.dz);
    }
    actor.position.set(player.x, 0, player.z);
    actor.rotation.y = player.facing;
    operator.pose(player.moving, player.sprinting, elapsed, reset);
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
    function ring(radius: number) {
      const geometry = new RingGeometry(radius - 0.12, radius, 40);
      resources.push(geometry);
      const mesh = new Mesh(geometry, material(0xffbf46));
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    }
    if (configuration.waves.some((w) => w.warningTicks))
      spawnMarker = ring(1.15);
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
    const paint = material(0xffffff);
    paint.vertexColors = true;
    for (const s of map.solids) {
      if (map.id === "salvage-yard" && s.id === "receiving") {
        scene.add(buildBay(s, paint, resources));
        continue;
      }
      block(
        s.x,
        s.height / 2,
        s.z,
        s.width,
        s.height,
        s.depth,
        s.kind === "crate" ? timber : s.kind === "wall" ? concrete : steel,
      );
      if (map.id === "pumping-station" && s.id.endsWith("tank")) {
        const geometry = new CylinderGeometry(
          s.width * 0.46,
          s.width * 0.46,
          0.7,
          16,
        );
        resources.push(geometry);
        const cap = new Mesh(geometry, steel);
        cap.position.set(s.x, s.height + 0.35, s.z);
        scene.add(cap);
      }
      if (map.id === "freight-depot" && s.kind === "wall")
        for (let z = -s.depth / 2 + 0.4; z < s.depth / 2; z += 0.9)
          block(s.x, s.height + 0.035, s.z + z, s.width, 0.07, 0.09, steel);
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
    operator = buildOperator(actor, paint, resources);
    const guns = {
      "rapid-carbine": [0.14, 0.13, 0.68],
      scattergun: [0.24, 0.16, 0.56],
      "pulse-launcher": [0.27, 0.25, 0.54],
    } as Record<string, [number, number, number]>;
    const gun = guns[configuration.weapon.id] ?? [0.16, 0.15, 0.45];
    block(0, 0, 0, ...gun, steel, operator.weapon);
    if (configuration.weapon.id === "scattergun")
      block(0, 0.04, 0.17, 0.28, 0.13, 0.27, concrete, operator.weapon);
    if (configuration.weapon.id === "pulse-launcher")
      block(
        0,
        0.06,
        0.24,
        0.22,
        0.12,
        0.18,
        material(0x63d7ff),
        operator.weapon,
      );
    const drum = new CylinderGeometry(
      pursuer.radius * 0.65,
      pursuer.radius,
      1.1,
      6,
    );
    resources.push(drum);
    silhouettes.set("pursuer", { geometry: drum, color: 0xf06c53, height: 1 });
    const profiles = configuration.endless
      ? configuration.profiles
      : configuration.waves.flatMap((w) => w.schedule);
    const addShape = (
      id: string,
      make: () => BoxGeometry | CylinderGeometry,
      color: number,
      height: number,
    ) => {
      if (!profiles.some((p) => p.definition.id === id)) return;
      const geometry = make();
      resources.push(geometry);
      silhouettes.set(id, { geometry, color, height });
    };
    addShape(
      "rusher",
      () => new CylinderGeometry(0.05, 0.4, 1.1, 4),
      0xe4c64f,
      0.75,
    );
    addShape("brute", () => new BoxGeometry(0.69, 1.1, 0.69), 0x875fce, 1.45);
    addShape(
      "spitter",
      () => new CylinderGeometry(0.37, 0.19, 1.1, 8),
      0x67b552,
      1.12,
    );
    addShape("charger", () => new BoxGeometry(0.48, 1.1, 0.72), 0xd34893, 0.92);
    addShape("warden", () => new BoxGeometry(0.8, 1.1, 0.65), 0xc99841, 1.75);
    addShape(
      "overlord",
      () => new CylinderGeometry(0.46, 0.16, 1.1, 5),
      0x55ace0,
      1.85,
    );
    const shock = profiles.find((p) => p.definition.shockwave)?.definition
      .shockwave;
    if (silhouettes.has("overlord")) {
      radialCue = new Group();
      const warningMaterial = material(0xffbf46);
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const spoke = block(
          1.7 * Math.sin(angle),
          0,
          1.7 * Math.cos(angle),
          0.12,
          0.04,
          1.4,
          warningMaterial,
          radialCue,
        );
        spoke.rotation.y = angle;
      }
      radialCue.visible = false;
      scene.add(radialCue);
    }
    if (shock) shockMarker = ring(shock.radius);
    const cueMaterial =
      silhouettes.has("charger") ||
      silhouettes.has("warden") ||
      silhouettes.has("overlord")
        ? material(0xffa829)
        : undefined;
    for (let i = 0; i < configuration.enemyCapacity; i++) {
      const enemyBody = new Mesh(drum, material(0xf06c53));
      block(0, 0.24, 0.23, 0.32, 0.09, 0.23, stripe, enemyBody);
      if (cueMaterial) {
        const cue = block(
          0,
          -0.47,
          1.85,
          0.1,
          0.045,
          3.7,
          cueMaterial,
          enemyBody,
        );
        cue.visible = false;
        chargeCues.set(enemyBody, cue);
      }
      scene.add(enemyBody);
      enemyBody.visible = false;
      enemyBodies.push(enemyBody);
    }
    const supplyMaterial = material(0x41e9b7);
    for (let i = 0; i < configuration.pickupCapacity; i++)
      pickupBodies.push(block(0, 0, 0, 0.34, 0.48, 0.34, supplyMaterial));
    const bright = material(0xffdc84);
    bright.emissive.setHex(0xd88b21);
    const feedbackCapacity =
      Math.min(
        5,
        Math.ceil(
          configuration.weapon.flashSeconds / configuration.weapon.cooldown,
        ) + 1,
      ) * (configuration.weapon.spread?.rays ?? 1);
    for (let i = 0; i < feedbackCapacity; i++) {
      const tracer = block(0, 0, 0, 1, 1, 1, bright);
      const impact = block(0, 0, 0, 0.19, 0.19, 0.19, bright);
      tracer.visible = impact.visible = false;
      rays.push({ tracer, impact });
    }
    muzzle = block(0, 0, 0, 0.12, 0.12, 0.12, bright);
    muzzle.visible = false;
    if (
      configuration.weapon.firing === "projectile" ||
      profiles.some((p) => p.definition.behavior === "ranged")
    ) {
      for (let i = 0; i < projectileCapacity; i++) {
        const mesh = block(0, 0, 0, 0.14, 0.14, 0.32, material(0x242b38));
        mesh.visible = false;
        bolts.push(mesh);
      }
    }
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
  return { canvas, draw, aim, automaticAim, dispose };
}
