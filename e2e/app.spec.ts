import { test, expect } from "@playwright/test";
for (const width of [375, 1280])
  test("landing and account navigation " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("https://local-test.invalid/**", (route) =>
      route.fulfill({ json: { kg: 0, servings: 0, completed: 0 } }),
    );
    await page.goto("/");
    await expect(page.getByText("Sustain Tomorrow.")).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByLabel("Toggle theme").click();
    await page.getByText("Join Replate").click();
    await expect(page.getByRole("heading", { name: "Register" })).toBeVisible();
    await expect(page.locator("option")).toHaveCount(3);
    await expect(page.locator("option[value=ADMIN]")).toHaveCount(0);
    await page.getByText("Forgot password").click();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toHaveCount(0);
  });
test("signup and resend target the hosted login page", async ({ page }) => {
  const calls: string[] = [];
  await page.route("https://local-test.invalid/**", (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname + " " + url.searchParams.get("redirect_to"));
    return route.fulfill({ json: {} });
  });
  await page.goto("/join");
  const target = new URL("/login", page.url()).href;
  await page.getByLabel("Name or organization").fill("Local test");
  await page.getByLabel("Email").fill("example@example.org");
  await page.getByLabel("Password").fill("test-placeholder");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("status")).toContainText("newest");
  await page.goto("/login#error=access_denied&error_code=otp_expired");
  await expect(page.getByRole("status")).toContainText("already used");
  await page.getByRole("button", { name: "Resend confirmation" }).click();
  await page.getByLabel("Email").fill("example@example.org");
  await page.getByRole("button", { name: "Resend confirmation" }).click();
  await expect(page.getByRole("status")).toContainText("newest");
  expect(calls).toContain("/auth/v1/signup " + target);
  expect(calls).toContain("/auth/v1/resend " + target);
  await page.goto("/reset#error_code=otp_expired");
  await expect(
    page.getByRole("heading", { name: "Forgot password" }),
  ).toBeVisible();
});
