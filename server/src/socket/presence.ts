import type { OnlineOperator } from "@svaradesk/shared";

// Who is online, per tenant. Kept in memory, so it only works with one
// server process. An operator with two tabs counts once.

const online = new Map<string, Map<string, { name: string; sockets: number }>>();

export function addOnline(tenantId: string, operatorId: string, name: string) {
  const tenant = online.get(tenantId) ?? new Map();
  online.set(tenantId, tenant);
  const entry = tenant.get(operatorId) ?? { name, sockets: 0 };
  entry.sockets += 1;
  tenant.set(operatorId, entry);
}

export function removeOnline(tenantId: string, operatorId: string) {
  const tenant = online.get(tenantId);
  const entry = tenant?.get(operatorId);
  if (!tenant || !entry) return;
  entry.sockets -= 1;
  if (entry.sockets <= 0) tenant.delete(operatorId);
  if (tenant.size === 0) online.delete(tenantId);
}

export function onlineOperators(tenantId: string): OnlineOperator[] {
  const tenant = online.get(tenantId);
  if (!tenant) return [];
  return [...tenant].map(([id, { name }]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}
