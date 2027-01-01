import { WebGLRenderer, type OrthographicCamera, type Scene } from "three";
import type { Resources } from "./assets/solidBatch";
import type { GraphicsQuality } from "./graphicsQuality";
import type { CinemaFeatures } from "./cinematicAtmosphere";
import { radianceSize, shadowSize } from "./industrialLighting";
import { cameraBounds, pixelRatio } from "./viewport";

interface GraphicsConfiguration {
  readonly quality?: GraphicsQuality;
  readonly antialias: boolean;
  readonly maxPixelRatio: number;
  readonly maxPixels?: number;
  readonly cinema?: CinemaFeatures;
}

export const qualityPresets = {
  low: {
    quality: "low",
    antialias: false,
    maxPixelRatio: 1,
    maxPixels: 1_050_000,
    cinema: { atmosphere: false, accents: false, fallbackFog: true },
  },
  balanced: {
    quality: "balanced",
    antialias: true,
    maxPixelRatio: 1.25,
    maxPixels: 1_600_000,
    cinema: { atmosphere: true, accents: false, fallbackFog: true },
  },
  enhanced: {
    quality: "enhanced",
    antialias: true,
    maxPixelRatio: 1.5,
    maxPixels: 2_350_000,
    cinema: { atmosphere: true, accents: true, fallbackFog: true },
  },
} as const satisfies Readonly<Record<GraphicsQuality, GraphicsConfiguration>>;

const directGraphics: GraphicsConfiguration = {
  antialias: true,
  maxPixelRatio: 2,
};
const lowGraphics: GraphicsConfiguration = {
  antialias: false,
  maxPixelRatio: 1,
};

export interface SceneRendererEvents {
  resized(): void;
  context(available: boolean): void;
  error(error: unknown): void;
}

export interface SceneContextResources {
  prepare(
    renderer: WebGLRenderer,
    allowAdvanced: boolean,
    maxDimension: number,
  ): void;
  release(renderer: WebGLRenderer): void;
}

function openRenderer(label: string, requested: GraphicsConfiguration) {
  function open(graphics: GraphicsConfiguration) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", label);
    canvas.setAttribute("role", "img");
    // Own the first acquisition. Three's diagnostic retry without attributes
    // can otherwise leave a live context on the rejected canvas.
    const context = canvas.getContext("webgl2", {
      antialias: graphics.antialias,
    });
    if (!context)
      throw new Error("The requested WebGL 2 context is unavailable");
    try {
      const renderer = new WebGLRenderer({
        canvas,
        context,
        antialias: graphics.antialias,
      });
      return { canvas, renderer, graphics };
    } catch (error) {
      context.getExtension("WEBGL_lose_context")?.loseContext();
      throw error;
    }
  }

  try {
    return open(requested);
  } catch (error) {
    if (!requested.antialias) throw error;
    try {
      return open(lowGraphics);
    } catch (fallbackError) {
      throw new AggregateError(
        [error, fallbackError],
        "WebGL 2 is unavailable",
      );
    }
  }
}

