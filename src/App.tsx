import { EmailAuth } from "./EmailAuth";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  ArrowRight,
  Leaf,
  SunMoon,
  Store,
  Truck,
  HeartHandshake,
} from "lucide-react";
import { supabase as db } from "./lib/supabase";
import "./rescue.css";
const Workspace = lazy(() => import("./Workspace"));
const Demo = import.meta.env.DEV ? lazy(() => import("./Demo")) : null;
function Landing() {
  const [stats, set] = useState<{
    completed: number;
    kg: number;
    servings: number;
  }>();
  useEffect(() => {
    db?.rpc("impact")
      .single()
      .then(({ data }) => {
        if (data) set(data as typeof stats);
      });
  }, []);
  return (
    <>
      <section className="hero">
        <div>
          <small>Community food rescue</small>
          <h1>
            Save Food.
            <br />
            Serve People.
            <br />
            <em>Sustain Tomorrow.</em>
          </h1>
          <p>
            Connect surplus food with local nonprofits and volunteers who can
            deliver it while there’s still time.
          </p>
          <div className="row">
            <a className="primary" href="/join">
              Join Replate <ArrowRight />
            </a>
            <a href="#process">How it works ↓</a>
          </div>
        </div>
        <figure>
          <img src="/market.jpg" alt="Crates of fresh produce at a market" />
          <figcaption>
            <Leaf /> Local food redistribution
          </figcaption>
        </figure>
      </section>
      {stats && (
        <section className="grid3">
          {Object.entries(stats).map(([k, v]) => (
            <article key={k}>
              <strong>{v}</strong>{" "}
              {k === "completed" ? "completed donations" : k + " rescued"}
            </article>
          ))}
        </section>
      )}
      <section id="process">
        <small>How it works</small>
        <h2>From surplus to service</h2>
        <div className="grid3">
          {[
            [
              Store,
              "List surplus",
              "Share quantities, allergens and your pickup window.",
            ],
            [
              HeartHandshake,
              "Find a recipient",
              "Verified NGOs check capacity and request eligible food.",
            ],
            [
              Truck,
              "Confirm delivery",
              "Volunteers verify each handoff. Recipients inspect the food.",
            ],
          ].map(([Icon, title, copy]) => (
            <article key={String(title)}>
              <Icon />
              <h3>{String(title)}</h3>
              {String(copy)}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
const linkError = [
  new URLSearchParams(location.hash.slice(1)),
  new URLSearchParams(location.search),
].some((p) => p.has("error") || p.has("error_code"));
export default function App() {
  const [dark, toggle] = useState(localStorage.theme === "dark");
  const [id, set] = useState<string | null | undefined>(db ? undefined : null);
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY" && s)
        history.replaceState(null, "", "/reset");
      else if (event === "SIGNED_IN" && s && location.pathname !== "/reset")
        history.replaceState(null, "", "/");
      set(s?.user.id ?? null);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  if (
    Demo &&
    !db &&
    (location.search === "?demo" || sessionStorage.demo === "yes") &&
    location.pathname !== "/join"
  ) {
    if (location.search === "?demo") sessionStorage.setItem("demo", "yes");
    return (
      <Suspense>
        <a href="/" onClick={() => sessionStorage.removeItem("demo")}>
          Exit local demo
        </a>
        <Demo />
      </Suspense>
    );
  }
  return (
    <div className={"rescue " + (dark ? "night" : "")}>
      <header>
        <a href="/" className="logo">
          <Leaf />
          Replate
        </a>
        <nav>
          {!id && <a href="/login">Sign in</a>}
          <button
            aria-label="Toggle theme"
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              toggle(!dark);
            }}
          >
            <SunMoon />
          </button>
          {id ? (
            <button
              onClick={() =>
                db?.auth.signOut().then(() => location.replace("/"))
              }
            >
              Sign out
            </button>
          ) : (
            <a className="primary" href="/join">
              Get started
            </a>
          )}
        </nav>
      </header>
      <main>
        <Suspense fallback={<div className="loading" />}>
          {id === undefined ? (
            <div className="loading" />
          ) : location.pathname === "/reset" && id && !linkError ? (
            <EmailAuth key="reset" reset />
          ) : id ? (
            <Workspace key={id} id={id} />
          ) : location.pathname === "/" && !linkError ? (
            <Landing />
          ) : (
            <EmailAuth key="login" reset={false} />
          )}
        </Suspense>
      </main>
    </div>
  );
}
