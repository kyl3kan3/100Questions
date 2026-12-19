import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sendRunNotificationEmail } from "./send-run-notification";

vi.mock("server-only", () => ({}));

const request = vi.fn<typeof fetch>();
const run = {
  runId: "43096ab7-287b-46a4-badf-75c15a8fd75d",
  recipientEmail: "owner@example.test",
  subjectName: "Example Labs",
  status: "complete",
} as const;
const sender = "100 Questions <reports@example.test>";

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("APP_URL", "https://production.example.test");
  vi.stubEnv("RESEND_API_KEY", "test-production-key");
  vi.stubEnv("RUN_NOTIFICATION_FROM_EMAIL", sender);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("run notification delivery", () => {
  it("sends the owner a private report link in both email formats and returns the provider ID", async () => {
    request.mockResolvedValueOnce(Response.json({ id: "message-1" }));

    await expect(sendRunNotificationEmail(run)).resolves.toEqual({
      sent: true,
      messageId: "message-1",
    });

    expect(request).toHaveBeenCalledExactlyOnceWith(
      "https://api.resend.com/emails",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-production-key",
          "Content-Type": "application/json",
          "Idempotency-Key": `run-finished-${run.runId}-complete`,
        }),
      }),
    );
    const url = `https://production.example.test/runs/${run.runId}`;
    expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toEqual({
      from: sender,
      to: [run.recipientEmail],
      subject: expect.stringContaining(run.subjectName),
      html: expect.stringContaining(`href="${url}"`),
      text: expect.stringContaining(url),
    });
  });

  it.each(["RESEND_API_KEY", "RUN_NOTIFICATION_FROM_EMAIL"])(
    "skips delivery when %s is missing",
    async (name) => {
      vi.stubEnv(name, "   ");
      await expect(sendRunNotificationEmail(run)).resolves.toEqual({
        sent: false,
        reason: "not_configured",
      });
      expect(request).not.toHaveBeenCalled();
    },
  );

  it("reports only the failure status and reuses the request on retry", async () => {
    request
      .mockResolvedValueOnce(
        new Response("private provider detail", { status: 503 }),
      )
      .mockResolvedValueOnce(Response.json({ id: "message-2" }));

    await expect(sendRunNotificationEmail(run)).rejects.toThrow(
      /^Run notification provider returned 503$/,
    );
    await expect(sendRunNotificationEmail(run)).resolves.toEqual({
      sent: true,
      messageId: "message-2",
    });

    const [first, retry] = request.mock.calls;
    expect(retry[1]?.headers).toEqual(first[1]?.headers);
    expect(retry[1]?.body).toBe(first[1]?.body);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("lets the workflow retry a network failure", async () => {
    request.mockRejectedValueOnce(new TypeError("Connection interrupted"));
    await expect(sendRunNotificationEmail(run)).rejects.toThrow(
      "Connection interrupted",
    );
  });

  it("does not use production credentials or the production URL in preview", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PREVIEW_RESEND_API_KEY", "");
    vi.stubEnv("PREVIEW_RUN_NOTIFICATION_FROM_EMAIL", "");
    vi.stubEnv("PREVIEW_APP_URL", "https://preview.example.test");
    await expect(sendRunNotificationEmail(run)).resolves.toEqual({
      sent: false,
      reason: "not_configured",
    });
    expect(request).not.toHaveBeenCalled();

    vi.stubEnv("PREVIEW_RESEND_API_KEY", "test-preview-key");
    vi.stubEnv("PREVIEW_RUN_NOTIFICATION_FROM_EMAIL", "preview@example.test");
    request.mockResolvedValueOnce(Response.json({ id: "preview-message" }));
    await sendRunNotificationEmail({ ...run, status: "partial" });

    const init = request.mock.calls[0][1];
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-preview-key",
      "Idempotency-Key": `run-finished-${run.runId}-partial`,
    });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      from: "preview@example.test",
      text: expect.stringContaining(
        `https://preview.example.test/runs/${run.runId}`,
      ),
    });
    expect(init?.body).not.toContain("production.example.test");
  });
});
