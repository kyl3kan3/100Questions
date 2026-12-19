import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-28 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-pretty text-base leading-6 text-ink sm:text-sm sm:leading-6 shadow-xs outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-muted hover:border-slate-400 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-600 aria-invalid:ring-2 aria-invalid:ring-red-600/15",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
