import { ArrowRight, Check, ChevronDown, ChevronRight, LockKeyhole } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnalyticsEvent } from "@/components/analytics-event";
import { JsonLd } from "@/components/json-ld";
import { MarketingCheckoutButton } from "@/components/marketing-checkout-button";
import { MarketingHeader } from "@/components/marketing-header";
import { PricingPlans } from "@/components/pricing-plans";
import {
  BILLING_PACKAGES,
  CREDIT_VALIDITY_MONTHS,
  formatPackagePrice,
} from "@/lib/billing/packages";
import { buildFaqPageNode } from "@/lib/faq-schema";
import { buildHomeProductStructuredData } from "@/lib/home-structured-data";
import {
  BENCHMARK_PLANNED_ANSWER_COUNT,
  BENCHMARK_PRICING_SUMMARY,
  BENCHMARK_SCOPE,
  formatBenchmarkUnitPrice,
  PRODUCT_BEST_FITS,
  PRODUCT_FEATURES,
  PRODUCT_LIMITATIONS,
} from "@/lib/product-facts";
import {
  absoluteUrl,
  ANSWER_EVIDENCE_RETENTION_SENTENCE,
  SITE_NAME,
  SOCIAL_IMAGE,
} from "@/lib/site";

const pageUrl = absoluteUrl("/pricing");
const reviewedAt = "2026-12-18";

export const metadata: Metadata = {
  title: "AI Visibility Benchmark Pricing",
  description:
    "Compare prepaid AI visibility benchmark pricing: $9 for a first audit, then $15 for one, $39 for three, or $99 for ten. No subscription or seat fees.",
  alternates: { canonical: pageUrl },
  openGraph: {
    title: "AI Visibility Benchmark Pricing",
    description:
      "One complete, evidence-linked benchmark per credit. Compare every prepaid package and choose the right measurement cadence.",
    url: pageUrl,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Visibility Benchmark Pricing",
    description: "Prepaid benchmarks from $9 with no subscription or seat fees.",
    images: [SOCIAL_IMAGE],
  },
};

const included = [
  ...PRODUCT_FEATURES,
  "Thirty-day access to stored answer evidence",
  "Like-for-like rerun comparisons",
] as const;

const pricingFaqs = [
  {
    question: "Why is it called 100 Questions if each benchmark asks 25 questions?",
    answer: BENCHMARK_SCOPE,
  },
  {
    question: "What does one benchmark credit include?",
    answer:
      "One credit buys one benchmark with competitor comparisons, answer and citation evidence, up to five prioritized actions and PDF and CSV exports. Only successful answers with web sources qualify for scoring. The report shows how many qualified.",
  },
  {
    question: "Who qualifies for the introductory price and what does a rerun cost?",
    answer: BENCHMARK_PRICING_SUMMARY,
  },
  {
    question: "When do credits expire?",
    answer: `Credits remain valid for ${CREDIT_VALIDITY_MONTHS} months. Answer evidence for a completed benchmark is retained for 30 days, so export the report and CSV before that window closes.`,
  },
  {
    question: "When is a subscription tracker a better choice?",
    answer:
      "Choose continuous monitoring when you need daily or weekly trend lines, alerts, a large prompt program, Perplexity coverage, or ongoing multi-project dashboards. 100 Questions is designed for controlled baselines and comparable reruns.",
  },
] as const;

