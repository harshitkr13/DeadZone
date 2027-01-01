import { expect, it, vi } from "vitest";
import {
  graphicsPreferenceKey,
  readGraphicsQuality,
  saveGraphicsQuality,
} from "../../src/ui/graphicsPreferences";
import { graphicsQualities } from "../../src/rendering/graphicsQuality";

it.each(graphicsQualities)(
  "stores %s independently of interface and progression",
  (quality) => {
    const entries = new Map([
      [
        "deadzone.interface.v1",
        '{"version":1,"reducedMotion":true,"largeHud":true}',
      ],
      ["deadzone.progression", '{"version":1,"campaign":[]}'],
    ]);
    const access = () => ({
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    });
    const original = [...entries];
    expect(saveGraphicsQuality(quality, access)).toBe(true);
    expect(readGraphicsQuality(access)).toBe(quality);
    expect([...entries]).toEqual([
      ...original,
      [graphicsPreferenceKey, JSON.stringify({ version: 1, quality })],
    ]);
  },
);

it.each([
  null,
  "{",
  '"enhanced"',
  '{"version":1,"quality":"ENHANCED"}',
  '{"version":2,"quality":"enhanced"}',
])("uses Low when the graphics record is invalid or missing (%s)", (value) => {
  expect(readGraphicsQuality(() => ({ getItem: () => value }))).toBe("low");
});

it("handles denied reads and writes and rejects invalid selections before saving", () => {
  const denied = () => {
    throw new Error("Storage unavailable");
  };
  const storage = vi.fn(denied);
  expect(readGraphicsQuality(storage)).toBe("low");
  expect(saveGraphicsQuality("balanced", storage)).toBe(false);
  storage.mockClear();
  expect(saveGraphicsQuality("max" as "enhanced", storage)).toBe(false);
  expect(storage).not.toHaveBeenCalled();
});
