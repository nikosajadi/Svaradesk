"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  AgentClientToServer,
  AgentServerToClient,
  Conversation,
  MeResponse,
  Message,
  OnlineOperator,
  QueueItem,
} from "@svaradesk/shared";
import { api, ApiError, clearToken, getToken } from "./api";

type AgentSocket = Socket<AgentServerToClient, AgentClientToServer>;

// Adds new messages to the list without duplicates, oldest first
function merge(list: Message[], incoming: Message[]) {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// All live state for the operator panel: socket, queue, presence,
// my conversations and the open chat
export function useAgent(onLoggedOut: () => void) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [connected, setConnected] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [online, setOnline] = useState<OnlineOperator[]>([]);
  const [mine, setMine] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [current, setCurrent] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [visitorTyping, setVisitorTyping] = useState(false);

  const socketRef = useRef<AgentSocket | null>(null);
  const selectedRef = useRef<string | null>(null);
  const meIdRef = useRef<string | null>(null);
  const typingTimer = useRef<number | undefined>(undefined);

  // REST loads. Used at start and again after every reconnect.
  const loadMine = useCallback(async () => {
    const myId = meIdRef.current;
    if (!myId) return;
    const list = await api.conversations("assigned");
    setMine(list.items.filter((c) => c.assignedOperatorId === myId));
  }, []);

  const loadSelected = useCallback(async (id: string) => {
    // Join the room first, then load, so nothing is missed in between
    await socketRef.current?.timeout(5000).emitWithAck("conversation:open", { conversationId: id });
    const [conversation, history] = await Promise.all([api.conversation(id), api.messages(id)]);
    if (selectedRef.current !== id) return;
    setCurrent(conversation);
    setMessages((prev) => merge(prev, history.items));
  }, []);

  // Start: who am I, then connect the socket
  useEffect(() => {
    const token = getToken();
    if (!token) {
      onLoggedOut();
      return;
    }
    let socket: AgentSocket | null = null;
    let cancelled = false;

    (async () => {
      try {
        const who = await api.me();
        if (cancelled) return;
        meIdRef.current = who.operator.id;
        setMe(who);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearToken();
          onLoggedOut();
        }
        return;
      }

      socket = io("/agent", { auth: { token } });
      socketRef.current = socket;

      // Runs on the first connect and after every reconnect
      socket.on("connect", () => {
        setConnected(true);
        void loadMine();
        if (selectedRef.current) void loadSelected(selectedRef.current);
      });
      socket.on("disconnect", () => setConnected(false));
      socket.on("connect_error", (err) => {
        setConnected(false);
        if (err.message === "unauthorized") {
          clearToken();
          onLoggedOut();
        }
      });

      socket.on("queue:updated", ({ items }) => setQueue(items));
      socket.on("agent:presence", ({ operators }) => setOnline(operators));

      socket.on("message:new", (m) => {
        if (m.conversationId !== selectedRef.current) return;
        if (m.sender === "visitor") setVisitorTyping(false);
        setMessages((prev) => merge(prev, [m]));
      });
      socket.on("typing", (d) => {
        if (d.conversationId === selectedRef.current && d.from === "visitor") setVisitorTyping(d.isTyping);
      });
      socket.on("message:read", ({ conversationId, messageIds }) => {
        if (conversationId !== selectedRef.current) return;
        setMessages((prev) => prev.map((m) => (messageIds.includes(m.id) ? { ...m, status: "read" } : m)));
      });
      socket.on("conversation:status", (d) => {
        if (d.conversationId === selectedRef.current) {
          setCurrent((prev) => prev && { ...prev, status: d.status, assignedOperatorId: d.assignedOperatorId });
        }
        if (d.assignedOperatorId === meIdRef.current) void loadMine();
      });
    })();

    return () => {
      cancelled = true;
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [onLoggedOut, loadMine, loadSelected]);

  // Actions

  const select = useCallback(
    (id: string) => {
      selectedRef.current = id;
      setSelectedId(id);
      setCurrent(null);
      setMessages([]);
      setVisitorTyping(false);
      void loadSelected(id);
    },
    [loadSelected],
  );

  // Returns an error text, or null when the claim worked
  const claim = useCallback(
    async (id: string): Promise<string | null> => {
      const socket = socketRef.current;
      if (!socket?.connected) return "Not connected";
      try {
        const ack = await socket.timeout(5000).emitWithAck("conversation:claim", { conversationId: id });
        if (!ack.ok) return ack.error;
        select(id);
        void loadMine();
        return null;
      } catch {
        return "No answer from the server";
      }
    },
    [select, loadMine],
  );

  const send = useCallback(async (text: string) => {
    const socket = socketRef.current;
    const conversationId = selectedRef.current;
    if (!socket || !conversationId) throw new Error("No conversation open");
    window.clearTimeout(typingTimer.current);
    typingTimer.current = undefined;
    const ack = await socket.timeout(10_000).emitWithAck("message:send", { conversationId, text });
    if (!ack.ok) throw new Error(ack.error);
  }, []);

  const close = useCallback(async () => {
    const socket = socketRef.current;
    const conversationId = selectedRef.current;
    if (!socket || !conversationId) return "No conversation open";
    const ack = await socket.timeout(5000).emitWithAck("conversation:close", { conversationId });
    return ack.ok ? null : ack.error;
  }, []);

  // Tell the visitor we're typing, and stop after a short pause
  const notifyTyping = useCallback(() => {
    const socket = socketRef.current;
    const conversationId = selectedRef.current;
    if (!socket || !conversationId) return;
    if (typingTimer.current === undefined) socket.emit("typing", { conversationId, isTyping: true });
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => {
      socket.emit("typing", { conversationId, isTyping: false });
      typingTimer.current = undefined;
    }, 1500);
  }, []);

  const markRead = useCallback((ids: string[]) => {
    const conversationId = selectedRef.current;
    if (ids.length > 0 && conversationId) socketRef.current?.emit("message:read", { conversationId, messageIds: ids });
  }, []);

  return {
    me,
    connected,
    queue,
    online,
    mine,
    selectedId,
    current,
    messages,
    visitorTyping,
    select,
    claim,
    send,
    close,
    notifyTyping,
    markRead,
  };
}
