import request from "supertest";
import { describe, expect, it } from "vitest";
import { TEST_PASSWORD } from "./global-setup.js";
import { app, login, users } from "./helpers.js";

describe("health", () => {
  it("returns ok when the database is up", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("POST /api/auth/login", () => {
  it("returns a token and the operator", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: users.brisvikAdmin, password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.operator).toMatchObject({ email: users.brisvikAdmin, role: "admin" });
    expect(res.body.operator.passwordHash).toBeUndefined();
  });

  it("rejects a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: users.brisvikAdmin, password: "wrong-password" });
    expect(res.status).toBe(401);
  });

  it("rejects an unknown email the same way", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: TEST_PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Wrong email or password");
  });

  it("validates the body", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.issues.map((i: { path: string }) => i.path)).toEqual(
      expect.arrayContaining(["email", "password"]),
    );
  });
});

describe("GET /api/me", () => {
  it("returns the operator and tenant", async () => {
    const token = await login(users.liyanAgent);
    const res = await request(app).get("/api/me").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.operator).toMatchObject({ email: users.liyanAgent, role: "agent" });
    expect(res.body.tenant).toMatchObject({ slug: "liyan", name: "Kafé Liyan" });
  });

  it("needs a token", async () => {
    const res = await request(app).get("/api/me");
    expect(res.status).toBe(401);
  });

  it("rejects a bad token", async () => {
    const res = await request(app).get("/api/me").set("Authorization", "Bearer nope");
    expect(res.status).toBe(401);
  });
});

describe("docs", () => {
  it("serves the OpenAPI document", async () => {
    const res = await request(app).get("/api/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(Object.keys(res.body.paths)).toContain("/api/conversations");
  });

  it("serves Swagger UI", async () => {
    const res = await request(app).get("/api/docs/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger");
  });
});
