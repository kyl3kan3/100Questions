"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildReadinessOffer } from "@/lib/readiness-offer";
import type {
  DiscoverySignal,
  StartupChatgptVisibilityResult,
} from "@/lib/startup-chatgpt-visibility";
import { cn } from "@/lib/utils";

type Props = {
  embed?: boolean;
};

export function ChatgptStartupVisibilityWidget({ embed = false }: Props) {
  const [query, setQuery] = useState("");
  const [result, setResult] =
    useState<StartupChatgptVisibilityResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (!value || loading) return;

    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/tools/chatgpt-startup-visibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: value }),
      });
      const payload = (await response.json().catch(() => null)) as
        | StartupChatgptVisibilityResult
        | { error?: string }
        | null;

      if (!response.ok || !payload || !("score" in payload)) {
        throw new Error(
          payload && "error" in payload && payload.error
            ? payload.error
            : "Check failed.",
        );
      }

      setResult(payload);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Check failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  const offer = buildReadinessOffer(
    result?.domain ?? result?.brandName ?? "",
    result?.score ?? 0,
    "website",
  );

  return (
    <div
      className={cn(
        embed
          ? "min-h-[480px] bg-background px-3 py-3 text-ink sm:px-4"
          : "rounded-[26px] bg-white p-6 inset-ring inset-ring-line sm:p-8",
      )}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block">
          <span className={cn("font-medium text-ink", embed ? "text-sm" : "text-base")}>
            Your startup domain or brand
          </span>
          <Input
            className={cn("mt-2", embed && "h-10 text-sm")}
            placeholder="acme.com or Acme"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            enterKeyHint="go"
          />
        </label>
        <Button
          type="submit"
          className={cn("w-full", embed && "h-10 text-sm")}
          disabled={loading || !query.trim()}
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Checking…
            </>
          ) : (
            "Get preview score"
          )}
        </Button>
      </form>

      {error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>
      ) : null}

      {result ? (
        <section className={cn("mt-4 space-y-3", embed && "mt-3")} aria-live="polite">
          <div className="flex items-end justify-between gap-3 rounded-2xl bg-background px-4 py-3 inset-ring inset-ring-line">
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
                Discovery readiness
              </p>
              <p className="mt-1 text-sm text-slate-700">
                {result.domain ?? result.brandName}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-3xl font-semibold text-accent">
                {result.score}
                <span className="text-lg text-muted">/100</span>
              </p>
              <p className="text-xs text-muted">Grade {result.grade}</p>
            </div>
          </div>

          <p className="text-xs leading-5 text-muted">{result.methodology}</p>

          {result.fetchNote ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-900">
              {result.fetchNote}
            </p>
          ) : null}

          <ul className="space-y-2">
            {result.questions.map((question) => (
              <li
                key={question.text}
                className="rounded-xl bg-background px-3 py-2 inset-ring inset-ring-line"
              >
                <p className="text-xs leading-5 text-ink">{question.text}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] leading-5 text-muted">
                  <SignalBadge signal={question.signal} />
                  <span>{question.summary}</span>
                </p>
              </li>
            ))}
          </ul>

          {result.benchmarkNote ? (
            <p className="text-[11px] leading-5 text-amber-900">
              {result.benchmarkNote}
            </p>
          ) : null}

          <div className="rounded-xl border border-accent/20 bg-tint px-3 py-3">
            <p className="text-sm font-medium text-ink">
              Full 100-question report
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-700">
              Measure real answers across OpenAI, Claude, Gemini, and Grok — not
              this technical preview.
            </p>
            <a
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4 decoration-accent/40 hover:text-blue-800"
              href={offer.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {offer.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      ) : (
        <p className="mt-3 text-xs leading-5 text-muted">
          Sample buyer questions below are labeled by public-site discovery
          signals — not live ChatGPT answers.
        </p>
      )}
    </div>
  );
}

function SignalBadge({ signal }: { signal: DiscoverySignal }) {
  const styles: Record<DiscoverySignal, string> = {
    strong: "bg-emerald-50 text-emerald-800",
    moderate: "bg-amber-50 text-amber-900",
    weak: "bg-slate-100 text-slate-700",
    blocked: "bg-red-50 text-red-700",
  };
  const labels: Record<DiscoverySignal, string> = {
    strong: "Strong signals",
    moderate: "Mixed signals",
    weak: "Weak signals",
    blocked: "Blocked",
  };

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 font-medium",
        styles[signal],
      )}
    >
      {labels[signal]}
    </span>
  );
}
