const { chromium } = require("playwright");
// Run with Playwright available in the development environment; targets the production preview.
const BASE_URL = process.env.LOGIN_TEST_URL || "http://localhost:3001";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const out = process.env.LOGIN_ARTIFACTS || "/tmp/onkar-login-artifacts";
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(BASE_URL);
    await p.getByLabel("Graphics quality").selectOption("high");
    await p.locator(".bv-scene canvas").waitFor();
    await p.waitForTimeout(5000);
    assert.equal(await p.locator("canvas").count(), 2);
    assert.deepEqual(errors, []);
    await p.screenshot({
      path: path.join(out, "bull-bear-desktop.png"),
      fullPage: true,
    });
    await p
      .locator(".bv-scene canvas")
      .evaluate((c) =>
        c.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
      );
    await p.waitForTimeout(200);
    assert.equal(await p.locator(".bv-scene").count(), 0);
    assert(
      await p
        .getByRole("button", { name: "Enter Trading Terminal" })
        .isEnabled(),
    );
    await p.close();
    const m = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    let models = 0;
    m.on("request", (r) => {
      if (r.url().includes(".glb")) models++;
    });
    await m.goto(BASE_URL);
    await m
      .getByRole("heading", { name: "Welcome Back", exact: true })
      .waitFor();
    await m.waitForTimeout(4100);
    await m.locator(".bv-models-ready").waitFor();
    assert.equal(await m.getByLabel("Graphics quality").inputValue(), "high");
    assert.equal(models, 2);
    assert.equal(await m.locator(".bv-scene canvas").count(), 1);
    await m.getByLabel("Graphics quality").selectOption("low");
    assert.equal(await m.locator(".bv-scene").count(), 0);
    await m.getByLabel("Graphics quality").selectOption("high");
    await m.locator(".bv-models-ready").waitFor();
    await m.screenshot({
      path: path.join(out, "bull-bear-mobile.png"),
      fullPage: true,
    });
    await m.close();
    const f = await browser.newPage({ reducedMotion: "reduce" });
    await f.route("**/login/*.webp", (r) => r.abort());
    await f.goto(BASE_URL);
    await f
      .getByRole("heading", { name: "Welcome Back", exact: true })
      .waitFor();
    assert(
      await f
        .getByRole("button", { name: "Enter Trading Terminal" })
        .isEnabled(),
    );
    await f.close();
    console.log(
      "PASS production WebGL, shader compilation, context loss, automatic mobile High graphics and manual Low fallback, missing image fallback; screenshots saved.",
    );
  } finally {
    await browser.close();
  }
})();
