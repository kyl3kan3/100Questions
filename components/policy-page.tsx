import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/json-ld";
import { MarketingHeader } from "@/components/marketing-header";
import { Badge } from "@/components/ui/badge";
import { absoluteUrl } from "@/lib/site";

type PolicyPageProps = {
  path: `/${string}`;
  eyebrow: string;
  title: string;
  description: string;
  showEffectiveDate?: boolean;
  children: ReactNode;
};

export function PolicyPage({
  path,
  eyebrow,
  title,
  description,
  showEffectiveDate = true,
  children,
}: PolicyPageProps) {
  const pageUrl = absoluteUrl(path);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        isPartOf: { "@id": `${absoluteUrl()}#website` },
        dateModified: "2026-08-10",
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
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
            name: title,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background text-ink">
      <MarketingHeader />
      <main>
        <header className="border-b border-line">
          <div className="page-shell py-16 sm:py-20">
            <nav className="text-xs text-muted" aria-label="Breadcrumb">
              <Link className="hover:text-ink" href="/">
                Home
              </Link>{" "}
              <span aria-hidden="true">/</span>{" "}
              <span className="text-slate-700">{title}</span>
            </nav>
            <Badge
              variant="outline"
              className="mt-8 border-accent/20 text-accent"
            >
              {eyebrow}
            </Badge>
            <h1 className="mt-6 max-w-4xl text-balance text-4xl font-semibold tracking-[-0.05em] text-ink sm:text-5xl">
              {title}
            </h1>
            <p className="mt-5 max-w-3xl text-pretty text-lg leading-8 text-muted">
              {description}
            </p>
            {showEffectiveDate ? (
              <p className="mt-4 text-xs text-muted">
                Effective <time dateTime="2026-08-10">August 10, 2026</time>
              </p>
            ) : null}
          </div>
        </header>

        <div className="page-shell py-16 sm:py-20">
          <div className="max-w-3xl space-y-10 text-pretty leading-7 text-slate-700 [&_a]:text-accent [&_a]:underline [&_a]:decoration-accent/40 [&_a]:underline-offset-4 [&_a:hover]:text-accent [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-[-0.025em] [&_h2]:text-ink [&_li]:pl-1 [&_p]:text-muted [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-2">
            {children}
          </div>
        </div>
      </main>
      <JsonLd data={structuredData} />
    </div>
  );
}
