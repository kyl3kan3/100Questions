import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { FooterDirectoryBadges } from "@/components/footer-directory-badges";

const footerGroups = [
  {
    label: "Product",
    links: [
      ["Free AI visibility checker", "/ai-visibility-checker"],
      ["AI search visibility tool", "/ai-search-visibility-tool"],
      ["AI visibility audit", "/ai-visibility-audit"],
      ["Sample report", "/sample-report"],
      ["Methodology", "/methodology"],
      ["For agencies", "/for-agencies"],
      ["Pricing", "/pricing"],
    ],
  },
  {
    label: "Learn",
    links: [
      ["Resource library", "/resources"],
      ["AI visibility guide", "/ai-visibility"],
      ["AEO vs GEO", "/aeo-vs-geo"],
      ["FAQ", "/faq"],
      ["AI Visibility Index", "/ai-visibility-index"],
      ["Compare AI visibility tools", "/ai-seo-tools"],
    ],
  },
  {
    label: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
      ["Support", "/support"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Sitemap", "/sitemap"],
    ],
  },
] as const;

export function GlobalFooter() {
  return (
    <footer className="border-t border-line bg-background text-muted">
      <div className="page-shell grid gap-10 py-10 sm:py-12 lg:grid-cols-[1fr_2fr]">
        <div>
          <Link href="/" aria-label="100 Questions home"><BrandMark /></Link>
          <p className="mt-4 max-w-sm text-sm leading-6">
            See how OpenAI, Claude, Gemini, and Grok answer questions about your market.
          </p>
          <p className="mt-3 text-xs leading-5 text-ink">
            Results may differ from consumer chat products and do not guarantee
            future mentions or citations.
          </p>
          <p className="mt-4 text-sm">
            <a className="hover:text-accent" href="https://decent4.com/">
              Built by Decent4
            </a>
          </p>
        </div>

        <nav
          className="grid grid-cols-2 gap-8 sm:grid-cols-3"
          aria-label="Footer navigation"
        >
          {footerGroups.map((group) => (
            <div key={group.label}>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.13em] text-zinc-400">
                {group.label}
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                {group.links.map(([label, href]) => (
                  <li key={href}>
                    <Link className="hover:text-accent" href={href}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <FooterDirectoryBadges />
    </footer>
  );
}
