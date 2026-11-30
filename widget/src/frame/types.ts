// Types from the shared package. Imported as types only, so zod is not bundled.
export type {
  Conversation,
  CreateConversationResponse,
  Message,
  WidgetMessageList,
  SendAck,
  VisitorClientToServer,
  VisitorServerToClient,
  WidgetConfig,
} from "@svaradesk/shared";

import type { CreateConversationResponse } from "@svaradesk/shared";

export type Session = {
  conversationId: string;
  visitorId: string;
  visitorToken: string;
};

export function sessionFrom(res: CreateConversationResponse): Session {
  return { conversationId: res.conversation.id, visitorId: res.visitorId, visitorToken: res.visitorToken };
}
