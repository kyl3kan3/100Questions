import * as React from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandMarkProps = React.ComponentProps<"div"> & {
  showName?: boolean;
};

function BrandMark({
  className,
  showName = true,
  "aria-label": ariaLabel = "100 Questions",
  ...props
}: BrandMarkProps) {
  return (
    <div
      data-slot="brand-mark"
      role="img"
      aria-label={ariaLabel}
      className={cn("inline-flex items-center gap-2 align-middle", className)}
      {...props}
    >
      <Image
        aria-hidden="true"
        src="/logo-mark.svg"
        alt="100 Questions logo"
        width={40}
        height={40}
        className="size-8 shrink-0 sm:size-9"
        priority
      />
      {showName ? (
        <span className="whitespace-nowrap text-lg font-bold tracking-[-0.055em] text-ink sm:text-[1.35rem]">
          100 Questions
        </span>
      ) : null}
    </div>
  );
}

export { BrandMark };
export type { BrandMarkProps };
