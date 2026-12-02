import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { demoTenants } from "../src/seed/demo-data.js";

// One server for every tenant: a new tenant must only need data, never code.
// This fails if a tenant's slug, name or key shows up in server code.

const srcDir = fileURLToPath(new URL("../src/", import.meta.url));
const skip = ["seed", "generated"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skip.includes(entry.name)) return [];
    const path = `${dir}${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(`${path}/`);
    return path.endsWith(".ts") ? [path] : [];
  });
}

describe("tenants live in data, not code", () => {
  it("has no tenant slug, name or public key in server code", () => {
    const names = demoTenants.flatMap((t) => [t.slug, t.name, t.publicKey].map((n) => n.toLowerCase()));
    const found = sourceFiles(srcDir).flatMap((file) => {
      const text = readFileSync(file, "utf8").toLowerCase();
      return names.filter((n) => text.includes(n)).map((n) => `${n} in ${file.slice(srcDir.length)}`);
    });
    expect(found).toEqual([]);
  });
});
