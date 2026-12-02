// Logging that never prints chat text.
// Error messages can quote the data that caused them (a visitor's message,
// for example), so only the error's name, code and stack frames are logged.

function describe(err: unknown) {
  if (!(err instanceof Error)) return typeof err;
  const { code, status } = err as Error & { code?: unknown; status?: unknown };
  const where = err.stack?.split("\n").slice(1, 4).join("\n") ?? "";
  return [err.name, code ?? status ?? "", where].filter(Boolean).join(" ");
}

export function logError(context: string, err: unknown) {
  console.error(`[${context}] ${describe(err)}`);
}

// Only fixed text from our own code goes in here, never user input
export function logWarning(context: string, text: string, err?: unknown) {
  console.warn(`[${context}] ${text}${err === undefined ? "" : `: ${describe(err)}`}`);
}
