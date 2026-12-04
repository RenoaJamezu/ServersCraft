import type { ReactNode } from "react";

export type BadgeVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info";

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  icon?: ReactNode;
  className?: string;
};

const variantClassNames: Record<BadgeVariant, string> = {
  neutral: "border-zinc-700 bg-zinc-800 text-zinc-300",
  success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  warning: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  danger: "border-red-500/20 bg-red-500/10 text-red-400",
  info: "border-sky-500/20 bg-sky-500/10 text-sky-400",
};

const sizeClassNames = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs",
} as const;

export default function Badge({
  children,
  variant = "neutral",
  size = "sm",
  icon,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium ${variantClassNames[variant]} ${sizeClassNames[size]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
