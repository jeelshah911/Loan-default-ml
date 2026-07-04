import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline";
type Size = "default" | "lg" | "sm" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-ledger text-paper hover:bg-ledger-soft dark:bg-ledger-soft dark:hover:bg-ledger",
  secondary:
    "bg-ink text-paper hover:bg-ink-soft dark:bg-paper dark:text-ink dark:hover:bg-paper-dim",
  outline:
    "border border-ink/20 dark:border-paper/20 bg-transparent hover:bg-ink/5 dark:hover:bg-paper/10",
  ghost: "bg-transparent hover:bg-ink/5 dark:hover:bg-paper/10",
};

const sizeClasses: Record<Size, string> = {
  default: "h-11 px-5 text-sm",
  lg: "h-13 px-8 text-base",
  sm: "h-9 px-3 text-sm",
  icon: "h-10 w-10",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-tight transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ledger focus-visible:ring-offset-2 focus-visible:ring-offset-paper dark:focus-visible:ring-offset-ink",
          "disabled:opacity-50 disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
