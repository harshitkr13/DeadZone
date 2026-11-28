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

const mountedScenes = new WeakMap<HTMLElement, () => void>();

export function mountDevelopmentScene(host: HTMLElement) {
  mountedScenes.get(host)?.();
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "aria-label",
    "Isometric amber box on a slate ground plane",
  );
  canvas.setAttribute("role", "img");
  let renderer: WebGLRenderer | undefined;
  let observer: ResizeObserver | undefined;
  const resources: Array<{ dispose(): void }> = [];
  let disposed = false;
  const message = document.createElement("p");
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", contextRestored);
    window.removeEventListener("resize", draw);
    for (const resource of resources) resource.dispose();
    renderer?.dispose();
    canvas.remove();
    message.remove();
  }
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 60);
  function contextLost() {
    message.setAttribute("role", "alert");
    message.textContent =
      "Graphics context lost. Waiting for WebGL to recover. Reload if this persists.";
    host.append(message);
  }
  function contextRestored() {
    message.remove();
    draw();
  }
  function fail(error: unknown) {
    console.error("DeadZone rendering failed", error);
    dispose();
    message.setAttribute("role", "alert");
    message.textContent =
      "DeadZone could not render this scene. Check that WebGL 2 is available, then reload.";
    host.append(message);
  }
  function draw() {
    if (disposed || !renderer) return;
    try {
      const { clientWidth: width, clientHeight: height } = host;
      const bounds = cameraBounds(width, height);
      if (!bounds) return;
      Object.assign(camera, bounds);
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(
        width,
        height,
        pixelRatio(window.devicePixelRatio),
      );
      renderer.render(scene, camera);
    } catch (error) {
      fail(error);
    }
  }
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true });
    scene.background = new Color(0x202328);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);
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
    const box = new Mesh(boxGeometry, boxMaterial);
    box.position.y = 0.8;
    const sun = new DirectionalLight(0xfff4de, 2.5);
    sun.position.set(2, 6, 4);
    scene.add(floor, box, new AmbientLight(0xffffff, 0.85), sun);
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    host.append(canvas);
    observer = new ResizeObserver(draw);
    observer.observe(host);
    window.addEventListener("resize", draw);
    draw();
  } catch (error) {
    fail(error);
  }
  function unmount() {
    dispose();
    message.remove();
    if (mountedScenes.get(host) === unmount) mountedScenes.delete(host);
  }
  mountedScenes.set(host, unmount);
  return unmount;
}
