import { absoluteUrl } from "./site";

export const PRODUCT_IMAGE = {
  "@type": "ImageObject",
  "@id": `${absoluteUrl()}#product-image`,
  url: absoluteUrl("/sample-report-preview.png"),
  contentUrl: absoluteUrl("/sample-report-preview.png"),
  width: 1440,
  height: 900,
  caption:
    "Sample AI visibility report showing buyer-question reach, provider agreement, and citations of the brand’s website.",
} as const;
