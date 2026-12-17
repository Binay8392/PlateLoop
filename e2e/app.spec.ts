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
