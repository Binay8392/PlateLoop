import { test, expect } from "@playwright/test";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
// Single active page. Substitute only the Auth session and REST transport, running actual SQL and RLS.
test("donor form to NGO claim to verified volunteer delivery and impact", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const db = new PGlite();
  try {
    await db.exec(
      "create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql as $$select current_setting('app.uid',true)::uuid$$;grant usage on schema auth to authenticated;",
    );
    for (const file of readdirSync("supabase/migrations")
      .sort()
      .filter((x) => !x.includes("storage")))
      await db.exec(
        readFileSync("supabase/migrations/" + file, "utf8").replace(
          /CREATE EXTENSION.*;/,
          "",
        ),
      );
    const [donor, ngo, driver] = Array.from({ length: 3 }, () =>
      crypto.randomUUID(),
    );
    for (const [id, role] of [
      [donor, "PROVIDER"],
      [ngo, "RECIPIENT"],
      [driver, "VOLUNTEER"],
    ])
      await db.query("insert into auth.users values($1,$2,$3)", [
        id,
        id + "@test.org",
        { role, name: role },
      ]);
    await db.exec(
      "update profiles set available=true;update organizations set address='Center',capacity=10,latitude=12,longitude=77,opens='00:00',closes='24:00',verified=true",
    );
    await page.route("https://*.openstreetmap.org/**", (route) =>
      route.abort(),
    );
    await page.route("https://local-test.invalid/**", async (route) => {
      const req = route.request(),
        key = new URL(req.url()).pathname.split("/").pop()!;
      const args = req.postDataJSON() ?? {};
      const reads = [
        "profiles",
        "organizations",
        "food_listings",
        "notifications",
        "donation_status_history",
        "food_requirements",
      ];
      try {
        if (reads.includes(key)) {
          const result = await db.query("select * from " + key);
          return route.fulfill({
            json: key === "profiles" ? result.rows[0] : result.rows,
          });
        }
        if (key === "recommendations")
          return route.fulfill({
            json: (
              await db.query("select * from recommendations($1)", [args.item])
            ).rows,
          });
        if (key === "impact")
          return route.fulfill({
            json: (await db.query("select * from impact()")).rows[0],
          });
        const result =
          key === "publish_food"
            ? await db.query("select publish_food($1) v", [args.payload])
            : await db.query("select handoff($1,$2,$3) v", [
                args.item,
                args.action,
                args.code,
              ]);
        return route.fulfill({ json: (result.rows[0] as { v: string }).v });
      } catch (e) {
        return route.fulfill({ status: 400, json: { message: String(e) } });
      }
    });
    await page.goto("/");
    async function login(id: string) {
      await db.exec("set role authenticated;set app.uid='" + id + "'");
      await page.evaluate(
        (id) =>
          localStorage.setItem(
            "sb-local-test-auth-token",
            JSON.stringify({
              access_token: "local-placeholder",
              refresh_token: "local-placeholder",
              expires_at: Math.floor(Date.now() / 1000) + 3600,
              user: { id, email: id + "@test.org" },
            }),
          ),
        id,
      );
      await page.reload();
      await expect(
        page.getByRole("heading", { name: "Overview" }),
      ).toBeVisible();
    }
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    const open = async (id: string) => {
      await login(id);
      await page.locator("summary").click();
    };
    await login(donor);
    await click("Donate");
    const time = (minutes: number) =>
      new Date(Date.now() + minutes * 60000).toISOString().slice(0, 16);
    for (const [name, value] of Object.entries({
      food_name: "Rice",
      quantity: "4",
      address: "Kitchen",
      latitude: "12",
      longitude: "77",
      temperature: "65",
      allergens: "milk",
      packaging: "sealed",
      prepared_at: time(-60),
      pickup_from: time(-15),
      pickup_deadline: time(1440),
    }))
      await page.locator("[name=" + name + "]").fill(value);
    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await click("Publish donation");
    await expect(page.getByText("Rice · 4 KG")).toBeVisible();
    await open(ngo);
    await click("Accept");
    await expect(page.getByText("● ACCEPTED", { exact: false })).toBeVisible();
    await open(driver);
    await click("Take assignment");
    await expect(page.getByText("Release assignment")).toBeVisible();
    for (const [person, status] of [
      [donor, "PICKED_UP"],
      [ngo, "DELIVERED"],
    ]) {
      await open(person);
      await click("Generate handoff code");
      const token = await page.locator("code").innerText();
      await open(driver);
      await page.getByLabel("Manual code").fill(token);
      await click("Verify handoff");
      await expect(
        page.getByText("● " + status, { exact: false }),
      ).toBeVisible();
      if (person === donor) {
        await click("Start delivery");
        await expect(
          page.getByText("● IN_TRANSIT", { exact: false }),
        ).toBeVisible();
      }
    }
    await open(ngo);
    await click("I inspected and accepted the food · Complete");
    await expect(page.getByText("In stock:", { exact: false })).toBeVisible();
    await login(donor);
    await click("Impact");
    await expect(
      page.getByText("100% completed", { exact: false }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await db.close();
  }
});
