import { PrivateLink } from "@/components/private-link";
import { Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage } from "@/components/policy-page";
import {
  absoluteUrl,
  SITE_NAME,
  SOCIAL_IMAGE,
  SUPPORT_EMAIL,
} from "@/lib/site";

const pageUrl = absoluteUrl("/contact");

export const metadata: Metadata = {
  title: "Contact and Support",
  description:
    "Find the right support route for 100 Questions account, billing, benchmark, privacy, security, product, and public API questions.",
  alternates: { canonical: pageUrl },
  openGraph: {
    title: "Contact and Support · 100 Questions",
    description:
      "Support routes for account, billing, benchmark, privacy, security, and public developer questions.",
    url: pageUrl,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact and Support · 100 Questions",
    description:
      "Support routes for account, billing, benchmark, privacy, security, and public developer questions.",
    images: [SOCIAL_IMAGE],
  },
};

export default function ContactPage() {
  return (
    <PolicyPage
      path="/contact"
      eyebrow="Contact and support"
      title="Get the question to the right place"
      description="Choose the route that matches the issue and share only the minimum information needed to investigate it."
      showEffectiveDate={false}
    >
      <section>
        <h2>Start with the support center</h2>
        <p className="mt-4">
          The <Link href="/support">support center</Link> covers sign-in,
          prepaid credits, billing, run status, reports, exports, the readiness
          checker, and public APIs. It also explains which details make an issue
          reproducible and which information should never be posted publicly.
        </p>
      </section>

      <section>
        <h2>Account, benchmark, or billing help</h2>
        <p className="mt-4">
          Sign in to your <PrivateLink href="/auth/sign-in">private dashboard</PrivateLink> to
          review credits, runs, exports, and billing controls. For a purchase or
          fulfillment problem, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with the
          Stripe receipt and benchmark run identifier. Never post receipt
          details, account information, or private report content publicly.
        </p>
      </section>

      <section>
        <h2>Public website, documentation, or API issue</h2>
        <p className="mt-4">
          Email reproducible issues affecting public pages, downloadable
          resources, or the readiness API. Remove tokens, receipts, and personal
          information before sending.
        </p>
        <p className="mt-4">
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            <Mail className="inline size-4" aria-hidden="true" />{" "}
            {SUPPORT_EMAIL}
          </a>
        </p>
      </section>

      <section>
        <h2>Privacy or security</h2>
        <p className="mt-4">
          Read the <Link href="/privacy">privacy notice</Link> first. Do not
          disclose a vulnerability or private account data publicly. Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> instead.
        </p>
      </section>

      <section>
        <h2>Product and methodology questions</h2>
        <p className="mt-4">
          The <Link href="/faq">FAQ</Link>,{" "}
          <Link href="/methodology">methodology</Link>, and{" "}
          <Link href="/sample-report">sample report</Link> answer the most
          common questions about providers, evidence, scoring, privacy,
          coverage, retention, pricing, and interpretation.
        </p>
      </section>
    </PolicyPage>
  );
}
