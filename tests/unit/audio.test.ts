import { expect, it, vi, afterEach } from "vitest";
import { GameAudio } from "../../src/audio/audio";
import { Mixer, limits } from "../../src/audio/mixer";
import {
  audioDefaults,
  readAudio,
  saveAudio,
} from "../../src/audio/preferences";
import { RunSounds } from "../../src/audio/events";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { Combat } from "../../src/combat/combat";
import { Projectiles } from "../../src/combat/projectiles";
import { mvpRun } from "../../src/content/runConfiguration";
import { patches, rate, synth } from "../../src/audio/synthesis";
import { score, themes, type Theme } from "../../src/audio/score";

function mock() {
  vi.useFakeTimers();
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), { setInterval, clearInterval }),
  );
  vi.stubGlobal("document", new EventTarget());
  const gains: ReturnType<typeof vi.fn>[] = [];
  const nodes: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const ctx = {
    state: "running",
    currentTime: 0,
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createGain() {
      const setTargetAtTime = vi.fn();
      gains.push(setTargetAtTime);
      return { ...node(), gain: { value: 0, setTargetAtTime } };
    },
    createDynamicsCompressor() {
      return {
        ...node(),
        threshold: {},
        ratio: {},
        knee: {},
        attack: {},
        release: {},
      };
    },
    createBuffer(_: number, n: number) {
      const data = new Float32Array(n);
      return { getChannelData: () => data };
    },
    createBufferSource() {
      const source = {
        ...node(),
        start: vi.fn(),
        stop: vi.fn(),
        playbackRate: {},
      };
      nodes.push(source);
      return source;
    },
  };
  return { ctx, a: ctx as unknown as AudioContext, gains, nodes };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const base = new PlayerWorldSimulation(1 / 60).player;
