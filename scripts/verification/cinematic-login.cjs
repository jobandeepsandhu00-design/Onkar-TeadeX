const { chromium } = require("playwright");
// Run with Playwright available in the development environment; targets the production preview.
const BASE_URL = process.env.LOGIN_TEST_URL || "http://localhost:3001";
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let attempts = 0;
    await page.route("**/*.supabase.co/auth/v1/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/token")) {
        attempts++;
        await new Promise((r) => setTimeout(r, 150));
        return route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            error: "invalid_grant",
            error_description: "Invalid login credentials",
          }),
        });
      }
      if (url.includes("/signup"))
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: "confirmation-only",
            email: "preview@example.com",
            identities: [],
            aud: "authenticated",
            created_at: new Date().toISOString(),
          }),
        });
      return route.fulfill({ contentType: "application/json", body: "{}" });
    });
    await page.goto(BASE_URL);
    await page
      .getByRole("heading", { name: "Welcome Back", exact: true })
      .waitFor();
    assert.equal(await page.locator(".bv-scene").count(), 0);
    assert(
      await page.getByRole("button", { name: "Reduced motion" }).isDisabled(),
    );
    await page
      .getByLabel("Email address", { exact: true })
      .fill("preview@example.com");
    await page
      .getByLabel("Password", { exact: true })
      .fill("test-password-123");
    await page.getByRole("button", { name: "Show password" }).click();
    assert.equal(
      await page.locator("#otx-password").getAttribute("type"),
      "text",
    );
    await page.getByRole("button", { name: "Hide password" }).click();
    await page.locator("form").evaluate((el) => {
      el.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
      el.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    await page.getByRole("alert").waitFor();
    assert.equal(attempts, 1);
    assert(
      await page
        .getByText("Unable to sign in. Check your details and try again.")
        .isVisible(),
    );
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.getByText(/If this address has an account/).waitFor();
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Create Account", exact: true })
      .last()
      .click();
    await page
      .getByText("Check your email to confirm your account, then sign in.")
      .waitFor();
    assert.equal(await page.locator(".bv-login").count(), 1);
    assert.equal(
      await page.evaluate(() =>
        JSON.stringify(localStorage).includes("test-password-123"),
      ),
      false,
    );
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.getByLabel("Graphics quality").selectOption("low");
    await page.getByRole("button", { name: "Pause animation" }).click();
    const still = await page
      .locator(".bv-market")
      .evaluate((c) => c.toDataURL());
    await page.waitForTimeout(250);
    assert.equal(
      await page.locator(".bv-market").evaluate((c) => c.toDataURL()),
      still,
    );
    await page.getByRole("button", { name: "Resume animation" }).click();
    await page.waitForTimeout(300);
    assert.notEqual(
      await page.locator(".bv-market").evaluate((c) => c.toDataURL()),
      still,
    );
    assert.deepEqual(errors, []);
    await page.close();
    const p = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const now = Math.floor(Date.now() / 1000),
      id = "00000000-0000-4000-8000-000000000001";
    const jwt = [
      { alg: "HS256", typ: "JWT" },
      { sub: id, aud: "authenticated", role: "authenticated", exp: now + 3600 },
      "test",
    ]
      .map((v) => Buffer.from(JSON.stringify(v)).toString("base64url"))
      .join(".");
    await p.route("**/*.supabase.co/**", async (r) =>
      r.fulfill({
        contentType: "application/json",
        body: r.request().url().includes("/token")
          ? JSON.stringify({
              access_token: jwt,
              refresh_token: "preview-only",
              token_type: "bearer",
              expires_in: 3600,
              user: {
                id,
                email: "preview@example.com",
                aud: "authenticated",
                role: "authenticated",
                app_metadata: {},
                user_metadata: {},
                created_at: new Date().toISOString(),
              },
            })
          : "[]",
      }),
    );
    await p.route("**/api/**", (r) =>
      r.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          items: [],
          preferences: {
            push_enabled: false,
            voice_enabled: false,
            voice_volume: 0,
          },
        }),
      }),
    );
    await p.goto(BASE_URL);
    await p
      .getByLabel("Email address", { exact: true })
      .fill("preview@example.com");
    await p.getByLabel("Password", { exact: true }).fill("preview-password");
    await p.getByRole("button", { name: "Enter Trading Terminal" }).click();
    await p.getByRole("button", { name: "Access confirmed" }).waitFor();
    await p.locator(".otx-arrival").waitFor({ state: "attached" });
    assert.equal(await p.locator(".bv-login").count(), 0);
    await p.close();
    console.log(
      "PASS: duplicate submissions, invalid login, reset, confirmation-only registration, confirmed-session transition, password visibility/storage, reduced motion, pause/resume, 320/390/768/1440 layouts.",
    );
  } finally {
    await browser.close();
  }
})();
