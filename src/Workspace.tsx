import { FoodForm, Profile, Assistant } from "./Forms";
import { db, checked, factors, categories, type Row, type Run } from "./rescue";
import { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { haversineDistance } from "./features/matching/distance";
const Details = lazy(() => import("./Details"));
const titles: Record<string, string> = {
  ADMIN: "Administration",
  PROVIDER: "Donor",
  RECIPIENT: "NGO",
  VOLUNTEER: "Volunteer",
};
function Report({ rows, profile }: { rows: Row[]; profile: Row }) {
  const complete = rows.filter((r) => r.status === "COMPLETED");
  const total = (unit: string) =>
    complete.reduce(
      (s, r) => s + (r.unit === unit ? Number(r.quantity) : 0),
      0,
    );
  const kg = total("KG"),
    meals = kg * 2 + total("SERVINGS");
  const [weekly, setWeekly] = useState(false);
  function average(start: string, end: string) {
    const values = rows
      .filter((r) => r[start] && r[end])
      .map((r) => (Date.parse(r[end]) - Date.parse(r[start])) / 60000);
    return values.length
      ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) + " min"
      : "No data";
  }
  const trend: Record<string, number> = {};
  for (const r of complete) {
    const date = new Date(r.completed_at ?? r.updated_at);
    if (weekly)
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const month = date.toISOString().slice(0, weekly ? 10 : 7);
    trend[month] = (trend[month] || 0) + 1;
  }
  return (
    <>
      <div className="grid3">
        {Object.entries({
          Completed: complete.length,
          Kilograms: kg,
          "Estimated meals": meals,
        }).map(([name, n]) => (
          <article key={name}>
            <small>{name}</small>
            <h2>{+n.toFixed(2)}</h2>
          </article>
        ))}
      </div>
      <article>
        <h3>{weekly ? "Weekly" : "Monthly"} completions</h3>
        <button onClick={() => setWeekly(!weekly)}>
          Show {weekly ? "months" : "weeks"}
        </button>
        <p>
          Average listing to pickup · {average("created_at", "picked_up_at")}
          <br />
          Average pickup to delivery · {average("picked_up_at", "delivered_at")}
        </p>
        <p>
          Contributors to completed rescues ·{" "}
          {new Set(complete.map((r) => r.provider_id)).size} donors ·{" "}
          {new Set(complete.map((r) => r.recipient)).size} recipients ·{" "}
          {new Set(complete.map((r) => r.volunteer)).size} volunteers
        </p>
        {Object.entries(trend)
          .sort()
          .map(([month, n]) => (
            <div key={month}>
              {month} <progress max={complete.length} value={n} /> {n}
            </div>
          ))}
        <p>
          {rows.length ? Math.round((100 * complete.length) / rows.length) : 0}%
          completed · {rows.filter((r) => r.status === "EXPIRED").length}{" "}
          expired · {rows.filter((r) => r.status === "CANCELLED").length}{" "}
          cancelled
        </p>
        <p>
          Current filtered page only. One meal per serving or 0.5 kg. Estimated
          avoided emissions {(kg * 2.5).toFixed(1)} kg CO₂e at an illustrative
          2.5 kg CO₂e/kg of weighed food.
        </p>
        {profile.role === "VOLUNTEER" && complete.length > 0 && (
          <h3>
            Volunteer recognition · {profile.name} · {complete.length} confirmed
            deliveries
          </h3>
        )}
        <a
          download="replate.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(
              [
                "ID,Created,Status,Quantity,Unit",
                ...rows.map((r) =>
                  [r.id, r.created_at, r.status, r.quantity, r.unit].join(","),
                ),
              ].join("\n"),
            )
          }
        >
          Export CSV
        </a>{" "}
        <button onClick={() => print()}>Print / PDF</button>
      </article>
    </>
  );
}
export default function Workspace({ id }: { id: string }) {
  const [data, set] = useState<Row>(),
    [note, msg] = useState(""),
    [edit, change] = useState<Row>(),
    [page, jump] = useState(0);
  const [tab, select] = useState(
    location.pathname === "/donations/new" ? "Donate" : "Overview",
  );
  const [query, filter] = useState<Row>({}),
    [point, locate] = useState<number[]>();
  const refresh = useCallback(async () => {
    const p = await checked(
      await db.from("profiles").select("*").eq("id", id).single(),
    );
    if (!p) throw Error("Profile missing. Contact your administrator.");
    const admin = p.role === "ADMIN";
    if (admin && (await checked(await db.rpc("my_role"))) !== "ADMIN")
      throw Error("Administrator grant required");
    const read = async (table: string) =>
      (await checked(await db.from(table).select("*").limit(500))) ?? [];
    const [
      rows,
      alerts,
      orgs,
      users,
      reports,
      config,
      audit,
      requests,
      events,
    ] = await Promise.all([
      checked(
        await db
          .from("food_listings")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .range(page * 50, page * 50 + 49),
      ),
      checked(
        await db
          .from("notifications")
          .select("*")
          .order("id", { ascending: false })
          .limit(100),
      ),
      read("organizations"),
      admin ? read("profiles") : [],
      admin ? read("complaints") : [],
      admin ? read("platform_settings") : [],
      admin ? read("audit_logs") : [],
      read("food_requirements"),
      admin
        ? checked(
            await db
              .from("donation_status_history")
              .select("*")
              .order("id", { ascending: false })
              .limit(100),
          )
        : [],
    ]);
    set({
      now: Date.now(),
      audit,
      requests,
      p,
      rows,
      alerts,
      orgs,
      users,
      reports,
      config,
      events,
    });
  }, [id, page]);
  useEffect(() => {
    const load = () => refresh().catch((e) => msg(e.message));
    load();
    const channel = db
      .channel("rescue")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        load,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "food_listings" },
        load,
      )
      .subscribe();
    const timer = setInterval(load, 60000);
    return () => {
      clearInterval(timer);
      void db.removeChannel(channel);
    };
  }, [refresh]);
  useEffect(() => {
    if (note && data) {
      const timer = setTimeout(() => msg(""), 6000);
      return () => clearTimeout(timer);
    }
  }, [note, data]);
  const run: Run = async (fn) => {
    try {
      const result = await fn();
      msg(result || "Saved");
      await refresh();
    } catch (e) {
      msg((e as Error).message);
    }
  };
  if (!data)
    return note ? (
      <article role="alert">{note}</article>
    ) : (
      <div className="loading" />
    );
  const { p, orgs, config } = data,
    rows: Row[] = data.rows,
    alerts: Row[] = data.alerts,
    users: Row[] = data.users;
  const org = orgs[0],
    admin = p.role === "ADMIN",
    donor = p.role === "PROVIDER";
  const tabs = [
    "Overview",
    ...(p.role === "VOLUNTEER" ? [] : ["Requests"]),
    ...(donor ? ["Donate"] : []),
    "History",
    "Impact",
    "Notifications",
    "Profile",
    ...(admin ? ["Administration"] : []),
    "Assistant",
  ];
  const current = tabs.includes(tab) ? tab : "Overview";
  const coords =
    point ??
    (org?.latitude != null && !admin
      ? [org.latitude, org.longitude]
      : undefined);
  const items = rows
    .map((r): Row => ({
      ...r,
      km:
        coords && r.latitude != null
          ? haversineDistance(coords[0], coords[1], r.latitude, r.longitude)
          : undefined,
    }))
    .filter(
      (r) =>
        (!query.since || r.created_at.slice(0, 10) >= query.since) &&
        (!query.until || r.created_at.slice(0, 10) <= query.until) &&
        (!query.search ||
          [r.food_name, r.address]
            .join(" ")
            .toLowerCase()
            .includes(query.search.toLowerCase())) &&
        (!query.category || r.category === query.category) &&
        (!query.status || r.status === query.status) &&
        (!query.quantity || r.quantity >= +query.quantity) &&
        (!query.distance || r.km <= +query.distance) &&
        (!query.expiry ||
          Date.parse(r.pickup_deadline) <= data.now + query.expiry * 3600000) &&
        (current !== "History" ||
          admin ||
          [r.recipient, r.provider_id, r.volunteer].includes(id)),
    );
  return (
    <div className="shell">
      <aside>
        <small>{titles[p.role]}</small>
        <h3>{p.name}</h3>
        {tabs.map((t) => (
          <button
            key={t}
            className={current === t ? "active" : ""}
            onClick={() => {
              change(undefined);
              select(t);
            }}
          >
            {t} {t === "Notifications" && alerts.filter((a) => !a.seen).length}
          </button>
        ))}
      </aside>
      <section>
        <h2>{current}</h2>
        {note && (
          <div className="toast" role="status">
            {note}
          </div>
        )}
        {org && !admin && (
          <p>
            {org.verified
              ? "Verified NGO"
              : "Awaiting administrator verification"}{" "}
            · {p.available ? "Available" : "Unavailable"} · Update capacity and
            hours in Profile.
          </p>
        )}
        {p.role === "VOLUNTEER" && !p.available && (
          <p>Enable availability in Profile to see open pickups.</p>
        )}
        {current === "Profile" && <Profile {...{ p, org, run }} />}
        {current === "Requests" && (
          <article>
            {p.role === "RECIPIENT" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const values = Object.fromEntries(new FormData(form));
                  run(async () => {
                    await checked(
                      await db.from("food_requirements").insert({
                        ...values,
                        owner: id,
                        needed_by: new Date(
                          String(values.needed_by),
                        ).toISOString(),
                      }),
                    );
                    form.reset();
                  });
                }}
              >
                <label>
                  Category
                  <select name="category">
                    {categories.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Servings
                  <input required type="number" min={1} name="servings" />
                </label>
                <label>
                  Needed by
                  <input required type="datetime-local" name="needed_by" />
                </label>
                <button>Publish request</button>
              </form>
            )}
            {!data.requests.length && <p>No requests yet.</p>}
            {data.requests.map((x: Row) => (
              <p key={x.id}>
                {x.category} · {x.servings} servings ·{" "}
                {new Date(x.needed_by).toLocaleString()}{" "}
                {x.owner === id && (
                  <button
                    onClick={() =>
                      run(async () => {
                        await checked(
                          await db
                            .from("food_requirements")
                            .delete()
                            .eq("id", x.id),
                        );
                      })
                    }
                  >
                    Withdraw
                  </button>
                )}
              </p>
            ))}
          </article>
        )}
        {current === "Assistant" && <Assistant />}
        {current === "Donate" && (
          <FoodForm
            {...{ edit, id, run }}
            done={() => {
              change(undefined);
              jump(0);
              select("Overview");
            }}
          />
        )}
        {current === "Notifications" && (
          <>
            <button
              onClick={() =>
                run(async () => {
                  await checked(
                    await db
                      .from("notifications")
                      .update({ seen: true })
                      .eq("owner", id),
                  );
                })
              }
            >
              Mark all read
            </button>
            {!alerts.length && <p>No notifications yet.</p>}
            {alerts.map((a) => (
              <article key={a.id}>
                {a.message} · {new Date(a.created_at).toLocaleString()}{" "}
                {!a.seen && (
                  <button
                    onClick={() =>
                      run(async () => {
                        await checked(
                          await db
                            .from("notifications")
                            .update({ seen: true })
                            .eq("id", a.id),
                        );
                      })
                    }
                  >
                    Mark read
                  </button>
                )}
              </article>
            ))}
          </>
        )}
        {current === "Administration" && admin && (
          <>
            <article>
              <h3>Members ({users.length})</h3>
              {Object.entries(titles).map(([key, title]) => (
                <span key={key}>
                  {title} {users.filter((x) => x.role === key).length} ·{" "}
                </span>
              ))}
              {users.map((u) => (
                <p key={u.id}>
                  {u.name} · {u.email} · {u.role}
                </p>
              ))}
            </article>
            <article>
              <h3>NGO verification</h3>
              {orgs
                .filter((o: Row) => o.type === "NGO")
                .map((o: Row) => (
                  <div key={o.id}>
                    {o.name} · {o.address}
                    <button
                      onClick={() =>
                        run(async () => {
                          await checked(
                            await db.rpc("approve_ngo", {
                              org: o.id,
                              approved: !o.verified,
                            }),
                          );
                        })
                      }
                    >
                      {o.verified ? "Revoke" : "Approve"}
                    </button>
                  </div>
                ))}
            </article>
            <article>
              <h3>Safety and feedback</h3>
              {data.reports.map((r: Row) => (
                <p key={r.id}>
                  {r.listing} · {r.detail}{" "}
                  {r.resolved ? (
                    "Resolved"
                  ) : (
                    <button
                      onClick={() =>
                        run(async () => {
                          await checked(
                            await db
                              .from("complaints")
                              .update({ resolved: true })
                              .eq("id", r.id),
                          );
                        })
                      }
                    >
                      Resolve
                    </button>
                  )}
                </p>
              ))}
            </article>
            <article>
              <h3>Matching weights · total 100</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  run(async () => {
                    await checked(
                      await db
                        .from("platform_settings")
                        .update({
                          weights: factors.map((k) => Number(form.get(k))),
                          buffer_minutes: Number(form.get("buffer")),
                        })
                        .eq("id", true),
                    );
                  });
                }}
              >
                <div className="fields">
                  {[...factors, "buffer"].map((k, i) => (
                    <label key={k}>
                      {k === "buffer" ? "Safety buffer (minutes)" : k}
                      <input
                        type="number"
                        required
                        name={k}
                        defaultValue={
                          config[0]?.weights[i] ?? config[0]?.buffer_minutes
                        }
                      />
                    </label>
                  ))}
                </div>
                <button>Save settings</button>
              </form>
            </article>
            <article>
              <h3>Announcements</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  run(async () => {
                    await checked(
                      await db.rpc("announce", {
                        body: new FormData(form).get("body"),
                      }),
                    );
                    form.reset();
                  });
                }}
              >
                <label>
                  Message
                  <input required name="body" maxLength={500} />
                </label>
                <button>Notify members</button>
              </form>
              {data.audit.map((a: Row) => (
                <p key={a.id}>
                  {a.created_at} · {a.actor} · {a.event} · {a.subject}
                </p>
              ))}
            </article>
            <article>
              <h3>Latest transitions</h3>
              {data.events.map((r: Row) => (
                <p key={r.id}>
                  {r.created_at} · {r.listing} · {r.status} · {r.actor}
                </p>
              ))}
            </article>
          </>
        )}
        {["Overview", "History", "Impact"].includes(current) && (
          <>
            <article>
              <small>Filter this page</small>
              <div className="fields">
                {[
                  "search",
                  "category",
                  "status",
                  "quantity",
                  "distance",
                  "expiry",
                  "since",
                  "until",
                ].map((k, i) => {
                  const props = {
                    value: query[k] ?? "",
                    onChange: (
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLSelectElement
                      >,
                    ) => filter({ ...query, [k]: e.target.value }),
                  };
                  return (
                    <label key={k}>
                      {
                        [
                          "Food or address",
                          "Category",
                          "Status",
                          "Minimum quantity",
                          "Within km",
                          "Expires within hours",
                          "Created from",
                          "Created through",
                        ][i]
                      }
                      {i === 1 || i === 2 ? (
                        <select {...props}>
                          <option value="">All</option>
                          {(i === 1
                            ? categories
                            : [...new Set(rows.map((r) => r.status))]
                          ).map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          {...props}
                          type={i > 5 ? "date" : i ? "number" : "search"}
                          min="0"
                        />
                      )}
                    </label>
                  );
                })}
              </div>
              <button onClick={() => filter({})}>Clear</button>
              <button
                onClick={() =>
                  navigator.geolocation?.getCurrentPosition(
                    (x) => locate([x.coords.latitude, x.coords.longitude]),
                    (e) => msg(e.message),
                  )
                }
              >
                Use my location once
              </button>
            </article>
            {current === "Impact" ? (
              <Report
                rows={items.filter(
                  (r) =>
                    admin ||
                    [r.recipient, r.provider_id, r.volunteer].includes(id),
                )}
                profile={p}
              />
            ) : (
              <>
                {!items.length && (
                  <article>No donations match this view.</article>
                )}
                {items.map((r) => (
                  <article key={r.id}>
                    <small>
                      {r.status.replaceAll("_", " ")} · {r.category}
                    </small>
                    <h3>
                      {r.food_name} · {r.quantity} {r.unit}
                    </h3>
                    <p>
                      {r.address}{" "}
                      {r.km != null &&
                        " · " + r.km.toFixed(1) + " km straight line"}{" "}
                      ·{" "}
                      {Math.ceil(
                        (Date.parse(r.pickup_deadline) - data.now) / 60000,
                      ) > 0
                        ? Math.ceil(
                            (Date.parse(r.pickup_deadline) - data.now) / 60000,
                          ) + " min until expiry"
                        : "Window closed"}
                    </p>
                    <Suspense>
                      <Details
                        {...{ r, p, run }}
                        edit={() => {
                          change(r);
                          select("Donate");
                        }}
                      />
                    </Suspense>
                  </article>
                ))}
              </>
            )}
            <button disabled={!page} onClick={() => jump(page - 1)}>
              Previous
            </button>{" "}
            Page {page + 1}{" "}
            <button disabled={rows.length < 50} onClick={() => jump(page + 1)}>
              Next
            </button>
          </>
        )}
      </section>
    </div>
  );
}
