"use client";

import { ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";

import { FeaturedBadgeGrid } from "@/components/featured-on-section";

export function FooterDirectoryBadges() {
  const pathname = usePathname();
  if (pathname !== "/") return null;

  return (
    <details className="group border-t border-line">
      <summary className="page-shell flex list-none items-center justify-between py-5 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
        Find 100 Questions around the web
        <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="page-shell pb-8">
        <FeaturedBadgeGrid className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    </details>
  );
}
