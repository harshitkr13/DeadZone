import { OrthographicCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { cameraBounds, pixelRatio } from "../../src/rendering/viewport";
it.each([
  [1000, 600],
  [360, 640],
  [600, 600],
  [1, 1000],
])("frames the scene at %i by %i", (w, h) => {
  const bounds = cameraBounds(w, h)!;
  expect(bounds.left).toBe(-bounds.right);
  expect(bounds.bottom).toBe(-bounds.top);
  expect(bounds.right / bounds.top).toBeCloseTo(w / h);
  expect(Math.min(bounds.right, bounds.top)).toBe(5);
});
it.each([0, -1, Infinity, NaN])("rejects invalid dimension %s", (value) => {
  expect(cameraBounds(value, 10)).toBeNull();
  expect(cameraBounds(10, value)).toBeNull();
});
it.each([
  [0, 1],
  [-1, 1],
  [Infinity, 1],
  [NaN, 1],
  [0.75, 0.75],
  [1.5, 1.5],
  [2, 2],
  [4, 2],
])("maps DPR %s to %s", (value, expected) =>
  expect(pixelRatio(value)).toBe(expected),
);

it.each([
  [1, 1000],
  [1000, 1],
])(
  "keeps every ground and box corner inside clip space at %i by %i",
  (w, h) => {
    const camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 60);
    Object.assign(camera, cameraBounds(w, h));
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    for (const [radius, height] of [
      [3, 0],
      [0.8, 0],
      [0.8, 1.6],
    ]) {
      for (const x of [-radius, radius])
        for (const z of [-radius, radius]) {
          const corner = new Vector3(x, height, z).project(camera);
          expect(
            Math.max(
              Math.abs(corner.x),
              Math.abs(corner.y),
              Math.abs(corner.z),
            ),
          ).toBeLessThan(1);
        }
    }
  },
);
