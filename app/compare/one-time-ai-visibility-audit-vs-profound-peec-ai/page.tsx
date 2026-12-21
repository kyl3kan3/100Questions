import { PrivateLink } from "@/components/private-link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ContentByline } from "@/components/content-byline";
import { JsonLd } from "@/components/json-ld";
import { MarketingHeader } from "@/components/marketing-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EDITORIAL_AUTHOR_ID } from "@/lib/editorial";
import { buildFaqPageNode } from "@/lib/faq-schema";
import { absoluteUrl, SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

const pagePath = "/compare/one-time-ai-visibility-audit-vs-profound-peec-ai";
const pageUrl = absoluteUrl(pagePath);
const publishedAt = "2026-12-21T00:00:00.000Z";
const reviewedAt = "2026-12-21T00:00:00.000Z";

const pageTitle =
  "$9 One-Time AI Visibility Audit vs Profound, Peec AI & Otterly";
const pageDescription =
  "Head-to-head: prepaid $9 frozen benchmark vs recurring Profound, Peec AI, and Otterly.AI subscriptions—commercial model, engines, 12-month cost, and when each fits.";

export const metadata: Metadata = {
  title: pageTitle,
  description:
    "Compare a $9 one-time AI visibility benchmark with Profound, Peec AI, and Otterly subscriptions. Sourced 2026 prices, engine limits, and buyer scenarios.",
  alternates: { canonical: pageUrl },
  openGraph: {
    title: `${pageTitle} · ${SITE_NAME}`,
    description: pageDescription,
    url: pageUrl,
    siteName: SITE_NAME,
    type: "article",
    locale: "en_US",
    publishedTime: publishedAt,
    modifiedTime: reviewedAt,
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} · ${SITE_NAME}`,
    description:
      "One-time $9 frozen benchmark vs Profound, Peec AI, and Otterly.AI—cost, coverage, and fit.",
    images: [SOCIAL_IMAGE],
  },
};

const modelRows = [
  {
    dimension: "Commercial model",
    hundredQuestions:
      "Prepaid credits; no subscription or seat fees. Credits valid 12 months.",
    profound: "Monthly subscription (confirm yearly billing on live page).",
    peec: "Monthly subscription.",
    otterly: "Monthly or annual subscription (15% off annual).",
  },
  {
    dimension: "Published entry (USD)",
    hundredQuestions: "$9 first benchmark (first purchase only)",
    profound: "Starter $99/month",
    peec: "Starter $95/month (July 10, 2026 instructions; confirm live page)",
    otterly: "Lite $29/month for 15 prompts",
  },
  {
    dimension: "Typical mid tier",
    hundredQuestions: "$39 (3 credits) or $99 (10 credits)",
    profound: "Growth $399/month",
    peec: "Pro $245/month · Advanced $495/month",
    otterly: "Standard $189 · Premium $489",
  },
  {
    dimension: "Measurement job",
    hundredQuestions:
      "One frozen 25×4 benchmark with stored evidence and exports",
    profound: "Answer-engine visibility, prompt demand, analytics, workflows",
    peec: "Daily prompt tracking, sources, sentiment, integrations",
    otterly:
      "Daily prompt monitoring across major AI search surfaces and GEO audits",
  },
  {
    dimension: "Question set",
    hundredQuestions:
      "Frozen 25 buyer questions (20 non-brand, 5 brand) per run",
    profound: "Configurable prompts (50 on Starter per Sept 2026 page)",
    peec: "Configurable prompts (50 on Starter per July 2026 instructions)",
    otterly: "Configurable prompts (15 on Lite)",
  },
  {
    dimension: "Cadence",
    hundredQuestions: "Point-in-time; rerun the same frozen set when needed",
    profound: "Ongoing subscription program",
    peec: "Daily checks on configured prompts",
    otterly: "Daily checks on configured prompts",
  },
  {
    dimension: "Engine coverage (core)",
    hundredQuestions:
      "OpenAI, Claude, Gemini, Grok via web-grounded API (100 planned answers)",
    profound:
      "Starter: ChatGPT; Growth: three engines (Sept 2026 pricing page)",
    peec: "Selectable models by tier (three models on Starter)",
    otterly:
      "ChatGPT, Google AI Overviews, Perplexity, Copilot; add-ons for AI Mode, Gemini, Claude",
  },
  {
    dimension: "Perplexity / Google AI Overviews",
    hundredQuestions: "Not tested by 100 Questions",
    profound: "Varies by plan; confirm on live product",
    peec: "Confirm on live product",
    otterly: "Included on core surfaces; some engines are paid add-ons",
  },
  {
    dimension: "Evidence & retention",
    hundredQuestions:
      "Stored answers and citations 30 days; PDF/CSV export; up to 5 prioritized actions",
    profound: "Dashboard history and platform analytics",
    peec: "Trend lines, source analysis, reporting integrations",
    otterly: "Rankings, citations, sentiment, GEO audit reports",
  },
  {
    dimension: "Daily alerts",
    hundredQuestions: "No—snapshot product, not a monitor",
    profound: "Platform-dependent ongoing reporting",
    peec: "Daily monitoring workflow",
    otterly: "Daily monitoring workflow",
  },
] as const;

const cashRows = [
  {
    scenario: "One baseline deliverable this year",
    hundredQuestions: "$9 first benchmark (then $15+ if you rerun)",
    monitors:
      "$348–$1,188+ at published entry tiers ($29–$99/mo × 12) before add-ons",
  },
  {
    scenario: "Four benchmarks in 12 months (1 baseline + 3 reruns)",
    hundredQuestions:
      "$48 total: $9 first benchmark + $39 three-pack (4 credits). Alternatively $54 ($15 + $39 after the first purchase) or $99 ten-pack (up to 10 runs; credits valid 12 months).",
    monitors: "Full subscription year still applies ($348–$5,940+ at entry–mid tiers)",
  },
  {
    scenario: "Daily prompt checks for 12 months",
    hundredQuestions: "Not the product job",
    monitors:
      "Otterly Lite from $348/yr; Peec Starter from ~$1,140/yr (July 2026 $95/mo); Profound Starter from $1,188/yr",
  },
  {
    scenario: "Cross-model baseline without Perplexity",
    hundredQuestions:
      "Built in: frozen set across OpenAI, Claude, Gemini, Grok for $9–$99 prepaid",
    monitors:
      "Possible on subscriptions; engine limits and add-ons vary by vendor and tier",
  },
] as const;

const auditEnough = [
  "You need one defensible baseline before spending on a year of monitoring.",
  "The decision is whether to start a project, what to fix first, or whether a specific change moved a frozen question set.",
  "A client or stakeholder wants a bounded PDF/CSV with inspectable answer evidence—not a live dashboard.",
  "You want four API-grounded providers in one run without engine add-ons or seat math.",
  "Budget is fixed and a $29–$99/month subscription would stay mostly idle.",
] as const;

const payProfound = [
  "You need prompt-demand data, AI crawler analytics, and content workflows in one enterprise AEO stack.",
  "Starter or Growth engine limits are acceptable and an owner will live in the platform weekly.",
  "Governance, SSO, or automated content operations matter more than a one-time deliverable.",
] as const;

const payPeec = [
  "You want daily trend data, flexible model selection, and source-level reporting across projects.",
  "Integrations and multi-country programs justify a higher entry price than Otterly Lite.",
  "Confirm current dollar amounts on Peec's live pricing page before purchase.",
] as const;

const payOtterly = [
  "You need the lowest published subscription entry tier for daily monitoring ($29/month Lite).",
  "Perplexity or Google AI Overviews coverage is required on a focused prompt list.",
  "Unlimited team members on paid tiers matter for a small monitoring squad.",
] as const;

export const comparePageFaqs = [
  {
    question: "Is a $9 one-time AI visibility audit enough?",
    answer:
      "Often yes—for a baseline, a client deliverable, or a like-for-like before-and-after on a frozen 25-question set. It is not enough when you need daily alerts, Perplexity or Google AI Overviews coverage, or continuous trend lines on a living prompt program.",
  },
  {
    question: "How much do Profound, Peec AI, and Otterly cost per year?",
    answer:
      "At published entry tiers reviewed for this site: Otterly Lite is $29/month ($348/year before annual discount); Peec Starter was $95/month in July 2026 instructions (~$1,140/year); Profound Starter is $99/month ($1,188/year). Mid tiers scale to roughly $2,940–$5,940/year. Confirm live pages before buying—see the sourced table on /ai-visibility-tools-pricing.",
  },
  {
    question: "Does 100 Questions replace Profound or Peec AI?",
    answer:
      "No. 100 Questions is a prepaid frozen benchmark with 30-day evidence retention, not daily monitoring. Profound, Peec AI, and Otterly.AI are built for recurring prompt programs, trends, and alerts.",
  },
  {
    question: "Which engines does each product test?",
    answer:
      "100 Questions runs 25 frozen questions across OpenAI, Claude, Gemini, and Grok via web-grounded API calls (100 planned answers) and does not test Perplexity or Google AI Overviews. Otterly includes ChatGPT, AI Overviews, Perplexity, and Copilot with optional paid add-ons. Profound and Peec vary by plan—see their pricing pages for current engine lists.",
  },
  {
    question: "When should I pay for a subscription instead of a $9 audit?",
    answer:
      "Pay for Profound, Peec AI, or Otterly when an owner will check prompts daily or weekly, when Perplexity or AI Overviews coverage is required, when you need alerts on competitor moves, or when enterprise workflows and integrations are the real job.",
  },
  {
    question: "Can I use both a one-time audit and a monitor?",
    answer:
      "Yes. You can run a $9 frozen baseline first, review the PDF/CSV evidence, then decide whether daily monitoring on Profound, Peec AI, or Otterly is worth a recurring subscription for specific prompts. The products measure different jobs—a point-in-time benchmark versus ongoing checks.",
  },
] as const;

export function buildCompareStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${pageUrl}#article`,
        headline:
          "One-time $9 AI visibility audit vs Profound, Peec AI, and Otterly.AI subscriptions",
        description: pageDescription,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        datePublished: publishedAt,
        dateModified: reviewedAt,
        image: absoluteUrl("/hero-ai-visibility.png"),
        author: { "@id": EDITORIAL_AUTHOR_ID },
        reviewedBy: { "@id": EDITORIAL_AUTHOR_ID },
        publisher: { "@id": `${absoluteUrl()}#organization` },
        about: [
          "AI visibility audit",
          "AI visibility monitoring",
          "Profound",
          "Peec AI",
          "Otterly.AI",
        ],
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl() },
          {
            "@type": "ListItem",
            position: 2,
            name: "Resources",
            item: absoluteUrl("/resources"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "One-time audit vs subscriptions",
            item: pageUrl,
          },
        ],
      },
      buildFaqPageNode(pageUrl, comparePageFaqs, {
        name: "One-time AI visibility audit vs subscriptions FAQ",
      }),
    ],
  };
}

