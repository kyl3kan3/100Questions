import {
  BookOpenText,
  ChevronDown,
  FileText,
  Network,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import type { Metadata } from "next";

import { AnalyticsEvent } from "@/components/analytics-event";
import { JsonLd } from "@/components/json-ld";
import { MarketingHeader } from "@/components/marketing-header";
import { MarketingCheckoutButton } from "@/components/marketing-checkout-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { actions, competitors, evidence, providers, sources, themes } from "@/lib/sample-report";
import { absoluteUrl, SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sample AI Visibility Audit",
  description:
    "See a complete fictional 100 Questions report with visibility insights, provider agreement, competitor and source evidence, and prioritized actions.",
  alternates: { canonical: absoluteUrl("/sample-report") },
  openGraph: {
    title: "Sample AI Visibility Audit | 100 Questions",
    description:
      "A complete example of the decision-ready insights and evidence included with every benchmark.",
    url: absoluteUrl("/sample-report"),
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sample AI Visibility Audit | 100 Questions",
    description:
      "A complete example of the decision-ready insights and evidence included with every benchmark.",
    images: [SOCIAL_IMAGE],
  },
};

export default function SampleReportPage() {
  const pageUrl = absoluteUrl("/sample-report");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "Sample AI Visibility Audit Report",
        description:
          "A complete fictional AI visibility report: metrics, missed questions, competitor evidence, citations, and five prioritized actions.",
        isPartOf: { "@id": `${absoluteUrl()}#website` },
        about: { "@id": `${absoluteUrl()}#product` },
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl(),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Sample report",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-background text-ink">
      <AnalyticsEvent event="sample_report_viewed" />
      <MarketingHeader />
      <div className="page-shell py-10 md:py-16">
        <header className="mb-8 flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="success">Sample report</Badge>
              <span className="text-xs text-muted">
                Fictional company · illustrative evidence
              </span>
            </div>
            <h1 className="mt-5 text-balance text-4xl font-semibold tracking-[-0.045em] text-ink sm:text-5xl">
              Northstar Analytics AI visibility audit
            </h1>
            <p className="mt-4 max-w-2xl text-pretty leading-7 text-muted">
              A point-in-time, web-grounded benchmark across 25 shared questions, four providers, competitors, and citation evidence.
            </p>
          </div>
          <MarketingCheckoutButton />
        </header>

        <section aria-labelledby="sample-verdict-heading">
          <Card className="bg-white shadow-md shadow-ink/5">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="eyebrow">Executive verdict</p>
                    <Badge variant="success">Coverage threshold met</Badge>
                  </div>
                  <h2
                    className="mt-4 text-balance text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-3xl"
                    id="sample-verdict-heading"
                  >
                    Northstar has uneven visibility across buyer questions and AI providers.
                  </h2>
                  <p className="mt-3 max-w-2xl text-pretty text-sm leading-6 text-muted">
                    It reached 15 of 20 evaluated discovery questions across four providers. Distinct questions and provider-answer events are counted separately.
                  </p>
                </div>
                <div className="shrink-0 lg:text-right">
                  <p className="text-5xl font-semibold tracking-[-0.06em] text-ink tabular-nums">
                    38%
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    of grounded discovery answers
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section aria-label="Report summary" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Buyer-question reach" value="15/20" detail="Mentioned by at least one grounded provider" />
          <Metric label="Mixed provider signals" value="8" detail="Distinct questions where providers disagreed" />
          <Metric label="Unanimous misses" value="5" detail="Distinct questions where every grounded provider missed" />
          <Metric label="Owned site cited" value="25%" detail="18 of 73 grounded discovery answers" />
        </section>

        <section aria-labelledby="sample-themes-heading" className="mt-8">
          <p className="eyebrow">Opportunity themes</p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.025em] text-ink" id="sample-themes-heading">
            Where visibility breaks down
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            Ranked by missed grounded provider answers, grouped into distinct buyer-question themes.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {themes.map((theme, index) => (
              <Card key={theme.title}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-7 items-center justify-center rounded-full bg-amber-50 text-xs font-semibold text-amber-900">
                      {index + 1}
                    </span>
                    <Badge variant="secondary">{theme.questions} questions</Badge>
                  </div>
                  <h3 className="mt-4 font-semibold text-ink">{theme.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">Missed in {theme.misses}.</p>
                  <p className="mt-3 text-xs leading-5 text-muted">{theme.note}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mt-6" aria-label="Provider agreement">
          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
                  <Network aria-hidden="true" className="size-4" />
                </div>
                <div>
                  <CardTitle as="h2">AI agreement and provider differences</CardTitle>
                  <CardDescription className="mt-1">
                    Agreement is measured per distinct question. Mention rates describe provider behavior, not answer accuracy.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                <AgreementStat label="All mentioned Northstar" value="7" />
                <AgreementStat label="Providers disagreed" value="8" />
                <AgreementStat label="All missed Northstar" value="5" />
              </div>
              <div className="space-y-2">
                {providers.map(([provider, value, difference]) => (
                  <div className="rounded-xl bg-background px-4 py-3 inset-ring inset-ring-line" key={provider}>
                    <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                      <span className="font-medium text-ink">{provider}</span>
                      <span className="font-semibold text-ink tabular-nums">{value}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-muted">{difference}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]" aria-label="Competitor and source intelligence">
          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Users aria-hidden="true" className="size-4" />
                </div>
                <div>
                  <CardTitle as="h2">Competitor mention frequency</CardTitle>
                  <CardDescription className="mt-1">Answer-event frequency plus distinct-question reach.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {competitors.map(([name, answers, questions]) => (
                <div key={name}>
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-xs">
                    <span className={name.includes("you") ? "font-medium text-accent" : "text-slate-700"}>{name}</span>
                    <span className="font-mono text-muted tabular-nums">{answers}/73 · {Math.round((answers / 73) * 100)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-line">
                    <div className={name.includes("you") ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-slate-500"} style={{ width: `${Math.round((answers / 73) * 100)}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">{questions} distinct questions</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <BookOpenText aria-hidden="true" className="size-4" />
                </div>
                <div>
                  <CardTitle as="h2">Recurring cited domains</CardTitle>
                  <CardDescription className="mt-1">Recurrence does not prove source quality or influence.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {sources.map(([domain, questions, providerCount, misses]) => (
                <div className="rounded-xl bg-background px-4 py-3 inset-ring inset-ring-line" key={domain}>
                  <p className="text-sm font-medium text-ink">{domain}</p>
                  <p className="mt-1 text-xs leading-5 text-muted">{questions} questions · {providerCount} providers · {misses} missed answer events</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="mt-6" aria-labelledby="sample-actions-heading">
          <Card className="border border-accent/20 bg-tint">
            <CardHeader>
              <p className="eyebrow">Prioritized action plan</p>
              <CardTitle as="h2" className="text-xl" id="sample-actions-heading">What Northstar should do next</CardTitle>
              <CardDescription>Each action explains its evidence and links to a representative buyer question. Live reports also link every stored source.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {actions.slice(0, 3).map((action, index) => (
                <Action key={action.title} action={action} rank={index + 1} />
              ))}
              <details className="group rounded-2xl bg-white inset-ring inset-ring-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-4 text-sm font-medium text-ink marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent">
                  Show 2 additional actions
                  <ChevronDown aria-hidden="true" className="size-4 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-3 border-t border-line p-3">
                  {actions.slice(3).map((action, index) => (
                    <Action key={action.title} action={action} rank={index + 4} />
                  ))}
                </div>
              </details>
            </CardContent>
          </Card>
        </section>

        <section className="mt-6" id="question-evidence">
          <Card>
            <CardHeader>
              <p className="eyebrow">Supporting evidence</p>
              <CardTitle as="h2">One row per buyer question</CardTitle>
              <CardDescription>Provider agreement and the main competitor/source signal stay visible. Individual provider outcomes remain collapsed until needed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {evidence.map((item) => (
                <details className="group scroll-mt-24 rounded-2xl bg-background inset-ring inset-ring-line open:bg-white" id={`evidence-${item.id}`} key={item.question}>
                  <summary className="cursor-pointer list-none rounded-2xl px-4 py-4 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:px-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap gap-2"><Badge variant={item.agreement === "Unanimous miss" ? "warning" : "secondary"}>{item.agreement}</Badge><Badge variant="secondary">Discovery</Badge></div>
                        <h3 className="text-pretty text-sm font-medium leading-6 text-ink">{item.question}</h3>
                      </div>
                      <ChevronDown aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                    </div>
                    <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                      <Signal label="Brand outcome" value={item.mentioned} />
                      <Signal label="Leading competitors" value={item.competitors} />
                      <Signal label="Key cited domain" value={item.source} />
                    </div>
                  </summary>
                  <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2 sm:p-4">
                    {item.providers.map(([provider, result]) => (
                      <div className="rounded-xl bg-white px-4 py-3 text-xs" key={provider}>
                        <p className="font-medium text-ink">{provider}</p>
                        <p className="mt-1 text-muted">{result}</p>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="mt-6" aria-label="Reliability and methodology">
          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-accent"><ShieldCheck aria-hidden="true" className="size-4" /></div>
                <div><CardTitle as="h2">Reliability, coverage, and limits</CardTitle><CardDescription className="mt-1">Execution quality for this benchmark—not a claim that every AI answer is factually correct.</CardDescription></div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <ReliabilityStat label="Discovery questions" value="20" />
                <ReliabilityStat label="Grounded provider breadth" value="4" />
                <ReliabilityStat label="Grounded discovery answers" value="73" />
                <ReliabilityStat label="Excluded discovery answers" value="7" />
              </div>
              <p className="mt-4 text-xs leading-5 text-muted">Discovery-answer coverage met the 90% threshold. Failed or ungrounded answers are excluded rather than counted as Northstar misses; brand-specific diagnostic questions are reported separately.</p>
            </CardContent>
          </Card>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <Trust icon={<Target />} title="Identical test">All four providers receive the same frozen question set.</Trust>
          <Trust icon={<FileText />} title="API-grounded evidence">Results come from model APIs with web grounding and can differ from consumer chat interfaces.</Trust>
          <Trust icon={<TrendingUp />} title="Designed for follow-up">Rerun the exact questions after implementation and compare the deltas.</Trust>
        </section>
      </div>
      <JsonLd data={structuredData} />
    </main>
  );
}

type ActionItem = (typeof actions)[number];

function Action({ action, rank }: { action: ActionItem; rank: number }) {
  return (
    <article className="rounded-2xl bg-white p-5 inset-ring inset-ring-line">
      <div className="flex gap-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tint font-semibold text-accent">{rank}</span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium text-ink">{action.title}</h3><Badge variant="secondary">{action.category}</Badge></div>
          <p className="mt-2 text-sm leading-6 text-slate-700">{action.action}</p>
          <p className="mt-2 text-xs leading-5 text-muted">Why: {action.rationale}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs"><a className="text-accent underline-offset-4 hover:text-blue-800 hover:underline" href={`#evidence-${action.evidenceId}`}>View: {action.evidenceLabel}</a></div>
        </div>
      </div>
    </article>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <Card><CardContent className="p-5"><p className="text-xs text-muted">{label}</p><p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-ink tabular-nums">{value}</p><p className="mt-1 text-xs leading-5 text-muted">{detail}</p></CardContent></Card>;
}

function AgreementStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-background p-4 inset-ring inset-ring-line"><p className="text-xs text-muted">{label}</p><p className="mt-2 text-2xl font-semibold text-ink tabular-nums">{value}</p><p className="mt-1 text-xs text-muted">distinct questions</p></div>;
}

function Signal({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white px-3 py-2.5"><p className="text-muted">{label}</p><p className="mt-1 leading-5 text-slate-700">{value}</p></div>;
}

function ReliabilityStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-background p-4 inset-ring inset-ring-line"><p className="text-xs text-muted">{label}</p><p className="mt-2 text-xl font-semibold text-ink tabular-nums">{value}</p></div>;
}

function Trust({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <Card><CardContent className="p-6"><div className="text-accent [&>svg]:size-5">{icon}</div><h2 className="mt-4 font-medium text-ink">{title}</h2><p className="mt-2 text-sm leading-6 text-muted">{children}</p></CardContent></Card>;
}
