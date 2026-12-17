import { test, expect } from "@playwright/test";
for (const type of ["signup", "email", "recovery"]) {
  test("six-digit " + type + " challenge", async ({ page }) => {
    const user = { id: crypto.randomUUID(), email: "otp@example.org" };
    const events: { path: string; data: Record<string, unknown> }[] = [];
    await page.clock.install();
    await page.route("https://local-test.invalid/**", async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      const data = req.postDataJSON() ?? {};
      if (path.startsWith("/auth/")) events.push({ path, data });
      if (path === "/auth/v1/verify") {
        if (data.token !== "012345")
          return route.fulfill({
            status: 403,
            json: {
              error_code: "otp_expired",
              msg: "Token has expired or is invalid",
            },
          });
        return route.fulfill({
          json: {
            user,
            access_token: "test-access",
            refresh_token: "test-refresh",
            token_type: "bearer",
            expires_in: 3600,
          },
        });
      }
      if (path === "/auth/v1/user") return route.fulfill({ json: user });
      if (path === "/rest/v1/profiles")
        return route.fulfill({
          json: { ...user, name: "Test", role: "PROVIDER" },
        });
      return route.fulfill({ json: path.startsWith("/rest/") ? [] : {} });
    });
    await page.goto(type === "signup" ? "/join" : "/login");
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    if (type === "signup") {
      await page.getByLabel("Name or organization").fill("Test");
      await page.getByLabel("Password").fill("fixture-only-password");
    } else
      await click(
        type === "email" ? "Sign in with email code" : "Forgot password",
      );
    await page.getByLabel("Email").fill(user.email);
    await click(type === "signup" ? "Register" : "Send code");
    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible();
    const path =
      "/auth/v1/" +
      { signup: "signup", email: "otp", recovery: "recover" }[type];
    expect(events[0].path).toBe(path);
    if (type === "email") expect(events[0].data.create_user).toBe(false);
    await expect(
      page.getByRole("button", { name: /Resend in/ }),
    ).toBeDisabled();
    const otp = page.getByLabel("Verification code");
    await otp.fill("123");
    await expect(
      page.getByRole("button", { name: "Verify code" }),
    ).toBeDisabled();
    await otp.fill("123456");
    await click("Verify code");
    await expect(page.getByRole("status")).toContainText("invalid or expired");
    await page.clock.runFor(61000);
    await click("Resend code");
    await expect(otp).toHaveValue("");
    expect(events.at(-1)?.path).toBe(
      type === "signup" ? "/auth/v1/resend" : path,
    );
    await otp.fill("012345");
    await click("Verify code");
    if (type === "recovery") {
      await page.getByLabel("New password").fill("new-fixture-password");
      await click("Reset password");
      await expect(page).toHaveURL(/\/$/);
      expect(
        events.some(
          (e) =>
            e.path === "/auth/v1/user" &&
            e.data.password === "new-fixture-password",
        ),
      ).toBe(true);
    }
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    expect(
      events.filter((e) => e.path === "/auth/v1/verify").at(-1)?.data,
    ).toMatchObject({ type, token: "012345", email: user.email });
  });
}
