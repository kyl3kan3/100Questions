import { ArrowRight, FileChartColumn, Layers, RotateCw, Sun } from "lucide-react";

import { MarketingCheckoutButton } from "@/components/marketing-checkout-button";
import { PackageSignUpButton } from "@/components/package-sign-up-button";
import {
  BILLING_PACKAGES,
  formatPackagePrice,
  getPublicBillingPackages,
} from "@/lib/billing/packages";
import { formatBenchmarkUnitPrice } from "@/lib/product-facts";
import { cn } from "@/lib/utils";

const plans = {
  intro: {
    icon: Sun,
    description: "See how often AI mentions your brand and which competitors appear instead.",
  },
  single: {
    icon: FileChartColumn,
    description: "Check a new brand or see how your results have changed since your last audit.",
  },
  three: {
    icon: RotateCw,
    description: "Measure before you make changes, check the results and test again later.",
  },
  ten: {
    icon: Layers,
    description: "Run audits for multiple clients or track changes across a portfolio of brands.",
  },
};

export function PricingPlans({ compact = false }: { compact?: boolean }) {
  const packages = compact ? getPublicBillingPackages(false) : BILLING_PACKAGES;

  return (
    <div className={cn("grid gap-4", compact ? "md:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4")}>
      {packages.map((pkg) => {
        const { icon: Icon, description } = plans[pkg.id];

        return (
          <article
            key={pkg.id}
            className={cn(
              "flex min-w-0 flex-col rounded-3xl border p-5 text-left text-ink shadow-[0_6px_24px_-14px_rgba(23,54,88,0.22)] xl:p-6",
              pkg.introductory
                ? "border-blue-300 bg-linear-to-b from-blue-100 via-blue-50 to-white"
                : "border-line bg-white",
            )}
          >
            <h3 className="flex items-center gap-2.5 text-base font-semibold tracking-[-0.03em] xl:text-lg">
              <Icon className="size-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {pkg.name}
            </h3>
            <p className="mt-6 text-5xl font-medium tracking-[-0.055em]">
              {formatPackagePrice(pkg.priceCents)}
            </p>
            <p className="mt-2 text-sm font-medium text-muted">
              {pkg.introductory
                ? "First purchase only"
                : pkg.credits === 1
                  ? "Per additional benchmark"
                  : <>{formatBenchmarkUnitPrice(pkg)} per benchmark</>}
            </p>
            <p className="mt-5 grow text-pretty text-sm leading-6 text-muted">{description}</p>
            {pkg.introductory ? (
              <MarketingCheckoutButton
                className="mt-7"
                label="Buy first benchmark"
                size="default"
                packageId={pkg.id}
              />
            ) : (
              <PackageSignUpButton className="mt-7 w-full" packageId={pkg.id}>
                Buy {pkg.credits} {pkg.credits === 1 ? "credit" : "credits"}
                <ArrowRight aria-hidden="true" />
              </PackageSignUpButton>
            )}
          </article>
        );
      })}
    </div>
  );
}
