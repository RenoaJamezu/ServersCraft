import { LoaderCircle } from "lucide-react";

type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

export default function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  loading = false,
  className = "",
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled || loading}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-emerald-400" : "bg-zinc-700"
      } ${className}`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-fixed-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />

      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <LoaderCircle size={14} className="animate-spin text-zinc-950" />
        </span>
      )}
    </button>
  );
}
