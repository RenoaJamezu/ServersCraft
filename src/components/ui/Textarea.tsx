import type { TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  textareaSize?: "sm" | "md" | "lg";
};

const sizeClassNames = {
  sm: "px-3 py-2 text-xs",
  md: "px-3.5 py-2.5 text-sm",
  lg: "px-4 py-3 text-sm",
} as const;

export default function Textarea({
  id,
  label,
  error,
  helperText,
  containerClassName = "",
  textareaSize = "md",
  className = "",
  disabled,
  required,
  ...props
}: TextareaProps) {
  const textareaId = id ?? props.name;
  const errorId = textareaId ? `${textareaId}-error` : undefined;
  const helperId = textareaId ? `${textareaId}-helper` : undefined;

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
          htmlFor={textareaId}
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </label>
      )}

      <textarea
        {...props}
        id={textareaId}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy}
        className={`w-full rounded-lg border bg-zinc-900 text-zinc-100 outline-none transition-colors placeholder:text-zinc-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50 ${
          error
            ? "border-red-500/60 focus:border-red-400 focus:ring-red-400/20"
            : "border-zinc-700"
        } ${sizeClassNames[textareaSize]} ${className}`}
      />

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
