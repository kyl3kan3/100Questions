import "server-only";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { runs } from "@/lib/db/schema";

export async function getRunLibrary(userId: string, query = "", page = 1) {
  const pattern = `%${query.slice(0, 120).replace(/[\\%_]/g, "\\$&")}%`;
  const filter = and(
    eq(runs.userId, userId),
    query
      ? or(
          ilike(runs.subjectName, pattern),
          ilike(runs.canonicalDomain, pattern),
        )
      : undefined,
  );
  const db = getDb();
  const [counts, totals] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(runs)
      .where(filter),
    db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(*) filter (where status in ('complete','partial'))::int`,
      })
      .from(runs)
      .where(eq(runs.userId, userId)),
  ]);
  const pages = Math.max(1, Math.ceil(counts[0].count / 20));
  const currentPage = Math.min(
    pages,
    Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1),
  );
  const items = await db
    .select()
    .from(runs)
    .where(filter)
    .orderBy(desc(runs.createdAt), desc(runs.id))
    .limit(20)
    .offset((currentPage - 1) * 20);
  return {
    items,
    page: currentPage,
    pages,
    matching: counts[0].count,
    ...totals[0],
  };
}
