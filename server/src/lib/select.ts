// Fields we send back for each model. Keeps passwordHash and other
// internal columns out of responses.

export const operatorSelect = { id: true, email: true, name: true, role: true } as const;

export const tenantSelect = {
  id: true,
  slug: true,
  name: true,
  publicKey: true,
  color: true,
  welcomeText: true,
} as const;

export const conversationSelect = {
  id: true,
  visitorId: true,
  status: true,
  assignedOperatorId: true,
  createdAt: true,
  closedAt: true,
} as const;

export const messageSelect = {
  id: true,
  conversationId: true,
  sender: true,
  text: true,
  linkLabel: true,
  linkUrl: true,
  status: true,
  createdAt: true,
} as const;

export const knowledgeSelect = { id: true, question: true, answer: true } as const;
