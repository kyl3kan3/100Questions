import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex min-h-6 w-fit shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-none tabular-nums inset-ring inset-ring-current/10 [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-tint text-accent",
        secondary: "bg-slate-100 text-slate-700",
        outline: "bg-white text-slate-700",
        success: "bg-emerald-50 text-emerald-800",
        warning: "bg-amber-50 text-amber-900",
        destructive: "bg-red-50 text-red-800",
        info: "bg-sky-50 text-sky-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
