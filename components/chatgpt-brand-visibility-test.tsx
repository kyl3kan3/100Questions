"use client";

import { useMemo, useState } from "react";

import { CHATGPT_BRAND_VISIBILITY_PROMPTS } from "@/lib/public-tool-data";

type Result = "not-tested" | "absent" | "mentioned" | "cited";

export function ChatgptBrandVisibilityTest() {
  const [results, setResults] = useState<Result[]>(() =>
    CHATGPT_BRAND_VISIBILITY_PROMPTS.map(() => "not-tested"),
  );

  const summary = useMemo(() => {
    const tested = results.filter((result) => result !== "not-tested").length;
    const mentions = results.filter(
      (result) => result === "mentioned" || result === "cited",
    ).length;
    const citations = results.filter((result) => result === "cited").length;

    return {
      tested,
      mentionRate: tested ? Math.round((mentions / tested) * 100) : 0,
      citationRate: tested ? Math.round((citations / tested) * 100) : 0,
    };
  }, [results]);

  return (
    <div className="rounded-[26px] bg-white p-6 inset-ring inset-ring-line sm:p-8">
      <div className="grid gap-6 border-b border-line pb-7 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow">10-prompt manual test</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink">
            Record what ChatGPT actually returns
          </h2>
          <p className="mt-3 max-w-3xl leading-7 text-muted">
            Replace the bracketed fields, use fresh sessions with consistent web
            search settings, save each answer, and classify the visible result.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ["Tested", `${summary.tested}/10`],
            ["Mention rate", `${summary.mentionRate}%`],
            ["Citation rate", `${summary.citationRate}%`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-background px-3 py-3 inset-ring inset-ring-line">
              <p className="font-mono text-lg text-accent">{value}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.08em] text-muted">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <ol className="mt-6 space-y-3">
        {CHATGPT_BRAND_VISIBILITY_PROMPTS.map((prompt, index) => (
          <li key={prompt} className="grid gap-3 rounded-2xl bg-background p-4 md:grid-cols-[1fr_11rem] md:items-center">
            <div className="flex gap-3 text-sm leading-6 text-slate-700">
              <span className="font-mono text-[11px] text-muted">{String(index + 1).padStart(2, "0")}</span>
              <span>{prompt}</span>
            </div>
            <select
              aria-label={`Result for prompt ${index + 1}`}
              className="h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base text-ink shadow-xs outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 sm:text-sm"
              value={results[index]}
              onChange={(event) => {
                const result = event.target.value as Result;
                setResults((current) =>
                  current.map((value, resultIndex) =>
                    resultIndex === index ? result : value,
                  ),
                );
              }}
            >
              <option value="not-tested">Not tested</option>
              <option value="absent">Brand absent</option>
              <option value="mentioned">Brand mentioned</option>
              <option value="cited">Brand + owned citation</option>
            </select>
          </li>
        ))}
      </ol>
    </div>
  );
}
