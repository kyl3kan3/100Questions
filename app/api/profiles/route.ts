import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { brandProfiles } from "@/lib/db/schema";
import { isSameOrigin, jsonError } from "@/lib/http";
import { createRunSchema } from "@/lib/validation/run";
export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return jsonError("Sign in first.", 401);
  const profiles = await getDb()
    .select()
    .from(brandProfiles)
    .where(eq(brandProfiles.userId, user.id))
    .orderBy(desc(brandProfiles.updatedAt))
    .limit(100);
  return Response.json(
    { profiles },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin.", 403);
  const user = await getAuthenticatedUser();
  if (!user) return jsonError("Sign in first.", 401);
  const parsed = createRunSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return jsonError("Complete the brief before saving a profile.", 422);
  const [profile] = await getDb()
    .insert(brandProfiles)
    .values({
      userId: user.id,
      name: parsed.data.subjectName,
      brief: parsed.data,
    })
    .onConflictDoUpdate({
      target: [brandProfiles.userId, brandProfiles.name],
      set: { brief: parsed.data, updatedAt: new Date() },
    })
    .returning();
  return Response.json({ profile });
}
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin.", 403);
  const user = await getAuthenticatedUser();
  if (!user) return jsonError("Sign in first.", 401);
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return jsonError("Invalid profile.", 400);
  await getDb()
    .delete(brandProfiles)
    .where(
      and(eq(brandProfiles.id, id.data), eq(brandProfiles.userId, user.id)),
    );
  return Response.json({ deleted: true });
}
