import { ExternalLink, X } from "lucide-react";

type ReceiptModalProps = {
  receiptUrl: string;
  onClose: () => void;
};

export default function ReceiptModal({
  receiptUrl,
  onClose,
}: ReceiptModalProps) {
  if (!receiptUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <h2 className="font-semibold text-white">Payment receipt</h2>

          <div className="flex items-center gap-2">
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              aria-label="Open receipt in new tab"
            >
              <ExternalLink size={18} />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              aria-label="Close receipt preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex max-h-[80vh] items-center justify-center overflow-auto p-4">
          <img
            src={receiptUrl}
            alt="Payment receipt"
            className="max-h-[72vh] max-w-full rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
