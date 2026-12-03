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

  return (
    <div className="flex h-screen flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between bg-slate-800 px-4 py-2 text-white">
        <h1 className="font-semibold">{agent.me.tenant.name} support</h1>
        <div className="flex items-center gap-3 text-sm">
          {agent.me.operator.role === "admin" && (
            <Link
              href="/stats"
              className="rounded px-2 py-1 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              Stats
            </Link>
          )}
          <span>{agent.me.operator.name}</span>
          <button
            type="button"
            onClick={logout}
            className="rounded px-2 py-1 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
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

      <div className="flex min-h-0 flex-1">
        <Sidebar
          myId={agent.me.operator.id}
          queue={agent.queue}
          mine={agent.mine}
          online={agent.online}
          selectedId={agent.selectedId}
          onSelect={agent.select}
          onClaim={claim}
        />
        <main className="flex min-w-0 flex-1 flex-col bg-white">
          {agent.selectedId ? (
            <ChatPane
              myId={agent.me.operator.id}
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
            <p className="m-auto text-sm text-slate-500">Pick a chat from the queue or from your chats.</p>
          )}
        </main>
      </div>
    </div>
  );
}
