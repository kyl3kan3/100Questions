import { ChartNoAxesCombined, LogOut } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { isOperationsUser } from "@/lib/operations";

export function AppHeader({ email, userId }: { email: string; userId: string }) {
  return (
    <header className="border-b border-line bg-white/95">
      <div className="page-shell flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/dashboard" aria-label="100Questions dashboard">
          <BrandMark />
        </Link>
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          <span className="hidden max-w-56 truncate text-xs text-muted md:block">
            {email}
          </span>
          {isOperationsUser(userId) && (
            <Link
              href="/ops"
              aria-label="Operations"
              className="flex items-center gap-1.5 rounded-full p-2 text-xs font-medium text-ink hover:bg-tint sm:px-3"
            >
              <ChartNoAxesCombined aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Operations</span>
            </Link>
          )}
          <Link
            href="/billing/recover"
            aria-label="Recover purchase"
            className="whitespace-nowrap py-3 text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            Recover<span className="hidden sm:inline"> purchase</span>
          </Link>
          <form action="/auth/sign-out" method="post">
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              aria-label="Sign out"
            >
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
