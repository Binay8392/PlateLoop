import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
const modes = [
  "Sign in",
  "Email code",
  "Register",
  "Forgot password",
  "Resend confirmation",
] as const;
type Mode = (typeof modes)[number];
type Challenge = { email: string; type: "email" | "signup" | "recovery" };
const linkError = [
  new URLSearchParams(location.hash.slice(1)),
  new URLSearchParams(location.search),
].some((p) => p.has("error") || p.has("error_code"));
function initialMode(): Mode {
  if (location.pathname === "/reset") return "Forgot password";
  return location.pathname === "/join" ? "Register" : "Sign in";
}
export function EmailAuth({ reset }: { reset: boolean }) {
  const [mode, choose] = useState<Mode>(initialMode);
  const [pending, challenge] = useState<Challenge>();
  const [busy, lock] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [note, message] = useState(
    linkError
      ? "This email link is invalid, expired or already used. Try signing in or request a fresh email."
      : "",
  );
  const register = mode === "Register";
  const title = reset ? "Reset password" : pending ? "Check your email" : mode;
  const cooling = wait > 0;
  useEffect(() => {
    if (!cooling) return;
    const timer = setInterval(() => setWait((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooling]);
  function change(next: Mode) {
    choose(next);
    challenge(undefined);
    setCode("");
    message("");
  }
  async function request(next: Challenge) {
    if (!supabase) return;
    const emailRedirectTo = location.origin + "/login";
    const { error } =
      next.type === "recovery"
        ? await supabase.auth.resetPasswordForEmail(next.email, {
            redirectTo: location.origin + "/reset",
          })
        : next.type === "signup"
          ? await supabase.auth.resend({
              type: "signup",
              email: next.email,
              options: { emailRedirectTo },
            })
          : await supabase.auth.signInWithOtp({
              email: next.email,
              options: { shouldCreateUser: false, emailRedirectTo },
            });
    if (error) throw error;
  }
  function sent(next: Challenge) {
    challenge(next);
    setCode("");
    setWait(60);
    message(
      "Use the newest code. If your email contains a link instead, open it to continue.",
    );
  }
  async function run(task: () => Promise<void>) {
    if (busy) return;
    lock(true);
    message("");
    try {
      await task();
    } catch (e) {
      const error = e as { code?: string; status?: number; message?: string };
      if (error.status === 429) {
        setWait(60);
        message("Too many requests. Please wait before trying again.");
      } else if (error.code === "otp_expired")
        message(
          "This code is invalid or expired. Check the newest email or request another code.",
        );
      else message(error.message || "Unable to connect. Please try again.");
    } finally {
      lock(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void run(async () => {
      if (!supabase) return;
      const password = String(form.get("password") ?? "");
      if (reset) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        location.replace("/");
        return;
      }
      if (pending) {
        if (!/^\d{6}$/.test(code)) throw Error("Enter all six digits.");
        const { data, error } = await supabase.auth.verifyOtp({
          ...pending,
          token: code,
        });
        if (error) throw error;
        if (!data.session)
          throw Error("Verification did not create a session. Please sign in.");
        return;
      }
      const address = email.trim();
      if (mode === "Sign in") {
        const { error } = await supabase.auth.signInWithPassword({
          email: address,
          password,
        });
        if (error) throw error;
        return;
      }
      const next: Challenge = {
        email: address,
        type:
          mode === "Forgot password"
            ? "recovery"
            : mode === "Email code"
              ? "email"
              : "signup",
      };
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email: address,
          password,
          options: {
            emailRedirectTo: location.origin + "/login",
            data: { name: form.get("name"), role: form.get("role") },
          },
        });
        if (error) throw error;
        if (data.session) return;
      } else await request(next);
      sent(next);
    });
  }
  if (!supabase)
    return (
      <article className="auth">
        <p>
          Registration and sign-in require a Supabase connection.{" "}
          {import.meta.env.DEV && <a href="/login?demo">Explore local demo</a>}
        </p>
      </article>
    );
  return (
    <article className="auth">
      <h2>{title}</h2>
      {pending && (
        <p>
          Enter the six-digit{" "}
          {pending.type === "recovery"
            ? "password reset"
            : pending.type === "signup"
              ? "confirmation"
              : "sign-in"}{" "}
          code sent to <b>{pending.email}</b>.
        </p>
      )}
      {!pending && !reset && mode === "Email code" && (
        <p>Sign in without a password using your registered email.</p>
      )}
      <form key={title} onSubmit={submit}>
        <fieldset disabled={busy}>
          {pending ? (
            <label>
              Verification code
              <input
                className="otp"
                name="otp"
                type="text"
                autoFocus
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                required
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
              />
            </label>
          ) : (
            <>
              {register && !reset && (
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
                  <input
                    name="email"
                    autoComplete="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
              )}
              {(register || reset || mode === "Sign in") && (
                <label>
                  {reset ? "New password" : "Password"}
                  <input
                    name="password"
                    type="password"
                    autoComplete={
                      reset || register ? "new-password" : "current-password"
                    }
                    minLength={register || reset ? 10 : 1}
                    required
                  />
                </label>
              )}
            </>
          )}
          <button
            className="primary"
            disabled={
              pending
                ? code.length !== 6
                : !reset && mode !== "Sign in" && cooling
            }
          >
            {busy
              ? "Working…"
              : pending
                ? "Verify code"
                : !reset && cooling && mode !== "Sign in"
                  ? "Send again in " + wait + "s"
                  : !reset &&
                      (mode === "Email code" || mode === "Forgot password")
                    ? "Send code"
                    : title}
          </button>
          {pending && (
            <button
              type="button"
              disabled={cooling}
              onClick={() =>
                void run(async () => {
                  await request(pending);
                  sent(pending);
                })
              }
            >
              {cooling ? "Resend in " + wait + "s" : "Resend code"}
            </button>
          )}
        </fieldset>
        <p role="status">{note}</p>
      </form>
      {pending ? (
        <button disabled={busy} onClick={() => change("Sign in")}>
          Back to sign in
        </button>
      ) : (
        !reset &&
        modes
          .filter((x) => x !== mode)
          .map((x) => (
            <button key={x} disabled={busy} onClick={() => change(x)}>
              {x === "Email code" ? "Sign in with email code" : x}
            </button>
          ))
      )}
    </article>
  );
}
