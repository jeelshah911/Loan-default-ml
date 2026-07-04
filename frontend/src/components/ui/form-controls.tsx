import { type InputHTMLAttributes, type LabelHTMLAttributes, type SelectHTMLAttributes, forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

export const Label = ({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) => (
  <label
    className={cn("block text-xs font-medium uppercase tracking-wider text-ink-mute mb-1.5", className)}
    {...props}
  />
);

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => (
    <div>
      <input
        ref={ref}
        className={cn(
          "w-full h-11 rounded-lg border bg-white dark:bg-ink px-3.5 text-sm font-tabular text-ink dark:text-paper",
          "border-ink/15 dark:border-paper/15 placeholder:text-ink-mute/60",
          "focus:outline-none focus:ring-2 focus:ring-ledger focus:border-ledger transition-shadow",
          error && "border-brick focus:ring-brick",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-brick">{error}</p>}
    </div>
  )
);
Input.displayName = "Input";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: string[];
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, error, ...props }, ref) => (
    <div>
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            "w-full h-11 appearance-none rounded-lg border bg-white dark:bg-ink px-3.5 pr-9 text-sm text-ink dark:text-paper",
            "border-ink/15 dark:border-paper/15",
            "focus:outline-none focus:ring-2 focus:ring-ledger focus:border-ledger transition-shadow",
            error && "border-brick focus:ring-brick",
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-mute" />
      </div>
      {error && <p className="mt-1 text-xs text-brick">{error}</p>}
    </div>
  )
);
Select.displayName = "Select";
