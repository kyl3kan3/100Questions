export type NotifiableRunStatus =
  | "complete"
  | "partial"
  | "failed"
  | "cancelled";

type RunNotificationContentInput = {
  subjectName: string;
  status: NotifiableRunStatus;
  runUrl: string;
};

type RunNotificationContent = {
  subject: string;
  text: string;
  html: string;
};

const statusCopy: Record<
  NotifiableRunStatus,
  { subjectSuffix: string; heading: string; detail: string }
> = {
  complete: {
    subjectSuffix: "benchmark is ready",
    heading: "Your benchmark is ready",
    detail:
      "All planned provider answers finished. Your visibility results and source evidence are ready to review.",
  },
  partial: {
    subjectSuffix: "benchmark finished with partial results",
    heading: "Your benchmark results are ready",
    detail:
      "The benchmark finished with partial provider coverage. Completed answers and source evidence are ready to review.",
  },
  failed: {
    subjectSuffix: "benchmark needs attention",
    heading: "Your benchmark stopped early",
    detail:
      "The benchmark could not finish. Open the run to review its status and any evidence retained before it stopped.",
  },
  cancelled: {
    subjectSuffix: "benchmark was cancelled",
    heading: "Your benchmark was cancelled",
    detail:
      "No new provider calls will be started. Any evidence completed before cancellation remains available on the run page.",
  },
};

export function buildRunNotificationContent(
  input: RunNotificationContentInput,
): RunNotificationContent {
  const copy = statusCopy[input.status];
  const subjectName = input.subjectName.replace(/[\r\n]+/g, " ").trim() || "Your brand";
  const subject = `${subjectName}: ${copy.subjectSuffix}`;
  const text = `${copy.heading}\n\n${copy.detail}\n\nReview your benchmark: ${input.runUrl}\n\n- 100 Questions`;

  return {
    subject,
    text,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f8fafc;color:#101820;font-family:Arial,Helvetica,sans-serif">
    <div style="max-width:520px;margin:24px auto;padding:32px 24px;background:#ffffff;border:1px solid #dce4ed;border-radius:22px">
      <p style="margin:0 0 24px;color:#135cbe;font-size:16px;font-weight:700">100 Questions</p>
      <h1 style="margin:0 0 16px;color:#101820;font-size:28px;line-height:1.2">${escapeHtml(copy.heading)}</h1>
      <p style="margin:0 0 24px;color:#3e5067;font-size:16px;line-height:1.6">${escapeHtml(subjectName)}</p>
      <p style="margin:0 0 28px;color:#3e5067;font-size:15px;line-height:1.7">${escapeHtml(copy.detail)}</p>
      <a href="${escapeHtml(input.runUrl)}" style="display:inline-block;border-radius:28px;background:#101820;color:#ffffff;padding:13px 18px;font-size:14px;font-weight:700;text-decoration:none">Review benchmark</a>
      <p style="margin:32px 0 0;color:#556578;font-size:12px;line-height:1.6">You received this email because you started a benchmark on 100 Questions.</p>
    </div>
  </body>
</html>`,
  };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[character]!,
  );
}
