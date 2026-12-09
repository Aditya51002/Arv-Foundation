import { test, expect } from "@playwright/test";

const TEST_USER = {
  username: "E2E Volunteer User",
  email: "e2e-user@test.org",
  phone: "9876543210",
  password: "UserStrongPass123!",
};

const ADMIN_CREDS = {
  email: process.env.E2E_ADMIN_EMAIL || "e2e-admin@test.org",
  password: process.env.E2E_ADMIN_PASSWORD || "AdminStrongPass123!",
};

test.describe.serial("ARV Foundation Launch Smoke Tests", () => {
  test("1. Contact form submission with privacy consent", async ({ page }) => {
    await page.goto("/contact");
    const main = page.locator("main");

    await main.locator('input[name="name"]').fill("E2E Contact Person");
    await main.locator('input[name="email"]').fill("e2e-contact@test.org");
    await main.locator('input[name="phone"]').fill("9876543210");
    await main.locator('textarea[name="message"]').fill("Hello from E2E smoke test");
    await main.locator("#contact-privacy-consent").check();

    const dialogPromise = page.waitForEvent("dialog");
    const responsePromise = page.waitForResponse(
      (res) => res.url().includes("/api/contact") && res.request().method() === "POST"
    );

    await main.getByRole("button", { name: /send message/i }).click();

    const [res, dialog] = await Promise.all([responsePromise, dialogPromise]);
    expect(res.status()).toBe(201);
    expect(dialog.message().toLowerCase()).toContain("message sent");
    await dialog.accept();
  });

  test("2. Volunteer signup modal from home hero", async ({ page }) => {
    await page.goto("/");

    await page.locator("main").getByRole("button", { name: /volunteer/i }).first().click();

    await page.getByPlaceholder("Your name").fill("E2E Volunteer");
    await page.getByPlaceholder("Email", { exact: true }).fill("e2e-volunteer@test.org");
    await page.getByPlaceholder(/how you can help/i).fill("Weekend drives");
    await page.locator("#volunteer-privacy-consent").check();

    const dialogPromise = page.waitForEvent("dialog");
    const responsePromise = page.waitForResponse(
      (res) => res.url().includes("/api/volunteer") && res.request().method() === "POST"
    );

    await page.getByRole("button", { name: /^send$/i }).click();

    const [res, dialog] = await Promise.all([responsePromise, dialogPromise]);
    expect(res.status()).toBe(201);
    await dialog.accept();
  });

  test("3. User signup and login", async ({ page }) => {
    await page.goto("/signup");
    const main = page.locator("main");

    await main.locator('input[name="username"]').fill(TEST_USER.username);
    await main.locator('input[name="email"]').fill(TEST_USER.email);
    await main.locator('input[name="phone"]').fill(TEST_USER.phone);
    await main.locator('input[name="password"]').fill(TEST_USER.password);
    await main.locator("#signup-privacy-consent").check();

    const signupResPromise = page.waitForResponse(
      (res) => res.url().includes("/api/auth/signup") && res.request().method() === "POST"
    );
    await main.getByRole("button", { name: /sign up/i }).click();
    const signupRes = await signupResPromise;
    expect(signupRes.status()).toBe(201);

    await page.waitForURL("**/login", { timeout: 10000 });

    await main.locator('input[name="email"]').fill(TEST_USER.email);
    await main.locator('input[name="password"]').fill(TEST_USER.password);

    const loginResPromise = page.waitForResponse(
      (res) => res.url().includes("/api/auth/login") && res.request().method() === "POST"
    );
    await main.getByRole("button", { name: /^sign in$/i }).click();
    const loginRes = await loginResPromise;
    expect(loginRes.status()).toBe(200);

    await page.waitForURL("**/", { timeout: 10000 });
    const hasToken = await page.evaluate(() => Boolean(localStorage.getItem("arv_user_token")));
    expect(hasToken).toBe(true);
  });

  test("4. Logged-in user requests a certificate", async ({ page }) => {
    await page.goto("/login");
    const main = page.locator("main");

    await main.locator('input[name="email"]').fill(TEST_USER.email);
    await main.locator('input[name="password"]').fill(TEST_USER.password);
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/auth/login") && res.status() === 200
      ),
      main.getByRole("button", { name: /^sign in$/i }).click(),
    ]);
    await page.waitForURL("**/");

    await page.goto("/services");
    await page.locator("#certificate").getByRole("button").click();

    await main.getByPlaceholder("Your full name").fill(TEST_USER.username);
    await main.getByPlaceholder("you@example.com").fill(TEST_USER.email);
    await main.locator("select").nth(1).selectOption("Volunteer");
    await main.getByPlaceholder(/Food & Clothes Drive/i).fill("Sangam Cleanliness Drive");

    const dateInputs = main.locator('input[type="date"]');
    await dateInputs.nth(0).fill("2026-01-01");
    await dateInputs.nth(1).fill("2026-02-01");

    await main
      .getByPlaceholder(/Describe your contribution/i)
      .fill("Volunteered in food and river cleanup drive.");
    await main.locator("#certificate-privacy-consent").check();

    const dialogPromise = page.waitForEvent("dialog");
    const reqResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/certificates/request") && res.request().method() === "POST"
    );
    await main.getByRole("button", { name: /submit request/i }).click();

    const [reqRes, dialog] = await Promise.all([reqResPromise, dialogPromise]);
    expect(reqRes.status()).toBe(201);
    await dialog.accept();

    await page.waitForURL("**/my-certificates", { timeout: 10000 });
    await expect(main.getByText("Sangam Cleanliness Drive")).toBeVisible();
  });

  test("5. Admin logs in, approves certificate, and /verify confirms it is valid", async ({ page }) => {
    await page.goto("/login");
    const main = page.locator("main");

    await main.getByRole("button", { name: /^admin$/i }).click();
    await main.locator('input[name="email"]').fill(ADMIN_CREDS.email);
    await main.locator('input[name="password"]').fill(ADMIN_CREDS.password);

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/admin/login") && res.status() === 200
      ),
      main.getByRole("button", { name: /admin sign in/i }).click(),
    ]);

    await page.waitForURL("**/admin", { timeout: 10000 });
    await page.goto("/admin/certificates");

    await expect(main.getByText(TEST_USER.username)).toBeVisible();
    await main.getByRole("button", { name: /^approve$/i }).first().click();

    const dialogPromise = page.waitForEvent("dialog");
    const approveResPromise = page.waitForResponse(
      (res) => res.url().includes("/status") && res.request().method() === "PATCH"
    );

    await main.getByRole("button", { name: /confirm approval/i }).click();

    const [approveRes, dialog] = await Promise.all([approveResPromise, dialogPromise]);
    expect(approveRes.status()).toBe(200);
    const alertText = dialog.message();
    await dialog.accept();

    const approveBody = await approveRes.json();
    const certNumber = approveBody.certificateNumber || (alertText.match(/ARV\/\d{4}\/\d{4}/)?.[0] ?? "");
    expect(certNumber).toMatch(/^ARV\/\d{4}\/\d{4}$/);

    // Public verification page
    await page.goto(`/verify/${encodeURIComponent(certNumber)}`);
    await expect(main.getByText("Valid ARV Foundation Certificate")).toBeVisible();
    await expect(main.getByText(TEST_USER.username)).toBeVisible();
    await expect(main.getByText("Sangam Cleanliness Drive")).toBeVisible();
  });

  test("6. User requests password reset, follows mocked link, resets password, and logs in", async ({ page }) => {
    const newPassword = "E2eNewPassword9";
    await page.goto("/login");
    const main = page.locator("main");

    await main.getByRole("link", { name: /forgot password/i }).click();
    await page.waitForURL("**/forgot-password");

    await main.locator("#forgot-email").fill(TEST_USER.email);
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/auth/forgot-password") && res.status() === 200
      ),
      main.getByRole("button", { name: /send reset link/i }).click(),
    ]);

    await expect(main.getByText(/If an account exists for that email/i)).toBeVisible();

    const emailsRes = await page.request.get("http://127.0.0.1:5055/__e2e/emails");
    expect(emailsRes.status()).toBe(200);
    const { items } = await emailsRes.json();
    const resetEmail = [...items]
      .reverse()
      .find((m) => m.to === TEST_USER.email && /reset-password\?token=/.test(m.html || ""));
    expect(resetEmail).toBeTruthy();

    const urlMatch = resetEmail.html.match(/href="([^"]*\/reset-password\?token=[a-f0-9]{64})"/);
    expect(urlMatch).toBeTruthy();
    const resetUrl = new URL(urlMatch[1]);

    await page.goto(`${resetUrl.pathname}${resetUrl.search}`);
    // Verify token was stripped from the URL bar
    await page.waitForFunction(() => !window.location.search.includes("token="));

    await main.locator("#reset-new-password").fill(newPassword);
    await main.locator("#reset-confirm-password").fill(newPassword);

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/auth/reset-password") && res.status() === 200
      ),
      main.getByRole("button", { name: /^reset password$/i }).click(),
    ]);

    await expect(main.getByText(/Password updated/i)).toBeVisible();
    await page.waitForURL("**/login", { timeout: 10000 });

    await main.locator('input[name="email"]').fill(TEST_USER.email);
    await main.locator('input[name="password"]').fill(newPassword);
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/auth/login") && res.status() === 200
      ),
      main.getByRole("button", { name: /^sign in$/i }).click(),
    ]);

    await page.waitForURL("**/", { timeout: 10000 });
  });
});
