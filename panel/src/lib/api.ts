import type { Conversation, ConversationList, LoginResponse, MeResponse, Message, StatsResponse } from "@svaradesk/shared";

// REST calls to the same server that serves the panel

const TOKEN_KEY = "svaradesk:token";

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `Request failed with ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => request<MeResponse>("/me"),
  conversations: (status: Conversation["status"]) =>
    request<ConversationList>(`/conversations?status=${status}&pageSize=100`),
  conversation: (id: string) => request<Conversation>(`/conversations/${id}`),
  messages: (id: string) => request<{ items: Message[] }>(`/conversations/${id}/messages`),
  stats: (days: number) => request<StatsResponse>(`/stats?days=${days}`),
};
