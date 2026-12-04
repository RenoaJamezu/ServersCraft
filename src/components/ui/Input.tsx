import type { InputHTMLAttributes, ReactNode } from "react";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
  inputSize?: "sm" | "md" | "lg";
};

const sizeClassNames = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-3.5 text-sm",
  lg: "h-12 px-4 text-sm",
} as const;

export default function Input({
  id,
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  containerClassName = "",
  inputSize = "md",
  className = "",
  disabled,
  required,
  ...props
}: InputProps) {
  const inputId = id ?? props.name;
  const errorId = inputId ? `${inputId}-error` : undefined;
  const helperId = inputId ? `${inputId}-helper` : undefined;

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
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-500"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          {...props}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          className={`w-full rounded-lg border bg-zinc-900 text-zinc-100 outline-none transition-colors placeholder:text-zinc-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? "border-red-500/60 focus:border-red-400 focus:ring-red-400/20"
              : "border-zinc-700"
          } ${leftIcon ? "pl-10" : ""} ${
            rightIcon ? "pr-10" : ""
          } ${sizeClassNames[inputSize]} ${className}`}
        />

        {rightIcon && (
          <span
            className="absolute inset-y-0 right-3 flex items-center text-zinc-500"
            aria-hidden="true"
          >
            {rightIcon}
          </span>
        )}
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
