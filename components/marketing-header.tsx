"use client";

import { PrivateLink } from "@/components/private-link";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  LibraryBig,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/brand-mark";
import { MarketingCheckoutButton } from "@/components/marketing-checkout-button";
import { aliveMenu } from "@/components/nav/alive-menu";
import "@/components/nav/alive-menu.css";

const navigation = [
  ["/#methodology", "How it works"],
  ["/sample-report", "Sample report"],
  ["/pricing", "Pricing"],
  ["/ai-visibility-checker", "Free checker"],
] as const;

const resources = [
  ["/ai-visibility", "AI visibility guide", BookOpen],
  ["/methodology", "Methodology", ChartNoAxesCombined],
  ["/for-agencies", "For agencies", Building2],
  ["/faq", "Frequently asked questions", CircleHelp],
  ["/resources", "All resources", LibraryBig],
] as const;

export function MarketingHeader({ transparent = false }: { transparent?: boolean }) {
  const [open, setOpen] = useState<"resources" | "mobile" | null>(null);
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const phoneMenu = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const current = (href: string) => (pathname === href ? "page" : undefined);

  useEffect(() => {
    const stops = [aliveMenu(menu.current!, "nav > a, nav > div > button"), aliveMenu(phoneMenu.current!, "a")];
    return () => stops.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(null);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        header.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setOpen(null);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const resourceLinks = resources.map(([href, label, Icon]) => (
    <Link
      key={href}
      href={href}
      aria-current={current(href)}
      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium lg:hover:bg-background"
    >
      <Icon aria-hidden="true" className="size-[18px] text-muted" />
      {label}
    </Link>
  ));

  return (
    <header
      ref={header}
      className={transparent ? "relative z-20" : "relative z-20 border-b border-line bg-white"}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(null);
      }}
    >
      <div className="mx-auto flex h-[72px] w-[92%] max-w-[1320px] items-center justify-between gap-2 text-ink md:h-[88px]">
        <Link href="/" aria-label="100 Questions home">
          <BrandMark />
        </Link>
        <nav ref={menu} className="hidden items-center gap-5 text-[15px] font-medium tracking-[-0.02em] [--alive-x:13px] [--alive-y:-4px] lg:flex xl:gap-8" aria-label="Primary navigation">
          {navigation.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href)} className="py-3 transition-colors hover:text-accent">
              {label}
            </Link>
          ))}
          <div className="relative">
            <button
              type="button"
              className="group flex items-center gap-1.5 py-3 transition-colors hover:text-accent"
              aria-expanded={open === "resources"}
              aria-controls="resource-links"
              onClick={() => setOpen(open === "resources" ? null : "resources")}
            >
              Resources
              <ChevronDown aria-hidden="true" className="size-4 transition-transform group-aria-expanded:rotate-180" />
            </button>
            <div
              id="resource-links"
              hidden={open !== "resources"}
              className="absolute top-full -left-4 w-72 rounded-2xl border border-line bg-white p-2 shadow-xl shadow-ink/10"
            >
              {resourceLinks}
            </div>
          </div>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4 xl:gap-6">
          <PrivateLink href="/auth/sign-in" className="py-3 text-sm font-medium tracking-[-0.02em] hover:text-accent sm:text-[15px]">
            Sign in
          </PrivateLink>
          <MarketingCheckoutButton
            className="hidden sm:block"
            showInlineError={false}
            size="default"
            label="Get started"
            buttonClassName="px-5 text-[15px] [&:has(>svg:last-child)]:pr-4"
          />
          <button
            type="button"
            aria-label={open === "mobile" ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open === "mobile"}
            aria-controls="mobile-links"
            className="grid size-10 place-items-center rounded-full bg-ink text-white lg:hidden"
            onClick={() => setOpen(open === "mobile" ? null : "mobile")}
          >
            {open === "mobile" ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      <nav
        ref={phoneMenu}
        id="mobile-links"
        hidden={open !== "mobile"}
        aria-label="Mobile navigation"
        className="grow-from-corner absolute! inset-x-[4%] top-full max-h-[calc(100dvh-105px)] overflow-y-auto rounded-2xl border border-line bg-white p-3 text-ink shadow-xl shadow-ink/15 lg:hidden"
      >
        {navigation.map(([href, label]) => (
          <Link key={href} href={href} aria-current={current(href)} className="flex items-center justify-between rounded-xl px-3 py-3 font-medium">
            {label} <ArrowUpRight aria-hidden="true" className="size-[18px]" />
          </Link>
        ))}
        <div className="mt-2 border-t border-line py-2">{resourceLinks}</div>
        <MarketingCheckoutButton label="Get started" size="default" />
      </nav>
    </header>
  );
}
