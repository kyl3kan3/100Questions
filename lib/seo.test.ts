import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildCompareStructuredData,
  comparePageFaqs,
  metadata as comparePageMetadata,
} from "@/app/compare/one-time-ai-visibility-audit-vs-profound-peec-ai/page";

import { stripInlineInternalLinkMarkers } from "./inline-internal-link";
import {
  buildRobots,
  buildSitemap,
  PUBLIC_MARKETING_PATHS,
  PUBLIC_ROUTE_REDIRECTS,
} from "./seo";
import { absoluteUrl, SITE_NAME, SOCIAL_IMAGE, SOCIAL_IMAGE_PATH } from "./site";

function hasSchemaType(
  item: { "@type": string | readonly string[] },
  type: string,
) {
  return Array.isArray(item["@type"])
    ? item["@type"].includes(type)
    : item["@type"] === type;
}

describe("public SEO metadata", () => {
  it("lists only indexable HTML marketing pages in the sitemap", () => {
    const urls = buildSitemap().map(({ url }) => new URL(url).pathname);

    expect(urls).toEqual(PUBLIC_MARKETING_PATHS);
    expect(urls).toHaveLength(52);
    expect(urls).toContain("/sitemap");
    expect(urls).not.toContain("/check");
    expect(urls).toContain("/resources");
    expect(urls).toContain("/pricing");
    expect(urls).toContain("/contact");
    expect(urls).toContain("/support");
    expect(urls).toContain("/privacy");
    expect(urls).toContain("/terms");
    expect(urls).toContain("/ai-search-optimization");
    expect(urls).toContain("/ai-visibility-tools");
    expect(urls).toContain("/ai-visibility-audit");
    expect(urls).toContain("/ai-search-visibility-tool");
    expect(urls).toContain("/how-to-measure-ai-search-visibility");
    expect(urls).toContain("/mcp");
    expect(urls).toContain("/ai-seo-tools");
    expect(urls).toContain(
      "/how-to-get-chatgpt-to-recommend-your-business",
    );
    expect(urls).toContain("/how-to-check-if-oai-searchbot-is-blocked");
    expect(urls).toContain("/ai-visibility-index");
    expect(urls).toContain("/ai-visibility-audit-checklist");
    expect(urls).toContain("/ai-visibility-prompts");
    expect(urls).toContain("/ai-visibility-report-template");
    expect(urls).toContain("/ai-visibility-score-calculator");
    expect(urls).toContain("/ai-search-prompt-tracking-spreadsheet");
    expect(urls).toContain("/answer-engine-optimization-tools");
    expect(urls).toContain("/aeo-vs-geo");
    expect(urls).toContain("/chatgpt-brand-visibility-test");
    expect(urls).toContain("/chatgpt-citations-vs-brand-mentions");
    expect(urls).toContain(
      "/ai-overviews-tracker-vs-cross-model-visibility-testing",
    );
    expect(urls).toContain("/chatgpt-seo-tool");
    expect(urls).toContain("/geo-client-reporting-template");
    expect(urls).toContain("/llm-citation-audit-template");
    expect(urls).toContain("/peec-ai-alternative");
    expect(urls).toContain("/profound-alternative");
    expect(urls).toContain("/otterly-alternative");
    expect(urls).toContain("/ai-visibility-audit-vs-monitoring");
    expect(urls).toContain("/how-to-get-cited-in-claude-gemini-grok");
    expect(urls).toContain("/ai-visibility-tools-pricing");
    expect(urls).toContain(
      "/compare/one-time-ai-visibility-audit-vs-profound-peec-ai",
    );
    expect(urls).not.toContain("/dashboard");
    expect(urls).not.toContain("/auth/sign-in");
    expect(urls).not.toContain("/llms.txt");
    expect(urls).not.toContain("/openapi.json");
    expect(urls).not.toContain("/ai-visibility.md");
    expect(urls.some((url) => url.startsWith("/data/"))).toBe(false);
    expect(urls.some((url) => url.startsWith("/runs/"))).toBe(false);
  });

  it("uses reviewed route dates without unsupported priority hints", () => {
    for (const page of buildSitemap()) {
      expect(page).not.toHaveProperty("changeFrequency");
      expect(page).not.toHaveProperty("priority");
    }

    expect(
      buildSitemap().find(
        ({ url }) => url === "https://100questionsai.com",
      ),
    ).toMatchObject({
      lastModified: new Date("2026-12-18T00:00:00.000Z"),
      images: ["https://100questionsai.com/sample-report-preview.png"],
    });
    expect(
      buildSitemap().find(
        ({ url }) => url === "https://100questionsai.com/about",
      ),
    ).toMatchObject({
      lastModified: new Date("2026-10-15T00:00:00.000Z"),
    });
  });

  it("ships the complete AI visibility prompt library as a downloadable CSV", () => {
    const csv = readFileSync(
      join(process.cwd(), "public", "ai-visibility-prompts.csv"),
      "utf8",
    );
    const rows = csv.trim().split(/\r?\n/);

    expect(rows).toHaveLength(101);
    expect(rows[0]).toBe("id,category,prompt_type,starter,prompt");
    expect(rows.filter((row) => row.includes(",true,"))).toHaveLength(25);
    expect(rows[100]).toContain("Brand-named diagnostics");
  });

  it("ships every resource-library download without an email gate", () => {
    const resources = [
      "ai-visibility-report-template.md",
      "chatgpt-brand-visibility-test.csv",
      "llm-citation-audit-template.csv",
      "ai-search-prompt-tracking-spreadsheet.csv",
      "geo-client-reporting-template.md",
    ];

    for (const resource of resources) {
      const resourcePath = join(process.cwd(), "public", resource);
      expect(existsSync(resourcePath), resource).toBe(true);
      expect(readFileSync(resourcePath, "utf8").length, resource).toBeGreaterThan(500);
    }

    const tracker = readFileSync(
      join(process.cwd(), "public", "ai-search-prompt-tracking-spreadsheet.csv"),
      "utf8",
    );
    expect(tracker.trim().split(/\r?\n/)).toHaveLength(26);
  });

  it("advertises the canonical sitemap and keeps private APIs out of crawls", () => {
    const rules = buildRobots();

    expect(rules.sitemap).toBe("https://100questionsai.com/sitemap.xml");
    expect(rules.rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/.well-known/workflow/"],
    });
    expect(rules).not.toHaveProperty("host");
  });

  it("maps observed trust and support aliases to canonical public pages", () => {
    expect(PUBLIC_ROUTE_REDIRECTS).toContainEqual({
      source: "/about-us",
      destination: "/about",
      permanent: true,
    });
    expect(PUBLIC_ROUTE_REDIRECTS).toContainEqual({
      source: "/help",
      destination: "/support",
      permanent: true,
    });
    expect(
      PUBLIC_ROUTE_REDIRECTS.map(({ source }) => source as string).includes(
        "/support",
      ),
    ).toBe(false);
    expect(PUBLIC_ROUTE_REDIRECTS).toContainEqual({
      source: "/tools",
      destination: "/resources",
      permanent: true,
    });
    expect(PUBLIC_ROUTE_REDIRECTS).toContainEqual({
      source: "/blog",
      destination: "/resources",
      permanent: true,
    });
    expect(PUBLIC_ROUTE_REDIRECTS).toContainEqual({
      source: "/blog/:path*",
      destination: "/resources",
      permanent: true,
    });
    expect(
      PUBLIC_ROUTE_REDIRECTS.every(({ destination }) =>
        PUBLIC_MARKETING_PATHS.includes(destination),
      ),
    ).toBe(true);
  });

  it("uses a stable, public social preview image", () => {
    expect(SOCIAL_IMAGE).toMatchObject({
      url: "https://100questionsai.com/social-card-v4.png",
      width: 1200,
      height: 630,
    });
    // X's card crawler drops images behind query-stringed URLs, so versioning
    // must live in the filename.
    expect(new URL(SOCIAL_IMAGE.url).search).toBe("");
    const imagePath = join(
      process.cwd(),
      "public",
      SOCIAL_IMAGE_PATH.replace(/^\//, ""),
    );
    expect(existsSync(imagePath)).toBe(true);

    const image = readFileSync(imagePath);
    expect(image.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(image.readUInt32BE(16)).toBe(1200);
    expect(image.readUInt32BE(20)).toBe(630);
    // PNG color type 2 = truecolor RGB; an alpha channel (type 6) makes X's
    // card renderer unreliable.
    expect(image.readUInt8(25)).toBe(2);
    expect(existsSync(join(process.cwd(), "public", "sample-report-preview.png"))).toBe(true);
  });

  it("uses a cache-busted branded favicon without file-based duplicates", () => {
    expect(existsSync(join(process.cwd(), "public", "favicon-v3.ico"))).toBe(
      true,
    );
    expect(existsSync(join(process.cwd(), "public", "favicon-v2.ico"))).toBe(
      false,
    );
    expect(existsSync(join(process.cwd(), "app", "favicon.ico"))).toBe(false);
    expect(existsSync(join(process.cwd(), "app", "icon.svg"))).toBe(false);
  });

  it("keeps compare page metadata, canonical, social tags, and JSON-LD aligned", () => {
    const pagePath = "/compare/one-time-ai-visibility-audit-vs-profound-peec-ai";
    const pageUrl = absoluteUrl(pagePath);
    const pageTitle =
      "$9 One-Time AI Visibility Audit vs Profound, Peec AI & Otterly";
    const pageDescription =
      "Head-to-head: prepaid $9 frozen benchmark vs recurring Profound, Peec AI, and Otterly.AI subscriptions—commercial model, engines, 12-month cost, and when each fits.";

    expect(comparePageMetadata.title).toBe(pageTitle);
    expect(comparePageMetadata.description).toBe(
      "Compare a $9 one-time AI visibility benchmark with Profound, Peec AI, and Otterly subscriptions. Sourced 2026 prices, engine limits, and buyer scenarios.",
    );
    expect(comparePageMetadata.alternates?.canonical).toBe(pageUrl);
    expect(comparePageMetadata.openGraph).toMatchObject({
      title: `${pageTitle} · ${SITE_NAME}`,
      description: pageDescription,
      url: pageUrl,
      siteName: SITE_NAME,
      type: "article",
      locale: "en_US",
      images: [SOCIAL_IMAGE],
    });
    expect(comparePageMetadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: `${pageTitle} · ${SITE_NAME}`,
      description:
        "One-time $9 frozen benchmark vs Profound, Peec AI, and Otterly.AI—cost, coverage, and fit.",
      images: [SOCIAL_IMAGE],
    });

    const structuredData = buildCompareStructuredData();
    const graph = structuredData["@graph"];
    const article = graph.find((node) => hasSchemaType(node, "Article"));
    const breadcrumbs = graph.find((node) =>
      hasSchemaType(node, "BreadcrumbList"),
    );
    const faqPage = graph.find((node) => hasSchemaType(node, "FAQPage"));

    expect(article).toMatchObject({
      headline:
        "One-time $9 AI visibility audit vs Profound, Peec AI, and Otterly.AI subscriptions",
      description: pageDescription,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
    });
    expect(
      (breadcrumbs as { itemListElement: { name: string }[] }).itemListElement,
    ).toEqual([
      expect.objectContaining({ position: 1, name: "Home" }),
      expect.objectContaining({ position: 2, name: "Resources" }),
      expect.objectContaining({
        position: 3,
        name: "One-time audit vs subscriptions",
      }),
    ]);
    expect(faqPage).toBeDefined();
    const mainEntity = (faqPage as { mainEntity: unknown[] }).mainEntity;
    expect(mainEntity).toHaveLength(comparePageFaqs.length);
    expect(mainEntity).toEqual(
      comparePageFaqs.map(({ question, answer }) =>
        expect.objectContaining({
          "@type": "Question",
          name: question,
          acceptedAnswer: expect.objectContaining({
            "@type": "Answer",
            text: stripInlineInternalLinkMarkers(answer),
          }),
        }),
      ),
    );

    const comparePath = join(
      process.cwd(),
      "app",
      "compare",
      "one-time-ai-visibility-audit-vs-profound-peec-ai",
      "page.tsx",
    );
    const source = readFileSync(comparePath, "utf8");
    expect(source.endsWith("\n")).toBe(true);
  });

  it("keeps AEO tools social metadata aligned with the HTML title", () => {
    const source = readFileSync(
      join(
        process.cwd(),
        "app",
        "answer-engine-optimization-tools",
        "page.tsx",
      ),
      "utf8",
    ).replace(/\r\n/g, "\n");
    const pageTitle = "AEO Checking & Answer Engine Optimization Tools";
    const description =
      "Compare AEO checking tools and answer engine optimization software by job, evidence, and cadence. See when a frozen benchmark fits better than a monitor.";
    const socialTitle = `${pageTitle} · 100 Questions`;

    expect(socialTitle.length).toBeLessThanOrEqual(65);
    expect(pageTitle.toLowerCase()).toContain("answer engine optimization tools");
    expect(source).toContain(`const pageTitle = "${pageTitle}";`);
    expect(source).toContain(`const pageDescription =\n  "${description}";`);
    expect(source).toContain("title: pageTitle,");
    expect(
      source.match(
        /export const metadata:\s*Metadata\s*=\s*\{[\s\S]*?description:\s*pageDescription,/u,
      ),
    ).not.toBeNull();
    const openGraphTitlePattern =
      /openGraph:\s*\{[\s\S]*?title:\s*`\$\{pageTitle\} · 100 Questions`/u;
    const openGraphDescriptionPattern =
      /openGraph:\s*\{[\s\S]*?description:\s*pageDescription,/u;
    const twitterTitlePattern =
      /twitter:\s*\{[\s\S]*?title:\s*`\$\{pageTitle\} · 100 Questions`/u;
    const twitterDescriptionPattern =
      /twitter:\s*\{[\s\S]*?description:\s*pageDescription,/u;

    expect(source).toMatch(openGraphTitlePattern);
    expect(source).toMatch(openGraphDescriptionPattern);
    expect(source).toMatch(twitterTitlePattern);
    expect(source).toMatch(twitterDescriptionPattern);
    expect(source).toContain("headline: pageTitle,");
    expect(
      source.match(
        /"@type":\s*"Article"[\s\S]*?description:\s*pageDescription,/u,
      ),
    ).not.toBeNull();
    expect(source).not.toContain(
      "Best AEO Tools for 2026: Six Different Jobs Compared",
    );
  });

  it("keeps every favicon small enough to stay off the critical path", () => {
    // The favicon downloads on every first page view. A previous revision
    // shipped uncompressed 128px and 256px BMP frames totalling 361KB, which
    // dwarfed the fonts and CSS combined. Browsers only render 16-48px in a
    // tab; larger launcher icons come from the manifest and apple-touch-icon.
    for (const name of ["favicon-v3.ico", "favicon.ico"]) {
      const icon = readFileSync(join(process.cwd(), "public", name));
      expect(icon.byteLength).toBeLessThan(24 * 1024);

      // ICO header: reserved=0, type=1, then one 16-byte directory entry per
      // frame whose first two bytes are width and height (0 meaning 256).
      expect(icon.readUInt16LE(0)).toBe(0);
      expect(icon.readUInt16LE(2)).toBe(1);
      const frames = icon.readUInt16LE(4);
      const dimensions = Array.from({ length: frames }, (_, index) => {
        const entry = 6 + index * 16;
        return icon.readUInt8(entry) || 256;
      });
      expect(dimensions).toEqual([16, 32, 48]);
    }
  });
});
