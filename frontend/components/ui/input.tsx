import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function I({ className, ...rest }, ref) {
    return (
      <input ref={ref}
        className={cn(
          "rounded-md border border-gray-300 px-3 py-1.5 text-sm shadow-sm",
          "focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900",
          className,
        )}
        {...rest} />
    );
  }
);