const limitations = [
  "100 Questions sells prepaid benchmark credits reviewed December 21, 2026. Vendor subscription prices use first-party sources dated September 2, 2026 (Otterly, Profound) and July 10, 2026 (Peec dollar amounts from peec.ai/ai-instructions because the September HTML page showed no dollars).",
  "100 Questions does not test Perplexity or Google AI Overviews, does not send daily alerts, and retains stored answer evidence for 30 days. API-grounded answers are not claimed to match consumer chat UIs.",
  "No product in this comparison guarantees future mentions, citations, recommendations, or rankings.",
] as const;

export default function OneTimeAuditVsSubscriptionsComparePage() {
  const structuredData = buildCompareStructuredData();

  return (
    <div className="min-h-screen bg-background text-ink">
      <MarketingHeader />
      <main>
        <article>
          <header className="border-b border-line">
            <div className="page-shell py-16 sm:py-20 lg:py-24">
              <nav className="text-xs text-muted" aria-label="Breadcrumb">
                <Link className="hover:text-ink" href="/">
                  Home
                </Link>{" "}
                <span aria-hidden="true">/</span>{" "}
                <Link className="hover:text-ink" href="/resources">
                  Resources
                </Link>{" "}
                <span aria-hidden="true">/</span>{" "}
                <span className="text-slate-700">One-time audit vs subscriptions</span>
              </nav>
              <Badge
                variant="outline"
                className="mt-8 border-accent/20 text-accent"
              >
                Head-to-head · updated December 21, 2026
              </Badge>
              <h1 className="mt-6 max-w-5xl text-balance text-4xl font-semibold tracking-[-0.05em] text-ink sm:text-5xl lg:text-6xl">
                One-time $9 AI visibility audit vs Profound, Peec AI, and
                Otterly.AI subscriptions
              </h1>
              <p className="mt-6 max-w-3xl text-pretty text-lg leading-8 text-muted">
                If you are a marketer, founder, or agency lead, you have probably
                seen pitches for $348–$1,188+ per year in daily AI-search
                monitoring before you know where your brand actually stands. For
                $9, 100 Questions runs one frozen benchmark and delivers a
                shareable PDF and CSV report showing whether OpenAI, Claude,
                Gemini, and Grok mention, cite, or skip your brand across 25
                buyer questions—with stored answer evidence and up to five
                prioritized fixes—so you can decide whether a subscription is
                worth it.
              </p>
              <p className="mt-5 max-w-3xl text-sm leading-6 text-muted">
                <strong className="font-medium text-slate-700">Disclosure:</strong>{" "}
                100 Questions publishes this page and sells the $9 first
                benchmark. It is a snapshot with stored evidence, not a
                replacement for daily tracking, Perplexity monitoring, or
                enterprise AEO platforms.
              </p>
              <ContentByline
                publishedAt={publishedAt}
                publishedLabel="December 21, 2026"
                modifiedAt={reviewedAt}
                modifiedLabel="December 21, 2026"
                note="First-party product and sourced vendor pricing (see /ai-visibility-tools-pricing)"
              />
            </div>
          </header>

          <div className="page-shell space-y-20 py-16 sm:py-20 lg:py-24">
            <section aria-labelledby="models-heading">
              <p className="eyebrow">Commercial model & coverage</p>
              <h2
                id="models-heading"
                className="mt-4 max-w-3xl text-balance text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl"
              >
                Prepaid frozen benchmark vs three monitoring subscriptions
              </h2>
              <p className="mt-5 max-w-3xl text-sm leading-6 text-muted">
                100 Questions: $9 first benchmark, then $15 (1 credit), $39 (3
                credits, $13/benchmark), or $99 (10 credits, $9.90/benchmark).
                Credits valid 12 months. 25 frozen questions × four
                web-grounded API providers = 100 planned answers. See{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/pricing"
                >
                  pricing
                </Link>{" "}
                and the{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/sample-report"
                >
                  sample report
                </Link>
                .
              </p>
              <div className="mt-8 overflow-x-auto rounded-[24px] inset-ring inset-ring-line">
                <table className="min-w-[960px] text-left text-sm">
                  <thead className="bg-white text-ink">
                    <tr>
                      <th className="p-4 font-semibold">Dimension</th>
                      <th className="p-4 font-semibold">100 Questions</th>
                      <th className="p-4 font-semibold">Profound</th>
                      <th className="p-4 font-semibold">Peec AI</th>
                      <th className="p-4 font-semibold">Otterly.AI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modelRows.map((row) => (
                      <tr
                        key={row.dimension}
                        className="border-t border-line bg-white align-top"
                      >
                        <th className="p-4 font-semibold text-ink">
                          {row.dimension}
                        </th>
                        <td className="max-w-[14rem] p-4 leading-6 text-slate-700">
                          {row.hundredQuestions}
                        </td>
                        <td className="max-w-[14rem] p-4 leading-6 text-muted">
                          {row.profound}
                        </td>
                        <td className="max-w-[14rem] p-4 leading-6 text-muted">
                          {row.peec}
                        </td>
                        <td className="max-w-[14rem] p-4 leading-6 text-muted">
                          {row.otterly}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-5 max-w-3xl text-xs leading-5 text-muted">
                Vendor figures match{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/ai-visibility-tools-pricing"
                >
                  AI visibility tools pricing (2026)
                </Link>
                ,{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/profound-alternative"
                >
                  Profound alternatives
                </Link>
                ,{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/peec-ai-alternative"
                >
                  Peec AI alternatives
                </Link>
                , and{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/otterly-alternative"
                >
                  Otterly.AI alternatives
                </Link>
                . For audit vs monitoring framing, see{" "}
                <Link
                  className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
                  href="/ai-visibility-audit-vs-monitoring"
                >
                  audit vs monitoring
                </Link>
                .
              </p>
            </section>

            <section aria-labelledby="cash-heading">
              <p className="eyebrow">12-month cash view</p>
              <h2
                id="cash-heading"
                className="mt-4 max-w-3xl text-balance text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl"
              >
                Common buyer scenarios over one year
              </h2>
              <div className="mt-8 overflow-x-auto rounded-[24px] inset-ring inset-ring-line">
                <table className="min-w-[820px] text-left text-sm">
                  <thead className="bg-white text-ink">
                    <tr>
                      <th className="p-5 font-semibold">Scenario</th>
                      <th className="p-5 font-semibold">100 Questions (prepaid)</th>
                      <th className="p-5 font-semibold">Typical subscription monitor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cashRows.map((row) => (
                      <tr
                        key={row.scenario}
                        className="border-t border-line bg-white align-top"
                      >
                        <th className="p-5 font-semibold text-ink">
                          {row.scenario}
                        </th>
                        <td className="max-w-sm p-5 leading-6 text-slate-700">
                          {row.hundredQuestions}
                        </td>
                        <td className="max-w-sm p-5 leading-6 text-muted">
                          {row.monitors}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section
              className="grid gap-5 lg:grid-cols-2"
              aria-labelledby="when-audit-heading"
            >
              <div className="rounded-[24px] bg-white p-6 sm:p-8 lg:col-span-2">
                <p className="eyebrow">When the $9 audit is enough</p>
                <h2
                  id="when-audit-heading"
                  className="mt-4 text-2xl font-semibold text-ink"
                >
                  Buy the snapshot, skip the subscription—for now
                </h2>
                <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
                  {auditEnough.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[24px] bg-white p-6 sm:p-8">
                <p className="eyebrow">Pay for Profound when</p>
                <h2 className="mt-4 text-2xl font-semibold text-ink">
                  Enterprise AEO is the job
                </h2>
                <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
                  {payProfound.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[24px] bg-white p-6 sm:p-8">
                <p className="eyebrow">Pay for Peec AI when</p>
                <h2 className="mt-4 text-2xl font-semibold text-ink">
                  Daily source-level reporting wins
                </h2>
                <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
                  {payPeec.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[24px] bg-white p-6 sm:p-8 lg:col-span-2">
                <p className="eyebrow">Pay for Otterly.AI when</p>
                <h2 className="mt-4 text-2xl font-semibold text-ink">
                  Lowest entry monitoring + Perplexity matters
                </h2>
                <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
                  {payOtterly.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section aria-labelledby="limitations-heading">
              <p className="eyebrow">Interpretation limits</p>
              <h2
                id="limitations-heading"
                className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink"
              >
                What this comparison does not claim
              </h2>
              <ul className="mt-6 list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
                {limitations.map((limitation) => (
                  <li key={limitation}>{limitation}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="compare-faq-heading">
              <p className="eyebrow">Questions buyers ask</p>
              <h2
                id="compare-faq-heading"
                className="mt-4 text-3xl font-semibold tracking-[-0.035em] text-ink"
              >
                Frequently asked questions
              </h2>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {comparePageFaqs.map(({ question, answer }) => (
                  <section
                    key={question}
                    className="rounded-[20px] bg-white p-6 inset-ring inset-ring-line"
                  >
                    <h3 className="text-balance font-semibold text-ink">
                      {question}
                    </h3>
                    <p className="mt-3 text-pretty text-sm leading-6 text-muted">
                      {answer}
                    </p>
                  </section>
                ))}
              </div>
            </section>

            <section className="rounded-[28px] bg-tint p-7 text-ink sm:p-9">
              <CheckCircle2 className="size-6" aria-hidden="true" />
              <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em]">
                    Start with evidence
                  </p>
                  <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-[-0.035em]">
                    Run your first frozen benchmark for $9.
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-slate-700">
                    Compare packages on{" "}
                    <Link
                      className="font-medium underline underline-offset-4"
                      href="/pricing"
                    >
                      pricing
                    </Link>{" "}
                    or read the{" "}
                    <Link
                      className="font-medium underline underline-offset-4"
                      href="/sample-report"
                    >
                      sample report
                    </Link>{" "}
                    before you buy.
                  </p>
                </div>
                <Button asChild size="lg">
                  <PrivateLink href="/auth/sign-up">
                    Start a $9 benchmark <ArrowRight />
                  </PrivateLink>
                </Button>
              </div>
            </section>
          </div>
        </article>
      </main>
      <JsonLd data={structuredData} />
    </div>
  );
}
