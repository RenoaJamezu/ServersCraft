import type { InputHTMLAttributes, ReactNode } from "react";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  description?: string;
  error?: string;
  containerClassName?: string;
};

export default function Checkbox({
  id,
  label,
  description,
  error,
  containerClassName = "",
  className = "",
  disabled,
  required,
  ...props
}: CheckboxProps) {
  const checkboxId = id ?? props.name;
  const errorId = checkboxId ? `${checkboxId}-error` : undefined;
  const descriptionId = checkboxId ? `${checkboxId}-description` : undefined;

  const describedBy =
    [
      props["aria-describedby"],
      error ? errorId : description ? descriptionId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={containerClassName}>
      <label
        htmlFor={checkboxId}
        className={`flex items-start gap-3 ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        }`}
      >
        <input
          {...props}
          id={checkboxId}
          type="checkbox"
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          className={`mt-0.5 size-4 shrink-0 rounded border-zinc-700 bg-zinc-900 text-emerald-400 accent-emerald-400 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed ${className}`}
        />

        <span className="min-w-0">
          <span className="block text-sm font-medium text-zinc-300">
            {label}
            {required && <span className="ml-1 text-red-400">*</span>}
          </span>

          {description && (
            <span
              id={descriptionId}
              className="mt-1 block text-xs leading-relaxed text-zinc-500"
            >
              {description}
            </span>
          )}
        </span>
      </label>

      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
