import {
  Mesh,
  OrthographicCamera,
  Scene,
  type BufferGeometry,
  type MeshStandardMaterial,
} from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createDevelopmentScene } from "../../src/rendering/developmentScene";
import {
  createSceneRenderer,
  qualityPresets,
} from "../../src/rendering/sceneRenderer";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";

const openRenderer = vi.hoisted(() => vi.fn());
const acquireContext = vi.fn();
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  WebGLRenderer: class {
    constructor(options: unknown) {
      return openRenderer(options);
    }
  },
}));

class Element extends EventTarget {
  dataset: Record<string, string> = {};
  clientWidth = 1280;
  clientHeight = 800;
  textContent = "";
  setAttribute = vi.fn();
  append = vi.fn();
  remove = vi.fn();
  getContext = acquireContext;
  classList = { contains: () => false };
  getBoundingClientRect() {
    return { width: this.clientWidth, height: this.clientHeight };
  }
}

function fakeRenderer(antialias = true) {
  const limits = new Int32Array([4096, 4096]);
  const loseContext = vi.fn();
  const context = {
    MAX_VIEWPORT_DIMS: 1,
    MAX_RENDERBUFFER_SIZE: 2,
    getParameter: (key: number) => (key === 1 ? limits : 4096),
    getContextAttributes: () => ({ antialias }),
    getExtension: () => ({ loseContext }),
    isContextLost: vi.fn(() => false),
  };
  return {
    limits,
    loseContext,
    capabilities: { maxCubemapSize: 4096 },
    getContext: () => context,
    compile: vi.fn<(scene: Scene, camera: OrthographicCamera) => void>(),
    setDrawingBufferSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  };
}

const events = { resized: vi.fn(), context: vi.fn(), error: vi.fn() };
let host: Element;
let browser: EventTarget & {
  devicePixelRatio: number;
  matchMedia: ReturnType<typeof vi.fn<() => EventTarget>>;
};
let renderer: ReturnType<typeof fakeRenderer>;
const observe = vi.fn(),
  disconnect = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  host = new Element();
  browser = Object.assign(new EventTarget(), {
    devicePixelRatio: 1,
    matchMedia: vi.fn(() => new EventTarget()),
  });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", { createElement: () => new Element() });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = observe;
      disconnect = disconnect;
    },
  );
  renderer = fakeRenderer();
  acquireContext.mockReset().mockImplementation(() => renderer.getContext());
  openRenderer.mockReset().mockReturnValue(renderer);
});

afterEach(() => vi.unstubAllGlobals());

const element = () => host as unknown as HTMLElement;
function createOutput() {
  const camera = new OrthographicCamera();
  return {
    camera,
    output: createSceneRenderer(
      element(),
      "Arena",
      new Scene(),
      camera,
      1.5,
      events,
    ),
  };
}

it("sizes in CSS pixels, handles DPR-only changes and obeys WebGL limits", () => {
  const { output, camera } = createOutput();
  output.mount();
  expect(output.projectionReady).toBe(false);
  expect(renderer.compile).toHaveBeenCalledOnce();
  expect(host.append).toHaveBeenCalledExactlyOnceWith(output.canvas);
  expect(observe).toHaveBeenCalledExactlyOnceWith(host);
  expect(output.resize()).toBe(true);
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(1280, 800, 1);
  expect(camera.right).toBe(12);
  expect(camera.top).toBe(7.5);
  browser.devicePixelRatio = 2;
  browser.matchMedia.mock.results[0].value.dispatchEvent(new Event("change"));
  expect(events.resized).toHaveBeenCalledOnce();
  output.resize();
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(1280, 800, 2);
  expect(camera.right).toBe(12);
  host.clientWidth = 4096;
  host.clientHeight = 1024;
  browser.dispatchEvent(new Event("resize"));
  output.resize();
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(4096, 1024, 1);
  expect(camera.right).toBe(30);
  host.clientWidth = 0;
  browser.dispatchEvent(new Event("resize"));
  expect(output.resize()).toBe(false);
  expect(renderer.setDrawingBufferSize).toHaveBeenCalledTimes(3);
  output.dispose();
  browser.dispatchEvent(new Event("resize"));
  browser.matchMedia.mock.results
    .at(-1)!
    .value.dispatchEvent(new Event("change"));
  expect(disconnect).toHaveBeenCalledOnce();
  expect(events.resized).toHaveBeenCalledTimes(3);
  expect(output.resize()).toBe(false);
});

