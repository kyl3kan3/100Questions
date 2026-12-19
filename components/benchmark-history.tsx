import Link from "next/link";
import { TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export type ComparisonPayload = {
  metrics: Record<
    "visibility" | "citations" | "coverage",
    { baseline: number | null; current: number | null; delta: number | null }
  > & {
    competitorMentions: { baseline: number; current: number; delta: number };
  };
  modelChanges: Array<{
    key: string;
    baseline: string | null;
    current: string | null;
  }>;
  history: Array<{
    runId: string;
    completedAt: string | null;
    status: string;
    metrics: {
      visibility: number | null;
      citations: number | null;
      coverage: number | null;
      competitorMentions: number;
    };
    modelChanges: Array<{
      key: string;
      baseline: string | null;
      current: string | null;
    }>;
  }>;
};

export function BaselineComparison({ comparison }: { comparison: ComparisonPayload }) {
  const entries = [
    ["Visibility", comparison.metrics.visibility, true],
    ["Owned citations", comparison.metrics.citations, true],
    ["Answer coverage", comparison.metrics.coverage, true],
    ["Competitor mentions", comparison.metrics.competitorMentions, false],
  ] as const;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <TrendingUp className="size-5 text-accent" />
          <div>
            <CardTitle as="h2" className="text-base">
              Benchmark history
            </CardTitle>
            <CardDescription>
              The same frozen questions measured across reruns, with model updates called out.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-4 rounded-xl border border-line p-3 text-sm text-slate-700">
          <strong>
            {comparison.modelChanges.length
              ? "Model versions changed"
              : comparison.metrics.coverage.delta === null
                ? "Coverage unavailable"
                : Math.abs(comparison.metrics.coverage.delta) > 0.05
                  ? "Coverage changed"
                  : "Same questions and model versions"}
            .
          </strong>{" "}
          AI answers and search results can vary between runs. These comparisons show how scores
          moved. They can’t establish what caused the change.
        </p>
        <BenchmarkTrend history={comparison.history} />
        <div className="my-6 border-t border-line" />
        <div className="mb-3">
          <p className="text-sm font-medium text-ink">Change from previous run</p>
          <p className="mt-1 text-pretty text-xs leading-5 text-muted">
            Directional movement between the latest snapshot and its direct baseline.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {entries.map(([label, metric, ratio]) => (
            <div key={label} className="rounded-xl bg-background p-4">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">
                {ratio ? percent(metric.current) : metric.current}
              </p>
              <p
                className={`mt-1 text-xs tabular-nums ${metric.delta !== null && metric.delta > 0 ? "text-emerald-700" : metric.delta !== null && metric.delta < 0 ? "text-red-700" : "text-muted"}`}
              >
                {formatDelta(metric.delta, ratio)}
              </p>
            </div>
          ))}
        </div>
        {comparison.modelChanges.length ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
            Model versions changed for{" "}
            {comparison.modelChanges.map(({ key }) => humanize(key)).join(", ")}. Treat deltas
            as directional because both product changes and model changes may contribute.
          </p>
        ) : (
          <p className="mt-4 text-xs leading-5 text-muted">
            Provider model versions were unchanged between the baseline and this run.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

type HistoryPoint = ComparisonPayload["history"][number];

type HistoryMetric = "visibility" | "citations" | "coverage";

const historySeries: Array<{
  key: HistoryMetric;
  label: string;
  color: string;
}> = [
  { key: "visibility", label: "Visibility", color: "var(--color-accent)" },
  { key: "citations", label: "Owned citations", color: "#0f766e" },
  { key: "coverage", label: "Coverage", color: "#b45309" },
];

function BenchmarkTrend({ history }: { history: HistoryPoint[] }) {
  const width = 640;
  const height = 220;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (index: number) =>
    left + (history.length === 1 ? plotWidth / 2 : (index / (history.length - 1)) * plotWidth);
  const y = (value: number) => top + (1 - value) * plotHeight;
  return (
    <div>
      <div className="rounded-2xl bg-background p-4 inset-ring inset-ring-line sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {historySeries.map((series) => (
            <span
              className="inline-flex items-center gap-2 text-xs text-slate-700"
              key={series.key}
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: series.color }}
              />
              {series.label}
            </span>
          ))}
        </div>
        <svg
          aria-labelledby="benchmark-trend-title benchmark-trend-description"
          className="h-auto w-full overflow-visible"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          <title id="benchmark-trend-title">Benchmark metrics over time</title>
          <desc id="benchmark-trend-description">
            Visibility, owned citation rate, and answer coverage for each rerun of the same
            question set.
          </desc>
          {[0, 0.5, 1].map((tick) => (
            <g key={tick}>
              <line
                stroke="var(--color-line)"
                strokeDasharray={tick === 0 ? undefined : "4 6"}
                x1={left}
                x2={width - right}
                y1={y(tick)}
                y2={y(tick)}
              />
              <text
                fill="var(--color-muted)"
                fontSize="11"
                textAnchor="end"
                x={left - 9}
                y={y(tick) + 4}
              >
                {Math.round(tick * 100)}%
              </text>
            </g>
          ))}
          {historySeries.map((series) => (
            <g key={series.key}>
              {metricSegments(history, series.key, x, y).map((segment, index) => (
                <path
                  d={segment
                    .map(
                      (point, pointIndex) => `${pointIndex ? "L" : "M"} ${point.x} ${point.y}`,
                    )
                    .join(" ")}
                  fill="none"
                  key={`${series.key}-${index}`}
                  stroke={series.color}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              ))}
              {history.map((snapshot, index) => {
                const value = snapshot.metrics[series.key];
                if (value === null) return null;
                return (
                  <circle
                    cx={x(index)}
                    cy={y(value)}
                    fill="white"
                    key={`${series.key}-${snapshot.runId}`}
                    r="4"
                    stroke={series.color}
                    strokeWidth="2.5"
                  >
                    <title>
                      {series.label}: {percent(value)} on{" "}
                      {formatSnapshotDate(snapshot.completedAt)}
                    </title>
                  </circle>
                );
              })}
            </g>
          ))}
          <text fill="var(--color-muted)" fontSize="11" x={left} y={height - 7}>
            {formatSnapshotDate(history[0]?.completedAt ?? null)}
          </text>
          <text
            fill="var(--color-muted)"
            fontSize="11"
            textAnchor="end"
            x={width - right}
            y={height - 7}
          >
            {formatSnapshotDate(history.at(-1)?.completedAt ?? null)}
          </text>
        </svg>
      </div>
      <ol className="mt-3 grid grid-flow-col auto-cols-[minmax(13rem,1fr)] gap-2 overflow-x-auto pb-2">
        {history.map((snapshot, index) => {
          const current = index === history.length - 1;
          return (
            <li
              className="rounded-2xl bg-background p-2 inset-ring inset-ring-line"
              key={snapshot.runId}
            >
              <Link
                className="block min-h-28 rounded-lg p-3 transition-[background-color] duration-150 hover:bg-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                href={`/runs/${snapshot.runId}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted">
                    {formatSnapshotDate(snapshot.completedAt)}
                  </p>
                  {current ? <Badge variant="success">Current</Badge> : null}
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-ink tabular-nums">
                  {percent(snapshot.metrics.visibility)}
                </p>
                <p className="text-xs text-muted">visibility</p>
                <p className="mt-3 text-pretty text-[11px] leading-4 text-muted">
                  {index === 0
                    ? "Baseline snapshot"
                    : snapshot.modelChanges.length
                      ? `Model update: ${snapshot.modelChanges.map(({ key }) => humanize(key)).join(", ")}`
                      : "Provider models unchanged"}
                </p>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function metricSegments(
  history: HistoryPoint[],
  metric: HistoryMetric,
  x: (index: number) => number,
  y: (value: number) => number,
) {
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  history.forEach((snapshot, index) => {
    const value = snapshot.metrics[metric];
    if (value === null) {
      if (current.length) segments.push(current);
      current = [];
      return;
    }
    current.push({ x: x(index), y: y(value) });
  });
  if (current.length) segments.push(current);
  return segments;
}

function formatSnapshotDate(value: string | null) {
  if (!value) return "Pending";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function formatDelta(value: number | null, ratio: boolean) {
  if (value === null) return "No comparable value";
  const formatted = ratio
    ? `${Math.abs(value * 100).toFixed(1)} points`
    : String(Math.abs(value));
  return value === 0 ? "No change" : `${value > 0 ? "+" : "−"}${formatted} from baseline`;
}

function percent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

function humanize(value: string) {
  return value.replaceAll("_", " ");
}
