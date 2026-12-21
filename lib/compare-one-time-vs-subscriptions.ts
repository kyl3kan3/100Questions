import { EDITORIAL_AUTHOR_ID } from "@/lib/editorial";
import { buildFaqPageNode } from "@/lib/faq-schema";
import { absoluteUrl } from "@/lib/site";

export const COMPARE_ONE_TIME_VS_SUBSCRIPTIONS_PATH =
  "/compare/one-time-ai-visibility-audit-vs-profound-peec-ai";

const pageUrl = absoluteUrl(COMPARE_ONE_TIME_VS_SUBSCRIPTIONS_PATH);
const publishedAt = "2026-12-21T00:00:00.000Z";
const reviewedAt = "2026-12-21T00:00:00.000Z";

export const comparePageDescription =
  "Head-to-head: prepaid $9 frozen benchmark vs recurring Profound, Peec AI, and Otterly.AI subscriptions—commercial model, engines, 12-month cost, and when each fits.";

export const comparePageFaqs = [
  {
    question: "Is a $9 one-time AI visibility audit enough?",
    answer:
      "Often yes—for a baseline, a client deliverable, or a like-for-like before-and-after on a frozen 25-question set. It is not enough when you need Perplexity or Google AI Overviews coverage, or continuous trend lines on a living prompt program with scheduled recurring checks.",
  },
  {
    question: "How much do Profound, Peec AI, and Otterly cost per year?",
    answer:
      "At published entry tiers reviewed for this site: Otterly Lite is $29/month ($348/year before annual discount); Peec Starter was $95/month in July 2026 instructions (~$1,140/year); Profound Starter is $99/month ($1,188/year). Mid tiers scale to roughly $2,268–$5,940/year. Confirm live pages before buying—see the sourced table on /ai-visibility-tools-pricing.",
  },
  {
    question: "Does 100 Questions replace Profound or Peec AI?",
    answer:
      "No. 100 Questions is a prepaid frozen benchmark with 30-day evidence retention, not daily monitoring. Profound, Peec AI, and Otterly.AI are built for recurring prompt programs with scheduled tracking and trend lines over time.",
  },
  {
    question: "Which engines does each product test?",
    answer:
      "100 Questions runs 25 frozen questions across OpenAI, Claude, Gemini, and Grok via web-grounded API calls (100 planned answers) and does not test Perplexity or Google AI Overviews. Otterly includes ChatGPT, AI Overviews, Perplexity, and Copilot with optional paid add-ons. Profound and Peec vary by plan—see their pricing pages for current engine lists.",
  },
  {
    question: "When should I pay for a subscription instead of a $9 audit?",
    answer:
      "Pay for Profound, Peec AI, or Otterly when an owner will check prompts on a recurring schedule (daily or weekly), when Perplexity or AI Overviews coverage is required, when you need trend lines across a living prompt list (and plan-specific alerts where offered), or when enterprise workflows and integrations are the real job.",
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
        description: comparePageDescription,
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