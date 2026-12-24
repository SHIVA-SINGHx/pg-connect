import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary-fixed text-primary",
        secondary: "bg-surface-subtle text-on-surface-variant border border-border-subtle",
        success: "bg-secondary-fixed text-on-secondary-fixed",
        warning: "bg-tertiary-fixed text-tertiary",
        destructive: "bg-rose-500/10 text-accent-rose",
        outline: "border border-border-subtle text-on-surface-variant",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
