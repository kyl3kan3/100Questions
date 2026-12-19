import { afterEach, describe, expect, it, vi } from "vitest";
import { applicationOrigin, environmentValue } from "./environment";
afterEach(() => vi.unstubAllEnvs());
describe("deployment isolation", () => {
  it("never falls back to production credentials in preview", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("DATABASE_URL", "production-value");
    vi.stubEnv("PREVIEW_DATABASE_URL", "");
    expect(environmentValue("DATABASE_URL")).toBeUndefined();
    vi.stubEnv("PREVIEW_DATABASE_URL", "preview-value");
    expect(environmentValue("DATABASE_URL")).toBe("preview-value");
  });
  it("keeps reset and report links on the preview deployment", () => {
    vi.stubEnv("VERCEL_ENV", "preview"); vi.stubEnv("APP_URL", "https://production.example");
    vi.stubEnv("PREVIEW_APP_URL", ""); vi.stubEnv("VERCEL_URL", "branch.example");
    expect(applicationOrigin()).toBe("https://branch.example");
  });
});
