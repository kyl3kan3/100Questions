import { BILLING_PACKAGES } from "./billing/packages";
import { buildFaqPageNode } from "./faq-schema";
import {
  BENCHMARK_PLANNED_ANSWER_COUNT,
  BENCHMARK_PROVIDER_FACTS,
  BENCHMARK_QUESTION_COUNT,
  BENCHMARK_RETENTION_DAYS,
  PRODUCT_FAQS,
  PRODUCT_FEATURES,
  PRODUCT_NAME,
  PRODUCT_SKU,
  PRODUCT_UPDATED_AT,
} from "./product-facts";
import { PRODUCT_IMAGE } from "./product-image";
import { absoluteUrl, HOMEPAGE_TITLE } from "./site";

export function buildHomeProductStructuredData() {
  const homeUrl = absoluteUrl();

  return {
    "@type": "Product",
    "@id": `${homeUrl}#product`,
    name: PRODUCT_NAME,
    url: homeUrl,
    image: PRODUCT_IMAGE,
    sku: PRODUCT_SKU,
    description:
      `A prepaid AI visibility audit using ${BENCHMARK_QUESTION_COUNT} buyer questions across ${BENCHMARK_PROVIDER_FACTS.length} provider APIs. Compare mentions, citations and competitors across ${BENCHMARK_PLANNED_ANSWER_COUNT} planned answers.`,
    brand: { "@id": `${homeUrl}#brand` },
    provider: { "@id": `${homeUrl}#organization` },
    category: "AI visibility analytics",
    inLanguage: "en-US",
    dateModified: PRODUCT_UPDATED_AT,
    isAccessibleForFree: false,
    featureList: [...PRODUCT_FEATURES],
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Question set",
        value: `${BENCHMARK_QUESTION_COUNT} frozen questions`,
      },
      {
        "@type": "PropertyValue",
        name: "Model providers",
        value: BENCHMARK_PROVIDER_FACTS.map(({ provider }) => provider).join(", "),
      },
      {
        "@type": "PropertyValue",
        name: "Planned answers",
        value: BENCHMARK_PLANNED_ANSWER_COUNT,
      },
      {
        "@type": "PropertyValue",
        name: "Answer retention",
        value: `${BENCHMARK_RETENTION_DAYS} days`,
      },
      {
        "@type": "PropertyValue",
        name: "Billing model",
        value: "Prepaid credits; no subscription",
      },
    ],
    offers: {
      "@type": "AggregateOffer",
      url: absoluteUrl("/pricing"),
      priceCurrency: "USD",
      lowPrice: String(
        Math.min(...BILLING_PACKAGES.map(({ priceCents }) => priceCents)) / 100,
      ),
      highPrice: String(
        Math.max(...BILLING_PACKAGES.map(({ priceCents }) => priceCents)) / 100,
      ),
      offerCount: BILLING_PACKAGES.length,
      availability: "https://schema.org/OnlineOnly",
      seller: { "@id": `${homeUrl}#organization` },
      offers: BILLING_PACKAGES.map((billingPackage) => ({
        "@type": "Offer",
        sku: `${PRODUCT_SKU}-${billingPackage.id.toUpperCase()}`,
        name: billingPackage.name,
        description: billingPackage.description,
        url: absoluteUrl("/pricing"),
        price: (billingPackage.priceCents / 100).toFixed(2),
        priceCurrency: "USD",
        availability: "https://schema.org/OnlineOnly",
        seller: { "@id": `${homeUrl}#organization` },
        eligibleQuantity: {
          "@type": "QuantitativeValue",
          value: billingPackage.credits,
          unitText:
            billingPackage.credits === 1
              ? "benchmark credit"
              : "benchmark credits",
        },
      })),
    },
  };
}

export function buildHomeStructuredData() {
  const homeUrl = absoluteUrl();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${homeUrl}#webpage`,
        url: homeUrl,
        name: HOMEPAGE_TITLE,
        description:
          `Measure brand mentions, prominence, competitor share of voice, citations, and coverage across ${BENCHMARK_PLANNED_ANSWER_COUNT} planned web-grounded AI answers.`,
        isPartOf: { "@id": `${homeUrl}#website` },
        about: { "@id": `${homeUrl}#product` },
        primaryImageOfPage: { "@id": PRODUCT_IMAGE["@id"] },
        dateModified: PRODUCT_UPDATED_AT,
        inLanguage: "en-US",
      },
      buildHomeProductStructuredData(),
      buildFaqPageNode(homeUrl, PRODUCT_FAQS, {
        id: `${homeUrl}#faq`,
        name: "100 Questions product FAQ",
      }),
      {
        "@type": "BreadcrumbList",
        "@id": `${homeUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: homeUrl,
          },
        ],
      },
    ],
  };
}
