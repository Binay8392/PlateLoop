import { useState } from "react";
import { db, checked, categories, type Row, type Run } from "./rescue";
function fields(row: Row = {}, schema: Record<string, string | string[]>) {
  return (
    <div className="fields">
      {Object.entries(schema).map(([name, type]) => {
        let value = row[name] ?? "";
        if (value && type === "datetime-local") {
          const date = new Date(value);
          value = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        }
        return (
          <label key={name}>
            {name.replaceAll("_", " ")}
            {Array.isArray(type) ? (
              <select name={name} defaultValue={String(value || type[0])}>
                {type.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            ) : (
              <input
                required={!["description", "exclusions"].includes(name)}
                type={type}
                step="any"
                name={name}
                defaultValue={String(value)}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
const locationFields = {
  address: "text",
  latitude: "number",
  longitude: "number",
};
const list = (s: string) =>
  s
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export function Profile({ p, org, run }: { p: Row; org?: Row; run: Run }) {
  const ngo = p.role === "RECIPIENT" && org;
  return (
    <article>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const { name, alerts, available, ...rest } = Object.fromEntries(
            new FormData(e.currentTarget),
          ) as Record<string, string>;
          run(async () => {
            if (ngo)
              await checked(
                await db
                  .from("organizations")
                  .update({
                    ...rest,
                    exclusions: list(rest.exclusions),
                    vegetarian: !!rest.vegetarian,
                  })
                  .eq("id", org.id),
              );
            await checked(
              await db
                .from("profiles")
                .update({ name, alerts: !!alerts, available: !!available })
                .eq("id", p.id),
            );
          });
        }}
      >
        {fields(p, { name: "text" })}
        {["available", "alerts"].map((k) => (
          <label key={k}>
            <input type="checkbox" name={k} defaultChecked={p[k]} />
            {k === "alerts"
              ? "Receive status notifications"
              : "Available for new rescues"}
          </label>
        ))}
        {ngo && (
          <>
            <p>
              Daily capacity in servings · hours in UTC · comma-separated
              allergen exclusions · demand is your preferred category.
            </p>
            {fields(org, {
              ...locationFields,
              capacity: "number",
              opens: "time",
              closes: "time",
              exclusions: "text",
              demand: ["", ...categories],
            })}
            <label>
              <input
                type="checkbox"
                name="vegetarian"
                defaultChecked={org.vegetarian}
              />
              Vegetarian only
            </label>
          </>
        )}
        <button className="primary">Save profile</button>
      </form>
    </article>
  );
}
async function compress(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8000000
  )
    throw Error("Choose JPEG, PNG or WebP images under 8 MB.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
export function Assistant() {
  const [answer, set] = useState("");
  return (
    <article>
      <h3>Food assistant</h3>
      <p>
        Optional AI suggestions. Confirm all details yourself. Never use AI to
        assess safety or set expiry. Only share non-sensitive information with
        Gemini.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          set("Preparing suggestions…");
          try {
            const file = form.get("image") as File;
            const { data, error } = await db.functions.invoke("assistant", {
              body: {
                prompt: form.get("prompt"),
                image: file.size
                  ? (await compress(file)).split(",")[1]
                  : undefined,
              },
            });
            if (error || !data?.answer) throw Error();
            set(data.answer);
          } catch {
            set(
              "Assistant unavailable. Enter details manually and consult your local food safety guidance.",
            );
          }
        }}
      >
        <label>
          Question or donation notes in English, Hindi or Bengali
          <textarea name="prompt" maxLength={1500} required />
        </label>
        <label>
          Optional photo
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
        <button>Ask assistant</button>
      </form>
      <p role="status">{answer}</p>
    </article>
  );
}
export function FoodForm({
  edit,
  id,
  run,
  done,
}: {
  edit?: Row;
  id: string;
  run: Run;
  done: () => void;
}) {
  const [busy, set] = useState(false);
  return (
    <>
      <article>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const payload: Row = Object.fromEntries(form);
            set(true);
            run(async () => {
              try {
                const files = (form.getAll("images") as File[]).filter(
                  (x) => x.size,
                );
                if (files.length > 4) throw Error("Maximum four photos");
                payload.photos = files.length ? [] : (edit?.photos ?? []);
                for (const file of files) {
                  const path = id + "/" + crypto.randomUUID() + ".jpg";
                  const blob = await (await fetch(await compress(file))).blob();
                  await checked(
                    await db.storage.from("rescue-images").upload(path, blob),
                  );
                  payload.photos.push(path);
                }
                delete payload.images;
                for (const k of [
                  "prepared_at",
                  "pickup_from",
                  "pickup_deadline",
                ])
                  payload[k] = new Date(payload[k]).toISOString();
                payload.allergens = list(payload.allergens);
                payload.vegetarian = payload.vegetarian === "Vegetarian";
                payload.declared = true;
                await checked(
                  await db.rpc("publish_food", {
                    payload,
                    item: edit?.id ?? null,
                  }),
                );
                done();
              } finally {
                set(false);
              }
            });
          }}
        >
          <h3>Food details</h3>
          {fields(
            {
              ...edit,
              vegetarian:
                edit?.vegetarian === false ? "Non-vegetarian" : "Vegetarian",
            },
            {
              food_name: "text",
              category: categories,
              description: "text",
              vegetarian: ["Vegetarian", "Non-vegetarian"],
              quantity: "number",
              unit: ["KG", "SERVINGS"],
            },
          )}
          <label>
            Up to four photos · replaces existing photos
            <input
              type="file"
              multiple
              name="images"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <h3>Pickup and safety</h3>
          <p>
            Local times. Pickup deadline is the final expiry time for delivery.
            Temperature in °C. List allergens separated by commas or declare
            “none”.
          </p>
          {fields(edit, {
            ...locationFields,
            prepared_at: "datetime-local",
            pickup_from: "datetime-local",
            pickup_deadline: "datetime-local",
            storage_type: ["AMBIENT", "REFRIGERATED", "FROZEN", "HOT_HOLD"],
            temperature: "number",
            packaging: "text",
            allergens: "text",
          })}
          {[
            "I checked handling, packaging and storage conditions.",
            "I confirm the declared allergens and safe delivery window.",
          ].map((k) => (
            <label key={k}>
              <input required type="checkbox" />
              {k}
            </label>
          ))}
          <p>Platform checks do not certify food safety.</p>
          <button disabled={busy} className="primary">
            {busy ? "Uploading…" : edit ? "Save changes" : "Publish donation"}
          </button>
        </form>
      </article>
      <Assistant />
    </>
  );
}
