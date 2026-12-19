"use client";

import { useEffect, useState } from "react";
import { BaselineComparison, type ComparisonPayload } from "@/components/benchmark-history";
import type { BenchmarkSummary } from "@/lib/benchmark-comparison";

const percent = (value: number | null) =>
  value === null ? "Unavailable" : `${Math.round(value * 100)}%`;

export function RetainedSummary({
  runId,
  subjectName,
  summary,
  hasBaseline,
}: {
  runId: string;
  subjectName: string;
  summary: BenchmarkSummary | null;
  hasBaseline: boolean;
}) {
  const [comparison, setComparison] = useState<ComparisonPayload | null>(null);
  useEffect(() => {
    if (!hasBaseline) return;
    let active = true;
    fetch(`/api/runs/${runId}/comparison`)
      .then(async (r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active) setComparison(data);
      })
      .catch(() => {
        /* Summary remains available offline. */
      });
    return () => {
      active = false;
    };
  }, [runId, hasBaseline]);
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <p className="eyebrow mb-2">Retained summary</p>
        <h1 className="text-3xl font-semibold wrap-anywhere">{subjectName}</h1>
        <p className="my-5 text-muted">
          Raw answer evidence has expired. You chose to retain this brief, frozen questions,
          action plan and summary scores for later comparisons. Delete this benchmark to remove
          them.
        </p>
        {summary && (
          <div className="grid gap-5 sm:grid-cols-3">
            {(["visibility", "citations", "coverage"] as const).map((key) => (
              <div key={key} className="rounded-2xl bg-background p-4">
                <p className="mb-1 text-sm text-muted capitalize">
                  {key === "citations" ? "Owned citations" : key}
                </p>
                <p className="text-3xl font-semibold text-accent tabular-nums">
                  {percent(summary[key])}
                </p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-5 text-sm text-muted">
          Coverage below 90% is provisional. Changes in models, search results and coverage can
          affect comparisons.
        </p>
      </section>
      {comparison && <BaselineComparison comparison={comparison} />}
    </div>
  );
}
