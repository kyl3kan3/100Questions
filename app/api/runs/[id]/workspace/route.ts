import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { questions, runs, runWorkspaces, actionRecommendations } from "@/lib/db/schema";
import { getRunForUser } from "@/lib/runs";
import { isSameOrigin, jsonError } from "@/lib/http";
import { questionReviewWindowOpen, workspaceInput } from "@/lib/run-workspace";
type Context = { params: Promise<{ id: string }> };
export async function GET(_: Request, context: Context) {
  const user = await getAuthenticatedUser();
  const { id } = await context.params;
  if (!user) return jsonError("Sign in first.", 401);
  if (!z.uuid().safeParse(id).success) return jsonError("Invalid run.", 400);
  const run = await getRunForUser(id, user.id);
  if (!run) return jsonError("Run not found.", 404);
  const db = getDb();
  const [workspace, frozenQuestions, actions] = await Promise.all([
    db.select().from(runWorkspaces).where(eq(runWorkspaces.runId, id)),
    db
      .select({
        id: questions.id,
        text: questions.text,
        cohort: questions.cohort,
      })
      .from(questions)
      .where(eq(questions.runId, id))
      .orderBy(questions.sortOrder),
    db
      .select({
        id: actionRecommendations.id,
        title: actionRecommendations.title,
        action: actionRecommendations.action,
      })
      .from(actionRecommendations)
      .where(eq(actionRecommendations.runId, id))
      .orderBy(actionRecommendations.rank),
  ]);
  return Response.json(
    {
      workspace: workspace[0] ?? { actions: {}, brandName: "", reportNote: "" },
      questions: frozenQuestions,
      actions,
      waiting:
        run.reviewQuestions &&
        !run.questionsApprovedAt &&
        frozenQuestions.length === run.questionCountPlanned &&
        run.status === "generating",
      active: ["queued", "generating", "querying", "analyzing"].includes(run.status),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(request: Request, context: Context) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin.", 403);
  const user = await getAuthenticatedUser();
  const { id } = await context.params;
  if (!user) return jsonError("Sign in first.", 401);
  if (!z.uuid().safeParse(id).success) return jsonError("Invalid run.", 400);
  const run = await getRunForUser(id, user.id);
  if (!run) return jsonError("Run not found.", 404);
  const body = await request.json().catch(() => null);
  if (body?.approveQuestions === true) {
    const count = await getDb()
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.runId, id));
    if (
      !run.reviewQuestions ||
      run.status !== "generating" ||
      count.length !== run.questionCountPlanned
    )
      return jsonError("Questions are not ready for approval.", 409);
    const approved = await getDb()
      .update(runs)
      .set({ questionsApprovedAt: new Date() })
      .where(
        and(
          eq(runs.id, id),
          eq(runs.userId, user.id),
          eq(runs.status, "generating"),
          isNull(runs.questionsApprovedAt),
          questionReviewWindowOpen(id),
        ),
      )
      .returning({ id: runs.id });
    if (!approved.length)
      return jsonError("This benchmark is no longer awaiting approval.", 409);
    return Response.json({ approved: true });
  }
  const parsed = workspaceInput.safeParse(body);
  if (!parsed.success) return jsonError("Check the owner, notes and implementation date.", 422);
  const valid = await getDb()
    .select({ id: actionRecommendations.id })
    .from(actionRecommendations)
    .where(eq(actionRecommendations.runId, id));
  if (
    Object.keys(parsed.data.actions).some((key) => !valid.some((action) => action.id === key))
  )
    return jsonError("Unknown action.", 422);
  await getDb()
    .insert(runWorkspaces)
    .values({ runId: id, ...parsed.data })
    .onConflictDoUpdate({
      target: runWorkspaces.runId,
      set: { ...parsed.data, updatedAt: new Date() },
    });
  return Response.json({ saved: true });
}
