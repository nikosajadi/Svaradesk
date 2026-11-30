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

// All chat state for the widget: config, history, socket and sending
export function useChat(publicKey: string) {
  const [config, setConfig] = useState<WidgetConfig | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherTyping, setOtherTyping] = useState(false);
  const [status, setStatus] = useState<Conversation["status"]>("bot");
  const [loadError, setLoadError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const socketRef = useRef<VisitorSocket | null>(null);
  const typingTimer = useRef<number | undefined>(undefined);

  // Socket
  const connect = useCallback(
    (session: Session) => {
      socketRef.current?.disconnect();
      const socket: VisitorSocket = io("/visitor", { auth: { token: session.visitorToken } });

      socket.on("message:new", (m) => {
        if (m.sender !== "visitor") setOtherTyping(false);
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      });
      socket.on("typing", (d) => {
        if (d.from !== "visitor") setOtherTyping(d.isTyping);
      });
      socket.on("conversation:status", (d) => setStatus(d.status));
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
    [publicKey],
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
        const history = await getMessages(publicKey, saved.conversationId, saved.visitorId);
        if (cancelled) return;
        setMessages(history.items);
        setStatus(history.status);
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
  }, [publicKey, connect]);

  // Send a message. The first message starts the conversation.
  const send = useCallback(
    async (text: string) => {
      if (!sessionRef.current) {
        const session = sessionFrom(await createConversation(publicKey));
        saveSession(publicKey, session);
        sessionRef.current = session;
        connect(session);
      }
      window.clearTimeout(typingTimer.current);
      const socket = socketRef.current!;
      socket.emit("typing", { isTyping: false });
      const ack = await socket.timeout(10_000).emitWithAck("message:send", { text });
      if (!ack.ok) throw new Error(ack.error);
    },
    [publicKey, connect],
  );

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

  return { config, messages, status, otherTyping, loadError, send, notifyTyping, markRead };
}
