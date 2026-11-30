import type { CreateConversationResponse, WidgetConfig, WidgetMessageList } from "./types";

// REST calls. The iframe is served by the API server, so paths are relative.

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Request failed with ${status}`);
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) throw new ApiError(res.status);
  return res.json() as Promise<T>;
}

export function getConfig(key: string) {
  return request<WidgetConfig>("/api/widget/config", { headers: { "x-public-key": key } });
}

export function createConversation(key: string) {
  return request<CreateConversationResponse>("/api/widget/conversations", {
    method: "POST",
    headers: { "x-public-key": key },
  });
}

export function getMessages(key: string, conversationId: string, visitorId: string) {
  return request<WidgetMessageList>(`/api/widget/conversations/${conversationId}/messages`, {
    headers: { "x-public-key": key, "x-visitor-id": visitorId },
  });
}
