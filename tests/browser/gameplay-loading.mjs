import assert from "node:assert/strict";

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const browser = await chromium.launch({
  channel: process.argv[2] || "chrome",
  headless: false,
});
const url = process.env.DEADZONE_URL || "http://127.0.0.1:5197";
const gameplay = /\/assets\/mountGame-[^/]+\.js$/;

try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const pending = new Set();
    let peak = 0;
    window.requestAnimationFrame = (callback) => {
      const id = request((timestamp) => {
        pending.delete(id);
        callback(timestamp);
      });
      pending.add(id);
      peak = Math.max(peak, pending.size);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      pending.delete(id);
      cancel(id);
    };
    window.readGameplayFrames = () => ({ pending: pending.size, peak });
  });
  const frames = () => page.evaluate(() => window.readGameplayFrames());
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  let requests = 0;
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await page.route(gameplay, async (route) => {
    requests++;
    await gate;
    await route.continue();
  });
  await page.goto(url);
  await button("Play").waitFor();
  assert.equal(requests, 0);
  await button("Play").evaluate((play) => {
    play.click();
    play.click();
  });
  await click("Campaign");
  await button("Start run").evaluate((start) => {
    start.click();
    start.click();
  });
  await page
    .getByRole("status")
    .filter({ hasText: "Loading gameplay" })
    .waitFor();
  await page.keyboard.press("Escape");
  await button("Start run").waitFor();
  await click("Back");
  await click("Back");
  await button("Play").waitFor();
  const loaded = page.waitForResponse(gameplay);
  release();
  const response = await loaded;
  assert.equal(response.ok(), true);
  await page.evaluate(async (url) => {
    await import(url);
  }, response.url());
  assert.equal(await page.locator("canvas").count(), 0);
  assert.deepEqual(await frames(), { pending: 0, peak: 0 });
  await click("Play");
  await click("Campaign");
  await click("Start run");
  const canvas = page.locator("canvas");
  await canvas.waitFor();
  assert.equal(requests, 1);
  assert.equal(await canvas.count(), 1);
  assert.equal(
    await page.evaluate(() => "render_game_to_text" in window),
    false,
  );
  await click("Pause");
  assert.deepEqual(await frames(), { pending: 0, peak: 1 });
  await click("Resume");
  assert.deepEqual(await frames(), { pending: 1, peak: 1 });
  assert.equal(await canvas.count(), 1);
  const previous = await canvas.elementHandle();
  await click("Pause");
  await click("Restart");
  await click("Restart");
  await page.waitForFunction((oldCanvas) => !oldCanvas.isConnected, previous, {
    polling: 50,
  });
  await canvas.waitFor();
  assert.equal(await canvas.count(), 1);
  await click("Pause");
  await click("Main menu");
  await click("Main menu");
  await button("Play").waitFor();
  assert.equal(await canvas.count(), 0);
  assert.deepEqual(await frames(), { pending: 0, peak: 1 });
  assert.deepEqual(errors, []);
  await page.close();

  const failed = await browser.newPage();
  await failed.route(gameplay, (route) => route.abort());
  await failed.goto(url);
  for (const name of ["Play", "Campaign", "Start run"]) {
    await failed.getByRole("button", { name, exact: true }).click();
  }
  await failed
    .getByRole("alert")
    .filter({ hasText: "Gameplay could not load" })
    .waitFor();
  assert.equal(await failed.locator("canvas").count(), 0);
  assert.equal(
    await failed
      .getByRole("button", { name: "Start run", exact: true })
      .evaluate((start) => start === document.activeElement),
    true,
  );
  console.log("Production loading, cancellation, failure and lifecycle passed");
} finally {
  await browser.close();
}
