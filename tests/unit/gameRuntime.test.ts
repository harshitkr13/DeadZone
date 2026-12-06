import { expect, it, vi } from "vitest";
import { GameRuntime } from "../../src/core/gameRuntime";

function fixture(
  outcome?: ConstructorParameters<typeof GameRuntime>[0]["outcome"],
) {
  const pending = new Map<number, (time: number) => void>();
  let id = 0;
  const ports = {
    outcome,
    scheduler: {
      request: vi.fn((frame: (time: number) => void) => {
        pending.set(++id, frame);
        return id;
      }),
      cancel: vi.fn((id: number) => {
        pending.delete(id);
      }),
    },
    draw: vi.fn(),
    publish: vi.fn(),
    clearInput: vi.fn(),
    endInputStep: vi.fn(),
    release: vi.fn(),
    reportError: vi.fn(),
  };
  const game = new GameRuntime(ports);
  function frame(time: number) {
    expect(pending.size).toBe(1);
    const [id, callback] = [...pending][0];
    pending.delete(id);
    callback(time);
  }
  return { game, ports, pending, frame };
}

it("starts once, updates before drawing, and measures wall-clock FPS over a sampling window", () => {
  const { game, ports, frame, pending } = fixture();
  const init = vi.fn();
  game.resume();
  game.restart();
  expect(game.state).toBe("initializing");
  game.start(init);
  game.start(init);
  expect(init).toHaveBeenCalledTimes(1);
  expect(pending.size).toBe(1);
  frame(0);
  expect(game.fps).toBeNull();
  for (let i = 1; i <= 30; i++) frame((i * 1000) / 60);
  expect(game.fps).toBeCloseTo(60);
  expect(game.frameMs).toBeCloseTo(1000 / 60);
  expect(game.ticks).toBe(30);
  expect(ports.endInputStep).toHaveBeenCalledTimes(30);
  expect(ports.draw).toHaveBeenLastCalledWith(
    game.player,
    expect.any(Number),
    false,
  );
});

it("pauses, ignores stale callbacks and resumes without processing the pause interval", () => {
  const { game, pending, frame } = fixture();
  game.start(() => {});
  frame(0);
  frame(20);
  const [stale] = pending.values();
  game.pause();
  game.pause();
  expect(game.state).toBe("paused");
  expect(pending.size).toBe(0);
  stale(2000);
  expect(game.ticks).toBe(1);
  game.resume();
  game.resume();
  stale(3000);
  frame(4000);
  expect(game.ticks).toBe(1);
  frame(4020);
  expect(game.ticks).toBe(2);
});

it("requires explicit resume after visibility or context recovery, including manual pause first", () => {
  const { game, pending, ports } = fixture();
  game.start(() => {});
  game.setHidden(true);
  game.resume();
  expect(game.state).toBe("paused");
  expect(ports.clearInput).toHaveBeenCalled();
  game.setHidden(false);
  expect(pending.size).toBe(0);
  game.resume();
  game.pause();
  game.setContextAvailable(false);
  game.resume();
  expect(game.canResume).toBe(false);
  game.setContextAvailable(true);
  expect(game.state).toBe("paused");
  expect(pending.size).toBe(0);
  expect(ports.draw).toHaveBeenCalledWith(game.player, 0, true);
});

it("restarts in place with a single chain, blocks running while hidden and disposes once", () => {
  const { game, pending, ports, frame } = fixture();
  game.start(() => {});
  frame(0);
  frame(55);
  expect(game.ticks).toBe(3);
  game.pause();
  game.restart();
  game.restart();
  expect(game.state).toBe("running");
  expect(game.seconds).toBe(0);
  expect(game.player.x).toBe(0);
  expect(pending.size).toBe(1);
  game.setHidden(true);
  game.restart();
  expect(game.state).toBe("paused");
  game.setHidden(false);
  game.resume();
  const [stale] = pending.values();
  game.dispose();
  game.dispose();
  game.resume();
  game.restart();
  game.start(() => {
    throw Error("must not run");
  });
  game.setContextAvailable(true);
  stale(1000);
  expect(game.state).toBe("disposed");
  expect(pending.size).toBe(0);
  expect(game.ticks).toBe(0);
  expect(ports.release).toHaveBeenCalledTimes(1);
});

it("releases partial initialization and frame failures without rescheduling", () => {
  for (const failAt of ["init", "scheduler", "draw"]) {
    const { game, pending, ports, frame } = fixture();
    const error = Error(failAt);
    if (failAt === "scheduler")
      ports.scheduler.request.mockImplementationOnce(() => {
        throw error;
      });
    if (failAt === "draw")
      ports.draw.mockImplementationOnce(() => {
        throw error;
      });
    game.start(() => {
      if (failAt === "init") throw error;
    });
    if (failAt === "draw") frame(0);
    expect(game.state).toBe("error");
    expect(pending.size).toBe(0);
    expect(ports.reportError).toHaveBeenCalledWith(error);
    expect(ports.release).toHaveBeenCalledTimes(1);
    game.dispose();
    expect(ports.release).toHaveBeenCalledTimes(1);
  }
});

