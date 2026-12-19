import { describe, expect, it } from "vitest";
import { workspaceInput } from "./run-workspace";
describe("implementation workspace validation", () => {
  const id = "f1688b75-137b-4666-9cbe-ae0b47ce6e72";
  const action = { owner: "Kyle", status: "done", notes: "Published", implementedAt: "2026-09-23" };
  it("accepts bounded implementation records", () => {
    expect(workspaceInput.safeParse({ actions: { [id]: action }, brandName: "Team", reportNote: "For the client" }).success).toBe(true);
  });
  it("rejects invalid action IDs, impossible dates and oversized notes", () => {
    for (const actions of [{ arbitrary: action }, { [id]: { ...action, implementedAt: "2026-02-30" } }, { [id]: { ...action, notes: "x".repeat(2001) } }]) {
      expect(workspaceInput.safeParse({ actions, brandName: "", reportNote: "" }).success).toBe(false);
    }
  });
});
