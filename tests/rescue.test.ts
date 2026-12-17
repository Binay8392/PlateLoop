import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
it("authorizes registration, ranks safely, serializes competing claims and consumes handoffs once", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;grant usage on schema auth to authenticated;",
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
    const [d, n, v, a, m] = Array.from({ length: 5 }, () =>
      crypto.randomUUID(),
    );
    for (const [id, role] of [
      [d, "PROVIDER"],
      [n, "RECIPIENT"],
      [v, "VOLUNTEER"],
      [a, "ADMIN"],
      [m, "RECIPIENT"],
    ])
      await db.query("insert into auth.users values($1,$2,$3)", [
        id,
        id + "@test.org",
        { role },
      ]);
    const run = async (sql: string) => (await db.query(sql)).rows;
    const as = async (id: string) =>
      db.exec("set role authenticated;set app.uid='" + id + "'");
    await as(a);
    expect(await run("select my_role() r")).toEqual([{ r: "PROVIDER" }]);
    await expect(run("update profiles set role='ADMIN'")).rejects.toThrow();
    await db.exec(
      "reset role;update profiles set role='ADMIN' where id='" +
        a +
        "';insert into admin_grants select id from profiles where role='ADMIN';update profiles set available=true;update organizations set address='Center',capacity=10,latitude=12,longitude=77,opens='00:00',closes='24:00'",
    );
    await as(d);
    const payload = {
      food_name: "Rice",
      category: "COOKED_MEAL",
      unit: "KG",
      quantity: 4,
      address: "Kitchen",
      temperature: 65,
      packaging: "sealed",
      latitude: 12,
      longitude: 77,
      declared: true,
      vegetarian: true,
      allergens: ["milk"],
      photos: [],
      storage_type: "HOT_HOLD",
      prepared_at: "yesterday",
      pickup_from: "yesterday",
      pickup_deadline: new Date(Date.now() + 86400000),
    };
    const item = (
      await db.query<{ id: string }>("select publish_food($1) id", [payload])
    ).rows[0].id;
    const rank = () => run("select * from recommendations('" + item + "')");
    expect(await rank()).toHaveLength(0);
    await expect(
      run("select approve_ngo(id,true) from organizations"),
    ).resolves.toHaveLength(0);
    await as(a);
    await run("select approve_ngo(id,true) from organizations");
    await as(d);
    expect(await rank()).toHaveLength(2);
    await as(n);
    await run("update organizations set exclusions='{milk}'");
    expect(await rank()).toHaveLength(0);
    await run("update organizations set exclusions='{}',capacity=7");
    expect(await rank()).toHaveLength(0);
    await run("update organizations set capacity=10");
    const act = async (action: string, code = "") =>
      (
        await db.query<{ result: string }>("select handoff($1,$2,$3) result", [
          item,
          action,
          code,
        ])
      ).rows[0].result;
    await as(m);
    await act("REJECTED");
    expect(await rank()).toHaveLength(0);
    await as(d);
    expect(await rank()).toHaveLength(1);
    await as(n);
    const attempts = await Promise.allSettled([
      act("ACCEPTED"),
      act("ACCEPTED"),
    ]);
    expect(attempts.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    await as(m);
    await expect(act("ACCEPTED")).rejects.toThrow();
    await as(v);
    await act("VOLUNTEER_ASSIGNED");
    await expect(act("TOKEN")).rejects.toThrow();
    await as(d);
    const token = await act("TOKEN");
    await as(v);
    await expect(act("VERIFY", "bad")).rejects.toThrow();
    await as(n);
    await run("update organizations set exclusions='{MILK}'");
    await as(v);
    await expect(act("VERIFY", token)).rejects.toThrow(/Unsafe dispatch/);
    await as(n);
    await run("update organizations set exclusions='{}'");
    await as(v);
    await act("VERIFY", token);
    await expect(act("VERIFY", token)).rejects.toThrow();
    await act("IN_TRANSIT");
    await expect(act("VERIFY", token)).rejects.toThrow();
    await as(n);
    const delivery = await act("TOKEN");
    await as(v);
    await act("VERIFY", delivery);
    await as(n);
    await act("COMPLETED");
    await db.query("select distribute($1,3)", [item]);
    await expect(db.query("select distribute($1,2)", [item])).rejects.toThrow();
    expect(await run("select kg::int from impact()")).toEqual([{ kg: 4 }]);
  } finally {
    await db.close();
  }
}, 30000);
