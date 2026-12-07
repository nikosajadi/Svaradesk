"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Conversation, Message } from "@svaradesk/shared";

type Props = {
  myId: string;
  conversation: Conversation | null;
  messages: Message[];
  visitorTyping: boolean;
  connected: boolean;
  onClaim: (id: string) => void;
  onSend: (text: string) => Promise<void>;
  onClose: () => Promise<string | null>;
  onTyping: () => void;
  onRead: (ids: string[]) => void;
};

const statusText: Record<Conversation["status"], string> = {
  bot: "With the bot",
  waiting: "Waiting for an operator",
  assigned: "Assigned",
  closed: "Closed",
};

// Right side: the full chat history, the reply box and the actions
export function ChatPane(props: Props) {
  const { myId, conversation, messages, visitorTyping, connected } = props;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLLIElement>(null);

  const isMine = conversation?.status === "assigned" && conversation.assignedOperatorId === myId;
  const { onRead } = props;

  // Keep the newest message in view
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, visitorTyping]);

  // Mark the visitor's messages as read while I have the chat open
  useEffect(() => {
    if (!isMine || document.visibilityState !== "visible") return;
    onRead(messages.filter((m) => m.sender === "visitor" && m.status !== "read").map((m) => m.id));
  }, [isMine, messages, onRead]);

  if (!conversation) {
    return <p className="m-auto text-sm text-slate-500">Loading chat…</p>;
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    setError(null);
    try {
      await props.onSend(value);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The message was not sent.");
    } finally {
      setBusy(false);
    }
  }

  // Enter sends, Shift+Enter makes a new line
  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  }

  async function close() {
    if (!window.confirm("Close this chat? The visitor can't write in it after that.")) return;
    const err = await props.onClose();
    if (err) setError(err);
  }

  return (
    <>
      {/* Chat header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700"
            aria-hidden="true"
          >
            V
          </span>
          <div>
            <h2 className="font-semibold">Visitor #{conversation.id.slice(-6)}</h2>
            <p className="text-xs text-slate-500">
              {statusText[conversation.status]}
              {conversation.status === "assigned" && (isMine ? " to you" : " to another operator")}
            </p>
          </div>
        </div>
        {conversation.status === "waiting" && (
          <button
            type="button"
            onClick={() => props.onClaim(conversation.id)}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
          >
            Claim
          </button>
        )}
        {isMine && (
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-slate-700"
          >
            Close chat
          </button>
        )}
      </div>

      {/* Messages */}
      <ol role="log" aria-live="polite" aria-label="Messages" className="flex flex-1 flex-col gap-3 overflow-y-auto bg-slate-50 p-5">
        {messages.map((m) => (
          <Bubble key={m.id} message={m} />
        ))}
        <li ref={endRef} aria-hidden="true" />
      </ol>

      {visitorTyping && (
        <p role="status" className="px-4 pb-1 text-xs text-slate-500">
          Visitor is typing…
        </p>
      )}
      {error && (
        <p role="alert" className="px-4 pb-1 text-xs text-red-700">
          {error}
        </p>
      )}

      {/* Reply box, only for the operator who has the chat */}
      {isMine ? (
        <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-200 p-3">
          <label htmlFor="reply" className="sr-only">
            Reply to the visitor
          </label>
          <textarea
            id="reply"
            rows={2}
            maxLength={2000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              props.onTyping();
            }}
            onKeyDown={onKey}
            placeholder="Write a reply…"
            className="flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-2 focus:outline-slate-700"
          />
          <button
            type="submit"
            disabled={busy || !text.trim() || !connected}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
          >
            Send
          </button>
        </form>
      ) : (
        <p className="border-t border-slate-200 p-3 text-sm text-slate-500">
          {conversation.status === "waiting"
            ? "Claim this chat to reply."
            : conversation.status === "closed"
              ? "This chat is closed."
              : conversation.status === "bot"
                ? "The bot is handling this chat."
                : "Another operator has this chat."}
        </p>
      )}
    </>
  );
}

function Bubble({ message }: { message: Message }) {
  const fromVisitor = message.sender === "visitor";
  const who = fromVisitor ? "Visitor" : message.sender === "bot" ? "Bot" : "Operator";
  const colors = fromVisitor
    ? "bg-white text-slate-900 ring-1 ring-slate-200"
    : message.sender === "bot"
      ? "bg-sky-50 text-slate-900"
      : "bg-slate-800 text-white";

  return (
    <li className={`flex flex-col ${fromVisitor ? "items-start" : "items-end"}`}>
      <span className="mb-0.5 text-xs text-slate-500">{who}</span>
      <p className={`max-w-[75%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${colors}`}>{message.text}</p>
      {/* The link the bot sent with its answer */}
      {message.link && (
        <a
          href={message.link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 text-xs text-sky-800 underline underline-offset-2 hover:no-underline"
        >
          Link sent: {message.link.label}
        </a>
      )}
      {message.sender === "operator" && <Ticks status={message.status} />}
    </li>
  );
}

// One grey tick = sent, two blue ticks = read by the visitor
function Ticks({ status }: { status: Message["status"] }) {
  const label = status === "read" ? "Read" : status === "delivered" ? "Delivered" : "Sent";
  return (
    <span className={`mt-0.5 ${status === "read" ? "text-sky-700" : "text-slate-400"}`} title={label}>
      <span className="sr-only">{label}</span>
      <svg viewBox="0 0 24 16" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="M1 8.5l4 4L13 3" />
        {status !== "sent" && <path d="M9 12.5L18 3" />}
      </svg>
    </span>
  );
}
