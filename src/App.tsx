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
].some((params) => params.has("error") || params.has("error_code"));
const resendMode = "Resend confirmation";
function Auth({ reset }: { reset: boolean }) {
  const [mode, setMode] = useState(
    linkError
      ? location.pathname === "/reset"
        ? "Forgot password"
        : "Sign in"
      : reset
        ? "Reset password"
        : location.pathname === "/join"
          ? "Register"
          : "Sign in",
  );
  const [note, set] = useState(
    linkError
      ? "This email link is invalid, expired or already used. Try signing in or request a fresh email."
      : "",
  );
  const resend = mode === resendMode;
  const register = mode === "Register",
    forgot = mode === "Forgot password";
  return (
    <article className="auth">
      <h2>{mode}</h2>
      {!db ? (
        <p>
          Registration and sign-in require a Supabase connection.{" "}
          {import.meta.env.DEV && <a href="/login?demo">Explore local demo</a>}
        </p>
      ) : (
        <>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!db) return;
              const { email, password, name, role } = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Record<string, string>;
              const redirectTo = location.origin + "/reset";
              const emailRedirectTo = location.origin + "/login";
              set("Working…");
              const { error } = register
                ? await db.auth.signUp({
                    email,
                    password,
                    options: { data: { name, role }, emailRedirectTo },
                  })
                : resend
                  ? await db.auth.resend({
                      type: "signup",
                      email,
                      options: { emailRedirectTo },
                    })
                  : forgot
                    ? await db.auth.resetPasswordForEmail(email, { redirectTo })
                    : reset
                      ? await db.auth.updateUser({ password })
                      : await db.auth.signInWithPassword({ email, password });
              set(
                error?.message ??
                  (register || resend
                    ? "Check your inbox and use only the newest confirmation link."
                    : forgot
                      ? "Check your inbox for a reset link."
                      : "Signed in"),
              );
              if (reset && !error) location.replace("/");
            }}
          >
            {register && (
              <>
                <label>
                  Name or organization
                  <input required name="name" maxLength={100} />
                </label>
                <label>
                  Role
                  <select name="role">
                    <option value="PROVIDER">Food donor</option>
                    <option value="RECIPIENT">NGO / Recipient</option>
                    <option value="VOLUNTEER">Volunteer</option>
                  </select>
                </label>
              </>
            )}
            {!reset && (
              <label>
                Email
                <input name="email" type="email" required />
              </label>
            )}
            {!forgot && !resend && (
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={10}
                  required
                />
              </label>
            )}
            <button className="primary">{mode}</button>
            <p role="status">{note}</p>
          </form>
          {!reset &&
            ["Sign in", "Register", "Forgot password", resendMode]
              .filter((x) => x !== mode)
              .map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    setMode(x);
                    set("");
                  }}
                >
                  {x}
                </button>
              ))}
        </>
      )}
    </article>
  );
}
export default function App() {
  const [dark, toggle] = useState(localStorage.theme === "dark");
  const [id, set] = useState<string | null | undefined>(db ? undefined : null);
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((_, s) => set(s?.user.id ?? null));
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
            <Auth reset />
          ) : id ? (
            <Workspace key={id} id={id} />
          ) : location.pathname === "/" && !linkError ? (
            <Landing />
          ) : (
            <Auth reset={false} />
          )}
        </Suspense>
      </main>
    </div>
  );
}
