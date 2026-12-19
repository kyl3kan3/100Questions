import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

export function requestClientKey(headers: Headers) {
  // Vercel overwrites this header. Do not trust a user-supplied forwarding chain.
  const address = process.env.VERCEL
    ? headers.get("x-vercel-forwarded-for")
    : "local";
  return createHash("sha256")
    .update(address || "unknown")
    .digest("hex");
}
export async function takeRequestBudget(
  key: string,
  limit: number,
  seconds: number,
) {
  const result = await getDb().execute<{ count: number }>(sql`
    INSERT INTO request_budgets (key, count, expires_at) VALUES (${key}, 1, now() + ${seconds}::integer * interval '1 second')
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN request_budgets.expires_at <= now() THEN 1 ELSE request_budgets.count + 1 END,
      expires_at = CASE WHEN request_budgets.expires_at <= now() THEN excluded.expires_at ELSE request_budgets.expires_at END
    WHERE request_budgets.expires_at <= now() OR request_budgets.count < ${limit}
    RETURNING count
  `);
  return result.rows.length === 1;
}
