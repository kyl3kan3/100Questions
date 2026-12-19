import { describe, expect, it, vi } from "vitest";

const moduleMocks = vi.hoisted(() => ({
  readFile: vi.fn(() => {
    throw new Error("font loading should not run for CSV exports");
  }),
}));

vi.mock("node:fs/promises", () => ({
  readFile: moduleMocks.readFile,
}));

describe("CSV export font isolation", () => {
  it(
    "does not read PDF font files while importing or building CSV",
    async () => {
      const { buildResultsCsv } = await import("./report-export");
      const csv = buildResultsCsv({ rows: [] } as never);

      expect(csv).toContain("Question,Cohort,Category,Provider");
      expect(moduleMocks.readFile).not.toHaveBeenCalled();
    },
    10_000,
  );
});
