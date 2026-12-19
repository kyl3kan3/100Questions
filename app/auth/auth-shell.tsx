import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-tint bg-[url('/observatory.webp')] bg-cover bg-center px-4 py-12">
      <div className="flex w-full min-w-0 flex-col items-center gap-8">
        <Link href="/" aria-label="Return to 100 Questions home">
          <BrandMark />
        </Link>
        {children}
      </div>
    </main>
  );
}
