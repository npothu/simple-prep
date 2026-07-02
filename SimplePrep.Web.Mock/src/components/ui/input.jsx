import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        "w-full rounded-md border border-input bg-card px-2.5 py-[7px] text-sm text-foreground transition-colors duration-100 outline-none",
        "hover:border-border-strong",
        "focus:border-primary focus:ring-[3px] focus:ring-accent",
        "placeholder:text-quaternary disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
