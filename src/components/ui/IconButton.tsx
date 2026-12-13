import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { ButtonVariant, ButtonSize } from "./Button";

type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  icon: ReactNode;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClassNames: Record<ButtonVariant, string> = {
  primary: "bg-emerald-400 text-zinc-950 hover:bg-emerald-300",
  secondary:
    "border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700",
  outline:
    "border border-zinc-700 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800",
  ghost: "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
  danger: "bg-red-500 text-fixed-white hover:bg-red-400",
};

const sizeClassNames: Record<ButtonSize, string> = {
  sm: "size-9",
  md: "size-10",
  lg: "size-12",
};

export default function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "md",
  disabled,
  className = "",
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:pointer-events-none disabled:opacity-50 ${variantClassNames[variant]} ${sizeClassNames[size]} ${className}`}
      {...props}
    >
      {icon}
    </button>
  );
}
