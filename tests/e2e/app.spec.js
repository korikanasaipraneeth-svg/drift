import { test, expect } from "@playwright/test";

test.describe("DRIFT Storefront & API Verification", () => {
  test("API health and products endpoints respond fast without 500s", async ({ request }) => {
    const t0 = Date.now();
    const healthRes = await request.get("/api/health");
    const healthMs = Date.now() - t0;
    expect(healthRes.status()).toBe(200);
    const healthBody = await healthRes.json();
    expect(healthBody).toBeTruthy();
    expect(healthMs).toBeLessThan(2000);

    const t1 = Date.now();
    const prodRes = await request.get("/api/shop/products");
    const prodMs = Date.now() - t1;
    expect(prodRes.status()).toBe(200);
    expect(prodMs).toBeLessThan(3000);
  });

  test("Landing page loads with zero console/page errors and good timing", async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const timing = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      return {
        domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
        loadEventEnd: Math.round(nav.loadEventEnd),
      };
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !e.includes("favicon"))).toEqual([]);
    expect(timing.domContentLoaded).toBeLessThan(10000);
  });

  test("Core storefront routes render without 500 errors", async ({ page }) => {
    const routes = ["/shop", "/cart", "/wishlist", "/compare", "/sign-in", "/sign-up", "/forgot-password"];
    for (const route of routes) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res.status(), `Route ${route} returned ${res.status()}`).toBeLessThan(500);
    }
  });

  test("Sign-in rejects invalid credentials", async ({ request }) => {
    const loginRes = await request.post("/api/auth/login", {
      data: { email: "invalid@example.com", password: "WrongPassword123!" },
    });
    expect(loginRes.status()).toBeGreaterThanOrEqual(400);
  });

  test("Protected routes /my/account and /admin do not crash", async ({ page }) => {
    const myRes = await page.goto("/my/account", { waitUntil: "domcontentloaded" });
    expect(myRes.status()).toBeLessThan(500);
    const adminRes = await page.goto("/admin", { waitUntil: "domcontentloaded" });
    expect(adminRes.status()).toBeLessThan(500);
  });
});
