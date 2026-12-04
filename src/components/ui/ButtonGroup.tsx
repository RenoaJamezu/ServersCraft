import type { ReactNode } from "react";

type ButtonGroupProps = {
  children: ReactNode;
  label?: string;
  className?: string;
  orientation?: "horizontal" | "vertical";
};

export default function ButtonGroup({
  children,
  label,
  className = "",
  orientation = "horizontal",
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex ${
        orientation === "horizontal"
          ? "flex-row flex-wrap items-center"
          : "flex-col items-stretch"
      } gap-2 ${className}`}
    >
      {children}
    </div>
  );
}