it("invalidates allocations on context loss and restores the same canvas at the current size", () => {
  const { output } = createOutput();
  const dispose = vi.fn();
  output.resources.push({ dispose });
  output.mount();
  output.resize();
  const lost = new Event("webglcontextlost", { cancelable: true });
  output.canvas.dispatchEvent(lost);
  output.canvas.dispatchEvent(lost);
  expect(lost.defaultPrevented).toBe(true);
  expect(output.resize()).toBe(false);
  expect(dispose).toHaveBeenCalledOnce();
  expect(events.context.mock.calls).toEqual([[false]]);
  host.clientWidth = 640;
  browser.devicePixelRatio = 2;
  output.canvas.dispatchEvent(new Event("webglcontextrestored"));
  output.resize();
  expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(640, 800, 2);
  expect(events.context.mock.calls).toEqual([[false], [true]]);
  expect(renderer.compile).toHaveBeenCalledTimes(2);
  output.dispose();
  output.dispose();
  output.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(dispose).toHaveBeenCalledTimes(2);
  expect(renderer.dispose).toHaveBeenCalledOnce();
  expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
  expect(output.resources).toHaveLength(0);
});

it("disposes a lost scene without invalidating the same allocations again", () => {
  const { output } = createOutput();
  const dispose = vi.fn();
  output.resources.push({ dispose });
  output.mount();
  output.canvas.dispatchEvent(new Event("webglcontextlost"));
  renderer.getContext().isContextLost.mockReturnValue(true);
  output.dispose();
  output.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(dispose).toHaveBeenCalledOnce();
  expect(renderer.forceContextLoss).not.toHaveBeenCalled();
  expect(renderer.compile).toHaveBeenCalledOnce();
});

it("prepares presentation after lighting and releases it before lighting", () => {
  const { output } = createOutput();
  const order: string[] = [];
  const lighting = {
    prepare: () => order.push("prepare lighting"),
    release: () => order.push("release lighting"),
  };
  const presentation = {
    prepare: () => order.push("prepare presentation"),
    release: () => order.push("release presentation"),
  };
  output.mount(lighting, presentation);
  output.canvas.dispatchEvent(new Event("webglcontextlost"));
  output.canvas.dispatchEvent(new Event("webglcontextrestored"));
  output.dispose();
  expect(order).toEqual([
    "prepare lighting",
    "prepare presentation",
    "release presentation",
    "release lighting",
    "prepare lighting",
    "prepare presentation",
    "release presentation",
    "release lighting",
  ]);
});

it("releases partial presentation setup and continues drawing directly", () => {
  const { output } = createOutput();
  const error = new Error("Presentation setup failed");
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  const presentation = {
    prepare: () => {
      throw error;
    },
    release: vi.fn(),
  };
  try {
    output.mount(undefined, presentation);
    expect(presentation.release).toHaveBeenCalledOnce();
    expect(warning).toHaveBeenCalledWith(
      "DeadZone is using direct presentation",
      error,
    );
    expect(output.resize()).toBe(true);
    output.render();
    expect(renderer.render).toHaveBeenCalledOnce();
    expect(events.error).not.toHaveBeenCalled();
  } finally {
    output.dispose();
    warning.mockRestore();
  }
  expect(presentation.release).toHaveBeenCalledOnce();
});

