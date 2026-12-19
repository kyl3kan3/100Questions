import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const lightButton =
  "border border-line bg-white text-ink shadow-xs hover:border-slate-300 hover:bg-background";

const buttonVariants = cva(
  "inline-flex min-h-10 min-w-10 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full text-center text-sm font-semibold outline-none select-none transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink text-white shadow-sm hover:bg-slate-800",
        secondary: lightButton,
        outline: lightButton,
        ghost: "text-slate-700 hover:bg-ink/5 hover:text-ink",
        destructive: "bg-red-700 text-white shadow-sm hover:bg-red-800",
        link: "min-h-0 min-w-0 rounded-none px-0 text-accent underline-offset-4 hover:text-blue-800 hover:underline focus-visible:ring-offset-4",
      },
      size: {
        default:
          "min-h-11 px-4 py-2 [&:has(>svg:first-child)]:pl-3.5 [&:has(>svg:last-child)]:pr-3.5",
        sm: "min-h-10 px-3.5 py-2 text-xs [&:has(>svg:first-child)]:pl-3 [&:has(>svg:last-child)]:pr-3",
        lg: "min-h-12 px-5 py-2 text-base [&:has(>svg:first-child)]:pl-4.5 [&:has(>svg:last-child)]:pr-4.5",
        icon: "size-10 p-0",
        "icon-lg": "size-12 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  static: isStatic = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    static?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(
        buttonVariants({ variant, size }),
        !isStatic && "active:scale-[0.96]",
        className,
      )}
      {...props}
    />
  );
}

export { Button, buttonVariants };
