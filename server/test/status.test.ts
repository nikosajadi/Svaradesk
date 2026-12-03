import { describe, expect, it } from "vitest";
import { canMove, statusBefore } from "../src/lib/status.js";

// bot -> waiting -> assigned -> closed, never back and never skipping a step

describe("conversation status rules", () => {
  it("allows each step forward", () => {
    expect(canMove("bot", "waiting")).toBe(true);
    expect(canMove("waiting", "assigned")).toBe(true);
    expect(canMove("assigned", "closed")).toBe(true);
  });

  it("never moves back", () => {
    expect(canMove("waiting", "bot")).toBe(false);
    expect(canMove("assigned", "waiting")).toBe(false);
    expect(canMove("closed", "assigned")).toBe(false);
    expect(canMove("closed", "bot")).toBe(false);
  });

  it("never skips a step or stays in place", () => {
    expect(canMove("bot", "assigned")).toBe(false);
    expect(canMove("bot", "closed")).toBe(false);
    expect(canMove("waiting", "closed")).toBe(false);
    expect(canMove("waiting", "waiting")).toBe(false);
  });

  it("gives the one status each move starts from", () => {
    expect(statusBefore("waiting")).toBe("bot");
    expect(statusBefore("assigned")).toBe("waiting");
    expect(statusBefore("closed")).toBe("assigned");
  });
});
