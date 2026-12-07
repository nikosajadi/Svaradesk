"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { api, ApiError, setToken } from "@/lib/api";

// Login page
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token } = await api.login(email, password);
      setToken(token);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "Wrong email or password." : "Could not log in. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* Soft shapes in the background */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-peach-200/50 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-peach-300/40 blur-3xl" aria-hidden="true" />

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-peach-200 md:grid-cols-2">
        {/* Left: what the panel is for, with a small sample chat. Hidden on phones. */}
        <section className="hidden flex-col justify-between bg-gradient-to-br from-peach-600 to-peach-800 p-10 text-white md:flex">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9 rounded-lg ring-1 ring-white/30" />
            <span className="text-lg font-semibold">Svaradesk</span>
          </div>

          <div>
            <h2 className="text-3xl font-semibold leading-tight">Every visitor gets an answer.</h2>
            <p className="mt-3 text-peach-100">
              The bot takes the common questions. When it needs a person, the chat comes to you.
            </p>
          </div>

          {/* Sample chat, only for show */}
          <div className="space-y-2 text-sm" aria-hidden="true">
            <p className="w-fit max-w-[80%] rounded-2xl rounded-bl-sm bg-white/90 px-3 py-2 text-slate-800">Where is my order?</p>
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-white/20 px-3 py-2">
              Let me get a person to check it.
            </p>
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-peach-50 px-3 py-2 text-peach-800">
              Hi, I&apos;m Elsa. It ships tomorrow!
            </p>
          </div>
        </section>

        {/* Right: the form */}
        <form onSubmit={submit} className="space-y-5 p-8 sm:p-10">
          <div>
            <Logo className="mb-4 h-10 w-10 md:hidden" />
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
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border-2 border-peach-200 px-3 py-2.5 text-sm focus:border-peach-400 focus:outline-none"
            />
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
