"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { MeResponse, StatsResponse } from "@svaradesk/shared";
import { api, ApiError, getToken } from "@/lib/api";

// Chats are deleted after 60 days, so there is nothing older to show
const PERIODS = [7, 30, 60];

function formatShare(share: number | null) {
  return share === null ? "–" : `${Math.round(share * 100)}%`;
}

function formatDuration(seconds: number | null) {
  if (seconds === null) return "–";
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${Math.round(seconds % 60)} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// Stats page, admins only
export default function StatsPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Who am I
  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    api
      .me()
      .then(setMe)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else setError("Could not load the stats. Try again.");
      });
  }, [router]);

  // Numbers for the chosen period
  useEffect(() => {
    if (me?.operator.role !== "admin") return;
    let active = true;
    api
      .stats(days)
      .then((s) => {
        if (!active) return;
        setStats(s);
        setError(null);
      })
      .catch(() => active && setError("Could not load the stats. Try again."));
    return () => {
      active = false;
    };
  }, [me, days]);

  return (
    // Same framed box as the inbox
    <div className="min-h-screen p-3 sm:p-5">
      <div className="min-h-[calc(100vh-2.5rem)] overflow-hidden rounded-2xl border border-peach-200 bg-peach-50 shadow-md">
        {/* Top bar, same as the inbox */}
        <header className="flex items-center justify-between border-b border-peach-200 bg-white px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-peach-600 font-bold text-white" aria-hidden="true">
              {me?.tenant.name.charAt(0) ?? "S"}
            </span>
            <div>
              <h1 className="font-semibold leading-tight">{me ? `${me.tenant.name} stats` : "Stats"}</h1>
              <p className="text-xs text-slate-500">Operator panel</p>
            </div>
          </div>
          <Link
            href="/"
            className="rounded-lg px-3 py-1.5 text-sm text-slate-700 hover:bg-peach-50 focus-visible:outline-2 focus-visible:outline-peach-700"
          >
            Back to chats
          </Link>
        </header>

        <main className="mx-auto max-w-4xl space-y-6 p-6">
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          {!me && !error && <p className="text-sm text-slate-600">Loading…</p>}

          {me && me.operator.role !== "admin" && <p className="text-sm text-slate-700">Only admins can see the stats.</p>}

          {me?.operator.role === "admin" && (
            <>
              {/* Period */}
              <fieldset className="flex items-center gap-2 text-sm">
                <legend className="sr-only">Period</legend>
                <span className="text-slate-600">Last</span>
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDays(p)}
                    aria-pressed={days === p}
                    className={`rounded-full px-3 py-1 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-peach-700 ${
                      days === p ? "bg-peach-600 text-white" : "bg-white text-slate-800 ring-1 ring-peach-100 hover:bg-peach-100"
                    }`}
                  >
                    {p} days
                  </button>
                ))}
              </fieldset>

              {/* Numbers */}
              <dl className="grid gap-4 sm:grid-cols-3" aria-busy={!stats}>
                <Stat label="Conversations" value={stats ? String(stats.conversations) : "…"} note="Chats where the visitor wrote something" />
                <Stat
                  label="Solved by the bot"
                  value={stats ? formatShare(stats.solvedByBotShare) : "…"}
                  note={stats ? `${stats.solvedByBot} chats never went to a person` : ""}
                />
                <Stat
                  label="Average first response"
                  value={stats ? formatDuration(stats.avgFirstResponseSeconds) : "…"}
                  note="From joining the queue to the first operator reply"
                />
              </dl>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-peach-100">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
      <dd className="mt-2 text-xs text-slate-500">{note}</dd>
    </div>
  );
}
