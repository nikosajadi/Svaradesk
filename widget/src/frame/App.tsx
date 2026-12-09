import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import type { Message } from "./types";
import { useChat } from "./useChat";

const inIframe = window.parent !== window;

// The site the widget is on, sent by widget.js. Opened directly, it's this server.
const siteOrigin = originOf(new URLSearchParams(location.search).get("site")) ?? location.origin;

function originOf(url: string | null): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

// Where a bot link goes. A path like "/menu/" is on the site the widget is on.
// Links on that site open in the same tab (the whole page, not just the chat),
// other sites in a new tab. Anything that isn't http(s) is dropped.
function linkTarget(url: string): { href: string; sameSite: boolean } | null {
  try {
    const resolved = new URL(url, siteOrigin);
    if (resolved.protocol !== "https:" && resolved.protocol !== "http:") return null;
    return { href: resolved.href, sameSite: resolved.origin === siteOrigin };
  } catch {
    return null;
  }
}

function closeWidget() {
  window.parent.postMessage({ type: "svaradesk:close" }, "*");
}

export function App({ publicKey }: { publicKey: string }) {
  const { config, messages, status, operatorName, otherTyping, loadError, send, requestHandoff, notifyTyping, markRead } =
    useChat(publicKey);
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

  // Keep the newest message in view. Also when the chat opens, since a hidden
  // chat can't scroll and messages may have come in while it was closed.
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, otherTyping, open]);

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

  async function askForPerson() {
    setSendError(null);
    try {
      await requestHandoff();
    } catch {
      setSendError("Could not reach a person. Please try again.");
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
  const notice =
    status === "waiting"
      ? { text: "Waiting for a person to join. You can keep writing.", className: "border-amber-200 bg-amber-50 text-amber-900" }
      : status === "assigned"
        ? { text: `${operatorName ?? "A person"} joined the conversation.`, className: "border-green-200 bg-green-50 text-green-900" }
        : status === "closed"
          ? { text: "This chat was closed. Write a new message to start again.", className: "border-slate-200 bg-slate-50 text-slate-700" }
          : null;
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
          <Bubble
            key={m.id}
            sender={m.sender}
            name={name}
            operatorName={operatorName}
            text={m.text}
            link={m.link}
            status={m.status}
          />
        ))}
        <li ref={listEndRef} aria-hidden="true" />
      </ol>

      {/* Who is in the chat: waiting for a person, someone joined, or closed */}
      <p role="status" className={notice ? `border-t px-4 py-2 text-xs ${notice.className}` : "sr-only"}>
        {notice?.text ?? ""}
      </p>

      {otherTyping && (
        <p className="px-4 pb-1 text-xs text-slate-500" role="status">
          {operatorName ?? name} is typing…
        </p>
      )}
      {sendError && (
        <p role="alert" className="px-4 pb-1 text-xs text-red-700">
          {sendError}
        </p>
      )}

      {/* Only while the bot is answering. A clear button, so it's easy to find
          when the bot can't help. */}
      {status === "bot" && config && (
        <div className="px-3 pt-2">
          <button
            type="button"
            onClick={askForPerson}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)] px-3 py-1 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--brand)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4 0-7 2-7 4.5V20h14v-1.5C19 16 16 14 12 14z" />
            </svg>
            Talk to a person
          </button>
        </div>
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

type BubbleProps = {
  sender: Message["sender"];
  name: string;
  operatorName?: string | null;
  text: string;
  link?: Message["link"];
  status?: Message["status"];
};

function Bubble({ sender, name, operatorName, text, link, status }: BubbleProps) {
  const mine = sender === "visitor";
  const who = mine ? "You" : sender === "bot" ? `${name} bot` : (operatorName ?? name);
  const target = link ? linkTarget(link.url) : null;
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
          mine ? "bg-[var(--brand)] text-white" : "bg-slate-100 text-slate-900"
        }`}
      >
        <p className="whitespace-pre-wrap">
          <span className="sr-only">{who}: </span>
          {text}
        </p>
        {/* A link under the answer, like "Opening hours" */}
        {link && target && (
          <a
            href={target.href}
            target={target.sameSite ? "_top" : "_blank"}
            rel={target.sameSite ? undefined : "noopener noreferrer"}
            className="mt-1.5 inline-flex items-center gap-1 font-medium text-[var(--brand)] underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-[var(--brand)]"
          >
            {link.label}
            <span aria-hidden="true">→</span>
            {!target.sameSite && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        )}
      </div>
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
