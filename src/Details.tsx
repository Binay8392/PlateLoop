import { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { db, checked, factors, type Row, type Run } from "./rescue";
import "leaflet/dist/leaflet.css";
function MapView({ r }: { r: Row }) {
  const [eta, setEta] = useState(""),
    [position, setPosition] = useState<[number, number]>();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let clean = () => {},
      active = true;
    import("leaflet").then((L) => {
      if (!active) return;
      const center: [number, number] = [r.latitude, r.longitude];
      const map = L.map(ref.current!, { zoomAnimation: false }).setView(
        center,
        14,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);
      L.circleMarker(center, { color: "#007953" })
        .addTo(map)
        .bindTooltip("Pickup")
        .openTooltip();
      if (position)
        L.circleMarker(position, { color: "blue" })
          .addTo(map)
          .bindTooltip("Your position");
      if (r.dest_lat != null) {
        const dest: [number, number] = [r.dest_lat, r.dest_lon];
        L.circleMarker(dest, { color: "#db7137" })
          .addTo(map)
          .bindTooltip("Delivery");
        map.fitBounds([center, dest], {
          padding: [25, 25],
          maxZoom: 15,
          animate: false,
        });
        const base = import.meta.env.VITE_OSRM_URL;
        if (base)
          fetch(
            base +
              "/route/v1/driving/" +
              center[1] +
              "," +
              center[0] +
              ";" +
              dest[1] +
              "," +
              dest[0] +
              "?overview=full&geometries=geojson",
          )
            .then((x) => x.json())
            .then((x) => {
              if (!active) return;
              const route = x.routes[0];
              L.geoJSON(route.geometry).addTo(map);
              setEta(
                (route.distance / 1000).toFixed(1) +
                  " km · " +
                  Math.ceil(route.duration / 60) +
                  " min estimated drive",
              );
            })
            .catch(() => setEta("Route unavailable"));
      }
      clean = () => map.remove();
    });
    return () => {
      active = false;
      clean();
    };
  }, [r.latitude, r.longitude, r.dest_lat, r.dest_lon, position]);
  return (
    <>
      <div ref={ref} style={{ height: 250 }} />
      <p>{eta}</p>
      {r.active && (
        <button
          onClick={() =>
            navigator.geolocation?.getCurrentPosition(
              (x) => setPosition([x.coords.latitude, x.coords.longitude]),
              (e) => setEta(e.message),
            )
          }
        >
          Show my position once
        </button>
      )}
    </>
  );
}
export default function Details({
  r,
  p,
  run,
  edit,
}: {
  r: Row;
  p: Row;
  run: Run;
  edit: () => void;
}) {
  const [open, toggle] = useState(location.pathname.split("/")[2] === r.id),
    [events, set] = useState<Row[]>([]),
    [matches, rank] = useState<Row[]>([]),
    [urls, images] = useState<string[]>([]),
    [token, show] = useState(""),
    [error, warn] = useState("");
  const status = r.status,
    offer = ["AVAILABLE", "MATCHED"].includes(status),
    donor = p.id === r.provider_id,
    recipient = p.id === r.recipient,
    volunteer = p.id === r.volunteer;
  useEffect(() => {
    if (!open) return;
    let active = true;
    async function load() {
      const history = await checked(
        await db
          .from("donation_status_history")
          .select("*")
          .eq("listing", r.id)
          .order("id"),
      );
      const scores = offer
        ? await checked(await db.rpc("recommendations", { item: r.id }))
        : [];
      const signed = r.photos?.length
        ? await checked(
            await db.storage
              .from("rescue-images")
              .createSignedUrls(r.photos, 600),
          )
        : [];
      if (active) {
        set(history ?? []);
        rank(scores ?? []);
        images(
          signed?.flatMap((x) => (x.signedUrl ? [x.signedUrl] : [])) ?? [],
        );
      }
    }
    load().catch((e) => warn(e.message));
    return () => {
      active = false;
    };
  }, [open, r.id, r.updated_at, r.photos, offer]);
  function act(action: string, code = "") {
    run(async () => {
      const result = await checked(
        await db.rpc("handoff", { item: r.id, action, code }),
      );
      if (action === "TOKEN") {
        show(result);
        return "Code valid for up to ten minutes";
      }
      return result;
    });
  }
  const button = (action: string, text = action) => (
    <button onClick={() => act(action)}>{text}</button>
  );
  return (
    <details open={open} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Details and tracking</summary>
      {open && (
        <>
          <p>{error}</p>
          <p>
            {r.description} · {r.vegetarian ? "Vegetarian" : "Non-vegetarian"} ·
            Allergens: {r.allergens?.join(", ")} · {r.storage_type}{" "}
            {r.temperature}°C · {r.packaging}
          </p>
          <p>
            Prepared {new Date(r.prepared_at).toLocaleString()} · Pickup from{" "}
            {new Date(r.pickup_from).toLocaleString()} · Expires{" "}
            {new Date(r.pickup_deadline).toLocaleString()}
          </p>
          {urls.map((url) => (
            <img key={url} width="240" src={url} alt="Donated food" />
          ))}
          {r.latitude != null && (
            <MapView
              key={status}
              r={{
                ...r,
                active:
                  volunteer &&
                  ["VOLUNTEER_ASSIGNED", "PICKED_UP", "IN_TRANSIT"].includes(
                    status,
                  ),
              }}
            />
          )}
          {r.destination && (
            <p>
              Deliver to {r.destination} ·{" "}
              <a
                href={
                  "https://www.google.com/maps/dir/?api=1&origin=" +
                  r.latitude +
                  "," +
                  r.longitude +
                  "&destination=" +
                  encodeURIComponent(r.destination)
                }
                target="_blank"
                rel="noreferrer"
              >
                View route and travel estimate ↗
              </a>
            </p>
          )}
          {offer && (
            <>
              <h3>Eligible matches</h3>
              {!matches.length && <p>No eligible match right now.</p>}
              {matches.map((m) => (
                <p key={m.org}>
                  <b>
                    {m.name} · {Number(m.score).toFixed(1)}/100
                  </b>{" "}
                  · {m.km.toFixed(1)} km · estimated {m.minutes} min including
                  buffer
                  <br />
                  {factors.map((k, i) => k + " " + m.factors[i]).join(" · ")}
                </p>
              ))}
            </>
          )}
          <ol>
            {events.map((e) => (
              <li key={e.id}>
                ● {e.status} · {new Date(e.created_at).toLocaleString()}
              </li>
            ))}
          </ol>
          {offer && donor && <button onClick={edit}>Edit</button>}
          {donor &&
            (offer || ["ACCEPTED", "VOLUNTEER_ASSIGNED"].includes(status)) &&
            button("CANCELLED", "Cancel donation")}
          {offer && p.role === "RECIPIENT" && matches.length > 0 && (
            <>
              {button("ACCEPTED", "Accept")}
              {button("REJECTED", "Decline")}
            </>
          )}
          {status === "ACCEPTED" &&
            p.role === "VOLUNTEER" &&
            button("VOLUNTEER_ASSIGNED", "Take assignment")}
          {volunteer &&
            status === "VOLUNTEER_ASSIGNED" &&
            button("RELEASE", "Release assignment")}
          {volunteer &&
            status === "PICKED_UP" &&
            button("IN_TRANSIT", "Start delivery")}
          {(volunteer || recipient) &&
            ["PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(status) &&
            button("DELIVERY_FAILED", "Report failed delivery")}
          {recipient &&
            status === "DELIVERED" &&
            button("COMPLETED", "I inspected and accepted the food · Complete")}
          {((donor && status === "VOLUNTEER_ASSIGNED") ||
            (recipient && status === "IN_TRANSIT")) && (
            <>
              {button("TOKEN", "Generate handoff code")}
              {token && (
                <>
                  <QRCodeSVG value={token} marginSize={4} />
                  <code>{token}</code>
                </>
              )}
            </>
          )}
          {volunteer &&
            ["IN_TRANSIT", "VOLUNTEER_ASSIGNED"].includes(status) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    "VERIFY",
                    String(new FormData(e.currentTarget).get("code")).trim(),
                  );
                }}
              >
                <label>
                  Scan with camera
                  <input
                    type="file"
                    capture="environment"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const bitmap = await createImageBitmap(file),
                        c = document.createElement("canvas");
                      c.width = bitmap.width;
                      c.height = bitmap.height;
                      const ctx = c.getContext("2d")!;
                      ctx.drawImage(bitmap, 0, 0);
                      bitmap.close();
                      const qr = (await import("jsqr")).default(
                        ctx.getImageData(0, 0, c.width, c.height).data,
                        c.width,
                        c.height,
                      );
                      if (qr) act("VERIFY", qr.data);
                      else warn("Could not read QR. Enter the code manually.");
                    }}
                  />
                </label>
                <label>
                  Manual code
                  <input required name="code" />
                </label>
                <button>Verify handoff</button>
              </form>
            )}
          {recipient && status === "COMPLETED" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                run(async () => {
                  await checked(
                    await db.rpc("distribute", {
                      item: r.id,
                      amount: Number(new FormData(form).get("amount")),
                    }),
                  );
                  form.reset();
                });
              }}
            >
              <label>
                In stock: {r.remaining} {r.unit} · Amount distributed
                <input
                  name="amount"
                  type="number"
                  step="any"
                  required
                  max={r.remaining}
                  min="0.01"
                />
              </label>
              <button>Record distribution</button>
            </form>
          )}
          {(recipient || donor || volunteer) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                run(async () => {
                  await checked(
                    await db.from("complaints").insert({
                      listing: r.id,
                      author: p.id,
                      detail: new FormData(form).get("detail"),
                    }),
                  );
                  form.reset();
                });
              }}
            >
              <label>
                Feedback or safety incident
                <input name="detail" required maxLength={2000} />
              </label>
              <button>Send to administrator</button>
            </form>
          )}
        </>
      )}
    </details>
  );
}
