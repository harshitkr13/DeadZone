import {
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RedFormat,
  RGBAFormat,
  SRGBColorSpace,
  type BufferGeometry,
} from "three";
import type { Resources } from "./solidBatch";

// Atlas order is shared by the generator and receiving-bay UVs.
const finishes = [
  "paintedSteel",
  "exposedSteel",
  "concrete",
  "cargo",
  "rubber",
  "marking",
  "indicator",
  "apron",
] as const;
export type BayFinish = (typeof finishes)[number];
type Triple = readonly [number, number, number];

interface Finish {
  base: Triple;
  wear: Triple;
  roughness: number;
  metalness: number;
}

const catalog: Readonly<Record<BayFinish, Finish>> = {
  paintedSteel: {
    base: [83, 107, 91],
    wear: [123, 115, 93],
    roughness: 0.65,
    metalness: 0,
  },
  exposedSteel: {
    base: [169, 176, 178],
    wear: [108, 87, 72],
    roughness: 0.45,
    metalness: 0.8,
  },
  concrete: {
    base: [159, 153, 133],
    wear: [117, 111, 95],
    roughness: 0.88,
    metalness: 0,
  },
  cargo: {
    base: [57, 66, 67],
    wear: [103, 101, 88],
    roughness: 0.64,
    metalness: 0,
  },
  rubber: {
    base: [51, 56, 54],
    wear: [87, 84, 72],
    roughness: 0.92,
    metalness: 0,
  },
  marking: {
    base: [183, 143, 69],
    wear: [117, 108, 82],
    roughness: 0.81,
    metalness: 0,
  },
  indicator: {
    base: [203, 151, 66],
    wear: [152, 111, 57],
    roughness: 0.71,
    metalness: 0,
  },
  apron: {
    base: [142, 139, 125],
    wear: [124, 122, 110],
    roughness: 0.83,
    metalness: 0,
  },
};

const columns = 4,
  rows = 2,
  tileSize = 64,
  gutter = 4;
const width = columns * tileSize,
  height = rows * tileSize;
const interior = tileSize - 2 * gutter;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const byte = (n: number) => Math.round(255 * clamp(n));