export default function PricingPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildHomeProductStructuredData(),
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "AI Visibility Benchmark Pricing",
        description:
          "Prepaid pricing and fit guidance for the 100 Questions AI visibility benchmark.",
        isPartOf: { "@id": `${absoluteUrl()}#website` },
        about: { "@id": `${absoluteUrl()}#product` },
        dateModified: reviewedAt,
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl() },
          { "@type": "ListItem", position: 2, name: "Pricing", item: pageUrl },
        ],
      },
      buildFaqPageNode(pageUrl, pricingFaqs, {
        id: `${pageUrl}#faq`,
        name: "100 Questions pricing FAQ",
      }),
    ],
  };

  return (
    <div className="min-h-screen bg-background text-ink">
      <AnalyticsEvent
        event="seo_landing_viewed"
        onceKey="pricing"
        properties={{ landing_page: "/pricing", keyword_cluster: "benchmark_pricing" }}
      />
      <MarketingHeader />
      <main>
        <section className="bg-linear-to-b from-tint to-background" aria-labelledby="pricing-heading">
          <div className="page-shell pt-10 sm:pt-16">
            <header className="mx-auto mb-10 text-center sm:mb-14">
              <nav className="flex items-center justify-center gap-2 text-sm text-muted" aria-label="Breadcrumb">
                <Link className="hover:text-accent" href="/">Home</Link>
                <ChevronRight aria-hidden="true" className="size-3.5" />
                <span aria-current="page">Pricing</span>
              </nav>
              <h1 id="pricing-heading" className="mt-6 text-balance text-4xl font-medium leading-[1.08] tracking-[-0.055em] sm:text-5xl lg:text-6xl">
                AI visibility benchmark{" "}
                <em className="font-serif font-normal tracking-[-0.035em]">pricing</em>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-balance text-lg leading-7 text-muted">
                One credit buys one complete audit. Pay once for a single report or
                save with a pack. No subscription or seat fees.
              </p>
            </header>
            <h2 className="sr-only">Prepaid packages</h2>
            <PricingPlans />
            <div className="mt-7 space-y-1.5 text-center text-sm leading-6 text-muted">
              <p className="text-balance">
                <LockKeyhole className="mr-1.5 inline size-3.5 align-[-0.1em]" aria-hidden="true" />
                Private by default. {ANSWER_EVIDENCE_RETENTION_SENTENCE}
              </p>
              <p className="text-balance">
                Credits last {CREDIT_VALIDITY_MONTHS} months. Stripe shows any applicable taxes
                before payment. See our{" "}
                <Link className="underline underline-offset-4 hover:text-accent" href="/terms">
                  terms of service
                </Link>.
              </p>
            </div>
          </div>
        </section>

        <div className="page-shell space-y-16 py-16 sm:space-y-24 sm:py-24">
          <section className="grid gap-8 border-t border-line pt-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16" aria-labelledby="included-heading">
            <div>
              <h2 id="included-heading" className="text-balance text-3xl font-medium tracking-[-0.045em] sm:text-4xl">
                Inside every report
              </h2>
              <p className="mt-4 max-w-xl text-pretty leading-7 text-muted">{BENCHMARK_SCOPE}</p>
              <Link className="mt-5 inline-flex items-center gap-2 font-medium text-accent hover:underline hover:underline-offset-4" href="/sample-report">
                View the sample report <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="grid content-start gap-x-5 gap-y-4 sm:grid-cols-2">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-6">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 text-accent">
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="comparison-heading">
            <h2 id="comparison-heading" className="text-balance text-3xl font-medium tracking-[-0.045em] sm:text-4xl">
              Compare packages
            </h2>
            <p className="mt-3 text-pretty leading-7 text-muted">
              A first audit gives you a baseline. To see what changed after an update,
              run the same questions again and compare the answers.
            </p>
            <div
              className="mt-7 overflow-x-auto rounded-3xl border border-line bg-white focus-visible:outline-2 focus-visible:outline-accent"
              role="region"
              aria-labelledby="comparison-heading"
              tabIndex={0}
            >
              <table className="w-full min-w-[850px] border-collapse text-left text-sm">
                <caption className="sr-only">Comparison of 100 Questions prepaid AI visibility benchmark packages</caption>
                <thead className="border-b border-line bg-tint text-ink">
                  <tr className="whitespace-nowrap [&>th]:p-5 [&>th]:font-medium">
                    <th scope="col">Package</th>
                    <th scope="col">Credits</th>
                    <th scope="col">Total price</th>
                    <th scope="col">Cost per benchmark</th>
                    <th scope="col">Planned AI checks</th>
                    <th scope="col">Best for</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {BILLING_PACKAGES.map((pkg) => (
                    <tr key={pkg.id} className="tabular-nums transition-colors hover:bg-background [&>td]:p-5">
                      <th scope="row" className="whitespace-nowrap p-5 font-medium">{pkg.name}</th>
                      <td>{pkg.credits}</td>
                      <td>{formatPackagePrice(pkg.priceCents)}</td>
                      <td>{formatBenchmarkUnitPrice(pkg)}</td>
                      <td className="whitespace-nowrap">{pkg.credits * BENCHMARK_PLANNED_ANSWER_COUNT} ({pkg.credits} × {BENCHMARK_PLANNED_ANSWER_COUNT})</td>
                      <td className="min-w-48 leading-6 text-muted">{pkg.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline hover:underline-offset-4" href="/ai-visibility-tools-pricing">
              Compare prices across AI visibility tools <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </section>

          <section className="grid gap-8 lg:grid-cols-2 lg:gap-16" aria-label="When to use a benchmark">
            <div>
              <h2 className="text-2xl font-medium tracking-[-0.035em]">When to use 100 Questions</h2>
              <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-muted marker:text-accent">
                {PRODUCT_BEST_FITS.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <Link className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline hover:underline-offset-4" href="/ai-seo-tools">
                Compare measurement tools <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div>
              <h2 className="text-2xl font-medium tracking-[-0.035em]">Limits of a single audit</h2>
              <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-muted marker:text-accent">
                {PRODUCT_LIMITATIONS.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </section>

          <section className="flex flex-col gap-6 rounded-3xl bg-tint p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between" aria-labelledby="research-proof-heading">
            <div>
              <h2 id="research-proof-heading" className="text-balance text-2xl font-medium tracking-[-0.035em]">
                See the evidence behind a benchmark
              </h2>
              <p className="mt-3 max-w-2xl text-pretty leading-7 text-muted">
                Our open study covers 25 products, 80 answers and 210 cited domains.
                Review the questions, sources and results for each AI provider.
              </p>
            </div>
            <Link className="inline-flex items-center gap-2 font-medium text-accent hover:underline hover:underline-offset-4" href="/ai-visibility-index">
              Explore the 2026 AI Visibility Index <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </section>

          <section className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16" aria-labelledby="pricing-faq-heading">
            <div>
              <h2 id="pricing-faq-heading" className="text-balance text-3xl font-medium tracking-[-0.045em] sm:text-4xl">
                Pricing questions
              </h2>
              <Link className="mt-5 inline-flex items-center gap-2 font-medium text-accent hover:underline hover:underline-offset-4" href="/support">
                Visit the support center <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {pricingFaqs.map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium tracking-[-0.025em] hover:text-accent [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-prose pb-6 text-pretty leading-7 text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="rounded-3xl bg-tint bg-[url('/observatory.webp')] bg-cover bg-center px-5 pt-14 pb-48 text-center sm:pt-20 lg:pb-52">
            <h2 className="mx-auto max-w-2xl text-balance text-3xl font-medium tracking-[-0.045em] sm:text-4xl">
              Get your first benchmark for $9
            </h2>
            <MarketingCheckoutButton
              className="mx-auto mt-6 w-fit"
              label="Buy my first benchmark — $9"
            />
            <p className="mx-auto mt-4 max-w-lg text-balance text-sm leading-6">
              {ANSWER_EVIDENCE_RETENTION_SENTENCE}
            </p>
          </section>
        </div>
      </main>
      <JsonLd data={structuredData} />
    </div>
  );
}
