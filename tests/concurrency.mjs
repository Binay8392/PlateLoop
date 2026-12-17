import EmbeddedPostgres from "embedded-postgres";
import { readFileSync, readdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const server = new EmbeddedPostgres({
  databaseDir: mkdtempSync(tmpdir() + "/replate-"),
  port: 56549,
  user: "postgres",
  password: crypto.randomUUID(),
  persistent: false,
  autoRehydrateSymlinks: true,
});
await server.initialise();
await server.start();
const clients = [server.getPgClient(), server.getPgClient()];
try {
  await Promise.all(clients.map((c) => c.connect()));
  const [a, b] = clients;
  await a.query(
    "create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql as $$select current_setting('app.uid',true)::uuid$$;grant usage on schema auth to authenticated; create schema storage;create table storage.objects(bucket_id text,name text); create table storage.buckets(id text,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;create function storage.extension(text) returns text language sql as $$select split_part($1,'.',2)$$;",
  );
  for (const file of readdirSync("supabase/migrations").sort())
    await a.query(
      readFileSync("supabase/migrations/" + file, "utf8").replace(
        /CREATE EXTENSION.*;/,
        "",
      ),
    );
  const [d, n, m] = Array.from({ length: 3 }, () => crypto.randomUUID());
  for (const id of [d, n, m])
    await a.query("insert into auth.users values($1,$2,$3)", [
      id,
      id + "@test.org",
      { role: id === d ? "PROVIDER" : "RECIPIENT" },
    ]);
  await a.query(
    "update profiles set available=true;update organizations set verified=true,address='Office',capacity=50,latitude=12,longitude=77,opens='00:00',closes='24:00'",
  );
  const login = (c, id) =>
    c.query("set role authenticated;set app.uid='" + id + "'");
  await login(a, d);
  const data = {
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
  const item = (await a.query("select publish_food($1) id", [data])).rows[0].id;
  await Promise.all([login(a, n), login(b, m)]);
  const results = await Promise.allSettled(
    clients.map((c) => c.query("select handoff($1,'ACCEPTED')", [item])),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.match(
    results.find((x) => x.status === "rejected").reason.message,
    /Action unavailable/,
  );
  console.log("PASS: exactly one of two concurrent NGOs claimed the donation");
} finally {
  await Promise.all(clients.map((c) => c.end()));
  await server.stop();
}
