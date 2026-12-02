import {
  buildEditorialPersonStructuredData,
  EDITORIAL_AUTHOR_ID,
  EDITORIAL_AUTHOR_PUBLIC_PROFILES,
} from "./editorial";
import { ORGANIZATION_KNOWS_ABOUT } from "./organization-knows-about";
import { absoluteUrl, SITE_NAME } from "./site";

export const PARENT_ORGANIZATION_STRUCTURED_DATA = {
  "@type": "Organization",
  name: "Decent4",
  url: "https://decent4.com/",
} as const;

export function buildSiteStructuredData() {
  const homeUrl = absoluteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${homeUrl}#organization`,
        name: SITE_NAME,
        url: homeUrl,
        description:
          "A source-backed AI visibility benchmark comparing one shared question set across OpenAI, Claude, Gemini, and Grok.",
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/logo-mark.svg"),
        },
        brand: { "@id": `${homeUrl}#brand` },
        founder: { "@id": EDITORIAL_AUTHOR_ID },
        sameAs: [...EDITORIAL_AUTHOR_PUBLIC_PROFILES],
        knowsAbout: [...ORGANIZATION_KNOWS_ABOUT],
        parentOrganization: PARENT_ORGANIZATION_STRUCTURED_DATA,
      },
      buildEditorialPersonStructuredData(),
      {
        "@type": "Brand",
        "@id": `${homeUrl}#brand`,
        name: SITE_NAME,
        url: homeUrl,
        description:
          "Source-backed, prepaid AI visibility benchmarking with inspectable answers, citations, and limitations.",
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/logo-mark.svg"),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        name: SITE_NAME,
        url: homeUrl,
        description:
          "Measure brand visibility, citations, competitor share of voice, and coverage across web-grounded AI answers.",
        dateModified: "2026-12-02",
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", "main p:first-of-type"],
        },
        publisher: { "@id": `${homeUrl}#organization` },
        inLanguage: "en-US",
      },
    ],
  };
}
