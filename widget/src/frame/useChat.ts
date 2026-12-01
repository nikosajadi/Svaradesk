import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { ApiError, createConversation, getConfig, getMessages } from "./api";
import { clearSession, loadSession, saveSession } from "./session";
import {
  sessionFrom,
  type Conversation,
  type Message,
  type Session,
  type VisitorClientToServer,
  type VisitorServerToClient,
  type WidgetConfig,
} from "./types";

type VisitorSocket = Socket<VisitorServerToClient, VisitorClientToServer>;

// Adds messages to the list without duplicates, oldest first
function merge(list: Message[], incoming: Message[]) {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// All chat state for the widget: config, history, socket and sending
export function useChat(publicKey: string) {
  const [config, setConfig] = useState<WidgetConfig | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherTyping, setOtherTyping] = useState(false);
  const [status, setStatus] = useState<Conversation["status"]>("bot");
  const [operatorName, setOperatorName] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const socketRef = useRef<VisitorSocket | null>(null);
  const statusRef = useRef<Conversation["status"]>("bot");
  const typingTimer = useRef<number | undefined>(undefined);

  const applyStatus = useCallback((next: Conversation["status"], name: string | null) => {
    statusRef.current = next;
    setStatus(next);
    // Keep the name after a close, so "Elsa closed the chat" still makes sense
    if (next !== "closed") setOperatorName(name);
  }, []);

  // History over REST. Used after a refresh and after a reconnect.
  const loadHistory = useCallback(
    async (session: Session) => {
      const history = await getMessages(publicKey, session.conversationId, session.visitorId);
      setMessages((prev) => merge(prev, history.items));
      applyStatus(history.status, history.operatorName);
    },
    [publicKey, applyStatus],
  );

  // Socket
  const connect = useCallback(
    (session: Session) => {
      socketRef.current?.disconnect();
      const socket: VisitorSocket = io("/visitor", { auth: { token: session.visitorToken } });
      let connectedBefore = false;

      // After a network drop, load what was missed
      socket.on("connect", () => {
        if (connectedBefore) void loadHistory(session).catch(() => {});
        connectedBefore = true;
      });
      socket.on("message:new", (m) => {
        if (m.sender !== "visitor") setOtherTyping(false);
        setMessages((prev) => merge(prev, [m]));
      });
      socket.on("typing", (d) => {
        if (d.from !== "visitor") setOtherTyping(d.isTyping);
      });
      socket.on("conversation:status", (d) => applyStatus(d.status, d.operatorName));
      socket.on("message:read", ({ messageIds }) => {
        setMessages((prev) => prev.map((m) => (messageIds.includes(m.id) ? { ...m, status: "read" } : m)));
      });
      socket.on("connect_error", (err) => {
        // Token expired or conversation gone: forget it, the next message starts a new one
        if (err.message === "unauthorized") {
          socket.disconnect();
          clearSession(publicKey);
          sessionRef.current = null;
        }
      });

      socketRef.current = socket;
    },
    [publicKey, loadHistory, applyStatus],
  );

  // Load config and, after a refresh, the old conversation
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const cfg = await getConfig(publicKey);
        if (cancelled) return;
        setConfig(cfg);
        window.parent.postMessage({ type: "svaradesk:ready", color: cfg.color }, "*");
      } catch {
        if (!cancelled) setLoadError("The chat could not be loaded.");
        return;
      }

      const saved = loadSession(publicKey);
      if (!saved) return;
      try {
        await loadHistory(saved);
        if (cancelled) return;
        sessionRef.current = saved;
        connect(saved);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) clearSession(publicKey);
      }
    })();

    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [publicKey, connect, loadHistory]);

  // A conversation to write in. Starts a new one if there is none,
  // or if the old one was closed.
  const ensureSession = useCallback(async () => {
    if (sessionRef.current && statusRef.current !== "closed") return socketRef.current!;

    if (sessionRef.current) {
      clearSession(publicKey);
      setMessages([]);
      applyStatus("bot", null);
    }
    const session = sessionFrom(await createConversation(publicKey));
    saveSession(publicKey, session);
    sessionRef.current = session;
    connect(session);
    return socketRef.current!;
  }, [publicKey, connect, applyStatus]);

  // Send a message
  const send = useCallback(
    async (text: string) => {
      const socket = await ensureSession();
      window.clearTimeout(typingTimer.current);
      typingTimer.current = undefined;
      socket.emit("typing", { isTyping: false });
      const ack = await socket.timeout(10_000).emitWithAck("message:send", { text });
      if (!ack.ok) throw new Error(ack.error);
    },
    [ensureSession],
  );

  // "Talk to a person"
  const requestHandoff = useCallback(async () => {
    const socket = await ensureSession();
    const ack = await socket.timeout(10_000).emitWithAck("handoff:request");
    if (!ack.ok) throw new Error(ack.error);
  }, [ensureSession]);

  // Tell the other side we're typing, and stop after a short pause
  const notifyTyping = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    if (typingTimer.current === undefined) socket.emit("typing", { isTyping: true });
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => {
      socket.emit("typing", { isTyping: false });
      typingTimer.current = undefined;
    }, 1500);
  }, []);

  const markRead = useCallback((ids: string[]) => {
    if (ids.length > 0) socketRef.current?.emit("message:read", { messageIds: ids });
  }, []);

  return {
    config,
    messages,
    status,
    operatorName,
    otherTyping,
    loadError,
    send,
    requestHandoff,
    notifyTyping,
    markRead,
  };
}
