import type { Session } from "./types";

// The conversation is kept in localStorage, so it survives a page refresh.
// This storage belongs to the widget's origin, not the host site.

const storageKey = (publicKey: string) => `svaradesk:${publicKey}`;

export function loadSession(publicKey: string): Session | null {
  try {
    const raw = localStorage.getItem(storageKey(publicKey));
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Session>;
    if (s.conversationId && s.visitorId && s.visitorToken) return s as Session;
  } catch {
    // Storage blocked or broken data: start fresh
  }
  return null;
}

export function saveSession(publicKey: string, session: Session) {
  try {
    localStorage.setItem(storageKey(publicKey), JSON.stringify(session));
  } catch {
    // Storage blocked: the chat still works until the page is closed
  }
}

export function clearSession(publicKey: string) {
  try {
    localStorage.removeItem(storageKey(publicKey));
  } catch {
    // ignore
  }
}
