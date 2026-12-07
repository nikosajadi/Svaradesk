"use client";

import type { Conversation, OnlineOperator, QueueItem } from "@svaradesk/shared";

type Props = {
  myId: string;
  queue: QueueItem[];
  mine: Conversation[];
  online: OnlineOperator[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClaim: (id: string) => void;
};

// Only the time for today, the date too for older chats ("Dec 5, 16:54")
function when(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === new Date().toDateString()) return time;
  return `${date.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}
const shortId = (id: string) => `#${id.slice(-6)}`;

// A framed box with a title and a count badge
function Box({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
      <h2 id={id} className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
        <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">{count}</span>
      </h2>
      {children}
    </section>
  );
}

// Left card: who is online, the waiting queue and my chats
export function Sidebar({ myId, queue, mine, online, selectedId, onSelect, onClaim }: Props) {
  const itemClass = (id: string) =>
    `w-full rounded-lg border bg-white px-3 py-2 text-left text-sm shadow-sm hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-slate-700 ${
      id === selectedId ? "border-slate-800 ring-1 ring-slate-800" : "border-slate-200"
    }`;

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-3 overflow-y-auto rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      {/* Presence */}
      <Box id="online-title" title="Online" count={online.length}>
        <ul className="flex flex-wrap gap-2">
          {online.map((o) => (
            <li key={o.id} className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs ring-1 ring-slate-200">
              <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
              {o.name}
              {o.id === myId && " (you)"}
            </li>
          ))}
        </ul>
      </Box>

      {/* Queue */}
      <Box id="queue-title" title="Waiting" count={queue.length}>
        {queue.length === 0 ? (
          <p className="text-sm text-slate-500">Nobody is waiting.</p>
        ) : (
          <ul className="space-y-2">
            {queue.map((c) => (
              <li key={c.id} className="flex items-start gap-2">
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  <span className="flex justify-between text-xs text-slate-500">
                    <span>Visitor {shortId(c.id)}</span>
                    <span>{when(c.createdAt)}</span>
                  </span>
                  <span className="line-clamp-2">{c.lastMessage ?? "No message yet"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onClaim(c.id)}
                  aria-label={`Claim chat with visitor ${shortId(c.id)}`}
                  className="mt-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
                >
                  Claim
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>

      {/* My chats */}
      <Box id="mine-title" title="My chats" count={mine.length}>
        {mine.length === 0 ? (
          <p className="text-sm text-slate-500">No open chats.</p>
        ) : (
          <ul className="space-y-2">
            {mine.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  Visitor {shortId(c.id)}
                  <span className="block text-xs text-slate-500">Started {when(c.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>
    </aside>
  );
}
