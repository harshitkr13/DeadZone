import { expect, it, vi } from "vitest";
import {
  defaults,
  preferenceKey,
  readPreferences,
  savePreferences,
} from "../../src/ui/preferences";
import { createInputManager } from "../../src/input/inputManager";

it("round trips the interface settings through their own versioned record", () => {
  const entries = new Map([["deadzone.progression", "original"]]);
  const storage = () => ({
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, v: string) => {
      entries.set(k, v);
    },
  });
  const values = { reducedMotion: true, largeHud: true };
  expect(savePreferences(values, storage)).toBe(true);
  expect(readPreferences(storage)).toEqual(values);
  expect(JSON.parse(entries.get(preferenceKey)!)).toMatchObject({ version: 1 });
  expect(entries.get("deadzone.progression")).toBe("original");
});
it.each([
  "{",
  "null",
  '{"version":2,"largeHud":true,"reducedMotion":true}',
  '{"version":1,"largeHud":"yes","reducedMotion":false}',
])("recovers safely from %s", (raw) => {
  expect(readPreferences(() => ({ getItem: () => raw }))).toEqual(defaults);
});
it("keeps preferences usable without storage access", () => {
  const blocked = () => {
    throw Error("Unavailable");
  };
  expect(readPreferences(blocked)).toEqual(defaults);
  expect(savePreferences(defaults, blocked)).toBe(false);
});
it("blocks physical actions at menu boundaries and accepts fresh input after resume", () => {
  const target = new EventTarget(),
    surface = Object.assign(new EventTarget(), {
      getBoundingClientRect: () =>
        ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect,
    });
  let active = true;
  const escape = vi.fn(),
    fire = vi.fn(() => ({ x: 3, z: 4 }));
  const input = createInputManager(surface, target, escape, fire, () => active);
  const key = (code: string) =>
    target.dispatchEvent(Object.assign(new Event("keydown"), { code }));
  const shoot = () =>
    surface.dispatchEvent(
      Object.assign(new Event("pointerdown"), {
        clientX: 10,
        clientY: 10,
        isPrimary: true,
        pointerId: 1,
        buttons: 1,
        button: 0,
      }),
    );
  key("KeyW");
  shoot();
  expect(input.isHeld("KeyW")).toBe(true);
  input.clear();
  active = false;
  key("Escape");
  key("KeyW");
  shoot();
  expect(escape).not.toHaveBeenCalled();
  expect(input.heldCodes()).toEqual([]);
  expect(input.consumeFire()).toBeUndefined();
  active = true;
  shoot();
  expect(input.consumeFire()).toEqual({ x: 3, z: 4 });
  input.dispose();
});