it("reports a failed restoration without marking the scene available", () => {
  const next = createOutput().output;
  next.mount();
  next.canvas.dispatchEvent(new Event("webglcontextlost"));
  const failure = new Error("Program could not recover");
  renderer.compile.mockImplementationOnce(() => {
    throw failure;
  });
  next.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(events.error).toHaveBeenCalledExactlyOnceWith(failure);
  expect(events.context.mock.calls).toEqual([[false]]);
  expect(next.available).toBe(false);
  next.dispose();
  expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
});

it.each([false, true])(
  "uses Low sizing when antialiasing is unavailable (creation rejected: %s)",
  (rejected) => {
    browser.devicePixelRatio = 2;
    renderer = fakeRenderer(false);
    openRenderer.mockReturnValue(renderer);
    if (rejected)
      openRenderer.mockImplementationOnce(() => {
        throw new Error("Selected context unavailable");
      });
    const { output } = createOutput();
    output.mount();
    expect(
      openRenderer.mock.calls.map(([options]) => options.antialias),
    ).toEqual(rejected ? [true, false] : [true]);
    expect(host.append).toHaveBeenCalledExactlyOnceWith(output.canvas);
    expect(output.resize()).toBe(true);
    expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(
      1280,
      800,
      1,
    );
    output.dispose();
  },
);

it("leaves no mounted canvas or observer if WebGL 2 cannot initialize", () => {
  openRenderer.mockImplementation(() => {
    throw new Error("Unavailable");
  });
  expect(createOutput).toThrow("WebGL 2 is unavailable");
  expect(openRenderer).toHaveBeenCalledTimes(2);
  expect(renderer.loseContext).toHaveBeenCalledTimes(2);
  expect(host.append).not.toHaveBeenCalled();
  expect(observe).not.toHaveBeenCalled();
});

it("requests only explicit context attributes and owns only the supported fallback context", () => {
  acquireContext.mockReturnValueOnce(null);
  const output = createOutput().output;
  output.mount();
  expect(acquireContext.mock.calls).toEqual([
    ["webgl2", { antialias: true }],
    ["webgl2", { antialias: false }],
  ]);
  expect(openRenderer).toHaveBeenCalledOnce();
  expect(openRenderer.mock.calls[0][0].context).toBe(renderer.getContext());
  output.dispose();
});

it.each([
  ["low", 1, false],
  ["balanced", 1.25, true],
  ["enhanced", 1.5, true],
] as const)(
  "bounds %s buffers without altering the CSS projection",
  (quality, ratio, advanced) => {
    browser.devicePixelRatio = 2;
    const camera = new OrthographicCamera();
    const preset = qualityPresets[quality];
    const output = createSceneRenderer(
      element(),
      "Arena",
      new Scene(),
      camera,
      1.5,
      events,
      preset,
    );
    const prepare = vi.fn();
    output.mount(undefined, { prepare, release: vi.fn() });
    expect(output.quality).toBe(quality);
    expect(openRenderer.mock.calls[0][0].antialias).toBe(advanced);
    expect(prepare).toHaveBeenCalledExactlyOnceWith(renderer, advanced, 4096);
    expect(output.resize()).toBe(true);
    expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(
      1280,
      800,
      ratio,
    );
    expect(camera.right).toBe(12);
    host.clientWidth = 2560;
    host.clientHeight = 1600;
    browser.dispatchEvent(new Event("resize"));
    output.resize();
    const scale = Math.sqrt(preset.maxPixels / (2560 * 1600));
    expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(
      2560,
      1600,
      scale,
    );
    expect(camera.right).toBe(12);
    output.dispose();
  },
);

