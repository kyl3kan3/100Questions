"use client";

import { ArrowLeft, ArrowRight, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ProfilePicker } from "@/components/profile-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trackEvent } from "@/lib/analytics";

type RunFormProps = {
  initialDomain?: string;
  creditBalance: number;
  unlimitedAccess?: boolean;
  providerCount: number;
  questionCount: number;
  retentionDays: number;
};

export function RunForm({
  initialDomain = "",
  creditBalance,
  unlimitedAccess = false,
  providerCount,
  questionCount,
  retentionDays,
}: RunFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [pending, setPending] = useState(false);
  const [retainSummary, setRetainSummary] = useState(false);
  const [reviewQuestions, setReviewQuestions] = useState(true);
  const [suggesting, setSuggesting] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestionMessage, setSuggestionMessage] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const emptyBrief = {
    subjectName: "",
    canonicalDomain: initialDomain,
    description: "",
    aliases: "",
    competitors: "",
    market: "United States",
    locale: "en-US",
  };
  const [values, setValues] = useState(emptyBrief);
  const providerCalls = questionCount * providerCount;

  function update(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function continueToDetails() {
    if (values.subjectName.trim().length < 2 || !values.canonicalDomain.trim()) {
      setError("Add a brand name and domain first.");
      return;
    }

    setError(null);
    setSuggestionMessage(null);
    setSuggesting(true);
    try {
      const response = await fetch("/api/subjects/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          subjectName: values.subjectName,
          canonicalDomain: values.canonicalDomain,
        }),
      });
      const data = (await response.json()) as {
        description?: string;
        aliases?: string[];
        sourceUrl?: string | null;
        sourceType?: "website" | "app-store";
        developer?: string;
        developerWebsite?: string | null;
        populated?: boolean;
        error?: string;
      };

      if (!response.ok) throw new Error(data.error ?? "Website details could not be read.");
      setValues((current) => ({
        ...current,
        description: current.description || data.description || "",
        aliases: current.aliases || data.aliases?.join("\n") || current.subjectName,
      }));
      setSuggestionMessage(
        data.populated
          ? data.sourceType === "app-store"
            ? `Suggested from the linked App Store listing${data.developer ? ` by ${data.developer}` : ""}. Review everything before running.`
            : `Suggested from ${data.sourceUrl ? new URL(data.sourceUrl).hostname : "the public homepage"}. Review everything before running.`
          : "We could not find a usable public description. Add the category, ideal customer, and main use cases below.",
      );
    } catch (caught) {
      setValues((current) => ({
        ...current,
        aliases: current.aliases || current.subjectName,
      }));
      setSuggestionMessage(
        caught instanceof Error
          ? `${caught.message} You can enter the details manually below.`
          : "Website details could not be read. Enter them manually below.",
      );
    } finally {
      setSuggesting(false);
      setStep(2);
    }
  }

  async function saveProfile() {
    setError(null);
    setSavingProfile(true);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          aliases: parseList(values.aliases),
          competitors: parseList(values.competitors),
          questionCount,
          confirmedBudget: true,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setSuggestionMessage("Brand profile saved. Select it from the first step on your next benchmark.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profile could not be saved.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 1) {
      if (!suggesting) await continueToDetails();
      return;
    }
    if (pending || savingProfile) return;
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
        },
        body: JSON.stringify({
          ...values,
          aliases: parseList(values.aliases),
          competitors: parseList(values.competitors),
          questionCount,
          confirmedBudget: true,
          retainSummary,
          reviewQuestions,
        }),
      });
      const data = (await response.json()) as { error?: string; run?: { id: string } };

      if (!response.ok || !data.run) {
        throw new Error(data.error ?? "The benchmark could not be started.");
      }

      trackEvent("benchmark_started", { run_id: data.run.id, is_rerun: false });
      setIdempotencyKey(crypto.randomUUID());
      router.push(`/runs/${data.run.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The benchmark could not be started.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <form onSubmit={onSubmit}>
        <CardHeader className="border-b border-line pb-6">
          <p className="eyebrow">Step {step} of 2</p>
          <CardTitle className="text-xl">
            {step === 1 ? "What should we audit?" : "Review the benchmark brief"}
          </CardTitle>
          <CardDescription>
            {step === 1
              ? "Start with the brand and website. We will suggest a description and aliases from the public homepage, then you can add competitors."
              : "Edit the suggested context and add the competitors buyers are likely to compare."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {step === 1 && (
            <ProfilePicker
              disabled={suggesting}
              onSelect={(brief) => {
                setError(null);
                setValues(brief ? {
                  subjectName: brief.subjectName,
                  canonicalDomain: brief.canonicalDomain,
                  description: brief.description,
                  aliases: brief.aliases.join("\n"),
                  competitors: brief.competitors.join("\n"),
                  market: brief.market,
                  locale: brief.locale,
                } : emptyBrief);
              }}
            />
          )}
          {step === 1 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Brand or product name" htmlFor="subjectName">
                <Input id="subjectName" value={values.subjectName} onChange={(event) => update("subjectName", event.target.value)} placeholder="Northstar Analytics" required minLength={2} maxLength={120} autoComplete="organization" />
              </Field>
              <Field label="Website" htmlFor="canonicalDomain">
                <Input id="canonicalDomain" value={values.canonicalDomain} onChange={(event) => update("canonicalDomain", event.target.value)} placeholder="northstar.example" required maxLength={253} autoComplete="url" />
              </Field>
            </div>
          ) : (
            <>
              {suggestionMessage ? <p role="status" className="rounded-xl bg-tint px-4 py-3 text-xs leading-5 text-accent inset-ring inset-ring-accent/15">{suggestionMessage}</p> : null}
              <Field label="Category and use-case description" htmlFor="description">
                <Textarea id="description" value={values.description} onChange={(event) => update("description", event.target.value)} placeholder="A product analytics platform for B2B SaaS teams that need privacy-friendly funnels, retention cohorts, and warehouse-native reporting." required minLength={20} maxLength={2000} rows={5} />
                <p className="mt-2 text-xs leading-5 text-muted">This becomes the neutral brief used to generate discovery questions.</p>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Aliases (optional)" htmlFor="aliases">
                  <Textarea id="aliases" value={values.aliases} onChange={(event) => update("aliases", event.target.value)} placeholder="Northstar\nNorthstar Analytics" rows={3} />
                </Field>
                <Field label="Competitors (recommended)" htmlFor="competitors">
                  <Textarea id="competitors" value={values.competitors} onChange={(event) => update("competitors", event.target.value)} placeholder="Competitor One\nCompetitor Two" rows={3} />
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Market" htmlFor="market">
                  <Input id="market" value={values.market} onChange={(event) => update("market", event.target.value)} required maxLength={120} />
                </Field>
                <Field label="Language / region" htmlFor="locale">
                  <Input id="locale" value={values.locale} onChange={(event) => update("locale", event.target.value)} required maxLength={32} />
                </Field>
              </div>
              <div className="space-y-4 text-sm leading-6 text-slate-700">
                <label className="flex cursor-pointer items-start gap-3">
                  <input className="mt-1 size-4 shrink-0 accent-accent" type="checkbox" checked={reviewQuestions} onChange={event => setReviewQuestions(event.target.checked)} />
                  Review questions before sending them to providers. You’ll have 30 minutes to approve the set.
                </label>
                <label className="flex cursor-pointer items-start gap-3">
                  <input className="mt-1 size-4 shrink-0 accent-accent" type="checkbox" checked={retainSummary} onChange={event => setRetainSummary(event.target.checked)} />
                  Keep my brief, questions, summary scores and action plan for later comparisons until I delete the benchmark. Raw answers expire after {retentionDays} days.
                </label>
                <Button type="button" variant="outline" disabled={savingProfile || pending} onClick={() => void saveProfile()}>
                  {savingProfile ? "Saving profile…" : "Save reusable brand / client profile"}
                </Button>
              </div>
              <div className="rounded-2xl bg-background p-4 inset-ring inset-ring-line">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-ink">This uses one credit</p>
                    <p className="mt-1 text-xs leading-5 text-muted">{questionCount} shared questions across {providerCount} web-grounded models produce up to {providerCalls} evidence-backed answers. Results can differ from consumer ChatGPT, Gemini, Claude, or Grok interfaces.</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-muted tabular-nums">{unlimitedAccess ? "Unlimited" : `${creditBalance} ${creditBalance === 1 ? "credit" : "credits"}`}</span>
                </div>
              </div>
            </>
          )}

          {error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        </CardContent>
        <CardFooter className="flex-col items-stretch justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs text-muted"><ShieldCheck className="size-4" /> Private by default. No ungrounded fallback enters the score.</p>
          <div className="flex gap-2">
            {step === 2 ? <Button type="button" variant="outline" disabled={pending || savingProfile} onClick={() => setStep(1)}><ArrowLeft /> Back</Button> : null}
            {step === 1 ? (
              <Button type="button" onClick={() => void continueToDetails()} disabled={suggesting} className="sm:min-w-40">
                {suggesting ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{suggesting ? "Finding details…" : "Suggest details"}
              </Button>
            ) : (
              <Button type="submit" disabled={pending || savingProfile || (!unlimitedAccess && creditBalance < 1)} className="sm:min-w-40">
                {pending ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}{pending ? "Queuing…" : "Run benchmark"}
              </Button>
            )}
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return <div><Label htmlFor={htmlFor} className="mb-2">{label}</Label>{children}</div>;
}

function parseList(value: string) {
  return value.split(/[\n,]/u).map((item) => item.trim()).filter(Boolean);
}