it("blocks reentrant initialization and respects disposal during setup", () => {
  const { game, ports, pending } = fixture();
  const reentrant = vi.fn();
  game.start(() => {
    game.start(reentrant);
    game.dispose();
  });
  expect(reentrant).not.toHaveBeenCalled();
  expect(game.state).toBe("disposed");
  expect(game.canResume).toBe(false);
  expect(pending.size).toBe(0);
  expect(ports.release).toHaveBeenCalledTimes(1);
});

it("stops immediately on context loss while running and restores the held simulation state", () => {
  const { game, ports, pending, frame } = fixture();
  game.start(() => {});
  frame(10);
  frame(30);
  const player = game.player;
  game.setContextAvailable(false);
  expect(game.state).toBe("paused");
  expect(pending.size).toBe(0);
  const drawCount = ports.draw.mock.calls.length;
  game.redraw();
  expect(ports.draw).toHaveBeenCalledTimes(drawCount);
  game.setContextAvailable(true);
  expect(ports.draw).toHaveBeenLastCalledWith(player, 0, false);
  expect(game.state).toBe("paused");
  game.resume();
  frame(100000);
  expect(game.player).toEqual(player);
});

it.each(["dispose", "restart"] as const)(
  "abandons a catch-up frame after %s inside a tick",
  (action) => {
    const { game, ports, frame, pending } = fixture();
    game.start(() => {});
    frame(0);
    const [stale] = pending.values();
    ports.draw.mockClear();
    ports.endInputStep.mockImplementationOnce(() => game[action]());
    frame(100);
    stale(200);
    expect(ports.endInputStep).toHaveBeenCalledTimes(1);
    expect(game.ticks).toBe(action === "dispose" ? 1 : 0);
    expect(ports.draw).toHaveBeenCalledTimes(action === "dispose" ? 0 : 1);
    expect(pending.size).toBe(action === "dispose" ? 0 : 1);
  },
);

it("stops after disposal inside draw", () => {
  const { game, ports, frame, pending } = fixture();
  game.start(() => {});
  frame(0);
  ports.draw.mockImplementationOnce(() => game.dispose());
  frame(500);
  expect(game.state).toBe("disposed");
  expect(game.fps).toBeNull();
  expect(pending.size).toBe(0);
});

it("reports the original frame failure even if cleanup throws", () => {
  const { game, ports, frame } = fixture();
  const original = Error("frame");
  const cleanup = Error("cleanup");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    ports.draw.mockImplementationOnce(() => {
      throw original;
    });
    ports.release.mockImplementationOnce(() => {
      throw cleanup;
    });
    game.start(() => {});
    frame(0);
    expect(ports.reportError).toHaveBeenCalledWith(original);
    expect(log).toHaveBeenCalledWith("DeadZone cleanup failed", cleanup);
  } finally {
    log.mockRestore();
  }
});
it("holds authoritative position across context loss and skips inactive time", () => {
  const { game, frame, ports } = fixture();
  Object.assign(ports, {
    command: () => ({ right: 1, forward: 0, sprint: true }),
  });
  game.start(() => {});
  frame(0);
  frame(50);
  const held = game.player;
  expect(held.x).toBeGreaterThan(0);
  expect(held.stamina).toBeLessThan(100);
  game.setContextAvailable(false);
  game.setContextAvailable(true);
  expect(game.player).toEqual(held);
  game.resume();
  frame(9000);
  expect(game.player).toEqual(held);
  frame(9020);
  expect(game.player.x).toBeGreaterThan(held.x);
  game.restart();
  expect(game.player).toMatchObject({
    x: 0,
    z: 0,
    health: 100,
    stamina: 100,
    sprinting: false,
  });
});

it("delivers a terminal outcome once per attempt and ignores a retired frame", () => {
  const outcome = vi.fn();
  const { game, pending, frame } = fixture(outcome);
  game.start(() => {});
  let tick = 0;
  const playUntilDefeat = () => {
    for (let i = 0; i < 1300 && game.player.health > 0; i++)
      frame((tick++ * 1000) / 60);
    expect(game.player.run.state).toBe("defeat");
  };
  playUntilDefeat();
  for (let i = 0; i < 10; i++) frame((tick++ * 1000) / 60);
  expect(outcome).toHaveBeenCalledTimes(1);
  expect(outcome).toHaveBeenLastCalledWith(
    expect.objectContaining({ outcome: "defeat", completedWaves: 0 }),
  );
  const retired = [...pending.values()][0];
  game.restart();
  retired((tick * 1000) / 60);
  expect(outcome).toHaveBeenCalledTimes(1);
  playUntilDefeat();
  expect(outcome).toHaveBeenCalledTimes(2);
  expect(outcome.mock.calls[0][0]).not.toBe(outcome.mock.calls[1][0]);
});
