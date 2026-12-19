import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileChartColumn,
  Plus,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/json-ld";
import { MarketingCheckoutButton } from "@/components/marketing-checkout-button";
import { MarketingHeader } from "@/components/marketing-header";
import { PricingPlans } from "@/components/pricing-plans";
import { ReportPreview } from "@/components/report-preview";
import { Button } from "@/components/ui/button";
import { buildHomeStructuredData } from "@/lib/home-structured-data";
import { renderInlineInternalLinks } from "@/lib/inline-internal-link";
import {
  BENCHMARK_PROVIDER_FACTS,
  PRODUCT_FAQS,
  PRODUCT_FEATURES,
} from "@/lib/product-facts";
import {
  ANSWER_EVIDENCE_RETENTION_SENTENCE,
  canonicalUrl,
  HOMEPAGE_META_DESCRIPTION,
  HOMEPAGE_TITLE,
  SITE_NAME,
  SOCIAL_IMAGE,
} from "@/lib/site";

import styles from "./home.module.css";

export const metadata: Metadata = {
  title: { absolute: HOMEPAGE_TITLE },
  description: HOMEPAGE_META_DESCRIPTION,
  other: {
    "directree-verify":
      "directree-verify=b3246ee4e6e1b1ca893315f9b6ca5310",
    "stackscope-claim": "ee5e56jq",
  },
  alternates: { canonical: canonicalUrl() },
  openGraph: {
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_META_DESCRIPTION,
    url: canonicalUrl(),
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_META_DESCRIPTION,
    images: [SOCIAL_IMAGE],
  },
};

const steps = [
  {
    title: "Tell us about your brand",
    description: "Enter your website, market, and competitors. We prepare 25 buyer questions. Twenty leave your name out to test discovery. Five ask about you directly.",
  },
  {
    title: "Compare four AI models",
    description: "We send the same questions to four providers through their APIs for 100 planned answers. Only answers with web sources count toward your scores.",
  },
  {
    title: "See what to improve",
    description: "See who gets mentioned first, how often your brand appears, and which sites AI cites. Get up to five recommendations, each linked to the answers behind it.",
  },
];

const resources = [
  ["/ai-visibility-checker", "Free AI visibility checker"],
  ["/llms-txt-checker", "llms.txt checker"],
  ["/ai-visibility", "AI visibility guide"],
  ["/ai-seo-tools", "Compare AI visibility tools"],
  ["/ai-visibility-tools-pricing", "AI visibility tool pricing"],
  ["/customer-research-methods", "Customer research methods"],
] as const;

