import { sql } from "drizzle-orm";
import { z } from "zod";

// Frozen questions have a stable creation time even when dispatch or polling
// updates the run. Use the same database clock in the workflow and approval API.
export function questionReviewWindowOpen(runId: string) {
  return sql<boolean>`now() < (
    SELECT max(created_at) + interval '30 minutes'
    FROM questions WHERE run_id = ${runId}::uuid
  )`;
}

export const workspaceInput = z.object({
  actions: z
    .record(
      z.uuid(),
      z.object({
        owner: z.string().trim().max(120),
        status: z.enum(["todo", "doing", "done"]),
        notes: z.string().max(2000),
        implementedAt: z.union([z.literal(""), z.iso.date()]),
      }),
    )
    .refine((value) => Object.keys(value).length <= 5),
  brandName: z.string().trim().max(120),
  reportNote: z.string().trim().max(2000),
});
