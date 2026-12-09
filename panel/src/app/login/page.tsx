"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { api, ApiError, setToken } from "@/lib/api";
import { demoAccounts, demoBusinesses } from "@/lib/demo-accounts";

// Login page
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // From the demo links: null = not a demo link, "" = all businesses, or one business
  const [demo, setDemo] = useState<string | null>(null);

  // Read ?demo after the first render, the page is a static export.
  // Kept for the tab, so the box is still there after logging out.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("demo")) sessionStorage.setItem("svaradesk-demo", params.get("demo") ?? "");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDemo(sessionStorage.getItem("svaradesk-demo"));
  }, []);

  const businessName = demo ? demoBusinesses[demo] : undefined;
  const accounts = demo === null ? [] : demoAccounts.filter((a) => !businessName || a.business === demo);

  // Fill the form with a demo account
  function pick(email: string, password: string) {
    setEmail(email);
    setPassword(password);
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token } = await api.login(email, password);
      setToken(token);
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401 ? "Wrong email or password." : "Could not log in. Try again.",
      );
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* Soft shapes in the background */}
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-peach-200/50 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-peach-300/40 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-peach-200 md:grid-cols-2">
        {/* Left: what the panel is for, with a small sample chat. Hidden on phones. */}
        <section className="hidden flex-col justify-between bg-gradient-to-br from-peach-600 to-peach-800 p-10 text-white md:flex">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9 rounded-lg ring-1 ring-white/30" />
            {/* Two colors, like on the start page */}
            <span className="text-lg font-semibold">
              Svara<span className="text-peach-200">desk</span>
            </span>
          </div>

          <div>
            {/* Same headline as the start page, one sentence per line */}
            <h2 className="text-2xl font-semibold leading-snug">
              Less waiting for customers. <span className="block text-peach-200">Less repeating for staff.</span>
            </h2>
            <p className="mt-3 text-peach-100">
              The bot handles what it can. When a visitor needs a person, the chat comes to you.
            </p>
          </div>

          {/* Sample chat, only for show */}
          <div className="space-y-2 text-sm" aria-hidden="true">
            <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-sm bg-white/90 px-3 py-2 text-slate-800">
              My jacket arrived damaged
            </p>
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-white/20 px-3 py-2">
              Sorry! Let me get a person.
            </p>
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-peach-50 px-3 py-2 text-peach-800">
              Hi, I&apos;m Elsa. A new one ships today!
            </p>
          </div>
        </section>

        {/* Right: the form */}
        <form onSubmit={submit} className="space-y-5 p-8 sm:p-10">
          <div>
            <Logo className="mb-4 h-10 w-10 md:hidden" />
            {businessName && (
              <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-peach-700">{businessName} staff</p>
            )}
            <h1 className="text-2xl font-semibold">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">Log in to the operator panel to answer your visitors.</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border-2 border-peach-200 px-3 py-2.5 text-sm focus:border-peach-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            {/* The eye button shows or hides what was typed */}
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border-2 border-peach-200 py-2.5 pl-3 pr-11 text-sm focus:border-peach-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-peach-700 focus-visible:outline-2 focus-visible:outline-peach-700"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="M4 4l16 16" />}
                </svg>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-peach-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-peach-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-peach-700"
          >
            {busy ? "Logging in…" : "Log in"}
          </button>

          {/* Demo only: one click fills in a test account */}
          {accounts.length > 0 && (
            <section
              aria-labelledby="demo-title"
              className="rounded-xl border border-dashed border-peach-300 bg-peach-50 p-4"
            >
              <h2 id="demo-title" className="text-sm font-semibold text-slate-800">
                Demo accounts
              </h2>
              <p className="mb-3 text-xs text-slate-500">
                Click one to fill in the email and password, then press Log in.
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {accounts.map((a) => (
                  <li key={a.email}>
                    <button
                      type="button"
                      onClick={() => pick(a.email, a.password)}
                      className="w-full rounded-lg border border-peach-200 bg-white px-3 py-2 text-left text-sm hover:border-peach-400 focus-visible:outline-2 focus-visible:outline-peach-700"
                    >
                      <span className="font-semibold">{a.name}</span>{" "}
                      <span className="text-xs text-slate-500">
                        · {a.role}
                        {!businessName && `, ${demoBusinesses[a.business]}`}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{a.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* The start page is outside the panel, so a plain link */}
          <p className="text-center text-xs text-slate-400">
            <a href="/" className="hover:text-peach-700 hover:underline">
              ← Back to the demo start page
            </a>
          </p>
        </form>
      </div>
    </main>
  );
}