export default function Home() {
  return (
    <>
      <main className="bg-white text-ink">
        <div className={styles.hero}>
          <div className={styles.landscape} aria-hidden="true">
            <Image src="/observatory.webp" alt="" width={1774} height={887} priority unoptimized />
          </div>
          <MarketingHeader transparent />
          <div className={styles.intro}>
            <h1 className={styles.headline}>
              Does AI recommend{" "}
              <em className="block font-serif font-normal">your brand?</em>
            </h1>
            <p className={styles.description}>
              We ask four AI models 25 buyer questions to see when your
              brand appears, who gets picked instead, and why.
            </p>
            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 max-sm:mx-auto max-sm:w-fit sm:mt-8 sm:flex-row sm:items-start">
              <MarketingCheckoutButton
                label="Run my first audit — $9"
                buttonClassName="min-h-[52px] pl-6 [&:has(>svg:last-child)]:pr-5 gap-3 font-medium tracking-[-0.02em] [&_svg]:size-[18px]"
              />
              <Button asChild size="lg" variant="secondary" className="min-h-[52px] gap-2.5 border-ink/10 pr-6 font-medium tracking-[-0.02em] [&:has(>svg:first-child)]:pl-5 [&_svg]:size-[18px]">
                <Link href="/sample-report">
                  <FileChartColumn aria-hidden="true" /> View sample report
                </Link>
              </Button>
            </div>
          </div>
          <ReportPreview />
        </div>

        <section id="methodology" className="page-shell max-w-[1112px] py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className={styles.heading}>
              25 questions, <em>four models.</em>
            </h2>
            <p className="mt-5 text-lg text-muted">
              One AI visibility audit shows how often your brand makes the shortlist.
            </p>
          </div>
          <div className="mt-12 grid gap-9 md:mt-16 md:grid-cols-3 md:gap-12">
            {steps.map(({ title, description }, index) => (
              <article key={title}>
                <span className="inline-grid size-10 place-items-center rounded-full bg-tint font-medium text-accent">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-xl font-semibold tracking-[-0.035em]">{title}</h3>
                <p className="mt-3 leading-7 text-pretty text-muted">{description}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-6 border-y border-line py-8 md:mt-14 md:grid-cols-4">
            {BENCHMARK_PROVIDER_FACTS.map(({ provider, model }) => (
              <div key={provider} className="text-center">
                <p className="text-lg font-semibold tracking-[-0.03em]">{provider}</p>
                <p className="mt-1 text-sm text-muted">{model}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
            <p className="text-muted">This is a snapshot. Results in a personal chat may differ.</p>
            <div className="flex flex-wrap gap-5">
              <Link className={styles.link} href="/ai-visibility-audit">Explore the audit <ArrowRight /></Link>
              <Link className={styles.link} href="/methodology">Read the methodology <ArrowRight /></Link>
            </div>
          </div>
        </section>

        <section id="pricing" className="border-y border-line bg-background">
          <div className="page-shell max-w-[1112px] py-20 md:py-24">
            <h2 className={`${styles.heading} text-center`}>
              Pay once <em>per audit.</em>
            </h2>
            <p className="mt-5 text-center text-lg text-muted">
              Your first benchmark costs $9. Later single runs cost $15. No subscription.
            </p>
            <ul className="mx-auto my-10 grid max-w-[850px] gap-3 text-sm sm:grid-cols-2 md:grid-cols-3">
              {PRODUCT_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check className="size-4 text-accent" aria-hidden="true" /> {feature}
                </li>
              ))}
            </ul>
            <PricingPlans compact />
            <div className="mt-7 text-center text-sm leading-6 text-muted">
              <p>{ANSWER_EVIDENCE_RETENTION_SENTENCE} Credits last 12 months. Taxes may apply.</p>
              <Link className={`${styles.link} mt-4`} href="/pricing">Compare all packages <ArrowRight /></Link>
            </div>
          </div>
        </section>

        <section className="page-shell grid max-w-[1112px] gap-10 py-20 md:grid-cols-[1fr_1.5fr] md:py-28">
          <div>
            <h2 className={styles.heading}>Common <em>questions</em></h2>
            <div className="mt-6 flex gap-5">
              <Link className={styles.link} href="/faq">All FAQs <ArrowRight /></Link>
              <Link className={styles.link} href="/support">Support center <ArrowRight /></Link>
            </div>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {PRODUCT_FAQS.map(({ id, question, answer }) => (
              <details className="group scroll-mt-5" id={id} key={id}>
                <summary className="flex list-none items-center justify-between gap-5 py-6 text-lg font-medium tracking-[-0.025em] [&::-webkit-details-marker]:hidden">
                  {question}
                  <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="pb-6 leading-7 text-muted">{renderInlineInternalLinks(answer)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="page-shell grid max-w-[1112px] gap-8 pb-20 md:grid-cols-2 md:gap-14 md:pb-28">
          <article className="flex flex-col items-start justify-center rounded-3xl bg-tint p-7 sm:p-10">
            <p className="text-sm font-medium text-accent">Original research</p>
            <h2 className="mt-4 text-4xl font-medium tracking-[-0.045em]">2026 AI Visibility Index</h2>
            <p className="mt-4 leading-7 text-muted">Explore which brands appeared and which sources AI cited in a public study of 25 products, 80 grounded answers, and 210 cited domains.</p>
            <Button asChild className="mt-8">
              <Link href="/ai-visibility-index">Explore the study <ArrowUpRight aria-hidden="true" /></Link>
            </Button>
          </article>
          <div>
            <h2 className="mb-4 text-2xl font-semibold tracking-[-0.04em]">
              <Link href="/resources" className={styles.link}>Resources <ArrowRight /></Link>
            </h2>
            {resources.map(([href, title]) => (
              <Link key={href} href={href} className="flex items-center justify-between border-b border-line py-3.5 font-medium tracking-[-0.02em] hover:text-accent">
                {title} <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </main>
      <JsonLd data={buildHomeStructuredData()} />
    </>
  );
}
