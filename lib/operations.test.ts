import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getAuthenticatedUser, getOperationsSnapshot } = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  getOperationsSnapshot: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound() {
    throw new Error("Not found");
  },
}));
vi.mock("@/components/brand-mark", () => ({ BrandMark: () => null }));
vi.mock("@/lib/auth/session", () => ({ getAuthenticatedUser }));
vi.mock("@/lib/operations", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./operations")>()),
  getOperationsSnapshot,
}));

import { AppHeader } from "@/components/app-header";
import OperationsPage from "@/app/ops/page";

const operator = { id: "operator-10", email: "operator@example.test" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("OPERATIONS_USER_IDS", "operator-9, operator-10");
  vi.stubEnv("PREVIEW_OPERATIONS_USER_IDS", undefined);
  getAuthenticatedUser.mockResolvedValue(operator);
  getOperationsSnapshot.mockResolvedValue({
    runs: [],
    providers: [],
    failures: [],
    billing: { unclaimed: 2, billing_failed: 0, dispatch_failed: 1, stale_runs: 0 },
  });
});

afterEach(() => vi.unstubAllEnvs());

async function expectHidden() {
  await expect(OperationsPage()).rejects.toThrow("Not found");
  expect(getOperationsSnapshot).not.toHaveBeenCalled();
}

describe("operations dashboard access", () => {
  it("hides the page from signed-out visitors before reading any metrics", async () => {
    getAuthenticatedUser.mockResolvedValue(null);
    await expectHidden();
  });

  it("denies access when no operators are configured", async () => {
    vi.stubEnv("OPERATIONS_USER_IDS", undefined);
    await expectHidden();
  });

  it("requires an exact operator ID even for an unlimited account with the same email", async () => {
    getAuthenticatedUser.mockResolvedValue({ ...operator, id: "operator-1" });
    vi.stubEnv("UNLIMITED_ACCESS_USER_IDS", "operator-1");
    await expectHidden();
  });

  it("shows the Operations link only in the operator's header", () => {
    const header = (userId: string) =>
      renderToStaticMarkup(AppHeader({ userId, email: operator.email }));
    expect(header(operator.id)).toContain('href="/ops"');
    expect(header("operator-1")).not.toContain('href="/ops"');
  });

  it("renders the operations queues for a listed operator", async () => {
    const html = renderToStaticMarkup(await OperationsPage());
    expect(getOperationsSnapshot).toHaveBeenCalledTimes(1);
    expect(html).toContain("Unclaimed purchases");
    expect(html).toContain("Failed billing events");
  });

  it("never inherits production operator access in preview", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    await expectHidden();
  });

  it("allows a preview-only operator exclusively on preview deployments", async () => {
    vi.stubEnv("PREVIEW_OPERATIONS_USER_IDS", "preview-operator");
    getAuthenticatedUser.mockResolvedValue({ ...operator, id: "preview-operator" });
    await expectHidden();
    vi.stubEnv("VERCEL_ENV", "preview");
    await OperationsPage();
    expect(getOperationsSnapshot).toHaveBeenCalledTimes(1);
  });
});
