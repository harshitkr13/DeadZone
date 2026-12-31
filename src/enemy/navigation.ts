import type { Point, Solid } from "../world/salvageYard";

type Layout = { half: number; solids: readonly Solid[] };
export class NavigationGrid {
  readonly size: number;
  readonly #open: Uint8Array;
  #scratch?: {
    cost: Int32Array;
    prev: Int32Array;
    closed: Uint8Array;
  };
  constructor(
    readonly layout: Layout,
    readonly cell: number,
    readonly radius: number,
  ) {
    this.size = (2 * layout.half) / cell;
    if (
      !Number.isSafeInteger(this.size) ||
      this.size < 1 ||
      this.size > 512 ||
      !Number.isFinite(radius) ||
      radius <= 0 ||
      cell <= 0
    )
      throw RangeError("Invalid navigation grid");
    this.#open = new Uint8Array(this.size ** 2);
    for (let id = 0; id < this.#open.length; id++) {
      const p = this.center(id),
        edge = cell / 2;
      // Keep the entire cell clear of static solids; center lines are then safe.
      const fits =
        Math.max(Math.abs(p.x), Math.abs(p.z)) + radius <= layout.half;
      this.#open[id] = Number(
        fits &&
          !layout.solids.some(
            (s) =>
              Math.hypot(
                Math.max(0, Math.abs(p.x - s.x) - s.width / 2 - edge),
                Math.max(0, Math.abs(p.z - s.z) - s.depth / 2 - edge),
              ) < radius,
          ),
      );
    }
  }
  center(id: number): Point {
    if (!Number.isInteger(id) || id < 0 || id >= this.size ** 2)
      throw RangeError("Invalid navigation cell");
    return {
      x: ((id % this.size) + 0.5) * this.cell - this.layout.half,
      z: (Math.floor(id / this.size) + 0.5) * this.cell - this.layout.half,
    };
  }
  index(p: Point) {
    const { half } = this.layout;
    if (
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.z) ||
      Math.max(Math.abs(p.x), Math.abs(p.z)) > half
    )
      return -1;
    const coord = (v: number) =>
      Math.min(this.size - 1, Math.floor((v + half) / this.cell));
    return coord(p.z) * this.size + coord(p.x);
  }
  walkable(id: number) {
    return this.#open[id] === 1;
  }
  route(start: number, goal: number) {
    const empty = {
      status: "unreachable" as const,
      path: [] as Point[],
      expanded: 0,
    };
    if (
      !this.walkable(start) ||
      !Number.isInteger(goal) ||
      goal < 0 ||
      goal >= this.size ** 2
    )
      return empty;
    const h = (id: number) =>
      Math.abs((id % this.size) - (goal % this.size)) +
      Math.abs(Math.floor(id / this.size) - Math.floor(goal / this.size));
    const { cost, prev, closed } = (this.#scratch ??= {
      cost: new Int32Array(this.#open.length),
      prev: new Int32Array(this.#open.length),
      closed: new Uint8Array(this.#open.length),
    });
    cost.fill(-1);
    closed.fill(0);
    // Integer f scores permit buckets. Manhattan consistency keeps the minimum monotonic.
    const buckets: number[][] = [];
    let score = h(start),
      queued = 1,
      best = start,
      expanded = 0;
    buckets[score] = [start];
    cost[start] = 0;
    while (queued) {
      while (!buckets[score]?.length) score++;
      const id = buckets[score].pop()!;
      queued--;
      if (closed[id]) continue;
      closed[id] = 1;
      expanded++;
      if (h(id) < h(best)) best = id;
      if (id === goal) break;
      for (const next of [
        id - this.size,
        id + this.size,
        id % this.size ? id - 1 : -1,
        id % this.size < this.size - 1 ? id + 1 : -1,
      ]) {
        if (!this.walkable(next) || closed[next]) continue;
        const g = cost[id] + 1;
        if (cost[next] >= 0 && cost[next] <= g) continue;
        cost[next] = g;
        prev[next] = id;
        (buckets[g + h(next)] ??= []).push(next);
        queued++;
      }
    }
    const path: Point[] = [];
    for (let n = best; n !== start; n = prev[n]) path.push(this.center(n));
    path.reverse();
    return {
      status:
        best === goal ? "found" : best === start ? "unreachable" : "fallback",
      path,
      expanded,
    };
  }
}
