import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

export type SelectOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
  containerClassName?: string;
  selectSize?: "sm" | "md" | "lg";
};

const sizeClassNames = {
  sm: "h-9 pl-3 pr-9 text-xs",
  md: "h-10 pl-3.5 pr-10 text-sm",
  lg: "h-12 pl-4 pr-10 text-sm",
} as const;

export default function Select({
  id,
  label,
  error,
  helperText,
  options,
  placeholder,
  containerClassName = "",
  selectSize = "md",
  className = "",
  disabled,
  required,
  ...props
}: SelectProps) {
  const selectId = id ?? props.name;
  const errorId = selectId ? `${selectId}-error` : undefined;
  const helperId = selectId ? `${selectId}-helper` : undefined;

  const describedBy =
    [
      props["aria-describedby"],
      error ? errorId : helperText ? helperId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </label>
      )}

      <div className="relative">
        <select
          {...props}
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          className={`w-full appearance-none rounded-lg border bg-zinc-900 text-zinc-100 outline-none transition-colors focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? "border-red-500/60 focus:border-red-400 focus:ring-red-400/20"
              : "border-zinc-700"
          } ${sizeClassNames[selectSize]} ${className}`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="bg-zinc-900 text-zinc-100"
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="mt-1.5 text-xs text-zinc-500">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
