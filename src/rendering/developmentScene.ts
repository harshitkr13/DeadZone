import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from "three";
import { cameraBounds, pixelRatio } from "./viewport";

export function createDevelopmentScene(
  host: HTMLElement,
  events: {
    resized(): void;
    context(available: boolean): void;
  },
) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "aria-label",
    "Isometric amber box on a slate ground plane",
  );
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
  let box: Mesh | undefined;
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

  function draw(rotation: number) {
    if (disposed || lost || !renderer || !box) return;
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
    box.rotation.y = rotation;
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
    const floorGeometry = new PlaneGeometry(6, 6);
    resources.push(floorGeometry);
    const floorMaterial = new MeshStandardMaterial({ color: 0x64757a });
    resources.push(floorMaterial);
    const floor = new Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    const boxGeometry = new BoxGeometry(1.6, 1.6, 1.6);
    resources.push(boxGeometry);
    const boxMaterial = new MeshStandardMaterial({ color: 0xe4a04a });
    resources.push(boxMaterial);
    box = new Mesh(boxGeometry, boxMaterial);
    box.position.y = 0.8;
    const sun = new DirectionalLight(0xfff4de, 2.5);
    sun.position.set(2, 6, 4);
    scene.add(floor, box, new AmbientLight(0xffffff, 0.85), sun);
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
  return { canvas, draw, dispose };
}
