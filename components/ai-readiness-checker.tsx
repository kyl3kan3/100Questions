"use client";

import { trackEvent } from "@/lib/analytics";


import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  LoaderCircle,
  SearchCheck,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildReadinessAgentPrompt,
  buildReadinessSuggestionCopy,
} from "@/lib/ai-readiness-copy";
import type {
  AiReadinessResult,
  ReadinessCheck,
} from "@/lib/ai-readiness";
import { buildReadinessOffer } from "@/lib/readiness-offer";
import { ReadinessEmailOptIn } from "@/components/readiness-email-optin";
import { cn } from "@/lib/utils";

export function AiReadinessChecker() {
  const [website, setWebsite] = useState("");
  const [result, setResult] = useState<AiReadinessResult | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = website.trim();
    if (!value || isLoading) return;

    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/tools/ai-readiness", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ website: value }),
      });
      const payload = (await response.json().catch(() => null)) as
        | AiReadinessResult
        | { error?: string }
        | null;

      if (!response.ok || !payload || !("score" in payload)) {
        throw new Error(
          payload && "error" in payload && payload.error
            ? payload.error
            : "The website could not be checked.",
        );
      }

      setResult(payload);
      trackEvent("readiness_check_completed", {
        score: payload.score,
        source: "website",
        passed_checks: payload.checks.filter((check) => check.status === "pass")
          .length,
        total_checks: payload.checks.length,
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The website could not be checked.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-[28px] bg-white p-2 border border-line shadow-lg shadow-ink/5">
      <div className="rounded-[20px] bg-background p-5 sm:p-7 lg:p-8">
        <div className="grid gap-7 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
          <div>
            <p className="eyebrow">Technical readiness</p>
            <h2 className="mt-4 max-w-xl text-balance text-3xl font-semibold tracking-[-0.035em] text-ink">
              Check your website
            </h2>
            <p className="mt-4 max-w-xl text-pretty text-sm leading-6 text-muted">
              This free scan checks your public pages. To see which brands
              AI recommends, run a{" "}
              <Link className="text-accent underline underline-offset-4" href="/ai-visibility-audit">
                full AI visibility audit
              </Link>.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <Label htmlFor="readiness-website">Website domain</Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                id="readiness-website"
                name="website"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="example.com"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby="readiness-help readiness-error"
                className="h-12"
              />
              <Button
                type="submit"
                size="lg"
                disabled={isLoading || !website.trim()}
                className="sm:min-w-44"
              >
                {isLoading ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    Checking site
                  </>
                ) : (
                  <>
                    Run free check
                    <SearchCheck />
                  </>
                )}
              </Button>
            </div>
            <p id="readiness-help" className="text-pretty text-xs leading-5 text-muted">
              We check public HTTPS pages and cache the domain and results for ten
              minutes. We don’t save the page contents.
            </p>
            <p
              id="readiness-error"
              role="alert"
              className={cn(
                "min-h-5 text-pretty text-xs leading-5 text-red-700",
                !error && "sr-only",
              )}
            >
              {error}
            </p>
          </form>
        </div>

        <div aria-live="polite" aria-busy={isLoading}>
          {result ? (
            <>
              <ReadinessResults key={result.checkedAt} result={result} />
              <ReadinessEmailOptIn website={result.checkedUrl} score={result.score} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReadinessResults({ result }: { result: AiReadinessResult }) {
  const offer = buildReadinessOffer(result.checkedUrl, result.score);
  const passed = result.checks.filter((check) => check.status === "pass").length;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyError, setCopyError] = useState("");
  const copyResetTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
    },
    [],
  );

  async function copyText(key: string, text: string) {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable.");
      }

      await navigator.clipboard.writeText(text);
      setCopyError("");
      setCopiedKey(key);
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
      copyResetTimer.current = window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
        copyResetTimer.current = null;
      }, 2_000);
    } catch {
      setCopiedKey(null);
      setCopyError(
        "Copying was blocked by the browser. Select the suggestion text and copy it manually.",
      );
    }
  }

  return (
    <section
      className="animate-enter mt-8 border-t border-line pt-8"
      aria-labelledby="readiness-results-heading"
    >
      <div className="grid gap-4 md:grid-cols-[0.72fr_1.28fr]">
        <div className="rounded-[20px] bg-tint p-6 text-ink">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
            Technical readiness
          </p>
          <div className="mt-4 flex items-end gap-2">
            <span className="text-6xl font-semibold tracking-[-0.07em] tabular-nums">
              {result.score}
            </span>
            <span className="pb-1 text-sm font-medium">/ 100</span>
          </div>
          <h3
            id="readiness-results-heading"
            className="mt-5 text-balance text-xl font-semibold"
          >
            {result.grade}
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            {passed} of {result.checks.length} checks passed. This measures
            technical readiness, not whether ChatGPT currently recommends the
            brand.
          </p>
          <a
            href={result.checkedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-10 max-w-full items-center gap-2 break-all text-xs font-semibold underline underline-offset-4"
          >
            {readableHost(result.checkedUrl)}
            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <div className="rounded-[20px] bg-white p-5 inset-ring inset-ring-line sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
            Fix these first
          </p>
          {result.topActions.length ? (
            <ol className="mt-4 space-y-3">
              {result.topActions.map((action, index) => (
                <li
                  key={action}
                  className="flex flex-col gap-2 text-sm leading-6 text-slate-700 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                >
                  <span className="flex min-w-0 gap-3 text-pretty">
                    <span className="font-mono text-xs tabular-nums text-accent">
                      0{index + 1}
                    </span>
                    <span>{action}</span>
                  </span>
                  <CopyButton
                    copied={copiedKey === `action-${index}`}
                    label="Copy"
                    copiedLabel="Copied"
                    onClick={() =>
                      copyText(
                        `action-${index}`,
                        buildReadinessSuggestionCopy(result, action),
                      )
                    }
                    ariaLabel={`Copy suggestion ${index + 1}`}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-pretty text-sm leading-6 text-slate-700">
              The public technical foundation looks complete. The next step is
              measuring real mentions, citations, and competitor visibility
              across a frozen buyer-question set.
            </p>
          )}
          {result.topActions.length ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <CopyButton
                copied={copiedKey === "agent-prompt"}
                label="Copy for your agent"
                copiedLabel="Agent prompt copied"
                onClick={() =>
                  copyText(
                    "agent-prompt",
                    buildReadinessAgentPrompt(result),
                  )
                }
                ariaLabel="Copy all suggestions as an implementation prompt for an AI agent"
                icon="agent"
              />
              <Button asChild variant="link">
                <Link href={offer.url} onClick={() => trackEvent("readiness_offer_clicked", { source: "website" })}>
                  Measure actual AI visibility <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <Button asChild variant="link" className="mt-4">
              <Link href={offer.url} onClick={() => trackEvent("readiness_offer_clicked", { source: "website" })}>
                Measure actual AI visibility <ArrowRight />
              </Link>
            </Button>
          )}
          <p
            role="status"
            className={cn(
              "mt-3 text-pretty text-xs leading-5",
              copyError ? "text-red-700" : "sr-only",
            )}
          >
            {copyError ||
              (copiedKey === "agent-prompt"
                ? "Agent implementation prompt copied to the clipboard."
                : copiedKey
                  ? "Suggestion copied to the clipboard."
                  : "")}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {result.checks.map((check) => (
          <CheckRow key={check.id} check={check} />
        ))}
      </div>

      <div className="mt-6 rounded-[20px] border border-accent/20 bg-tint p-6">
        <p className="eyebrow">Optional full audit</p>
        <h3 className="mt-3 text-xl font-semibold text-ink">{offer.title}</h3>
        <p className="mt-3 text-sm leading-6 text-slate-700">{offer.description}</p>
        <Button asChild className="mt-5">
          <Link href={offer.url} onClick={() => trackEvent("readiness_offer_clicked", { source: "website" })}>{offer.label} <ArrowRight /></Link>
        </Button>
        <p className="mt-3 text-xs leading-5 text-muted">{offer.priceNote}</p>
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-[16px] bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 inset-ring inset-ring-amber-200">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p className="text-pretty">
          Robots.txt is only one access layer. CDN firewalls, bot-management
          rules, JavaScript rendering, and provider-specific indexes can still
          affect discovery.
        </p>
      </div>
    </section>
  );
}

function CopyButton({
  copied,
  label,
  copiedLabel,
  onClick,
  ariaLabel,
  icon = "copy",
}: {
  copied: boolean;
  label: string;
  copiedLabel: string;
  onClick: () => void;
  ariaLabel: string;
  icon?: "copy" | "agent";
}) {
  const IdleIcon = icon === "agent" ? Bot : ClipboardCopy;

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={onClick}
      aria-label={copied ? copiedLabel : ariaLabel}
      className="min-w-24 self-start"
    >
      <span className="relative size-4" aria-hidden="true">
        <Check
          className={cn(
            "absolute inset-0 transition-[opacity,filter,scale] duration-300 [transition-timing-function:cubic-bezier(0.2,0,0,1)]",
            copied
              ? "scale-100 opacity-100 blur-0"
              : "scale-[0.25] opacity-0 blur-[4px]",
          )}
        />
        <IdleIcon
          className={cn(
            "transition-[opacity,filter,scale] duration-300 [transition-timing-function:cubic-bezier(0.2,0,0,1)]",
            copied
              ? "scale-[0.25] opacity-0 blur-[4px]"
              : "scale-100 opacity-100 blur-0",
          )}
        />
      </span>
      <span>{copied ? copiedLabel : label}</span>
    </Button>
  );
}

function CheckRow({ check }: { check: ReadinessCheck }) {
  const Icon =
    check.status === "pass"
      ? CheckCircle2
      : check.status === "warning"
        ? AlertTriangle
        : XCircle;

  return (
    <article className="rounded-[16px] bg-white p-4 inset-ring inset-ring-line">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Icon
            className={cn(
              "size-4 shrink-0",
              check.status === "pass" && "text-emerald-700",
              check.status === "warning" && "text-amber-900",
              check.status === "fail" && "text-red-700",
            )}
            aria-hidden="true"
          />
          <h4 className="font-semibold text-ink">{check.label}</h4>
        </div>
        <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
          {check.score}/{check.maxScore}
        </span>
      </div>
      <p className="mt-3 text-pretty text-xs leading-5 text-muted">
        {check.evidence}
      </p>
    </article>
  );
}

function readableHost(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}