it("keeps interface v1 and progression separate and validates each audio field", () => {
  const map = new Map([
    ["deadzone.interface.v1", '{"version":1,"largeHud":true}'],
    ["deadzone.progression", "ok"],
  ]);
  const access = () => ({
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
  expect(readAudio(access)).toEqual(audioDefaults);
  saveAudio(
    { ...audioDefaults, master: 101, music: -1, effects: 0, mute: true },
    access,
  );
  expect(readAudio(access)).toEqual({
    ...audioDefaults,
    effects: 0,
    mute: true,
  });
  expect(map.get("deadzone.progression")).toBe("ok");
  expect(map.size).toBe(3);
  map.set("deadzone.audio.v1", "{");
  expect(readAudio(access)).toEqual(audioDefaults);
  const denied = () => {
    throw Error("blocked");
  };
  expect(readAudio(denied)).toEqual(audioDefaults);
  expect(saveAudio(audioDefaults, denied)).toBe(false);
});
it("smooths mute without changing music and effects settings", () => {
  const { a, gains } = mock(),
    m = new Mixer(a);
  m.levels({ ...audioDefaults, mute: true });
  expect(gains[0]).toHaveBeenCalledWith(0, 0, 0.012);
  m.levels(audioDefaults);
  expect(gains[0]).toHaveBeenLastCalledWith(0.55, 0, 0.012);
  expect(gains[1]).toHaveBeenLastCalledWith(0.35, 0, 0.012);
  expect(gains[2]).toHaveBeenLastCalledWith(0.7, 0, 0.012);
  m.dispose();
});
it("rejects low priority overflow and replaces the oldest low voice for warnings", () => {
  const { a, nodes } = mock(),
    m = new Mixer(a);
  for (let i = 0; i < limits.effects; i++) expect(m.play("step", 1)).toBe(true);
  expect(m.play("step", 1)).toBe(false);
  expect(m.play("charge", 4)).toBe(true);
  expect(nodes[0].stop).toHaveBeenCalledOnce();
  m.dispose();
  expect(nodes.every((n) => n.stop.mock.calls.length === 1)).toBe(true);
});
it("keeps one scheduler and cancels every voice on pause, replacement and disposal", () => {
  const { a, nodes, ctx } = mock(),
    audio = new GameAudio(() => a);
  expect(nodes).toHaveLength(0);
  audio.activate();
  audio.run("scattergun", "freight-depot");
  for (let i = 0; i < 100; i++) {
    ctx.currentTime += 0.06;
    vi.advanceTimersByTime(60);
  }
  expect(vi.getTimerCount()).toBe(1);
  expect(
    nodes.filter((n) => !n.stop.mock.calls.length).length,
  ).toBeLessThanOrEqual(13);
  audio.pause(true);
  expect(vi.getTimerCount()).toBe(0);
  expect(nodes.every((n) => n.stop.mock.calls.length)).toBe(true);
  audio.pause(false);
  audio.menu();
  audio.dispose();
  expect(ctx.close).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});
it("contains unavailable APIs and rejected or late activation", async () => {
  const { ctx, a, nodes } = mock();
  const blocked = new GameAudio(() => {
    throw Error("denied");
  });
  blocked.activate();
  blocked.observe(base);
  blocked.dispose();
  ctx.state = "suspended";
  ctx.resume.mockRejectedValueOnce(Error("blocked"));
  const audio = new GameAudio(() => a);
  audio.activate();
  await vi.advanceTimersByTimeAsync(0);
  let finish = () => {};
  ctx.resume.mockImplementation(
    () =>
      new Promise<void>((r) => {
        finish = r;
      }),
  );
  audio.activate();
  audio.dispose();
  ctx.state = "running";
  finish();
  await vi.advanceTimersByTimeAsync(0);
  expect(ctx.resume).toHaveBeenCalledTimes(2);
  expect(nodes).toHaveLength(0);
});
it("consumes multiple accepted shots once and resets per run", () => {
  const play = vi.fn(),
    consumer = new RunSounds("starter-pistol", play);
  const sim = new PlayerWorldSimulation(1 / 60);
  const fire = { right: 0, forward: 0, sprint: false, fire: { x: 1, z: 1 } };
  sim.step(fire);
  const shot = sim.player.combat.shot!;
  const p = {
    ...base,
    combat: { ...base.combat, feedback: [shot, { ...shot, id: 2 }] },
  };
  consumer.consume(p);
  consumer.consume(p);
  consumer.consume({ ...p, seconds: 1 });
  expect(play.mock.calls.filter((c) => c[0] === "pistol")).toHaveLength(2);
  consumer.reset();
  consumer.consume(p);
  expect(play.mock.calls.filter((c) => c[0] === "pistol")).toHaveLength(4);
});
it("uses travelled distance and does not step into walls", () => {
  const play = vi.fn(),
    consumer = new RunSounds("x", play);
  consumer.consume(base);
  for (let i = 1; i <= 60; i++)
    consumer.consume({
      ...base,
      seconds: i / 60,
      moving: true,
      x: base.x + Math.min(i, 30) / 10,
    });
  expect(play.mock.calls.filter((c) => c[0] === "step")).toHaveLength(2);
});
it("does not report a cancelled reload as loaded", () => {
  const c = new Combat([]),
    p = { x: 0, z: 0 };
  c.step(0.02, p, { x: 1, z: 1 });
  c.step(0.02, p, undefined, true);
  expect(c.state.reload).toBeGreaterThan(0);
  c.cancelTransientEffects();
  c.step(2, p);
  expect(c.state.loaded).toBe(false);
  c.step(0.02, p, undefined, true);
  c.step(2, p);
  expect(c.state.loaded).toBe(true);
});
it("requires successful purchases and actual projectile contacts", () => {
  const play = vi.fn(),
    consumer = new RunSounds("pulse-launcher", play);
  consumer.consume(base);
  expect(play.mock.calls.some((c) => c[0] === "buy")).toBe(false);
  const bolts = new Projectiles(mvpRun.map);
  const player = { ...base, id: "me", x: 0, z: 0, radius: 0.3 };
  bolts.launch(
    { x: 0, z: 0.4 },
    { dx: 0, dz: -1 },
    { owner: "enemy", source: "a", speed: 12, remaining: 5, damage: 1 },
  );
  bolts.step(0.1, [], player);
  expect(bolts.impacts[0].kind).toBe("target");
  consumer.consume({
    ...base,
    seconds: 1,
    purchased: true,
    impacts: bolts.impacts,
  });
  expect(play.mock.calls.map((c) => c[0])).toContain("buy");
  expect(play.mock.calls.map((c) => c[0])).toContain("target");
  bolts.step(0.1, [], player);
  expect(bolts.impacts).toHaveLength(0);
});
it("keys warnings and projectile releases to fresh identities", () => {
  const play = vi.fn(),
    s = new RunSounds("x", play);
  const bolt = {
    id: 1,
    x: 0,
    z: 0,
    dx: 1,
    dz: 0,
    speed: 3,
    damage: 2,
    remaining: 10,
    source: "a",
    owner: "enemy" as const,
  };
  for (const [i, id] of ["a", "a", "b"].entries())
    s.consume({
      ...base,
      seconds: i,
      enemies: [{ ...base.enemy, id, archetype: "rusher", mode: "windup" }],
      projectiles: [bolt],
    });
  expect(play.mock.calls.filter((c) => c[0] === "rush")).toHaveLength(2);
  expect(play.mock.calls.filter((c) => c[0] === "bolt")).toHaveLength(1);
  s.reset();
  s.consume({ ...base, projectiles: [bolt] });
  expect(play.mock.calls.filter((c) => c[0] === "bolt")).toHaveLength(2);
});
it("bounds synthesis memory and note density for all themes", () => {
  const { a } = mock();
  let bytes = 0;
  for (const key of Object.keys(patches) as (keyof typeof patches)[]) {
    const data = synth(a, key).getChannelData(0);
    bytes += data.byteLength;
    expect(data.some((x) => Math.abs(x) > 0.001)).toBe(true);
    expect(data.every(Number.isFinite)).toBe(true);
  }
  expect(bytes + 3 * 6 * rate * 4).toBeLessThan(4 * 1024 * 1024);
  for (const theme of Object.keys(themes) as Theme[])
    for (let i = 0; i < 64; i++) {
      let n = 0;
      score(theme, i, () => n++);
      expect(n).toBeLessThanOrEqual(4);
    }
});

it("consumes muted events silently and starts a fresh identity set on restart", () => {
  const { a } = mock(),
    audio = new GameAudio(() => a);
  const play = vi.spyOn(Mixer.prototype, "play");
  try {
    audio.activate();
    audio.run("starter-pistol", "salvage-yard");
    audio.configure({ ...audioDefaults, mute: true });
    const sim = new PlayerWorldSimulation(1 / 60);
    sim.step({ right: 0, forward: 0, sprint: false, fire: { x: 1, z: 1 } });
    audio.observe(sim.player);
    audio.configure(audioDefaults);
    sim.step();
    audio.observe(sim.player);
    expect(play).not.toHaveBeenCalled();
    audio.run("starter-pistol", "salvage-yard");
    audio.observe(sim.player);
    expect(play.mock.calls.map((v) => v[0])).toContain("pistol");
    audio.menu();
    play.mockClear();
    audio.observe({ ...base, seconds: 3, purchased: true });
    expect(play).not.toHaveBeenCalled();
  } finally {
    play.mockRestore();
    audio.dispose();
  }
});

it("keeps the title score and navigation click alive when returning from a submenu", () => {
  const { a, nodes } = mock();
  const audio = new GameAudio(() => a);
  audio.activate();
  audio.play("click", 1);
  const started = nodes.length;
  expect(started).toBeGreaterThan(1);
  audio.menu();
  expect(nodes).toHaveLength(started);
  expect(nodes.every((n) => n.stop.mock.calls.length === 0)).toBe(true);
  expect(vi.getTimerCount()).toBe(1);
  audio.run("starter-pistol", "salvage-yard");
  expect(
    nodes.slice(0, started).every((n) => n.stop.mock.calls.length === 1),
  ).toBe(true);
  audio.dispose();
});
it("keeps expired projectiles silent and stays inside the approved cache", () => {
  const projectiles = new Projectiles(mvpRun.map);
  expect(
    projectiles.launch(
      mvpRun.map.spawn,
      { dx: 1, dz: 0 },
      {
        owner: "player",
        source: "player",
        speed: 1,
        remaining: 0.001,
        damage: 1,
      },
    ),
  ).toBe(true);
  projectiles.step(1 / 60, [], { ...base, id: "player", radius: 0.3 });
  expect(projectiles.snapshots).toHaveLength(0);
  expect(projectiles.impacts).toHaveLength(0);
  const { a } = mock();
  const keys = [
    ...(Object.keys(patches) as (keyof typeof patches)[]),
    "yard",
    "station",
    "depot",
  ] as const;
  expect(new Set(keys).size).toBe(45);
  expect(
    keys.reduce((sum, k) => sum + synth(a, k).getChannelData(0).byteLength, 0),
  ).toBeLessThanOrEqual(3328280);
});
