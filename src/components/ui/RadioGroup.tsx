import type { ChangeEvent, InputHTMLAttributes, ReactNode } from "react";

export type RadioOption = {
  label: ReactNode;
  value: string;
  description?: string;
  disabled?: boolean;
};

type RadioGroupProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "id" | "value" | "defaultValue" | "onChange"
> & {
  id?: string;
  label: string;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  helperText?: string;
  orientation?: "horizontal" | "vertical";
  containerClassName?: string;
  optionClassName?: string;
};

export default function RadioGroup({
  id,
  label,
  options,
  value,
  defaultValue,
  onChange,
  error,
  helperText,
  orientation = "vertical",
  containerClassName = "",
  optionClassName = "",
  disabled,
  required,
  name,
  ...props
}: RadioGroupProps) {
  const groupId = id ?? name ?? "radio-group";
  const errorId = `${groupId}-error`;
  const helperId = `${groupId}-helper`;

  const describedBy =
    [
      props["aria-describedby"],
      error ? errorId : helperText ? helperId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <fieldset
      id={id}
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={`w-full min-w-0 ${containerClassName}`}
    >
      <legend className="mb-2 text-sm font-medium text-zinc-300">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </legend>

      <div
        className={
          orientation === "horizontal"
            ? "flex flex-wrap items-start gap-4"
            : "flex flex-col gap-3"
        }
      >
        {options.map((option) => {
          const optionDisabled = disabled || option.disabled;
          const optionId = `${groupId}-${option.value}`;

          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={`flex items-start gap-3 ${
                optionDisabled
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              } ${optionClassName}`}
            >
              <input
                {...props}
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={
                  value === undefined ? undefined : value === option.value
                }
                defaultChecked={
                  value === undefined
                    ? defaultValue === option.value
                    : undefined
                }
                onChange={onChange}
                disabled={optionDisabled}
                required={required}
                className="mt-0.5 size-4 shrink-0 border-zinc-700 bg-zinc-900 text-emerald-400 accent-emerald-400 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed"
              />

              <span className="min-w-0">
                <span className="block text-sm font-medium text-zinc-300">
                  {option.label}
                </span>

                {option.description && (
                  <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                    {option.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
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
    </fieldset>
  );
}
