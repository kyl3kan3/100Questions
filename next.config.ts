import { realpathSync } from "node:fs";
import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

import { AGENT_DISCOVERY_LINK_HEADER } from "./lib/agent-discovery";
import { nonHtmlNoindexHeaderRules } from "./lib/non-html-crawler-headers";
import { ADVERTISED_PUBLIC_MARKDOWN_PAGES } from "./lib/public-markdown";
import { PUBLIC_ROUTE_REDIRECTS } from "./lib/seo";
import {
  CHATGPT_STARTUP_CHECK_PATH,
  xPlayerFrameSecurityHeaders,
} from "./lib/x-player-card";

const nextConfig: NextConfig = {
  experimental: { cpus: 4 },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "tools.launchllama.co",
        pathname: "/featured-badge.png",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/:section(auth|checkout|billing|dashboard|runs|ops|share)/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      ...nonHtmlNoindexHeaderRules(),
      {
        source: CHATGPT_STARTUP_CHECK_PATH,
        headers: xPlayerFrameSecurityHeaders(),
      },
      {
        source: "/",
        headers: [
          { key: "Link", value: AGENT_DISCOVERY_LINK_HEADER },
          { key: "Vary", value: "Accept" },
        ],
      },
      ...ADVERTISED_PUBLIC_MARKDOWN_PAGES.filter((page) => page.htmlPath !== "/").map((page) => ({
        source: page.htmlPath,
        headers: [
          {
            key: "Link",
            value:
              "<" +
              page.markdownPath +
              '>; rel="alternate"; type="text/markdown"',
          },
          { key: "Vary", value: "Accept" },
        ],
      })),
    ];
  },
  async redirects() {
    return PUBLIC_ROUTE_REDIRECTS.map((redirect) => ({ ...redirect }));
  },
  outputFileTracingIncludes: {
    "/api/runs/*/export": [
      "./node_modules/@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-400-normal.woff2",
      "./node_modules/@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-700-normal.woff2",
      "./node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2",
      "./node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2",
      "./node_modules/@fontsource/noto-emoji/files/noto-emoji-emoji-400-normal.woff2",
      "./node_modules/@fontsource/noto-emoji/files/noto-emoji-emoji-700-normal.woff2",
      "./node_modules/@fontsource/unifont/files/unifont-latin-400-normal.woff2",
    ],
  },
  turbopack: {
    root: realpathSync(process.cwd()),
  },
};

export default withWorkflow(nextConfig);
