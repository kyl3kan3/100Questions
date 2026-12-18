import { describe, expect, it } from "vitest";

import { BILLING_PACKAGES, formatPackagePrice } from "./billing/packages";
import {
  AI_VISIBILITY_INDEX_2026_MODEL_FACTS,
  BENCHMARK_MODEL_DEFAULTS,
  BENCHMARK_PLANNED_ANSWER_COUNT,
  BENCHMARK_PROVIDER_FACTS,
  BENCHMARK_QUESTION_COUNT,
  formatBenchmarkUnitPrice,
  PRODUCT_FAQS,
  PRODUCT_FEATURES,
  PRODUCT_LIMITATIONS,
  VERIFIED_BRAND_PROFILES,
} from "./product-facts";

describe("public product facts", () => {
  it("keeps the exact price per benchmark, including fractional dollars", () => {
    expect(
      Object.fromEntries(
        BILLING_PACKAGES.map((pkg) => [pkg.id, formatBenchmarkUnitPrice(pkg)]),
      ),
    ).toEqual({ intro: "$9", single: "$15", three: "$13", ten: "$9.90" });
  });

  it("derives the public pricing answer from every billing package", () => {
    const pricingAnswer = PRODUCT_FAQS.find(
      ({ id }) => id === "product-pricing",
    )?.answer;

    for (const billingPackage of BILLING_PACKAGES) {
      expect(pricingAnswer).toContain(
        formatPackagePrice(billingPackage.priceCents),
      );
    }
  });

  it("keeps features, limitations, and entity profiles substantive and unique", () => {
    expect(PRODUCT_FEATURES.length).toBeGreaterThanOrEqual(5);
    expect(PRODUCT_LIMITATIONS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(VERIFIED_BRAND_PROFILES.map(({ url }) => url)).size).toBe(
      VERIFIED_BRAND_PROFILES.length,
    );

    for (const profile of VERIFIED_BRAND_PROFILES) {
      expect(new URL(profile.url).protocol).toBe("https:");
      expect(profile.description.length).toBeGreaterThan(10);
    }
  });

  it("keeps current public model labels aligned with runtime defaults", () => {
    expect(BENCHMARK_PROVIDER_FACTS).toHaveLength(4);
    expect(BENCHMARK_PLANNED_ANSWER_COUNT).toBe(
      BENCHMARK_QUESTION_COUNT * BENCHMARK_PROVIDER_FACTS.length,
    );

    for (const provider of BENCHMARK_PROVIDER_FACTS) {
      expect(provider.modelId).toBe(
        BENCHMARK_MODEL_DEFAULTS[
          provider.key as keyof typeof BENCHMARK_MODEL_DEFAULTS
        ],
      );
    }

    expect(AI_VISIBILITY_INDEX_2026_MODEL_FACTS).not.toBe(
      BENCHMARK_PROVIDER_FACTS,
    );
  });
});
