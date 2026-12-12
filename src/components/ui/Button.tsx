import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children: ReactNode;
};

const baseClassName =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium leading-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:pointer-events-none disabled:opacity-50 [&_svg]:block [&_svg]:shrink-0";

const variantClassNames: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-emerald-400 text-zinc-950 hover:bg-emerald-300",
  secondary:
    "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700",
  outline:
    "border border-zinc-700 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800",
  ghost:
    "border border-transparent text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
  danger: "border border-transparent bg-red-500 text-fixed-white hover:bg-red-400",
};

const sizeClassNames: Record<ButtonSize, string> = {
  sm: "h-9 min-h-9 px-3 text-xs",
  md: "h-10 min-h-10 px-4 text-sm",
  lg: "h-12 min-h-12 px-5 text-sm",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`${baseClassName} ${variantClassNames[variant]} ${sizeClassNames[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}

      {children}

      {!loading && rightIcon}
    </button>
  );
}
