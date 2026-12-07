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

// Visitors have no names, so each chat gets a short number from its id
const shortId = (id: string) => `#${id.slice(-6)}`;

// A section with a title, a count and one line saying what it is
function Box({
  id,
  title,
  hint,
  count,
  children,
}: {
  id: string;
  title: string;
  hint: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="flex items-center justify-between text-sm font-semibold text-slate-800">
        {title}
        <span className="rounded-full bg-peach-100 px-2 py-0.5 text-xs font-semibold text-peach-800">{count}</span>
      </h2>
      <p className="mb-2 text-xs text-slate-500">{hint}</p>
      {children}
    </section>
  );
}

// Round avatar for a visitor
function VisitorAvatar() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-peach-100 text-xs font-semibold text-peach-700"
      aria-hidden="true"
    >
      V
    </span>
  );
}

// Left card: who is online, visitors waiting for a person, and my chats
export function Sidebar({ myId, queue, mine, online, selectedId, onSelect, onClaim }: Props) {
  const itemClass = (id: string) =>
    `flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-sm hover:border-peach-300 hover:bg-peach-50/60 focus-visible:outline-2 focus-visible:outline-peach-700 ${
      id === selectedId ? "border-peach-400 bg-peach-50 ring-1 ring-peach-400" : "border-slate-200 bg-white"
    }`;

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-5 overflow-y-auto rounded-xl bg-white p-4 shadow-sm ring-1 ring-peach-100">
      {/* Presence */}
      <Box id="online-title" title="Online now" hint="Colleagues who can take chats." count={online.length}>
        <ul className="flex flex-wrap gap-2">
          {online.map((o) => (
            <li key={o.id} className="flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs ring-1 ring-slate-200">
              <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
              {o.name}
              {o.id === myId && " (you)"}
            </li>
          ))}
        </ul>
      </Box>

      {/* Queue */}
      <Box
        id="queue-title"
        title="Waiting for a person"
        hint="Visitors the bot couldn't help. Claim one to answer it."
        count={queue.length}
      >
        {queue.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">Nobody is waiting.</p>
        ) : (
          <ul className="space-y-2">
            {queue.map((c) => (
              <li key={c.id} className="rounded-lg">
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  <VisitorAvatar />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between text-xs text-slate-500">
                      <span className="font-medium text-slate-700">Visitor {shortId(c.id)}</span>
                      <span>{when(c.createdAt)}</span>
                    </span>
                    <span className="line-clamp-2 text-slate-800">{c.lastMessage ?? "No message yet"}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onClaim(c.id)}
                  aria-label={`Claim chat with visitor ${shortId(c.id)}`}
                  className="mt-1 w-full rounded-lg bg-peach-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-peach-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-peach-700"
                >
                  Claim and answer
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>

      {/* My chats */}
      <Box
        id="mine-title"
        title="Your open chats"
        hint="Chats you claimed. Only you can answer these."
        count={mine.length}
      >
        {mine.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">No open chats.</p>
        ) : (
          <ul className="space-y-2">
            {mine.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  <VisitorAvatar />
                  <span>
                    <span className="font-medium text-slate-800">Visitor {shortId(c.id)}</span>
                    <span className="block text-xs text-slate-500">Started {when(c.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>
    </aside>
  );
}
