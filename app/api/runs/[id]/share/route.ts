import { createHash, randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { reportShares } from "@/lib/db/schema";
import { getRunForUser } from "@/lib/runs";
import { isSameOrigin, jsonError } from "@/lib/http";
type Context = { params: Promise<{ id: string }> };
async function changeShare(request: Request, context: Context, revoke: boolean) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin.", 403);
  const user = await getAuthenticatedUser();
  const { id } = await context.params;
  if (!user) return jsonError("Sign in first.", 401);
  if (!z.uuid().safeParse(id).success) return jsonError("Invalid run.", 400);
  const run = await getRunForUser(id, user.id);
  if (!run) return jsonError("Run not found.", 404);
  if (!revoke && !["complete", "partial"].includes(run.status))
    return jsonError("Finish the benchmark before sharing.", 409);
  const db = getDb();
  const lock = () =>
    db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`share:${id}`}::text,0))`);
  if (revoke) {
    await db.batch([lock(), db.delete(reportShares).where(eq(reportShares.runId, id))]);
    return Response.json({ revoked: true });
  }
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(
    Math.min(
      Date.now() + 7 * 86400000,
      // Archiving revokes all previous links. A retained summary can then be
      // shared again with its own seven-day expiration.
      run.evidenceExpiredAt ? Infinity : run.retentionExpiresAt.getTime(),
    ),
  );
  if (expiresAt <= new Date()) return jsonError("This report has expired.", 410);
  await db.batch([
    lock(),
    db.delete(reportShares).where(eq(reportShares.runId, id)),
    db.insert(reportShares).values({
      tokenHash: createHash("sha256").update(token).digest("hex"),
      runId: id,
      expiresAt,
    }),
  ]);
  return Response.json(
    { path: `/share/${token}`, expiresAt },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export const POST = (request: Request, context: Context) =>
  changeShare(request, context, false);
export const DELETE = (request: Request, context: Context) =>
  changeShare(request, context, true);
