import * as React from "react";
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[11px] font-semibold tracking-[0.06em] uppercase",
  {
    variants: {
      variant: {
        // Status badges carry a leading dot in the current color
        draft:
          "bg-muted text-muted-foreground before:size-1.5 before:rounded-full before:bg-current before:content-['']",
        pending:
          "bg-pending-bg text-pending before:size-1.5 before:rounded-full before:bg-current before:content-['']",
        confirmed:
          "bg-confirmed-bg text-confirmed before:size-1.5 before:rounded-full before:bg-current before:content-['']",
        // Plain informational chip, no dot, normal case
        plain:
          "bg-muted px-2 py-0.5 text-xs font-medium tracking-normal normal-case text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "draft",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
