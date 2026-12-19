"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

import { AiReferralAttribution } from "@/components/ai-referral-attribution";
import { clearCheckoutRequestKey } from "@/lib/billing/browser-attempt";
import { isPrivatePage } from "@/lib/private-pages";

const GOOGLE_ANALYTICS_ID = "G-9S1WQ6LGPR";

export function MarketingAnalytics() {
  const path = usePathname();

  useEffect(() => {
    if (path === "/dashboard" || path === "/billing/recover" ||
      (path === "/checkout/complete" && new URLSearchParams(window.location.search).has("session_id"))) {
      clearCheckoutRequestKey();
    }
  }, [path]);

  if (isPrivatePage(path)) return null;

  return (
    <>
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
      <AiReferralAttribution />
      <Analytics />
    </>
  );
}
