import { createHash } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { reportShares, runs, runWorkspaces } from "@/lib/db/schema";
import { getRunResultsForUser } from "@/lib/runs";
import { summarizeBenchmark } from "@/lib/benchmark-comparison";
export const dynamic = "force-dynamic";
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
const percent = (value: number | null) =>
  value === null ? "Unavailable" : `${Math.round(value * 100)}%`;
export async function GET(
  _: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token))
    return new Response("Report link unavailable", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  const db = getDb();
  const [share] = await db
    .select({ run: runs, expiresAt: reportShares.expiresAt })
    .from(reportShares)
    .innerJoin(runs, eq(runs.id, reportShares.runId))
    .where(
      and(
        eq(
          reportShares.tokenHash,
          createHash("sha256").update(token).digest("hex"),
        ),
        gt(reportShares.expiresAt, new Date()),
      ),
    );
  if (!share)
    return new Response("Report link expired or revoked", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  const payload = await getRunResultsForUser(share.run.id, share.run.userId);
  if (!payload)
    return new Response("Report unavailable", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  const [branding] = await db
    .select({ brandName: runWorkspaces.brandName, reportNote: runWorkspaces.reportNote })
    .from(runWorkspaces)
    .where(eq(runWorkspaces.runId, share.run.id));
  const summary = summarizeBenchmark(payload);
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Shared AI visibility report</title>
  <style>
    * { box-sizing:border-box }
    body { margin:0; background:#f8fafc; color:#101821; font:16px/1.6 system-ui,sans-serif; overflow-wrap:anywhere }
    main { max-width:900px; margin:auto; padding:clamp(32px,6vw,76px) 20px }
    h1,h2,h3,p { margin:0 }
    h1,h2,h3 { line-height:1.15; letter-spacing:-.035em; text-wrap:balance }
    h1 { font-size:clamp(30px,5vw,48px); margin:16px 0 }
    h2 { font-size:24px; margin:40px 0 16px }
    h3 { font-size:19px; margin-bottom:10px }
    p { color:#546273; white-space:pre-wrap }
    .brand { color:#205dc6; font-weight:650 }
    .note { margin-top:20px; color:#101821; border-left:3px solid #205dc6; padding-left:16px }
    section { background:white; border:1px solid #dfe5eb; border-radius:22px; padding:24px; box-shadow:0 2px 4px #10182105 }
    .scores { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr)); gap:24px; margin-top:28px; font-size:14px; color:#546273 }
    strong { display:block; font-size:30px; line-height:1.25; letter-spacing:-.035em; color:#205dc6; font-variant-numeric:tabular-nums }
    section + section { margin-top:12px }
    footer { margin-top:36px; padding-top:20px; border-top:1px solid #dfe5eb; font-size:13px }
    footer p + p { margin-top:8px }
  </style>
</head>
<body>
<main>
  <p class="brand">${escape(branding?.brandName || "100 Questions")}</p>
  <h1>${escape(share.run.subjectName)} — AI visibility report</h1>
  <p>Benchmark completed ${escape(share.run.completedAt?.toISOString().slice(0, 10) || "recently")}. These results reflect answers from web-grounded AI providers at the time of the benchmark.</p>
  ${branding?.reportNote ? `<p class="note">${escape(branding.reportNote)}</p>` : ""}
  <section class="scores" aria-label="Summary scores">
    <div>Visibility<strong>${percent(summary.visibility)}</strong></div>
    <div>Owned citations<strong>${percent(summary.citations)}</strong></div>
    <div>Coverage<strong>${percent(summary.coverage)}</strong></div>
  </section>
  ${payload.actionPlan.length ? "<h2>Prioritized actions</h2>" : ""}
  ${payload.actionPlan.map((action) => `<section><h3>${escape(action.title)}</h3><p>${escape(action.action)}</p></section>`).join("")}
  <footer>
    <p>Measurement by 100 Questions. Scores with coverage below 90% are provisional. Model updates and changing search results can affect comparisons.</p>
    <p>This link expires ${escape(share.expiresAt.toISOString().slice(0, 10))} and the report owner can revoke it at any time. Internal notes, account information and raw answers stay private.</p>
  </footer>
</main>
</body>
</html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
