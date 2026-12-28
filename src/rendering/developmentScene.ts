import { createDetails, createFeedback, createMarkers } from "./presentation";
import { createEnemyPool } from "./assets/productionEnemies";
import { mountWeapon } from "./assets/productionWeapons";
import { buildEnvironment } from "./assets/industrialEnvironment";
import { buildOperator } from "./assets/referenceAssets";
import { projectileCapacity } from "../combat/projectiles";
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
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
  let enemies: ReturnType<typeof createEnemyPool>;
  let weaponAsset: ReturnType<typeof mountWeapon>,
    details: ReturnType<typeof createDetails>;
  let drawMarkers: ReturnType<typeof createMarkers>;
  const feedbackState = createFeedback(),
    heights = new Map<number, number>();
  const pickupBodies: Mesh[] = [];
  const rays: { tracer: Mesh; impact: Mesh }[] = [];
  const bolts: Mesh[] = [];
  const boltSlots = new Map<number, Mesh>();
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
    renderer?.compile(scene, camera);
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
    const reduced = host.classList.contains("reduce-motion");
    const motion = feedbackState.update(
      player,
      configuration.weapon.id,
      configuration.weapon.reload,
      reset,
      reduced,
    );
    enemies.update(player.enemies, reset, player.seconds, motion.dt, reduced);
    operator.pose(
      player.moving,
      player.sprinting,
      motion.dt,
      reset,
      player.seconds,
      motion.kick,
      motion.reload,
      reduced,
    );
    weaponAsset.mesh.position.z = -motion.kick * 0.065;
    if (spawnMarker) {
      const warning = player.run.warning;
      spawnMarker.visible = !!warning;
      if (warning) spawnMarker.position.set(warning.x, 0.035, warning.z);
    }
    if (shockMarker) shockMarker.visible = false;
    if (radialCue) radialCue.visible = false;
    player.enemies.forEach((enemy) => {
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
        impact.scale.setScalar(hit.kind === "target" ? 0.24 : 0.15);
        impact.visible = hit.kind !== "miss";
      }
    for (let i = rayIndex; i < rays.length; i++)
      rays[i].tracer.visible = rays[i].impact.visible = false;
    const shot = feedback.at(-1);
    const pitch = operator.weapon.rotation.x;
    const forward = weaponAsset.muzzle.position.z + weaponAsset.mesh.position.z;
    const up = weaponAsset.muzzle.position.y;
    const muzzleOffset =
      operator.weapon.position.z +
      forward * Math.cos(pitch) +
      up * Math.sin(pitch);
    const muzzleHeight =
      operator.weapon.position.y +
      up * Math.cos(pitch) -
      forward * Math.sin(pitch);
    muzzle.visible = motion.flash;
    if (shot) muzzle.rotation.y = Math.atan2(shot.dx, shot.dz);
    if (shot)
      muzzle.position.set(
        shot.x + shot.dx * muzzleOffset,
        muzzleHeight,
        shot.z + shot.dz * muzzleOffset,
      );
    for (const [id, mesh] of boltSlots) {
      if (reset || !player.projectiles.some((bolt) => bolt.id === id)) {
        mesh.visible = false;
        boltSlots.delete(id);
        heights.delete(id);
      }
    }
    for (const bolt of player.projectiles) {
      let mesh = boltSlots.get(bolt.id);
      if (!mesh) {
        mesh = bolts.find((candidate) => !candidate.visible);
        if (!mesh) break;
        boltSlots.set(bolt.id, mesh);
        const source = player.enemies.find((e) => e.id === bolt.source);
        heights.set(
          bolt.id,
          bolt.owner === "player"
            ? muzzleHeight
            : source?.archetype === "overlord"
              ? 1.04
              : 0.65,
        );
        mesh.visible = true;
        (mesh.material as MeshStandardMaterial).emissive.setHex(
          bolt.owner === "player" ? 0x71dfff : 0xba64ef,
        );
      }
      mesh.position.set(bolt.x, heights.get(bolt.id)!, bolt.z);
      mesh.rotation.y = Math.atan2(bolt.dx, bolt.dz);
    }
    actor.position.set(player.x, 0, player.z);
    actor.rotation.y = player.facing;
    drawMarkers(player);
    details.draw(player, motion, feedbackState.bursts, heights, reduced);
    const alpha =
      reset || (reduced && elapsed > 0) ? 1 : -Math.expm1(-8 * elapsed);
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
    const paint = material(0xffffff);
    paint.vertexColors = true;
    scene.add(buildEnvironment(map, paint, resources));
    operator = buildOperator(actor, paint, resources);
    weaponAsset = mountWeapon(
      configuration.weapon.id,
      operator.weapon,
      paint,
      resources,
    );
    drawMarkers = createMarkers(
      scene,
      unit,
      resources,
      configuration,
      camera.quaternion,
    );
    details = createDetails(
      scene,
      unit,
      resources,
      configuration.enemyCapacity,
    );
    const profiles = configuration.endless
      ? configuration.profiles
      : configuration.waves.flatMap((w) => w.schedule);
    const definitions = new Map(
      profiles.map(({ definition }) => [definition.id, definition.radius]),
    );
    definitions.set("pursuer", definitions.get("pursuer") ?? pursuer.radius);
    const shock = profiles.find((p) => p.definition.shockwave)?.definition
      .shockwave;
    if (definitions.has("overlord")) {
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
      definitions.has("charger") ||
      definitions.has("warden") ||
      definitions.has("overlord")
        ? material(0xffa829)
        : undefined;
    const warningPaint = material(0xffffff),
      activePaint = material(0xffffff);
    warningPaint.vertexColors = activePaint.vertexColors = true;
    warningPaint.emissive.setHex(0x80521a);
    activePaint.emissive.setHex(0x863620);
    const roster = new Group();
    scene.add(roster);
    enemies = createEnemyPool(
      configuration.enemyCapacity,
      definitions,
      { idle: paint, warning: warningPaint, active: activePaint },
      roster,
      resources,
      cueMaterial
        ? (parent) =>
            block(0, 0.045, 1.85, 0.1, 0.045, 3.7, cueMaterial, parent)
        : undefined,
    );
    const supplyMaterial = material(0x41e9b7);
    supplyMaterial.emissive.setHex(0x127a51);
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
    const profile = configuration.weapon.id;
    const width =
      profile === "scattergun"
        ? 0.32
        : profile === "rapid-carbine"
          ? 0.115
          : 0.17;
    const flash = profile === "pulse-launcher" ? material(0xb0faff) : bright;
    if (flash !== bright) flash.emissive.setHex(0x39dcff);
    muzzle = block(
      0,
      0,
      0,
      width,
      width,
      profile === "rapid-carbine"
        ? 0.42
        : profile === "starter-pistol"
          ? 0.21
          : 0.33,
      flash,
    );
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
    const cool = map.id === "pumping-station",
      depot = map.id === "freight-depot";
    const sun = new DirectionalLight(
      cool ? 0xe3f3ff : depot ? 0xfff2dd : 0xffe6bb,
      3.2,
    );
    sun.position.set(-3, 7, 5);
    scene.add(
      actor,
      new AmbientLight(cool ? 0xc4e1ff : depot ? 0xd1e2fa : 0xe6ecff, 1.08),
      sun,
    );
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    // Prepare hidden projectile and effect variants before the first shot.
    renderer.compile(scene, camera);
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
