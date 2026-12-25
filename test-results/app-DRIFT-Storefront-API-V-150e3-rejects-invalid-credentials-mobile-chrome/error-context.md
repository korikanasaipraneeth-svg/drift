# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.js >> DRIFT Storefront & API Verification >> Sign-in rejects invalid credentials
- Location: tests\e2e\app.spec.js:50:3

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: page.waitForResponse: Test timeout of 60000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - link "Back to DRIFT" [ref=e5] [cursor=pointer]:
          - /url: /
        - generic [ref=e9]:
          - heading "Welcome back." [level=1] [ref=e10]
          - paragraph [ref=e11]: Sign in to continue your journey with DRIFT.
          - generic [ref=e12]:
            - generic [ref=e13]:
              - generic [ref=e14]: Email address
              - textbox "Email address" [active] [required] [ref=e15]:
                - /placeholder: name@example.com
            - generic [ref=e16]:
              - generic [ref=e17]: Password
              - generic [ref=e18]:
                - textbox "Password" [required] [ref=e19]:
                  - /placeholder: Enter your password
                - button "Show password" [ref=e20] [cursor=pointer]
            - generic [ref=e24]:
              - generic [ref=e25] [cursor=pointer]:
                - checkbox "Remember me" [ref=e26]
                - generic [ref=e27]: Remember me
              - link "Forgot password?" [ref=e28] [cursor=pointer]:
                - /url: ""
            - button "Sign In" [ref=e29] [cursor=pointer]
            - generic [ref=e31]: OR
            - button "Continue with Google" [ref=e35] [cursor=pointer]
          - paragraph [ref=e42]:
            - text: New to DRIFT?
            - link "Create an account." [ref=e43] [cursor=pointer]:
              - /url: /sign-up
      - generic [ref=e44]:
        - generic [ref=e45]: © DRIFT International
        - link "Privacy & Terms" [ref=e50] [cursor=pointer]:
          - /url: /#contact
  - alert [ref=e51]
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
  54 |     const [loginRes] = await Promise.all([
> 55 |       page.waitForResponse((r) => r.url().includes("/api/auth/login")),
     |            ^ Error: page.waitForResponse: Test timeout of 60000ms exceeded.
  56 |       page.click('button[type="submit"]'),
  57 |     ]);
  58 |     expect(loginRes.status()).toBeGreaterThanOrEqual(400);
  59 |   });
  60 | 
  61 |   test("Protected routes /my/account and /admin do not crash", async ({ page }) => {
  62 |     const myRes = await page.goto("/my/account", { waitUntil: "domcontentloaded" });
  63 |     expect(myRes.status()).toBeLessThan(500);
  64 |     const adminRes = await page.goto("/admin", { waitUntil: "domcontentloaded" });
  65 |     expect(adminRes.status()).toBeLessThan(500);
  66 |   });
  67 | });
  68 | 
```