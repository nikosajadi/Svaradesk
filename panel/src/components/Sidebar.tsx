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

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const shortId = (id: string) => `#${id.slice(-6)}`;

// Left column: who is online, the waiting queue and my chats
export function Sidebar({ myId, queue, mine, online, selectedId, onSelect, onClaim }: Props) {
  const itemClass = (id: string) =>
    `w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-slate-700 ${
      id === selectedId ? "bg-slate-200" : ""
    }`;

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-5 overflow-y-auto border-r border-slate-200 bg-slate-50 p-3">
      {/* Presence */}
      <section aria-labelledby="online-title">
        <h2 id="online-title" className="mb-1 text-xs font-semibold uppercase text-slate-500">
          Online ({online.length})
        </h2>
        <ul className="flex flex-wrap gap-2">
          {online.map((o) => (
            <li key={o.id} className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs shadow-sm">
              <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
              {o.name}
              {o.id === myId && " (you)"}
            </li>
          ))}
        </ul>
      </section>

      {/* Queue */}
      <section aria-labelledby="queue-title">
        <h2 id="queue-title" className="mb-1 text-xs font-semibold uppercase text-slate-500">
          Waiting ({queue.length})
        </h2>
        {queue.length === 0 ? (
          <p className="text-sm text-slate-500">Nobody is waiting.</p>
        ) : (
          <ul className="space-y-1">
            {queue.map((c) => (
              <li key={c.id} className="flex items-start gap-2">
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  <span className="flex justify-between text-xs text-slate-500">
                    <span>Visitor {shortId(c.id)}</span>
                    <span>{time(c.createdAt)}</span>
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
      </section>

      {/* My chats */}
      <section aria-labelledby="mine-title">
        <h2 id="mine-title" className="mb-1 text-xs font-semibold uppercase text-slate-500">
          My chats ({mine.length})
        </h2>
        {mine.length === 0 ? (
          <p className="text-sm text-slate-500">No open chats.</p>
        ) : (
          <ul className="space-y-1">
            {mine.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onSelect(c.id)} className={itemClass(c.id)}>
                  Visitor {shortId(c.id)}
                  <span className="block text-xs text-slate-500">Started {time(c.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
