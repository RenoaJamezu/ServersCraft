
import { useEffect } from "react";
import { ExternalLink, X } from "lucide-react";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type ReceiptModalProps = {
  receiptUrl: string;
  onClose: () => void;
};

export default function ReceiptModal({
  receiptUrl,
  onClose,
}: ReceiptModalProps) {
  useBodyScrollLock(Boolean(receiptUrl));

  useEffect(() => {
    if (!receiptUrl) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [receiptUrl, onClose]);

  if (!receiptUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        className="relative my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="receipt-modal-title"
              className="text-base font-semibold text-zinc-100"
            >
              Payment receipt
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Review the submitted payment screenshot
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
              aria-label="Open receipt in new tab"
            >
              <ExternalLink size={18} />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
              aria-label="Close receipt preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto overscroll-contain bg-zinc-900/40 p-4 sm:p-6">
          <img
            src={receiptUrl}
            alt="Payment receipt"
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
