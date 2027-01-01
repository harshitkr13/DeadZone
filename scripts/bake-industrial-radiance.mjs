// Requires the repository's Vite and an existing Playwright installation.
// Set PLAYWRIGHT_MODULE to the path of its index.mjs before running this script.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createServer } from "vite";

const path = process.env.PLAYWRIGHT_MODULE;
if (!path)
  throw new Error("Set PLAYWRIGHT_MODULE to the Playwright module path");
const { chromium } = await import(pathToFileURL(path));
const entry = "/industrial-radiance-bake.js";
const source = `
import { PMREMGenerator, WebGLRenderer } from "three";
import { createRadianceSource } from "/src/rendering/assets/industrialRadianceSource.ts";

window.bake = () => {
  const renderer = new WebGLRenderer();
  if (!renderer.extensions.has("EXT_color_buffer_float")) throw new Error("Half-float targets are unavailable");
  const gl = renderer.getContext();
  const source = createRadianceSource();
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(source);
  try {
    const faces = [];
    for (let face = 0; face < 6; face++) {
      const baked = [];
      for (let lod = 0; lod < target.texture.mipmaps.length; lod++) {
        const inputSize = target.width >> lod;
        const outputSize = 32 >> lod;
        const step = inputSize / outputSize;
        const pixels = new Float32Array(inputSize * inputSize * 4);
        // Uploaded cubemaps use the inverse X convention of rendered cubemaps.
        renderer.setRenderTarget(target, face < 2 ? face ^ 1 : face, lod);
        gl.readPixels(0, 0, inputSize, inputSize, gl.RGBA, gl.FLOAT, pixels);
        if (gl.getError() !== gl.NO_ERROR) throw new Error("PMREM face read failed");
        for (let y = 0; y < outputSize; y++) for (let x = 0; x < outputSize; x++) {
          const sum = [0, 0, 0];
          for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) {
            const offset = ((y * step + j) * inputSize + (inputSize - 1 - x * step - i)) * 4;
            for (let c = 0; c < 3; c++) sum[c] += pixels[offset + c];
          }
          for (const channel of sum) baked.push(Math.round(Math.min(1, channel / (step * step * 3)) * 255));
        }
      }
      faces.push(...baked);
    }
    return faces;
  } finally {
    renderer.setRenderTarget(null);
    target.dispose();
    generator.dispose();
    source.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
};`;

const server = await createServer({
  configFile: false,
  server: { host: "127.0.0.1", port: 0 },
  plugins: [
    {
      name: "industrial-radiance-bake",
      resolveId: (id) => (id === entry ? id : undefined),
      load: (id) => (id === entry ? source : undefined),
      configureServer(vite) {
        vite.middlewares.use((request, response, next) => {
          if (request.url !== "/") return next();
          response.setHeader("Content-Type", "text/html");
          response.end(`<script type="module" src="${entry}"></script>`);
        });
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => typeof window.bake === "function");
  const bytes = Buffer.from(await page.evaluate(() => window.bake()));
  if (bytes.length !== 24570) throw new Error("Unexpected cubemap dimensions");
  await writeFile(
    new URL(
      "../src/rendering/assets/industrialRadiance.base64",
      import.meta.url,
    ),
    `${bytes.toString("base64")}\n`,
  );
} finally {
  await browser?.close();
  await server.close();
}