function grain(x: number, y: number, seed: number) {
  let n =
    Math.imul(x + seed * 17, 1597334677) ^ Math.imul(y - seed * 13, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

function noiseRows(
  coordinates: readonly number[],
  frequencyX: number,
  frequencyY: number,
  seed: number,
) {
  const horizontal = Array.from({ length: frequencyY + 2 }, (_, row) => {
    const lattice = Array.from({ length: frequencyX + 2 }, (_, x) =>
      grain(x, row, seed),
    );
    return Float64Array.from(coordinates, (coordinate) => {
      const x = coordinate * frequencyX;
      const cell = Math.floor(x);
      const f = x - cell;
      return mix(lattice[cell], lattice[cell + 1], f * f * (3 - 2 * f));
    });
  });
  return coordinates.map((coordinate) => {
    const y = coordinate * frequencyY;
    const row = Math.floor(y);
    const f = y - row;
    const blend = f * f * (3 - 2 * f);
    return Float64Array.from(horizontal[row], (value, x) =>
      mix(value, horizontal[row + 1][x], blend),
    );
  });
}

function extendGutters(data: Uint8Array, channels: number, origin: number) {
  const rowStride = width * channels;
  const tileStride = tileSize * channels;
  const first = (origin + gutter * width) * channels;
  const last = first + (interior - 1) * rowStride;
  for (let row = first; row <= last; row += rowStride) {
    const left = row + gutter * channels;
    const right = left + (interior - 1) * channels;
    for (let n = 1; n <= gutter; n++) {
      const offset = n * channels;
      data.copyWithin(left - offset, left, left + channels);
      data.copyWithin(right + offset, right, right + channels);
    }
  }
  for (let n = 1; n <= gutter; n++) {
    const offset = n * rowStride;
    data.copyWithin(first - offset, first, first + tileStride);
    data.copyWithin(last + offset, last, last + tileStride);
  }
}

function surfaceAtlas() {
  const color = new Uint8Array(width * height * 4);
  const response = new Uint8Array(color.length);
  const relief = new Uint8Array(width * height);
  const coordinates = Array.from(
    { length: interior },
    (_, i) => i / (interior - 1),
  );
  const fineCoordinate = coordinates.map((n) => Math.round(n * interior));
  for (const [slot, kind] of finishes.entries()) {
    const { base, wear, roughness, metalness } = catalog[kind];
    const originX = (slot % columns) * tileSize;
    const originY = Math.floor(slot / columns) * tileSize;
    const coarseRows = noiseRows(coordinates, 5, 5, slot + 11);
    const streakRows = noiseRows(coordinates, 39, 4, slot + 23);
    for (let y = 0; y < interior; y++) {
      const v = coordinates[y];
      const low = (1 - v) ** 3;
      const row = (originY + gutter + y) * width + originX + gutter;
      const coarseRow = coarseRows[y];
      const streakRow = streakRows[y];
      for (let x = 0; x < interior; x++) {
        const u = coordinates[x];
        const cell = row + x;
        const offset = cell * 4;
        const coarse = coarseRow[x];
        const streak = streakRow[x];
        const fine =
          grain(fineCoordinate[x], fineCoordinate[y], slot + 37) - 0.5;
        const edge = 1 - clamp(Math.min(u, v, 1 - u, 1 - v) * 13);
        let worn = clamp(
          (coarse + streak * 0.2 - 0.55) * 1.8 + edge * streak * 0.31,
        );
        let shade = (coarse - 0.5) * 13 + fine * 7;
        let bump = (coarse - 0.5) * 0.2 + fine * 0.09;
        let cavity = 0;

        switch (kind) {
          case "paintedSteel":
            worn *= 0.66;
            shade += (streak - 0.5) * 13 - 8 * low;
            bump += (streak - 0.5) * 0.08;
            break;
          case "exposedSteel":
            worn = clamp(worn * 0.72 + edge * 0.085 + low * 0.065);
            shade += (streak - 0.5) * 15;
            bump += worn * 0.16;
            break;
          case "concrete":
            cavity = low * (0.45 + streak * 0.45);
            worn = clamp(worn * 0.55 + cavity * 0.34);
            bump += fine * 0.23;
            shade -= cavity * 12;
            break;
          case "cargo": {
            const rib = (1 + Math.cos(u * Math.PI * 16)) * 0.5;
            cavity = (1 - rib) ** 2;
            shade += rib * 14 - 6;
            bump += rib * 0.29;
            break;
          }
          case "rubber": {
            const tread = (1 + Math.cos(u * Math.PI * 12)) * 0.5;
            cavity = (1 - tread) * 0.7;
            shade += tread * 9 - 5;
            bump += tread * 0.19;
            break;
          }
          case "marking":
            worn = clamp(worn * 0.75 + Math.max(0, fine) * 0.47 + edge * 0.13);
            break;
          case "indicator":
            worn *= 0.25;
            bump = 0;
            break;
          case "apron":
            worn *= 0.42;
            shade *= 0.63;
            bump *= 0.45;
            break;
        }

        color[offset] = byte((mix(base[0], wear[0], worn) + shade) / 255);
        color[offset + 1] = byte((mix(base[1], wear[1], worn) + shade) / 255);
        color[offset + 2] = byte((mix(base[2], wear[2], worn) + shade) / 255);
        color[offset + 3] = 255;
        response[offset] = byte(1 - cavity * 0.22);
        response[offset + 1] = byte(roughness + worn * 0.23);
        response[offset + 2] = byte(metalness * (1 - worn));
        response[offset + 3] = 255;
        relief[cell] = byte(0.4 + bump);
      }
    }
    const origin = originY * width + originX;
    extendGutters(color, 4, origin);
    extendGutters(response, 4, origin);
    extendGutters(relief, 1, origin);
  }
  return { color, response, relief };
}

export function createBayMaterial(resources: Resources) {
  const { color, response, relief } = surfaceAtlas();
  function register(name: string, texture: DataTexture) {
    texture.name = `receiving-bay/${name}`;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    resources.push(texture);
    return texture;
  }
  const map = register("base-color", new DataTexture(color, width, height));
  map.colorSpace = SRGBColorSpace;
  const orm = register(
    "occlusion-roughness-metalness",
    new DataTexture(response, width, height),
  );
  const bumpMap = register(
    "height",
    new DataTexture(relief, width, height, RedFormat),
  );
  // Only the existing center status strip emits. The other atlas tiles stay black.
  const maskWidth = width / 2,
    maskHeight = height / 2;
  const mask = new Uint8Array(maskWidth * maskHeight * 4);
  const maskTile = tileSize / 2,
    slot = finishes.indexOf("indicator");
  const indicatorX = (slot % columns) * maskTile;
  const indicatorY = Math.floor(slot / columns) * maskTile;
  for (let y = indicatorY; y < indicatorY + maskTile; y++) {
    const start = (y * maskWidth + indicatorX) * 4;
    mask.fill(255, start, start + maskTile * 4);
  }
  const emissiveMap = register(
    "indicator-mask",
    new DataTexture(mask, maskWidth, maskHeight, RGBAFormat),
  );
  emissiveMap.colorSpace = SRGBColorSpace;

  const material = new MeshStandardMaterial({
    map,
    roughness: 1,
    roughnessMap: orm,
    metalness: 1,
    metalnessMap: orm,
    aoMap: orm,
    aoMapIntensity: 0.65,
    bumpMap,
    bumpScale: 0.045,
    emissiveMap,
    emissive: 0xb47335,
    emissiveIntensity: 0.24,
  });
  material.name = "receiving-bay";
  resources.push(material);
  return material;
}

export interface BaySurface {
  end: number;
  finish: BayFinish;
  center: Triple;
  size: Triple;
  flipU?: boolean;
}

export function applyBayUvs(
  geometry: BufferGeometry,
  surfaces: readonly BaySurface[],
  tint = false,
) {
  const positions = geometry.getAttribute("position"),
    normals = geometry.getAttribute("normal");
  const colors = tint ? geometry.getAttribute("color") : undefined;
  const palette = new Color();
  const uv = new Float32Array(positions.count * 2);
  let start = 0;
  for (const { end, finish, center, size, flipU } of surfaces) {
    const slot = finishes.indexOf(finish);
    const offsetU = (slot % columns) * tileSize + gutter + 0.5;
    const offsetV = Math.floor(slot / columns) * tileSize + gutter + 0.5;
    const [r, g, b] = catalog[finish].base;
    palette.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
    for (let i = start; i < end; i++) {
      const nx = Math.abs(normals.getX(i)),
        ny = Math.abs(normals.getY(i)),
        nz = Math.abs(normals.getZ(i));
      const x = clamp(0.5 + (positions.getX(i) - center[0]) / size[0]);
      const y = clamp(0.5 + (positions.getY(i) - center[1]) / size[1]);
      const z = clamp(0.5 + (positions.getZ(i) - center[2]) / size[2]);
      const top = ny >= nx && ny >= nz;
      const u = top || nz >= nx ? x : z;
      uv[2 * i] = (offsetU + (flipU ? 1 - u : u) * (interior - 1)) / width;
      uv[2 * i + 1] = (offsetV + (top ? z : y) * (interior - 1)) / height;
      if (colors) {
        // Tints target each authored palette in linear light. The atlas supplies wear.
        colors.setXYZ(
          i,
          colors.getX(i) / palette.r,
          colors.getY(i) / palette.g,
          colors.getZ(i) / palette.b,
        );
      }
    }
    start = end;
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
}
