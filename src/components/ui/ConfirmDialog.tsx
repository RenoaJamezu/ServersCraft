import { AlertTriangle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";
import Button from "./Button";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  variant?: "danger" | "primary";
  icon?: LucideIcon;
  children?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  variant = "danger",
  icon: Icon = AlertTriangle,
  children,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  useBodyScrollLock(true);

  const iconClassName =
    variant === "danger"
      ? "border-red-500/20 bg-red-500/10 text-red-300"
      : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl"
      >
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconClassName}`}
            >
              <Icon size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="confirm-dialog-title"
                className="font-semibold text-white"
              >
                {title}
              </h2>

              <p
                id="confirm-dialog-description"
                className="mt-2 text-sm leading-relaxed text-zinc-400"
              >
                {description}
              </p>
            </div>
          </div>

          {children && <div>{children}</div>}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 p-5 sm:flex-row sm:justify-end sm:p-6">
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>

          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={busy}
          >
            {busy ? "Please wait..." : confirmLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}