it("falls back to Low on inadequate GPU limits and restores the requested tier when available", () => {
  renderer.capabilities.maxCubemapSize = 16;
  const out = createSceneRenderer(
    element(),
    "Arena",
    new Scene(),
    new OrthographicCamera(),
    1.5,
    events,
    qualityPresets.enhanced,
  );
  const prepare = vi.fn();
  out.mount(undefined, { prepare, release: vi.fn() });
  expect(out.quality).toBe("low");
  expect(out.canvas.dataset.graphicsQuality).toBe("low");
  expect(prepare).toHaveBeenLastCalledWith(renderer, false, 4096);
  out.canvas.dispatchEvent(new Event("webglcontextlost"));
  renderer.capabilities.maxCubemapSize = 4096;
  out.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(out.quality).toBe("enhanced");
  expect(out.canvas.dataset.graphicsQuality).toBe("enhanced");
  expect(prepare).toHaveBeenLastCalledWith(renderer, true, 4096);
  out.dispose();
});

it("cleans up a partial scene if initial preparation fails", () => {
  const error = new Error("Shader preparation failed");
  renderer.compile.mockImplementationOnce(() => {
    throw error;
  });
  expect(() => createDevelopmentScene(element(), events)).toThrow(error);
  expect(host.append).not.toHaveBeenCalled();
  expect(renderer.dispose).toHaveBeenCalledOnce();
  expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
});

it("separates environment paint and keeps the same scene, projection and pools on run reset", () => {
  const view = createDevelopmentScene(element(), events);
  const [scene] = renderer.compile.mock.calls[0];
  const solid = scene.getObjectByName("sorting-rail")!.children[0] as Mesh;
  const weapon = scene.getObjectByName("weapon-socket")!.children[0] as Mesh;
  expect(solid.material).not.toBe(weapon.material);
  expect(solid.material).toMatchObject({ vertexColors: true, roughness: 0.86 });
  expect(weapon.material).toMatchObject({
    vertexColors: true,
    roughness: 0.86,
  });
  const sim = new PlayerWorldSimulation(1 / 60);
  const pointer = { inside: true, x: 720, y: 373 };
  view.draw(sim.player, 0, true);
  const aim = view.aim(pointer);
  expect(aim).toBeDefined();
  browser.devicePixelRatio = 2;
  sim.reset();
  view.draw(sim.player, 0, true);
  expect(view.aim(pointer)).toEqual(aim);
  expect(renderer.render.mock.calls[0]).toEqual(renderer.render.mock.calls[1]);
  expect(renderer.compile).toHaveBeenCalledOnce();
  expect(openRenderer).toHaveBeenCalledOnce();
  view.dispose();
  expect(view.aim(pointer)).toBeUndefined();
});

it("reuses receiving-bay textures across reset and restoration and releases each allocation once per context", () => {
  const view = createDevelopmentScene(element(), events);
  const [scene] = renderer.compile.mock.calls[0];
  const bay = scene.getObjectByName("receiving")!.children[0] as Mesh<
    BufferGeometry,
    MeshStandardMaterial
  >;
  const material = bay.material;
  const textures = new Set([
    material.map!,
    material.roughnessMap!,
    material.bumpMap!,
    material.emissiveMap!,
  ]);
  expect(textures.size).toBe(4);
  const disposals = [...textures, material].map((resource) => {
    const disposed = vi.fn();
    resource.addEventListener("dispose", disposed);
    return disposed;
  });
  const sim = new PlayerWorldSimulation(1 / 60);
  view.draw(sim.player, 0, true);
  sim.reset();
  view.draw(sim.player, 0, true);
  disposals.forEach((dispose) => expect(dispose).not.toHaveBeenCalled());
  view.canvas.dispatchEvent(new Event("webglcontextlost"));
  disposals.forEach((dispose) => expect(dispose).toHaveBeenCalledOnce());
  view.canvas.dispatchEvent(new Event("webglcontextrestored"));
  view.draw(sim.player, 0, false);
  expect(bay.material).toBe(material);
  expect(
    new Set([
      material.map!,
      material.roughnessMap!,
      material.bumpMap!,
      material.emissiveMap!,
    ]),
  ).toEqual(textures);
  view.dispose();
  view.dispose();
  disposals.forEach((dispose) => expect(dispose).toHaveBeenCalledTimes(2));
});
