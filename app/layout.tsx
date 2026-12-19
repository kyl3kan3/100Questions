import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";

import { AiReferralAttribution } from "@/components/ai-referral-attribution";
import { GlobalFooter } from "@/components/global-footer";
import { JsonLd } from "@/components/json-ld";
import { WebMcpTools } from "@/components/webmcp-tools";
import { EDITORIAL_AUTHOR } from "@/lib/editorial";
import { buildSiteStructuredData } from "@/lib/site-structured-data";
import {
  canonicalUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  SOCIAL_IMAGE,
} from "@/lib/site";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const displaySerif = Instrument_Serif({
  variable: "--font-display-serif",
  weight: "400",
  style: "italic",
  subsets: ["latin"],
});

const GOOGLE_ANALYTICS_ID = "G-9S1WQ6LGPR";
const INDEXABLE_DEPLOYMENT =
  process.env.VERCEL_ENV === "production" || !process.env.VERCEL_ENV;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s · 100 Questions",
  },
  description: SITE_DESCRIPTION,
  applicationName: "100 Questions",
  authors: [{ name: EDITORIAL_AUTHOR.name, url: EDITORIAL_AUTHOR.profileUrl }],
  creator: EDITORIAL_AUTHOR.name,
  publisher: "100 Questions",
  category: "technology",
  alternates: {
    canonical: canonicalUrl(),
    types: { "text/markdown": `${SITE_URL}/index.md` },
  },
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [
      {
        url: "/favicon-v3.ico?v=4",
        sizes: "16x16 32x32 48x48",
        type: "image/x-icon",
      },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png?v=4",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  manifest: "/manifest.webmanifest",
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    other: {
      "msvalidate.01":
        process.env.BING_SITE_VERIFICATION || "CA398CE409398BBC9E34A4E8A1C0FB36",
    },
  },
  robots: {
    index: INDEXABLE_DEPLOYMENT,
    follow: true,
    googleBot: {
      index: INDEXABLE_DEPLOYMENT,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: canonicalUrl(),
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SOCIAL_IMAGE],
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8fafc",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const structuredData = buildSiteStructuredData();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${displaySerif.variable} h-full antialiased`}
    >
      <head>
        <Script id="analytics-interaction-loader" strategy="afterInteractive">
          {`
            window.datafast = window.datafast || function() {
              window.datafast.q = window.datafast.q || [];
              window.datafast.q.push(arguments);
            };
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ANALYTICS_ID}');
            (function() {
              var loaded = false;
              function loadAnalytics() {
                if (loaded) return;
                loaded = true;
                var ga = document.createElement('script');
                ga.async = true;
                ga.src = 'https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}';
                document.head.appendChild(ga);
                var df = document.createElement('script');
                df.defer = true;
                df.setAttribute('data-website-id', 'dfid_WIXXIARdwVFPbyM6Mib8P');
                df.setAttribute('data-domain', '100questionsai.com');
                df.setAttribute('data-disable-payments', 'true');
                df.src = 'https://datafa.st/js/script.js';
                document.head.appendChild(df);
                window.clarity = window.clarity || function () {
                  (window.clarity.q = window.clarity.q || []).push(arguments);
                };
                var cl = document.createElement('script');
                cl.async = true;
                cl.src = 'https://www.clarity.ms/tag/zsk78s9icg';
                document.head.appendChild(cl);
              }
              ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function(ev) {
                window.addEventListener(ev, loadAnalytics, { once: true, passive: true });
              });
            })();
          `}
        </Script>
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <GlobalFooter />
        <JsonLd data={structuredData} />
        <WebMcpTools />
        <AiReferralAttribution />
        <Analytics />
      </body>
    </html>
  );
}
