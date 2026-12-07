"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ChatPane } from "@/components/ChatPane";
import { Sidebar } from "@/components/Sidebar";
import { clearToken } from "@/lib/api";
import { useAgent } from "@/lib/useAgent";

// Inbox: queue and my chats on the left, the open chat on the right
export default function InboxPage() {
  const router = useRouter();
  const toLogin = useCallback(() => router.replace("/login"), [router]);
  const agent = useAgent(toLogin);
  const [notice, setNotice] = useState<string | null>(null);

  async function claim(id: string) {
    setNotice(null);
    const error = await agent.claim(id);
    if (error) setNotice(error === "Already taken" ? "Another operator already took this chat." : error);
  }

  function logout() {
    clearToken();
    toLogin();
  }

  if (!agent.me) {
    return <p className="p-6 text-sm text-slate-600">Loading…</p>;
  }

  const { operator, tenant } = agent.me;

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      {/* Top bar */}
      <header className="flex items-center justify-between bg-slate-900 px-5 py-3 text-white shadow">
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 font-bold ring-1 ring-white/20"
            aria-hidden="true"
          >
            {tenant.name.charAt(0)}
          </span>
          <div>
            <h1 className="font-semibold leading-tight">{tenant.name} support</h1>
            <p className="text-xs text-slate-300">Operator panel</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          {operator.role === "admin" && (
            <Link
              href="/stats"
              className="rounded-lg px-3 py-1.5 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              Stats
            </Link>
          )}
          <span className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5">
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-semibold"
              aria-hidden="true"
            >
              {operator.name.charAt(0)}
            </span>
            {operator.name}
            <span className="rounded bg-white/15 px-1.5 text-[11px] uppercase tracking-wide">{operator.role}</span>
          </span>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg px-3 py-1.5 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Shown while the socket is down. It reconnects by itself. */}
      <p role="status" className={agent.connected ? "sr-only" : "bg-amber-100 px-4 py-1 text-sm text-amber-900"}>
        {agent.connected ? "" : "Connection lost. Reconnecting…"}
      </p>
      {notice && (
        <p role="alert" className="bg-red-50 px-4 py-1 text-sm text-red-800">
          {notice}
        </p>
      )}

      {/* Two framed cards: the lists on the left, the open chat on the right */}
      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <Sidebar
          myId={operator.id}
          queue={agent.queue}
          mine={agent.mine}
          online={agent.online}
          selectedId={agent.selectedId}
          onSelect={agent.select}
          onClaim={claim}
        />
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          {agent.selectedId ? (
            <ChatPane
              myId={operator.id}
              conversation={agent.current}
              messages={agent.messages}
              visitorTyping={agent.visitorTyping}
              connected={agent.connected}
              onClaim={claim}
              onSend={agent.send}
              onClose={agent.close}
              onTyping={agent.notifyTyping}
              onRead={agent.markRead}
            />
          ) : (
            <div className="m-auto flex flex-col items-center gap-3 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
                  <path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.4 1.2 4.6 3.1 6.1L4 21l4.2-2.1c1.2.4 2.5.6 3.8.6 5.5 0 10-3.8 10-8.5S17.5 3 12 3z" />
                </svg>
              </span>
              <p className="text-sm text-slate-500">Pick a chat from the queue or from your chats.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
