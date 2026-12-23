export const SITE_NAME = "100 Questions";
export const SITE_URL = "https://100questionsai.com";
export const SUPPORT_EMAIL = "kyle@decent4.com";
export const SITE_TITLE = "100 Questions — AI Search Visibility Platform";
export const HOMEPAGE_TITLE =
  "100 Questions — One-time AI visibility benchmark, $9 first run";
export const ANSWER_EVIDENCE_RETENTION_SENTENCE =
  "Answer evidence from each completed run is kept for 30 days.";
export const SITE_DESCRIPTION =
  "Prepaid, source-backed AI visibility benchmarks across OpenAI, Claude, Gemini, and Grok—see where AI overlooks your brand and what to fix.";
/** Homepage meta, Open Graph, and Twitter description (layout default stays SITE_DESCRIPTION). */
export const HOMEPAGE_META_DESCRIPTION =
  "Check brand mentions and citations across OpenAI, Claude, Gemini and Grok APIs. Get 100 planned answers for $9 on your first purchase. No subscription.";
export const SITE_UPDATED_AT = "2026-07-24T00:00:00.000Z";
// X's card crawler is unreliable with query-stringed image URLs and RGBA
// PNGs, so the card is a flattened RGB PNG versioned via the filename only.
export const SOCIAL_IMAGE_PATH = "/social-card-v4.png";
export const SOCIAL_IMAGE_URL = `${SITE_URL}${SOCIAL_IMAGE_PATH}`;
export const SOCIAL_IMAGE_ALT =
  "100 Questions — see whether AI puts your brand in the answer";

export const SOCIAL_IMAGE = {
  url: SOCIAL_IMAGE_URL,
  width: 1200,
  height: 630,
  alt: SOCIAL_IMAGE_ALT,
  type: "image/png",
} as const;

export function absoluteUrl(path = "/"): string {
  return new URL(path, SITE_URL).toString();
}

/** Canonical URL without a trailing slash on the homepage. */
export function canonicalUrl(path = "/"): string {
  if (path === "/" || path === "") {
    return SITE_URL;
  }

  return absoluteUrl(path);
}
