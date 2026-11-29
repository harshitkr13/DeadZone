import { expect, it, vi } from "vitest";
import { createInputManager } from "../../src/input/inputManager";
import { GameRuntime } from "../../src/core/gameRuntime";

function fixture() {
  const target = new EventTarget();
  const bounds = vi.fn(
    () => ({ left: 20, top: 40, width: 400, height: 200 }) as DOMRect,
  );
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: bounds,
  });
  const escape = vi.fn();
  const input = createInputManager(surface, target, escape);
  return { target, surface, bounds, escape, input };
}

function key(target: EventTarget, type: string, code: string, repeat = false) {
  target.dispatchEvent(Object.assign(new Event(type), { code, repeat }));
}

function pointer(target: EventTarget, type: string, buttons: number) {
  target.dispatchEvent(
    Object.assign(new Event(type), {
      clientX: 50,
      clientY: 70,
      pointerId: 1,
      isPrimary: true,
      buttons,
    }),
  );
}

it("tracks physical keys, consumes presses once, ignores repeats and clears on disposal", () => {
  const { target, input, escape } = fixture();
  key(target, "keydown", "KeyA");
  expect(input.isHeld("KeyA")).toBe(true);
  expect(input.consumePress("KeyA")).toBe(true);
  expect(input.consumePress("KeyA")).toBe(false);
  key(target, "keydown", "KeyA", true);
  expect(input.consumePress("KeyA")).toBe(false);
  key(target, "keyup", "KeyA");
  expect(input.isHeld("KeyA")).toBe(false);
  key(target, "keydown", "Escape");
  key(target, "keydown", "Escape", true);
  expect(escape).toHaveBeenCalledTimes(1);
  input.dispose();
  key(target, "keydown", "KeyA");
  expect(input.isHeld("KeyA")).toBe(false);
});

it("uses canvas-relative coordinates and clears buttons on release, cancellation and invalid bounds", () => {
  const { target, surface, bounds, input } = fixture();
  pointer(surface, "pointerdown", 1);
  expect(input.pointer()).toEqual({ x: 30, y: 30, inside: true, buttons: 1 });
  pointer(target, "pointerup", 0);
  expect(input.pointer().inside).toBe(false);
  expect(input.pointer().buttons).toBe(0);
  pointer(surface, "pointerdown", 1);
  pointer(surface, "lostpointercapture", 1);
  expect(input.pointer()).toMatchObject({ inside: false, buttons: 0 });
  pointer(surface, "pointerdown", 1);
  pointer(target, "pointercancel", 0);
  expect(input.pointer()).toMatchObject({ inside: false, buttons: 0 });
  bounds.mockReturnValue({ left: 0, top: 0, width: 0, height: 0 } as DOMRect);
  pointer(surface, "pointerdown", 1);
  expect(input.pointer()).toMatchObject({ inside: false, buttons: 0 });
  input.dispose();
});

it("delivers an edge on only the first step in a multi-tick frame and clears input on inactivity", () => {
  const { target, surface, input } = fixture();
  let callback: ((time: number) => void) | undefined;
  const presses: boolean[] = [];
  const game = new GameRuntime({
    scheduler: {
      request: (cb) => {
        callback = cb;
        return 1;
      },
      cancel: () => {},
    },
    draw: () => {},
    publish: () => {},
    clearInput: input.clear,
    endInputStep: () => {
      presses.push(input.consumePress("KeyA"));
      input.endStep();
    },
    release: input.dispose,
    reportError: (error) => {
      throw error;
    },
  });
  game.start(() => {});
  callback?.(0);
  key(target, "keydown", "KeyA");
  pointer(surface, "pointerdown", 1);
  key(target, "keyup", "KeyA");
  callback?.(5);
  expect(presses).toEqual([]);
  callback?.(55);
  expect(presses).toEqual([true, false, false]);
  game.setHidden(true);
  expect(input.heldCodes()).toEqual([]);
  expect(input.pointer().buttons).toBe(0);
  game.setHidden(false);
  game.resume();
  key(target, "keydown", "KeyA");
  game.pause();
  expect(input.isHeld("KeyA")).toBe(false);
  game.dispose();
});
it("accepts movement with a focused button while preserving Escape for the control", () => {
  const { target, input, escape } = fixture();
  Object.assign(target, { closest: () => target });
  key(target, "keydown", "KeyW");
  key(target, "keydown", "Escape");
  expect(input.isHeld("KeyW")).toBe(true);
  expect(escape).not.toHaveBeenCalled();
  input.dispose();
});
it("retains click-time aim across release and discards it on cancellation or lifecycle clearing", () => {
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: () =>
      ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect,
  });
  const win = new EventTarget(),
    input = createInputManager(
      surface,
      win,
      () => {},
      (p) => ({ x: p.x, z: p.y }),
    );
  const send = (
    where: EventTarget,
    type: string,
    x: number,
    buttons: number,
    button = 0,
  ) =>
    where.dispatchEvent(
      Object.assign(new Event(type), {
        clientX: x,
        clientY: 10,
        button,
        buttons,
        isPrimary: true,
        pointerId: 1,
      }),
    );
  send(surface, "pointerdown", 30, 1);
  send(surface, "pointermove", 50, 1);
  send(win, "pointerup", 50, 0);
  expect(input.consumeFire()).toEqual({ x: 30, z: 10 });
  expect(input.consumeFire()).toBeUndefined();
  for (const cancel of ["pointercancel", "lostpointercapture", "clear"]) {
    send(surface, "pointerdown", 30, 1);
    if (cancel === "clear") input.clear();
    else send(cancel === "pointercancel" ? win : surface, cancel, 30, 0);
    expect(input.consumeFire()).toBeUndefined();
  }
  send(surface, "pointerdown", 30, 2, 2);
  expect(input.consumeFire()).toBeUndefined();
  input.dispose();
});
