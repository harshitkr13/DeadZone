// Run against a local Vite dev server with an external Playwright installation.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const channel = process.argv[2] || "chrome";
const dir = join(tmpdir(), "deadzone-phase08a", channel);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 600 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    let callback,
      time = 0,
      serial = 0;
    const native = requestAnimationFrame.bind(window),
      cancel = cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => {
      if (!new Error().stack.includes("mountGame.ts")) return native(f);
      if (callback) throw Error("Duplicate game frame");
      callback = f;
      return --serial;
    };
    window.cancelAnimationFrame = (id) => {
      if (id < 0) callback = undefined;
      else cancel(id);
    };
    window.step = (dt = 1000 / 60) => {
      const f = callback;
      callback = undefined;
      f?.((time += dt));
    };
  });
  const url = process.env.DEADZONE_URL || "http://127.0.0.1:5188";
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const snap = (name) => page.screenshot({ path: join(dir, name + ".png") });
  const state = () =>
    page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const screen = (s) =>
    page.locator('dialog[open][data-screen="' + s + '"]').waitFor();
  await page.goto(url);
  await screen("title");
  assert.equal(await page.locator("canvas").count(), 0);
  const sizes = [
    [360, 640],
    [768, 1024],
    [1000, 600],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await snap("title-" + width);
    assert(
      await page
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await click("Play");
    await screen("mode");
    assert(await btn("Endless").isDisabled());
    await click("Campaign");
    await screen("setup");
    assert(
      await page
        .getByLabel("Site", { exact: true })
        .locator('option[value="freight-depot"]')
        .evaluate((option) => option.disabled && option.matches(":disabled")),
    );
    await snap("setup-" + width);
    assert(
      await page
        .locator("dialog")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    await click("Back");
    await click("Back");
  }
  await page.setViewportSize({ width: 1000, height: 600 });
  await click("How to Play");
  await page.keyboard.press("Escape");
  assert.equal(
    await btn("How to Play").evaluate((b) => b === document.activeElement),
    true,
  );
  await click("Settings");
  await page.getByLabel("Large combat HUD").check();
  await page.getByLabel("Reduce motion").check();
  await snap("settings");
  await page.reload();
  await click("Settings");
  assert(await page.getByLabel("Large combat HUD").isChecked());
  assert(await page.getByLabel("Reduce motion").isChecked());
  await click("Reset to defaults");
  await click("Back");
  await click("Play");
  await click("Campaign");
  await page.getByLabel("Site", { exact: true }).evaluate((select) => {
    select.value = "freight-depot";
    select.dispatchEvent(new Event("change"));
  });
  await click("Start run");
  await screen("setup");
  assert.equal(await page.locator("canvas").count(), 0);
  await page.getByLabel("Site", { exact: true }).selectOption("salvage-yard");
  await page.getByLabel("Difficulty").selectOption("easy");
  await page.getByLabel("Weapon").selectOption("rapid-carbine");
  await click("Start run");
  await page.evaluate(() => step());
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      step();
    });
    await snap("hud-" + width);
    assert(
      await page
        .locator(".life")
        .evaluate(
          (el) =>
            el.getBoundingClientRect().right <
            document.querySelector(".loadout").getBoundingClientRect().left,
        ),
    );
  }
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.evaluate(() => step());
  await page.evaluate(() => {
    for (let i = 0; i < 7; i++) step(5000 / 60);
  });
  assert.match(
    await page.locator(".warning").textContent(),
    /Enemy entry · [01]\.\d s/,
  );
  await snap("combat");
  await page.keyboard.down("w");
  await page.keyboard.press("Escape");
  await screen("pause");
  assert.deepEqual((await state()).heldKeys, []);
  await page.keyboard.up("w");
  await snap("pause");
  await click("Settings");
  await page.keyboard.press("w");
  assert.deepEqual((await state()).heldKeys, []);
  await click("Back");
  await click("Restart");
  await click("Cancel");
  await screen("pause");
  await page.evaluate(() => {
    window.loss = document
      .querySelector("canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    loss.loseContext();
  });
  await page.waitForFunction(
    () => !JSON.parse(render_game_to_text()).canResume,
  );
  await page.evaluate(() => loss.restoreContext());
  await page.waitForFunction(() => JSON.parse(render_game_to_text()).canResume);
  assert.equal((await state()).state, "paused");
  await click("Resume");
  await page.evaluate(() => step());
  // Drive actual input and the existing fixed-step frame callback. No simulation state writes.
  const installDriver = async () =>
    page.evaluate(async () => {
      const { coverDistance } = await import("/src/combat/combat.ts");
      const { campaignMaps } = await import("/src/content/campaign.ts");
      window.advanceCombat = (fight) => {
        const surface = document.querySelector("canvas");
        const bounds = surface.getBoundingClientRect();
        for (let i = 0; i < 100; i++) {
          if (!window.render_game_to_text) return;
          const p = JSON.parse(render_game_to_text()).player;
          if (p.run.state !== "active") return;
          if (fight) {
            const visible = p.enemies
              .filter((e) => e.health > 0)
              .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.z - p.z) }))
              .sort((a, b) => a.d - b.d)
              .find(
                ({ e, d }) =>
                  d > 0 &&
                  coverDistance(
                    p,
                    (e.x - p.x) / d,
                    (e.z - p.z) / d,
                    d,
                    campaignMaps[0],
                  ) === Infinity,
              );
            if (visible && (p.run.eliminated >= 2 || visible.d < 1.24)) {
              const { e, d } = visible;
              const dx = e.x - p.x,
                dz = e.z - p.z,
                f = 40 / Math.max(1, d);
              surface.dispatchEvent(
                new PointerEvent("pointerdown", {
                  clientX: bounds.width / 2 + ((dx - dz) * f) / Math.sqrt(2),
                  clientY: bounds.height / 2 + ((dx + dz) * f) / Math.sqrt(6),
                  isPrimary: true,
                  pointerId: 1,
                  buttons: 1,
                  button: 0,
                  bubbles: true,
                }),
              );
            } else
              surface.dispatchEvent(
                new PointerEvent("pointerup", {
                  isPrimary: true,
                  pointerId: 1,
                  bubbles: true,
                }),
              );
            if (!p.combat.magazine && !p.combat.reload)
              for (const type of ["keydown", "keyup"])
                surface.dispatchEvent(
                  new KeyboardEvent(type, { code: "KeyR", bubbles: true }),
                );
          }
          step((5 * 1000) / 60);
        }
      };
    });
  await installDriver();
  let shops = 0;
  for (let i = 0; i < 300; i++) {
    await page.evaluate(() => advanceCombat(true));
    if (await page.locator('dialog[open][data-screen="result"]').count()) break;
    if (await page.locator('dialog[open][data-screen="shop"]').count()) {
      const p = (await state()).player;
      if (shops === 0) {
        await snap("shop");
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Pause", exact: true })
          .click();
        await click("Settings");
        await click("Back");
        await click("Resume");
        await page.evaluate(() => step());
        await screen("shop");
      }
      const offer = page.getByRole("button", {
        name:
          p.run.damageLevel < 2
            ? /^Damage upgrade/
            : p.health < 90
              ? /^Field dressing/
              : /^Ammunition/,
      });
      if (await offer.isEnabled()) {
        const old = p.run.currency;
        await offer.focus();
        await offer.evaluate((b) => {
          b.click();
          b.click();
        });
        await page.evaluate(() => step(40));
        const focused = await page.evaluate(
          () => document.activeElement.dataset.action,
        );
        assert.equal(
          focused,
          (await offer.isEnabled())
            ? await offer.getAttribute("data-action")
            : "next",
        );
        const after = (await state()).player.run.currency;
        assert.equal(
          old - after,
          Number((await offer.textContent()).match(/(\d+) supplies/)[1]),
        );
      }
      await click("Start next wave");
      await page.evaluate(() => step(40));
      shops++;
    }
  }
  await screen("result");
  assert.equal(await page.locator("h1").textContent(), "Site secured");
  assert.equal(shops, 9);
  await snap("victory");
  await click("Retry");
  await page.evaluate(() => step());
  const fresh = (await state()).player;
  assert.equal(fresh.run.wave, 1);
  assert.equal(fresh.run.currency, 0);
  assert.equal(fresh.health, 100);
  for (let i = 0; i < 50 && (await page.locator("canvas").count()); i++)
    await page.evaluate(() => advanceCombat(false));
  await screen("result");
  assert.equal(await page.locator("h1").textContent(), "Defeated");
  await snap("defeat");
  await click("Main menu");
  assert.equal(await page.locator("canvas").count(), 0);
  await page.evaluate(() => {
    const key = "deadzone.progression";
    const save = JSON.parse(localStorage.getItem(key));
    if (save.campaign[0].mapId !== "salvage-yard")
      throw Error("Missing earned record");
    for (const [mapId, eliminations] of [
      ["pumping-station", 55],
      ["freight-depot", 68],
    ])
      save.campaign.push({ ...save.campaign[0], mapId, eliminations });
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await click("Play");
  await click("Endless");
  await page.getByLabel("Difficulty").selectOption("easy");
  await page.getByLabel("Weapon").selectOption("rapid-carbine");
  await click("Start run");
  await page.evaluate(() => step());
  await click("Pause");
  await click("Restart");
  await click("Restart");
  await page.evaluate(() => step());
  assert.equal((await state()).player.run.wave, 1);
  assert.equal((await state()).player.run.currency, 0);
  assert.equal(await page.locator("canvas").count(), 1);
  await installDriver();
  for (let i = 0; i < 40 && (await state()).player.run.state === "active"; i++)
    await page.evaluate(() => advanceCombat(true));
  await screen("shop");
  await click("Start next wave");
  await page.evaluate(() => step(40));
  assert.equal((await state()).player.run.wave, 2);
  await click("Pause");
  await click("Main menu");
  await click("Main menu");
  await screen("title");
  await click("Play");
  await click("Reset progress");
  await click("Reset progress");
  assert(await btn("Endless").isDisabled());
  await page.reload();
  await click("Play");
  assert(await btn("Endless").isDisabled());
  assert.deepEqual(errors, []);
  console.log(
    channel,
    "passed",
    shops,
    "shops, earned Salvage Yard victory, defeat, retry, fixture-unlocked Endless, context recovery and six layouts.",
    dir,
  );
} finally {
  await browser.close();
}
