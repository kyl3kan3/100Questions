import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/json-ld";
import { MarketingHeader } from "@/components/marketing-header";
import { buildHtmlSitemapSections } from "@/lib/html-sitemap";
import { absoluteUrl, SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

const path = "/sitemap" as const;
const pageUrl = absoluteUrl(path);

export const metadata: Metadata = {
  title: "HTML Sitemap",
  description:
    "Browse every public page on 100 Questions — product, free tools, guides, comparisons, and company policies.",
  alternates: { canonical: pageUrl },
  openGraph: {
    title: "HTML Sitemap · 100 Questions",
    description:
      "Index of all public marketing pages on the AI search visibility platform.",
    url: pageUrl,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "HTML Sitemap · 100 Questions",
    description: "Index of all public marketing pages on 100 Questions.",
    images: [SOCIAL_IMAGE],
  },
};

export default function HtmlSitemapPage() {
  const sections = buildHtmlSitemapSections();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: "HTML Sitemap",
    description:
      "Human-readable index of public pages on 100 Questions, grouped by section.",
    isPartOf: { "@id": `${absoluteUrl()}#website` },
    inLanguage: "en-US",
  };

  return (
    <div className="min-h-screen bg-background text-ink">
      <JsonLd data={structuredData} />
      <MarketingHeader />
      <main className="page-shell py-16 sm:py-20 lg:py-24">
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          <Link className="hover:text-ink" href="/">
            Home
          </Link>{" "}
          <span aria-hidden="true">/</span>{" "}
          <span className="text-slate-700">Sitemap</span>
        </nav>
        <h1 className="mt-8 max-w-3xl text-balance text-4xl font-semibold tracking-[-0.05em] text-ink sm:text-5xl">
          HTML sitemap
        </h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg leading-8 text-muted">
          Every indexable public page on{" "}
          <strong className="font-semibold text-ink">100 Questions</strong>
          , grouped by section. Machine-readable URLs also appear in{" "}
          <Link
            className="text-accent underline underline-offset-4"
            href="/sitemap.xml"
          >
            sitemap.xml
          </Link>
          .
        </p>

        <div className="mt-14 space-y-14">
          {sections.map(({ title, links }) => (
            <section key={title} aria-labelledby={`sitemap-${title}`}>
              <h2
                id={`sitemap-${title}`}
                className="text-xl font-semibold tracking-[-0.03em] text-ink"
              >
                {title}
              </h2>
              <ul className="mt-5 columns-1 gap-x-10 text-sm leading-7 text-slate-700 sm:columns-2 lg:columns-3">
                {links.map(({ path: linkPath, label }) => (
                  <li key={linkPath} className="break-inside-avoid py-1">
                    <Link
                      className="text-accent underline decoration-accent/30 underline-offset-4 hover:text-blue-800"
                      href={linkPath}
                    >
                      {label}
                    </Link>
                    {linkPath === path ? (
                      <span className="text-muted"> (this page)</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
