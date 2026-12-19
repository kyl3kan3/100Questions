"use client";

import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronDown,
  Lightbulb,
  ListChecks,
  MessagesSquare,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { actions, competitors, evidence, providers } from "@/lib/sample-report";
import { cn } from "@/lib/utils";

const views = [
  ["Overview", ChartNoAxesColumn],
  ["Questions", MessagesSquare],
  ["Action plan", ListChecks],
] as const;

const providerIcons = {
  OpenAI: "openai",
  Claude: "claude-color",
  Gemini: "gemini-color",
  Grok: "grok",
};

function NorthstarIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16 0 18.8 10.7 27.3 4.7 21.3 13.2 32 16 21.3 18.8 27.3 27.3 18.8 21.3 16 32 13.2 21.3 4.7 27.3 10.7 18.8 0 16 10.7 13.2 4.7 4.7 13.2 10.7Z" />
    </svg>
  );
}

function VisibilityGauge() {
  const percent = 38;
  return (
    <div className="mx-auto mt-5 max-w-[188px] text-center">
      <div className="relative">
        <svg viewBox="0 0 200 105" aria-hidden="true" className="w-full">
          {Array.from({ length: 50 }, (_, index) => (
            <rect
              key={index}
              x="1"
              y="98"
              width="19"
              height="4"
              rx="1.6"
              transform={`rotate(${(index * 180) / 49} 100 100)`}
              fill={index * 2 < percent ? `hsl(216 94% ${50 + index * 1.24}%)` : "#e5e9ef"}
            />
          ))}
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-[44px] md:max-lg:text-[36px] leading-none font-semibold tracking-[-0.065em]">
          {percent}%
        </p>
      </div>
      <p className="mt-3 text-[13px] text-muted">28 of 73 answers</p>
    </div>
  );
}

const brandIcons = {
  Luminary: <path d="m12 1 10 19h-5L12 10 7 20H2z" fill="#fa8944" />,
  MetricFlow: <path d="M1 18V8l5-5v15l-5 4zm8 0V8l5-5v15l-5 4zm8 0V8l5-5v15l-5 4z" fill="#8961e9" />,
  Beacon: <path d="M12 1 23 12 12 23 1 12zm0 7-4 4 4 4 4-4z" fillRule="evenodd" fill="#10b394" />,
};

