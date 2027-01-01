import {
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  Vector3,
} from "three";

export function createRadianceSource() {
  const width = 128,
    height = 64;
  const pixels = new Uint16Array(width * height * 4);
  const vector = new Vector3();
  const sky = new Vector3(-0.35, 0.8, 0.48).normalize();
  const bounce = new Vector3(0.8, 0.24, -0.58).normalize();
  for (let row = 0; row < height; row++) {
    const latitude = ((row + 0.5) / height - 0.5) * Math.PI;
    const up = Math.sin(latitude);
    const across = Math.cos(latitude);
    for (let column = 0; column < width; column++) {
      const longitude = ((column + 0.5) / width - 0.5) * Math.PI * 2;
      vector.set(
        across * Math.cos(longitude),
        up,
        across * Math.sin(longitude),
      );
      const overhead = 2.3 * Math.max(0, vector.dot(sky)) ** 11;
      const warm = 1.25 * Math.max(0, vector.dot(bounce)) ** 15;
      const skyFill = Math.max(up, 0) * 0.28;
      const offset = (row * width + column) * 4;
      pixels[offset] = DataUtils.toHalfFloat(
        0.23 + skyFill * 0.78 + overhead * 0.82 + warm,
      );
      pixels[offset + 1] = DataUtils.toHalfFloat(
        0.24 + skyFill * 0.91 + overhead * 0.94 + warm * 0.72,
      );
      pixels[offset + 2] = DataUtils.toHalfFloat(
        0.25 + skyFill + overhead + warm * 0.47,
      );
      pixels[offset + 3] = 0x3c00;
    }
  }
  const source = new DataTexture(
    pixels,
    width,
    height,
    RGBAFormat,
    HalfFloatType,
  );
  source.name = "industrial-skylight-source";
  source.mapping = EquirectangularReflectionMapping;
  source.minFilter = source.magFilter = LinearFilter;
  source.needsUpdate = true;
  return source;
}
