# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.js >> DRIFT Storefront & API Verification >> Sign-in rejects invalid credentials
- Location: tests\e2e\app.spec.js:50:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=/invalid|failed|incorrect/i').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('text=/invalid|failed|incorrect/i').first() with timeout 5000ms
  - waiting for locator('text=/invalid|failed|incorrect/i').first()

```

```yaml
- main:
  - link "Back to DRIFT":
    - /url: /
  - heading "Welcome back." [level=1]
  - paragraph: Sign in to continue your journey with DRIFT.
  - text: Email address
  - textbox "Email address" [required]:
    - /placeholder: name@example.com
  - text: Password
  - textbox "Password" [required]:
    - /placeholder: Enter your password
  - button "Show password"
  - checkbox "Remember me"
  - text: Remember me
  - link "Forgot password?":
    - /url: /sign-in
  - button "Sign In"
  - text: OR
  - button "Continue with Google"
  - paragraph:
    - text: New to DRIFT?
    - link "Create an account.":
      - /url: /sign-up
  - text: © DRIFT International
  - link "Privacy & Terms":
    - /url: /#contact
- alert
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test.describe("DRIFT Storefront & API Verification", () => {
  4  |   test("API health and products endpoints respond fast without 500s", async ({ request }) => {
  5  |     const t0 = Date.now();
  6  |     const healthRes = await request.get("/api/health");
  7  |     const healthMs = Date.now() - t0;
  8  |     expect(healthRes.status()).toBe(200);
  9  |     const healthBody = await healthRes.json();
  10 |     expect(healthBody).toBeTruthy();
  11 |     expect(healthMs).toBeLessThan(2000);
  12 | 
  13 |     const t1 = Date.now();
  14 |     const prodRes = await request.get("/api/shop/products");
  15 |     const prodMs = Date.now() - t1;
  16 |     expect(prodRes.status()).toBe(200);
  17 |     expect(prodMs).toBeLessThan(3000);
  18 |   });
  19 | 
  20 |   test("Landing page loads with zero console/page errors and good timing", async ({ page }) => {
  21 |     const consoleErrors = [];
  22 |     const pageErrors = [];
  23 |     page.on("console", (msg) => {
  24 |       if (msg.type() === "error") consoleErrors.push(msg.text());
  25 |     });
  26 |     page.on("pageerror", (err) => pageErrors.push(err.message));
  27 | 
  28 |     await page.goto("/", { waitUntil: "domcontentloaded" });
  29 |     const timing = await page.evaluate(() => {
  30 |       const nav = performance.getEntriesByType("navigation")[0];
  31 |       return {
  32 |         domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
  33 |         loadEventEnd: Math.round(nav.loadEventEnd),
  34 |       };
  35 |     });
  36 | 
  37 |     expect(pageErrors).toEqual([]);
  38 |     expect(consoleErrors.filter((e) => !e.includes("favicon"))).toEqual([]);
  39 |     expect(timing.domContentLoaded).toBeLessThan(10000);
  40 |   });
  41 | 
  42 |   test("Core storefront routes render without 500 errors", async ({ page }) => {
  43 |     const routes = ["/shop", "/cart", "/wishlist", "/compare", "/sign-in", "/sign-up", "/forgot-password"];
  44 |     for (const route of routes) {
  45 |       const res = await page.goto(route, { waitUntil: "domcontentloaded" });
  46 |       expect(res.status(), `Route ${route} returned ${res.status()}`).toBeLessThan(500);
  47 |     }
  48 |   });
  49 | 
  50 |   test("Sign-in rejects invalid credentials", async ({ page }) => {
  51 |     await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
  52 |     await page.fill('input[type="email"]', "invalid@example.com");
  53 |     await page.fill('input[type="password"]', "WrongPassword123!");
  54 |     await page.click('button[type="submit"]');
> 55 |     await expect(page.locator("text=/invalid|failed|incorrect/i").first()).toBeVisible({ timeout: 5000 });
     |                                                                            ^ Error: expect(locator).toBeVisible() failed
  56 |   });
  57 | 
  58 |   test("Protected routes /my/account and /admin do not crash", async ({ page }) => {
  59 |     const myRes = await page.goto("/my/account", { waitUntil: "domcontentloaded" });
  60 |     expect(myRes.status()).toBeLessThan(500);
  61 |     const adminRes = await page.goto("/admin", { waitUntil: "domcontentloaded" });
  62 |     expect(adminRes.status()).toBeLessThan(500);
  63 |   });
  64 | });
  65 | 
```