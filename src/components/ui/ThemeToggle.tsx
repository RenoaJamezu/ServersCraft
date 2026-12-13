import { Moon, Sun } from "lucide-react";

import { useTheme } from "../../contexts/ThemeContext";
import IconButton from "./IconButton";

type ThemeToggleProps = {
  className?: string;
};

export default function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const { resolvedTheme, toggle } = useTheme();

  const isDark = resolvedTheme === "dark";

  return (
    <IconButton
      icon={isDark ? <Sun size={19} /> : <Moon size={19} />}
      label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      variant="secondary"
      size="md"
      onClick={toggle}
      className={className}
    />
  );
}