export function createSceneRenderer(
  host: HTMLElement,
  label: string,
  scene: Scene,
  camera: OrthographicCamera,
  viewScale: number,
  events: SceneRendererEvents,
  requested: GraphicsConfiguration = directGraphics,
) {
  const { canvas, renderer, graphics } = openRenderer(label, requested);
  const resources: Resources = [];
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  let observer: ResizeObserver | undefined;
  let resolution: MediaQueryList | undefined;
  let lost = false;
  let disposed = false;
  let resourcesLive = true;
  let maxWidth = 0;
  let maxHeight = 0;
  let effective = graphics;
  let needsResize = true;
  let width = 0;
  let height = 0;
  let bufferRatio = 0;
  let deviceRatio = 0;
  let lighting: SceneContextResources | undefined;
  let presentation: SceneContextResources | undefined;
  let presentationLive = false;

  function release(action: () => void) {
    try {
      action();
    } catch (error) {
      console.error("DeadZone scene cleanup failed", error);
    }
  }

  function releaseContext() {
    if (!resourcesLive) return;
    resourcesLive = false;
    releasePresentation();
    release(() => lighting?.release(renderer));
    // Drop the old context's Three.js listeners. CPU assets are reusable.
    for (const resource of resources) release(() => resource.dispose());
  }

  function releasePresentation() {
    if (!presentationLive) return;
    presentationLive = false;
    release(() => presentation?.release(renderer));
  }

  function prepareContext() {
    resourcesLive = true;
    const gl = renderer.getContext();
    const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    const renderbuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
    maxWidth = Math.min(viewport[0], renderbuffer);
    maxHeight = Math.min(viewport[1], renderbuffer);
    const maxDimension = Math.min(maxWidth, maxHeight);
    const antialias =
      graphics.antialias && gl.getContextAttributes()?.antialias === true;
    const advanced =
      antialias &&
      (!requested.quality ||
        (maxDimension >= shadowSize &&
          renderer.capabilities?.maxCubemapSize >= radianceSize));
    effective = advanced
      ? graphics
      : requested.quality
        ? qualityPresets.low
        : lowGraphics;
    if (effective.quality) canvas.dataset.graphicsQuality = effective.quality;
    needsResize = true;
    lighting?.prepare(renderer, advanced, maxDimension);
    if (presentation && (advanced || requested.quality)) {
      presentationLive = true;
      try {
        presentation.prepare(renderer, advanced, maxDimension);
      } catch (error) {
        releasePresentation();
        console.warn("DeadZone is using direct presentation", error);
      }
    }
    // Prepare hidden projectile and effect variants before the first shot.
    renderer.compile(scene, camera);
  }

  function resized() {
    if (disposed) return;
    needsResize = true;
    if (!lost) events.resized();
  }

  function watchResolution() {
    resolution?.removeEventListener("change", resolutionChanged);
    resolution = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    );
    resolution.addEventListener("change", resolutionChanged);
  }

  function resolutionChanged() {
    if (disposed) return;
    watchResolution();
    resized();
  }

  function contextLost(event: Event) {
    event.preventDefault();
    if (disposed || lost) return;
    lost = true;
    width = height = bufferRatio = 0;
    releaseContext();
    message.textContent =
      "Graphics context lost. Waiting for WebGL to recover. Reload if this persists.";
    host.append(message);
    events.context(false);
  }

  function contextRestored() {
    if (disposed || !lost) return;
    try {
      // Three.js restores its own caches first. Rebuild scene GPU state before redraw.
      prepareContext();
    } catch (error) {
      releaseContext();
      events.error(error);
      return;
    }
    lost = false;
    message.remove();
    events.context(true);
  }

  function resize() {
    if (disposed || lost) return false;
    const ratio = pixelRatio(window.devicePixelRatio, effective.maxPixelRatio);
    if (!needsResize && ratio === deviceRatio) return true;
    const { clientWidth: nextWidth, clientHeight: nextHeight } = host;
    const bounds = cameraBounds(nextWidth, nextHeight, viewScale);
    if (!bounds) return false;
    const scale = Math.min(
      ratio,
      maxWidth / nextWidth,
      maxHeight / nextHeight,
      Math.sqrt((effective.maxPixels ?? Infinity) / (nextWidth * nextHeight)),
    );
    if (scale * Math.min(nextWidth, nextHeight) < 1) return false;
    if (nextWidth !== width || nextHeight !== height || scale !== bufferRatio) {
      Object.assign(camera, bounds);
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(nextWidth, nextHeight, scale);
      width = nextWidth;
      height = nextHeight;
      bufferRatio = scale;
    }
    deviceRatio = ratio;
    needsResize = false;
    return true;
  }

  return {
    canvas,
    resources,
    get available() {
      return !disposed && !lost;
    },
    get projectionReady() {
      return !disposed && !lost && width > 0;
    },
    get quality() {
      return effective.quality;
    },
    mount(
      lightResources?: SceneContextResources,
      presentationResources?: SceneContextResources,
    ) {
      lighting = lightResources;
      presentation = presentationResources;
      prepareContext();
      canvas.addEventListener("webglcontextlost", contextLost);
      canvas.addEventListener("webglcontextrestored", contextRestored);
      host.append(canvas);
      observer = new ResizeObserver(resized);
      observer.observe(host);
      window.addEventListener("resize", resized);
      watchResolution();
    },
    resize,
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("resize", resized);
      resolution?.removeEventListener("change", resolutionChanged);
      release(() => observer?.disconnect());
      releaseContext();
      resources.length = 0;
      release(() => renderer.dispose());
      release(() => {
        if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      });
      canvas.remove();
      message.remove();
    },
  };
}
