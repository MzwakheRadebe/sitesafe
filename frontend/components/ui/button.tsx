import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:   "bg-gray-900 text-white hover:bg-gray-800",
  secondary: "bg-white border border-gray-300 hover:bg-gray-50",
  ghost:     "hover:bg-gray-100",
  danger:    "bg-red-600 text-white hover:bg-red-700",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant }

export const Button = forwardRef<HTMLButtonElement, Props>(function B(
  { className, variant = "primary", ...rest }, ref) {
  return (
    <button ref={ref}
      className={cn("inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium",
                    "disabled:opacity-50 transition", variants[variant], className)}
      {...rest} />
  );
});
