import type { ReactNode } from "react";

type FormFieldProps = {
  label?: string;
  htmlFor?: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

export default function FormField({
  label,
  htmlFor,
  description,
  error,
  required = false,
  children,
  className = "",
}: FormFieldProps) {
  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-zinc-300"
        >
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </label>
      )}

      {children}

      {error ? (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : description ? (
        <p className="text-xs text-zinc-500">{description}</p>
      ) : null}
    </div>
  );
}
