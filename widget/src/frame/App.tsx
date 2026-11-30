import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import type { Message } from "./types";
import { useChat } from "./useChat";

const inIframe = window.parent !== window;

function closeWidget() {
  window.parent.postMessage({ type: "svaradesk:close" }, "*");
}

export function App({ publicKey }: { publicKey: string }) {
  const { config, messages, status, otherTyping, loadError, send, notifyTyping, markRead } = useChat(publicKey);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  // Opened directly (not in an iframe) counts as open
  const [open, setOpen] = useState(!inIframe);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLLIElement>(null);

  // Open and close messages from widget.js
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== window.parent) return;
      if (e.data?.type === "svaradesk:open") {
        setOpen(true);
        inputRef.current?.focus();
      }
      if (e.data?.type === "svaradesk:close") setOpen(false);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Escape closes the chat
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape" && inIframe) closeWidget();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the newest message in view
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, otherTyping]);

  // Mark bot and operator messages as read while the chat is open
  useEffect(() => {
    if (!open || document.visibilityState !== "visible") return;
    markRead(messages.filter((m) => m.sender !== "visitor" && m.status !== "read").map((m) => m.id));
  }, [open, messages, markRead]);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await send(value);
      setText("");
    } catch {
      setSendError("Your message was not sent. Please try again.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  // Enter sends, Shift+Enter makes a new line
  function onInputKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  }

  if (loadError) {
    return (
      <p role="alert" className="p-4 text-sm text-red-700">
        {loadError}
      </p>
    );
  }

  const name = config?.name ?? "Chat";
  const brand = { "--brand": config?.color ?? "#333333" } as CSSProperties;

  return (
    <div className="flex h-full flex-col bg-white text-slate-900" style={brand}>
      {/* Header */}
      <header className="flex items-center justify-between bg-[var(--brand)] px-4 py-3 text-white">
        <h1 className="text-base font-semibold">{name}</h1>
        {inIframe && (
          <button
            type="button"
            onClick={closeWidget}
            aria-label="Close chat"
            className="rounded p-1 text-xl leading-none hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            ×
          </button>
        )}
      </header>

      {/* Messages */}
      <ol
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Messages"
        className="flex flex-1 flex-col gap-2 overflow-y-auto p-4"
      >
        {config && <Bubble sender="bot" name={name} text={config.welcomeText} />}
        {messages.map((m) => (
          <Bubble key={m.id} sender={m.sender} name={name} text={m.text} status={m.status} />
        ))}
        <li ref={listEndRef} aria-hidden="true" />
      </ol>

      {/* Shown while the bot has handed over and no operator has joined yet */}
      <p role="status" className={status === "waiting" ? "border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900" : "sr-only"}>
        {status === "waiting" ? "Waiting for a person to join. You can keep writing." : ""}
      </p>

      {otherTyping && (
        <p className="px-4 pb-1 text-xs text-slate-500" role="status">
          {name} is typing…
        </p>
      )}
      {sendError && (
        <p role="alert" className="px-4 pb-1 text-xs text-red-700">
          {sendError}
        </p>
      )}

      {/* Input */}
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-200 p-3">
        <label htmlFor="message" className="sr-only">
          Type your message
        </label>
        <textarea
          id="message"
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={2000}
          onChange={(e) => {
            setText(e.target.value);
            notifyTyping();
          }}
          onKeyDown={onInputKey}
          placeholder="Write a message…"
          className="max-h-28 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-2 focus:outline-[var(--brand)]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
        >
          Send
        </button>
      </form>
    </div>
  );
}

type BubbleProps = { sender: Message["sender"]; name: string; text: string; status?: Message["status"] };

function Bubble({ sender, name, text, status }: BubbleProps) {
  const mine = sender === "visitor";
  const who = mine ? "You" : sender === "bot" ? `${name} bot` : name;
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <p
        className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
          mine ? "bg-[var(--brand)] text-white" : "bg-slate-100 text-slate-900"
        }`}
      >
        <span className="sr-only">{who}: </span>
        {text}
      </p>
      {mine && status && <Ticks status={status} />}
    </li>
  );
}

// Ticks under the visitor's own messages:
// one grey tick = saved on the server, two grey = delivered, two in brand color = read
function Ticks({ status }: { status: Message["status"] }) {
  const label = status === "read" ? "Read" : status === "delivered" ? "Delivered" : "Sent";
  const color = status === "read" ? "text-[var(--brand)]" : "text-slate-400";
  return (
    <span className={`mt-0.5 flex items-center ${color}`} title={label}>
      <span className="sr-only">{label}</span>
      <svg viewBox="0 0 24 16" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="M1 8.5l4 4L13 3" />
        {status !== "sent" && <path d="M9 12.5L18 3" />}
      </svg>
    </span>
  );
}
