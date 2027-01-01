import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const url = process.env.DEADZONE_URL || "http://127.0.0.1:5188";
const output = process.env.DEADZONE_REVIEW_IMAGES;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.argv[2] || "chrome" });
const graphicsKey = "deadzone.graphics.v1";

try {
  async function createPage(mode = "normal") {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && message.text().includes("Shader Error"))
        errors.push(message.text());
    });
    await page.addInitScript(
      ({ mode, graphicsKey }) => {
        localStorage.setItem(
          "deadzone.progression",
          JSON.stringify({
            version: 1,
            endless: [],
            campaign: [
              {
                mapId: "salvage-yard",
                mode: "campaign",
                difficultyId: "normal",
                weaponId: "starter-pistol",
                completedWaves: 10,
                eliminations: 60,
                ticks: 30000,
              },
            ],
          }),
        );
        localStorage.setItem(
          "deadzone.interface.v1",
          JSON.stringify({
            version: 1,
            reducedMotion: true,
            largeHud: true,
          }),
        );
        if (mode === "no-aa")
          localStorage.setItem(
            graphicsKey,
            '{"version":1,"quality":"enhanced"}',
          );
        if (mode === "denied") {
          const { getItem, setItem } = Storage.prototype;
          Storage.prototype.getItem = function (key) {
            if (key === graphicsKey) throw new Error("Graphics read denied");
            return getItem.call(this, key);
          };
          Storage.prototype.setItem = function (key, value) {
            if (key === graphicsKey) throw new Error("Graphics write denied");
            return setItem.call(this, key, value);
          };
        }
        const contexts = new Set();
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, attributes) {
          if (
            kind === "webgl2" &&
            (window.denyGraphics || (mode === "no-aa" && attributes?.antialias))
          )
            return null;
          const context = getContext.apply(this, arguments);
          if (kind === "webgl2" && context) contexts.add(context);
          return context;
        };
        window.liveContexts = () =>
          [...contexts].filter((gl) => !gl.isContextLost()).length;
        let id = 0,
          time = 0;
        const pending = new Map();
        window.requestAnimationFrame = (callback) => {
          pending.set(++id, callback);
          return id;
        };
        window.cancelAnimationFrame = (handle) => pending.delete(handle);
        window.step = (count = 1) => {
          for (let i = 0; i < count; i++) {
            const callbacks = [...pending.values()];
            pending.clear();
            time += 1000 / 60;
            for (const callback of callbacks) callback(time);
          }
          return pending.size;
        };
      },
      { mode, graphicsKey },
    );
    const requests = new Set();
    page.on("request", (request) => requests.add(request.url()));
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const select = page.getByRole("combobox", {
      name: "Graphics Quality",
      exact: true,
    });
    const settings = async () => {
      await click("Settings");
      await select.waitFor();
    };
    const canvas = page.locator("canvas");
    const step = (count = 1) => page.evaluate((n) => window.step(n), count);
    const enter = async () => {
      await click("Play");
      await click("Campaign");
      await page
        .getByLabel("Site", { exact: true })
        .selectOption("pumping-station");
      await click("Start run");
      await canvas.waitFor();
      await step(3);
    };
    const snap = async (name) => {
      if (output)
        await page.screenshot({
          path: join(output, name + ".png"),
          scale: "css",
        });
    };
    const checkTier = async (tier, width, height) => {
      await page.waitForFunction(
        ([q, w, h]) => {
          const el = document.querySelector("canvas");
          return (
            el?.dataset.graphicsQuality === q &&
            el.width === w &&
            el.height === h
          );
        },
        [tier, width, height],
        { polling: 50 },
      );
      assert.equal(await canvas.count(), 1);
      assert.equal(await page.evaluate(() => window.liveContexts()), 1);
    };
    return {
      page,
      errors,
      requests,
      button,
      click,
      select,
      settings,
      canvas,
      step,
      enter,
      snap,
      checkTier,
    };
  }

  const p = await createPage();
  assert(
    ![...p.requests].some((request) => request.includes("/assets/settings-")),
  );
  await p.settings();
  assert.equal(await p.select.inputValue(), "low");
  assert.deepEqual(await p.select.locator("option").allTextContents(), [
    "Low",
    "Balanced",
    "Enhanced",
  ]);
  await p.page.keyboard.press("Tab");
  assert(
    await p.select.evaluate((select) => select === document.activeElement),
  );
  await p.page.keyboard.press("ArrowDown");
  assert.equal(await p.select.inputValue(), "balanced");
  assert(await p.page.getByLabel("Reduce motion").isChecked());
  assert(
    ![...p.requests].some((request) => request.includes("/assets/mountGame-")),
  );
  await p.page.reload();
  await p.settings();
  assert.equal(await p.select.inputValue(), "balanced");
  await p.click("Reset to defaults");
  assert.equal(await p.select.inputValue(), "low");
  assert.equal(await p.page.getByLabel("Reduce motion").isChecked(), false);
  assert.notEqual(
    await p.page.evaluate(() => localStorage.getItem("deadzone.progression")),
    null,
  );
  for (const [width, height] of [
    [360, 640],
    [768, 1024],
  ]) {
    await p.page.setViewportSize({ width, height });
    assert(
      await p.page
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await p.page.setViewportSize({ width: 360, height: 640 });
  await p.snap("11g-settings-compact");
  await p.page.keyboard.press("Escape");
  assert(
    await p
      .button("Settings")
      .evaluate((button) => button === document.activeElement),
  );
  await p.page.setViewportSize({ width: 1280, height: 800 });

  await p.enter();
  await p.checkTier("low", 1280, 800);
  await p.page.mouse.click(700, 400);
  await p.step(4);
  const ammo = () => p.page.locator(".loadout strong").textContent();
  assert.match(await ammo(), /^11 \/ /);
  await p.click("Pause");
  await p.settings();
  const low = await p.canvas.elementHandle();
  await p.select.selectOption("enhanced");
  await p.checkTier("enhanced", 1920, 1200);
  assert.equal(await low.evaluate((canvas) => canvas.isConnected), false);
  assert.match(await ammo(), /^11 \/ /);
  assert.equal(await p.step(), 0);
  await p.snap("11g-settings-desktop");

  await p.select.selectOption("balanced");
  await p.checkTier("balanced", 1600, 1000);
  const balanced = await p.canvas.elementHandle();
  await p.page.setViewportSize({ width: 1600, height: 900 });
  await p.checkTier("balanced", 1686, 948);
  await p.page.evaluate(() => {
    window.denyGraphics = true;
  });
  await p.select.selectOption("enhanced");
  assert.match(
    await p.page.locator("#graphics-quality-status").textContent(),
    /next run/,
  );
  assert(await balanced.evaluate((canvas) => canvas.isConnected));
  await p.page.evaluate(() => {
    window.denyGraphics = false;
  });
  await p.select.selectOption("balanced");
  await p.click("Back");
  await p.canvas.evaluate((canvas) => {
    window.lostGraphics = canvas
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    window.lostGraphics.loseContext();
  });
  await p.page.waitForFunction(
    () =>
      [...document.querySelectorAll("button")].some(
        (b) => b.textContent === "Resume" && b.disabled,
      ),
    null,
    { polling: 50 },
  );
  assert.equal(await p.step(), 0);
  await p.page.evaluate(() => window.lostGraphics.restoreContext());
  await p.page.waitForFunction(
    () =>
      [...document.querySelectorAll("button")].some(
        (b) => b.textContent === "Resume" && !b.disabled,
      ),
    null,
    { polling: 50 },
  );
  assert(await balanced.evaluate((canvas) => canvas.isConnected));
  assert.equal(await p.step(), 0);
  await p.click("Resume");
  assert.equal(await p.step(3), 1);
  await p.page.mouse.click(780, 420);
  await p.step(4);
  await p.step(18);
  if ((await ammo())?.startsWith("11")) {
    await p.page.mouse.click(780, 420);
    await p.step(3);
  }
  assert.match(await ammo(), /^10 \/ /);
  await p.click("Pause");
  await p.click("Restart");
  await p.click("Restart");
  await p.page.waitForFunction((old) => !old.isConnected, balanced, {
    polling: 50,
  });
  await p.canvas.waitFor();
  await p.step(3);
  await p.checkTier("balanced", 1686, 948);
  assert.match(await ammo(), /^12 \/ /);
  await p.click("Pause");
  await p.click("Main menu");
  await p.click("Main menu");
  assert.equal(await p.canvas.count(), 0);
  assert.equal(await p.step(), 0);
  assert.equal(await p.page.evaluate(() => window.liveContexts()), 0);
  assert.deepEqual(p.errors, []);
  await p.page.close();

  const fallback = await createPage("no-aa");
  await fallback.enter();
  await fallback.checkTier("low", 1280, 800);
  await fallback.click("Pause");
  await fallback.settings();
  assert.equal(await fallback.select.inputValue(), "enhanced");
  assert.match(
    await fallback.page.locator("#graphics-quality-status").textContent(),
    /using Low/,
  );
  await fallback.snap("11g-settings-fallback");
  assert.deepEqual(fallback.errors, []);
  await fallback.page.close();

  const denied = await createPage("denied");
  await denied.settings();
  assert.equal(await denied.select.inputValue(), "low");
  await denied.select.selectOption("balanced");
  assert.match(
    await denied.page.locator("#graphics-quality-status").textContent(),
    /this session/,
  );
  await denied.click("Back");
  await denied.enter();
  await denied.checkTier("balanced", 1600, 1000);
  assert.deepEqual(denied.errors, []);
  await denied.page.close();
  console.log(
    "Graphics settings, DPR caps, paused swaps, rollback, recovery, restart, teardown and storage validated.",
  );
} finally {
  await browser.close();
}
