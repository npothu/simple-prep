import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

// Native select styled to match Input. The app uses many small inline selects
// (per-row store/unit pickers), where a native control stays lightweight and
// keyboard-friendly; a Radix Select would be overkill here.
const Select = React.forwardRef(({ className, wrapperClassName, children, ...props }, ref) => {
  return (
    <span className={cn("relative inline-flex w-full items-center", wrapperClassName)}>
      <select
        ref={ref}
        className={cn(
          "w-full cursor-pointer appearance-none rounded-md border border-input bg-card py-[7px] pr-6 pl-2.5 text-sm text-foreground transition-colors duration-100 outline-none",
          "hover:border-border-strong",
          "focus:border-primary focus:ring-[3px] focus:ring-accent",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2 size-3.5 text-tertiary"
      />
    </span>
  );
});
Select.displayName = "Select";

// Borderless variant for tight inline rows (meal store picker etc.).
const InlineSelect = React.forwardRef(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        "cursor-pointer appearance-none rounded-sm border-none bg-transparent px-1 py-0.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
InlineSelect.displayName = "InlineSelect";

export { Select, InlineSelect };
