import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./helpers.js";

// The demo site route only serves built folders under demo-sites/

describe("/demo/:site", () => {
  it("returns 404 for a site that doesn't exist", async () => {
    const res = await request(app).get("/demo/no-such-site/");
    expect(res.status).toBe(404);
  });

  it("does not let a path leave the demo-sites folder", async () => {
    for (const path of ["/demo/..%2Fserver/package.json", "/demo/%2E%2E/package.json", "/demo/x/..%2F..%2Fpackage.json"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(404);
    }
  });

  it("serves the start page at /, with links to both sites and the panel", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    for (const link of ['href="/demo/liyan/"', 'href="/demo/brisvik/"', 'href="/panel/login/?demo"']) {
      expect(res.text).toContain(link);
    }
  });
});