function Overview() {
  return (
    <div className="grid divide-y divide-line md:grid-cols-[27fr_40fr_33fr] md:divide-x md:divide-y-0 md:py-7">
      <section className="p-6 md:px-6 md:py-0 lg:px-8">
        <h3 className="font-semibold tracking-[-0.025em]">AI visibility score</h3>
        <VisibilityGauge />
      </section>
      <section className="min-w-0 p-6 md:px-6 md:py-0 lg:px-8">
        <h3 className="font-semibold tracking-[-0.025em]">Visibility by model</h3>
        <ul className="mt-5 grid gap-4">
          {providers.map(([provider, value]) => (
            <li key={provider} className="grid grid-cols-[5.6rem_1fr_2.25rem] items-center gap-2 text-sm lg:gap-4">
              <span className="flex items-center gap-2 font-medium">
                <Image src={`/providers/${providerIcons[provider]}.svg`} width={20} height={20} alt="" />
                {provider}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-[#edf0f5]">
                <span className="block h-full rounded-full bg-[#4386ff]" style={{ width: `${value}%` }} />
              </span>
              <span className="text-right font-semibold tabular-nums">{value}%</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="p-6 md:px-6 md:py-0 lg:px-8">
        <h3 className="font-semibold tracking-[-0.025em]">Brand mentions</h3>
        <ol className="mt-5 grid gap-4">
          {[...competitors].sort((a, b) => b[1] - a[1]).map(([brand, count]) => (
            <li key={brand} className="flex items-center gap-2 text-sm font-medium">
              {brand === "Northstar (you)" ? <NorthstarIcon className="size-5 text-blue-600" /> : (
                <svg className="size-5" viewBox="0 0 24 24" aria-hidden="true">{brandIcons[brand]}</svg>
              )}
              {brand}
              <span className="ml-auto font-semibold tabular-nums">{count}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Questions() {
  return (
    <div className="divide-y divide-line px-5 sm:px-8">
      {evidence.map((item) => (
        <details key={item.id} className="group">
          <summary className="flex list-none items-center justify-between gap-4 py-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <span>{item.question}</span>
            <span className="flex shrink-0 items-center gap-3 text-muted">
              <span className="hidden sm:inline">{item.agreement}</span>
              <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
            </span>
          </summary>
          <div className="pb-5 text-sm leading-6 text-muted">
            <p>{item.mentioned}.</p>
            <p>Competing brands in these answers include {item.competitors}.</p>
            <Link className="mt-2 inline-flex items-center gap-1 text-accent hover:underline" href={`/sample-report#evidence-${item.id}`}>
              See sources and responses <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </details>
      ))}
    </div>
  );
}

function ActionPlan() {
  return (
    <ol className="divide-y divide-line px-5 sm:px-8">
      {actions.map(({ title, action, rationale }, index) => (
        <li key={title}>
          <details className="group">
            <summary className="flex list-none items-center gap-3 py-3.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-tint text-xs text-accent">{index + 1}</span>
              {title}
              <ChevronDown className="ml-auto size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-2 pb-5 pl-9 text-sm leading-6">
              <p className="text-muted">{rationale}</p>
              <p>{action}</p>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

export function ReportPreview() {
  const [view, setView] = useState<(typeof views)[number][0]>("Overview");

  return (
    <section
      aria-label="Interactive sample report for a fictional brand"
      className="mx-auto w-[94%] max-w-[1016px] rounded-[28px] border border-white/80 bg-white/55 p-1.5 text-left shadow-[0_16px_54px_-18px_rgba(16,38,68,.22)] backdrop-blur-lg sm:p-2"
    >
      <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_2px_6px_#10264412,0_0_0_1px_#1026440a]">
        <div className="flex flex-col gap-4 border-b border-line px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 lg:gap-3">
            <NorthstarIcon className="size-7 text-blue-600 sm:size-8" />
            <h2 className="text-base font-semibold tracking-[-0.04em] sm:text-lg lg:text-xl">
              Northstar Analytics
            </h2>
            <span className="rounded-full bg-[#f0f3f7] px-2.5 py-1 text-[11px] font-medium text-muted sm:text-xs">
              Sample report
            </span>
          </div>
          <div role="group" aria-label="Report view" className="grid shrink-0 grid-cols-3 gap-0.5 rounded-xl bg-[#f1f4f8] p-1 sm:flex sm:justify-center">
            {views.map(([label, Icon]) => (
              <button
                type="button"
                key={label}
                aria-pressed={view === label}
                onClick={() => setView(label)}
                className={cn(
                  "flex min-h-9 items-center justify-center gap-1.5 rounded-[9px] text-xs font-medium tracking-[-0.01em] transition-colors sm:px-2.5 sm:text-[13px] lg:px-3",
                  view === label ? "bg-white text-ink shadow-[0_1px_4px_#1026441c]" : "text-muted hover:text-ink",
                )}
              >
                <Icon aria-hidden="true" className="hidden size-4 sm:block" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-[236px]">
          <div hidden={view !== "Overview"}><Overview /></div>
          <div hidden={view !== "Questions"}><Questions /></div>
          <div hidden={view !== "Action plan"}><ActionPlan /></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-background px-5 py-4 text-[13px] sm:px-8">
          <p className="flex items-center gap-2 text-muted">
            <Lightbulb aria-hidden="true" className="size-4 shrink-0 text-accent" />
            AI cited Northstar’s website in 25% of eligible answers.
          </p>
          <Link href="/sample-report" className="inline-flex items-center gap-1 font-semibold hover:text-accent">
            View full report <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
