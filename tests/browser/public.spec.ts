import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:3100\/)/, route => route.abort());
});

test("mobile menu exposes the evaluation journey", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Pricing", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Pricing", exact: true }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  await expect(page.getByText("$13 per benchmark", { exact: true })).toBeVisible();
});

test("selected package and recovery are visible during signup", async ({ page }) => {
  await page.goto("/pricing");
  await page.getByRole("link", { name: "Buy 3 credits" }).click();
  await expect(page).toHaveURL(/\/auth\/sign-up\?package=three$/);
  await expect(page.getByText(/\$39/)).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in\?package=three$/);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
});

test("reset tokens do not load third-party analytics", async ({ page }) => {
  const analytics: string[] = [];
  page.on("request", request => { if (/datafa\.st\/js|googletagmanager\.com\/gtag|vercel-scripts\.com|clarity\.ms|_vercel\/insights/.test(request.url())) analytics.push(request.url()); });
  await page.goto("/auth/reset-password?token=synthetic-test-token");
  await expect(page.getByLabel("New password", { exact: true })).toBeVisible();
  await page.getByLabel("New password", { exact: true }).click();
  await page.keyboard.press("Tab");
  await page.waitForLoadState("networkidle");
  expect(analytics).toEqual([]);
});

test("fictional sample remains clearly labelled and readable", async ({ page }) => {
  await page.goto("/sample-report");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/fictional/i).first()).toBeVisible();
});

test("checkout retries preserve their identity after a lost response", async ({ page }) => {
  const keys: string[] = [];
  await page.route("**/api/billing/checkout", async route => {
    keys.push(route.request().headers()["idempotency-key"]);
    await route.fulfill({ status: keys.length === 1 ? 500 : 200, contentType: "application/json", body: JSON.stringify(keys.length === 1 ? { error: "Temporary test failure" } : { url: "/auth/sign-up?package=intro" }) });
  });
  await page.goto("/");
  const checkout = page.getByRole("button", { name: "Run my first audit — $9", exact: true }).first();
  await checkout.click();
  await expect(page.getByRole("alert").filter({ hasText: "Temporary test failure" })).toHaveText("Temporary test failure");
  await checkout.click();
  await expect(page).toHaveURL(/\/auth\/sign-up\?package=intro$/);
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
});

test("an expired checkout rotates its key once and completed checkout clears it", async ({ page }) => {
  const keys: string[] = [];
  await page.route("**/api/billing/checkout", async route => {
    keys.push(route.request().headers()["idempotency-key"]);
    await route.fulfill(keys.length === 1
      ? { status: 409, json: { code: "checkout_expired" } }
      : { status: 200, json: { url: "/checkout/complete?session_id=cs_test_fixture" } });
  });
  await page.goto("/pricing");
  await page.getByRole("button", { name: "Buy first benchmark" }).click();
  await expect(page).toHaveURL(/\/checkout\/complete\?session_id=cs_test_fixture$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBeTruthy();
  expect(keys[1]).not.toBe(keys[0]);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("100q:guest-checkout-attempt"))).toBeNull();
});

test("the redesigned interactive report and its artwork load without overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Does AI recommend your brand\?/i);
  await page.getByRole("button", { name: "Action plan", exact: true }).click();
  await expect(page.getByText("Publish a warehouse-native analytics comparison").first()).toBeVisible();
  await expect.poll(() => page.locator('main img').evaluateAll(images =>
    images.some(img => img instanceof HTMLImageElement && img.currentSrc.includes("observatory") && img.naturalWidth > 0)
  )).toBeTruthy();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("the free checker displays the rate limit and allows a retry", async ({ page }) => {
  await page.route("**/api/tools/ai-readiness", route => route.fulfill({
    status: 429, json: { code: "rate_limited", error: "Check limit reached. Try again in an hour." },
  }));
  await page.goto("/ai-visibility-checker");
  await page.getByLabel("Website domain").fill("example.com");
  const run = page.getByRole("button", { name: "Run free check" });
  await run.click();
  await expect(page.getByText("Check limit reached. Try again in an hour.")).toBeVisible();
  await expect(run).toBeEnabled();
});
